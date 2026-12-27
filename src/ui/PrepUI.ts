import { WEAPONS, WEAPON_ORDER } from "../combat/WeaponDefs";
import type { WeaponId } from "../combat/Inventory";

export class PrepUI {
  root: HTMLDivElement;
  timerEl: HTMLDivElement;
  private selectedWeapons: WeaponId[] = ["silgi", "kalem"];
  private bombCount = 2;
  private onReady: (loadout: { weapons: WeaponId[]; bombs: number }) => void;

  constructor(parent: HTMLElement, onReady: (loadout: { weapons: WeaponId[]; bombs: number }) => void) {
    this.onReady = onReady;
    this.root = document.createElement("div");
    this.root.className = "prep-root hidden";
    this.root.innerHTML = `
      <div class="prep-card">
        <h2 class="prep-title">Hazırlık</h2>
        <div class="prep-sub">2 silah + 2 bomba seç. Süre bitince otomatik başlar.</div>
        <div class="prep-timer" id="prepTimer">20</div>
        <div class="prep-grid">
          <div class="prep-col">
            <h3>Silahlar (max 2)</h3>
            <div id="weaponList"></div>
          </div>
          <div class="prep-col">
            <h3>Bomba</h3>
            <div class="weapon-pick selected" data-bombs="2"><span class="swatch" style="background:#7fd6ff"></span><span><span class="name">Islak Peçete x2</span><div class="desc">Kaygan alan bombası</div></span></div>
            <div class="weapon-pick" data-bombs="1"><span class="swatch" style="background:#7fd6ff"></span><span><span class="name">Islak Peçete x1</span><div class="desc">+ 1 boş slot</div></span></div>
            <div class="weapon-pick" data-bombs="0"><span class="swatch" style="background:#555"></span><span><span class="name">Bomba yok</span><div class="desc">Sadece silah</div></span></div>
          </div>
        </div>
        <div class="prep-actions">
          <button class="btn primary" id="readyBtn">Hazırım</button>
        </div>
      </div>
    `;
    parent.appendChild(this.root);
    const wl = this.root.querySelector("#weaponList") as HTMLDivElement;
    // weapon options (exclude pecete bomb)
    const opts: WeaponId[] = ["silgi", "cetvel", "kalem", "deneme"];
    for (const id of opts) {
      const w = WEAPONS[id];
      const el = document.createElement("div");
      el.className = "weapon-pick" + (this.selectedWeapons.includes(id) ? " selected" : "");
      el.dataset.weapon = id;
      el.innerHTML = `<span class="swatch" style="background:${w.color}"></span><span><span class="name">${w.name}</span><div class="desc">${w.description}</div></span>`;
      el.addEventListener("click", () => this.toggleWeapon(id, el));
      wl.appendChild(el);
    }
    this.root.querySelectorAll<HTMLDivElement>("[data-bombs]").forEach((el) => {
      el.addEventListener("click", () => {
        this.root.querySelectorAll("[data-bombs]").forEach((e) => e.classList.remove("selected"));
        el.classList.add("selected");
        this.bombCount = parseInt(el.dataset.bombs || "0", 10);
      });
    });
    this.root.querySelector("#readyBtn")!.addEventListener("click", () => {
      this.onReady({ weapons: [...this.selectedWeapons], bombs: this.bombCount });
      this.hide();
    });
    this.timerEl = this.root.querySelector("#prepTimer") as HTMLDivElement;
  }

  private toggleWeapon(id: WeaponId, el: HTMLElement): void {
    const idx = this.selectedWeapons.indexOf(id);
    if (idx >= 0) {
      this.selectedWeapons.splice(idx, 1);
      el.classList.remove("selected");
    } else {
      if (this.selectedWeapons.length >= 2) return;
      this.selectedWeapons.push(id);
      el.classList.add("selected");
    }
  }

  setTimer(n: number): void { this.timerEl.textContent = String(Math.ceil(n)); }

  show(): void { this.root.classList.remove("hidden"); this.root.style.display = ""; }
  hide(): void { this.root.classList.add("hidden"); this.root.style.display = "none"; }
  dispose(): void { this.root.remove(); }
}
