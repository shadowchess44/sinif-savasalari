import { Vector3 } from "@babylonjs/core";
import type { MaterialLibrary } from "../render/PBRMaterials";
import type { CharacterModel } from "./CharacterModel";
import { resolveCircle } from "../world/MapDefs";
import { KnockbackPhysics } from "./KnockbackPhysics";
import { Inventory } from "../combat/Inventory";
import { ShieldSystem } from "../combat/ShieldSystem";
import type { Input } from "../core/Input";
import type { CameraRig } from "./CameraRig";

export interface ActorContext {
  colliders: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }[];
  safeZone: { isOutside: (x: number, z: number) => boolean; damagePerSec: number; center: { x: number; z: number } };
  slipZones: { x: number; z: number; radius: number }[];
}

export class Actor {
  id: string;
  name: string;
  isBot: boolean;
  team: 0 | 1;
  hp = 100;
  maxHp = 100;
  pos = { x: 0, y: 0, z: 0 };
  yaw = 0;
  pitch = 0;
  alive = true;
  kills = 0;
  damageDealt = 0;
  model: CharacterModel;
  inv: Inventory;
  shield: ShieldSystem;
  knock: KnockbackPhysics;
  vy = 0;
  grounded = true;
  stun = 0;
  fireTimer = 0;
  dashCd = 0;
  dashVel = { x: 0, z: 0 };
  dashTimer = 0;
  slipTimer = 0;
  lastAttackerId: string | null = null;
  lastDamageTime = 0;
  // intent (set by controller)
  moveInput = { x: 0, z: 0 };
  wantJump = false;
  wantDash = false;
  wantFire = false;
  wantBomb = false;
  wantShield = false;
  aimYaw = 0;
  aimPitch = 0;
  aimOrigin = { x: 0, y: 0, z: 0 };
  aimDir = { x: 0, y: 0, z: 1 };
  aimTarget = { x: 0, y: 0, z: 10 };
  aiming = false;
  skipAnimate = false;
  selectedWeaponOverride: string | null = null;
  botTargetId: string | null = null;
  botState: "zone" | "hunt" | "engage" | "cover" = "hunt";
  botReaction = 0;
  botAimError = { x: 0, y: 0 };
  botLastKnown = { x: 0, z: 0, t: 0 };
  botAliveTime = 0;

  constructor(id: string, name: string, isBot: boolean, team: 0 | 1, model: CharacterModel, inv: Inventory) {
    this.id = id; this.name = name; this.isBot = isBot; this.team = team;
    this.model = model; this.inv = inv; this.shield = new ShieldSystem(); this.knock = new KnockbackPhysics();
  }

  reset(pos: { x: number; z: number }, yaw: number): void {
    this.hp = 100; this.alive = true; this.kills = 0; this.damageDealt = 0;
    this.pos = { x: pos.x, y: 0, z: pos.z }; this.yaw = yaw; this.pitch = 0;
    this.vy = 0; this.grounded = true; this.stun = 0; this.fireTimer = 0; this.dashCd = 0;
    this.dashVel = { x: 0, z: 0 }; this.dashTimer = 0; this.slipTimer = 0;     this.lastAttackerId = null;
    this.botAliveTime = 0;
    this.moveInput = { x: 0, z: 0 }; this.wantJump = false; this.wantDash = false; this.wantFire = false;
    this.wantBomb = false; this.wantShield = false;
    this.shield = new ShieldSystem(); this.knock.reset();
    this.model.setStunned(false);
  }

  step(dt: number, ctx: ActorContext, input: Input | null, camera: CameraRig | null): void {
    if (!this.alive) return;

    // human control
    if (!this.isBot && input && camera) {
      this.handleHumanInput(dt, input, camera);
    }

    // stun timers
    if (this.stun > 0) this.stun = Math.max(0, this.stun - dt);
    this.model.setStunned(this.stun > 0);

    // slip zone effect on movement control
    const onSlip = ctx.slipZones.some((z) => {
      const dx = this.pos.x - z.x, dz = this.pos.z - z.z;
      return dx * dx + dz * dz < z.radius * z.radius;
    });
    if (onSlip) this.slipTimer = 0.3; else this.slipTimer = Math.max(0, this.slipTimer - dt);

    // fire timer
    if (this.fireTimer > 0) this.fireTimer = Math.max(0, this.fireTimer - dt);
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt);

