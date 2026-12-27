import {
  Scene, Texture, DynamicTexture, Color3, StandardMaterial, PBRMaterial, Material,
} from "@babylonjs/core";

export type MaterialKind =
  | "floor" | "wall" | "desk" | "chair" | "chalkboard" | "locker" | "bookcase" | "cabinet" | "teacherdesk" | "poster" | "paper"
  | "skin" | "uniform" | "uniformDark" | "hair" | "shoe" | "metal" | "wood" | "plastic" | "weaponDark"
  | "eraser" | "ruler" | "pencil" | "book" | "bomb" | "zone" | "ringAlly" | "ringEnemy" | "ringSelf" | "flat";

interface TextureSet { albedo: DynamicTexture; normal: DynamicTexture | null; orm: DynamicTexture | null; }

const COLOR_MAP: Record<string, string> = {
  skin: "#e9b98e", uniform: "#24407d", uniformDark: "#16264a", hair: "#2a211c",
  shoe: "#1b1b1f", metal: "#6b7a8a", wood: "#c9a06a", plastic: "#d8d8d8",
  weaponDark: "#2a2f3a", eraser: "#f3b7c6", ruler: "#c9a06a", pencil: "#f6d34a",
  book: "#2b8fd6", bomb: "#7fd6ff", zone: "#ffd23f", ringAlly: "#38e08a",
  ringEnemy: "#ff5b4d", ringSelf: "#ffd23f", paper: "#f4f0e4", chalkboard: "#1f3a2e",
};

const TEXTURED = new Set(["floor", "wall", "desk", "chair", "chalkboard", "locker", "bookcase", "cabinet", "teacherdesk", "poster", "paper"]);

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

