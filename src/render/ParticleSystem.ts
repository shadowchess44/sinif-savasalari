import { Scene, ParticleSystem, Texture, DynamicTexture, Color4, Vector3, Mesh, MeshBuilder, Quaternion, StandardMaterial, Color3 } from "@babylonjs/core";
import type { QualitySettings } from "../models/types";

interface Tracer { mesh: Mesh; life: number; maxLife: number; }

export class Effects {
  private scene: Scene;
  private q: QualitySettings;
  private blobTex: Texture;
  private tracers: Tracer[] = [];
  private pools: ParticleSystem[] = [];

  constructor(scene: Scene, q: QualitySettings) {
    this.scene = scene;
    this.q = q;
    const tex = new DynamicTexture("blob", { width: 64, height: 64 }, scene, true);
    const ctx = tex.getContext() as any;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    tex.update(true);
    this.blobTex = tex;
  }

  setQuality(q: QualitySettings): void { this.q = q; }

  muzzleFlash(pos: Vector3, color = "#ffe08a"): void {
    if (this.q.particles === "min") return;
    const count = this.q.particles === "med" ? 6 : 12;
    const ps = new ParticleSystem("muzzle", Math.max(8, count * 2), this.scene);
    ps.particleTexture = this.blobTex;
    ps.emitter = pos.clone();
    ps.minEmitBox = new Vector3(-0.05, -0.05, -0.05);
    ps.maxEmitBox = new Vector3(0.05, 0.05, 0.05);
    const c = Color4.FromHexString(color + "ff");
    ps.color1 = c;
    ps.color2 = new Color4(1, 0.95, 0.7, 0.8);
    ps.colorDead = new Color4(0, 0, 0, 0);
    ps.minSize = 0.04; ps.maxSize = 0.12;
    ps.minLifeTime = 0.05; ps.maxLifeTime = 0.12;
    ps.emitRate = 0;
    ps.manualEmitCount = count;
    ps.gravity = new Vector3(0, 0, 0);
    ps.direction1 = new Vector3(-0.6, -0.2, -0.6);
    ps.direction2 = new Vector3(0.6, 0.6, 0.6);
    ps.minEmitPower = 1; ps.maxEmitPower = 3;
    ps.updateSpeed = 0.016;
    ps.start();
    setTimeout(() => { ps.stop(); setTimeout(() => ps.dispose(), 300); }, 60);
  }

  sparks(pos: Vector3, color: string, count = 12): void {
    if (this.q.particles === "min") count = 3;
    if (this.q.particles === "med") count = Math.min(count, 8);
    const ps = new ParticleSystem("sparks", Math.max(8, count * 2), this.scene);
    ps.particleTexture = this.blobTex;
    ps.emitter = pos.clone();
    ps.minEmitBox = new Vector3(-0.1, 0, -0.1);
    ps.maxEmitBox = new Vector3(0.1, 0.2, 0.1);
    const c = Color4.FromHexString(color + "ff");
    ps.color1 = c;
    ps.color2 = new Color4(c.r * 0.6, c.g * 0.6, c.b * 0.6, 0.6);
    ps.colorDead = new Color4(0, 0, 0, 0);
    ps.minSize = 0.05; ps.maxSize = 0.12;
    ps.minLifeTime = 0.15; ps.maxLifeTime = 0.35;
    ps.emitRate = 0;
    ps.manualEmitCount = count;
    ps.gravity = new Vector3(0, -6, 0);
    ps.direction1 = new Vector3(-1, 1, -1);
    ps.direction2 = new Vector3(1, 2, 1);
    ps.minEmitPower = 2; ps.maxEmitPower = 5;
    ps.updateSpeed = 0.016;
    ps.start();
    setTimeout(() => { ps.stop(); setTimeout(() => ps.dispose(), 600); }, 80);
  }

