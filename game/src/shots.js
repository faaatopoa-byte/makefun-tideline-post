// Deterministic screenshot staging (?shot=cover|map|vehicle|quest&seed=1).
// Each scene arranges the real game state — courier, vehicles, islanders,
// quest, panels, time of day — so the frame is honest gameplay, richly staged.
import { TOWNS } from './world-data.js';

export function stageShot(state, name) {
  const p = state.player;
  state.started = true; state.screen = 'play'; state.frozen = true;
  p.coins = 340; p.xp = 460; p.level = 3;
  p.upgrades = { engine: 2, boots: 1, satchel: 1 };
  p.inventory = [
    { name: 'Seed parcel', count: 1 }, { name: 'Tide-herb', count: 3 },
    { name: 'Snack bun', count: 3 }, { name: 'Island map', count: 1 }, { name: 'Lamp oil', count: 1 },
  ];
  for (let gx = 0; gx < 16; gx++) for (let gy = 8; gy < 22; gy++) p.explored.add(`${gx},${gy}`);
  p.townsVisited = new Set(['port', 'rice', 'forest', 'desert']);
  // Islanders gather near the courier so towns feel lived-in in frame.
  const gather = (cx, cy) => state.people.slice(0, 26).forEach((person, i) => {
    const a = i / 26 * Math.PI * 2, r = 130 + (i % 5) * 85;
    person.x = cx + Math.cos(a) * r; person.y = cy + Math.sin(a) * r * 0.78;
    person.tx = person.x; person.ty = person.y; person.moving = i % 3 === 0;
    person.state = ['stroll', 'chat', 'work', 'fish', 'sweep', 'carry'][i % 6];
  });

  if (name === 'map') {
    state.questIndex = 3; state.questAccepted = true; state.revealMap = true; state.mapOpen = true;
    p.x = TOWNS[1].x; p.y = TOWNS[1].y; p.dir = -0.6;
    state.camera = { x: p.x, y: p.y, zoom: 0.6 };
    state.dayTime = 0.42;
  } else if (name === 'vehicle') {
    state.questIndex = 7; state.questAccepted = true; state.ringIndex = 0;
    const jeep = state.vehicles[0];
    jeep.x = 3480; jeep.y = 3545; jeep.angle = 0.06; jeep.speed = 430;
    for (let i = 0; i < 22; i++) jeep.wake.push({ x: jeep.x - 50 - i * 26, y: jeep.y + Math.sin(i) * 7, life: 1 - i / 26, boat: false });
    p.vehicle = jeep; p.x = jeep.x; p.y = jeep.y; p.dir = jeep.angle;
    state.camera = { x: jeep.x + 260, y: jeep.y - 60, zoom: 0.56 };
    state.dayTime = 0.715; // golden hour over the rice-to-desert road
    gather(TOWNS[1].x, TOWNS[1].y);
  } else if (name === 'quest') {
    state.questIndex = 4; state.questAccepted = true; state.passengerAboard = false;
    p.x = TOWNS[2].x + 40; p.y = TOWNS[2].y + 150; p.dir = -1.2;
    state.camera = { x: p.x, y: p.y - 40, zoom: 0.64 };
    state.dayTime = 0.40; state.invOpen = true;
    state.dialog = {
      name: 'Agus', role: 'ferry hand of Rimba Tua',
      text: 'You are the Tideline courier? Thank the tides. I must reach Bara Kawah before the ash market closes — drive me there and the fare is 110 coins, plus my famous road songs.',
      action: 'E — accept & drive Agus',
    };
    gather(TOWNS[2].x, TOWNS[2].y + 60);
  } else { // cover: Port Luma plaza, harbour and lighthouse in frame, route east
    state.questIndex = 0; state.questAccepted = true;
    p.x = 1010; p.y = 3800; p.dir = -0.5; p.moving = true; p.walkPhase = 2.2;
    const jeep = state.vehicles[0]; jeep.x = 1240; jeep.y = 3860; jeep.angle = -0.35;
    const bike = state.vehicles[1]; bike.x = 820; bike.y = 3900; bike.angle = 0.7;
    state.camera = { x: 1080, y: 3860, zoom: 0.5 };
    state.dayTime = 0.38;
    gather(980, 3720);
  }
  state.weather = 'clear';
  state.refreshTarget();
}
