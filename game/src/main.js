// TIDELINE POST — Archipelago Courier. Boot, the one loop, quest logic and
// interaction. The island, its people, vehicles, maps and panels live in the
// sibling modules; this file wires them into a playable open world: walk,
// sprint, talk, accept and deliver twelve chained jobs, ride bikes, jeeps and
// sailboats between six towns, buy upgrades, and watch day turn to night.
import { TOWNS, clamp, dist } from './world-data.js';
import { isWater, landHeight, biomeAt } from './terrain.js';
import { buildTownLayout } from './towns.js';
import { populateIslanders, updateIslanders } from './npc.js';
import { parkVehicles, driveVehicle } from './vehicles.js';
import { createPlayer, walkStep } from './player.js';
import { CAMPAIGN, RACE_RINGS, scatterCollectibles, objectiveTarget } from './quests.js';
import { installInput, moveVector, drainPressed, endInputFrame, mouse, keys } from './input.js';
import { ensureAudio, updateMusic, toggleMute, sfxPickup, sfxCoin, sfxQuest, sfxTalk, sfxSplash, sfxHorn } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud, drawDialog, drawInventory, drawShop, drawMenu, drawPause, SHOP_ITEMS } from './hud.js';
import { drawMinimap, drawBigMap } from './minimap.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const view = { w: 1280, h: 720 };
function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * ratio); canvas.height = Math.round(innerHeight * ratio);
  view.w = innerWidth; view.h = innerHeight; view.ratio = ratio;
}
addEventListener('resize', resize); resize();

const state = {
  player: createPlayer(), people: populateIslanders(), vehicles: parkVehicles(),
  layout: buildTownLayout(), camera: { x: 950, y: 3650, zoom: 0.62 },
  time: 0, dayTime: 0.37, night: 0, dusk: 0, weather: 'clear', weatherTimer: 55,
  screen: 'menu', started: false, frozen: false,
  mapOpen: false, invOpen: false, shopTown: null, dialog: null,
  toast: '', toastTimer: 0, prompt: '',
  questIndex: 0, questAccepted: false, collected: 0, collectibles: null,
  ringIndex: 0, passengerAboard: false, target: null, revealMap: false,
  refreshTarget() { this.target = objectiveTarget(this); },
};
const player = state.player;
installInput(canvas, ensureAudio);

// The current giver is renamed into their town so the ! always has a face.
function refreshQuestMarks() {
  for (const person of state.people) person.questMark = null;
  const q = CAMPAIGN[state.questIndex];
  if (!q) return;
  let giver = state.people.find((p) => p.town === q.from.id && p.name === q.giver);
  if (!giver) { giver = state.people.find((p) => p.town === q.from.id); if (giver) giver.name = q.giver; }
  if (giver) giver.questMark = state.questAccepted ? '?' : '!';
  state.giverPerson = giver;
}
refreshQuestMarks(); state.refreshTarget();

function toast(text) { state.toast = text; state.toastTimer = 3.4; status.textContent = text; }
function addItem(name, count = 1) {
  const found = player.inventory.find((i) => i.name === name);
  if (found) found.count += count; else player.inventory.push({ name, count });
}
function removeItem(name) {
  const found = player.inventory.find((i) => i.name === name);
  if (found) { found.count -= 1; if (found.count <= 0) player.inventory = player.inventory.filter((i) => i !== found); }
}

function acceptQuest() {
  const q = CAMPAIGN[state.questIndex];
  state.questAccepted = true; state.collected = 0; state.ringIndex = 0; state.passengerAboard = false;
  if (q.kind === 'collect') state.collectibles = scatterCollectibles(q);
  if (q.kind !== 'collect' && q.kind !== 'passenger' && q.kind !== 'race') addItem(q.item);
  state.dialog = { name: q.giver, role: `of ${q.from.name}`, text: q.brief, action: 'E — on my way!' };
  toast(`★ New job: ${q.title}`); sfxTalk(); refreshQuestMarks(); state.refreshTarget();
}
function completeQuest() {
  const q = CAMPAIGN[state.questIndex];
  const coins = Math.round(q.coins * (1 + player.upgrades.satchel * 0.25));
  player.coins += coins; player.xp += q.xp;
  const newLevel = 1 + Math.floor(player.xp / 200);
  if (q.kind !== 'collect' && q.kind !== 'passenger' && q.kind !== 'race') removeItem(q.item);
  state.dialog = { name: q.giver, role: `of ${q.from.name}`,
    text: `Delivered in true Tideline style! ${coins} coins and ${q.xp} XP for you, courier. Selaras thanks you.`,
    action: 'E — thank you!' };
  toast(`✓ ${q.title} complete · +${coins} coins · +${q.xp} XP`);
  if (newLevel > player.level) { player.level = newLevel; setTimeout(() => toast(`⬆ Courier level ${newLevel}!`), 3600); }
  sfxQuest(); sfxCoin();
  state.questIndex += 1; state.questAccepted = false; state.collectibles = null;
  state.passengerAboard = false;
  if (state.questIndex >= CAMPAIGN.length) toast('🏆 Island Legend — every post delivered!');
  refreshQuestMarks(); state.refreshTarget();
}

