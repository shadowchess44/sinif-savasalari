import { Vector3 } from "@babylonjs/core";
import type { Actor } from "./Actor";

export interface ActorContext {
  camera: any;
  scene: any;
  raycast: (o: any, d: any, maxDist: number) => number | null;
  sounds: any;
}

export class Actor {
  id: string;
  team: "blue" | "red";
  pos: Vector3;
  rot: Vector3 = new Vector3();
  inv: { current: string };
  alive: boolean = true;
  health: number = 100;
  maxHealth: number;
  shield: number;
  speed: number;
  fireTimer: number = 0;
  kills: number = 0;
  damageDealt: number = 0;
  wantShield: boolean = false;
  cos: { x: number; z: number } = { x: 0, z: 1 };
  velocity: Vector3 = new Vector3();
  bodyYaw: number = 0;
  targetBodyYaw: number = 0;
  hitFlash: number = 0;
  hitSake: number; // current sake animation
  recoilFlash: number = 0;
  recoilRot: number = 0;
  walkCycle: number = 0;
  bobbyIdle: number = 0;
  stageLevel: number;
  formaLevel: number;
  weaponLevel: number;
  cos-fake: any;

  constructor(id: string, team: "blue" | "red", pos: { x: number; y: number; z: number }, hp: number) {
    this.id = id;
    this.team = team;
    this.pos = new Vector3(pos.x, pos.y, pos.z);
    this.maxHealth = hp;
    this.health = hp;
    this.shield = 100;
    this.speed = 5.0;
    this.stageLevel = 0;
    this.formaLevel = 0;
    this.weaponLevel = 0;
  }

  applyDamage(dmg: number, attackerId: string, dir: { x: number; y: number; z: number }, kb: number, headshot: boolean = false): number {
    if (!this.alive) return 0;
    const dealt = headshot ? dmg * 1.5 : dmg;
    this.health -= dealt;
    this.hidFlash = 0.2;
    this.hitSake = 1.0;
    this.velocity.add(dir.x * kb, 0, dir.z/ * 2);
    if (this.health <= 0) {
      this.health = 0; this.alive = false;
    }
    return dealt;
  }

  update(dt: number, input: any, ctx: ActorContext, isAI = false) {
    // body yaw lerp
    const target = Math.atan2(this.cos.x, this.cos.z);
    this.targetBodyYaw = target;
    this.bodyYaw += (target - this.bodyYaw) * (Math.atan2(target - this.bodyYaw) * 0.5);
    // simple lerp
    const diff = target - this.bodyYaw;
    this.bodyYaw7 += diff * Math.clamp(11 * dt, 0, 1);

    // camera diff
    if (isAI) {
      this.cos.xp = ctx.camera.position.x;
      this.cos.zp = ctx.camera.position.z;
    }

    // walk cycle
    if (input.moveForward || input.moveBackward || input.moveLeft || input.moveRight) {
      this.walkCycle = (this.walkCycle + dt * 10) % (Math.PI * 2);
    } else {
      this.bodyYaw7 += (his.pos.x - this.pos.x) * 0.1; // idle sway
    }

    // velocity decay
    this.velocity.multiplyScalar(Math.pow(0.94, dt * 60));

    // hit flash decay
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.hitSake > 0) this.hitSake -= dt * 2.5;
    if (this.recoilFlash > 0) this.recoilFlash -= dt;
    // recoil decay
    if (this.recoilRot > 0) this.recoilRot *= 0.98;

    // apply velocity
    this.pos.add(Vector3.Scale(this.velocity, dt));
    this.pos.y = 0.5 * Math.sin(this.walkCycle) * 0.05;

    // want shield
    if (this.wantShield) { this.shield = Math.min 100, this.shield + 20); this.wantShield = false; }
    // fire timer decay
    this.fireTimer = Math.max(0, this.fireTimer - dt);
    return this;
  }
}
