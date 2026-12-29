import { loadQuality, saveQuality, settingsFor } from "../render/QualityManager";
import type { QualityLevel } from "../models/types";

export class SettingsUI {
  root: HTMLDivElement;
  private onChange: (q: QualityLevel) => void;
  private onSens: (v: number) => void;
  private onFps: (v: boolean) => void;
  private current: QualityLevel;
  private fpsEnabled: boolean;
  constructor(parent: HTMLElement, onChange: (q: QualityLevel) => void, onSens: (v: number) => void, onFps: (v: boolean) => void) {
    this.onFps = onFps;
    this.onChange = onChange;
    this.onSens = onSens;
    this.current = loadQuality();
    this.fpsEnabled = localStorage.getItem("sinif-savasalari-fps") === "1";
    this.root = document.createElement("div");
    this.root.className = "settings-root hidden";
    this.root.innerHTML = `
      <div class="settings-card">
        <h2 class="prep-title">Ayarlar</h2>
        <div class="settings-row">
          <span>Grafik kalitesi</span>
          <div class="quality-btns">
            <button class="qbtn" data-q="low">Düşük</button>
            <button class="qbtn" data-q="mid">Orta</button>
            <button class="qbtn" data-q="high">Yüksek</button>
          </div>
        </div>
        <div class="settings-row">
          <span>Hassasiyet</span>
          <input type="range" min="0.5" max="2.5" step="0.1" value="${localStorage.getItem("sinif-savasalari-sens") || "1"}" id="sens" />
        </div>
        <div class="settings-row">
          <span>FPS sayacı</span>
          <input type="checkbox" id="fpsToggle" ${this.fpsEnabled ? "checked" : ""} />
        </div>
        <div style="color:#9aa6c8;font-size:12px;line-height:1.5;margin-bottom:14px">Düşük: gölge yok, daha hızlı. Telefon için Düşük önerilir. FPS sayacı kapalı varsayılan.</div>
        <div style="text-align:right;margin-top:10px">
          <button class="btn" id="closeSettings">Kapat</button>
        </div>
      </div>
    `;
    parent.appendChild(this.root);
    this.root.querySelectorAll<HTMLButtonElement>(".qbtn").forEach((b) => {
      b.addEventListener("click", () => {
        const q = b.dataset.q as QualityLevel;
        this.current = q; saveQuality(q); this.refresh();
        this.onChange(q);
      });
    });
    (this.root.querySelector("#sens") as HTMLInputElement).addEventListener("input", (e) => {
      const v = parseFloat((e.target as HTMLInputElement).value);
      this.onSens(v);
    });
    (this.root.querySelector("#fpsToggle") as HTMLInputElement).addEventListener("change", (e) => {
      this.fpsEnabled = (e.target as HTMLInputElement).checked;
      localStorage.setItem("sinif-savasalari-fps", this.fpsEnabled ? "1" : "0");
      this.onFps(this.fpsEnabled);
    });
    (this.root.querySelector("#closeSettings") as HTMLButtonElement).addEventListener("click", () => this.hide());
    this.refresh();
  }

  private refresh(): void {
    this.root.querySelectorAll<HTMLButtonElement>(".qbtn").forEach((b) => {
      b.classList.toggle("active", b.dataset.q === this.current);
    });
  }

  get quality(): QualityLevel { return this.current; }
  get settings() { return settingsFor(this.current); }
  show(): void { this.root.classList.remove("hidden"); }
  hide(): void { this.root.classList.add("hidden"); }
  dispose(): void { this.root.remove(); }
}
