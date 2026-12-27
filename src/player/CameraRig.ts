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
  private tpsLook: Vector3 | null = null;
  private tpsPos: Vector3 | null = null;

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
  }

  setZoom(z: boolean): void { this.zoom = z; }

  addLook(dx: number, dy: number, sens: number): void {
    this.yaw -= dx * sens;
    this.pitch -= dy * sens;
    const lim = 1.35;
    if (this.pitch > lim) this.pitch = lim;
    if (this.pitch < -lim) this.pitch = -lim;
  }

  shake(amount: number): void { this.shakeAmt = Math.max(this.shakeAmt, amount); }

  setViewModelWeapon(id: string | null): void {
    if (this.viewModelWeapon === id && this.viewModel) return;
    if (this.viewModel) { this.viewModel.dispose(); this.viewModel = null; }
    this.viewModelWeapon = id;
    if (id && this.mode === "fps") {
      const wm = buildViewModel(this.scene, this.mats, id);
      wm.parent = this.camera;
      wm.position.set(0.28, -0.22, 0.6);
      this.viewModel = wm;
    }
  }

  update(playerPos: { x: number; y: number; z: number }, dt: number): void {
    const forward = new Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    const right = new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const smooth = Math.min(1, dt * 9);
    if (this.mode === "tps") {
      const dist = this.zoom ? 2.6 : 4.2;
      const pivot = new Vector3(playerPos.x, playerPos.y + 1.55, playerPos.z);
      let camPos = pivot.subtract(forward.scale(dist)).add(right.scale(0.72));
      camPos.y += 0.5;
      // clamp
      camPos.x = Math.max(-19.2, Math.min(19.2, camPos.x));
      camPos.z = Math.max(-19.2, Math.min(19.2, camPos.z));
      camPos.y = Math.max(0.45, Math.min(5.8, camPos.y));
      if (!this.tpsPos) this.tpsPos = camPos.clone();
      this.tpsPos = Vector3.Lerp(this.tpsPos, camPos, smooth);
      this.camera.position.copyFrom(this.tpsPos);
      const look = pivot.add(forward.scale(14));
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
      this.ramera.position.y += (Math.random() - 0.5) * this.shakeAmt;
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
