// Keyboard + pointer input, translated into logical 960x600 canvas coordinates.
// Edge-triggered presses (Enter, R, P, Space) are queued so the game loop can
// consume each one exactly once, even at low frame rates.

export const VIEW_W = 960;
export const VIEW_H = 600;

export function createControls(canvas) {
  const keys = new Set();
  const pressQueue = [];
  const pointer = { x: VIEW_W / 2, y: VIEW_H / 2, down: false, active: false, justDown: false };

  function toLogical(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * VIEW_W,
      y: ((clientY - r.top) / r.height) * VIEW_H,
    };
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) pressQueue.push(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    pointer.justDown = true;
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });

  return {
    keys,
    pointer,
    // True once per physical key press; call once per frame per key of interest.
    pressed(key) {
      const i = pressQueue.indexOf(key);
      if (i === -1) return false;
      pressQueue.splice(i, 1);
      return true;
    },
    consumeClick() {
      const v = pointer.justDown;
      pointer.justDown = false;
      return v;
    },
    // -1/0/1 steering from WASD or arrow keys.
    steer() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      return { x, y };
    },
  };
}
