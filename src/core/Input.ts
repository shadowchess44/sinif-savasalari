export interface TouchState {
  moveX: number; moveY: number;
  lookDX: number; lookDY: number;
  fire: boolean; jump: boolean; dash: boolean;
  bomb: boolean; shield: boolean;
  toggleCam: boolean;
  weapon1: boolean; weapon2: boolean; bombSlot: boolean;
}

export class Input {
  keys = new Set<string>();
  justPressed = new Set<string>();
  mouseX = 0; mouseY = 0;
  mouseDX = 0; mouseDY = 0;
  firing = false;
  firePressed = false;
  rightDown = false;
  pointerLocked = false;
  touch: TouchState = {
    moveX: 0, moveY: 0, lookDX: 0, lookDY: 0,
    fire: false, jump: false, dash: false, bomb: false, shield: false,
    toggleCam: false, weapon1: false, weapon2: false, bombSlot: false,
  };
  touchActive = false;

  constructor() {
    window.addEventListener("keydown", (e) => {
      if (!this.keys.has(e.code)) this.justPressed.add(e.code);
      this.keys.add(e.code);
      if (e.code === "Space") e.preventDefault();
    });
    window.addEventListener("keyup", (e) => { this.keys.delete(e.code); });
    window.addEventListener("mousemove", (e) => {
      if (this.pointerLocked) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
    });
    window.addEventListener("mousedown", (e) => {
      if (e.button === 0) { this.firing = true; this.firePressed = true; }
      if (e.button === 2) { this.rightDown = true; }
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) { this.firing = false; }
      if (e.button === 2) { this.rightDown = false; }
    });
    window.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("pointerlockchange", () => {
      this.pointerLocked = document.pointerLockElement !== null;
    });
  }

  requestLock(canvas: HTMLCanvasElement): void {
    if (!this.pointerLocked) canvas.requestPointerLock();
  }

  releaseLock(): void { if (this.pointerLocked) document.exitPointerLock(); }

  pressed(code: string): boolean { return this.justPressed.has(code); }

  endFrame(): void {
    this.mouseDX = 0; this.mouseDY = 0;
    this.firePressed = false;
    this.justPressed.clear();
    this.touch.lookDX = 0; this.touch.lookDY = 0;
    // consume single-tap flags
    this.touch.jump = false; this.touch.dash = false; this.touch.bomb = false;
    this.touch.shield = false; this.touch.toggleCam = false;
    this.touch.weapon1 = false; this.touch.weapon2 = false; this.touch.bombSlot = false;
  }
}
