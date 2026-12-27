export type QualityLevel = "low" | "mid" | "high";

export type CameraMode = "tps" | "fps";

export interface Vec3 { x: number; y: number; z: number; }

export interface WeaponId {
  id: "silgi" | "cetvel" | "pecete" | "deneme" | "kalem";
}

export interface WeaponDef {
  id: WeaponId["id"];
  name: string;
  type: "sniper" | "shotgun" | "bomb" | "shield" | "melee";
  damage: number;
  fireRate: number; // seconds between shots
  range: number;
  ammo?: number;
  maxAmmo?: number;
  projectileSpeed?: number;
  knockback: number;
  description: string;
}

export interface PlayerState {
  id: string;
  name: string;
  isBot: boolean;
  team: 0 | 1;
  hp: number;
  shield: number;
  pos: Vec3;
  yaw: number;
  pitch: number;
  alive: boolean;
  kills: number;
}

export interface InventoryState {
  weapons: WeaponId["id"][]; // max 2
  bombs: number; // count of wet wipes bombs
  shieldActive: boolean;
  shieldHp: number;
}

export interface SafeZoneState {
  center: Vec3;
  radius: number;
  targetRadius: number;
  shrinkSpeed: number; // m/s
  damagePerSec: number;
}

export type GameMode = "1v1" | "3v3";

export interface QualitySettings {
  level: QualityLevel;
  textureSize: number;
  shadows: boolean;
  pbr: boolean;
  hardwareScalingLevel: number;
  particles: "min" | "med" | "high";
}
