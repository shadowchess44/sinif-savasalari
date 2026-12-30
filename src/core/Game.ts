import { Vector3, Color3, MeshBuilder, Mesh, StandardMaterial } from "@babylonjs/core";
import { SceneManager } from "../render/SceneManager";
import { settingsFor } from "../render/QualityManager";
import { saveQuality } from "../render/QualityManager";
import { buildClassroom } from "../world/MapDefs";
import { SafeZoneLogic, DEFAULT_SEGMENTS } from "../world/SafeZone";
import { CharacterModel, buildWeaponMesh } from "../player/CharacterModel";
import { CameraRig } from "../player/CameraRig";
import { Actor } from "../player/PlayerController";
import { Input } from "./Input";
import { Inventory } from "../combat/Inventory";
import { WeaponSystem } from "../combat/WeaponSystem";
import { ProjectileSystem } from "../combat/ProjectileSystem";
import { BotController } from "../ai/BotController";
import { Effects } from "../render/ParticleSystem";
import { MenuUI } from "../ui/MenuUI";
import { PrepUI } from "../ui/PrepUI";
import { HUD } from "../ui/HUD";
import { TouchControls } from "../ui/TouchControls";
import { AudioManager } from "../audio/AudioManager";
import { SettingsUI } from "../ui/SettingsUI";
import { MeshFactory } from "../render/MeshFactory";
import type { GameMode, QualityLevel, QualitySettings } from "../models/types";

export class Game {
  canvas: HTMLCanvasElement;
  uiRoot: HTMLElement;
  input: Input;
  qualityLevel: QualityLevel;
  sceneMgr: SceneManager;
  mf: MeshFactory;
  effects: Effects;
  projectiles: ProjectileSystem;
  weapons: WeaponSystem;
  botCtrl: BotController;
  camera: CameraRig;
  actors: Actor[] = [];
  player!: Actor;
  colliders: any[] = [];
  mapDef: any;
  safeZone!: SafeZoneLogic;
  safeZoneMesh: Mesh | null = null;
  safeZoneRing: Mesh | null = null;
  prepUI: PrepUI;
  menuUI: MenuUI;
  hud: HUD;
  touch: TouchControls;
  settings: SettingsUI;
  fpsEnabled: boolean = false;
  fpsSmooth: number = 60;
  spread: number = 0;
  wasOutside: boolean = false;
  zoneSirenTimer: number = 0;
  mode: GameMode = "1v1";
  phase: "menu" | "prep" | "playing" | "ended" = "menu";
  prepTime = 8;
  prepLeft = 8;
  matchTime = 0;
  matchLimit = 180;
  zoneStarted = false;
  private loopHandle = 0;
  private lastDt = 0;
  zoneCenter = { x: 3, z: -2 };
  sensitivity = 1;
  audio = new AudioManager();

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas; this.uiRoot = uiRoot;
    this.input = new Input();
    this.fpsEnabled = (localStorage.getItem("sinif-savasalari-fps") === "1");
    this.qualityLevel = (localStorage.getItem("sinif-savasalari-quality") as QualityLevel) || (window.matchMedia("(pointer: coarse)").matches ? "low" : "mid");
    this.sensitivity = parseFloat(localStorage.getItem("sinif-savasalari-sens") || "1") || 1;
    const qs = settingsFor(this.qualityLevel);
    this.sceneMgr = new SceneManager({ canvas, quality: qs });
    this.mf = new MeshFactory(this.sceneMgr.scene, this.sceneMgr.materials);
    this.effects = new Effects(this.sceneMgr.scene, qs);
    this.projectiles = new ProjectileSystem(this.sceneMgr.scene, this.sceneMgr.materials);
    this.weapons = new WeaponSystem();
    this.botCtrl = new BotController();
    this.camera = new CameraRig(this.sceneMgr.scene, this.sceneMgr.materials, canvas);
    this.camera.mode = "tps";
    this.sceneMgr.setupPostProcessing(this.camera.camera, this.sceneMgr.quality);

