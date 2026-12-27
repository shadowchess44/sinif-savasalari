export class GameLoop {
  private raf = 0;
  private running = false;
  private last = 0;
  private cb: (dt: number) => void;
  constructor(cb: (dt: number) => void) { this.cb = cb; }
  start(): void {
    if (this.running) return;
    this.running = true; this.last = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.cb(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop(): void { this.running = false; if (this.raf) cancelAnimationFrame(this.raf); }
}
