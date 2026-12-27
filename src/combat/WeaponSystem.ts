import { Vector3 } from "@babylonjs/core";
import { WEAPONS } from "./WeaponDefs";
import type { Actor } from "../player/PlayerController";
import type { ActorContext } from "../player/PlayerController";

export interface FireResult {
  hit: boolean;
  headshot: boolean;
  damage: number;
  point: { x: number; y: number; z: number } | null;
  killedId: string | null;
}

export class WeaponSystem {
  // returns array of results (one per pellet)
  fire(shooter: Actor, actors: Actor[], ctx: ActorContext, origin: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }, onTracer?: (from: any, to: any, color: string) => void): FireResult[] {
    const results: FireResult[] = [];
    const wid = shooter.inv.current;
    if (!wid || wid === "pecete" || wid === "deneme") {
      // pecete handled by projectile system; deneme by shield
      if (wid === "deneme") {
        shooter.wantShield = true;
      }
      return results;
    }
    const def = WEAPONS[wid];
    // bot damage reduction
    const botDamageMap: Record<string, number> = { silgi: 40, cetvel: 15, kalem: 12 };
    const baseDamage = (shooter.isBot && botDamageMap[wid] !== undefined) ? botDamageMap[wid] : def.damage;
    if (shooter.fireTimer > 0) return results;
    shooter.fireTimer = def.fireRate;

    const pellets = def.pellets ?? 1;
    const spread = def.spread ?? 0;
    const color = def.id === "silgi" ? "#ffe08a" : def.id === "cetvel" ? "#fff3c4" : def.id === "kalem" ? "#f6d34a" : "#ffffff";

    for (let p = 0; p < pellets; p++) {
      // aim direction with spread
      let dx = dir.x, dy = dir.y, dz = dir.z;
      if (spread > 0) {
        const u = (Math.random() - 0.5) * spread;
        const v = (Math.random() - 0.5) * spread;
        // rotate
        const right = { x: dz, y: 0, z: -dx }; // perpendicular horizontal
        const rlen = Math.hypot(right.x, right.z) || 1;
        right.x /= rlen; right.z /= rlen;
        const up = { x: 0, y: 1, z: 0 };
        dx += right.x * u + up.x * v;
        dy += right.y * u + up.y * v;
        dz += right.z * u + up.z * v;
        const ln = Math.hypot(dx, dy, dz) || 1;
        dx /= ln; dy /= ln; dz /= ln;
      }

      // melee: kalem short range cone
      if (def.type === "melee") {
        // hit actors within range and within 60 deg cone
        let hitAny = false;
        for (const t of actors) {
          if (t === shooter || !t.alive || t.team === shooter.team) continue;
          const vx = t.pos.x - origin.x, vy = (t.pos.y + 1.0) - origin.y, vz = t.pos.z - origin.z;
          const d = Math.hypot(vx, vy, vz);
          if (d > def.range) continue;
          const dot = (vx * dx + vy * dy + vz * dz) / (d || 1);
          if (dot < 0.5) continue;
          // head?
          const headY = t.pos.y + 1.7;
          const headDist = Math.hypot(t.pos.x - origin.x, headY - origin.y, t.pos.z - origin.z);
          const isHead = headDist <= def.range && Math.abs(( (t.pos.x-origin.x)*dx + (headY-origin.y)*dy + (t.pos.z-origin.z)*dz)/headDist) > 0.85;
                     const dmg = baseDamage * (isHead ? def.headMultiplier : 1);
          const dealt = t.applyDamage(dmg, shooter.id, { x: dx, y: 0.2, z: dz }, def.knockback);
          shooter.damageDealt += dealt;
          if (!t.alive) { shooter.kills++; }
          results.push({ hit: true, headshot: isHead, damage: dealt, point: { x: t.pos.x, y: t.pos.y + 1, z: t.pos.z }, killedId: t.alive ? null : t.id });
          hitAny = true;
          if (onTracer) onTracer(origin, { x: t.pos.x, y: t.pos.y + 1, z: t.pos.z }, color);
        }
        if (!hitAny) {
          const end = { x: origin.x + dx * def.range, y: origin.y + dy * def.range, z: origin.z + dz * def.range };
          if (onTracer) onTracer(origin, end, color);
        }
        if (onTracer) onTracer(origin, { x: origin.x + dx * 0.6, y: origin.y + dy * 0.6, z: origin.z + dz * 0.6 }, color);
        continue;
      }

      // hitscan
      // static collision distance
      let staticDist = def.range;
      const sh = (window as any).__raycastStatic;
      // use ctx raycast if provided? We'll pass via global? Instead accept ctx in fire signature? Add param.
      // We'll handle static via a simple approach: check actors first then clamp by world bounds.
      // Find nearest actor hit
      let bestT: Actor | null = null;
      let bestDist = def.range;
      let bestHead = false;
      let bestPoint: { x: number; y: number; z: number } | null = null;
      for (const t of actors) {
        if (t === shooter || !t.alive || t.team === shooter.team) continue;
        // sphere tests: head sphere and body sphere
        const headY = t.pos.y + 1.72;
        const bodyY = t.pos.y + 0.95;
        // head
        const hvx = t.pos.x - origin.x, hvy = headY - origin.y, hvz = t.pos.z - origin.z;
        // ray-sphere intersection
        const headHit = raySphere(origin, { x: dx, y: dy, z: dz }, { x: t.pos.x, y: headY, z: t.pos.z }, 0.26, def.range);
        const bodyHit = raySphere(origin, { x: dx, y: dy, z: dz }, { x: t.pos.x, y: bodyY, z: t.pos.z }, 0.42, def.range);
        // choose nearest
        let candDist = Infinity, candHead = false;
        if (headHit !== null && headHit < candDist) { candDist = headHit; candHead = true; }
        if (bodyHit !== null && bodyHit < candDist) { candDist = bodyHit; candHead = false; }
        if (candDist < bestDist) {
          bestDist = candDist; bestT = t; bestHead = candHead;
          bestPoint = { x: origin.x + dx * candDist, y: origin.y + dy * candDist, z: origin.z + dz * candDist };
        }
      }
      // static wall clamp: if a wall is closer than bestDist, no hit
      // approximate: clamp bestDist to distance to room boundary along ray
      const wallDist = distanceToAABB(origin, { x: dx, y: dy, z: dz }, def.range);
      if (wallDist < bestDist) {
        bestDist = wallDist; bestT = null; bestPoint = { x: origin.x + dx * wallDist, y: origin.y + dy * wallDist, z: origin.z + dz * wallDist };
      }

      const end = bestPoint ?? { x: origin.x + dx * bestDist, y: origin.y + dy * bestDist, z: origin.z + dz * bestDist };
      if (onTracer) onTracer(origin, end, color);

      if (bestT) {
        const isHead = bestHead && wid === "silgi"; // headshot multiplier only for silgi? cetvel has 1.3
        const hm = isHead ? def.headMultiplier : (bestHead ? def.headMultiplier : 1);
        // For cetvel, headshot if head sphere hit
        const headshot = bestHead;
        const mult = headshot ? def.headMultiplier : 1;
        const dmg = baseDamage * mult;
        const dealt = bestT.applyDamage(dmg, shooter.id, { x: dx, y: 0.2, z: dz }, def.knockback, headshot);
        shooter.damageDealt += dealt;
        if (!bestT.alive) shooter.kills++;
        results.push({ hit: true, headshot, damage: dealt, point: bestPoint, killedId: bestT.alive ? null : bestT.id });
      } else {
        results.push({ hit: false, headshot: false, damage: 0, point: end, killedId: null });
      }
    }
    return results;
  }
}

