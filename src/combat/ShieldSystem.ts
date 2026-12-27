export class ShieldSystem {
  static MAX = 120;
  static DURATION = 5;
  static COOLDOWN = 8;
  hp = 0;
  active = false;
  timer = 0;
  cooldown = 0;
  broken = false;

  activate(): boolean {
    if (this.active || this.cooldown > 0) return false;
    this.hp = ShieldSystem.MAX;
    this.active = true;
    this.timer = ShieldSystem.DURATION;
    this.broken = false;
    return true;
  }

  absorb(damage: number): number {
    if (!this.active) return damage;
    const a = Math.min(this.hp, damage);
    this.hp -= a;
    if (this.hp <= 0) {
      this.active = false;
      this.hp = 0;
      this.cooldown = ShieldSystem.COOLDOWN;
      this.broken = true;
    }
    return damage - a;
  }

  update(dt: number): void {
    if (this.active) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.active = false;
        this.hp = 0;
        this.cooldown = 2;
      }
    } else if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }
  }
}
