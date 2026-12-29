export interface Vec2 { x: number; z: number; }
export interface Collider { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; }

export type PropKind =
  | "floor" | "wallN" | "wallS" | "wallW" | "wallE" | "blackboard"
  | "desk" | "chair" | "teacherdesk" | "locker" | "bookcase" | "cabinet"
  | "poster" | "clock" | "light" | "window" | "ceiling" | "trim" | "door";

export interface PropDef { kind: PropKind; x: number; z: number; w: number; d: number; h: number; rotY?: number; }

export interface MapDef {
  size: number;
  colliders: Collider[];
  props: PropDef[];
  spawns: { team0: Vec2[]; team1: Vec2[] };
  zoneCenter: { x: number; z: number };
}

function solid(minX: number, maxX: number, minZ: number, maxZ: number, maxY = 3, minY = 0): Collider {
  return { minX, maxX, minZ, maxZ, minY, maxY };
}

export type MapDetail = "low" | "mid" | "high";

export function buildClassroom(detail: MapDetail = "high"): MapDef {
  const props: PropDef[] = [];
  const colliders: Collider[] = [];

  // Outer walls (inner faces at +/-20)
  const t = 1.0;
  colliders.push(solid(-21, 21, 20, 21, 6), solid(-21, 21, -21, -20, 6), solid(-21, -20, -21, 21, 6), solid(20, 21, -21, 21, 6));
  props.push({ kind: "wallN", x: 0, z: 20.5, w: 42, d: t, h: 6 });
  props.push({ kind: "wallS", x: 0, z: -20.5, w: 42, d: t, h: 6 });
  props.push({ kind: "wallW", x: -20.5, z: 0, w: t, d: 42, h: 6 });
  props.push({ kind: "wallE", x: 20.5, z: 0, w: t, d: 42, h: 6 });

  // Floor + ceiling
  props.push({ kind: "floor", x: 0, z: 0, w: 40, d: 40, h: 0.05 });
  props.push({ kind: "ceiling", x: 0, z: 0, w: 40, d: 40, h: 0.05 });

  // Blackboard on front wall
  props.push({ kind: "blackboard", x: -1.5, z: 19.85, w: 13, d: 0.12, h: 3.2 });
  props.push({ kind: "blackboard", x: -1.5, z: 19.8, w: 13.2, d: 0.08, h: 3.4 });

  // Wainscot trim (visual handled in wall material)

  // Teacher's desk + chair
  props.push({ kind: "teacherdesk", x: 0, z: 13.6, w: 2.8, d: 0.95, h: 1.05 });
  props.push({ kind: "chair", x: 0, z: 14.7, w: 0.55, d: 0.55, h: 0.95 });
  colliders.push(solid(-1.4, 1.4, 13.1, 14.1, 1.05));
  colliders.push(solid(-0.3, 0.3, 14.4, 15.0, 0.95));

  // Podium / cabinet (left front)
  props.push({ kind: "cabinet", x: -12, z: 16.6, w: 2.0, d: 1.0, h: 1.15 });
  colliders.push(solid(-13.0, -11.0, 16.1, 17.1, 1.15));

  // Bookcase (right front)
  props.push({ kind: "bookcase", x: 13.5, z: 18.2, w: 2.6, d: 0.7, h: 2.2 });
  colliders.push(solid(12.2, 14.8, 17.85, 18.55, 2.2));

  // Student desks: tiered by detail
  const allCols = [-13.0, -9.4, -5.8, -2.2];
  const allRows = [8.0, 4.0, 0.0, -4.0];
  const nCols = detail === "low" ? 2 : detail === "mid" ? 3 : 4;
  const nRows = detail === "low" ? 2 : detail === "mid" ? 3 : 4;
  const cols = allCols.slice(0, nCols);
  const rows = allRows.slice(0, nRows);
  for (const cz of rows) {
    for (const cx of cols) {
      props.push({ kind: "desk", x: cx, z: cz, w: 1.5, d: 0.72, h: 0.76 });
      props.push({ kind: "chair", x: cx, z: cz - 0.72, w: 0.52, d: 0.52, h: 0.9 });
      colliders.push(solid(cx - 0.75, cx + 0.75, cz - 0.36, cz + 0.36, 0.76));
      colliders.push(solid(cx - 0.26, cx + 0.26, cz - 0.98, cz - 0.46, 0.9));
    }
  }

  // Lockers along back wall (tiered)
  let lx = -15.0;
  const lockerStep = detail === "low" ? 5.4 : detail === "mid" ? 3.6 : 2.7;
  while (lx <= 2.0) {
    props.push({ kind: "locker", x: lx, z: -19.35, w: 2.4, d: 0.7, h: 2.1 });
    colliders.push(solid(lx - 1.2, lx + 1.2, -19.7, -19.0, 2.1));
    lx += lockerStep;
  }

  // Right-side cabinets (mid+)
  if (detail !== "low") {
    props.push({ kind: "cabinet", x: 11.5, z: 5.5, w: 1.8, d: 1.8, h: 1.7 });
    props.push({ kind: "cabinet", x: 11.5, z: -8.0, w: 1.8, d: 1.8, h: 1.7 });
    colliders.push(solid(10.6, 12.4, 4.6, 6.4, 1.7));
    colliders.push(solid(10.6, 12.4, -8.9, -7.1, 1.7));
  }

  // Bookshelf left-rear (mid+)
  if (detail !== "low") {
    props.push({ kind: "bookcase", x: -16.5, z: 13.5, w: 1.0, d: 3.0, h: 1.9 });
    colliders.push(solid(-17.0, -16.0, 12.0, 15.0, 1.9));
  }

  // Table right-rear (mid+)
  if (detail !== "low") {
    props.push({ kind: "desk", x: 16.5, z: -15.5, w: 1.9, d: 1.0, h: 0.8 });
    colliders.push(solid(15.55, 17.45, -16.0, -15.0, 0.8));
  }

  // Door on back wall (visual)
  props.push({ kind: "door", x: -16.0, z: -20.42, w: 1.15, d: 0.1, h: 2.25 });

  // Wall clock + posters (mid+)
  if (detail !== "low") {
    props.push({ kind: "clock", x: 6.0, z: 19.82, w: 0.7, d: 0.05, h: 0.7 });
    props.push({ kind: "poster", x: -14.0, z: 19.82, w: 1.2, d: 0.05, h: 1.6 });
    props.push({ kind: "poster", x: 14.0, z: 19.82, w: 1.2, d: 0.05, h: 1.6 });
  }

  // Ceiling lights (tiered)
  const lightStep = detail === "low" ? 16 : 8;
  for (let i = -12; i <= 12; i += lightStep) {
    props.push({ kind: "light", x: i, z: -2, w: 1.6, d: 0.3, h: 0.12 });
    if (detail !== "low") props.push({ kind: "light", x: i, z: 9, w: 1.6, d: 0.3, h: 0.12 });
  }

  // Windows (left wall, tiered)
  const winStep = detail === "low" ? 16 : 8;
  for (let i = -12; i <= 12; i += winStep) {
    props.push({ kind: "window", x: -20.4, z: i, w: 0.1, d: 2.4, h: 2.2 });
  }

  const spawns = {
         team0: [{ x: -14.0, z: -10 }, { x: -14.0, z: -4 }, { x: -14.0, z: 2 }],
     team1: [{ x: 14.0, z: -10 }, { x: 14.0, z: -4 }, { x: 14.0, z: 2 }],
  };

  return { size: 40, colliders, props, spawns, zoneCenter: { x: 3, z: -2 } };
}