    // dash
    if (this.wantDash && this.dashCd <= 0 && this.stun <= 0) {
      const dashStrength = this.inv.current === "kalem" ? 15 : 12;
      const cd = this.inv.current === "kalem" ? 0.85 : 1.5;
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      this.dashVel.x = fx * dashStrength;
      this.dashVel.z = fz * dashStrength;
      this.dashTimer = 0.18;
      this.dashCd = cd;
    }
    this.wantDash = false;

    // shield use
    if (this.wantShield && this.inv.has("deneme")) {
      if (this.shield.activate()) {
        this.model.setShieldVisual(true);
      }
    }
    this.wantShield = false;

    // movement velocity
    let mx = this.moveInput.x, mz = this.moveInput.z;
    const moving = Math.hypot(mx, mz) > 0.01;
    if (this.stun > 0) { mx = 0; mz = 0; }
    // slip: reduce control
    const control = this.slipTimer > 0 ? 0.25 : 1.0;
    const speed = 5.0;
    let vx = mx * speed * control;
    let vz = mz * speed * control;
    // add dash velocity (decays)
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const k = this.dashTimer / 0.18;
      vx += this.dashVel.x * k;
      vz += this.dashVel.z * k;
    }
    // slip momentum: keep previous velocity when control low (simple: blend)
    // apply knockback
    const kr = this.knock.update(dt, { x: this.pos.x, y: this.pos.y, z: this.pos.z }, 0.4, ctx.colliders);
    this.pos = kr.pos;
    if (kr.bounced) {
      this.stun = Math.max(this.stun, 0.45);
      this.model.setStunned(true);
    }

    // horizontal movement integration with collision
    const nx = this.pos.x + vx * dt;
    const nz = this.pos.z + vz * dt;
    const res = resolveCircle({ x: nx, z: nz }, 0.4, ctx.colliders);
    this.pos.x = res.x; this.pos.z = res.z;

    // jump
    if (this.grounded && this.wantJump && this.stun <= 0) {
      this.vy = 7.2; this.grounded = false;
    }
    this.wantJump = false;
    if (!this.grounded) {
      this.vy -= 22 * dt;
      this.pos.y += this.vy * dt;
      if (this.pos.y <= 0) { this.pos.y = 0; this.vy = 0; this.grounded = true; }
    } else {
      this.pos.y = 0;
    }

    // safe zone damage
    if (ctx.safeZone.isOutside(this.pos.x, this.pos.z)) {
      const dmg = ctx.safeZone.damagePerSec * dt;
      this.applyDamage(dmg, null, { x: 0, y: 0, z: 0 }, 0);
    }

    // shield update
    this.shield.update(dt);
    if (!this.shield.active && this.shield.broken) {
      this.model.setShieldVisual(false);
      this.shield.broken = false;
    }
    if (!this.shield.active && this.shield.hp <= 0) {
      // ensure visual removed when expired
      this.model.setShieldVisual(false);
    }
    if (this.shield.active) this.model.setShieldVisual(true); else this.model.setShieldVisual(false);

    // facing
    if (this.isBot) {
      this.yaw = this.aimYaw;
    } else if (camera) {
      this.yaw = camera.yaw;
      this.pitch = camera.pitch;
    }

    // visual sync (body yaw is smoothed inside the model)
    this.model.parts.root.position.set(this.pos.x, this.pos.y, this.pos.z);
    const speedMag = moving ? speed : (Math.hypot(vx, vz));
    if (!this.skipAnimate) this.model.animate(dt, speedMag, this.grounded, this.yaw, this.aiming);
    this.skipAnimate = false;
    this.model.setWeaponVisual(this.inv.current);
  }

  handleHumanInput(dt: number, input: Input, camera: CameraRig): void {
    // movement relative to camera yaw
    let fx = 0, fz = 0;
    if (input.keys.has("KeyW")) { fx += Math.sin(camera.yaw); fz += Math.cos(camera.yaw); }
    if (input.keys.has("KeyS")) { fx -= Math.sin(camera.yaw); fz -= Math.cos(camera.yaw); }
    if (input.keys.has("KeyA")) { fx += Math.sin(camera.yaw - Math.PI / 2); fz += Math.cos(camera.yaw - Math.PI / 2); }
    if (input.keys.has("KeyD")) { fx += Math.sin(camera.yaw + Math.PI / 2); fz += Math.cos(camera.yaw + Math.PI / 2); }
    const len = Math.hypot(fx, fz);
    if (len > 0) { this.moveInput.x = fx / len; this.moveInput.z = fz / len; }
    else { this.moveInput.x = 0; this.moveInput.z = 0; }

    // touch
    if (input.touchActive) {
      const tx = input.touch.moveX, ty = input.touch.moveY;
      // move relative to camera
      const f = new Vector3(Math.sin(camera.yaw), 0, Math.cos(camera.yaw));
      const r = new Vector3(Math.cos(camera.yaw), 0, -Math.sin(camera.yaw));
      const mv = f.scale(-ty).add(r.scale(tx));
      const ml = Math.hypot(mv.x, mv.z);
      if (ml > 0.05) { this.moveInput.x = mv.x / ml; this.moveInput.z = mv.z / ml; }
      else { this.moveInput.x = 0; this.moveInput.z = 0; }
    }

    if (input.pressed("Space")) this.wantJump = true;
    if (input.touch.jump) this.wantJump = true;
    if (input.pressed("ShiftLeft") || input.pressed("ShiftRight")) this.wantDash = true;
    if (input.touch.dash) this.wantDash = true;
    if (input.pressed("KeyQ")) this.wantBomb = true;
    if (input.touch.bomb) this.wantBomb = true;
    if (input.pressed("KeyE")) this.wantShield = true;
    if (input.touch.shield) this.wantShield = true;

    if (input.pressed("Digit1")) this.inv.select(0);
    if (input.pressed("Digit2")) this.inv.select(1);
    if (input.touch.weapon1) this.inv.select(0);
    if (input.touch.weapon2) this.inv.select(1);
    if (input.pressed("KeyC")) camera.toggleMode();
    if (input.touch.toggleCam) camera.toggleMode();

    if (input.firing || input.touch.fire) this.wantFire = true; else this.wantFire = false;
    if (input.rightDown) camera.setZoom(true); else camera.setZoom(false);
    this.aiming = input.rightDown || input.firing || input.touch.fire;

    // aim from camera
    const aim = camera.getAim();
    this.aimOrigin = aim.origin;
    this.aimDir = aim.dir;
    this.aimTarget = aim.target;
    this.aimYaw = camera.yaw;
    this.aimPitch = camera.pitch;
  }

  applyDamage(amount: number, attackerId: string | null, dir: { x: number; y: number; z: number }, knockback: number, isHeadshot = false): number {
    if (!this.alive) return 0;
    // bots deal reduced damage: player takes half, other actors 70%, so fights last longer
    if (attackerId && attackerId !== "player") {
      if (this.id === "player") amount *= 0.5;
      else amount *= 0.7;
    }
    if (attackerId) this.lastAttackerId = attackerId;
    this.lastDamageTime = performance.now();
    // shield absorbs
    let remaining = amount;
    if (this.shield.active) {
      remaining = this.shield.absorb(amount);
      if (amount - remaining > 0) {
        // shield hit, no knock? still knock
      }
    }
    this.hp -= remaining;
    if (this.hp <= 0) { this.hp = 0; this.alive = false; }
    // knockback
    if (knockback > 0 && remaining > 0) {
      const len = Math.hypot(dir.x, dir.z) || 1;
      this.knock.impulse(dir.x / len, 0.35, dir.z / len, knockback);
      this.model.playHit(dir.x, dir.z);
    }
    return remaining;
  }

  heal(n: number): void { this.hp = Math.min(this.maxHp, this.hp + n); }
}
