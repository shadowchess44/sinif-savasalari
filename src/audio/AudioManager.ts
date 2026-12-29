export type SoundName = "shoot" | "hit" | "headshot" | "death" | "step" | "zone" | "siren" | "bomb" | "pickup" | "menu" | "kill";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lastStep = 0;
  private volume = 0.35;

  ensure(): void {
    if (this.ctx) return;
    try {
      const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return;
      const c = new Ctor() as AudioContext;
      this.ctx = c;
      this.master = c.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
  }

  private rnd(min: number, max: number): number { return min + Math.random() * (max - min); }

  private tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.25, slide = 0, delay = 0): void {
    const ctx = this.ctx; const master = this.master;
    if (!ctx || !master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const f = freq * (0.96 + Math.random() * 0.08);
    osc.frequency.setValueAtTime(f, t);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.06);
  }

  private noise(dur: number, gain = 0.18, freq = 1200, q = 0.8): void {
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
    filt.type = "bandpass"; filt.frequency.value = freq; filt.Q.value = q;
    src.connect(filt); filt.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur);
  }

  play(name: SoundName): void {
    this.ensure();
    if (!this.ctx) return;
    switch (name) {
      case "shoot":
        this.noise(0.06, 0.14, 1800, 0.6);
        this.tone(220, 0.05, "square", 0.09, -80);
        this.tone(120, 0.09, "sawtooth", 0.05, -40, 0.01);
        break;
      case "hit":
        this.tone(720, 0.06, "triangle", 0.16, -120);
        this.noise(0.04, 0.08, 2200, 1.2);
        break;
      case "headshot":
        this.tone(980, 0.09, "triangle", 0.2, 320);
        this.tone(1450, 0.08, "sine", 0.14, 0, 0.02);
        this.noise(0.05, 0.1, 2600, 1.0);
        break;
      case "death":
        this.tone(520, 0.18, "sawtooth", 0.18, -380);
        this.tone(260, 0.28, "sine", 0.12, -120, 0.05);
        this.noise(0.12, 0.1, 900, 0.6);
        break;
      case "step": {
        const now = performance.now();
        if (now - this.lastStep < 260) return;
        this.lastStep = now;
        this.tone(this.rnd(80, 110), 0.045, "sine", 0.07, -15);
        this.noise(0.03, 0.05, 600, 0.5);
        break;
      }
      case "zone":
        this.tone(560, 0.14, "square", 0.13, 0);
        this.tone(880, 0.14, "square", 0.11, 0, 0.16);
        break;
      case "siren":
        this.tone(440, 0.2, "sawtooth", 0.12, 220);
        this.tone(660, 0.2, "sawtooth", 0.1, 220, 0.22);
        break;
      case "bomb":
        this.noise(0.28, 0.2, 900, 0.5);
        this.tone(90, 0.32, "sawtooth", 0.18, -50);
        this.tone(60, 0.4, "sine", 0.12, -20, 0.05);
        break;
      case "pickup":
        this.tone(520, 0.05, "sine", 0.12, 180);
        this.tone(760, 0.06, "sine", 0.1, 0, 0.06);
        break;
      case "menu":
        this.tone(440, 0.07, "sine", 0.1, 120);
        this.tone(660, 0.08, "sine", 0.08, 0, 0.08);
        break;
      case "kill":
        this.tone(880, 0.12, "triangle", 0.2, 400);
        this.tone(1320, 0.1, "sine", 0.14, 0, 0.06);
        this.noise(0.06, 0.1, 2800, 1.2);
        break;
    }
  }
}
