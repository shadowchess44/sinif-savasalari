import { Vector3, MeshBuilder, Mesh, StandardMaterial, Color3 } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import type { MaterialLibrary } from "../render/PBRMaterials";

interface Bomb {
  owner: string;
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  life: number;
  mesh: Mesh;
  exploded: boolean;
}

export interface SlipZone {
  x: number; z: number; radius: number; timeLeft: number; mesh: Mesh;
}

export class ProjectileSystem {
  scene: Scene;
  mats: MaterialLibrary;
  bombs: Bomb[] = [];
  zones: SlipZone[] = [];
  colliders: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }[] = [];

  constructor(scene: Scene, mats: MaterialLibrary) { this.scene = scene; this.mats = mats; }

  setColliders(c: typeof this.colliders): void { this.colliders = c; }

  throwBomb(owner: string, origin: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }): void {
    const mesh = MeshBuilder.CreateSphere("bomb", { diameter: 0.3, segments: 8 }, this.scene);
    const mat = new StandardMaterial("bombmat", this.scene);
    mat.diffuseColor = Color3.FromHexString("#7fd6ff");
    mat.emissiveColor = Color3.FromHexString("#2a6aff");
    mesh.material = mat;
    mesh.position.set(origin.x, origin.y, origin.z);
    this.bombs.push({
      owner, pos: { ...origin }, vel: { x: dir.x * 14, y: dir.y * 14 + 2, z: dir.z * 14 },
      life: 2.5, mesh, exploded: false,
    });
  }

  update(dt: number): void {
    // bombs
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.life -= dt;
      b.vel.y -= 18 * dt;
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      b.pos.z += b.vel.z * dt;
      b.mesh.position.set(b.pos.x, Math.max(0.15, b.pos.y), b.pos.z);
      // collision with ground or wall or time
      let explode = b.life <= 0 || b.pos.y <= 0.15;
      if (!explode) {
        for (const c of this.colliders) {
          if (b.pos.x >= c.minX && b.pos.x <= c.maxX && b.pos.z >= c.minZ && b.pos.z <= c.maxZ && b.pos.y <= c.maxY && b.pos.y >= c.minY) {
            explode = true; break;
          }
        }
      }
      if (explode) {
        this.spawnZone(b.pos.x, b.pos.z);
        b.mesh.dispose();
        this.bombs.splice(i, 1);
      }
    }
    // zones decay
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.timeLeft -= dt;
      z.mesh.scaling.setAll(1 + (1 - z.timeLeft / 6) * 0.05);
      const mat = z.mesh.material as any;
      if (mat) mat.alpha = Math.max(0.15, z.timeLeft / 6 * 0.4);
      if (z.timeLeft <= 0) { z.mesh.dispose(); this.zones.splice(i, 1); }
    }
  }

  private spawnZone(x: number, z: number): void {
    const mesh = MeshBuilder.CreateDisc("zone", { radius: 3.2, tessellation: 32 }, this.scene);
    mesh.position.set(x, 0.06, z);
    mesh.rotation.x = Math.PI / 2;
    const mat = new StandardMaterial("zonemat", this.scene);
    mat.diffuseColor = Color3.FromHexString("#7fd6ff");
    mat.emissiveColor = Color3.FromHexString("#2a6aff");
    mat.alpha = 0.4;
    mesh.material = mat;
    this.zones.push({ x, z, radius: 3.2, timeLeft: 6, mesh });
  }

  slipZones(): { x: number; z: number; radius: number }[] {
    return this.zones.map((z) => ({ x: z.x, z: z.z, radius: z.radius }));
  }

  dispose(): void {
    for (const b of this.bombs) b.mesh.dispose();
    for (const z of this.zones) z.mesh.dispose();
    this.bombs.length = 0; this.zones.length = 0;
  }
}
