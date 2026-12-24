// The courier on foot: walking and sprinting with stamina, wading shallows,
// blocked by deep water and building walls, and the explored-map memory that
// fills in the big map as Selaras is crossed.
import { WORLD, clamp } from './world-data.js';
import { isWater, landHeight } from './terrain.js';

export function createPlayer() {
  return {
    x: 950, y: 3720, dir: -Math.PI / 2, walkPhase: 0, moving: false,
    shirt: '#14666e', skin: '#e0a878', hat: 3, state: 'walk',
    stamina: 100, coins: 60, xp: 0, level: 1, vehicle: null,
    inventory: [{ name: 'Mail satchel', count: 1 }, { name: 'Island map', count: 1 }, { name: 'Snack bun', count: 3 }],
    upgrades: { engine: 0, boots: 0, satchel: 0 },
    explored: new Set(), townsVisited: new Set(['port']),
  };
}

// One on-foot step. Returns true when the step actually moved (for footstep SFX).
export function walkStep(player, move, dt, buildings) {
  player.moving = false;
  if (!move.active) { player.walkPhase += dt * 1.2; player.stamina = clamp(player.stamina + dt * 14, 0, 100); return false; }
  const sprinting = move.sprint && player.stamina > 1;
  if (sprinting) player.stamina = clamp(player.stamina - dt * 26, 0, 100);
  else player.stamina = clamp(player.stamina + dt * 9, 0, 100);
  let speed = (sprinting ? 330 : 205) * (1 + player.upgrades.boots * 0.13);
  const nx = clamp(player.x + move.x * speed * dt, 60, WORLD.w - 60);
  const ny = clamp(player.y + move.y * speed * dt, 60, WORLD.h - 60);
  // Deep water stops boots; the pale shallows can be waded.
  const blocked = (x, y) => (isWater(x, y) && landHeight(x, y) < -0.04) ||
    buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 8 && Math.abs(y - b.y) < b.h / 2 + 8);
  if (!blocked(nx, ny)) { player.x = nx; player.y = ny; }
  else if (!blocked(nx, player.y)) player.x = nx;
  else if (!blocked(player.x, ny)) player.y = ny;
  else return false;
  player.dir = Math.atan2(move.y, move.x);
  player.moving = true;
  player.walkPhase += dt * (sprinting ? 13 : 9.5);
  // Remember ground for the explored percentage and the fogged big map.
  player.explored.add(`${Math.floor(player.x / 220)},${Math.floor(player.y / 220)}`);
  return true;
}
export const exploredPercent = (player) => Math.min(100, Math.round(player.explored.size / 4.6));
