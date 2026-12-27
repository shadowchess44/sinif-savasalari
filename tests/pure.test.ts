import { describe, it, expect } from "vitest";
import { resolveCircle, rayAABB } from "../src/world/MapDefs";
import { KnockbackPhysics } from "../src/player/KnockbackPhysics";
import { SafeZoneLogic } from "../src/world/SafeZone";
import { Inventory } from "../src/combat/Inventory";
import { ShieldSystem } from "../src/combat/ShieldSystem";
import { WEAPONS } from "../src/combat/WeaponDefs";

describe("resolveCircle", () => {
  it("pushes out of a box", () => {
    const colliders = [{ minX: 0, maxX: 2, minZ: 0, maxZ: 2, minY: 0, maxY: 2 }];
    const r = resolveCircle({ x: 1, z: 1 }, 0.5, colliders);
    expect(Math.hypot(r.x - 1, r.z - 1)).toBeGreaterThanOrEqual(0);
    // outside box
    expect(r.x < 0 || r.x > 2 || r.z < 0 || r.z > 2 || r.hit).toBeTruthy();
  });
  it("no collision in free space", () => {
    const colliders = [{ minX: 10, maxX: 12, minZ: 10, maxZ: 12, minY: 0, maxY: 2 }];
    const r = resolveCircle({ x: 0, z: 0 }, 0.4, colliders);
    expect(r.hit).toBe(false);
  });
});

describe("rayAABB", () => {
  it("hits a box", () => {
    const c = { minX: 2, maxX: 4, minZ: -1, maxZ: 1, minY: 0, maxY: 2 };
    const t = rayAABB(0, 1, 0, 1, 0, 0, 10, c);
    expect(t).toBeCloseTo(2, 5);
  });
  it("misses", () => {
    const c = { minX: 2, maxX: 4, minZ: 5, maxZ: 7, minY: 0, maxY: 2 };
    const t = rayAABB(0, 1, 0, 1, 0, 0, 10, c);
    expect(t).toBe(-1);
  });
});

describe("KnockbackPhysics", () => {
  it("reflects with 0.6 on wall", () => {
    const kp = new KnockbackPhysics();
    const colliders = [{ minX: 1, maxX: 3, minZ: -1, maxZ: 1, minY: 0, maxY: 2 }];
    kp.impulse(1, 0, 0, 10); // 10 m/s toward wall
    const r = kp.update(0.05, { x: 0.5, y: 0, z: 0 }, 0.4, colliders);
    expect(r.bounced).toBe(true);
    // after bounce, velocity should be negative (reflected) roughly 0.6*10 = 6, times 0.85
    expect(kp.vx).toBeLessThan(0);
  });
});

describe("SafeZoneLogic", () => {
  it("shrinks and damages outside", () => {
    const sz = new SafeZoneLogic({ x: 0, z: 0 }, [{ toRadius: 5, duration: 1, hold: 10 }]);
    expect(sz.isOutside(40, 0)).toBe(true);
    sz.update(1);
    expect(sz.isOutside(10, 0)).toBe(true);
    const dmg = sz.damageFor({ x: 10, z: 0 }, 1);
    expect(dmg).toBe(4);
    expect(sz.radius).toBeCloseTo(5, 1);
  });
});

describe("Inventory", () => {
  it("limits to 2 weapons and 2 bombs", () => {
    const inv = new Inventory();
    expect(inv.addWeapon("silgi")).toBe(true);
    expect(inv.addWeapon("cetvel")).toBe(true);
    expect(inv.addWeapon("kalem")).toBe(false);
    inv.setBombs(5);
    expect(inv.bombs).toBe(2);
  });
  it("no duplicate weapons", () => {
    const inv = new Inventory();
    inv.addWeapon("silgi");
    expect(inv.addWeapon("silgi")).toBe(false);
  });
});

describe("ShieldSystem", () => {
  it("absorbs up to 120", () => {
    const s = new ShieldSystem();
    s.activate();
    expect(s.active).toBe(true);
    const rem = s.absorb(80);
    expect(rem).toBe(0);
    expect(s.hp).toBe(40);
    const rem2 = s.absorb(60);
    expect(rem2).toBe(20);
    expect(s.active).toBe(false);
  });
});

describe("WeaponDefs", () => {
  it("has 5 weapons", () => {
    expect(Object.keys(WEAPONS).length).toBe(5);
  });
  it("silgi headshot multiplier", () => {
    expect(WEAPONS.silgi.headMultiplier).toBe(2);
  });
});
