import { Scene, TransformNode, MeshBuilder, Mesh, Vector3, StandardMaterial, Color3, DynamicTexture } from "@babylonjs/core";
import type { MaterialLibrary, MaterialKind } from "../render/PBRMaterials";

export interface CharacterParts {
  root: TransformNode;
  bodyRoot: TransformNode;
  head: Mesh;
  rightArm: TransformNode;
  leftArm: TransformNode;
  leftLeg: TransformNode;
  rightLeg: TransformNode;
  weaponAnchor: TransformNode;
  shieldAnchor: TransformNode;
  ring: Mesh;
  nameplate: Mesh | null;
}

export function buildWeaponMesh(scene: Scene, mats: MaterialLibrary, id: string): TransformNode {
  const root = new TransformNode("w_" + id, scene);
  if (id === "silgi") {
    const body = MeshBuilder.CreateBox("silgi_body", { width: 0.16, height: 0.16, depth: 0.55 }, scene);
    body.material = mats.get("eraser"); body.parent = root; body.position.z = 0.25;
    const tip = MeshBuilder.CreateBox("silgi_tip", { width: 0.12, height: 0.12, depth: 0.12 }, scene);
    tip.material = mats.get("paper"); tip.parent = root; tip.position.z = 0.55;
    const grip = MeshBuilder.CreateCylinder("silgi_grip", { height: 0.18, diameter: 0.06, tessellation: 8 }, scene);
    grip.material = mats.get("plastic"); grip.parent = root; grip.rotation.x = Math.PI / 2; grip.position.z = -0.05;
  } else if (id === "cetvel") {
    const ruler = MeshBuilder.CreateBox("cetvel_body", { width: 0.05, height: 0.16, depth: 0.95 }, scene);
    ruler.material = mats.get("ruler"); ruler.parent = root; ruler.position.z = 0.4;
    for (let i = 0; i < 8; i++) {
      const tick = MeshBuilder.CreateBox("tick", { width: 0.06, height: 0.02, depth: 0.01 }, scene);
      tick.material = mats.get("weaponDark"); tick.parent = root; tick.position.set(0, 0.06, 0.05 + i * 0.11);
    }
    const handle = MeshBuilder.CreateCylinder("cetvel_handle", { height: 0.14, diameter: 0.04, tessellation: 8 }, scene);
    handle.material = mats.get("plastic"); handle.parent = root; handle.rotation.x = Math.PI / 2; handle.position.z = -0.08;
  } else if (id === "kalem") {
    const body = MeshBuilder.CreateCylinder("kalem_body", { height: 0.7, diameter: 0.05, tessellation: 8 }, scene);
    body.material = mats.get("pencil"); body.parent = root; body.rotation.x = Math.PI / 2; body.position.z = 0.3;
    const tip = MeshBuilder.CreateCylinder("kalem_tip", { height: 0.12, diameterTop: 0, diameterBottom: 0.05, tessellation: 8 }, scene);
    tip.material = mats.get("wood"); tip.parent = root; tip.rotation.x = Math.PI / 2; tip.position.z = 0.7;
    const lead = MeshBuilder.CreateCylinder("kalem_lead", { height: 0.06, diameter: 0.015, tessellation: 6 }, scene);
    lead.material = mats.get("weaponDark"); lead.parent = root; lead.rotation.x = Math.PI / 2; lead.position.z = 0.78;
  } else if (id === "deneme") {
    const cover = MeshBuilder.CreateBox("deneme_cover", { width: 0.34, height: 0.04, depth: 0.46 }, scene);
    cover.material = mats.get("book"); cover.parent = root; cover.position.set(0, 0, 0.2);
    const pages = MeshBuilder.CreateBox("deneme_pages", { width: 0.32, height: 0.03, depth: 0.44 }, scene);
    pages.material = mats.get("paper"); pages.parent = root; pages.position.set(0, 0.02, 0.2);
  } else if (id === "pecete") {
    const pack = MeshBuilder.CreateBox("pecete_pack", { width: 0.18, height: 0.12, depth: 0.24 }, scene);
    pack.material = mats.get("paper"); pack.parent = root; pack.position.z = 0.1;
    const wet = MeshBuilder.CreatePlane("pecete_wet", { width: 0.16, height: 0.2 }, scene);
    wet.material = mats.get("bomb"); wet.parent = root; wet.position.set(0, 0.07, 0.1); wet.rotation.x = -Math.PI / 2;
  }
  root.rotation.x = -Math.PI / 8;
  return root;
}

