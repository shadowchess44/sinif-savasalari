import {
  Engine, Scene, Vector3, Color4, HemisphericLight, DirectionalLight,
  ShadowGenerator, MeshBuilder, Mesh, TransformNode, StandardMaterial, Color3,
  DynamicTexture, Texture,
} from "@babylonjs/core";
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
  dirLight: DirectionalLight;
  hemi: HemisphericLight;
  shadowCasters: Mesh[] = [];
  constructor(opts: SceneManagerOptions) {
    this.quality = opts.quality;
    const antialias = opts.quality.level !== "low";
    this.engine = new Engine(opts.canvas, antialias, { preserveDrawingBuffer: true, stencil: true, antialias });
    this.engine.setHardwareScalingLevel(opts.quality.hardwareScalingLevel);
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.05, 0.07, 0.12, 1);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.008;
    this.scene.fogColor = new Color3(0.05, 0.07, 0.12);

    this.hemi = new HemisphericLight("hemi", new Vector3(0.3, 1, 0.2), this.scene);
    this.hemi.intensity = 0.7;
    this.hemi.groundColor = new Color3(0.15, 0.18, 0.25);

    this.dirLight = new DirectionalLight("dir", new Vector3(-0.5, -1, 0.4), this.scene);
    this.dirLight.intensity = 1.6;
    this.dirLight.position = new Vector3(20, 30, -10);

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

  applyQuality(q: QualitySettings): void {
    this.quality = q;
    this.engine.setHardwareScalingLevel(q.hardwareScalingLevel);
    // shadows toggle: recreate generator if needed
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
    // update materials library quality and rebuild mesh materials
    this.materials.setQuality(q);
    for (const mesh of this.scene.meshes) {
      const mat = mesh.material as any;
      if (mat && typeof mat.name === "string") {
        try {
          const newMat = this.materials.get(mat.name as any);
          if (newMat) mesh.material = newMat;
        } catch (e) {
          // ignore unknown material names
        }
      }
    }
    // shadows receive flags
    for (const mesh of this.scene.meshes) {
      mesh.receiveShadows = q.shadows;
    }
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

  resize(): void { this.engine.resize(); }

  dispose(): void { this.scene.dispose(); this.engine.dispose(); }
}
