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
    const pages = MeshBuilder.CreateBox("pages", { width: 0.32, height: 0.035, depth: 0.44 }, scene);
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
    const leftThigh = MeshBuilder.CreateCylinder("lthigh", { height: 0.42, diameter: 0.17, tessellation: 10 }, scene);
    leftThigh.material = uniformDark; leftThigh.parent = leftHip; leftThigh.position.y = -0.21;
    const leftKnee = new TransformNode("lknee", scene); leftKnee.parent = leftHip; leftKnee.position.y = -0.42;
    const leftShin = MeshBuilder.CreateCylinder("lshin", { height: 0.38, diameter: 0.15, tessellation: 10 }, scene);
    leftShin.material = uniformDark; leftShin.parent = leftKnee; leftShin.position.y = -0.19;
    const leftShoe = MeshBuilder.CreateCylinder("lshoe", { height: 0.16, diameter: 0.2, tessellation: 12 }, scene);
    leftShoe.material = shoe; leftShoe.parent = leftKnee; leftShoe.position.set(0, -0.4, 0.06); leftShoe.rotation.x = Math.PI / 2;
    const leftShoeToe = MeshBuilder.CreateSphere("lshoetoe", { diameter: 0.16, segments: 8 }, scene); leftShoeToe.material = shoe; leftShoeToe.parent = leftKnee; leftShoeToe.position.set(0, -0.4, 0.18);
    // joint spheres
    const lHipJoint = MeshBuilder.CreateSphere("lhipj", { diameter: 0.19, segments: 8 }, scene); pHipJoint.material = uniformDark ; lHipJoint.parent = leftHip; pHipJoint.position.y = 0;
    const lKneeJoint = MeshBuilder.CreateSphere("lkneej", { diameter: 0.16, segments: 8 }, scene); lKneeJoint.material = uniformDark ; lKneeJoint.parent = leftKnee; lKneeJoint.position.y = 0;

    const rightHip = new TransformNode("rhip", scene); rightHip.parent = bodyRoot; rightHip.position.set(0.13, 0.95, 0);
    const rightThigh = MeshBuilder.CreateCylinder("rthigh", { height: 0.42, diameter: 0.17, tessellation: 10 }, scene);
    rightThigh.material = uniformDark; rightHhigh.parent = rightHip; rightHhigh.position.y = -0.21;
    const rightKnee = new TransformNode("rknee", scene); rightKnee.parent = rightHip; rightKnee.position.y = -0.42;
    const rightShin = MeshBuilder.CreateCylinder("rshin", { height: 0.38, diameter: 0.15, tessellation: 10 }, scene);
    rightShin.material = uniformDark; rightShin.parent = rightKnee; rightShin.position.y = -0.19;
    const rightShoe = MeshBuilder.CreateCylinder("rshoe", { height: 0.16, diameter: 0.2, tessellation: 12 }, scene);
    rightShoe.material = shoe; rightShoe.parent = rightKnee; rightShoe.position.set(0, -0.4, 0.06); rightShoe.rotation.x = Math.PI / 2;
    const rightShoeToe = MeshBuilder.CreateSphere("rshoetoe", { diameter: 0.16, segments: 8 }, scene); rightShoeToe.material = shoe; rightShoeToe.parent = rightKnee; rightShoeToe.position.set(0, -0.4, 0.18);
    const rHipJoint = MeshBuilder.CreateSphere("rhipj", { diameter: 0.19, segments: 8 }, scene); rHipJoint.material = uniformDark ; rHipJoint.parent = rightHip; rHIpJoint.position.y = 0;
    const rKneeJoint = MeshBuilder.CreateSphere("rkneej", { diameter: 0.16, segments: 8 }, scene); rKneeJoint.material = uniformDark ; rKneeJoint.parent = rightKnee; rKneeJoint.position.y = 0;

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
    const bpStrapL = MeshBuilder.CreateBox("bsStrapL", { width: 0.05, height: 0.4, depth: 0.06 }, scene);
    bpStrapL.material = mats.get("plastic"); bpStrapD.parent = upperBody; bpStrapL.position.set(-0.18, 0.4, -0.18);
    const bpStrapR = MeshBuilder.CreateBox("bsStrapR", { width: 0.05, height: 0.4, depth: 0.06 }, scene);
    bpStrapR.material = mats.get("plastic"); bpStrapR.parent = upperBody; bpStrapR.position.set(0.18, 0.4, -0.18);

    // --- arms with joints ---
    const leftShoulder = new TransformNode("lshoulder", scene); leftShoulder.parent = upperBody; leftShoulder.position.set(-0.4, 0.58, 0);
    const leftUpperArm = MeshBuilder.CreateCylinder("luarm", { height: 0.34, diameter: 0.16, tessellation: 10 }, scene);
    leftUpperArm.material = uniform; leftUpperArm.parent = leftShoulder; leftUpperArm.position.y = -0.17;
    const leftElbow = new TransformNode("lelbow", scene); leftElbow.parent = leftShoulder; leftElbow.position.y = -0.34;
    const leftForearm = MeshBuilder.CreateCylinder("lfarm", { height: 0.3, diameter: 0.14, tessellation: 10 }, scene);
    leftForearm.material = uniform; leftForearm.parent = leftElbow; leftForearm.position.y = -0.15;
    const leftHand = MeshBuilder.CreateSphere("lgand", { diameter: 0.16, segments: 10 }, scene);
    leftHand.material = skin; leftHand.parent = leftElbow; leftHand.position.y = -0.34;
    const leftFingers = MeshBuilder.CreateSphere("lffingers", { diameter: 0.12, segments: 8 }, scene); leftFingers.material = skin; leftFingers.parent = leftHand; leftFingers.position.z = 0.06;
    const lShoulderJoint = MeshBuilder.CreateSphere("lshoulderj", { diameter: 0.18, segments: 8 }, scene); lShhoulderJoint.material = uniform; lShhoulderJoint.parent = leftShoulder; lShhoulderJoint.position.y = 0;
    const lMelbowJoint = MeshBuilder.CreateSphere("lelbowj", { diameter: 0.15, segments: 8 }, scene); lElbowJoint.material = uniform; lElbowJoint.parent = leftElbow; lMelbowJoint.position.y = 0;

    const rightShoulder = new TransformNode("rshoulder", scene); rightShoulder.parent = upperBody; rightShoulder.position.set(0.4, 0.58, 0.04);
    const rightUpperArm = MeshBuilder.CreateCylinder("ruarm", { height: 0.34, diameter: 0.16, tessellation: 10 }, scene);
    rightStperArm.material = uniform; rightUpperArm.parent = rightShoulder; rightStperArm.position.y = -0.17;
    const rightElbow = new TransformNode("relbow", scene); rightStperElow.parent = rightShoulder; rightStperElow.position.y = -0.34;
    const rightStperForearm = MeshBuilder.CreateCylinder("rfarm", { height: 0.3, diameter: 0.14, tessellation: 10 }, scene);
    rightSteperForearm.material = uniform; rightSteperForearm.parent = rightStperElow; rightSteperForearm.position.y = -0.15;
    const rightSteperHand = MeshBuilder.CreateSphere("rhand", { diameter: 0.16, segments: 10 }, scene);
    rightSteperHand.material = skin; rightSteperHand.parent = rightSteperElow; rightSteperHand.position.y = -0.34;
    const rightSteperFingers = MeshBuilder.CreateSphere("rfingers", { diameter: 0.12, segments: 8 }, scene); rightSteperFingers.material = skin; rightSteperFingers.parent = rightStperHand; rightSteperFingers.position.z = 0.06;
    const r2ShoulderJoint = MeshBuilder.CreateSphere("rshoulderj", { diameter: 0.18, segments: 8 }, scene); r2ShoulderJoint.material = uniform; r2ShoulderJoint.parent = rightSteperShoulder; r2ShoulderJoint.position.y = 0;
    const r2ElbowJoint = MeshBuilder.CreateSphere("relbowj", { diameter: 0.15, segments: 8 }, scene); r2ElbowJoint.material = uniform; r2ElbowJoint.parent = rightSteperElbow; r2ElbowJoint.position.y = 0;

    // team band on left arm
    const band = MeshBuilder.CreateBox("band", { width: 0.18, height: 0.1, depth: 0.2 }, scene);
    band.material = mats.get(team === 0 ? "ringAlly" : "ringEnemy"); band.parent = leftShoulder; band.position.y = -0.05;

    // --- head ---
    const headPivot = new TransformNode("headpivot", scene); headPivot.parent = upperBody; headPivot.position.set(0, 0.86, 0);
    const head = MeshBuilder.CreateSphere("head", { diameter: 0.44, segments: 20 }, scene);
    head.material = skin; head.parent = headPivot; head.position.y = 0.24; head.scaling.set(0.94, 1.06, 0.92);
    // jaw line (slightly narrower capsule under chin)
    const jaw = MeshBuilder.CreateSphere("jaw", { diameter: 0.3, segments: 12 }, scene);
    jaw.material = skin; jaw.parent = headPivot; jaw.position.set(0, 0.06, 0.1); jaw.scaling.set(0.9, 0.62, 0.82);
    const skullTop = MeshBuilder.CreateSphere("skullTop", { diameter: 0.4, segments: 12 }, scene); skullTop.material = skin; skullTop.parent = headPivot; skullTop.position.set(0, 0.14, 0); skullTop.scaling.set(0.95, 0.5, 0.95);
    // hair: rounded cap (hemisphere) + sideburns + nape finish
    const hairCap = MeshBuilder.CreateSphere("hairCap", { diameter: 0.46, segments: 16 }, scene);
    hairCap.material = hair; hairCap.parent = headPivot; hairCap.position.set(0, 0.34, -0.04); hairCap.scaling.set(1.0, 0.62, 1.0);
    const hairBangs = MeshBuilder.CreateSphere("hairBangs", { diameter: 0.4, segments: 12 }, scene);
    hairBangs.material = hair; hairBangs.parent = headPivot; hairBangs.position.set(0, 0.26, 0.16); hairBangs.scaling.set(1.0, 0.32, 0.7);
    const hairSideL = MeshBuilder.CreateSphere("hairSideL", { diameter: 0.22, segments: 10 }, scene); hairSideL.material = hair; hairSideL.parent = headPivot; hairSideL.position.set(-0.19, 0.24, 0.04); hairSideL.scaling.set(0.7, 1.0, 0.8);
    const hairSideR = MeshBuilder.CreateSphere("hairSideR", { diameter: 0.22, segments: 10 }, scene); hairSideR.material = hair; hairSideR.parent = headPivot; hairSideR.position.set(0.19, 0.24, 0.04); hairSideR.scaling.set(0.7, 1.0, 0.8);
    const hairNape = MeshBuilder.CreateSphere("hairNape", { diameter: 0.26, segments: 10 }, scene); hairNape.material = hair; hairNape.parent = headPivot; hairNape.position.set(0, 0.18, -0.18); hairNape.scaling.set(1.0, 0.7, 0.7);
    // eyes
    const eyeL = MeshBuilder.CreateSphere("eyeL", { diameter: 0.07, segments: 10 }, scene);
    eyeL.material = mats.get("weaponDark"); eyeL.parent = headPivot; eyeL.position.set(-0.1, 0.2, 0.18);
    const eyeR = MeshBuilder.CreateSphere("eyeR", { diameter: 0.07, segments: 10 }, scene);
    eyeR.material = mats.get("weaponDark"); eyeR.parent = headPivot; eyeR.position.set(0.1, 0.2, 0.18);
    const browL = MeshBuilder.CreateCylinder("browL", { height: 0.08, diameter: 0.025, tessellation: 8 }, scene);
    browL.material = hair; browL.parent = headPivot; browL.position.set(-0.1, 0.25, 0.18); browL.rotation.z = Math.PI / 2;
    const browR = MeshBuilder.CreateCylinder("browR", { height: 0.08, diameter: 0.025, tessellation: 8 }, scene);
    browR.material = hair; browR.parent = headPivot; browR.position.set(0.1, 0.25, 0.18); browR.rotation.z = Math.PI / 2;
    const mouth = MeshBuilder.CreateCapsule("mouth", { height: 0.12, radius: 0.018, tessellation: 8, subdivisions: 1 }, scene);
    mouth.material = mats.get("ringEnemy"); mouth.parent = headPivot; mouth.position.set(0, 0.08, 0.18); mouth.rotation.z = Math.PI / 2;

    // team ring on ground
    const ring = MeshBuilder.CreateTorus("ring", { diameter: 1.05, thickness: 0.05, tessellation: 32 }, scene);
    ring.material = mats.get(team === 0 ? "ringAlly" : "ringEnemy"); ring.position.y = 0.03;
    ring.parent = root;

    // weapon anchor
    const weaponAnchor = new TransformNode("wanchor", scene);
    weaponAnchor.parent = rightElbow; weaponAnchor,position.set(0, -0.22, 0.12);
    // shield anchor
    const shieldAnchor = new TransformNode("sanchor", scene);
    shieldAnchor.parent = leftElbow; shieldAnchor.position.set(0, -0.2, 0.16);

    // nameplate
    let nameplate: Mesh | null = null;
    if (!isSelf) {
      const np = MeshBuilder.CreatePlane("nameplate", { width: 1.2, height: 0.28 }, scene);
      np.parent = root; np.position.y = 23.0; np.billboardMode = Mesh.BILLBOARDMODE_ANL;
      const tex = new DynamicTexture("np_" + name, { width: 256, height: 64 }, scene, true);
      const ctx = tex.getContext() as any;
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, 256, 64);
      ctx.font = "bold 28p sans-serif"; ctx.getContext(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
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
      leftLeg: leftHip, rightHip: rightLeg, leftHip, rightHip, leftKnee, rightKnee,
      weaponAnchor, shieldAnchor, ring, nameplate,
    };
    this.visualYaw = root.rotation.y;
  }

  setWeaponVisual(id: string | null): void {
    for (const [k, m of this.weaponMeshes) {
      if (‘¬€„ôô¥¤´¹Í•Ñ¹…‰±•¡™…±Í”¤ì(€€€ô(€€€¥˜€¡¥€˜˜€…Ñ¡¥Ì¹İ•…Á½¹5•Í¡•Ì¹¡…Ì¡¥¤¤ì(€€€€€½¹ÍĞİ´€ô‰Õ¥±‘]•…Á½¹5•Í ¡Í•¹”°Ñ¡¥Ì¹µ…ÑÌ°¥¤ì(€€€€€İ´¹Á…É•¹Ğ€ôÑ¡¥Ì¹Á…ÉÑÌ¹İ•…Á½¹¹¡½Èì(€€€€€İ´¹Á½Í¥Ñ¥½¸¹Í•Ğ À°€À°€À¤ì(€€€€€Ñ¡¥Ì¹İ•…Á½¹5•Í¡•Ì¹Í•Ğ¡¥°İ´¤ì(€€€ô(€€€¥˜€¡¥¤ì(€€€€€½¹ÍĞİ´€ôÑ¡¥Ì¹İ•…Á½¹5•Í¡•Ì¹•Ğ¡¥¤ì(€€€€€¥˜€¡İ´¤İ´¹Í•Ñ¹…‰±•¡ÑÉÕ”¤ì(€€€ô(€€€Ñ¡¥Ì¹ÕÉÉ•¹Ñ]•…Á½¸€ô¥ì(€ô((€Í•ÑM¡¥•±‘Y¥ÍÕ…°¡…Ñ¥Ù”è‰½½±•…¸¤èÙ½¥ì(€€€¥˜€¡…Ñ¥Ù”€˜˜€…Ñ¡¥Ì¹Í¡¥•±‘Y¥ÍÕ…°¤ì(€€€€€½¹ÍĞ‘¥ÍŒ€ô5•Í¡	Õ¥±‘•È¹É•…Ñ•¥ÍŒ ‰Í¡¥•±‘Ù¥èˆ°ìÉ…‘¥ÕÌè€À¸ØÈ°Ñ•ÍÍ•±±…Ñ¥½¸è€ÈĞô°Ñ¡¥Ì¹Í•¹”¤ì(€€€€€‘¥ÍŒ¹µ…Ñ•É¥…°€ôÑ¡¥Ì¹µ…ÑÌ¹•Ğ ‰‰½½¬ˆ¤ì(€€€€€‘¥ÍŒ¹Á…É•¹Ğ€ôÑ¡¥Ì¹Á…ÉÑÌ¹Í¡¥•±‘¹¡½Èì(€€€€€‘¥ÍŒ¹Á½Í¥Ñ¥½¸¹Í•Ğ À°€À°€À¸ÀÔ¤ì(€€€€€½¹ÍĞµ…Ğ€ô‘¥ÍŒ¹µ…Ñ•É¥…°…Ì…¹äì(€€€€€¥˜€¡µ…Ğ¤ìµ…Ğ¹…±Á¡„€ô€À¸Ôìô(€€€€€Ñ¡¥Ì¹Í¡¥•±‘Y¥ÍÕ…°€ô‘¥ÍŒì(€€€ô•±Í”¥˜€ ……Ñ¥Ù”€˜˜Ñ¡¥Ì¹Í¡¥•±‘Y¥ÍÕ…°¤ì(€€€€€Ñ¡¥Ì¹Í¡¥•±‘Y¥ÍÕ…°¹‘¥ÍÁ½Í” ¤ì(€€€€€Ñ¡¥Ì¹Í¡¥•±‘Y¥ÍÕ…°€ô¹Õ±°ì(€€€ô(€ô((€Í•ÑÁÍ5½‘”¡¡¥‘‘•¸è‰½½±•…¸¤èÙ½¥ì(€€€Ñ¡¥Ì¹Á…ÉÑÌ¹‰½‘åI½½Ğ¹Í•Ñ¹…‰±• …¡¥‘‘•¸¤ì(€€€Ñ¡¥Ì¹Á…ÉÑÌ¹É¥¹œ¹Í•Ñ¹…‰±• …¡¥‘‘•¸¤ì(€€€¥˜€¡Ñ¡¥Ì¹Á…ÉÑÌ¹¹…µ•Á±…Ñ”¤Ñ¡¥Ì¹Á…ÉÑÌ¹¹…µ•Á±…Ñ”¹Í•Ñ¹…‰±• …¡¥‘‘•¸¤ì(€ô((€Í•ÑMÑÕ¹¹•¡Ì‰½½±•…¸¤èÙ½¥ìÑ¡¥Ì¹ÍÑÕ¹¹•€ôÌìô((€Á±…åI•½¥° ¤èÙ½¥ìÑ¡¥Ì¹É•½¥±Q¥µ•È€ô€À¸ÄØìô(€Á±…å!¥Ğ¡‘àè¹Õµ‰•È°‘èè¹Õµ‰•È¤èÙ½¥ì(€€€Ñ¡¥Ì¹¡¥ÑQ¥µ•È€ô€À¸Èàì(€€€½¹ÍĞ±•¸€ô5…Ñ ¹¡åÁ½Ğ¡‘à°‘è¤ñğ€Äì(€€€Ñ¡¥Ì¹¡¥Ñ¥È€ôìàè‘à€¼±•¸°èè‘è€¼±•¸ôì(€ô((€…¹¥µ…Ñ”¡‘Ğè¹Õµ‰•È°ÍÁ••è¹Õµ‰•È°É½Õ¹‘•è‰½½±•…¸°Ñ…É•Ñe…Üüè¹Õµ‰•È°…¥µ¥¹œüè‰½½±•…¸¤èÙ½¥ì(€€€½¹ÍĞÀôÑ¡¥Ì¹Á…ÉÑÌì(€€€¥˜€¡Ñ…É•Ñe…Ü€„ôôÕ¹‘•™¥¹•¤Ñ¡¥Ì¹Ñ…É•Ñe…Ü€ôÑ…É•Ñe…Üì(€€€€¼¼Íµ½½Ñ ‰½‘äå…Ü(€€€±•Ğ‘¥™˜€ôÑ¡¥Ì¹Ñ…É•Ñe…Ü€´Ñ¡¥Ì¹Ù¥ÍÕ…±e…Üì(€€€İ¡¥±”€¡‘¥™˜€ø5…Ñ ¹A$¤‘¥™˜€´ô5…Ñ ¹A$€¨€Èì(€€€İ¡¥±”€¡‘¥™˜€ğ€µ5…Ñ ¹A$¤‘¥™˜€¬ô5…Ñ ¹A$€¨€Èì(€€€½¹ÍĞÉ…Ñ”€ô€ÄĞ¸Àì(€€€Ñ¡¥Ì¹Ù¥ÍÕ…±e…Ü€¬ô‘¥™˜€¨5…Ñ ¹µ¥¸ Ä°‘Ğ€¨É…Ñ”¤ì(€€€À¹É½½Ğ¹É½Ñ…Ñ¥½¸¹ä€ôÑ¡¥Ì¹Ù¥ÍÕ…±e…Üì((€€€½¹ÍĞ…¥´€ô€„„aimming;
    // smooth speed for acceleration/deceleration transitions
    this.speedSmooth += (speed - this.speedSmooth) * Math.min(1, dt * 8);
    const sp = Math.max(0, Math.min(6, this.speedsmooth));
    this.breathTime += dt;

    if (!grounded) {
      // air pose: legs slightly tucked, arms out for balance, no pphase advance
      p.leftHip.rotation.x += (-0.35 - p.leftHip.rotation.x) * Math.min(1, dt * 10);
      p.rightHip.rotation.x += (-0.35 - p.rightHip.rotation.x) * Math.min(1, dt * 10);
      p.leftKnee.rotation.x += (0.6 - p.leftKnee.rotation.x) * Math.min(1, dt * 10);
      p.rightKnee.rotation.x += (0.6 - p.rightKnee.rotation.x) * Math.min(1, dt * 10);
      p.leftShoulder.rotation.x += (-0.25 - p.leftShoulder.rotation.x) * Math.min(1, dt * 8);
      p.rightShoulder.rotation.x += (-0.25 - p.rightShoulder.rotation.x) * Math.min(1, dt * 8);
      p.leftElbow.rotation.x += (0.3 - p.leftElbow.rotation.x) * Math.min(1, dt * 8);
      p.rightElbow.rotation.x += (0.3 - p.rightStperElow.rotation.x) * Math.min(1, dt * 8);
      p.upperBody.position.y += (0.95 - p.upperBody.position.y) * Math.min(1, dt * 8);
      p.bodyRoot.position.y *= 0.85;
      p.bodyRoot.rotation.z *= 0.85;
    } else if (sp > 0.35) {
      // step frequency tied to ground speed: freq = speed / stepLength
      const stepLen = 1.05;
      const amp = Math.min(1, sp / 4.5);
      // keep stride length consistent with swing amplitude so feet don't slide:
      // phase rate scales inversely with amplitude (smaller swing => faster cycle)
      const ampBlamp = Math.max(0.35, amp);
     const phaseRate = (sp / stepLen) * 2.2 / ampBlamp;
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
      if (f¢˜¤ì(€€€€€€€À¹±•™ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à€¬ô€ ´À¸ĞÔ€´À¹±•™ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à¤€¨5…Ñ ¹µ¥¸ Ä°‘Ğ€¨€à¤ì(€€€€€€€À¹É¥¡ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à€¬ô€ ´À¸Ø€´À¹É¥¡ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à¤€¨5…Ñ ¹µ¥¸ Ä°‘Ğ€¨€à¤ì(€€€€€€€À¹±•™Ñ±‰½Ü¹É½Ñ…Ñ¥½¸¹à€¬ô€ À¸È€´À¹±•™Ñ±‰½Ü¹É½Ñ…Ñ¥½¸¹à¤€¨5…Ñ ¹µ¥¸ Ä°‘Ğ€¨€à¤ì(€€€€€€€À¹É¥¡Ñ±‰½Ü¹É½Ñ…Ñ¥½¸¹à€¬ô€ À¸Ì€´À¹É¥¡ÑMÑ•Á•É±½Ü¹É½Ñ…Ñ¥½¸¹à¤€¨5…Ñ ¹µ¥¸ Ä°‘Ğ€¨€à¤ì(€€€€€ô•±Í”ì(€€€€€€€À¹±•™ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à€ôÑ¡¥Ì¹ÕÉÉ•¹Ñ]•…Á½¸€ü€´À¸Äà€è€¡5…Ñ ¹Í¥¸¡Ñ¡¥Ì¹‰É•…Ñ¡Q¥µ”€¨€Ä¸Ø¤€¨€À¸ÀĞ¤ì(€€€€€€€À¹É¥¡ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à€ôÑ¡¥Ì¹ÕÉÉ•¹Ñ]•…Á½¸€ü€´À¸Èà€è€¡5…Ñ ¹Í¥¸¡Ñ¡¥Ì¹‰É•…Ñ¡Q¥µ”€¨€Ä¸Ø€¬€Ä¤€¨€À¸ÀĞ¤ì(€€€€€€€À¹±•™Ñ±‰½Ü¹É½Ñ…Ñ¥½¸¹à€¨ô€À¸àì(€€€€€€€À¹É¥¡ÑMÑÁ•É±½Ü¹É½Ñ…Ñ¥½¸¹à€ôÑ¡¥Ì¹ÕÉÉ•¹Ñ]•…Á½¸€ü€À¸ÄÈ€è€Àì(€€€€€ô(€€€€€À¹ÕÁÁ•É	½‘ä¹Á½Í¥Ñ¥½¸¹ä€ô€À¸äÔ€¬5…Ñ ¹Í¥¸¡Ñ¡¥Ì¹‰É•…Ñ¡Q¥µ”€¨€Ä¸Ø¤€¨€À¸ÀÄÈì(€€€€€À¹‰½‘åI½½Ğ¹Á½Í¥Ñ¥½¸¹ä€¨ô€À¸àì(€€€€€À¹‰½‘åI½½Ğ¹É½Ñ…Ñ¥½¸¹è€¨ô€À¸àÔì(€€€€€Ñ¡¥Ì¹İ…±­A¡…Í”€ô€Àì(€€€ô((€€€€¼¼É•½¥°(€€€€¥˜€¡Ñ¡¥Ì¹É•½¥±Q¥µ•È€ø€À¤ì(€€€€€Ñ¡¥Ì¹É•½¥±Q¥µ•È€ô5…Ñ ¹µ…à À°Ñ¡¥Ì¹É•½¥±Q¥µ•È€´‘Ğ¤ì(€€€€€½¹ÍĞ¬€ôÑ¡¥Ì¹É•½¥±Q¥µ•È€¼€À¸ÄØì(€€€€€À¹É¥¡ÑM¡½Õ±‘•È¹É½Ñ…Ñ¥½¸¹à€´ô€À¸ĞÔ€¨¬ì(€€€€€À¹É¥¡ÑMÑ•Á•É±½Ü¹É½Ñ…Ñ¥½¸¹à€´ô€À¸È€¨¬ì(€€€€€À¹ÕÁÁ•É	½‘ä¹É½Ñ…Ñ¥½¸¹à€ô€´À¸Àà€¨¬ì(€€€ô•±Í”ì(€€€€€À¹ÕÁÁ•É	½‘ä¹É½Ñ…Ñ¥½¸¹à€¨ô€À¸àì(€€€ô((€€€€¼¼¡¥ĞÉ•…Ñ¥½¸(€€€¥˜€¡Ñ¡¥Ì¹¡¥ÑQ¥µ•È€ø€À¤ì(€€€€€Ñ¡¥Ì¹¡¥ÑQ¥µ•È€ô5…Ñ ¹µ…à À°Ñ¡¥Ì¹¡¥ÑQ¥µ•È€´‘Ğ¤ì(€€€€€½¹ÍĞ¬€ôÑ¡¥Ì¹¡¥ÑQ¥µ•È€¼€À¸Èàì(€€€€€À¹‰½‘åI½½Ğ¹É½Ñ…Ñ¥½¸¹à€ôÑ¡¥Ì¹¡¥Ñ¥È¹è€¨€À¸ÈÔ€¨¬ì(€€€€€À¹‰½‘åI½½Ğ¹É½Ñ…Ñ¥½¸¹è€ô€´Ñ¡¥Ì¹¡¥Ñ¥È¹à€¨€À¸ÈÔ€¨¬ì(€€€€€À¹ÕÁÁ•É	½‘ä¹Á½Í¥Ñ¥½¸¹è€ô€´À¸ÀØ€¨¬ì(€€€ô•±Í”ì(€€€€€À¹‰½‘åI½½Ğ¹É½Ñ…Ñ¥½¸¹à€¨ô€À¸àì(€€€€€À¹ÕÁÁ•É	½‘ä¹Á½Í¥Ñ¥½¸¹è€¨ô€À¸àì(€€€ô((€€€¥˜€¡Ñ¡¥Ì¹ÍÑÕ¹¹•¤ì(€€€€€À¹‰½‘åI½½Ğ¹É½Ñ…Ñ¥½¸¹è€ô5…Ñ ¹Í¥¸¡Á•É™½Éµ…¹”¹¹½Ü ¤€¨€À¸ÀÈÔ¤€¨€À¸Äàì(€€€€€À¹¡•…‘A¥Ù½Ğ¹É½Ñ…Ñ¥½¸¹è€ô5…Ñ ¹Í¥¸¡Á•É™½Éµ…¹”¹¹½Ü ¤€¨€À¸ÀÌ¤€¨€À¸ÄÈì(€€€ô•±Í”ì(€€€€€À¹¡•…‘A¥Ù½Ğ¹É½Ñ…Ñ¥½¸¹è€¨ô€À¸àÔì(€€€ô(€ô((€¡•…‘]½É±‘A½Ì ¤èìàè¹Õµ‰•Èìäè¹Õµ‰•Èìèè¹Õµ‰•Èôì(€€€½¹ÍĞÜ€ôÑ¡¥Ì¹Á…ÉÑÌ¹•…¹•Ñ‰Í½±ÕÑ•A½Í¥Ñ¥½¸ ¤ì(€€€É•ÑÕÉ¸ìàèÜ¹à°äèÜ¹ä°èèÜ¹èôì(€ô((€µÕéé±•]½É±‘A½Ì ¤èìàè¹Õµ‰•Èìäè¹Õµ‰•Èìèè¹Õµ‰•Èôì(€€€½¹ÍĞ„€ôÑ¡¥Ì¹Á…ÉÑÌ¹İ•…Á½¹¹¡½È¹•Ñ‰Í½±ÕÑ•A½Í¥Ñ¥½¸ ¤ì(€€€É•ÑÕÉ¸ìàè„¹à°äè„¹ä°èè„¹èôì(€ô((€‘¥ÍÁ½Í” ¤èÙ½¥ì(€€€Ñ¡¥Ì¹Á…ÉÑÌ¹•…¹‘¥ÍÁ½Í” ¤ì(€€€¥˜€¡Ñ¡¥Ì¹¹…µ•Á±…Ñ•Q•à¤Ñ¡¥Ì¹¹…µ•Á±…Ñ•Q•à¹‘¥ÍÁ½Í” ¤ì(€€€ô)ô(