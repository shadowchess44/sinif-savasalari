import { Scene, MeshBuilder, Mesh, StandardMaterial, Color3, Vector3, AbstractMesh, TransformNode } from "@babylonjs/core";
import { MaterialLibrary } from "../render/MaterialLibrary";

export type TeamId = 0 | 1;

export function buildWeaponMesh(scene: Scene, mats: MaterialLibrary, kind: string): Mesh {
  const root = new Mesh("weapon_" + kind, scene);
  const mat = mats.get(kind === "kalem" ? "wood" : kind === "silgi" ? "rubber" : kind === "cetvel" ? "plastic" : "metal");
  // Build a recognizable, non-cube-ish shape per weapon
  if (kind === "kalem") {
    const body = MeshBuilder.CreateCylinder("kalem_body", { height: 0.42, diameter: 0.05 }, scene);
    body.material = mat;
    body.position.y = 0.21;
    body.parent = root;
    const tip = MeshBuilder.CreateCylinder("kalem_tip", { height: 0.08, diameterTop: 0, diameterBottom: 0.05 }, scene);
    tip.material = mats.get("metal");
    tip.position.y = 0.46;
    tip.parent = root;
    const cap = MeshBuilder.CreateCylinder("kalem_cap", { height: 0.05, diameter: 0.055 }, scene);
    cap.material = mats.get("plastic");
    cap.position.y = -0.02;
    cap.parent = root;
  } else if (kind === "silgi") {
    const body = MeshBuilder.CreateBox("silgi_body", { width: 0.2, height: 0.12, depth: 0.08 }, scene);
    body.material = mat;
    body.position.y = 0.06;
    body.parent = root;
    const sleeve = MeshBuilder.CreateBox("silgi_sleeve", { width: 0.22, height: 0.06, depth: 0.1 }, scene);
    sleeve.material = mats.get("paper");
    sleeve.position.y = 0.14;
    sleeve.parent = root;
  } else if (kind === "cetvel") {
    const body = MeshBuilder.CreateBox("cetvel_body", { width: 0.38, height: 0.015, depth: 0.04 }, scene);
    body.material = mat;
    body.position.y = 0.01;
    body.parent = root;
    const marks = MeshBuilder.CreateBox("cetvel_marks", { width: 0.36, height: 0.002, depth: 0.042 }, scene);
    marks.material = mats.get("metal");
    marks.position.y = 0.02;
    marks.parent = root;
  } else {
    // deneme (test paper ball)
    const ball = MeshBuilder.CreateSphere("deneme_ball", { diameter: 0.12 }, scene);
    ball.material = mats.get("paper");
    ball.position.y = 0.06;
    ball.parent = root;
  }
  root.scaling.setAll(1.0);
  return root;
}

export class CharacterModel {
  scene: Scene;
  mats: MaterialLibrary;
  root: TransformNode;
  body: Mesh;
  head: Mesh;
  leftArm: Mesh;
  rightArm: Mesh;
  leftLeg: Mesh;
  rightLeg: Mesh;
  weaponNode: TransformNode;
  weaponMesh: Mesh | null = null;
  currentWeapon = "kalem";
  team: TeamId;
  name: string;
  isPlayer: boolean;
  yaw = 0;
  targetYaw = 0;
  pitch = 0;
  // animation state
  walkPhase = 0;
  recoilT = 0;
  hitFlashT = 0;
  dead = false;
  // smoothing factors
  yawLerp = 14.0;
  posLerp = 14.0;

