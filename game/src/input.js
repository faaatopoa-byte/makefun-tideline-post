// Input: WASD/arrows to move, Shift sprint, E interact / enter vehicle,
// M big map, Tab inventory, Esc pause, mouse leans the camera, click
// interacts, wheel zooms. One held-set plus a one-shot queue the game drains.
export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false, wheel: 0 };

export function installInput(canvas, onFirstGesture) {
  addEventListener('keydown', (e) => {
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code); onFirstGesture();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('pointerdown', (e) => { mouse.down = true; mouse.clicked = true; mouse.x = e.clientX; mouse.y = e.clientY; onFirstGesture(); });
  addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
}
// Movement vector from keys, normalised; also reports sprint.
export function moveVector() {
  let x = 0, y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0, sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') };
}
export function drainPressed(code) {
  if (!pressed.has(code)) return false;
  pressed.delete(code); return true;
}
export function endInputFrame() { pressed.clear(); mouse.clicked = false; mouse.wheel = 0; }