export class CharacterModel {
  parts: CharacterParts;
  private scene: Scene;
  private mats: MaterialLibrary;
  private team: 0 | 1;
  private walkPhase = 0;
  private walkSpeed = 0;
  private stunned = false;
  private shieldVisual: Mesh | null = null;
  private weaponMeshes: Map<string, TransformNode> = new Map();
  private currentWeapon: string | null = null;
  private nameplateTex: DynamicTexture | null = null;

  constructor(scene: Scene, mats: MaterialLibrary, team: 0 | 1, name: string, isSelf: boolean) {
    this.scene = scene; this.mats = mats; this.team = team;
    const root = new TransformNode("char_" + name, scene);
    const bodyRoot = new TransformNode("body_" + name, scene);
    bodyRoot.parent = root;

    const skin = mats.get("skin"); const hair = mats.get("hair");
    const uniform = mats.get("uniform"); const uniformDark = mats.get("uniformDark");
    const shoe = mats.get("shoe");

    const leftLeg = MeshBuilder.CreateBox("lleg", { width: 0.22, height: 0.78, depth: 0.24 }, scene);
    leftLeg.material = uniformDark; leftLeg.parent = bodyRoot; leftLeg.position.set(-0.13, 0.39, 0);
    const rightLeg = MeshBuilder.CreateBox("rleg", { width: 0.22, height: 0.78, depth: 0.24 }, scene);
    rightLeg.material = uniformDark; rightLeg.parent = bodyRoot; rightLeg.position.set(0.13, 0.39, 0);

    const ls = MeshBuilder.CreateBox("lshoe", { width: 0.24, height: 0.14, depth: 0.34 }, scene);
    ls.material = shoe; ls.parent = bodyRoot; ls.position.set(-0.13, 0.07, 0.04);
    const rs = MeshBuilder.CreateBox("rshoe", { width: 0.24, height: 0.14, depth: 0.34 }, scene);
    rs.material = shoe; rs.parent = bodyRoot; rs.position.set(0.13, 0.07, 0.04);

    const torso = MeshBuilder.CreateBox("torso", { width: 0.62, height: 0.74, depth: 0.34 }, scene);
    torso.material = uniform; torso.parent = bodyRoot; torso.position.set(0, 1.13, 0);
    const shirt = MeshBuilder.CreateBox("shirt", { width: 0.26, height: 0.5, depth: 0.02 }, scene);
    shirt.material = mats.get("paper"); shirt.parent = bodyRoot; shirt.position.set(0, 1.15, 0.18);
    const tie = MeshBuilder.CreateBox("tie", { width: 0.07, height: 0.3, depth: 0.02 }, scene);
    tie.material = mats.get("ringEnemy"); tie.parent = bodyRoot; tie.position.set(0, 1.22, 0.19);
    const collar = MeshBuilder.CreateBox("collar", { width: 0.34, height: 0.08, depth: 0.04 }, scene);
    collar.material = mats.get("paper"); collar.parent = bodyRoot; collar.position.set(0, 1.46, 0.16);

    const leftArm = new TransformNode("larm", scene);
    leftArm.parent = bodyRoot; leftArm.position.set(-0.4, 1.13, 0);
    const la = MeshBuilder.CreateBox("la", { width: 0.18, height: 0.62, depth: 0.2 }, scene);
    la.material = uniform; la.parent = leftArm; la.position.y = -0.05;
    const lh = MeshBuilder.CreateBox("lh", { width: 0.16, height: 0.14, depth: 0.18 }, scene);
    lh.material = mats.get("skin"); lh.parent = leftArm; lh.position.y = -0.42;

    const rightArm = new TransformNode("rarm", scene);
    rightArm.parent = bodyRoot; rightArm.position.set(0.4, 1.13, 0.05);
    const ra = MeshBuilder.CreateBox("ra", { width: 0.18, height: 0.62, depth: 0.2 }, scene);
    ra.material = uniform; ra.parent = rightArm; ra.position.y = -0.05;
    const rh = MeshBuilder.CreateBox("rh", { width: 0.16, height: 0.14, depth: 0.18 }, scene);
    rh.material = mats.get("skin"); rh.parent = rightArm; rh.position.y = -0.42;

    const head = MeshBuilder.CreateBox("head", { width: 0.42, height: 0.42, depth: 0.4 }, scene);
    head.material = mats.get("skin"); head.parent = bodyRoot; head.position.set(0, 1.73, 0);
    const hairTop = MeshBuilder.CreateBox("hairTop", { width: 0.45, height: 0.16, depth: 0.42 }, scene);
    hairTop.material = hair; hairTop.parent = bodyRoot; hairTop.position.set(0, 1.98, 0);
    const hairBack = MeshBuilder.CreateBox("hairBack", { width: 0.45, height: 0.3, depth: 0.16 }, scene);
    hairBack.material = hair; hairBack.parent = bodyRoot; hairBack.position.set(0, 1.82, -0.14);
    const eyeL = MeshBuilder.CreateBox("eyeL", { width: 0.07, height: 0.05, depth: 0.02 }, scene);
    eyeL.material = mats.get("weaponDark"); eyeL.parent = bodyRoot; eyeL.position.set(-0.1, 1.75, 0.21);
    const eyeR = MeshBuilder.CreateBox("eyeR", { width: 0.07, height: 0.05, depth: 0.02 }, scene);
    eyeR.material = mats.get("weaponDark"); eyeR.parent = bodyRoot; eyeR.position.set(0.1, 1.75, 0.21);
    const mouth = MeshBuilder.CreateBox("mouth", { width: 0.16, height: 0.03, depth: 0.02 }, scene);
    mouth.material = mats.get("ringEnemy"); mouth.parent = bodyRoot; mouth.position.set(0, 1.62, 0.21);

    const bp = MeshBuilder.CreateBox("backpack", { width: 0.42, height: 0.5, depth: 0.2 }, scene);
    bp.material = mats.get("plastic"); bp.parent = bodyRoot; bp.position.set(0, 1.15, -0.26);
    const band = MeshBuilder.CreateBox("band", { width: 0.2, height: 0.12, depth: 0.22 }, scene);
    band.material = mats.get(team === 0 ? "ringAlly" : "ringEnemy"); band.parent = leftArm; band.position.y = 0.05;

    const ring = MeshBuilder.CreateTorus("ring", { diameter: 1.1, thickness: 0.06, tessellation: 32 }, scene);
    ring.material = mats.get(team === 0 ? "ringAlly" : "ringEnemy"); ring.position.y = 0.04;
    ring.parent = root;

    const weaponAnchor = new TransformNode("wanchor", scene);
    weaponAnchor.parent = rightArm; weaponAnchor.position.set(0, -0.35, 0.15);
    const shieldAnchor = new TransformNode("sanchor", scene);
    shieldAnchor.parent = leftArm; shieldAnchor.position.set(0, -0.2, 0.2);

    let nameplate: Mesh | null = null;
    if (!isSelf) {
      const np = MeshBuilder.CreatePlane("nameplate", { width: 1.2, height: 0.28 }, scene);
      np.parent = root; np.position.y = 2.35; np.billboardMode = Mesh.BILLBOARDMODE_ALL;
      const tex = new DynamicTexture("np_" + name, { width: 256, height: 64 }, scene, true);
      const ctx = tex.getContext() as any;
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, 256, 64);
      ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = team === 0 ? "#7dffb0" : "#ff8a7d";
      ctx.fillText(name, 128, 32);
      tex.update(true);
      const mat = new StandardMaterial("npmat", scene);
      mat.diffuseTexture = tex; mat.emissiveTexture = tex; mat.disableLighting = true; mat.backFaceCulling = false;
      np.material = mat;
      this.nameplateTex = tex;
      nameplate = np;
    }