    // UI
    this.menuUI = new MenuUI(uiRoot, (m) => this.startPrep(m), () => this.settings.show());
    this.prepUI = new PrepUI(uiRoot, (l) => this.beginMatch(l));
    this.hud = new HUD(uiRoot);
    this.hud.setFpsEnabled(this.fpsEnabled);
    this.touch = new TouchControls(uiRoot, this.input);
    this.settings = new SettingsUI(uiRoot, (q) => this.applyQuality(q), (v) => { this.sensitivity = v; localStorage.setItem("sinif-savasalari-sens", String(v)); }, (v) => { this.fpsEnabled = v; this.hud.setFpsEnabled(v); });

    // map
    const detail = this.qualityLevel === "high" ? "high" : this.qualityLevel === "mid" ? "mid" : "low";
    this.mapDef = buildClassroom(detail as import("../world/MapDefs").MapDetail);
    this.colliders = this.mapDef.colliders;
    this.projectiles.setColliders(this.colliders);
    this.camera.setColliders(this.colliders);
    this.buildMapMeshes();
    this.buildSafeZoneVisual();

    // events
    // detect touch-like devices (maxTouchPoints / coarse pointer) so controls show on first match
    const isTouchDevice = ("ontouchstart" in window)
      || (navigator.maxTouchPoints > 0)
      || window.matchMedia("(pointer: coarse)").matches
      || window.matchMedia("(hover: none)").matches
      || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    this.input.touchActive = isTouchDevice;
    if (isTouchDevice) { this.touch.show(); }

    // pointer lock
    canvas.addEventListener("click", () => {
      this.audio.ensure();
      if (this.phase === "playing" || this.phase === "prep") {
        this.input.requestLock(canvas);
      }
    });

