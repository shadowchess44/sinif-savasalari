export interface ZoneSegment { toRadius: number; duration: number; hold: number; }

export class SafeZoneLogic {
  center: { x: number; z: number };
  radius: number;
  segments: ZoneSegment[];
  segIndex = 0;
  segTime = 0; // time elapsed in current segment (shrink or hold)
  phase: "shrink" | "hold" = "shrink";
  damagePerSec = 4;

  constructor(center: { x: number; z: number }, segments: ZoneSegment[]) {
    this.center = center;
    this.segments = segments;
    this.radius = segments.length ? segments[0].toRadius + 6 : 30;
    // initial radius larger than first target so first segment shrinks
    this.radius = Math.max(this.radius, 28);
  }

  get finished(): boolean { return this.segIndex >= this.segments.length; }

  update(dt: number): void {
    if (this.finished) return;
    const seg = this.segments[this.segIndex];
    const startR = this.radius; // captured at segment start would be needed; store base
    // We'll store start radius per segment
    if (this.segTime === 0 && this.phase === "shrink") {
      this._segStartRadius = this.radius;
      this._segTargetRadius = seg.toRadius;
    }
    if (this.phase === "shrink") {
      const dur = Math.max(0.001, seg.duration);
      this.segTime += dt;
      const t = Math.min(1, this.segTime / dur);
      this.radius = this._segStartRadius + (this._segTargetRadius - this._segStartRadius) * t;
      if (t >= 1) {
        this.phase = "hold";
        this.segTime = 0;
      }
    } else {
      this.segTime += dt;
      if (this.segTime >= seg.hold) {
        this.segTime = 0;
        this.phase = "shrink";
        this.segIndex++;
      }
    }
  }

  private _segStartRadius = 0;
  private _segTargetRadius = 0;

  isOutside(x: number, z: number): boolean {
    const dx = x - this.center.x, dz = z - this.center.z;
    return dx * dx + dz * dz > this.radius * this.radius;
  }

  damageFor(pos: { x: number; z: number }, dt: number): number {
    if (this.isOutside(pos.x, pos.z)) return this.damagePerSec * dt;
    return 0;
  }

  // 0..1 progress of overall match zone (for HUD)
  progress(): number {
    return Math.min(1, (this.segments.length - (this.segments.length - this.segIndex)) / this.segments.length);
  }
}

export const DEFAULT_SEGMENTS: ZoneSegment[] = [
  { toRadius: 22, duration: 12, hold: 10 },
  { toRadius: 11, duration: 50, hold: 8 },
  { toRadius: 3.6, duration: 45, hold: 9999 },
];
