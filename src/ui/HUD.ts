export class HUD {
  root: HTMLDivElement;
  hpBar: HTMLDivElement; hpText: HTMLSpanElement;
  shBar: HTMLDivElement; shWrap: HTMLDivElement;
  crosshair: HTMLDivElement;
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
      <div class="damage-vignette" id="vignette"></div>
      <div class="hud-bottom" id="slots"></div>
      <div class="hud-right">
        <div class="bomb-count" id="bombCount">💣 x2</div>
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
    // bomb slot
    const bs = document.createElement("div");
    bs.className = "slot";
    bs.innerHTML = `<span class="num">Q</span><div class="icon">💣</div><span>Bomba</span>`;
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
    const colors: Record<string, string> = { silgi: "#f3b7c6", cetvel: "#c9a25a", kalem: "#f6d34a", deneme: "#2b8fd6" };
    const names: Record<string, string> = { silgi: "Silgi", cetvel: "Cetvel", kalem: "Kalem", deneme: "Deneme" };
    const icons: Record<string, string> = { silgi: "🧽", cetvel: "📏", kalem: "✏️", deneme: "📗" };
    for (let i = 0; i < 2; i++) {
      const s = this.slots[i];
      const id = weapons[i];
      s.classList.toggle("active", i === selected);
      const icon = s.querySelector(".icon") as HTMLDivElement;
      const label = s.querySelectorAll("span")[1] as HTMLSpanElement;
      if (id) { icon.style.background = colors[id] || "#555"; icon.textContent = icons[id] || "?"; label.textContent = names[id] || id; }
      else { icon.style.background = "#333"; icon.textContent = "-"; label.textContent = "-"; }
    }
    this.bombCount.textContent = `💣 x${bombCount}`;
  }

  addKill(msg: string): void {
    const e = document.createElement("div");
    e.className = "entry"; e.textContent = msg;
    this.killfeed.prepend(e);
    while (this.killfeed.children.length > 5) this.killfeed.removeChild(this.killfeed.lastChild!);
    setTimeout(() => e.remove(), 4200);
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