    this.parts = {
      root, bodyRoot, head, rightArm, leftArm, leftLeg, rightLeg, weaponAnchor, shieldAnchor, ring, nameplate,
    };
  }

  setWeaponVisual(id: string | null): void {
    for (const [k, m] of this.weaponMeshes) {
      if (k !== id) { m.setEnabled(false); }
    }
    if (id && !this.weaponMeshes.has(id)) {
      const wm = buildWeaponMesh(this.scene, this.mats, id);
      wm.parent = this.parts.weaponAnchor;
      wm.position.set(0, 0, 0);
      this.weaponMeshes.set(id, wm);
    }
    if (id) {
      const wm = this.weaponMeshes.get(id);
      if (wm) wm.setEnabled(true);
    }
    this.currentWeapon = id;
  }

  setShieldVisual(active: boolean): void {
    if (active && !this.shieldVisual) {
      const disc = MeshBuilder.CreateDisc("shieldviz", { radius: 0.62, tessellation: 24 }, this.scene);
      disc.material = this.mats.get("book");
      disc.parent = this.parts.shieldAnchor;
      disc.position.set(0, 0, 0.05);
      const mat = disc.material as any;
      if (mat) { mat.alpha = 0.55; }
      this.shieldVisual = disc;
    } else if (!active && this.shieldVisual) {
      this.shieldVisual.dispose();
      this.shieldVisual = null;
    }
  }

  setFpsMode(hidden: boolean): void {
    this.parts.bodyRoot.setEnabled(!hidden);
    this.parts.ring.setEnabled(!hidden);
    if (this.parts.nameplate) this.parts.nameplate.setEnabled(!hidden);
  }

  setStunned(s: boolean): void { this.stunned = s; }

  animate(dt: number, speed: number, grounded: boolean): void {
    const p = this.parts;
    const moving = speed > 0.3;
    if (moving) {
      this.walkPhase += dt * Math.min(speed, 6) * 1.6;
      const s = Math.sin(this.walkPhase);
      p.leftLeg.rotation.x = s * 0.45;
      p.rightLeg.rotation.x = -s * 0.45;
      p.leftArm.rotation.x = -s * 0.35;
      p.rightArm.rotation.x = s * 0.35 + (this.currentWeapon ? -0.25 : 0);
      p.bodyRoot.position.y = Math.abs(s) * 0.05;
    } else {
      p.leftLeg.rotation.x *= 0.8;
      p.rightLeg.rotation.x *= 0.8;
      p.leftArm.rotation.x *= 0.8;
      p.rightArm.rotation.x = this.currentWeapon ? -0.25 : 0;
      p.bodyRoot.position.y *= 0.8;
      this.walkPhase = 0;
    }
    if (this.stunned) {
      p.bodyRoot.rotation.z = Math.sin(performance.now() * 0.02) * 0.15;
    } else {
      p.bodyRoot.rotation.z *= 0.85;
    }
  }

  headWorldPos(): { x: number; y: number; z: number } {
    const w = this.parts.head.getAbsolutePosition();
    return { x: w.x, y: w.y, z: w.z };
  }

  muzzleWorldPos(): { x: number; y: number; z: number } {
    const a = this.parts.weaponAnchor.getAbsolutePosition();
    return { x: a.x, y: a.y, z: a.z };
  }

  dispose(): void {
    this.parts.root.dispose();
    if (this.nameplateTex) this.nameplateTex.dispose();
  }
}
