// Terrain: the island shape, its seven biomes, the sea, river, roads and bridges.
// Everything is drawn from deterministic hashes per 90px tile, so the world is
// richly speckled and planted yet identical on every load and in screenshots.
import { WORLD, ROADS, RIVER, BRIDGES, BIOME_ANCHORS, TOWNS, hash2, distToPath, clamp } from './world-data.js';

// Island silhouette: distance inside an irregular ellipse. Positive = land.
export function landHeight(x, y) {
  const nx = (x - WORLD.w / 2) / (WORLD.w / 2), ny = (y - WORLD.h / 2) / (WORLD.h / 2);
  const wobble = 0.16 * Math.sin(Math.atan2(ny, nx) * 3 + 1.2) + 0.09 * Math.sin(Math.atan2(ny, nx) * 7);
  return 1 - (nx * nx + ny * ny) + wobble * 0.55;
}
export const isWater = (x, y) => landHeight(x, y) < 0.02 || distToPath(x, y, RIVER) < 62;
export const isRoad = (x, y) => ROADS.some((r) => distToPath(x, y, r) < 46);

export function biomeAt(x, y) {
  if (landHeight(x, y) < 0.02) return 'sea';
  if (landHeight(x, y) < 0.10) return 'beach';
  if (distToPath(x, y, RIVER) < 62) return 'river';
  let best = 'meadow', bd = 1e18;
  const wobble = 1 + 0.16 * Math.sin(x * 0.0038 + y * 0.0026) + 0.10 * Math.sin(y * 0.0061 - x * 0.0017);
  for (const a of BIOME_ANCHORS) {
    const d = ((x - a.x) ** 2 + (y - a.y) ** 2) * (a.biome === 'snow' ? 0.82 : wobble);
    if (d < bd) { bd = d; best = a.biome; }
  }
  return best;
}

const TILE = 90;
const BASE = {
  sea: '#1d6f8e', beach: '#ecd9a8', river: '#2e8fb5', forest: '#4d7c46', rice: '#79b657',
  desert: '#e3c07e', volcano: '#5a4a48', snow: '#eef3f6', swamp: '#5d7a58', meadow: '#7fae56',
};
const SPECK = {
  forest: '#3d6638', rice: '#93c96e', desert: '#d3ab62', volcano: '#6d5a52',
  snow: '#dbe7ee', swamp: '#4c6a4c', meadow: '#8fbc64', beach: '#e0c890',
};

