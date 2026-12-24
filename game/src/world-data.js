// TIDELINE POST — the archipelago of Selaras: one big hand-laid island, six towns,
// eight landmarks, a road ring, a river and a coast. Every coordinate in the game
// (quests, NPCs, vehicles, the map) is read from this file so the world stays one
// consistent place instead of a pile of magic numbers.

export const WORLD = { w: 6600, h: 5000 };

// The six settlements, west coast to the snowy north-east. `kind` picks the roof
// palette and signature building; `pop` is how many townsfolk live there.
export const TOWNS = [
  { id: 'port',    name: 'Port Luma',      x: 950,  y: 3650, r: 430, kind: 'port',    pop: 16, roof: '#c9553e', wall: '#f2dfc2' },
  { id: 'rice',    name: 'Sawah Kencana',  x: 2350, y: 3300, r: 400, kind: 'rice',    pop: 13, roof: '#7a9a3d', wall: '#f6e8c8' },
  { id: 'forest',  name: 'Rimba Tua',      x: 2050, y: 1650, r: 390, kind: 'forest',  pop: 12, roof: '#5d7a4a', wall: '#e8d9b8' },
  { id: 'desert',  name: 'Pasir Sembilan', x: 4300, y: 3750, r: 400, kind: 'desert',  pop: 12, roof: '#d9a441', wall: '#f7e3ba' },
  { id: 'volcano', name: 'Bara Kawah',     x: 4550, y: 1950, r: 390, kind: 'volcano', pop: 11, roof: '#8a4038', wall: '#e6d3bd' },
  { id: 'snow',    name: 'Salju Abadi',    x: 5650, y: 950,  r: 400, kind: 'snow',    pop: 12, roof: '#4a6d8c', wall: '#eef2f4' },
];

// Eight landmarks, each drawn big enough to read from the road and named on the map.
export const LANDMARKS = [
  { id: 'lighthouse', name: 'Luma Lighthouse',   x: 520,  y: 4250, icon: 'light' },
  { id: 'harbour',    name: 'Grand Harbour',     x: 1050, y: 4080, icon: 'anchor' },
  { id: 'windmill',   name: 'Kencana Windmill',  x: 2750, y: 2950, icon: 'mill' },
  { id: 'temple',     name: 'Temple of Tides',   x: 1500, y: 1050, icon: 'temple' },
  { id: 'falls',      name: 'Seribu Falls',      x: 3050, y: 1150, icon: 'falls' },
  { id: 'volcano',    name: 'Mount Bara',        x: 5050, y: 1500, icon: 'volcano' },
  { id: 'statue',     name: 'The First Courier', x: 3650, y: 2550, icon: 'statue' },
  { id: 'clock',      name: 'Sembilan Clocktower', x: 4300, y: 3600, icon: 'clock' },
];

// The road ring: one long route visiting every town, so a courier can always
// follow tarmac. Segment points double as the dashed quest-route backbone.
export const ROADS = [
  [[950, 3650], [1500, 3550], [1950, 3450], [2350, 3300], [2900, 3300], [3500, 3550], [4300, 3750]],
  [[2350, 3300], [2300, 2650], [2150, 2150], [2050, 1650], [2500, 1300], [3050, 1250], [3700, 1500], [4550, 1950]],
  [[4550, 1950], [5000, 1550], [5350, 1200], [5650, 950]],
  [[4300, 3750], [4400, 3050], [4500, 2450], [4550, 1950]],
  [[2050, 1650], [1500, 2100], [1100, 2850], [950, 3650]],
  [[950, 3650], [700, 4000], [560, 4200]],
  [[3650, 2550], [3200, 2850], [2750, 2950], [2350, 3300]],
];

// The river runs from Seribu Falls to the south sea; boats ride it, bridges cross it.
export const RIVER = [[3050, 1150], [2900, 1700], [3050, 2300], [2850, 2900], [3000, 3550], [2850, 4200], [2950, 4900]];
export const BRIDGES = [[2980, 1980], [2930, 3180], [2910, 3880]];

// Biome anchors: biomeAt() blends to the nearest anchor, giving the island its
// coast, forest, rice terraces, desert, volcanic ash, snowfield and swamp.
export const BIOME_ANCHORS = [
  { biome: 'forest',  x: 1900, y: 1500 }, { biome: 'forest', x: 900, y: 1900 },
  { biome: 'rice',    x: 2500, y: 3400 }, { biome: 'rice',   x: 3300, y: 3000 },
  { biome: 'desert',  x: 4600, y: 3900 }, { biome: 'desert', x: 5400, y: 3300 },
  { biome: 'volcano', x: 4750, y: 1850 }, { biome: 'volcano', x: 4150, y: 1300 },
  { biome: 'snow',    x: 5800, y: 800 },  { biome: 'snow',   x: 5000, y: 500 },
  { biome: 'snow',    x: 5950, y: 1550 },
  { biome: 'swamp',   x: 1300, y: 2750 }, { biome: 'swamp',  x: 700, y: 3000 },
  { biome: 'meadow',  x: 3600, y: 2500 }, { biome: 'meadow', x: 1400, y: 3900 },
  { biome: 'meadow',  x: 3700, y: 900 },
];

// Deterministic hash so scattered trees, rocks and speckles are identical every
// visit and in every screenshot (seeded, never Math.random at draw time).
export function hash2(x, y, seed = 1) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
  h = (h ^ (h >> 13)) | 0; h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// Distance from a point to a polyline — used for roads, the river and the coast.
export function distToPath(px, py, path) {
  let best = 1e9;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = path[i], [bx, by] = path[i + 1];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
    best = Math.min(best, dist(px, py, ax + dx * t, ay + dy * t));
  }
  return best;
}
