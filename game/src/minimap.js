// Maps: the corner minimap that follows the courier, and the full-screen
// island chart (M) with biome colours, roads, river, town and landmark icons,
// the dashed quest route and fog over ground not yet explored.
import { WORLD, TOWNS, LANDMARKS, ROADS, RIVER } from './world-data.js';
import { biomeAt } from './terrain.js';

const MAP_COLOUR = { sea: '#1d6f8e', beach: '#ecd9a8', river: '#2e8fb5', forest: '#3f7a3a', rice: '#8fc96a',
  desert: '#e3c07e', volcano: '#6d564e', snow: '#eef3f6', swamp: '#5d7a58', meadow: '#7fae56' };

// Pre-render the whole island once at low resolution; both maps blit from it.
let islandCanvas = null;
function islandImage() {
  if (islandCanvas) return islandCanvas;
  islandCanvas = document.createElement('canvas');
  islandCanvas.width = 660; islandCanvas.height = 500;
  const c = islandCanvas.getContext('2d');
  for (let y = 0; y < 500; y += 4) for (let x = 0; x < 660; x += 4) {
    c.fillStyle = MAP_COLOUR[biomeAt(x * 10 + 20, y * 10 + 20)];
    c.fillRect(x, y, 4, 4);
  }
  const sx = 660 / WORLD.w, sy = 500 / WORLD.h;
  c.strokeStyle = '#2e8fb5'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); RIVER.forEach(([x, y], i) => i ? c.lineTo(x * sx, y * sy) : c.moveTo(x * sx, y * sy)); c.stroke();
  c.strokeStyle = '#f4e9c8'; c.lineWidth = 3.4;
  for (const r of ROADS) { c.beginPath(); r.forEach(([x, y], i) => i ? c.lineTo(x * sx, y * sy) : c.moveTo(x * sx, y * sy)); c.stroke(); }
  return islandCanvas;
}

function pin(ctx, x, y, colour, glyph, r = 11) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${r + 3}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText(glyph, x, y + r * 0.42);
}

// Corner minimap: island window centred on the player, towns, objective star.
export function drawMinimap(ctx, state, x, y, size) {
  const img = islandImage(), span = 2100; // world units across the minimap
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 16); ctx.clip();
  const sx = (state.player.x - span / 2) / WORLD.w * 660, sy = (state.player.y - span / 2) / WORLD.h * 500;
  ctx.drawImage(img, sx, sy, span / WORLD.w * 660, span / WORLD.h * 500, x, y, size, size);
  const toMap = (wx, wy) => [x + (wx - (state.player.x - span / 2)) / span * size, y + (wy - (state.player.y - span / 2)) / span * size];
  for (const t of TOWNS) { const [mx, my] = toMap(t.x, t.y); if (mx > x && mx < x + size && my > y && my < y + size) pin(ctx, mx, my, '#c9553e', '⌂', 9); }
  if (state.target) { const [mx, my] = toMap(state.target.x, state.target.y);
    pin(ctx, Math.max(x + 13, Math.min(x + size - 13, mx)), Math.max(y + 13, Math.min(y + size - 13, my)), '#e8a13a', '★', 11); }
  // player arrow
  ctx.translate(x + size / 2, y + size / 2); ctx.rotate(state.player.dir);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14666e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,246,224,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 16); ctx.stroke();
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('N', x + size / 2, y - 6);
}

// Full island chart. Fog: explored cells are clear, the rest is dimmed parchment.
export function drawBigMap(ctx, state, view) {
  ctx.fillStyle = 'rgba(10,28,36,0.88)'; ctx.fillRect(0, 0, view.w, view.h);
  const mh = Math.min(view.h - 150, view.w * 0.86 * WORLD.h / WORLD.w), mw = mh * WORLD.w / WORLD.h;
  const mx = (view.w - mw) / 2, my = (view.h - mh) / 2 + 14;
  ctx.fillStyle = '#e8d9b0'; ctx.beginPath(); ctx.roundRect(mx - 16, my - 16, mw + 32, mh + 32, 18); ctx.fill();
  ctx.drawImage(islandImage(), mx, my, mw, mh);
  const px = (wx) => mx + wx / WORLD.w * mw, py = (wy) => my + wy / WORLD.h * mh;
  // fog of unexplored ground
  ctx.fillStyle = 'rgba(38,44,52,0.42)';
  for (let gy = 0; gy < WORLD.h / 220; gy++) for (let gx = 0; gx < WORLD.w / 220; gx++)
    if (!state.player.explored.has(`${gx},${gy}`) && !state.revealMap)
      ctx.fillRect(px(gx * 220), py(gy * 220), mw / (WORLD.w / 220) + 1, mh / (WORLD.h / 220) + 1);
  // dashed quest route from courier to objective
  if (state.target) {
    ctx.strokeStyle = '#e84a3a'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px(state.player.x), py(state.player.y));
    ctx.quadraticCurveTo(px((state.player.x + state.target.x) / 2), py(Math.min(state.player.y, state.target.y) - 260),
      px(state.target.x), py(state.target.y)); ctx.stroke(); ctx.setLineDash([]);
    pin(ctx, px(state.target.x), py(state.target.y), '#e8a13a', '★', 15);
  }
  for (const t of TOWNS) {
    pin(ctx, px(t.x), py(t.y), '#c9553e', '⌂', 13);
    ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,34,40,0.75)';
    const w = ctx.measureText(t.name).width + 16;
    ctx.beginPath(); ctx.roundRect(px(t.x) - w / 2, py(t.y) + 16, w, 27, 13); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(t.name, px(t.x), py(t.y) + 36);
  }
  for (const lm of LANDMARKS) pin(ctx, px(lm.x), py(lm.y), '#2e7fa8', '◆', 10);
  ctx.fillStyle = '#14666e'; ctx.beginPath(); ctx.arc(px(state.player.x), py(state.player.y), 10, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 34px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('SELARAS — Island Chart', view.w / 2, 52);
  ctx.font = '19px system-ui'; ctx.fillStyle = '#cfe4ea';
  ctx.fillText('⌂ town   ◆ landmark   ★ objective   —  M / Esc to close', view.w / 2, view.h - 26);
}