  deathBurst(pos: Vector3, color: string): void {
    const count = this.q.particles === "min" ? 8 : this.q.particles === "med" ? 24 : 48;
    const ps = new ParticleSystem("death", count * 2, this.scene);
    ps.particleTexture = this.blobTex;
    ps.emitter = pos.clone();
    ps.minEmitBox = new Vector3(-0.2, 0, -0.2);
    ps.maxEmitBox = new Vector3(0.2, 0.5, 0.2);
    const c = Color4.FromHexString(color + "ff");
    ps.color1 = c;
    ps.color2 = new Color4(1, 1, 1, 0.8);
    ps.colorDead = new Color4(0, 0, 0, 0);
    ps.minSize = 0.08; ps.maxSize = 0.22;
    ps.minLifeTime = 0.4; ps.maxLifeTime = 0.9;
    ps.emitRate = 0;
    ps.manualEmitCount = count;
    ps.gravity = new Vector3(0, -4, 0);
    ps.direction1 = new Vector3(-2, 2, -2);
    ps.direction2 = new Vector3(2, 4, 2);
    ps.minEmitPower = 3; ps.maxEmitPower = 7;
    ps.updateSpeed = 0.016;
    ps.start();
    setTimeout(() => { ps.stop(); setTimeout(() => ps.dispose(), 1200); }, 120);
  }

  slipSplash(pos: Vector3): void {
    if (this.q.particles === "min") return;
    const count = this.q.particles === "med" ? 10 : 20;
    const ps = new ParticleSystem("slip", count * 2, this.scene);
    ps.particleTexture = this.blobTex;
    ps.emitter = pos.clone();
    ps.minEmitBox = new Vector3(-0.3, 0, -0.3);
    ps.maxEmitBox = new Vector3(0.3, 0.1, 0.3);
    ps.color1 = new Color4(0.6, 0.9, 1, 0.9);
    ps.color2 = new Color4(0.9, 1, 1, 0.6);
    ps.colorDead = new Color4(0, 0, 0, 0);
    ps.minSize = 0.06; ps.maxSize = 0.14;
    ps.minLifeTime = 0.3; ps.maxLifeTime = 0.6;
    ps.emitRate = 0;
    ps.manualEmitCount = count;
    ps.gravity = new Vector3(0, -2, 0);
    ps.direction1 = new Vector3(-1, 1, -1);
    ps.direction2 = new Vector3(1, 2, 1);
    ps.minEmitPower = 1; ps.maxEmitPower = 3;
    ps.updateSpeed = 0.016;
    ps.start();
    setTimeout(() => { ps.stop(); setTimeout(() => ps.dispose(), 900); }, 80);
  }

  tracer(from: Vector3, to: Vector3, color: string, width = 0.04, life = 0.07): void {
    const dir = to.subtract(from);
    const len = dir.length();
    if (len < 0.01) return;
    const mid = from.add(to).scale(0.5);
    const m = MeshBuilder.CreateCylinder("tracer", { height: len, diameter: width, tessellation: 6 }, this.scene);
    m.position.copyFrom(mid);
    // orient along dir
    const up = new Vector3(0, 1, 0);
    const axis = Vector3.Cross(up, dir);
    if (axis.length() > 1e-6) {
      const angle = Math.acos(Vector3.Dot(up, dir.normalize()) / (dir.length() || 1));
      m.rotationQuaternion = null;
      // use rotation axis
      axis.normalize();
      // Babylon: rotation from axis-angle
      const q = Quaternion.RotationAxis(axis, angle);
      m.rotationQuaternion = q;
    }
    const mat = new StandardMaterial("tracerMat", this.scene);
    mat.emissiveColor = Color3.FromHexString(color);
    mat.disableLighting = true;
    mat.alpha = 0.85;
    m.material = mat;
    this.tracers.push({ mesh: m, life, maxLife: life });
  }

  slash(pos: Vector3, yaw: number, color: string): void {
    // simple rotating disc slash
    const m = MeshBuilder.CreateDisc("slash", { radius: 1.4, tessellation: 12 }, this.scene);
    m.position.copyFrom(pos); m.position.y += 1.0;
    m.rotation.x = Math.PI / 2; m.rotation.z = yaw;
    const mat = new StandardMaterial("slashMat", this.scene);
    mat.emissiveColor = Color3.FromHexString(color);
    mat.disableLighting = true; mat.alpha = 0.6; mat.backFaceCulling = false;
    m.material = mat;
    this.tracers.push({ mesh: m, life: 0.12, maxLife: 0.12 });
  }

  update(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      const a = Math.max(0, t.life / t.maxLife);
      const mat = t.mesh.material as any;
      if (mat) mat.alpha = a * 0.85;
      t.mesh.scaling.setAll(1 + (1 - a) * 0.3);
      if (t.life <= 0) {
        t.mesh.dispose();
        this.tracers.splice(i, 1);
      }
    }
  }

  dispose(): void {
    for (const t of this.tracers) t.mesh.dispose();
    this.tracers.length = 0;
  }
}
