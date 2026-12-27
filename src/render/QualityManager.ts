import type { QualityLevel, QualitySettings } from "../models/types";

const STORAGE_KEY = "sinif-savasalari-quality";

export function defaultQuality(): QualityLevel {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.matchMedia("(pointer: coarse)").matches;
  return mobile ? "low" : "mid";
}

export function loadQuality(): QualityLevel {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "low" || saved === "mid" || saved === "high") return saved;
  return defaultQuality();
}

export function saveQuality(q: QualityLevel): void {
  localStorage.setItem(STORAGE_KEY, q);
}

export function settingsFor(level: QualityLevel): QualitySettings {
  if (level === "low") {
    return { level: "low", textureSize: 512, shadows: false, pbr: false, hardwareScalingLevel: 1.75, particles: "min" };
  }
  if (level === "mid") {
    return { level: "mid", textureSize: 512, shadows: true, pbr: true, hardwareScalingLevel: 1.0, particles: "med" };
  }
  return { level: "high", textureSize: 1024, shadows: true, pbr: true, hardwareScalingLevel: 0.85, particles: "high" };
}
