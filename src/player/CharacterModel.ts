import { Scene, TransformNode, MeshBuilder, Mesh, Vector3, StandardMaterial, Color3, DynamicTexture } from "@babylonjs/core";
import type { MaterialLibrary, MaterialKind } from "../render/PBRMaterials";

export interface CharacterParts {
  root: TransformNode;
  bodyRoot: TransformNode;
  upperBody: TransformNode;
  head: Mesh;
  headPivot: TransformNode;
  rightArm: TransformNode;
  leftArm: TransformNode;
  rightShoulder: TransformNode;
  leftShoulder: TransformNode;
  rightElbow: TransformNode;
  leftElbow: TransformNode;
  leftLeg: TransformNode;
  rightLeg: TransformNode;
  leftHip: TransformNode;
  rightHip: TransformNode;
  leftKnee: TransformNode;
  rightKnee: TransformNode;
  weaponAnchor: TransformNode;
  shieldAnchor: TransformNode;
  ring: Mesh;
  nameplate: Mesh | null;
}

export function buildWeaponMesh(scene: Scene, mats: MaterialLibrary, id: string): TransformNode {
  const root = new TransformNode("w_" + id, scene);
  const dark = mats.get("weaponDark") as any;
  if (id === "silgi") {
    // two-color eraser: blue plastic body + white rubber tip, rounded
    const body = MeshBuilder.CreateCapsule("silgi_body", { height: 0.38, radius: 0.09, tessellation: 12, subdivisions: 2 }, scene);
    body.material = mats.get("uniform"); body.parent = root; body.rotation.x = Math.PI / 2; body.position.z = 0.16;
    const tip = MeshBuilder.CreateCapsule("silgi_tip", { height: 0.12, radius: 0.085, tessellation: 12, subdivisions: 2 }, scene);
    tip.material = mats.get("paper"); tip.parent = root; tip.rotation.x = Math.PI / 2; tip.position.z = 0.42;
    // rounded end caps
    const capF = MeshBuilder.CreateCylinder("silgi_capf", { height: 0.02, diameter: 0.16, tessellation: 12 }, scene);
    capF.material = mats.get("paper"); capF.parent = root; capF.rotation.x = Math.PI / 2; capF.position.z = 0.48;
    const capB = MeshBuilder.CreateCylinder("silgi_capb", { height: 0.02, diameter: 0.18, tessellation: 12 }, scene);
    capB.material = mats.get("uniform"); capB.parent = root; capB.rotation.x = Math.PI / 2; capB.position.z = -0.02;
    const grip = MeshBuilder.CreateCylinder("silgi_grip", { height: 0.16, diameter: 0.055, tessellation: 10 }, scene);
    grip.material = mats.get("plastic"); grip.parent = root; grip.rotation.x = Math.PI / 2; grip.position.z = -0.12;
    // finger grooves
    for (let i = 0; i < 3; i++) {
      const g = MeshBuilder.CreateCylinder("silgi_groove", { height: 0.012, diameter: 0.062, tessellation: 10 }, scene);
      g.material = mats.get("weaponDark"); g.parent = root; g.rotation.x = Math.PI / 2; g.position.z = -0.16 + i * 0.04;
    }
  } else if (id === "cetvel") {
    const ruler = MeshBuilder.CreateBox("cetvel_body", { width: 0.045, height: 0.15, depth: 0.9 }, scene);
    ruler.material = mats.get("ruler"); ruler.parent = root; ruler.position.z = 0.42;
    // wooden edge highlight
    const edge = MeshBuilder.CreateBox("cetvel_edge", { width: 0.05, height: 0.02, depth: 0.9 }, scene);
    edge.material = mats.get("wood"); edge.parent = root; edge.position.set(0, 0.085, 0.42);
    // ticks
    for (let i = 0; i < 10; i++) {
      const big = i % 2 === 0;
      const tick = MeshBuilder.CreateBox("tick", { width: 0.055, height: big ? 0.05 : 0.025, depth: 0.012 }, scene);
      tick.material = mats.get("weaponDark"); tick.parent = root; tick.position.set(0, big ? 0.05 : 0.03, 0.02 + i * 0.085);
    }
    const handle = MeshBuilder.CreateCylinder("cetvel_handle", { height: 0.12, diameter: 0.04, tessellation: 8 }, scene);
    handle.material = mats.get("plastic"); handle.parent = root; handle.rotation.x = Math.PI / 2; handle.position.z = -0.08;
  } else if (id === "kalem") {
    const body = MeshBuilder.CreateCylinder("kalem_body", { height: 0.62, diameter: 0.05, tessellation: 10 }, scene);
    body.material = mats.get("pencil"); body.parent = root; body.rotation.x = Math.PI / 2; body.position.z = 0.28;
    // hexagonal-ish grip rings
    for (let i = 0; i < 4; i++) {
      const ring = MeshBuilder.CreateCylinder("kalem_ring", { height: 0.015, diameter: 0.058, tessellation: 6 }, scene);
      ring.material = mats.get("weaponDark"); ring.parent = root; ring.rotation.x = Math.PI / 2; ring.position.z = 0.1 + i * 0.12;
    }
    const tip = MeshBuilder.CreateCylinder("kalem_tip", { height: 0.14, diameterTop: 0, diameterBottom: 0.05, tessellation: 10 }, scene);
    tip.material = mats.get("metal"); tip.parent = root; tip.rotation.x = Math.PI / 2; tip.position.z = 0.66;
    const lead = MeshBuilder.CreateCylinder("kalem_lead", { height: 0.05, diameter: 0.012, tessellation: 6 }, scene);
    lead.material = mats.get("weaponDark"); lead.parent = root; lead.rotation.x = Math.PI / 2; lead.position.z = 0.76;
    const eraser = MeshBuilder.CreateCylinder("kalem_eraser", { height: 0.09, diameter: 0.045, tessellation: 10 }, scene);
    eraser.material = mats.get("eraser"); eraser.parent = root; eraser.rotation.x = Math.PI / 2; eraser.position.z = -0.08;
    const clip = MeshBuilder.CreateBox("kalem_clip", { width: 0.012, height: 0.012, depth: 0.22 }, scene);
    clip.material = mats.get("metal"); clip.parent = root; clip.position.set(0.03, 0.025, 0.18);
  } else if (id === "deneme") {
    const cover = MeshBuilder.CreateBox("deneme_cover", { width: 0.34, height: 0.05, depth: 0.46 }, scene);
    cover.material = mats.get("book"); cover.parent = root; cover.position.set(0, 0, 0.2);
    const pages = MeshBuilder.CreateBox("deneme_pages", { width: 0.32, height: 0.035, depth: 0.44 }, scene);
    pages.material = mats.get("paper"); pages.parent = root; pages.position.set(0, 0.02, 0.2);
    // page edges
    const edge = MeshBuilder.CreateBox("deneme_edge", { width: 0.33, height: 0.036, depth: 0.012 }, scene);
    edge.material = mats.get("paper"); edge.parent = root; edge.position.set(0, 0.02, 0.43);
    // title stripe
    const stripe = MeshBuilder.CreateBox("deneme_stripe", { width: 0.26, height: 0.005, depth: 0.08 }, scene);
    stripe.material = mats.get("paper"); stripe.parent = root; stripe.position.set(0, 0.08, 0.12);
    // corner
    const corner = MeshBuilder.CreateBox("deneme_corner", { width: 0.06, height: 0.005, depth: 0.06 }, scene);
    corner.material = mats.get("eraser"); corner.parent = root; corner.position.set(0.12, 0.08, 0.36);
  } else if (id === "pecete") {
    const pack = MeshBuilder.CreateBox("pecete_pack", { width: 0.18, height: 0.12, depth: 0.24 }, scene);
    pack.material = mats.get("paper"); pack.parent = root; pack.position.z = 0.1;
    const wet = MeshBuilder.CreateSphere("pecete_wet", { diameter: 0.16, segments: 10 }, scene);
    wet.material = mats.get("bomb"); wet.parent = root; wet.position.set(0, 0.08, 0.12); wet.scaling.set(1.2, 0.6, 1.0);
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
  private stunned = false;
  private shieldVisual: Mesh | null = null;
  private weaponMeshes: Map<string, TransformNode> = new Map();
  private currentWeapon: string | null = null;
  private nameplateTex: DynamicTexture | null = null;
  private visualYaw = 0;
  private targetYaw = 0;
  private recoilTimer = 0;
  private hitTimer = 0;
  private hitDir = { x: 0, z: 0 };
  private breathTime = 0;
  private speedSmooth = 0;

  constructor(scene: Scene, mats: MaterialLibrary, team: 0 | 1, name: string, isSelf: boolean) {
    this.scene = scene; this.mats = mats; this.team = team;
    const root = new TransformNode("char_" + name, scene);
    const bodyRoot = new TransformNode("body_" + name, scene);
    bodyRoot.parent = root;
    const upperBody = new TransformNode("upper_" + name, scene);
    upperBody.parent = bodyRoot;
    upperBody.position.y = 0.95;

    const skin = mats.get("skin"); const hair = mats.get("hair");
    const uniform = mats.get("uniform"); const uniformDark = mats.get("uniformDark");
    const shoe = mats.get("shoe"); const metal = mats.get("metal");
    const paper = mats.get("paper");

    // --- hips / pelvis ---
    const pelvis = MeshBuilder.CreateCylinder("pelvis", { height: 0.2, diameter: 0.42, tessellation: 12 }, scene);
    pelvis.material = uniformDark; pelvis.parent = bodyRoot; pelvis.position.set(0, 0.95, 0); pelvis.rotation.z = Math.PI / 2;

    // --- legs with joints ---
    const leftHip = new TransformNode("lhip", scene); leftHip.parent = bodyRoot; leftHip.position.set(-0.13, 0.95, 0);
    const leftThigh = MeshBuilder.CreateCapsule("lthigh", { height: 0.42, radius: 0.085, tessellation: 12, subdivisions: 2 }, scene);
    leftThigh.material = uniformDark; leftThigh.parent = leftHip; leftThigh.position.y = -0.21;
    const leftKnee = new TransformNode("lknee", scene); leftKnee.parent = leftHip; leftKnee.position.y = -0.42;
    const leftShin = MeshBuilder.CreateCapsule("lshin", { height: 0.38, radius: 0.075, tessellation: 12, subdivisions: 2 }, scene);
    leftShin.material = uniformDark; leftShin.parent = leftKnee; leftShin.position.y = -0.19;
    const leftShoe = MeshBuilder.CreateSphere("lshoe", { diameter: 0.22, segments: 12 }, scene);
    leftShoe.material = shoe; leftShoe.parent = leftKnee; leftShoe.position.set(0, -0.4, 0.08); leftShoe.scaling.set(1.15, 0.55, 1.35);
    const leftShoeToe = MeshBuilder.CreateSphere("lshoetoe", { diameter: 0.16, segments: 8 }, scene); leftShoeToe.material = shoe; leftShoeToe.parent = leftKnee; leftShoeToe.position.set(0, -0.4, 0.18);
    // joint spheres
    const lHipJoint = MeshBuilder.CreateSphere("lhipj", { diameter: 0.21, segments: 10 }, scene); lHipJoint.material = uniformDark; lHipJoint.parent = leftHip; lHipJoint.position.y = 0;
    const lKneeJoint = MeshBuilder.CreateSphere("lkneej", { diameter: 0.18, segments: 10 }, scene); lKneeJoint.material = uniformDark; lKneeJoint.parent = leftKnee; lKneeJoint.position.y = 0;

    const rightHip = new TransformNode("rhip", scene); rightHip.parent = bodyRoot; rightHip.position.set(0.13, 0.95, 0);
    const rightThigh = MeshBuilder.CreateCapsule("rthigh", { height: 0.42, radius: 0.085, tessellation: 12, subdivisions: 2 }, scene);
    rightThigh.material = uniformDark; rightThigh.parent = rightHip; rightThigh.position.y = -0.21;
    const rightKnee = new TransformNode("rknee", scene); rightKnee.parent = rightHip; rightKnee.position.y = -0.42;
    const rightShin = MeshBuilder.CreateCapsule("rshin", { height: 0.38, radius: 0.075, tessellation: 12, subdivisions: 2 }, scene);
    rightShin.material = uniformDark; rightShin.parent = rightKnee; rightShin.position.y = -0.19;
    const rightShoe = MeshBuilder.CreateSphere("rshoe", { diameter: 0.22, segments: 12 }, scene);
    rightShoe.material = shoe; rightShoe.parent = rightKnee; rightShoe.position.set(0, -0.4, 0.08); rightShoe.scaling.set(1.15, 0.55, 1.35);
    const rightShoeToe = MeshBuilder.CreateSphere("rshoetoe", { diameter: 0.16, segments: 8 }, scene); rightShoeToe.material = shoe; rightShoeToe.parent = rightKnee; rightShoeToe.position.set(0, -0.4, 0.18);
    const rHipJoint = MeshBuilder.CreateSphere("rhipj", { diameter: 0.21, segments: 10 }, scene); rHipJoint.material = uniformDark; rHipJoint.parent = rightHip; rHipJoint.position.y = 0;
    const rKneeJoint = MeshBuilder.CreateSphere("rkneej", { diameter: 0.18, segments: 10 }, scene); rKneeJoint.material = uniformDark; rKneeJoint.parent = rightKnee; rKneeJoint.position.y = 0;

    // --- torso (rounded capsule, tapered) ---
    const lowerTorso = MeshBuilder.CreateCapsule("lowerTorso", { height: 0.22, radius: 0.2, tessellation: 12, subdivisions: 2 }, scene);
    lowerTorso.material = uniform; lowerTorso.parent = upperBody; lowerTorso.position.set(0, 0.12, 0);
    const torso = MeshBuilder.CreateCapsule("torso", { height: 0.44, radius: 0.26, tessellation: 16, subdivisions: 2 }, scene);
    torso.material = uniform; torso.parent = upperBody; torso.position.set(0, 0.42, 0);
    // chest taper: scale lower part narrower
    lowerTorso.scaling.set(0.95, 1, 0.95);
    // shoulders (rounded)
    const shoulderL = MeshBuilder.CreateSphere("shoulderL", { diameter: 0.24, segments: 10 }, scene); shoulderL.material = uniform; shoulderL.parent = upperBody; shoulderL.position.set(-0.34, 0.62, 0);
    const shoulderR = MeshBuilder.CreateSphere("shoulderR", { diameter: 0.24, segments: 10 }, scene); shoulderR.material = uniform; shoulderR.parent = upperBody; shoulderR.position.set(0.34, 0.62, 0);
    // blazer lapels (rounded)
    const lapelL = MeshBuilder.CreateCapsule("lapelL", { height: 0.34, radius: 0.05, tessellation: 8, subdivisions: 1 }, scene);
    lapelL.material = uniformDark; lapelL.parent = upperBody; lapelL.position.set(-0.18, 0.46, 0.18); lapelL.rotation.z = 0.25;
    const lapelR = MeshBuilder.CreateCapsule("lapelR", { height: 0.34, radius: 0.05, tessellation: 8, subdivisions: 1 }, scene);
    lapelR.material = uniformDark; lapelR.parent = upperBody; lapelR.position.set(0.18, 0.46, 0.18); lapelR.rotation.z = -0.25;
    // shirt front
    const shirt = MeshBuilder.CreateBox("shirt", { width: 0.24, height: 0.42, depth: 0.025 }, scene);
    shirt.material = paper; shirt.parent = upperBody; shirt.position.set(0, 0.42, 0.185);
    // tie (rounded)
    const tie = MeshBuilder.CreateCylinder("tie", { height: 0.28, diameter: 0.05, tessellation: 8 }, scene);
    tie.material = mats.get("ringEnemy"); tie.parent = upperBody; tie.position.set(0, 0.48, 0.2); tie.rotation.x = Math.PI / 2;
    const tieKnot = MeshBuilder.CreateSphere("tieKnot", { diameter: 0.09, segments: 10 }, scene);
    tieKnot.material = mats.get("ringEnemy"); tieKnot.parent = upperBody; tieKnot.position.set(0, 0.64, 0.2);
    // collar (rounded)
    const collar = MeshBuilder.CreateCylinder("collar", { height: 0.36, diameter: 0.06, tessellation: 12 }, scene);
    collar.material = paper; collar.parent = upperBody; collar.position.set(0, 0.7, 0.16); collar.rotation.z = Math.PI / 2;
    // buttons
    for (let i = 0; i < 3; i++) {
      const btn = MeshBuilder.CreateSphere("btn", { diameter: 0.035, segments: 6 }, scene);
      btn.material = metal; btn.parent = upperBody; btn.position.set(0, 0.55 - i * 0.12, 0.19);
    }
    // pocket
    const pocket = MeshBuilder.CreateBox("pocket", { width: 0.14, height: 0.1, depth: 0.02 }, scene);
    pocket.material = uniformDark; pocket.parent = upperBody; pocket.position.set(-0.18, 0.3, 0.18);
    // backpack (rounded)
    const bp = MeshBuilder.CreateCapsule("backpack", { height: 0.46, radius: 0.16, tessellation: 10, subdivisions: 1 }, scene);
    bp.material = mats.get("plastic"); bp.parent = upperBody; bp.position.set(0, 0.4, -0.26);
    const bpStrapL = MeshBuilder.CreateBox("bpStrapL", { width: 0.05, height: 0.4, depth: 0.06 }, scene);
    bpStrapL.material = mats.get("plastic"); bpStrapL.parent = upperBody; bpStrapL.position.set(-0.18, 0.4, -0.18);
    const bpStrapR = MeshBuilder.CreateBox("bpStrapR", { width: 0.05, height: 0.4, depth: 0.06 }, scene);
    bpStrapR.material = mats.get("plastic"); bpStrapR.parent = upperBody; bpStrapR.position.set(0.18, 0.4, -0.18);

    // --- arms with joints ---
    const leftShoulder = new TransformNode("lshoulder", scene); leftShoulder.parent = upperBody; leftShoulder.position.set(-0.4, 0.58, 0);
    const leftUpperArm = MeshBuilder.CreateCapsule("luarm", { height: 0.34, radius: 0.08, tessellation: 12, subdivisions: 2 }, scene);
    leftUpperArm.material = uniform; leftUpperArm.parent = leftShoulder; leftUpperArm.position.y = -0.17;
    const leftElbow = new TransformNode("lelbow", scene); leftElbow.parent = leftShoulder; leftElbow.position.y = -0.34;
    const leftForearm = MeshBuilder.CreateCapsule("lfarm", { height: 0.3, radius: 0.07, tessellation: 12, subdivisions: 2 }, scene);
    leftForearm.material = uniform; leftForearm.parent = leftElbow; leftForearm.position.y = -0.15;
    const leftHand = MeshBuilder.CreateSphere("lhand", { diameter: 0.17, segments: 12 }, scene);
    leftHand.material = skin; leftHand.parent = leftElbow; leftHand.position.y = -0.34;
    const leftFingers = MeshBuilder.CreateSphere("lfingers", { diameter: 0.12, segments: 8 }, scene); leftFingers.material = skin; leftFingers.parent = leftHand; leftFingers.position.z = 0.06;
    const lShoulderJoint = MeshBuilder.CreateSphere("lshoulderj", { diameter: 0.20, segments: 10 }, scene); lShoulderJoint.material = uniform; lShoulderJoint.parent = leftShoulder; lShoulderJoint.position.y = 0;
    const lElbowJoint = MeshBuilder.CreateSphere("lelbowj", { diameter: 0.17, segments: 10 }, scene); lElbowJoint.material = uniform; lElbowJoint.parent = leftElbow; lElbowJoint.position.y = 0;

    const rightShoulder = new TransformNode("rshoulder", scene); rightShoulder.parent = upperBody; rightShoulder.position.set(0.4, 0.58, 0.04);
    const rightUpperArm = MeshBuilder.CreateCapsule("ruarm", { height: 0.34, radius: 0.08, tessellation: 12, subdivisions: 2 }, scene);
    rightUpperArm.material = uniform; rightUpperArm.parent = rightShoulder; rightUpperArm.position.y = -0.17;
    const rightElbow = new TransformNode("relbow", scene); rightElbow.parent = rightShoulder; rightElbow.position.y = -0.34;
    const rightForearm = MeshBuilder.CreateCapsule("rfarm", { height: 0.3, radius: 0.07, tessellation: 12, subdivisions: 2 }, scene);
    rightForearm.material = uniform; rightForearm.parent = rightElbow; rightForearm.position.y = -0.15;
    const rightHand = MeshBuilder.CreateSphere("rhand", { diameter: 0.17, segments: 12 }, scene);
    rightHand.material = skin; rightHand.parent = rightElbow; rightHand.position.y = -0.34;
    const rightFingers = MeshBuilder.CreateSphere("rfingers", { diameter: 0.12, segments: 8 }, scene); rightFingers.material = skin; rightFingers.parent = rightHand; rightFingers.position.z = 0.06;
    const rShoulderJoint = MeshBuilder.CreateSphere("rshoulderj", { diameter: 0.20, segments: 10 }, scene); rShoulderJoint.material = uniform; rShoulderJoint.parent = rightShoulder; rShoulderJoint.position.y = 0;
    const rElbowJoint = MeshBuilder.CreateSphere("relbowj", { diameter: 0.17, segments: 10 }, scene); rElbowJoint.material = uniform; rElbowJoint.parent = rightElbow; rElbowJoint.position.y = 0;

    // team band on left arm
    const band = MeshBuilder.CreateBox("band", { width: 0.18, height: 0.1, depth: 0.2 }, scene);
    band.material = mats.get(team === 0 ? "ringAlly" : "ringEnemy"); band.parent = leftShoulder; band.position.y = -0.05;

    // --- head ---
    const headPivot = new TransformNode("headpivot", scene); headPivot.parent = upperBody; headPivot.position.set(0, 0.86, 0);
    const head = MeshBuilder.CreateSphere("head", { diameter: 0.26, segments: 20 }, scene);
    head.material = skin; head.parent = headPivot; head.position.y = 0.2; head.scaling.set(0.94, 1.06, 0.92);
    // jaw line (slightly narrower capsule under chin)
    const jaw = MeshBuilder.CreateSphere("jaw", { diameter: 0.19, segments: 12 }, scene);
    jaw.material = skin; jaw.parent = headPivot; jaw.position.set(0, 0.05, 0.09); jaw.scaling.set(0.9, 0.62, 0.82);
    const skullTop = MeshBuilder.CreateSphere("skullTop", { diameter: 0.26, segments: 12 }, scene); skullTop.material = skin; skullTop.parent = headPivot; skullTop.position.set(0, 0.12, 0); skullTop.scaling.set(0.95, 0.5, 0.95);
    // hair: rounded cap (hemisphere) + sideburns + nape finish
    const hairCap = MeshBuilder.CreateSphere("hairCap", { diameter: 0.27, segments: 16 }, scene);
    hairCap.material = hair; hairCap.parent = headPivot; hairCap.position.set(0, 0.29, -0.02); hairCap.scaling.set(1.0, 0.45, 1.0);
    const hairBangs = MeshBuilder.CreateSphere("hairBangs", { diameter: 0.22, segments: 12 }, scene);
    hairBangs.material = hair; hairBangs.parent = headPivot; hairBangs.position.set(0, 0.28, 0.14); hairBangs.scaling.set(1.0, 0.18, 0.5);
    const hairSideL = MeshBuilder.CreateSphere("hairSideL", { diameter: 0.12, segments: 10 }, scene); hairSideL.material = hair; hairSideL.parent = headPivot; hairSideL.position.set(-0.14, 0.22, 0.02); hairSideL.scaling.set(0.6, 0.8, 0.7);
    const hairSideR = MeshBuilder.CreateSphere("hairSideR", { diameter: 0.12, segments: 10 }, scene); hairSideR.material = hair; hairSideR.parent = headPivot; hairSideR.position.set(0.14, 0.22, 0.02); hairSideR.scaling.set(0.6, 0.8, 0.7);
    const hairNape = MeshBuilder.CreateSphere("hairNape", { diameter: 0.15, segments: 10 }, scene); hairNape.material = hair; hairNape.parent = headPivot; hairNape.position.set(0, 0.15, -0.15); hairNape.scaling.set(1.0, 0.5, 0.55);
    // eyes
    const eyeL = MeshBuilder.CreateSphere("eyeL", { diameter: 0.05, segments: 10 }, scene);
    eyeL.material = mats.get("weaponDark"); eyeL.parent = headPivot; eyeL.position.set(-0.08, 0.18, 0.16);
    const eyeR = MeshBuilder.CreateSphere("eyeR", { diameter: 0.05, segments: 10 }, scene);
    eyeR.material = mats.get("weaponDark"); eyeR.parent = headPivot; eyeR.position.set(0.08, 0.18, 0.16);
    const browL = MeshBuilder.CreateCylinder("browL", { height: 0.06, diameter: 0.02, tessellation: 8 }, scene);
    browL.material = hair; browL.parent = headPivot; browL.position.set(-0.08, 0.22, 0.16); browL.rotation.z = Math.PI / 2;
    const browR = MeshBuilder.CreateCylinder("browR", { height: 0.06, diameter: 0.02, tessellation: 8 }, scene);
    browR.material = hair; browR.parent = headPivot; browR.position.set(0.08, 0.22, 0.16); browR.rotation.z = Math.PI / 2;
    const mouth = MeshBuilder.CreateCapsule("mouth", { height: 0.09, radius: 0.014, tessellation: 8, subdivisions: 1 }, scene);
    mouth.material = mats.get("ringEnemy"); mouth.parent = headPivot; mouth.position.set(0, 0.07, 0.16); mouth.rotation.z = Math.PI / 2;

    // team ring on ground
    const ring = MeshBuilder.CreateTorus("ring", { diameter: 1.05, thickness: 0.05, tessellation: 32 }, scene);
    ring.material = mats.get(team === 0 ? "ringAlly" : "ringEnemy"); ring.position.y = 0.03;
    ring.parent = root;

    // weapon anchor
    const weaponAnchor = new TransformNode("wanchor", scene);
    weaponAnchor.parent = rightHand; weaponAnchor.position.set(0, 0, 0.06);
    // shield anchor
    const shieldAnchor = new TransformNode("sanchor", scene);
    shieldAnchor.parent = leftHand; shieldAnchor.position.set(0, 0, 0.06);

    // nameplate
    let nameplate: Mesh | null = null;
    if (!isSelf) {
      const np = MeshBuilder.CreatePlane("nameplate", { width: 1.2, height: 0.28 }, scene);
      np.parent = root; np.position.y = 2.0; np.billboardMode = Mesh.BILLBOARDMODE_ALL;
      const tex = new DynamicTexture("np_" + name, { width: 256, height: 64 }, scene, true);
      const ctx = tex.getContext() as any;
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, 256, 64);
      ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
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
      root, bodyRoot, upperBody, head, headPivot,
      rightArm: rightShoulder, leftArm: leftShoulder,
      rightShoulder, leftShoulder, rightElbow, leftElbow,
      leftLeg: leftHip, rightLeg: rightHip, leftHip, rightHip, leftKnee, rightKnee,
      weaponAnchor, shieldAnchor, ring, nameplate,
    };
    this.visualYaw = root.rotation.y;
  }

  setWeaponVisual(id: string | null): void {
    for (const [k, m] of this.weaponMeshes) {
      if (k !== id) m.setEnabled(false);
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
      if (mat) { mat.alpha = 0.5; }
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

  playRecoil(): void { this.recoilTimer = 0.16; }
  playHit(dx: number, dz: number): void {
    this.hitTimer = 0.28;
    const len = Math.hypot(dx, dz) || 1;
    this.hitDir = { x: dx / len, z: dz / len };
  }

  animate(dt: number, speed: number, grounded: boolean, targetYaw?: number, aiming?: boolean): void {
    const p = this.parts;
    if (targetYaw !== undefined) this.targetYaw = targetYaw;
    // smooth body yaw
    let diff = this.targetYaw - this.visualYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const rate = 14.0;
    this.visualYaw += diff * Math.min(1, dt * rate);
    p.root.rotation.y = this.visualYaw;

    const aim = !!aiming;
    // smooth speed for acceleration/deceleration transitions
    this.speedSmooth += (speed - this.speedSmooth) * Math.min(1, dt * 8);
    const sp = Math.max(0, Math.min(6, this.speedSmooth));
    this.breathTime += dt;

    if (!grounded) {
      // air pose: legs slightly tucked, arms out for balance, no phase advance
      p.leftHip.rotation.x += (-0.35 - p.leftHip.rotation.x) * Math.min(1, dt * 10);
      p.rightHip.rotation.x += (-0.35 - p.rightHip.rotation.x) * Math.min(1, dt * 10);
      p.leftKnee.rotation.x += (0.6 - p.leftKnee.rotation.x) * Math.min(1, dt * 10);
      p.rightKnee.rotation.x += (0.6 - p.rightKnee.rotation.x) * Math.min(1, dt * 10);
      p.leftShoulder.rotation.x += (-0.25 - p.leftShoulder.rotation.x) * Math.min(1, dt * 8);
      p.rightShoulder.rotation.x += (-0.25 - p.rightShoulder.rotation.x) * Math.min(1, dt * 8);
      p.leftElbow.rotation.x += (0.3 - p.leftElbow.rotation.x) * Math.min(1, dt * 8);
      p.rightElbow.rotation.x += (0.3 - p.rightElbow.rotation.x) * Math.min(1, dt * 8);
      p.upperBody.position.y += (0.95 - p.upperBody.position.y) * Math.min(1, dt * 8);
      p.bodyRoot.position.y *= 0.85;
      p.bodyRoot.rotation.z *= 0.85;
    } else if (sp > 0.35) {
      // step frequency tied to ground speed: freq = speed / stepLength
      const stepLen = 1.05;
      const amp = Math.min(1, sp / 4.5);
      // keep stride length consistent with swing amplitude so feet don't slide:
      // phase rate scales inversely with amplitude (smaller swing => faster cycle)
      const ampClamped = Math.max(0.35, amp);
      const phaseRate = (sp / stepLen) * 2.2 / ampClamped;
      this.walkPhase += dt * phaseRate;
      const s = Math.sin(this.walkPhase);
      p.leftHip.rotation.x = s * (0.45 * amp);
      p.rightHip.rotation.x = -s * (0.45 * amp);
      p.leftKnee.rotation.x = Math.max(0, -s) * (0.55 * amp);
      p.rightKnee.rotation.x = Math.max(0, s) * (0.55 * amp);
      const aimShoulder = aim ? -0.5 : 0;
      p.leftShoulder.rotation.x = -s * (0.3 * amp) + aimShoulder + (this.currentWeapon && !aim ? -0.15 : 0);
      p.rightShoulder.rotation.x = s * (0.3 * amp) + (aim ? -0.6 : 0) + (this.currentWeapon && !aim ? -0.25 : 0);
      p.leftElbow.rotation.x = (this.currentWeapon ? 0.15 : 0) + Math.max(0, s) * 0.15 * amp + (aim ? 0.15 : 0);
      p.rightElbow.rotation.x = (this.currentWeapon ? 0.12 : 0) - Math.max(0, -s) * 0.12 * amp + (aim ? 0.3 : 0);
      p.upperBody.position.y = 0.95 + Math.abs(s) * 0.03 * amp;
      p.bodyRoot.position.y = Math.abs(s) * 0.02 * amp;
      p.bodyRoot.rotation.z = s * 0.018 * amp;
    } else {
      // idle: damp toward rest, aiming raises weapon
      p.leftHip.rotation.x *= 0.78;
      p.rightHip.rotation.x *= 0.78;
      p.leftKnee.rotation.x *= 0.78;
      p.rightKnee.rotation.x *= 0.78;
      if (aim) {
        p.leftShoulder.rotation.x += (-0.45 - p.leftShoulder.rotation.x) * Math.min(1, dt * 8);
        p.rightShoulder.rotation.x += (-0.6 - p.rightShoulder.rotation.x) * Math.min(1, dt * 8);
        p.leftElbow.rotation.x += (0.2 - p.leftElbow.rotation.x) * Math.min(1, dt * 8);
        p.rightElbow.rotation.x += (0.3 - p.rightElbow.rotation.x) * Math.min(1, dt * 8);
      } else {
        p.leftShoulder.rotation.x = this.currentWeapon ? -0.18 : (Math.sin(this.breathTime * 1.6) * 0.04);
        p.rightShoulder.rotation.x = this.currentWeapon ? -0.28 : (Math.sin(this.breathTime * 1.6 + 1) * 0.04);
        p.leftElbow.rotation.x *= 0.8;
        p.rightElbow.rotation.x = this.currentWeapon ? 0.12 : 0;
      }
      p.upperBody.position.y = 0.95 + Math.sin(this.breathTime * 1.6) * 0.012;
      p.bodyRoot.position.y *= 0.8;
      p.bodyRoot.rotation.z *= 0.85;
      this.walkPhase = 0;
    }

    // recoil
    if (this.recoilTimer > 0) {
      this.recoilTimer = Math.max(0, this.recoilTimer - dt);
      const k = this.recoilTimer / 0.16;
      p.rightShoulder.rotation.x -= 0.45 * k;
      p.rightElbow.rotation.x -= 0.2 * k;
      p.upperBody.rotation.x = -0.08 * k;
    } else {
      p.upperBody.rotation.x *= 0.8;
    }

    // hit reaction
    if (this.hitTimer > 0) {
      this.hitTimer = Math.max(0, this.hitTimer - dt);
      const k = this.hitTimer / 0.28;
      p.bodyRoot.rotation.x = this.hitDir.z * 0.25 * k;
      p.bodyRoot.rotation.z = -this.hitDir.x * 0.25 * k;
      p.upperBody.position.z = -0.06 * k;
    } else {
      p.bodyRoot.rotation.x *= 0.8;
      p.upperBody.position.z *= 0.8;
    }

    if (this.stunned) {
      p.bodyRoot.rotation.z = Math.sin(performance.now() * 0.025) * 0.18;
      p.headPivot.rotation.z = Math.sin(performance.now() * 0.03) * 0.12;
    } else {
      p.headPivot.rotation.z *= 0.85;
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
