import { Scene, FreeCamera, Vector3, MeshBuilder, Mesh, TransformNode, StandardMaterial, Color3, Quaternion } from "@babylonjs/core";
import type { MaterialLibrary } from "../render/PBRMaterials";

export class CameraRig {
  camera: FreeCamera;
  yaw = 0; pitch = -0.05;
  mode: "tps" | "fps" = "tps";
  private scene: Scene;
  private mats: MaterialLibrary;
  private viewModel: TransformNode | null = null;
  private viewModelWeapon: string | null = null;
  private shakeAmt = 0;
  private zoom = false;
  private sway = 0;
  colliders: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }[] = [];
  private tpsLook: Vector3 | null = null;
  private tpsPos: Vector3 | null = null;
  private tpsYaw: number | null = null;
  private tpsShoulder = 0.55;

  constructor(scene: Scene, mats: MaterialLibrary, canvas: HTMLCanvasElement) {
    this.scene = scene; this.mats = mats;
    this.camera = new FreeCamera("cam", new Vector3(0, 2, 0), scene);
    this.camera.minZ = 0.05; this.camera.maxZ = 200; this.camera.fov = 0.9;
    this.camera.inputs.clear();
    this.yaw = Math.PI / 2;
  }

  toggleMode(): void {
    this.mode = this.mode === "tps" ? "fps" : "tps";
    this.camera.fov = this.mode === "fps" ? 0.85 : 0.9;
    if (this.mode === "tps") {
      if (this.viewModel) { this.viewModel.dispose(); this.viewModel = null; }
      this.viewModelWeapon = null;
      // snap smoothed yaw to current so the TPS camera doesn't lerp across 180°
      this.tpsYaw = this.yaw;
    } else {
      this.tpsYaw = null;
    }
  }

  setZoom(z: boolean): void { this.zoom = z; }
  setColliders(c: any[]): void { this.colliders = c || []; }
  resetTpsSmoothing(): void { this.tpsPos = null; this.tpsLook = null; this.tpsYaw = null; this.tpsShoulder = 0.55; }

  addLook(dx: number, dy: number, sens: number): void {
    this.yaw -= dx * sens;
    this.pitch -= dy * sens;
    const lim = 1.35;
    if (this.pitch > lim) this.pitch = lim;
    if (this.pitch < -lim) this.pitch = -lim;
  }

  shake(amount: number): void { this.shakeAmt = Math.max(this.shakeAmt, amount); }

  setViewModelWeapon(id: string | null): void {
    if (this.mode !== "fps") {
      if (this.viewModel) { this.viewModel.dispose(); this.viewModel = null; }
      this.viewModelWeapon = null;
      return;
    }
    if (this.viewModelWeapon === id && this.viewModel) return;
    if (this.viewModel) { this.viewModel.dispose(); this.viewModel = null; }
    this.viewModelWeapon = id;
    if (id) {
      const wm = buildViewModel(this.scene, this.mats, id);
      wm.parent = this.camera;
      wm.position.set(0.28, -0.18, 0.55);
      wm.scaling.setAll(0.7);
      this.viewModel = wm;
    }
  }

  update(playerPos: { x: number; y: number; z: number }, dt: number): void {
    const tpsPitch = -0.15;
    const effectivePitch = this.mode === "tps" ? tpsPitch : this.pitch;
    // smooth yaw for TPS camera position so 180° turns orbit instead of cutting through the body
    if (this.mode === "tps") {
      if (this.tpsYaw === null) this.tpsYaw = this.yaw;
      let diff = this.yaw - this.tpsYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.tpsYaw += diff * Math.min(1, dt * 9);
    }
    const camYaw = this.mode === "tps" ? (this.tpsYaw ?? this.yaw) : this.yaw;
    const forward = new Vector3(Math.sin(camYaw) * Math.cos(effectivePitch), Math.sin(effectivePitch), Math.cos(camYaw) * Math.cos(effectivePitch));
    const right = new Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));

    const smooth = Math.min(1, dt * 9);
    if (this.mode === "tps") {
      const baseDist = this.zoom ? 3.0 : 6.0;
      const minDist = 1.6;
      const pivot = new Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z);
      const shoulderTarget = this.zoom ? 0.8 : 0.6;
      this.tpsShoulder += (shoulderTarget - this.tpsShoulder) * Math.min(1, dt * 10);
      let shoulder = this.tpsShoulder;
      let pivotY = pivot.y;
      const buildCam = (dist: number, sh: number, py: number) => {
        const p = new Vector3(pivot.x, py, pivot.z);
        const cp = p.subtract(forward.scale(dist)).add(right.scale(sh));
        cp.y += 0.15;
        return { p, cp };
      };
      const rayHitDist = (dir: Vector3, maxD: number) => {
        let best = maxD;
        for (const c of this.colliders) {
          let tmin = 0, tmax = maxD;
          const origin = new Vector3(pivot.x, pivot.y, pivot.z);
          // x slab
          if (Math.abs(dir.x) < 1e-6) {
            if (origin.x < c.minX || origin.x > c.maxX) { tmin = maxD + 1; break; }
          } else {
            let t1 = (c.minX - origin.x) / dir.x;
            let t2 = (c.maxX - origin.x) / dir.x;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            tmin = Math.max(tmin, t1);
            tmax = Math.min(tmax, t2);
            if (tmin > tmax) { tmin = maxD + 1; break; }
          }
          if (Math.abs(dir.z) < 1e-6) {
            if (origin.z < c.minZ || origin.z > c.maxZ) { tmin = maxD + 1; break; }
          } else {
            let t1 = (c.minZ - origin.z) / dir.z;
            let t2 = (c.maxZ - origin.z) / dir.z;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            tmin = Math.max(tmin, t1);
            tmax = Math.min(tmax, t2);
            if (tmin > tmax) { tmin = maxD + 1; break; }
          }
          if (Math.abs(dir.y) > 1e-6) {
            let t1 = (c.minY - origin.y) / dir.y;
            let t2 = (c.maxY - origin.y) / dir.y;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            tmin = Math.max(tmin, t1);
            tmax = Math.min(tmax, t2);
            if (tmin > tmax) { tmin = maxD + 1; break; }
          }
          if (tmin >= 0 && tmin < best) best = tmin;
        }
        return best;
      };
      let dist = baseDist;
      let r = buildCam(dist, shoulder, pivotY);
      let p = r.p, cp = r.cp;
      const dir = cp.subtract(pivot).normalize();
      const hit = rayHitDist(dir, dist);
      if (hit < dist - 0.05) {
        dist = Math.max(minDist, hit - 0.4);
        if (dist <= minDist + 0.05) {
          shoulder = -0.55;
          const r2 = buildCam(baseDist, shoulder, pivotY);
          const dir2 = r2.cp.subtract(pivot).normalize();
          const hit2 = rayHitDist(dir2, baseDist);
          if (hit2 > minDist + 0.1) {
            dist = Math.max(minDist, Math.min(baseDist, hit2 - 0.4));
            const r3 = buildCam(dist, shoulder, pivotY);
            p = r3.p; cp = r3.cp;
          } else {
            pivotY = pivot.y + 0.6;
            const r4 = buildCam(3.0, 0.45, pivotY);
            p = r4.p; cp = r4.cp;
            dist = 3.0;
          }
        } else {
          const r5 = buildCam(dist, shoulder, pivotY);
          p = r5.p; cp = r5.cp;
        }
      }
      if (dist < minDist) dist = minDist;
      let camPos = cp;
      camPos.x = Math.max(-19.2, Math.min(19.2, camPos.x));
      camPos.z = Math.max(-19.2, Math.min(19.2, camPos.z));
      camPos.y = Math.max(0.45, Math.min(5.8, camPos.y));
      if (!this.tpsPos) this.tpsPos = camPos.clone();
      this.tpsPos = Vector3.Lerp(this.tpsPos, camPos, smooth);
      this.camera.position.copyFrom(this.tpsPos);
      const look = p.add(forward.scale(18));
      if (!this.tpsLook) this.tpsLook = look.clone();
      this.tpsLook = Vector3.Lerp(this.tpsLook, look, smooth);
      this.camera.setTarget(this.tpsLook);
    } else {
      const eye = new Vector3(playerPos.x, playerPos.y + 1.68, playerPos.z).add(forward.scale(0.12));
      if (!this.tpsPos) this.tpsPos = eye.clone();
      this.tpsPos = Vector3.Lerp(this.tpsPos, eye, Math.min(1, dt * 14));
      this.camera.position.copyFrom(this.tpsPos);
      const look = eye.add(forward.scale(10));
      if (!this.tpsLook) this.tpsLook = look.clone();
      this.tpsLook = Vector3.Lerp(this.tpsLook, look, Math.min(1, dt * 14));
      this.camera.setTarget(this.tpsLook);
      if (this.viewModel) {
        this.viewModel.setEnabled(true);
        this.sway += dt * 6;
        this.viewModel.position.x = 0.28 + Math.sin(this.sway) * 0.006;
        this.viewModel.position.y = -0.22 + Math.cos(this.sway * 2) * 0.004;
      }
    }
    if (this.viewModel && this.mode !== "fps") this.viewModel.setEnabled(false);

    // shake decay
    if (this.shakeAmt > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmt;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmt;
      this.shakeAmt *= 0.85;
      if (this.shakeAmt < 0.01) this.shakeAmt = 0;
    }

    // fov zoom
    const targetFov = this.zoom ? 0.55 : (this.mode === "fps" ? 0.85 : 0.9);
    this.camera.fov += (targetFov - this.camera.fov) * 0.15;
  }

  getAim(): { origin: { x: number; y: number; z: number }; dir: { x: number; y: number; z: number }; target: { x: number; y: number; z: number } } {
    const forward = new Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    const origin = this.camera.position.clone();
    const target = origin.add(forward.scale(80));
    return { origin: { x: origin.x, y: origin.y, z: origin.z }, dir: { x: forward.x, y: forward.y, z: forward.z }, target: { x: target.x, y: target.y, z: target.z } };
  }

  dispose(): void { this.camera.dispose(); if (this.viewModel) this.viewModel.dispose(); }
}

function buildViewModel(scene: Scene, mats: MaterialLibrary, id: string): TransformNode {
  const root = new TransformNode("vm_" + id, scene);
  const wm = buildWeaponMeshImported(scene, mats, id);
  wm.parent = root;
  wm.position.set(0, 0, 0);
  wm.scaling.setAll(0.85);
  return root;
}

// avoid circular import: re-export helper from CharacterModel
import { buildWeaponMesh } from "./CharacterModel";
function buildWeaponMeshImported(scene: Scene, mats: MaterialLibrary, id: string): TransformNode {
  return buildWeaponMesh(scene, mats, id);
}