export function resolveCircle(pos: { x: number; z: number }, radius: number, colliders: Collider[]) {
  let x = pos.x, z = pos.z;
  let hit = false;
  for (let pass = 0; pass < 4; pass++) {
    let pushed = false;
    for (const c of colliders) {
      // ignore colliders not tall enough
      if (c.maxY < 0.6) continue;
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - cx, dz = z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        pushed = true;
        if (distSq < 1e-9) {
          // center is inside the box: push out through the nearest face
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

export function rayAABB(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, c: Collider): number {
  let tmin = 0, tmax = maxDist;
  const slabs = [
    { a: ox - c.minX, b: ox - c.maxX, d: dx },
    { a: oy - c.minY, b: oy - c.maxY, d: dy },
    { a: oz - c.minZ, b: oz - c.maxZ, d: dz },
  ];
  for (const s of slabs) {
    if (Math.abs(s.d) < 1e-8) {
      if (s.a < 0 || s.b > 0) return -1;
    } else {
      let t1 = -s.a / s.d;
      let t2 = -s.b / s.d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
  }
  if (tmin < 0) tmin = 0;
  if (tmin > maxDist) return -1;
  return tmin;
}

export function raycastStatic(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, colliders: Collider[]): { dist: number; nx: number; ny: number; nz: number } | null {
  let best = maxDist + 1;
  let bestC: Collider | null = null;
  for (const c of colliders) {
    const t = rayAABB(ox, oy, oz, dx, dy, dz, maxDist, c);
    if (t >= 0 && t < best) { best = t; bestC = c; }
  }
  if (!bestC || best > maxDist) return null;
  // normal: axis of closest face
  const px = ox + dx * best, py = oy + dy * best, pz = oz + dz * best;
  const eps = 0.05;
  let nx = 0, ny = 0, nz = 0;
  if (Math.abs(px - bestC.minX) < eps) nx = -1;
  else if (Math.abs(px - bestC.maxX) < eps) nx = 1;
  if (Math.abs(py - bestC.minY) < eps) ny = -1;
  else if (Math.abs(py - bestC.maxY) < eps) ny = 1;
  if (Math.abs(pz - bestC.minZ) < eps) nz = -1;
  else if (Math.abs(pz - bestC.maxZ) < eps) nz = 1;
  if (nx === 0 && ny === 0 && nz === 0) {
    // fallback by center
    const cx = (bestC.minX + bestC.maxX) / 2, cy = (bestC.minY + bestC.maxY) / 2, cz = (bestC.minZ + bestC.maxZ) / 2;
    const vx = px - cx, vy = py - cy, vz = pz - cz;
    const ax = Math.abs(vx), ay = Math.abs(vy), az = Math.abs(vz);
    if (ax >= ay && ax >= az) nx = Math.sign(vx) || 1;
    else if (ay >= ax && ay >= az) ny = Math.sign(vy) || 1;
    else nz = Math.sign(vz) || 1;
  }
  return { dist: best, nx, ny, nz };
}

export function sphereOverlap(ax: number, az: number, ar: number, bx: number, bz: number, br: number): boolean {
  const dx = ax - bx, dz = az - bz;
  return dx * dx + dz * dz < (ar + br) * (ar + br);
}
