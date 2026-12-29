export class HUD {
  root: HTMLDivElement;
  hpBar: HTMLDivElement; hpText: HTMLSpanElement;
  shBar: HTMLDivElement; shWrap: HTMLDivElement;
  crosshair: HTMLDivElement;
  fpsEl: HTMLDivElement;
  fpsEnabled = false;
  killfeed: HTMLDivElement;
  vignette: HTMLDivElement;
  hitmarkerEl: HTMLDivElement;
  toastEl: HTMLDivElement;
  topPill: HTMLDivElement;
  slots: HTMLDivElement[] = [];
  bombCount: HTMLDivElement;
  hint: HTMLDivElement;
  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "hud hidden";
    this.root.innerHTML = `
      <div class="hud-top"><div class="hud-pill" id="hudTop">Hazırlık</div></div>
      <div class="killfeed" id="killfeed"></div>
      <div class="hud-left">
        <div class="bar-label"><span>HP</span><span id="hpText">100</span></div>
        <div class="bar"><div id="hpBar" style="width:100%"></div></div>
        <div id="shWrap" style="margin-top:6px">
          <div class="bar-label"><span>Kalkan</span><span id="shText">0</span></div>
          <div class="bar shield"><div id="shBar" style="width:0%"></div></div>
        </div>
      </div>
      <div class="hud-center">
        <div class="crosshair"><div class="dot"></div></div>
        <div class="hitmarker" id="hitmarker"></div>
      </div>
      <div class="fps-counter hidden" id="fpsCounter">-- FPS</div>
      <div class="damage-vignette" id="vignette"></div>
      <div class="hud-bottom" id="slots"></div>
      <div class="hud-right">
        <div class="bomb-count" id="bombCount"><svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="14" r="7" fill="#7c4dff"/><path d="M12 7 Q14 4 17 5" stroke="#f6d34a" stroke-width="2" fill="none"/><circle cx="18" cy="5" r="1.5" fill="#ff9800"/></svg> x2</div>
        <div class="hint" id="hint">WASD · Fare · Q/E · C</div>
      </div>
      <div class="toast" id="toast"></div>
    `;
    parent.appendChild(this.root);
    this.hpBar = this.root.querySelector("#hpBar") as HTMLDivElement;
    this.hpText = this.root.querySelector("#hpText") as HTMLSpanElement;
    this.shBar = this.root.querySelector("#shBar") as HTMLDivElement;
    this.shWrap = this.root.querySelector("#shWrap") as HTMLDivElement;
    this.crosshair = this.root.querySelector(".crosshair") as HTMLDivElement;
    this.fpsEl = this.root.querySelector("#fpsCounter") as HTMLDivElement;
    this.killfeed = this.root.querySelector("#killfeed") as HTMLDivElement;
    this.vignette = this.root.querySelector("#vignette") as HTMLDivElement;
    this.hitmarkerEl = this.root.querySelector("#hitmarker") as HTMLDivElement;
    this.toastEl = this.root.querySelector("#toast") as HTMLDivElement;
    this.topPill = this.root.querySelector("#hudTop") as HTMLDivElement;
    this.bombCount = this.root.querySelector("#bombCount") as HTMLDivElement;
    this.hint = this.root.querySelector("#hint") as HTMLDivElement;
    const slots = this.root.querySelector("#slots") as HTMLDivElement;
    for (let i = 0; i < 2; i++) {
      const s = document.createElement("div");
      s.className = "slot";
      s.innerHTML = `<span class="num">${i + 1}</span><div class="icon">-</div><span>-</span>`;
      slots.appendChild(s);
      this.slots.push(s);
    }
    const bs = document.createElement("div");
    bs.className = "slot";
    bs.innerHTML = `<span class="num">Q</span><div class="icon" data-icon="bomb"></div><span>Bomba</span>`;
    slots.appendChild(bs);
    this.slots.push(bs);
  }

  show(): void { this.root.classList.remove("hidden"); }
  hide(): void { this.root.classList.add("hidden"); }

  setHp(hp: number, max = 100): void {
    const pct = Math.max(0, Math.min(100, (hp / max) * 100));
    this.hpBar.style.width = pct + "%";
    this.hpText.textContent = String(Math.ceil(hp));
    this.vignette.style.opacity = hp < 30 ? String(0.6 - (hp / 30) * 0.4) : "0";
  }

  setShield(hp: number, max = 120): void {
    const pct = Math.max(0, Math.min(100, (hp / max) * 100));
    this.shBar.style.width = pct + "%";
    (this.root.querySelector("#shText") as HTMLElement).textContent = String(Math.ceil(hp));
    this.shWrap.style.display = hp > 0 ? "block" : "none";
  }

  setTop(text: string): void { this.topPill.textContent = text; }

  setSlots(weapons: string[], selected: number, bombCount: number): void {
    const colors: Record<string, string> = { silgi: "#f3b7c6", cetvel: "#c9a25a", kalem: "#f6d34a", deneme: "#2b8fd6", pecete: "#b388ff" };
    const names: Record<string, string> = { silgi: "Silgi", cetvel: "Cetvel", kalem: "Kalem", deneme: "Deneme", pecete: "Peçete" };
    const icons: Record<string, string> = {
      silgi: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="8" width="18" height="8" rx="2" fill="#f3b7c6"/><rect x="15" y="8" width="6" height="8" rx="1" fill="#f2efe6"/><rect x="3" y="7" width="18" height="2" rx="1" fill="rgba(0,0,0,0.15)"/></svg>`,
      cetvel: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="9" width="20" height="6" rx="1" fill="#c9a25a"/><g stroke="#273338" stroke-width="1"><line x1="5" y1="9" x2="5" y2="12"/><line x1="8" y1="9" x2="8" y2="11"/><line x1="11" y1="9" x2="11" y2="12"/><line x1="14" y1="9" x2="14" y2="11"/><line x1="17" y1="9" x2="17" y2="12"/><line x1="20" y1="9" x2="20" y2="11"/></g></svg>`,
      kalem: `<svg viewBox="0 0 24 24" width="22" height="22"><polygon points="4,12 4,16 18,16 20,14 18,12" fill="#f6d34a"/><rect x="2" y="12" width="3" height="4" rx="1" fill="#e8a0a0"/><polygon points="18,12 21,14 18,16" fill="#555"/><rect x="6" y="12" width="1" height="4" fill="rgba(0,0,0,0.15)"/></svg>`,
      deneme: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="4" y="3" width="16" height="18" rx="2" fill="#2b8fd6"/><rect x="6" y="3" width="12" height="18" fill="#f2efe6"/><rect x="7" y="6" width="10" height="1" fill="#b7c7a8"/><rect x="7" y="9" width="10" height="1" fill="#b7c7a8"/><rect x="7" y="12" width="7" height="1" fill="#b7c7a8"/></svg>`,
      pecete: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="4" y="10" width="16" height="10" rx="3" fill="#f2efe6"/><ellipse cx="12" cy="10" rx="7" ry="3" fill="#b388ff"/><circle cx="9" cy="15" r="1.2" fill="#b388ff"/><circle cx="15" cy="14" r="1" fill="#b388ff"/></svg>`,
    };
    const bombSvg = `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="14" r="7" fill="#7c4dff"/><path d="M12 7 Q14 4 17 5" stroke="#f6d34a" stroke-width="2" fill="none"/><circle cx="18" cy="5" r="1.5" fill="#ff9800"/></svg>`;
    for (let i = 0; i < 2; i++) {
      const s = this.slots[i];
      const id = weapons[i];
      s.classList.toggle("active", i === selected);
      const icon = s.querySelector(".icon") as HTMLDivElement;
      const label = s.querySelectorAll("span")[1] as HTMLSpanElement;
      if (id) { icon.style.background = "transparent"; icon.innerHTML = icons[id] || "?"; label.textContent = names[id] || id; }
      else { icon.style.background = "#333"; icon.innerHTML = "-"; label.textContent = "-"; }
    }
    const bombSlot = this.slots[2];
    if (bombSlot) {
      const bi = bombSlot.querySelector(".icon") as HTMLDivElement;
      if (bi) { bi.style.background = "transparent"; bi.innerHTML = bombSvg; }
    }
    this.bombCount.innerHTML = `${bombSvg} x${bombCount}`;
  }

  addKill(msg: string): void {
    const e = document.createElement("div");
    e.className = "entry"; e.textContent = msg;
    this.killfeed.prepend(e);
    while (this.killfeed.children.length > 5) this.killfeed.removeChild(this.killfeed.lastChild!);
    setTimeout(() => e.remove(), 4200);
  }

  setFpsEnabled(v: boolean): void {
    this.fpsEnabled = v;
    if (v) this.fpsEl.classList.remove("hidden"); else this.fpsEl.classList.add("hidden");
  }
  setFps(n: number): void {
    if (!this.fpsEnabled) return;
    this.fpsEl.textContent = Math.round(n) + " FPS";
  }
  setSpread(amount: number): void {
    const s = 1 + Math.max(0, Math.min(1, amount)) * 0.7;
    this.crosshair.style.transform = `scale(${s})`;
  }

  hitmarker(): void {
    this.hitmarkerEl.classList.remove("show");
    void this.hitmarkerEl.offsetWidth;
    this.hitmarkerEl.classList.add("show");
  }

  toast(msg: string, ms = 1800): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("show");
    setTimeout(() => this.toastEl.classList.remove("show"), ms);
  }

  dispose(): void { this.root.remove(); }
}