function raySphere(origin: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }, center: { x: number; y: number; z: number }, r: number, maxDist: number): number | null {
  const ox = origin.x - center.x, oy = origin.y - center.y, oz = origin.z - center.z;
  const b = ox * dir.x + oy * dir.y + oz * dir.z;
  const c = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  let t = -b - sq;
  if (t < 0) t = -b + sq;
  if (t < 0 || t > maxDist) return null;
  return t;
}

function distanceToAABB(origin: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }, maxDist: number): number {
  // room walls at +/-20 (inner)
  let t = maxDist;
  // x slabs
  const slabs = [
    { min: -19.5, max: 19.5, val: (o: number, d: number) => o },
  ];
  // handle each axis
  const axes = [
    { o: origin.x, d: dir.x, min: -19.5, max: 19.5 },
    { o: origin.y, d: dir.y, min: 0.1, max: 5.8 },
    { o: origin.z, d: dir.z, min: -19.5, max: 19.5 },
  ];
  for (const a of axes) {
    if (Math.abs(a.d) < 1e-9) continue;
    const t1 = (a.min - a.o) / a.d;
    const t2 = (a.max - a.o) / a.d;
    const lo = Math.min(t1, t2), hi = Math.max(t1, t2);
    if (hi < 0) return 0;
    if (lo > 0 && lo < t) t = lo;
  }
  return Math.max(0.1, Math.min(t, maxDist));
}