    // resize / orientation handling (robust on mobile)
    let resizePending = false;
    const applyResize = () => {
      resizePending = false;
      // keep an orientation class on body so CSS/layout can react
      const portrait = window.innerHeight > window.innerWidth;
      document.body.classList.toggle("portrait", portrait);
      document.body.classList.toggle("landscape", !portrait);
      // defer so the browser finishes layout after rotation/address-bar changes
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          this.sceneMgr.resize();
        });
      });
    };
    const scheduleResize = () => {
      if (resizePending) return;
      resizePending = true;
      setTimeout(applyResize, 80);
    };
    window.addEventListener("resize", scheduleResize);
    window.addEventListener("orientationchange", () => {
      try { this.touch.resetTouches(); } catch (e) { /* ignore */ }
      setTimeout(scheduleResize, 120);
      setTimeout(scheduleResize, 320);
      setTimeout(scheduleResize, 600);
    });
    if (window.screen && (window.screen as any).orientation) {
      try {
        (window.screen as any).orientation.addEventListener("change", () => {
          setTimeout(scheduleResize, 120);
          setTimeout(scheduleResize, 320);
        });
      } catch (e) { /* ignore */ }
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", scheduleResize);
    }
    // initial
    scheduleResize();

    // start loop
    const loop = (dt: number) => this.update(dt);
    this.sceneMgr.runRenderLoop(loop);

    this.showMenu();
  }

  showMenu(): void {
    this.phase = "menu";
    this.menuUI.show();
    this.prepUI.hide();
    this.hud.hide();
    this.touch.hide();
  }

  startPrep(mode: GameMode): void {
    this.mode = mode;
    this.menuUI.hide();
    this.phase = "prep";
    this.prepLeft = 8;
    // cleanup any leftover result screen
    document.querySelectorAll(".result-root").forEach((e) => e.remove());
    this.prepUI.show();
    this.touch.show();
  }

  beginMatch(loadout: { weapons: import("../combat/Inventory").WeaponId[]; bombs: number }): void {
    this.spread = 0;
    this.wasOutside = false;
    this.zoneSirenTimer = 0;
    // cleanup previous
    this.cleanupActors();
    // spawn
    const spawns = this.mapDef.spawns;
    const team0Spawns = spawns.team0;
    const team1Spawns = spawns.team1;
    // player on team0 slot 0
    const playerModel = new CharacterModel(this.sceneMgr.scene, this.sceneMgr.materials, 0, "Sen", true);
    const playerInv = new Inventory(loadout.weapons, loadout.bombs);
    this.player = new Actor("player", "Sen", false, 0, playerModel, playerInv);
    this.player.reset(team0Spawns[0], Math.PI / 2);
    this.actors.push(this.player);

    const teamSizes = this.mode === "1v1" ? 1 : 3;
    // allies (team0) bots
    for (let i = 1; i < teamSizes; i++) {
      const sp = team0Spawns[i % team0Spawns.length];
      const m = new CharacterModel(this.sceneMgr.scene, this.sceneMgr.materials, 0, `Müttefik ${i}`, false);
      const inv = new Inventory(randomLoadout(), 1 + (i % 2));
      const a = new Actor(`ally${i}`, `Müttefik ${i}`, true, 0, m, inv);
      a.reset(sp, Math.PI / 2);
      this.actors.push(a);
    }
    // enemies (team1)
    for (let i = 0; i < teamSizes; i++) {
      const sp = team1Spawns[i % team1Spawns.length];
      const m = new CharacterModel(this.sceneMgr.scene, this.sceneMgr.materials, 1, `Düşman ${i + 1}`, false);
      const inv = new Inventory(randomLoadout(), 1 + (i % 2));
      const a = new Actor(`enemy${i}`, `Düşman ${i + 1}`, true, 1, m, inv);
      a.reset(sp, -Math.PI / 2);
      this.actors.push(a);
    }

    // camera reset - force TPS
    this.camera.yaw = Math.PI / 2; this.camera.pitch = -0.05; this.camera.mode = "tps";
    this.camera.resetTpsSmoothing();
    this.prepUI.hide();
    document.querySelectorAll(".result-root").forEach((e) => e.remove());

    this.applyQuality(this.qualityLevel);
    this.phase = "playing";
    this.prepUI.hide();
    this.hud.show();
    this.matchTime = 0;
    this.zoneStarted = false;
    this.safeZone = new SafeZoneLogic(this.zoneCenter, DEFAULT_SEGMENTS);
    this.safeZoneMesh = null;
    this.buildSafeZoneVisual();
    this.hud.setTop(this.mode === "1v1" ? "1v1 Bot" : "3v3 Bot");
    this.touch.show();
  }

  cleanupActors(): void {
    for (const a of this.actors) a.model.dispose();
    this.actors = [];
    this.projectiles.dispose();
    this.projectiles = new ProjectileSystem(this.sceneMgr.scene, this.sceneMgr.materials);
    this.projectiles.setColliders(this.colliders);
  }

  buildMapMeshes(): void {
    const scene = this.sceneMgr.scene;
    const mats = this.sceneMgr.materials;
    const mf = this.mf;
    const md = this.mapDef;
    // floor
    const floor = mf.box("floor", 40, 0.1, 40, 0, -0.05, 0, "floor");
    mats.applyScale(floor.material as any, 20, 20);
    this.sceneMgr.receiveShadows(floor);
    // ceiling
    const ceil = mf.box("ceil", 40, 0.1, 40, 0, 6.05, 0, "wall");
    mats.applyScale(ceil.material as any, 8, 8);
    // walls
    const wN = mf.box("wN", 42, 6, 1, 0, 3, 20.5, "wall");
    mats.applyScale(wN.material as any, 8, 2);
    const wS = mf.box("wS", 42, 6, 1, 0, 3, -20.5, "wall");
    mats.applyScale(wS.material as any, 8, 2);
    const wW = mf.box("wW", 1, 6, 42, -20.5, 3, 0, "wall");
    mats.applyScale(wW.material as any, 8, 2);
    const wE = mf.box("wE", 1, 6, 42, 20.5, 3, 0, "wall");
    mats.applyScale(wE.material as any, 8, 2);

    for (const p of md.props) {
      if (p.kind === "floor" || p.kind === "ceiling" || p.kind.startsWith("wall")) continue;
      const kind = propMaterial(p.kind);
      if (p.kind === "blackboard") {
        const frame = mf.box("bb_frame_" + p.x, p.w + 0.18, p.h + 0.18, 0.06, p.x, p.h / 2 + 0.55, p.z, "wood");
        frame.material && mats.applyScale(frame.material as any, 2, 1);
        const board = mf.box("bb_board_" + p.x, p.w, p.h, p.d, p.x, p.h / 2 + 0.5, p.z, "chalkboard");
        mats.applyScale(board.material as any, 2, 1);
        // chalk tray
        const tray = mf.box("bb_tray_" + p.x, p.w * 0.9, 0.08, 0.12, p.x, 0.55, p.z - 0.08, "wood");
        continue;
      }
      if (p.kind === "door") {
        const frame = mf.box("door_frame_" + p.x, p.w + 0.16, p.h + 0.1, 0.16, p.x, p.h / 2, p.z, "trim");
        const leaf = mf.box("door_leaf_" + p.x, p.w, p.h, 0.08, p.x, p.h / 2, p.z, "door");
        const handle = mf.cyl("door_handle_" + p.x, 0.04, 0.06, p.x + p.w * 0.35, p.h * 0.45, p.z + 0.06, "metal");
        continue;
      }
      if (p.kind === "light") {
        const housing = mf.box("light_h_" + p.x + "_" + p.z, p.w + 0.2, 0.06, p.d + 0.12, p.x, 5.92, p.z, "plastic");
        const panel = mf.box("light_p_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, 5.85, p.z, "lamp");
        const mat = panel.material as any;
        if (mat) { mat.emissiveColor = new Color3(1, 0.95, 0.75); mat.emissiveIntensity = 1.4; }
        this.sceneMgr.addShadowCaster(panel);
        continue;
      }
      if (p.kind === "window") {
        const frame = mf.box("win_frame_" + p.x + "_" + p.z, Math.max(p.w, 0.12), p.h, Math.max(p.d, 0.12) + 0.06, p.x, 2.2, p.z, "trim");
        const glass = mf.box("win_glass_" + p.x + "_" + p.z, Math.max(p.w - 0.1, 0.05), p.h - 0.12, Math.max(p.d, 0.08), p.x, 2.2, p.z, "window");
        const mat = glass.material as any;
        if (mat) { mat.alpha = 0.45; }
        continue;
      }
      if (p.kind === "clock" || p.kind === "poster") {
        const frame = mf.box(p.kind + "_frame_" + p.x, p.w + 0.08, p.h + 0.08, p.d + 0.04, p.x, 2.4, p.z, "wood");
        const face = mf.box(p.kind + "_face_" + p.x, p.w, p.h, p.d, p.x, 2.4, p.z, p.kind === "poster" ? "poster" : "clock");
        continue;
      }
      // Detailed, non-boxy props
      if (p.kind === "desk" || p.kind === "teacherdesk") {
        const top = mf.box(p.kind + "_top_" + p.x + "_" + p.z, p.w, 0.06, p.d, p.x, p.h - 0.03, p.z, kind);
        mats.applyScale(top.material as any, p.w / 2, p.d / 2);
        // legs
        const legH = p.h - 0.06;
        for (const [lx, lz] of [[-p.w/2+0.12, -p.d/2+0.12],[p.w/2-0.12, -p.d/2+0.12],[-p.w/2+0.12, p.d/2-0.12],[p.w/2-0.12, p.d/2-0.12]]) {
          const leg = mf.cyl(p.kind + "_leg_" + p.x + "_" + p.z + "_" + lx, legH, 0.06, p.x + lx, legH/2, p.z + lz, "metal");
          this.sceneMgr.addShadowCaster(leg);
        }
        if (p.kind === "teacherdesk") {
          const drawer = mf.box("td_drawer_" + p.x, p.w * 0.9, 0.25, p.d * 0.4, p.x, p.h * 0.35, p.z + p.d * 0.1, "wood");
          mats.applyScale(drawer.material as any, 2, 1);
        }
        this.sceneMgr.receiveShadows(top);
        this.sceneMgr.addShadowCaster(top);
        continue;
      }
      if (p.kind === "chair") {
        const seat = mf.box("chair_seat_" + p.x + "_" + p.z, p.w, 0.06, p.d, p.x, p.h * 0.5, p.z, "chair");
        const back = mf.box("chair_back_" + p.x + "_" + p.z, p.w, p.h * 0.55, 0.06, p.x, p.h * 0.78, p.z - p.d/2 + 0.03, "chair");
        const legH = p.h * 0.5;
        for (const [lx, lz] of [[-p.w/2+0.06, -p.d/2+0.06],[p.w/2-0.06, -p.d/2+0.06],[-p.w/2+0.06, p.d/2-0.06],[p.w/2-0.06, p.d/2-0.06]]) {
          const leg = mf.cyl("chair_leg_" + p.x + "_" + p.z + "_" + lx, legH, 0.04, p.x + lx, legH/2, p.z + lz, "metal");
          this.sceneMgr.addShadowCaster(leg);
        }
        this.sceneMgr.receiveShadows(seat);
        this.sceneMgr.addShadowCaster(seat);
        continue;
      }
      if (p.kind === "locker" || p.kind === "cabinet") {
        const body = mf.box(p.kind + "_body_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, p.h/2, p.z, kind);
        mats.applyScale(body.material as any, 1, 1);
        // door split line
        const line = mf.box(p.kind + "_line_" + p.x + "_" + p.z, 0.02, p.h * 0.95, p.d + 0.01, p.x, p.h/2, p.z, "metal");
        // handle
        const handle = mf.cyl(p.kind + "_handle_" + p.x + "_" + p.z, 0.12, 0.04, p.x + p.w*0.3, p.h*0.5, p.z + p.d/2 + 0.04, "metal");
        handle.rotation.x = Math.PI/2;
        this.sceneMgr.receiveShadows(body);
        this.sceneMgr.addShadowCaster(body);
        continue;
      }
      if (p.kind === "bookcase") {
        const body = mf.box("bookcase_body_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, p.h/2, p.z, kind);
        mats.applyScale(body.material as any, p.w/2, p.d/2);
        // shelves
        for (let s = 1; s <= 3; s++) {
          const shelf = mf.box("bookcase_shelf_" + p.x + "_" + p.z + "_" + s, p.w * 0.95, 0.04, p.d * 0.9, p.x, (p.h/4)*s, p.z, "wood");
          mats.applyScale(shelf.material as any, 2, 1);
        }
        this.sceneMgr.receiveShadows(body);
        this.sceneMgr.addShadowCaster(body);
        continue;
      }
      const y = p.h / 2;
      const m = mf.box(p.kind + "_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, y, p.z, kind);
      if (kind === "poster" || kind === "clock") { /* frame handled earlier? no */ }
      this.sceneMgr.receiveShadows(m);
      if (p.kind !== "poster" && p.kind !== "clock" && p.kind !== "window" && p.kind !== "light") {
        this.sceneMgr.addShadowCaster(m);
      }
    }
  }

  buildSafeZoneVisual(): void {
    if (this.safeZoneRing) { this.safeZoneRing.dispose(); this.safeZoneRing = null; }
    if (!this.safeZone) return;
    const r = this.safeZone.radius;
    const ring = MeshBuilder.CreateTorus("zoneRing", { diameter: r * 2, thickness: 0.16, tessellation: 96 }, this.sceneMgr.scene);
    ring.position.set(this.safeZone.center.x, 0.08, this.safeZone.center.z);
    const mat = new StandardMaterial("zoneMat", this.sceneMgr.scene);
    mat.emissiveColor = new Color3(1, 0.9, 0.2);
    mat.disableLighting = true;
    mat.alpha = 0.9;
    ring.material = mat;
    (ring as any)._baseR = this.safeZone.radius;
    this.safeZoneRing = ring;
    // second inner ring (target) when shrinking omitted
  }

  private frameCounter = 0;
  effectiveQualitySettings(): QualitySettings {
    const qs = settingsFor(this.qualityLevel);
    if (this.mode === "3v3") {
      if (this.qualityLevel === "low") { qs.hardwareScalingLevel = 3.0; qs.particles = "min"; }
      else if (this.qualityLevel === "mid") { qs.hardwareScalingLevel = 1.5; qs.particles = "min"; }
    }
    return qs;
  }
  applyQuality(q: QualityLevel): void {
    this.qualityLevel = q;
    const qs = this.effectiveQualitySettings();
    saveQuality(q);
    this.sceneMgr.applyQuality(qs);
    this.effects.setQuality(qs);
  }

  update(dt: number): void {
    this.lastDt = dt;
    if (this.phase === "menu" || this.phase === "ended") {
      this.input.endFrame();
      return;
    }
    if (this.phase === "prep") {
      this.prepLeft -= dt;
      this.prepUI.setTimer(this.prepLeft);
      if (this.prepLeft <= 0) {
        // auto begin with default loadout
        this.beginMatch({ weapons: ["silgi", "kalem"] as import("../combat/Inventory").WeaponId[], bombs: 2 });
      }
      this.input.endFrame();
      return;
    }
    // playing
    this.matchTime += dt;
    // safe zone starts after 12s
    if (!this.zoneStarted && this.matchTime > 12) {
      this.zoneStarted = true;
      this.audio.play("zone");
    }
    if (this.zoneStarted) {
      this.safeZone.update(dt);
      // update ring only when radius changed (avoid per-frame rebuild)
      if (this.safeZoneRing) {
        const baseR = (this.safeZoneRing as any)._baseR || 1;
        const target = this.safeZone.radius / baseR;
        if (Math.abs(this.safeZoneRing.scaling.x - target) > 0.001) {
          this.safeZoneRing.scaling.setAll(target);
        }
      }
    }

    const ctx = {
      colliders: this.colliders,
      safeZone: this.safeZone,
      slipZones: this.projectiles.slipZones(),
    };

    this.frameCounter++;
    // controllers
    for (const a of this.actors) {
      if (!a.alive) continue;
      if (a.isBot) {
        this.botCtrl.update(dt, a, this.actors, ctx as any);
        // animate distant bots only every 2 frames
        const d = Math.hypot(a.pos.x - this.player.pos.x, a.pos.z - this.player.pos.z);
        if (d > 15 && (this.frameCounter % 2 === 1)) {
          a.skipAnimate = true;
        }
      }
      // bomb throw
      if (a.wantBomb && a.inv.bombs > 0) {
        const aim = a.isBot ? { origin: a.aimOrigin, dir: a.aimDir } : this.camera.getAim();
        this.projectiles.throwBomb(a.id, aim.origin, aim.dir);
        a.inv.bombs = Math.max(0, a.inv.bombs - 1);
        a.wantBomb = false;
        if (a === this.player) this.audio.play("bomb");
      }
      a.step(dt, ctx as any, this.input, a === this.player ? this.camera : null);
    }

    // firing
    for (const a of this.actors) {
      if (!a.alive) continue;
      if (!a.wantFire) continue;
      if (a.fireTimer > 0) continue;
      a.model.playRecoil();
      const mz = a.model.muzzleWorldPos();
      if (!this.input.touchActive) this.effects.muzzleFlash(new Vector3(mz.x, mz.y, mz.z));
      if (a === this.player) { this.audio.ensure(); this.audio.play("shoot"); this.camera.shake(0.05); this.spread = 1; this.player.shotsFired++; }
      const aimOrigin = a.isBot ? a.aimOrigin : this.player.aimOrigin;
      const aimDir = a.isBot ? a.aimDir : this.player.aimDir;
      const res = this.weapons.fire(a, this.actors, ctx as any, aimOrigin, aimDir, (from: any, to: any, color: string) => {
        this.effects.tracer(new Vector3(from.x, from.y, from.z), new Vector3(to.x, to.y, to.z), color);
      });
      // melee slash effect
      const wid = a.inv.current;
      if (wid === "kalem" && res.length > 0) {
        this.effects.slash(new Vector3(a.pos.x, a.pos.y, a.pos.z), a.yaw, "#f6d34a");
      }
      // hitmarker + kill feed for player shots
      for (const r of res) {
        if (r.hit && a === this.player) {
          this.player.hits++;
          if (r.headshot) this.player.headshots++;
          this.hud.hitmarker();
          if (!this.input.touchActive) this.effects.sparks(new Vector3(r.point!.x, r.point!.y, r.point!.z), r.headshot ? "#ffd23f" : "#ffffff");
          this.audio.play(r.headshot ? "headshot" : "hit");
          this.camera.shake(r.headshot ? 0.12 : 0.08);
          if (r.killedId) {
            this.hud.addKill(`Sen → ${this.actorName(r.killedId)}`);
            this.effects.deathBurst(new Vector3(r.point!.x, r.point!.y, r.point!.z), "#ff4d4d");
            this.audio.play("death");
            this.camera.shake(0.2);
          }
        }
        if (r.hit && a !== this.player && r.killedId === this.player.id) {
          this.hud.addKill(`${a.name} → Sen`);
          this.effects.deathBurst(new Vector3(this.player.pos.x, this.player.pos.y + 1, this.player.pos.z), "#ff4d4d");
          this.audio.play("death");
          this.camera.shake(0.22);
        }
      }
      a.wantFire = false;
    }

    // projectiles
    this.projectiles.update(dt);

    // slip splash for player if on slip
    const slipZones = ctx.slipZones;
    const onSlip = slipZones.some((z) => {
      const dx = this.player.pos.x - z.x, dz = this.player.pos.z - z.z;
      return dx * dx + dz * dz < z.radius * z.radius;
    });
    if (onSlip && this.player.alive) {
      if (Math.random() < 0.05) this.effects.slipSplash(new Vector3(this.player.pos.x, 0.1, this.player.pos.z));
    }


    // bot deaths → kill feed already handled; also bots may kill bots
    for (const a of this.actors) {
      if (!a.alive && a.lastAttackerId && !(a as any)._deathReported) {
        (a as any)._deathReported = true;
        const attacker = this.actors.find((x) => x.id === a.lastAttackerId);
        if (attacker && attacker !== this.player && a !== this.player) {
          // optional: feed only if player team involved
        }
      }
    }

    // footstep sound
    if (this.player.alive && (Math.abs(this.player.moveInput.x) + Math.abs(this.player.moveInput.z)) > 0.1) {
      this.audio.play("step");
    }
    // mouse look
    this.camera.addLook(this.input.mouseDX, this.input.mouseDY, this.sensitivity);
    if (this.input.touchActive) {
      this.camera.addLook(this.input.touch.lookDX, this.input.touch.lookDY, this.sensitivity);
    }
    // camera update
    this.camera.update(this.player.pos, dt);
    // fps viewmodel weapon
    this.camera.setViewModelWeapon(this.camera.mode === "fps" ? this.player.inv.current : null);

    // character visuals: weapons/shield/fps hide
    for (const a of this.actors) {
      a.model.setFpsMode(a === this.player && this.camera.mode === "fps");
      a.model.setWeaponVisual(a.inv.current);
      a.model.setShieldVisual(a.shield.active);
    }

    // effects update
    this.effects.update(dt);

    // HUD update
    this.hud.setHp(this.player.hp);
    this.hud.setShield(this.shieldHp());
    this.hud.setSlots(this.player.inv.weapons, this.player.inv.selected, this.player.inv.bombs);
    const alive0 = this.actors.filter((a) => a.alive && a.team === 0).length;
    const alive1 = this.actors.filter((a) => a.alive && a.team === 1).length;
    const compact = window.innerWidth <= 430;
    const zoneTxt = this.zoneStarted
      ? (compact ? `${Math.ceil(this.safeZone.radius)}m` : `Zil: ${Math.ceil(this.safeZone.radius)}m`)
      : (compact ? "12s" : "Zil: 12s");
    this.hud.setTop(`${alive0}-${alive1} · ${zoneTxt} · ${Math.ceil(this.matchLimit - this.matchTime)}s`);
    // crosshair spread decay
    this.spread = Math.max(0, this.spread - dt * 2.5);
    this.hud.setSpread(this.spread);
    // zone edge warning + siren (abartısız), combined with low-HP vignette
    if (this.zoneStarted && this.player.alive) {
      const outside = this.safeZone.isOutside(this.player.pos.x, this.player.pos.z);
      const dx = this.player.pos.x - this.safeZone.center.x;
      const dz = this.player.pos.z - this.safeZone.center.z;
      const distToCenter = Math.hypot(dx, dz);
      const nearEdge = distToCenter > this.safeZone.radius - 3;
      const hpVignette = this.player.hp < 30 ? 0.6 - (this.player.hp / 30) * 0.4 : 0;
      const zoneVignette = (outside || nearEdge) ? (outside ? 0.7 : 0.4) : 0;
      this.hud.vignette.style.opacity = String(Math.max(hpVignette, zoneVignette));
      if (outside && !this.wasOutside) {
        this.audio.play("siren");
      }
      this.wasOutside = outside;
      if (outside) {
        this.zoneSirenTimer -= dt;
        if (this.zoneSirenTimer <= 0) {
          this.zoneSirenTimer = 4;
          this.audio.play("siren");
        }
      }
    }
    // fps counter
    if (this.fpsEnabled) {
      const fps = dt > 0 ? 1 / dt : 60;
      this.fpsSmooth += (fps - this.fpsSmooth) * Math.min(1, dt * 4);
      this.hud.setFps(this.fpsSmooth);
    }

    // win check
    if (alive1 === 0) this.endMatch(true);
    else if (alive0 === 0) this.endMatch(false);
    else if (this.matchTime >= this.matchLimit) {
      // team with more alive / hp
      const hp0 = this.actors.filter((a) => a.team === 0).reduce((s, a) => s + a.hp, 0);
      const hp1 = this.actors.filter((a) => a.team === 1).reduce((s, a) => s + a.hp, 0);
      this.endMatch(hp0 >= hp1);
    }
    this.input.endFrame();
  }

  shieldHp(): number { return this.player.shield.hp; }

  rebuildZoneRing(): void {
    if (!this.safeZoneRing) { this.buildSafeZoneVisual(); return; }
    const r = this.safeZone.radius;
    // recreate torus with new diameter (scaling a torus changes thickness too; acceptable)
    this.safeZoneRing.scaling.setAll(r / (this.safeZoneRing as any)._baseR);
  }

  actorName(id: string): string {
    return this.actors.find((a) => a.id === id)?.name ?? id;
  }

  endMatch(win: boolean): void {
    if (this.phase === "ended") return;
    this.phase = "ended";
    this.input.releaseLock();
    const kills = this.player.kills;
    const dmg = Math.round(this.player.damageDealt);
    const time = Math.ceil(this.matchTime);
    const shots = this.player.shotsFired;
    const hits = this.player.hits;
    const hs = this.player.headshots;
    const acc = shots > 0 ? Math.round((hits / shots) * 100) : 0;
    const teamKills0 = this.actors.filter((a) => a.team === 0).reduce((s, a) => s + a.kills, 0);
    const teamKills1 = this.actors.filter((a) => a.team === 1).reduce((s, a) => s + a.kills, 0);
    // result UI
    const root = document.createElement("div");
    root.className = "result-root";
    root.innerHTML = `
      <div class="result-card">
        <h2 class="result-title ${win ? "win" : "lose"}">${win ? "KAZANDIN!" : "KAYBETTIN"}</h2>
        <div class="result-stats">
          <div class="stat-row"><span>Skor</span><span>${teamKills0} - ${teamKills1}</span></div>
          <div class="stat-row"><span>Öldürme</span><span>${kills}</span></div>
          <div class="stat-row"><span>Verilen hasar</span><span>${dmg}</span></div>
          <div class="stat-row"><span>İsabet</span><span>${hits}/${shots} (%${acc})</span></div>
          <div class="stat-row"><span>Kafa vuruşu</span><span>${hs}</span></div>
          <div class="stat-row"><span>Süre</span><span>${time}s</span></div>
          <div class="stat-row"><span>Mod</span><span>${this.mode === "1v1" ? "1v1 Bot" : "3v3 Bot"}</span></div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center">
          <button class="btn primary" id="replayBtn">Tekrar Oyna</button>
          <button class="btn" id="menuBtn">Ana Menü</button>
        </div>
      </div>
    `;
    this.uiRoot.appendChild(root);
    root.querySelector("#replayBtn")!.addEventListener("click", () => {
      root.remove();
      this.startPrep(this.mode);
    });
    root.querySelector("#menuBtn")!.addEventListener("click", () => {
      root.remove();
      this.showMenu();
    });
  }

  dispose(): void {
    this.sceneMgr.dispose();
  }
}

function propMaterial(kind: string): string {
  switch (kind) {
    case "desk": case "teacherdesk": return "desk";
    case "chair": return "chair";
    case "locker": return "locker";
    case "bookcase": return "bookcase";
    case "cabinet": return "cabinet";
    case "poster": return "poster";
    case "blackboard": return "chalkboard";
    case "clock": return "clock";
    case "window": return "window";
    case "light": return "lamp";
    case "trim": return "trim";
    case "door": return "door";
    default: return "wood";
  }
}

function randomLoadout(): import("../combat/Inventory").WeaponId[] {
  const opts: import("../combat/Inventory").WeaponId[][] = [["silgi", "kalem"], ["cetvel", "kalem"], ["silgi", "deneme"], ["cetvel", "deneme"]];
  return opts[Math.floor(Math.random() * opts.length)];
}
