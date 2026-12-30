import type { Input } from "../core/Input";

export class TouchControls {
  root: HTMLDivElement;
  private input: Input;
  private joystick: HTMLDivElement;
  private knob: HTMLDivElement;
  private joyId: number | null = null;
  private joyCenter = { x: 0, y: 0 };
  private lookArea: HTMLDivElement;
  private lastTouch: { x: number; y: number } | null = null;

  constructor(parent: HTMLElement, input: Input) {
    this.input = input;
    this.root = document.createElement("div");
    this.root.className = "touch-controls hidden";
    this.root.innerHTML = `
      <div class="joystick" id="joy"><div class="knob" id="knob"></div></div>
      <div class="look-area" id="look"></div>
      <button class="touch-btn primary" style="bottom:28px;right:24px;width:84px;height:84px" id="fireBtn">ATEŞ</button>
      <button class="touch-btn small" style="bottom:128px;right:24px" id="jumpBtn">Zıpla</button>
      <button class="touch-btn small" style="bottom:128px;right:84px" id="dashBtn">Atıl</button>
      <button class="touch-btn small" style="bottom:188px;right:24px" id="bombBtn">Peçete</button>
      <button class="touch-btn small" style="bottom:188px;right:84px" id="shieldBtn">Kalkan</button>
      <button class="touch-btn small" style="top:16px;right:16px" id="camBtn">Kamera</button>
      <button class="touch-btn small" style="top:16px;right:72px" id="w1Btn">1</button>
      <button class="touch-btn small" style="top:16px;right:128px" id="w2Btn">2</button>
    `;
    parent.appendChild(this.root);
    this.joystick = this.root.querySelector("#joy") as HTMLDivElement;
    this.knob = this.root.querySelector("#knob") as HTMLDivElement;
    this.lookArea = this.root.querySelector("#look") as HTMLDivElement;

    // joystick
    this.joystick.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this.joyId = t.identifier;
      const r = this.joystick.getBoundingClientRect();
      this.joyCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      this.updateJoy(t.clientX, t.clientY);
    }, { passive: false });
    this.joystick.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.joyId) this.updateJoy(t.clientX, t.clientY);
      }
    }, { passive: false });
    const endJoy = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.joyId) {
          this.joyId = null; this.input.touch.moveX = 0; this.input.touch.moveY = 0;
          this.knob.style.transform = "translate(-50%,-50%)";
        }
      }
    };
    this.joystick.addEventListener("touchend", endJoy);
    this.joystick.addEventListener("touchcancel", endJoy);

    // look area
    this.lookArea.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this.lastTouch = { x: t.clientX, y: t.clientY };
    }, { passive: false });
    this.lookArea.addEventListener("touchmove", (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      if (this.lastTouch) {
        this.input.touch.lookDX += this.lastTouch.x - t.clientX;
        this.input.touch.lookDY += t.clientY - this.lastTouch.y;
        this.lastTouch = { x: t.clientX, y: t.clientY };
      }
    }, { passive: false });
    const endLook = () => { this.lastTouch = null; };
    this.lookArea.addEventListener("touchend", endLook);
    this.lookArea.addEventListener("touchcancel", endLook);

    const bind = (id: string, fn: () => void) => {
      const el = this.root.querySelector(id) as HTMLButtonElement;
      el.addEventListener("touchstart", (e) => { e.preventDefault(); fn(); }, { passive: false });
    };
    bind("#fireBtn", () => { this.input.touch.fire = true; });
    // fire is held: set false on end
    const fireEl = this.root.querySelector("#fireBtn") as HTMLButtonElement;
    fireEl.addEventListener("touchend", () => { this.input.touch.fire = false; });
    fireEl.addEventListener("touchcancel", () => { this.input.touch.fire = false; });

    bind("#jumpBtn", () => { this.input.touch.jump = true; });
    bind("#dashBtn", () => { this.input.touch.dash = true; });
    bind("#bombBtn", () => { this.input.touch.bomb = true; });
    bind("#shieldBtn", () => { this.input.touch.shield = true; });
    bind("#camBtn", () => { this.input.touch.toggleCam = true; });
    bind("#w1Btn", () => { this.input.touch.weapon1 = true; });
    bind("#w2Btn", () => { this.input.touch.weapon2 = true; });
  }

  private updateJoy(cx: number, cy: number): void {
    const dx = cx - this.joyCenter.x;
    const dy = cy - this.joyCenter.y;
    const len = Math.hypot(dx, dy);
    const max = 46;
    const cl = Math.min(len, max);
    const nx = len > 0 ? dx / len : 0;
    const ny = len > 0 ? dy / len : 0;
    this.knob.style.transform = `translate(calc(-50% + ${nx * cl}px), calc(-50% + ${ny * cl}px))`;
    this.input.touch.moveX = (nx * cl) / max;
    this.input.touch.moveY = (ny * cl) / max;
  }

  resetTouches(): void {
    this.joyId = null;
    this.lastTouch = null;
    this.input.touch.moveX = 0;
    this.input.touch.moveY = 0;
    this.input.touch.lookDX = 0;
    this.input.touch.lookDY = 0;
    this.knob.style.transform = "translate(-50%,-50%)";
  }
  show(): void {
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
      || (navigator.maxTouchPoints > 0)
      || window.matchMedia("(pointer: coarse)").matches
      || window.matchMedia("(hover: none)").matches
      || ("ontouchstart" in window);
    if (mobile) {
      this.root.classList.remove("hidden");
      this.input.touchActive = true;
    }
  }
  hide(): void { this.root.classList.add("hidden"); this.input.touchActive = false; }
  dispose(): void { this.root.remove(); }
}