  constructor(scene: Scene, mats: MaterialLibrary, team: TeamId, name: string, isPlayer: boolean) {
    this.scene = scene; this.mats = mats; this.team = team; this.name = name; this.isPlayer = isPlayer;
    this.root = new TransformNode("char_" + name, scene);
    const skinMat = mats.get("skin");
    const shirtMat = team === 0 ? mats.get("shirtBlue") : mats.get("shirtRed");
    const pantsMat = mats.get("pants");
    const shoeMat = mats.get("shoe");
    const hairMat = mats.get("hair");

    // Torso: rounded (capsule-ish via sphere + cylinder)
    const torso = MeshBuilder.CreateCapsule("torso", { height: 0.62, radius: 0.2 }, scene);
    torso.material = shirtMat;
    torso.position.y = 1.05;
    torso.parent = this.root;
    this.body = torso as any;

    // Head: sphere
    const head = MeshBuilder.CreateSphere("head", { diameter: 0.42, segments: 16 }, scene);
    head.material = skinMat;
    head.position.y = 1.55;
    head.parent = this.root;
    this.head = head as any;
    // hair cap
    const hair = MeshBuilder.CreateSphere("hair", { diameter: 0.44, segments: 12, slice: 0.5 }, scene);
    hair.material = hairMat;
    hair.position.y = 1.6;
    hair.rotation.x = Math.PI;
    hair.parent = this.root;
    // face (eyes) - two small spheres
    for (const side of [-1, 1]) {
      const eye = MeshBuilder.CreateSphere("eye_" + side, { diameter: 0.06 }, scene);
      eye.material = mats.get("eyeWhite");
      eye.position.set(side * 0.09, 1.58, -0.18);
      eye.parent = this.root;
      const pupil = MeshBuilder.CreateSphere("pupil_" + side, { diameter: 0.03 }, scene);
      pupil.material = mats.get("eyeBlack");
      pupil.position.set(side * 0.09, 1.58, -0.21);
      pupil.parent = this.root;
    }

    // Arms: capsules
    for (const side of [-1, 1]) {
      const arm = MeshBuilder.CreateCapsule("arm_" + side, { height: 0.5, radius: 0.07 }, scene);
      arm.material = shirtMat;
      arm.position.set(side * 0.3, 1.05, 0);
      arm.rotation.z = side * 0.15;
      arm.parent = this.root;
      if (side === -1) this.leftArm = arm as any; else this.rightArm = arm as any;
    }

    // Legs: capsules
    for (const side of [-1, 1]) {
      const leg = MeshBuilder.CreateCapsule("leg_" + side, { height: 0.6, radius: 0.085 }, scene);
      leg.material = pantsMat;
      leg.position.set(side * 0.1, 0.45, 0);
      leg.parent = this.root;
      if (side === -1) this.leftLeg = leg as any; else this.rightLeg = leg as any;
    }
    // Shoes
    for (const side of [-1, 1]) {
      const shoe = MeshBuilder.CreateBox("shoe_" + side, { width: 0.14, height: 0.08, depth: 0.22 }, scene);
      shoe.material = shoeMat;
      shoe.position.set(side * 0.1, 0.08, -0.05);
      shoe.parent = this.root;
    }

    // Weapon mount (right hand)
    this.weaponNode = new TransformNode("weaponMount", scene);
    this.weaponNode.parent = this.root;
    this.weaponNode.position.set(0.32, 1.05, -0.18);
    this.setWeaponVisual("kalem");

    // shadow caster
    // (scene manager handles via receiveShadows externally if needed)
  }

  setWeaponVisual(kind: string): void {
    if (this.weaponMesh) { this.weaponMesh.dispose(); this.weaponMesh = null; }
    this.currentWeapon = kind;
    const wm = buildWeaponMesh(this.scene, this.mats, kind);
    wm.parent = this.weaponNode;
    wm.position.set(0, 0, 0);
    wm.rotation.set(0, 0, 0);
    this.weaponMesh = wm;
  }

  setFpsMode(on: boolean): void {
    // hide body in fps mode for player
    const meshes = [this.body, this.head, this.leftArm, this.rightArm, this.leftLeg, this.rightLeg];
    for (const m of meshes) (m as any).isVisible = !on;
    // keep weapon visible (viewmodel handled by camera)
  }

  setShieldVisual(on: boolean): void {
    // toggle a translucent sphere around body
    const existing = this.root.getChildMeshes().find((m) => m.name === "shieldBubble");
    if (on && !existing) {
      const bubble = MeshBuilder.CreateSphere("shieldBubble", { diameter: 1.5 }, this.scene);
      bubble.material = this.mats.get("shield");
      bubble.position.y = 1.0;
      bubble.parent = this.root;
      bubble.isPickable = false;
    } else if (!on && existing) {
      existing.dispose();
    }
  }

  playRecoil(): void { this.recoilT = 0.12; }

  muzzleWorldPos(): { x: number; y: number; z: number } {
    const m = this.weaponNode.getAbsolutePosition();
    return { x: m.x, y: m.y + 0.05, z: m.z };
  }

  hitFlash(): void { this.hitFlashT = 0.18; }

  updateVisuals(dt: number, moving: boolean, speed: number): void {
    // yaw smoothing
    const dy = wrapAngle(this.targetYaw - this.yaw);
    this.yaw += dy * Math.min(1, this.yawLerp * dt);
    this.root.rotation.y = this.yaw;

    // walk animation
    if (moving) {
      this.walkPhase += dt * (6 + speed * 2);
      const swing = Math.sin(this.walkPhase) * 0.35;
      this.leftArm.rotation.x = swing;
      this.rightArm.rotation.x = -swing;
      this.leftLeg.rotation.x = -swing * 0.8;
      this.rightLeg.rotation.x = swing * 0.8;
      // bob
      this.root.position.y += Math.abs(Math.sin(this.walkPhase * 2)) * 0.006;
    } else {
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x *= 0.85;
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
    }

    // recoil
    if (this.recoilT > 0) {
      this.recoilT -= dt;
      const k = Math.max(0, this.recoilT / 0.12);
      this.rightArm.rotation.x -= 0.6 * k;
      this.weaponNode.rotation.x = -0.35 * k;
    } else {
      this.weaponNode.rotation.x *= 0.85;
    }

    // hit flash
    if (this.hitFlashT > 0) {
      this.hitFlashT -= dt;
      const k = this.hitFlashT / 0.18;
      const mat = this.body.material as StandardMaterial;
      if (mat) mat.emissiveColor = new Color3(k * 0.6, 0, 0);
    } else {
      const mat = this.body.material as StandardMaterial;
      if (mat) mat.emissiveColor = Color3.Black();
    }

    // dead pose
    if (this.dead) {
      this.root.rotation.x = Math.PI / 2;
      this.root.position.y = 0.3;
    }
  }

  dispose(): void {
    this.root.dispose();
  }
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