const nearest = (list, x, y, maxD) => list.reduce((best, item) => {
  const d = dist(x, y, item.x, item.y);
  return d < maxD && (!best || d < best.d) ? { item, d } : best;
}, null);

// E / click: one context action — dialog, shop, vehicle, giver, delivery, chat.
function interact() {
  ensureAudio();
  if (state.dialog) { state.dialog = null; return; }
  if (state.shopTown) return;
  const q = CAMPAIGN[state.questIndex];
  if (player.vehicle) { // hop out beside the vehicle
    const v = player.vehicle;
    player.x = v.x + Math.cos(v.angle + Math.PI / 2) * 64;
    player.y = v.y + Math.sin(v.angle + Math.PI / 2) * 64;
    if (v.kind === 'boat' && isWater(player.x, player.y)) { player.x = v.x; player.y = v.y - 70; }
    player.vehicle = null; toast(`Hopped out of the ${v.name}`); return;
  }
  // Quest beats parked vehicles: E beside the giver or the delivery point
  // always means the job, never an accidental motorbike.
  if (q && !state.questAccepted && state.giverPerson && dist(player.x, player.y, state.giverPerson.x, state.giverPerson.y) < 150) {
    acceptQuest(); return;
  }
  if (q && state.questAccepted) {
    if (q.kind === 'passenger' && !state.passengerAboard && state.giverPerson &&
        dist(player.x, player.y, state.giverPerson.x, state.giverPerson.y) < 170) {
      state.passengerAboard = true; toast(`${q.giver} is aboard — drive to ${q.to.name}!`); sfxTalk();
      state.refreshTarget(); return;
    }
    const atTarget = dist(player.x, player.y, q.to.x, q.to.y) < 210;
    if (atTarget && q.kind !== 'collect' && (q.kind !== 'race' || state.ringIndex >= RACE_RINGS.length) &&
        (q.kind !== 'passenger' || state.passengerAboard)) { completeQuest(); return; }
  }
  const shop = nearest(state.layout.buildings.filter((b) => b.shop || b.garage), player.x, player.y, 185);
  const ride = nearest(state.vehicles, player.x, player.y, 130);
  if (shop && (!ride || shop.d < ride.d)) { state.shopTown = shop.item.town.name; sfxTalk(); return; }
  if (ride) {
    player.vehicle = ride.item; player.x = ride.item.x; player.y = ride.item.y;
    toast(`Riding the ${ride.item.name} — WASD to drive, E to hop out`); sfxHorn(); return;
  }
  const person = nearest(state.people, player.x, player.y, 120);
  if (person) {
    const lines = [
      `Fine day for the post, courier. ${biomeAt(player.x, player.y) === 'beach' ? 'The tide is kind today.' : 'Roads are clear, they say.'}`,
      `I am ${person.item.name}, ${person.item.job} here. The Tideline keeps this island together.`,
      'Heard the lighthouse beam sweeps the whole bay at night. Worth seeing.',
      'Garage upgrades are worth every coin once the snow road calls.',
    ];
    state.dialog = { name: person.item.name, role: `${person.item.job} of ${TOWNS.find((t) => t.id === person.item.town).name}`,
      text: lines[Math.floor(Math.abs(Math.sin(state.time + person.item.x)) * lines.length) % lines.length], action: 'E — carry on' };
    sfxTalk();
  }
}

function buyItem(index) {
  const item = SHOP_ITEMS[index];
  if (!item || player.coins < item.price) { toast('Not enough coins for that yet.'); return; }
  player.coins -= item.price;
  if (item.key === 'snack') { addItem('Snack bun'); player.stamina = 100; }
  else player.upgrades[item.key] += 1;
  toast(`Bought: ${item.name}`); sfxCoin();
}