// Draws the visible ground: biome tiles with speckle, shore foam, animated sea
// sparkle, rice-terrace arcs, dune ridges, lava cracks and swamp pools.
export function drawTerrain(ctx, cam, view, time) {
  const x0 = Math.floor((cam.x - view.w / 2 / cam.zoom) / TILE) * TILE;
  const y0 = Math.floor((cam.y - view.h / 2 / cam.zoom) / TILE) * TILE;
  const x1 = cam.x + view.w / 2 / cam.zoom, y1 = cam.y + view.h / 2 / cam.zoom;
  for (let ty = y0; ty < y1; ty += TILE) for (let tx = x0; tx < x1; tx += TILE) {
    const cx = tx + TILE / 2, cy = ty + TILE / 2, b = biomeAt(cx, cy);
    // base colour in 30px sub-cells so coasts and biome borders curve smoothly
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
      ctx.fillStyle = BASE[biomeAt(tx + sx * 30 + 15, ty + sy * 30 + 15)];
      ctx.fillRect(tx + sx * 30 - 1, ty + sy * 30 - 1, 32, 32);
    }
    const h1 = hash2(tx / TILE, ty / TILE, 3), h2 = hash2(tx / TILE, ty / TILE, 9);
    if (b === 'sea' || b === 'river') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
      const wy = ty + 20 + h1 * 50, ph = Math.sin(time * 1.6 + h2 * 9) * 7;
      ctx.beginPath(); ctx.moveTo(tx + 12 + ph, wy);
      ctx.quadraticCurveTo(tx + 45 + ph, wy - 7, tx + 78 + ph, wy); ctx.stroke();
      if (b === 'sea' && h2 > 0.82) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(tx + h1 * TILE, ty + h2 * TILE, 3, 0, 7); ctx.fill(); }
      continue;
    }
    // soft patch + speckle so no tile reads as flat colour
    ctx.fillStyle = SPECK[b] || BASE[b];
    ctx.globalAlpha = 0.35 + h1 * 0.3;
    ctx.beginPath(); ctx.ellipse(tx + h1 * TILE, ty + h2 * TILE, 26 + h2 * 30, 16 + h1 * 20, h1 * 3, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    if (b === 'beach' && landHeight(cx, cy) < 0.055) { // foam line on the shore
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(tx + TILE / 2, ty + TILE / 2, 30 + Math.sin(time * 2 + h1 * 8) * 4, h1 * 6, h1 * 6 + 2.2); ctx.stroke();
    }
    if (b === 'rice' && h1 > 0.55) { // flooded terrace arcs with sky glint
      ctx.strokeStyle = '#a8d8c8'; ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(tx + TILE / 2, ty + TILE + 26, 34 + i * 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    }
    if (b === 'desert') { ctx.strokeStyle = 'rgba(180,130,60,0.55)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(tx + 6, ty + 30 + h1 * 40); ctx.quadraticCurveTo(tx + 45, ty + 8 + h2 * 30, tx + 86, ty + 34 + h1 * 40); ctx.stroke(); }
    if (b === 'volcano' && h2 > 0.55) { ctx.strokeStyle = '#ff7a33'; ctx.lineWidth = 3; ctx.shadowColor = '#ff5a1a'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(tx + h1 * 60, ty + 10); ctx.lineTo(tx + 30 + h2 * 40, ty + 45); ctx.lineTo(tx + h1 * 70, ty + 82); ctx.stroke(); ctx.shadowBlur = 0; }
    if (b === 'swamp' && h1 > 0.5) { ctx.fillStyle = '#3f6f6a'; ctx.beginPath(); ctx.ellipse(tx + h2 * TILE, ty + h1 * TILE, 30, 15, h2 * 3, 0, 7); ctx.fill(); }
    if (b === 'snow' && h2 > 0.6) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(tx + h1 * TILE, ty + h2 * TILE, 4, 0, 7); ctx.fill(); }
  }
  drawRoads(ctx); drawBridges(ctx);
}

function strokePath(ctx, path, width, style, dash) {
  ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.setLineDash([]);
}
// Tarmac ring with pale casing and a dashed centre line, town plazas included.
export function drawRoads(ctx) {
  for (const r of ROADS) strokePath(ctx, r, 96, '#c9b18c');
  for (const r of ROADS) strokePath(ctx, r, 78, '#8d8578');
  for (const r of ROADS) strokePath(ctx, r, 6, '#f4e9c8', [34, 30]);
  for (const t of TOWNS) { // cobbled plaza at each town heart
    ctx.fillStyle = '#b8a888'; ctx.beginPath(); ctx.arc(t.x, t.y, 150, 0, 7); ctx.fill();
    ctx.strokeStyle = '#9a8a6c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(t.x, t.y, 150, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(t.x, t.y, 95, 0, 7); ctx.stroke();
  }
}
export function drawBridges(ctx) {
  for (const [x, y] of BRIDGES) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.12);
    ctx.fillStyle = '#8a5f3a'; ctx.fillRect(-115, -42, 230, 84);
    ctx.fillStyle = '#a4744a';
    for (let i = -5; i <= 5; i++) ctx.fillRect(i * 21 - 8, -42, 16, 84);
    ctx.fillStyle = '#6e4a2c'; ctx.fillRect(-115, -48, 230, 10); ctx.fillRect(-115, 38, 230, 10);
    ctx.restore();
  }
}

