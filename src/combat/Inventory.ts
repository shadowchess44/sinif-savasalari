export type WeaponId = "silgi" | "cetvel" | "pecete" | "deneme" | "kalem";

export class Inventory {
  static MAX_WEAPONS = 2;
  static MAX_BOMBS = 2;
  weapons: WeaponId[] = [];
  bombs = 0;
  selected = 0;

  constructor(weapons: WeaponId[] = [], bombs = 0) {
    for (const w of weapons) this.addWeapon(w);
    this.bombs = Math.min(Inventory.MAX_BOMBS, Math.max(0, bombs));
  }

  addWeapon(id: WeaponId): boolean {
    if (this.weapons.length >= Inventory.MAX_WEAPONS) return false;
    if (this.weapons.includes(id)) return false;
    this.weapons.push(id);
    return true;
  }

  removeWeapon(id: WeaponId): void {
    this.weapons = this.weapons.filter((w) => w !== id);
    if (this.selected >= this.weapons.length) this.selected = Math.max(0, this.weapons.length - 1);
  }

  select(index: number): boolean {
    if (index < 0 || index >= this.weapons.length) return false;
    this.selected = index;
    return true;
  }

  cycle(dir: number): void {
    if (this.weapons.length === 0) return;
    this.selected = (this.selected + dir + this.weapons.length) % this.weapons.length;
  }

  get current(): WeaponId | null {
    return this.weapons[this.selected] ?? null;
  }

  setBombs(n: number): void {
    this.bombs = Math.min(Inventory.MAX_BOMBS, Math.max(0, n));
  }

  has(id: WeaponId): boolean { return this.weapons.includes(id); }
}