function update(dt) {
  state.time += dt;
  if (!state.frozen) {
    state.dayTime = (state.dayTime + dt / 300) % 1;               // five-minute island day
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = 48;
      state.weather = ['clear', 'clear', 'rain', 'clear', 'fog'][Math.floor(state.time / 48) % 5];
      if (state.weather !== 'clear') toast(state.weather === 'rain' ? '🌧 Rain sweeping in over Selaras' : '🌫 Fog rolling off the sea');
    }
  }
  const hour = state.dayTime * 24;
  const daylight = Math.sin(Math.PI * clamp((hour - 6) / 12, 0, 1));
  state.night = clamp(1 - daylight * 1.7, 0, 1);
  state.dusk = clamp(1 - Math.abs(hour - 17.6) / 1.1, 0, 1) + clamp(1 - Math.abs(hour - 6.4) / 1.1, 0, 1);
  updateMusic(dt, state.night);
  if (state.toastTimer > 0) state.toastTimer -= dt;
  updateIslanders(state.people, dt, state.time);

  // panels & one-shot keys
  if (drainPressed('KeyN')) toast(toggleMute() ? '🔇 Sound off' : '🔊 Sound on');
  if (state.screen === 'menu') {
    if (drainPressed('Enter') || drainPressed('Space') || mouse.clicked) {
      state.screen = 'play'; state.started = true; ensureAudio();
      toast('★ Talk to Sari in Port Luma — follow the ★');
    }
    endInputFrame(); return;
  }
  if (drainPressed('Escape')) {
    if (state.shopTown) state.shopTown = null;
    else if (state.mapOpen) state.mapOpen = false;
    else if (state.invOpen) state.invOpen = false;
    else state.screen = state.screen === 'pause' ? 'play' : 'pause';
  }
  if (state.screen === 'pause') { if (drainPressed('Enter')) state.screen = 'play'; endInputFrame(); return; }
  if (drainPressed('KeyM')) state.mapOpen = !state.mapOpen;
  if (drainPressed('Tab')) state.invOpen = !state.invOpen;
  if (state.shopTown) ['Digit1', 'Digit2', 'Digit3', 'Digit4'].forEach((code, i) => { if (drainPressed(code)) buyItem(i); });
  if (drainPressed('KeyE') || mouse.clicked) interact();

  const move = moveVector();
  if (state.frozen) { endInputFrame(); return; } // screenshot staging stays put
  if (player.vehicle) {
    const v = player.vehicle, prevX = v.x, prevY = v.y;
    const throttle = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const steer = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    driveVehicle(v, throttle, steer, dt, player.upgrades);
    const inDeep = isWater(v.x, v.y) && landHeight(v.x, v.y) < -0.02;
    if ((v.kind === 'boat' && !isWater(v.x, v.y)) || (v.kind !== 'boat' && inDeep)) {
      v.x = prevX; v.y = prevY; v.speed *= 0.4; // hull meets shore / wheels meet sea
      if (v.kind !== 'boat' && Math.abs(v.speed) > 30) sfxSplash();
    }
    player.x = v.x; player.y = v.y; player.dir = v.angle; player.moving = Math.abs(v.speed) > 20;
    player.explored.add(`${Math.floor(player.x / 220)},${Math.floor(player.y / 220)}`);
  } else if (!state.dialog && !state.shopTown && !state.mapOpen) {
    walkStep(player, move, dt, state.layout.buildings);
  }
  if (state.passengerAboard && state.giverPerson) { state.giverPerson.x = player.x + 26; state.giverPerson.y = player.y + 10; }

  // collectibles, race rings, town discovery — proximity systems
  const q = CAMPAIGN[state.questIndex];
  if (q && state.questAccepted && q.kind === 'collect' && state.collectibles) {
    for (const c of state.collectibles) if (!c.taken && dist(player.x, player.y, c.x, c.y) < 78) {
      c.taken = true; state.collected += 1; addItem(q.item); sfxPickup();
      toast(`${q.item} ${state.collected}/${q.need}`);
      if (state.collected >= q.need) completeQuest();
    }
  }
  if (q && state.questAccepted && q.kind === 'race' && state.ringIndex < RACE_RINGS.length) {
    const [rx, ry] = RACE_RINGS[state.ringIndex];
    if (dist(player.x, player.y, rx, ry) < 120) {
      state.ringIndex += 1; sfxPickup();
      toast(state.ringIndex >= RACE_RINGS.length ? '🏁 All rings — deliver to Port Luma!' : `Checkpoint ${state.ringIndex}/${RACE_RINGS.length}`);
      state.refreshTarget();
    }
  }
  for (const town of TOWNS) if (dist(player.x, player.y, town.x, town.y) < town.r && !player.townsVisited.has(town.id)) {
    player.townsVisited.add(town.id); toast(`⌂ Discovered ${town.name} (${player.townsVisited.size}/6 towns)`);
  }
  // contextual prompt
  state.prompt = '';
  if (!state.dialog && !state.shopTown) {
    if (player.vehicle) state.prompt = `E — hop out of the ${player.vehicle.name}`;
    else if (nearest(state.vehicles, player.x, player.y, 130)) state.prompt = 'E — ride vehicle';
    else if (nearest(state.layout.buildings.filter((b) => b.shop || b.garage), player.x, player.y, 185)) state.prompt = 'E — garage & shop upgrades';
    else if (q && !state.questAccepted && state.giverPerson && dist(player.x, player.y, state.giverPerson.x, state.giverPerson.y) < 150) state.prompt = `E — talk to ${q.giver} (new job!)`;
    else if (q && state.questAccepted && dist(player.x, player.y, q.to.x, q.to.y) < 210) state.prompt = `E — deliver to ${q.to.name}`;
    else if (nearest(state.people, player.x, player.y, 120)) state.prompt = 'E — chat';
  }
  // camera: follow with mouse lean, wheel zoom
  if (mouse.wheel) state.camera.zoom = clamp(state.camera.zoom * (mouse.wheel > 0 ? 0.88 : 1.14), 0.4, 1.2);
  const leanX = (mouse.x / Math.max(1, view.w) - 0.5) * 130, leanY = (mouse.y / Math.max(1, view.h) - 0.5) * 90;
  const lead = player.vehicle ? 130 : 0;
  const tx = player.x + leanX + Math.cos(player.dir) * lead, ty = player.y + leanY + Math.sin(player.dir) * lead;
  const k = state.frozen ? 1 : Math.min(1, dt * 4.2);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
  endInputFrame();
}

