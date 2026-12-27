export interface KPos { x: number; y: number; z: number; }

export class KnockbackPhysics {
  vx = 0; vy = 0; vz = 0;
  private gravity = 24;
  private drag = 2.8;

  impulse(nx: number, ny: number, nz: number, amount: number): void {
    const len = Math.hypot(nx, ny, nz) || 1;
    this.vx += (nx / len) * amount;
    this.vy += (ny / len) * amount;
    this.vz += (nz / len) * amount;
  }

  get horizontalSpeed(): number { return Math.hypot(this.vx, this.vz); }

  update(dt: number, pos: KPos, radius: number, colliders: { minX:number; maxX:number; minZ:number; maxZ:number; minY:number; maxY:number }[]): { pos: KPos; bounced: boolean; impact: number } {
    let x = pos.x, y = pos.y, z = pos.z;
    let bounced = false;
    let impact = 0;

    // gravity
    if (y > 0 || this.vy > 0) this.vy -= this.gravity * dt;

    // horizontal movement with collision + bounce
    const nx = x + this.vx * dt;
    const nz = z + this.vz * dt;
    // resolve circle
    const { x: rx, z: rz, hit } = resolveCircleSimple(nx, nz, radius, colliders);
    if (hit) {
      // normal from desired to resolved (approx)
      const dx = rx - nx, dz = rz - nz;
      const dlen = Math.hypot(dx, dz);
      if (dlen > 1e-6) {
        const nnx = dx / dlen, nnz = dz / dlen;
        const dot = this.vx * nnx + this.vz * nnz;
        if (dot < 0 && Math.abs(dot) > 2.0) {
          // reflect with 0.6 restitution
          const e = 0.6;
          this.vx = (this.vx - (1 + e) * dot * nnx) * 0.85;
          this.vz = (this.vz - (1 + e) * dot * nnz) * 0.85;
          bounced = true;
          impact = Math.abs(dot);
        } else {
          // slide: kill velocity into wall
          this.vx *= 0.4;
          this.vz *= 0.4;
        }
      }
      x = rx; z = rz;
    } else {
      x = ng; z = nz;
    }

    // vertical
    y += this.vy * dt;
    if (y <= 0) {
      if (this.vy < -3) {
        this.vy = -this.vy * 0.3;
        bounced = true;
        impact = Math.max(impact, Math.abs(this.vy));
      } else {
        this.vy = 0;
      }
      y = 0;
    }

    // drag
    const damp = Math.exp(-this.drag * dt);
    this.vx *= damp;
    this.vz *= damp;
    if (Math.abs(this.vx) < 0.05 && y <= 0) this.vy = 0;

    return { pos: { x, y, z }, bounced, impact };
  }

  reset(): void { this.vx = this.vy = this.vz = 0; }
}

function resolveCircleSimple(posX: number, posZ: number, radius: number, colliders: { minX:number; maxX:number; minZ:number; maxZ:number; minY:number; maxY:number }[]) {
  let x = posX, z = posZ;
  let hit = false;
  for (let pass = 0; pass < 4; pass++) {
    let pushed = false;
    for (const c of colliders) {
      if (c.maxY < 0.6) continue;
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - cx, dz = z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        pushed = true;
        if (distSq < 1e-9) {
          const dl = x - c.minX, dr = c.maxX - x, dn = z - c.minZ, df = c.maxZ - z;
          const m = Math.min(dl, dr, dn, df);
          if (m === dl) x = c.minX - radius;
          else if (m === dr) x = c.maxX + radius;
          else if (m === dn) z = c.minZ - radius;
          else z = c.maxZ + radius;
        } else {
          const dist = Math.sqrt(distSq);
          const penetration = radius - dist;
          x += (dx / dist) * penetration;
          z += (dz / dist) * penetration;
        }
      }
    }
    if (!pushed) break;
  }
  return { x, z, hit };
}