function makeDynTex(name: string, size: number, scene: Scene, draw: (ctx: CanvasRenderingContext2D, S: number) => void): DynamicTexture {
  const tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  draw(ctx, size);
  tex.update(true);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

function makeDataTex(name: string, size: number, scene: Scene, data: Uint8ClampedArray): DynamicTexture {
  const tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const img = new ImageData(size, size);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
  tex.update(true);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

function heightFn(kind: string, x: number, y: number, S: number): number {
  if (kind === "floor") {
    const ts = S / 4;
    const gx = x % ts, gy = y % ts;
    const grout = gx < 2 || gx > ts - 2 || gy < 2 || gy > ts - 2;
    const n = Math.sin(x * 0.07) * 0.04 + Math.sin(y * 0.11) * 0.04;
    return grout ? 0.22 : 0.85 + n;
  }
  if (kind === "wall") {
    const by = Math.floor(S * 0.52);
    const trim = Math.abs(y - by) < 3;
    const n = Math.sin(x * 0.13) * Math.sin(y * 0.17) * 0.12;
    return trim ? 0.3 : 0.82 + n;
  }
  if (kind === "desk" || kind === "chair" || kind === "teacherdesk" || kind === "bookcase") {
    const grain = Math.sin(x * 0.12 + y * 0.02) * 0.18 + Math.sin(y * 0.4) * 0.06;
    return 0.72 + grain;
  }
  if (kind === "locker" || kind === "cabinet") {
    const ridge = (x % 16) < 2 ? 0.92 : 0.45;
    return ridge + Math.sin(y * 0.2) * 0.05;
  }
  if (kind === "chalkboard") {
    return 0.8 + 0.1 * Math.sin(x * 0.3) * Math.sin(y * 0.27);
  }
  if (kind === "poster" || kind === "paper") {
    return 0.85 + Math.sin(x * 0.05 + y * 0.07) * 0.05;
  }
  return 0.8;
}

export class MaterialLibrary {
  private scene: Scene;
  private quality: { level: string; textureSize: number; pbr: boolean; shadows: boolean; particles: string };
  private cache = new Map<string, Material>();
  private texCache = new Map<string, TextureSet>();
  private normalSize: number;

  constructor(scene: Scene, quality: { level: string; textureSize: number; pbr: boolean; shadows: boolean; particles: string }) {
    this.scene = scene;
    this.quality = quality;
    this.normalSize = Math.min(quality.textureSize, 512);
  }

  setQuality(q: { level: string; textureSize: number; pbr: boolean; shadows: boolean; particles: string }): void {
    this.quality = q;
    this.normalSize = Math.min(q.textureSize, 512);
    this.cache.clear();
    this.texCache.clear();
  }

  get(kind: MaterialKind): Material {
    const key = kind + "_" + this.quality.level;
    const cached = this.cache.get(key);
    if (cached) return cached;
    const mat = this.build(kind);
    this.cache.set(key, mat);
    return mat;
  }

  applyScale(mat: Material, u: number, v: number): void {
    const anyMat = mat as any;
    if (anyMat.diffuseTexture) { anyMat.diffuseTexture.uScale = u; anyMat.diffuseTexture.vScale = v; }
    if (anyMat.albedoTexture) { anyMat.albedoTexture.uScale = u; anyMat.albedoTexture.vScale = v; }
    if (anyMat.bumpTexture) { anyMat.bumpTexture.uScale = u; anyMat.bumpTexture.vScale = v; }
    if (anyMat.metallicTexture) { anyMat.metallicTexture.uScale = u; anyMat.metallicTexture.vScale = v; }
  }

  private build(kind: MaterialKind): Material {
    const scene = this.scene;
    const q = this.quality;
    const size = q.textureSize;

    if (kind === "flat") {
      const m = new StandardMaterial("flat", scene);
      m.disableLighting = true;
      m.emissiveColor = new Color3(1, 1, 1);
      return m;
    }

    const colorHex = COLOR_MAP[kind];
    if (colorHex && !TEXTURED.has(kind)) {
      if (q.pbr) {
        const m = new PBRMaterial(kind, scene);
        m.albedoColor = Color3.FromHexString(colorHex);
        m.metallic = (kind === "metal" || kind === "weaponDark") ? 0.5 : 0.05;
        m.roughness = (kind === "metal" || kind === "weaponDark") ? 0.35 : 0.72;
        return m;
      }
      const m = new StandardMaterial(kind, scene);
      m.diffuseColor = Color3.FromHexString(colorHex);
      m.specularColor = new Color3(0.05, 0.05, 0.05);
      return m;
    }

    // textured kinds
    const set = this.getTextureSet(kind, size);
    if (q.pbr) {
      const m = new PBRMaterial(kind, scene);
      m.albedoTexture = set.albedo;
      if (set.normal) m.bumpTexture = set.normal;
      if (set.orm) {
        m.metallicTexture = set.orm;
        m.useRoughnessFromMetallicTextureGreen = true;
        m.useMetallnessFromMetallicTextureBlue = true;
        m.useAmbientOcclusionFromMetallicTextureRed = true;
      }
      m.metallic = 1; m.roughness = 1;
      m.albedoColor = new Color3(1, 1, 1);
      return m;
    }
    const m = new StandardMaterial(kind, scene);
    m.diffuseTexture = set.albedo;
    m.specularColor = new Color3(0.04, 0.04, 0.04);
    return m;
  }

  private getTextureSet(kind: string, size: number): TextureSet {
    const key = kind + "_" + size;
    const cached = this.texCache.get(key);
    if (cached) return cached;
    const set = this.buildTextures(kind, size);
    this.texCache.set(key, set);
    return set;
  }

  private buildTextures(kind: string, size: number): TextureSet {
    const scene = this.scene;
    const nSize = this.normalSize;
    // albedo
    const albedo = makeDynTex(`alb_${kind}_${size}`, size, scene, (ctx, S) => {
      this.paintAlbedo(ctx, kind, S);
    });
    // normal
    let normal: DynamicTexture | null = null;
    if (this.quality.pbr) {
      const data = new Uint8ClampedArray(nSize * nSize * 4);
      for (let y = 0; y < nSize; y++) {
        for (let x = 0; x < nSize; x++) {
          const xm = (x - 1 + nSize) % nSize, xp = (x + 1) % nSize;
          const ym = (y - 1 + nSize) % nSize, yp = (y + 1) % nSize;
          const hl = heightFn(kind, xm, y, nSize);
          const hr = heightFn(kind, xp, y, nSize);
          const hu = heightFn(kind, x, ym, nSize);
          const hd = heightFn(kind, x, yp, nSize);
          const dx = (hr - hl) * 2.2;
          const dy = (hd - hu) * 2.2;
          const len = Math.hypot(dx, dy, 1);
          const nx = -dx / len, ny = -dy / len, nz = 1 / len;
          const i = (y * nSize + x) * 4;
          data[i] = (nx * 0.5 + 0.5) * 255;
          data[i + 1] = (ny * 0.5 + 0.5) * 255;
          data[i + 2] = (nz * 0.5 + 0.5) * 255;
          data[i + 3] = 255;
        }
      }
      normal = makeDataTex(`nrm_${kind}_${nSize}`, nSize, scene, data);
    }
    // ORM
    let orm: DynamicTexture | null = null;
    if (this.quality.pbr) {
      const data = new Uint8ClampedArray(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const h = heightFn(kind, x, y, size);
          // AO slightly darker in grooves
          const ao = Math.min(1, Math.max(0.55, h * 0.95 + 0.1));
          let rough = 0.75, metal = 0;
          if (kind === "floor") { rough = 0.32; metal = 0; }
          else if (kind === "wall") { rough = 0.85; metal = 0; }
          else if (kind === "desk" || kind === "chair" || kind === "teacherdesk" || kind === "bookcase") { rough = 0.45; metal = 0; }
          else if (kind === "locker" || kind === "cabinet") { rough = 0.32; metal = 0.7; }
          else if (kind === "chalkboard") { rough = 0.9; metal = 0; }
          else if (kind === "poster" || kind === "paper") { rough = 0.9; metal = 0; }
          const i = (y * size + x) * 4;
          data[i] = ao * 255;
          data[i + 1] = rough * 255;
          data[i + 2] = metal * 255;
          data[i + 3] = 255;
        }
      }
      orm = makeDataTex(`orm_${kind}_${size}`, size, scene, data);
    }
    return { albedo, normal, orm };
  }

  private paintAlbedo(ctx: CanvasRenderingContext2D, kind: string, S: number): void {
    const rng = mulberry32(kind.charCodeAt(0) * 997 + S);
    if (kind === "floor") {
      ctx.fillStyle = "#b8a98a"; ctx.fillRect(0, 0, S, S);
      const ts = S / 4;
      for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
        const v = 0.92 + rng() * 0.16;
        ctx.fillStyle = `rgba(${Math.floor(170 * v)},${Math.floor(150 * v)},${Math.floor(120 * v)},1)`;
        ctx.fillRect(tx * ts + 2, ty * ts + 2, ts - 4, ts - 4);
      }
      ctx.fillStyle = "#6b5f4a";
      for (let i = 0; i <= 4; i++) { ctx.fillRect(i * ts, 0, 2, S); ctx.fillRect(0, i * ts, S, 2); }
      // speckles
      for (let i = 0; i < 1500; i++) {
        ctx.fillStyle = `rgba(80,70,55,${0.05 + rng() * 0.12})`;
        ctx.fillRect(rng() * S, rng() * S, 1 + rng() * 2, 1 + rng() * 2);
      }
      return;
    }
    if (kind === "wall") {
      const by = Math.floor(S * 0.52);
      ctx.fillStyle = "#e9e1d0"; ctx.fillRect(0, 0, S, by);
      ctx.fillStyle = "#6f8a7a"; ctx.fillRect(0, by, S, S - by);
      ctx.fillStyle = "#c8b89a"; ctx.fillRect(0, by - 3, S, 6);
      // plaster speckles
      for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = `rgba(60,55,45,${0.03 + rng() * 0.06})`;
        ctx.fillRect(rng() * S, rng() * S, 1, 1);
      }
      // wainscot darker speckles
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = `rgba(30,45,35,${0.04 + rng() * 0.08})`;
        ctx.fillRect(rng() * S, by + rng() * (S - by), 1, 1);
      }
      return;
    }
    if (kind === "desk" || kind === "teacherdesk" || kind === "chair" || kind === "bookcase") {
      const base = kind === "chair" ? "#d8b88a" : "#c9a06a";
      ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
      // grain lines
      for (let i = 0; i < 70; i++) {
        const x = rng() * S;
        const w = 1 + rng() * 2;
        const a = 0.06 + rng() * 0.12;
        ctx.fillStyle = rng() > 0.5 ? `rgba(90,60,30,${a})` : `rgba(210,175,120,${a})`;
        ctx.fillRect(x, 0, w, S);
      }
      for (let i = 0; i < 25; i++) {
        ctx.fillStyle = `rgba(70,45,20,${0.1 + rng() * 0.15})`;
        ctx.fillRect(rng() * S, rng() * S, 4 + rng() * 12, 1 + rng() * 2);
      }
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = `rgba(60,40,20,${0.04 + rng() * 0.08})`;
        ctx.fillRect(rng() * S, rng() * S, 1, 1);
      }
      return;
    }
    if (kind === "chalkboard") {
      ctx.fillStyle = "#1f3a2e"; ctx.fillRect(0, 0, S, S);
      // chalk smudges
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(240,240,230,${0.04 + rng() * 0.12})`;
        ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 20, 1 + rng() * 3);
      }
      // faint ruled lines
      ctx.fillStyle = "rgba(240,240,230,0.06)";
      for (let i = 0; i < 8; i++) ctx.fillRect(0, (i + 1) * (S / 9), S, 1);
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = `rgba(200,210,200,${0.03 + rng() * 0.06})`;
        ctx.fillRect(rng() * S, rng() * S, 1, 1);
      }
      return;
    }
    if (kind === "locker" || kind === "cabinet") {
      ctx.fillStyle = "#6b7a8a"; ctx.fillRect(0, 0, S, S);
      // vertical ridges
      for (let x = 0; x < S; x += 16) {
        ctx.fillStyle = "rgba(40,50,60,0.35)"; ctx.fillRect(x, 0, 2, S);
        ctx.fillStyle = "rgba(180,195,210,0.25)"; ctx.fillRect(x + 2, 0, 2, S);
      }
      // horizontal seams
      for (let y = S / 3; y < S; y += S / 3) {
        ctx.fillStyle = "rgba(40,50,60,0.4)"; ctx.fillRect(0, y, S, 3);
      }
      // scratches
      for (let i = 0; i < 120; i++) {
        ctx.strokeStyle = `rgba(220,230,240,${0.1 + rng() * 0.2})`;
        ctx.beginPath();
        ctx.moveTo(rng() * S, rng() * S);
        ctx.lineTo(rng() * S, rng() * S);
        ctx.stroke();
      }
      for (let i = 0; i < 500; i++) {
        ctx.fillStyle = `rgba(50,60,70,${0.05 + rng() * 0.1})`;
        ctx.fillRect(rng() * S, rng() * S, 1, 1);
      }
      return;
    }
    if (kind === "poster") {
      ctx.fillStyle = "#f2efe6"; ctx.fillRect(0, 0, S, S);
      // colored header
      ctx.fillStyle = "#2b8fd6"; ctx.fillRect(S * 0.1, S * 0.1, S * 0.8, S * 0.18);
      ctx.fillStyle = "#d63a3a"; ctx.fillRect(S * 0.1, S * 0.32, S * 0.8, S * 0.06);
      // text lines
      ctx.fillStyle = "rgba(40,40,40,0.5)";
      for (let i = 0; i < 12; i++) ctx.fillRect(S * 0.12, S * (0.42 + i * 0.045), S * (0.5 + rng() * 0.3), 3);
      return;
    }
    if (kind === "paper") {
      ctx.fillStyle = "#f4f0e4"; ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 800; i++) {
        ctx.fillStyle = `rgba(180,170,150,${0.03 + rng() * 0.06})`;
        ctx.fillRect(rng() * S, rng() * S, 1, 1);
      }
      return;
    }
    // default
    ctx.fillStyle = "#cccccc"; ctx.fillRect(0, 0, S, S);
  }
}
