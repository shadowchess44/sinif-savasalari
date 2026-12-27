export interface WeaponDef {
  id: "silgi" | "cetvel" | "pecete" | "deneme" | "kalem";
  name: string;
  type: "sniper" | "shotgun" | "bomb" | "shield" | "melee";
  damage: number;
  headMultiplier: number;
  fireRate: number;
  range: number;
  pellets?: number;
  spread?: number;
  knockback: number;
  description: string;
  color: string;
}

export const WEAPONS: Record<WeaponDef["id"], WeaponDef> = {
  silgi: {
    id: "silgi", name: "Silgi", type: "sniper",
    damage: 70, headMultiplier: 2.0, fireRate: 1.35, range: 70, knockback: 6.5,
    description: "Uzun menzil, kafa vuruşu ölümcül. Tek atış, yavaş.",
    color: "#f3b7c6",
  },
  cetvel: {
    id: "cetvel", name: "Öğretmen Cetveli", type: "shotgun",
    damage: 11, headMultiplier: 1.3, fireRate: 0.9, range: 18, pellets: 7, spread: 0.09, knockback: 5.5,
    description: "Pompalı cetvel: yakın mesafede çoklu isabet.",
    color: "#c9a25a",
  },
  pecete: {
    id: "pecete", name: "Islak Peçete", type: "bomb",
    damage: 0, headMultiplier: 1, fireRate: 1.6, range: 22, knockback: 0,
    description: "Kaygan alan bombası: düşmanları savurur, kontrol kaybeder.",
    color: "#7fd6ff",
  },
  deneme: {
    id: "deneme", name: "Deneme Kitapçığı", type: "shield",
    damage: 0, headMultiplier: 1, fireRate: 0.5, range: 0, knockback: 0,
    description: "120 HP kalkan. Sersemletme ve vuruş hasarını emer.",
    color: "#2b8fd6",
  },
  kalem: {
    id: "kalem", name: "Uçlu Kalem", type: "melee",
    damage: 34, headMultiplier: 1.4, fireRate: 0.4, range: 2.6, knockback: 8.5,
    description: "Yakın dövüş + atıl. Hızlı, savurmalı.",
    color: "#f6d34a",
  },
};

export const WEAPON_ORDER: WeaponDef["id"][] = ["silgi", "cetvel", "kalem", "deneme", "pecete"];

export function getWeapon(id: WeaponDef["id"]): WeaponDef { return WEAPONS[id]; }