// Scattered nature, drawn in y-order with the actors: pines, palms, broadleaf
// trees, rocks, cacti, reeds, flowers, snowmen of the north and ash spires.
export function natureAt(tx, ty) {
  const x = tx * TILE + hash2(tx, ty, 21) * TILE, y = ty * TILE + hash2(tx, ty, 22) * TILE;
  const b = biomeAt(x, y);
  if (b === 'sea' || b === 'river' || isRoad(x, y)) return null;
  if (TOWNS.some((t) => Math.hypot(x - t.x, y - t.y) < t.r * 0.92)) return null;
  const h = hash2(tx, ty, 23);
  const density = { forest: 0.78, swamp: 0.5, meadow: 0.34, rice: 0.035, beach: 0.2, desert: 0.15, volcano: 0.3, snow: 0.42 }[b] ?? 0.2;
  if (h > density) return null;
  return { x, y, biome: b, s: 0.75 + hash2(tx, ty, 24) * 0.7, kind: h };
}
export function drawNature(ctx, n, time) {
  const { x, y, s, biome, kind } = n;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 10 * s, 30 * s, 11 * s, 0, 0, 7); ctx.fill();
  const tree = (canopy, trunk = '#6e4a2c') => {
    ctx.fillStyle = trunk; ctx.fillRect(x - 5 * s, y - 6 * s, 10 * s, 22 * s);
    ctx.fillStyle = canopy;
    for (const [dx, dy, r] of [[0, -34, 34], [-24, -16, 24], [24, -16, 24], [0, -12, 27]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(x - 12 * s, y - 42 * s, 15 * s, 0, 7); ctx.fill();
  };
  if (biome === 'forest' || biome === 'meadow') tree(kind > 0.6 ? '#2f6134' : '#3f7a3a');
  else if (biome === 'snow') { // snow pine
    ctx.fillStyle = '#5a4632'; ctx.fillRect(x - 4 * s, y, 8 * s, 16 * s);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i ? '#2e5d4c' : '#35705a';
      ctx.beginPath(); ctx.moveTo(x, y - (66 - i * 18) * s); ctx.lineTo(x - (30 - i * 6) * s, y - (18 - i * 14) * s); ctx.lineTo(x + (30 - i * 6) * s, y - (18 - i * 14) * s); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 66 * s, 8 * s, 0, 7); ctx.fill();
  } else if (biome === 'beach') { // palm leaning to the sea
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 8 * s; ctx.beginPath(); ctx.moveTo(x, y + 14 * s); ctx.quadraticCurveTo(x + 12 * s, y - 26 * s, x + 26 * s, y - 48 * s); ctx.stroke();
    ctx.strokeStyle = '#3d8a4a'; ctx.lineWidth = 6 * s;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.sin(time + x) * 0.05;
      ctx.beginPath(); ctx.moveTo(x + 26 * s, y - 48 * s); ctx.quadraticCurveTo(x + (26 + Math.cos(a) * 30) * s, y + (-48 + Math.sin(a) * 18 - 10) * s, x + (26 + Math.cos(a) * 48) * s, y + (-48 + Math.sin(a) * 26 + 8) * s); ctx.stroke(); }
  } else if (biome === 'desert') {
    if (kind > 0.12) { ctx.fillStyle = '#4a7d4f'; ctx.beginPath(); ctx.roundRect(x - 8 * s, y - 52 * s, 16 * s, 62 * s, 8 * s); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - 26 * s, y - 36 * s, 12 * s, 26 * s, 6 * s); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x + 14 * s, y - 44 * s, 12 * s, 30 * s, 6 * s); ctx.fill(); }
    else { ctx.fillStyle = '#c9a468'; ctx.beginPath(); ctx.ellipse(x, y, 34 * s, 16 * s, 0, 0, 7); ctx.fill(); }
  } else if (biome === 'volcano') {
    ctx.fillStyle = '#463a3c'; ctx.beginPath(); ctx.moveTo(x - 26 * s, y + 14 * s); ctx.lineTo(x - 6 * s, y - 44 * s); ctx.lineTo(x + 12 * s, y - 30 * s); ctx.lineTo(x + 28 * s, y + 14 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(x - 4 * s, y - 38 * s, 5 * s, 0, 7); ctx.fill();
  } else if (biome === 'swamp') {
    ctx.strokeStyle = '#3f6a44'; ctx.lineWidth = 4 * s;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 9 * s, y + 12 * s); ctx.quadraticCurveTo(x + i * 11 * s, y - 18 * s, x + (i * 13 + Math.sin(time * 1.4 + x + i) * 3) * s, y - 40 * s); ctx.stroke(); }
    ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.ellipse(x + 18 * s, y - 30 * s, 6 * s, 12 * s, 0, 0, 7); ctx.fill();
  } else if (biome === 'rice') { // scarecrow / shrine stone among the terraces
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(x, y + 16 * s); ctx.lineTo(x, y - 34 * s); ctx.moveTo(x - 24 * s, y - 22 * s); ctx.lineTo(x + 24 * s, y - 22 * s); ctx.stroke();
    ctx.fillStyle = '#e8c95a'; ctx.beginPath(); ctx.arc(x, y - 42 * s, 13 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9553e'; ctx.fillRect(x - 15 * s, y - 26 * s, 30 * s, 24 * s);
  }
}
export { TILE };
