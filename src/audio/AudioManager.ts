export type SoundName = "shoot" | "hit" | "headshot" | "death" | "step" | "zone" | "bomb" | "pickup";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lastStep = 0;

  ensure(): void {
    if (this.ctx) return;
    try {
      const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return;
      const c = new Ctor() as AudioContext;
      this.ctx = c;
      this.master = c.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.25, slide = 0): void {
    const ctx = this.ctx; const master = this.master;
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  private noise(dur: number, gain = 0.18): void {
    const ctx = this.ctx; const master = this.master;
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, n, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = gain;
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass"; filt.frequency.value = 1200; filt.Q.value = 0.8;
    src.connect(filt); filt.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur);
  }

  play(name: SoundName): void {
    this.ensure();
    if (!this.ctx) return;
    switch (name) {
      case "shoot": this.noise(0.08, 0.16); this.tone(180, 0.06, "square", 0.08, -60); break;
      case "hit": this.tone(880, 0.07, "triangle", 0.18, -200); break;
      case "headshot": this.tone(1200, 0.1, "triangle", 0.22, 400); this.tone(1700, 0.08, "sine", 0.12, 0); break;
      case "death": this.tone(420, 0.25, "sawtooth", 0.2, -300); break;
      case "step": {
        const now = performance.now();
        if (now - this.lastStep < 260) return;
        this.lastStep = now;
        this.tone(95, 0.05, "sine", 0.08, -20);
        break;
      }
      case "zone": this.tone(660, 0.18, "square", 0.15, 0); break;
      case "bomb": this.noise(0.25, 0.22); this.tone(70, 0.3, "sawtooth", 0.2, -40); break;
      case "pickup": this.tone(660, 0.06, "sine", 0.12, 220); break;
    }
  }
}