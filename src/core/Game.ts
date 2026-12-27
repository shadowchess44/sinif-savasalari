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
import { SettingsUI } from "../ui/SettingsUI";
import { MeshFactory } from "../render/MeshFactory";
import type { GameMode, QualityLevel } from "../models/types";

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
  mode: GameMode = "1v1";
  phase: "menu" | "prep" | "playing" | "ended" = "menu";
  prepTime = 20;
  prepLeft = 20;
  matchTime = 0;
  matchLimit = 240;
  zoneStarted = false;
  private loopHandle = 0;
  private lastDt = 0;
  zoneCenter = { x: 3, z: -2 };
  sensitivity = 1;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas; this.uiRoot = uiRoot;
    this.input = new Input();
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

    this.menuUI = new MenuUI(uiRoot, (m) => this.startPrep(m), () => this.settings.show());
    this.prepUI = new PrepUI(uiRoot, (l) => this.beginMatch(l));
    this.hud = new HUD(uiRoot);
    this.touch = new TouchControls(uiRoot, this.input);
    this.settings = new SettingsUI(uiRoot, (q) => this.applyQuality(q), (v) => { this.sensitivity = v; localStorage.setItem("sinif-savasalari-sens", String(v)); });

    this.mapDef = buildClassroom();
    this.colliders = this.mapDef.colliders;
    this.projectiles.setColliders(this.colliders);
    this.buildMapMeshes();
    this.buildSafeZoneVisual();

    this.input.touchActive = false;
    if ("ontouchstart" in window) { this.input.touchActive = true; this.touch.show(); }

    canvas.addEventListener("click", () => {
      if (this.phase === "playing" || this.phase === "prep") {
        this.input.requestLock(canvas);
      }
    });

    window.addEventListener("resize", () => this.sceneMgr.resize());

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
    this.prepLeft = 20;
    this.prepUI.show();
    this.touch.show();
  }

  beginMatch(loadout: { weapons: import("../combat/Inventory").WeaponId[]; bombs: number }): void {
    this.cleanupActors();
    const spawns = this.mapDef.spawns;
    const team0Spawns = spawns.team0;
    const team1Spawns = spawns.team1;
    const playerModel = new CharacterModel(this.sceneMgr.scene, this.sceneMgr.materials, 0, "Sen", true);
    const playerInv = new Inventory(loadout.weapons, loadout.bombs);
    this.player = new Actor("player", "Sen", false, 0, playerModel, playerInv);
    this.player.reset(team0Spawns[0], Math.PI / 2);
    this.actors.push(this.player);

    const teamSizes = this.mode === "1v1" ? 1 : 3;
    for (let i = 1; i < teamSizes; i++) {
      const sp = team0Spawns[i % team0Spawns.length];
      const m = new CharacterModel(this.sceneMgr.scene, this.sceneMgr.materials, 0, `Müttefik ${i}`, false);
      const inv = new Inventory(randomLoadout(), 1 + (i % 2));
      const a = new Actor(`ally${i}`, `Müttefik ${i}`, true, 0, m, inv);
      a.reset(sp, Math.PI / 2);
      this.actors.push(a);
    }
    for (let i = 0; i < teamSizes; i++) {
      const sp = team1Spawns[i % team1Spawns.length];
      const m = new CharacterModel(this.sceneMgr.scene, this.sceneMgr.materials, 1, `Düşman ${i + 1}`, false);
      const inv = new Inventory(randomLoadout(), 1 + (i % 2));
      const a = new Actor(`enemy${i}`, `Düşman ${i + 1}`, true, 1, m, inv);
      a.reset(sp, -Math.PI / 2);
      this.actors.push(a);
    }

    this.camera.yaw = Math.PI / 2; this.camera.pitch = -0.05; this.camera.mode = "tps";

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
    const floor = mf.box("floor", 40, 0.1, 40, 0, -0.05, 0, "floor");
    mats.applyScale(floor.material as any, 20, 20);
    this.sceneMgr.receiveShadows(floor);
    const ceil = mf.box("ceil", 40, 0.1, 40, 0, 6.05, 0, "wall");
    mats.applyScale(ceil.material as any, 8, 8);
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
        const m = mf.box(p.kind + "_" + p.x, p.w, p.h, p.d, p.x, p.h / 2 + 0.5, p.z, "chalkboard");
        mats.applyScale(m.material as any, 2, 1);
        continue;
      }
      if (p.kind === "light") {
        const m = mf.box("light_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, 5.85, p.z, "plastic");
        const mat = m.material as any;
        if (mat) { mat.emissiveColor = new Color3(1, 0.95, 0.8); }
        continue;
      }
      if (p.kind === "window") {
        const m = mf.box("win_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, 2.2, p.z, "plastic");
        const mat = m.material as any;
        if (mat) { mat.alpha = 0.35; mat.diffuseColor = new Color3(0.6, 0.8, 1); }
        continue;
      }
      if (p.kind === "clock" || p.kind === "poster") {
        const m = mf.box(p.kind + "_" + p.x, p.w, p.h, p.d, p.x, 2.4, p.z, p.kind === "poster" ? "poster" : "metal");
        continue;
      }
      const y = p.h / 2;
      const m = mf.box(p.kind + "_" + p.x + "_" + p.z, p.w, p.h, p.d, p.x, y, p.z, kind);
      if (kind === "desk" || kind === "teacherdesk" || kind === "bookcase") mats.applyScale(m.material as any, p.w / 2, p.d / 2);
      if (p.kind === "chair") mats.applyScale(m.material as any, 1, 1);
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
  }

  applyQuality(q: QualityLevel): void {
    this.qualityLevel = q;
    const qs = settingsFor(q);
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
        this.beginMatch({ weapons: ["silgi", "kalem"] as import("../combat/Inventory").WeaponId[], bombs: 2 });
      }
      this.input.endFrame();
      return;
    }
    this.matchTime += dt;
    if (!this.zoneStarted && this.matchTime > 12) {
      this.zoneStarted = true;
    }
    if (this.zoneStarted) {
      this.safeZone.update(dt);
      if (this.safeZoneRing) {
        this.safeZoneRing.scaling.setAll(this.safeZone.radius / (this.safeZoneRing as any)._baseR || 1);
      }
      this.rebuildZoneRing();
    }

    const ctx = {
      colliders: this.colliders,
      safeZone: this.safeZone,
      slipZones: this.projectiles.slipZones(),
    };

    for (const a of this.actors) {
      if (!a.alive) continue;
      if (a.isBot) {
        this.botCtrl.update(dt, a, this.actors, ctx as any);
      }
      if (a.wantBomb && a.inv.bombs > 0) {
        const aim = a.isBot ? { origin: a.aimOrigin, dir: a.aimDir } : this.camera.getAim();
        this.projectiles.throwBomb(a.id, aim.origin, aim.dir);
        a.inv.bombs = Math.max(0, a.inv.bombs - 1);
        a.wantBomb = false;
      }
      a.step(dt, ctx as any, this.input, a === this.player ? this.camera : null);
    }

    for (const a of this.actors) {
      if (!a.alive) continue;
      if (!a.wantFire) continue;
      if (a.fireTimer > 0) continue;
      const aimOrigin = a.isBot ? a.aimOrigin : this.player.aimOrigin;
      const aimDir = a.isBot ? a.aimDir : this.player.aimDir;
      const res = this.weapons.fire(a, this.actors, ctx as any, aimOrigin, aimDir, (from: any, to: any, color: string) => {
        this.effects.tracer(new Vector3(from.x, from.y, from.z), new Vector3(to.x, to.y, to.z), color);
      });
      const wid = a.inv.current;
      if (wid === "kalem" && res.length > 0) {
        this.effects.slash(new Vector3(a.pos.x, a.pos.y, a.pos.z), a.yaw, "#f6d34a");
      }
      for (const r of res) {
        if (r.hit && a === this.player) {
          this.hud.hitmarker();
          this.effects.sparks(new Vector3(r.point!.x, r.point!.y, r.point!.z), r.headshot ? "#ffd23f" : "#ffffff");
          if (r.killedId) {
            this.hud.addKill(`Sen → ${this.actorName(r.killedId)}`);
            this.effects.deathBurst(new Vector3(r.point!.x, r.point!.y, r.point!.z), "#ff4d4d");
          }
        }
        if (r.hit && a !== this.player && r.killedId === this.player.id) {
          this.hud.addKill(`${a.name} → Sen`);
          this.effects.deathBurst(new Vector3(this.player.pos.x, this.player.pos.y + 1, this.player.pos.z), "#ff4d4d");
        }
      }
      a.wantFire = false;
    }

    this.projectiles.update(dt);

    const slipZones = this.projectiles.slipZones();
    const onSlip = slipZones.some((z) => {
      const dx = this.player.pos.x - z.x, dz = this.player.pos.z - z.z;
      return dx * dx + dz * dz < z.radius * z.radius;
    });
    if (onSlip && this.player.alive) {
      if (Math.random() < 0.05) this.effects.slipSplash(new Vector3(this.player.pos.x, 0.1, this.player.pos.z));
    }

    for (const a of this.actors) {
      if (!a.alive && a.lastAttackerId && !(a as any)._deathReported) {
        (a as any)._deathReported = true;
      }
    }

    this.camera.addLook(this.input.mouseDX, this.input.mouseDY, this.sensitivity);
    if (this.input.touchActive) {
      this.camera.addLook(this.input.touch.lookDX, this.input.touch.lookDY, this.sensitivity);
    }
    this.camera.update(this.player.pos, dt);
    this.camera.setViewModelWeapon(this.camera.mode === "fps" ? this.player.inv.current : null);

    for (const a of this.actors) {
      a.model.setFpsMode(a === this.player && this.camera.mode === "fps");
      a.model.setWeaponVisual(a.inv.current);
      a.model.setShieldVisual(a.shield.active);
    }

    this.effects.update(dt);

    this.hud.setHp(this.player.hp);
    this.hud.setShield(this.shieldHp());
    this.hud.setSlots(this.player.inv.weapons, this.player.inv.selected, this.player.inv.bombs);
    const alive0 = this.actors.filter((a) => a.alive && a.team === 0).length;
    const alive1 = this.actors.filter((a) => a.alive && a.team === 1).length;
    const zoneTxt = this.zoneStarted ? `Zil: ${Math.ceil(this.safeZone.radius)}m` : "Zil: 12s";
    this.hud.setTop(`${alive0} - ${alive1} · ${zoneTxt} · ${Math.ceil(this.matchLimit - this.matchTime)}s`);

    if (alive1 === 0) this.endMatch(true);
    else if (alive0 === 0) this.endMatch(false);
    else if (this.matchTime >= this.matchLimit) {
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
    const root = document.createElement("div");
    root.className = "result-root";
    root.innerHTML = `
      <div class="result-card">
        <h2 class="result-title ${win ? "win" : "lose"}">${win ? "KAZANDIN!" : "KAYBETTIN"}</h2>
        <div class="result-stats">
          Öldürme: ${kills}<br/>
          Verilen hasar: ${dmg}<br/>
          Süre: ${time}s<br/>
          Mod: ${this.mode === "1v1" ? "1v1 Bot" : "3v3 Bot"}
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
    default: return "wood";
  }
}

function randomLoadout(): import("../combat/Inventory").WeaponId[] {
  const opts: import("../combat/Inventory").WeaponId[][] = [["silgi", "kalem"], ["cetvel", "kalem"], ["silgi", "deneme"], ["cetvel", "deneme"]];
  return opts[Math.floor(Math.random() * opts.length)];
}
