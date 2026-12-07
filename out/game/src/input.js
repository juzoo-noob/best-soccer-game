// Keyboard and mouse input handling for SOLARIS FC
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let sprint = false;
  let shootCharging = false;
  let chargeTime = 0;
  let actions = 0;
  let mouse = { x: 640, y: 360, active: false };

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (SPRINT.has(event.code)) sprint = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) {
        actions |= ACTION_CONFIRM;
        shootCharging = true;
        chargeTime = 0;
      }
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (SPRINT.has(event.code)) sprint = false;
    else if (CONFIRM.has(event.code)) {
      shootCharging = false;
    }
  });

  window.addEventListener('blur', () => {
    up = false; down = false; left = false; right = false; sprint = false; shootCharging = false;
  });

  target.addEventListener('mousemove', (event) => {
    const rect = target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.active = true;
  });

  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
    shootCharging = true;
    chargeTime = 0;
  });

  target.addEventListener('pointerup', () => {
    shootCharging = false;
  });

  return {
    getVector() {
      const vx = (right ? 1 : 0) - (left ? 1 : 0);
      const vy = (down ? 1 : 0) - (up ? 1 : 0);
      const len = Math.hypot(vx, vy);
      if (len > 0) return { x: vx / len, y: vy / len };
      return { x: 0, y: 0 };
    },
    isSprint() {
      return sprint;
    },
    isCharging() {
      return shootCharging;
    },
    getChargeTime() {
      return chargeTime;
    },
    updateCharge(dt) {
      if (shootCharging) {
        chargeTime = Math.min(1.0, chargeTime + dt * 1.5);
      } else {
        const t = chargeTime;
        chargeTime = 0;
        return t;
      }
      return 0;
    },
    getMouse() {
      return mouse;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    }
  };
}