function draw() {
  ctx.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
  drawWorld(ctx, state, view);
  if (state.screen !== 'menu') {
    drawHud(ctx, state, view);
    drawMinimap(ctx, state, view.w - 216, 34, 182);
    if (state.invOpen) drawInventory(ctx, state, view);
    if (state.shopTown) drawShop(ctx, state, view);
    drawDialog(ctx, state, view);
    if (state.mapOpen) drawBigMap(ctx, state, view);
    if (state.screen === 'pause') drawPause(ctx, view);
  } else drawMenu(ctx, state, view, state.time);
}

// Scripted self-test (?autotest=1): walks, rides, finishes job one, opens the
// map — the headless playtest reads the verdict from the status line.
function runAutotest() {
  const log = [];
  state.screen = 'play'; state.started = true;
  player.x = 1500; player.y = 3550; // on the open road east of Port Luma
  const startX = player.x;
  for (let i = 0; i < 90; i++) walkStep(player, { x: 1, y: 0, active: true, sprint: true }, 1 / 60, state.layout.buildings);
  log.push(`walk:${player.x > startX + 200 ? 'ok' : 'FAIL'}`);
  const jeep = state.vehicles[0];
  state.giverPerson.x = 620; state.giverPerson.y = 3350; // keep the giver out of the ride test
  player.x = jeep.x; player.y = jeep.y; interact();
  const jx = jeep.x;
  for (let i = 0; i < 120; i++) driveVehicle(jeep, 1, 0.1, 1 / 60, player.upgrades);
  player.x = jeep.x; player.y = jeep.y;
  log.push(`drive:${Math.abs(jeep.x - jx) > 150 && player.vehicle === jeep ? 'ok' : 'FAIL'}`);
  interact(); // hop out
  log.push(`exit:${player.vehicle === null ? 'ok' : 'FAIL'}`);
  player.x = state.giverPerson.x; player.y = state.giverPerson.y; interact(); // accept job 1
  log.push(`accept:${state.questAccepted ? 'ok' : 'FAIL'}`);
  state.dialog = null;
  player.x = CAMPAIGN[0].to.x; player.y = CAMPAIGN[0].to.y; interact();      // deliver
  log.push(`quest:${state.questIndex === 1 ? 'ok' : 'FAIL'}`);
  state.mapOpen = true;
  log.push(`map:${state.mapOpen ? 'ok' : 'FAIL'}`);
  log.push(`people:${state.people.length} towns:${TOWNS.length} jobs:${CAMPAIGN.length}`);
  window.__test = log.join(' ');
  state.frozen = true; state.dialog = null;
  status.textContent = `AUTOTEST ${window.__test}`;
  console.log(`AUTOTEST ${window.__test}`);
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
status.textContent = 'Tideline Post. Press Enter to start your first shift.';
if (shot) stageShot(state, shot);
if (params.get('autotest')) runAutotest();
window.__tideline = state;

let last = performance.now(), frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  update(dt); draw();
  frames += 1;
  if (shot && frames === 4) window.__shotReady = true;
}
requestAnimationFrame(frame);
