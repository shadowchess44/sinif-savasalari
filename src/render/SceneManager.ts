import {
  Engine, Scene, Vector3, Color4, HemisphericLight, DirectionalLight,
  ShadowGenerator, MeshBuilder, Mesh, TransformNode, StandardMaterial, Color3,
  ParticleSystem, DynamicTexture, Camera,
} from "@babylonjs/core";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { MaterialLibrary } from "./PBRMaterials";
import { settingsFor } from "./QualityManager";
import type { QualitySettings } from "../models/types";

export interface SceneManagerOptions {
  canvas: HTMLCanvasElement;
  quality: QualitySettings;
}

export class SceneManager {
  engine: Engine;
  scene: Scene;
  quality: QualitySettings;
  materials: MaterialLibrary;
  shadows: ShadowGenerator | null = null;
  pipeline: DefaultRenderingPipeline | null = null;
  attachedCamera: Camera | null = null;
  dirLight: DirectionalLight;
  hemi: HemisphericLight;
  shadowCasters: Mesh[] = [];
  constructor(opts: SceneManagerOptions) {
    this.quality = opts.quality;
    const antialias = opts.quality.level !== "low";
    this.engine = new Engine(opts.canvas, antialias, { preserveDrawingBuffer: true, stencil: true, antialias });
    this.engine.setHardwareScalingLevel(opts.quality.hardwareScalingLevel);
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.55, 0.72, 0.92, 1);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.006;
    this.scene.fogColor = new Color3(0.62, 0.74, 0.88);

    this.hemi = new HemisphericLight("hemi", new Vector3(0.2, 1, 0.3), this.scene);
    this.hemi.intensity = 0.55;
    this.hemi.groundColor = new Color3(0.22, 0.26, 0.2);
    this.hemi.diffuse = new Color3(0.95, 0.98, 1.0);

    this.dirLight = new DirectionalLight("dir", new Vector3(-0.45, -1, 0.35), this.scene);
    this.dirLight.intensity = 1.35;
    this.dirLight.diffuse = new Color3(1.0, 0.96, 0.88);
    this.dirLight.position = new Vector3(24, 34, -12);

    this.createSkyDome();
    this.createAmbientDust();

    if (opts.quality.shadows) {
      const sg = new ShadowGenerator(opts.quality.level === "high" ? 2048 : 1024, this.dirLight);
      if (opts.quality.level === "high") {
        sg.usePercentageCloserFiltering = true;
        sg.filteringQuality = ShadowGenerator.QUALITY_HIGH;
      } else {
        sg.useBlurExponentialShadowMap = true;
        sg.blurKernel = 16;
      }
      sg.bias = 0.001;
      this.shadows = sg;
    }

