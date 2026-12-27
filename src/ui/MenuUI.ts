import type { GameMode } from "../models/types";

export class MenuUI {
  root: HTMLDivElement;
  private onStart: (mode: GameMode) => void;
  private onSettings: () => void;

  constructor(parent: HTMLElement, onStart: (mode: GameMode) => void, onSettings: () => void) {
    this.onStart = onStart; this.onSettings = onSettings;
    this.root = document.createElement("div");
    this.root.className = "menu-root";
    this.root.innerHTML = `
      <div class="menu-card">
        <h1 class="menu-title">SINIF<br/>SAVAŞLARI</h1>
        <div class="menu-sub">Sınıfta PUBG · 3D Arena Nişancı</div>
        <button class="menu-btn" data-mode="1v1">
          <span class="ico">⚔️</span>
          <span><span>1v1 Bot Savaşı</span><div class="desc">Tek rakip, hızlı ısınma</div></span>
        </button>
        <button class="menu-btn" data-mode="3v3">
          <span class="ico">🛡️</span>
          <span><span>3v3 Bot Savaşı</span><div class="desc">Takımınla sınıfı ele geçir</div></span>
        </button>
        <button class="menu-btn" data-action="settings">
          <span class="ico">⚙️</span>
          <span><span>Ayarlar</span><div class="desc">Grafik kalitesi, hassasiyet</div></span>
        </button>
        <div class="menu-foot">WASD hareket · Fare bakış/ateş · Boşluk zıpla · Shift atıl · 1/2 silah · Q peçete · E kalkan · C kamera</div>
      </div>
    `;
    parent.appendChild(this.root);
    this.root.querySelectorAll<HTMLButtonElement>(".menu-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode as GameMode | undefined;
        if (mode) this.onStart(mode);
        else if (btn.dataset.action === "settings") this.onSettings();
      });
    });
  }

  show(): void { this.root.classList.remove("hidden"); }
  hide(): void { this.root.classList.add("hidden"); }
  dispose(): void { this.root.remove(); }
}
