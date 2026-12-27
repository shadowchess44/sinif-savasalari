import { Scene, MeshBuilder, Mesh, Vector3, TransformNode, Color3, StandardMaterial } from "@babylonjs/core";
import type { MaterialLibrary } from "./PBRMaterials";

export class MeshFactory {
  constructor(private scene: Scene, private mats: MaterialLibrary) {}

  box(name: string, w: number, h: number, d: number, x: number, y: number, z: number, kind: any, parent?: TransformNode): Mesh {
    const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, this.scene);
    m.position.set(x, y, z);
    if (parent) m.parent = parent;
    m.material = this.mats.get(kind);
    this.mats.applyScale(m.material as any, 1, 1);
    return m;
  }

  plane(name: string, w: number, h: number, x: number, y: number, z: number, kind: any, rotX = 0, rotY = 0): Mesh {
    const m = MeshBuilder.CreatePlane(name, { width: w, height: h }, this.scene);
    m.position.set(x, y, z);
    m.rotation.x = rotX; m.rotation.y = rotY;
    m.material = this.mats.get(kind);
    return m;
  }

  cyl(name: string, h: number, d: number, x: number, y: number, z: number, kind: any, parent?: TransformNode): Mesh {
    const m = MeshBuilder.CreateCylinder(name, { height: h, diameter: d, tessellation: 12 }, this.scene);
    m.position.set(x, y, z);
    if (parent) m.parent = parent;
    m.material = this.mats.get(kind);
    return m;
  }

  sphere(name: string, d: number, x: number, y: number, z: number, kind: any): Mesh {
    const m = MeshBuilder.CreateSphere(name, { diameter: d, segments: 12 }, this.scene);
    m.position.set(x, y, z);
    m.material = this.mats.get(kind);
    return m;
  }

  torus(name: string, diameter: number, thickness: number, x: number, y: number, z: number, kind: any): Mesh {
    const m = MeshBuilder.CreateTorus(name, { diameter, thickness, tessellation: 48 }, this.scene);
    m.position.set(x, y, z);
    m.material = this.mats.get(kind);
    return m;
  }

  disc(name: string, diameter: number, x: number, y: number, z: number, kind: any): Mesh {
    const m = MeshBuilder.CreateDisc(name, { radius: diameter / 2, tessellation: 32 }, this.scene);
    m.position.set(x, y, z);
    m.rotation.x = Math.PI / 2;
    m.material = this.mats.get(kind);
    return m;
  }
}