    this.materials = new MaterialLibrary(this.scene, opts.quality);
  }

  private createSkyDome(): void {
    const size = 512;
    const tex = new DynamicTexture("skyTex", { width: size, height: size }, this.scene, true);
    const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "#1e3a6e");
    g.addColorStop(0.28, "#4a7fb8");
    g.addColorStop(0.55, "#8fb8dd");
    g.addColorStop(0.82, "#c9ddee");
    g.addColorStop(1, "#e6d9b0");
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    const sunX = size * 0.74, sunY = size * 0.2;
    const sunG = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, size * 0.22);
    sunG.addColorStop(0, "rgba(255,248,220,0.95)");
    sunG.addColorStop(0.35, "rgba(255,230,170,0.55)");
    sunG.addColorStop(1, "rgba(255,220,140,0)");
    ctx.fillStyle = sunG; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 9; i++) {
      const cx = Math.random() * size;
      const cy = size * (0.12 + Math.random() * 0.38);
      const rw = size * (0.08 + Math.random() * 0.14);
      const rh = size * (0.025 + Math.random() * 0.04);
      ctx.fillStyle = `rgba(255,255,255,${0.18 + Math.random() * 0.22})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.18})`;
      ctx.beginPath(); ctx.ellipse(cx - rw * 0.4, cy + rh * 0.4, rw * 0.7, rh * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    }
    const haze = ctx.createLinearGradient(0, size * 0.78, 0, size);
    haze.addColorStop(0, "rgba(230,210,170,0)");
    haze.addColorStop(1, "rgba(230,210,170,0.35)");
    ctx.fillStyle = haze; ctx.fillRect(0, 0, size, size);
    tex.update(true);
    const mat = new StandardMaterial("skyMat", this.scene);
    mat.disableLighting = true;
    mat.emissiveTexture = tex;
    mat.diffuseTexture = tex;
    mat.backFaceCulling = false;
    const sky = MeshBuilder.CreateSphere("skyDome", { diameter: 320, segments: 32 }, this.scene);
    sky.material = mat;
    sky.infiniteDistance = true;
    sky.isPickable = false;
    sky.renderingGroupId = 0;
  }

  private createAmbientDust(): void {
    if (this.quality.level === "low") return;
    const count = this.quality.level === "high" ? 60 : 30;
    const ps = new ParticleSystem("ambientDust", count * 2, this.scene);
    const tex = new DynamicTexture("dustTex", { width: 32, height: 32 }, this.scene, true);
    const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
    tex.update(true);
    ps.particleTexture = tex;
    ps.emitter = new Vector3(0, 2.5, 0);
    ps.minEmitBox = new Vector3(-18, -1.5, -18);
    ps.maxEmitBox = new Vector3(18, 2.5, 18);
    ps.color1 = new Color4(1, 1, 0.95, 0.18);
    ps.color2 = new Color4(0.95, 0.98, 1, 0.12);
    ps.colorDead = new Color4(1, 1, 1, 0);
    ps.minSize = 0.015; ps.maxSize = 0.045;
    ps.minLifeTime = 6; ps.maxLifeTime = 12;
    ps.emitRate = count / 2;
    ps.gravity = new Vector3(0, 0.02, 0);
    ps.direction1 = new Vector3(-0.2, 0.15, -0.2);
    ps.direction2 = new Vector3(0.2, 0.4, 0.2);
    ps.minEmitPower = 0.05; ps.maxEmitPower = 0.2;
    ps.updateSpeed = 0.016;
    ps.start();
  }

  applyQuality(q: QualitySettings): void {
    this.quality = q;
    this.engine.setHardwareScalingLevel(q.hardwareScalingLevel);
    if (q.shadows && !this.shadows) {
      const sg = new ShadowGenerator(q.level === "high" ? 2048 : 1024, this.dirLight);
      if (q.level === "high") { sg.usePercentageCloserFiltering = true; sg.filteringQuality = ShadowGenerator.QUALITY_HIGH; }
      else { sg.useBlurExponentialShadowMap = true; sg.blurKernel = 16; }
      this.shadows = sg;
      for (const m of this.shadowCasters) sg.addShadowCaster(m);
    } else if (!q.shadows && this.shadows) {
      this.shadows.dispose();
      this.shadows = null;
    }
    this.materials.setQuality(q);
    for (const mesh of this.scene.meshes) {
      const mat = mesh.material as any;
      if (mat && typeof mat.name === "string") {
        try {
          const newMat = this.materials.get(mat.name as any);
          if (newMat) mesh.material = newMat;
        } catch (e) {
        }
      }
    }
    for (const mesh of this.scene.meshes) {
      mesh.receiveShadows = q.shadows;
    }
    if (this.attachedCamera) this.setupPostProcessing(this.attachedCamera, q);
  }

  addShadowCaster(mesh: Mesh): void {
    if (this.shadows) this.shadows.addShadowCaster(mesh);
    this.shadowCasters.push(mesh);
  }

  receiveShadows(mesh: Mesh): void {
    mesh.receiveShadows = this.quality.shadows;
  }

  runRenderLoop(cb: (dt: number) => void): void {
    let last = performance.now();
    this.engine.runRenderLoop(() => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      cb(dt);
      this.scene.render();
    });
  }

  setupPostProcessing(camera: Camera, q: QualitySettings): void {
    this.attachedCamera = camera;
    if (this.pipeline) { this.pipeline.dispose(); this.pipeline = null; }
    if (q.level === "low") return;
    try {
      const pipeline = new DefaultRenderingPipeline("default", true, this.scene, [camera]);
      pipeline.fxaaEnabled = true;
      pipeline.bloomEnabled = q.level === "high";
      pipeline.bloomWeight = 0.35;
      pipeline.bloomThreshold = 0.7;
      pipeline.bloomScale = 0.5;
      this.pipeline = pipeline;
    } catch (e) {
      this.pipeline = null;
    }
  }

  resize(): void { this.engine.resize(); }

  dispose(): void { this.scene.dispose(); this.engine.dispose(); }
}
