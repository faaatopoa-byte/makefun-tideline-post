// Towns and landmarks: houses with pitched roofs, market stalls, docks, lamps,
// and the eight big landmarks. Buildings are laid out once from a seed so every
// town has a stable street plan the courier learns by heart.
import { TOWNS, LANDMARKS, seededRandom } from './world-data.js';

export function buildTownLayout() {
  const buildings = [], stalls = [], lamps = [], crates = [];
  TOWNS.forEach((town, ti) => {
    const rnd = seededRandom(1000 + ti * 77);
    const count = 15 + Math.floor(rnd() * 5);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.35;
      const ring = i % 3 === 0 ? 205 : 300 + rnd() * 95;
      buildings.push({
        x: town.x + Math.cos(a) * ring, y: town.y + Math.sin(a) * ring * 0.82,
        w: 92 + rnd() * 55, h: 74 + rnd() * 40, rot: (rnd() - 0.5) * 0.5,
        town, tall: i === 0, shop: i === 1, garage: i === 2,
      });
    }
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.4;
      stalls.push({ x: town.x + Math.cos(a) * 168, y: town.y + Math.sin(a) * 138, rot: a + Math.PI / 2, hue: ['#c9553e', '#2e8fb5', '#e8a13a', '#5d9a4a', '#8a5aa8', '#d96a8a'][i % 6] });
      lamps.push({ x: town.x + Math.cos(a + 0.3) * 190, y: town.y + Math.sin(a + 0.3) * 155 });
    }
    for (let i = 0; i < 9; i++) crates.push({ x: town.x + (rnd() - 0.5) * 560, y: town.y + (rnd() - 0.5) * 440, rot: rnd() * 3 });
  });
  return { buildings, stalls, lamps, crates };
}

export function drawBuilding(ctx, b, time) {
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
  const { w, h } = b, lift = b.tall ? 26 : 14;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(10, h / 2 + 8, w * 0.58, 16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = b.town.wall; ctx.fillRect(-w / 2, -h / 2, w, h);               // walls
  ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(-w / 2, h / 2 - 14, w, 14);
  ctx.fillStyle = b.town.roof;                                                    // pitched roof, two slopes
  ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 0); ctx.lineTo(0, -h / 2 - lift); ctx.lineTo(w / 2 + 10, 0); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 0); ctx.lineTo(0, -h / 2 - lift); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -h / 2 - lift); ctx.lineTo(0, 8); ctx.stroke();
  ctx.fillStyle = '#6e4a2c'; ctx.fillRect(-13, h / 2 - 36, 26, 36);               // door
  ctx.fillStyle = '#ffe9a8';                                                       // lit windows
  for (const wx of [-w / 2 + 16, w / 2 - 32]) ctx.fillRect(wx, h / 2 - 34, 16, 16);
  if (b.shop) { ctx.fillStyle = '#2e8fb5'; ctx.fillRect(-w / 2 - 6, h / 2 - 6, w + 12, 16);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center'; ctx.fillText('SHOP', 0, h / 2 + 8); }
  if (b.garage) { ctx.fillStyle = '#4a4a52'; ctx.fillRect(-w / 2 - 6, h / 2 - 6, w + 12, 16);
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('GARAGE · UPGRADES', 0, h / 2 + 8); }
  if (b.tall) { ctx.fillStyle = '#8a5a3a'; ctx.fillRect(w / 2 - 24, -h / 2 - lift - 6, 15, 30); // chimney + smoke
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 3; i++) { const t = (time * 0.35 + i / 3) % 1;
      ctx.beginPath(); ctx.arc(w / 2 - 16 + t * 22, -h / 2 - lift - 14 - t * 42, 7 + t * 11, 0, 7); ctx.fill(); } }
  ctx.restore();
}

export function drawStall(ctx, s) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(4, 22, 46, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5f3a'; ctx.fillRect(-42, -8, 84, 34);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f6ecd8' : s.hue; ctx.fillRect(-48 + i * 16, -34, 16, 30); }
  const goods = ['#e84a3a', '#f2a03a', '#7ab648', '#f2d03a', '#b45aa8'];
  goods.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-30 + i * 15, 8, 7, 0, 7); ctx.fill(); });
  ctx.restore();
}
export function drawLamp(ctx, l, night) {
  ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(l.x, l.y + 16); ctx.lineTo(l.x, l.y - 30); ctx.stroke();
  ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.arc(l.x, l.y - 36, 8, 0, 7); ctx.fill();
  if (night > 0.15) { const g = ctx.createRadialGradient(l.x, l.y - 36, 4, l.x, l.y - 36, 95);
    g.addColorStop(0, `rgba(255,205,90,${0.5 * night})`); g.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y - 36, 95, 0, 7); ctx.fill(); }
}
export function drawCrate(ctx, c) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
  ctx.fillStyle = '#b0824f'; ctx.fillRect(-17, -17, 34, 34);
  ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 4; ctx.strokeRect(-17, -17, 34, 34);
  ctx.beginPath(); ctx.moveTo(-17, -17); ctx.lineTo(17, 17); ctx.moveTo(17, -17); ctx.lineTo(-17, 17); ctx.stroke();
  ctx.restore();
}

// The eight landmarks, each a big readable silhouette with a name plate.
export function drawLandmark(ctx, lm, time, night) {
  const { x, y } = lm;
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.beginPath(); ctx.ellipse(x + 14, y + 26, 86, 24, 0, 0, 7); ctx.fill();
  if (lm.icon === 'light') { // striped lighthouse, rotating beam at night
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#f4efe4' : '#c93a2e';
      const w = 58 - i * 7; ctx.fillRect(x - w / 2, y + 30 - i * 44, w, 44); }
    ctx.fillStyle = '#2c3440'; ctx.fillRect(x - 26, y - 216, 52, 30);
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y - 201, 15, 0, 7); ctx.fill();
    ctx.fillStyle = '#c93a2e'; ctx.beginPath(); ctx.moveTo(x - 32, y - 216); ctx.lineTo(x, y - 256); ctx.lineTo(x + 32, y - 216); ctx.closePath(); ctx.fill();
    if (night > 0.1) { const a = time * 0.5; const g = ctx.createLinearGradient(x, y - 201, x + Math.cos(a) * 520, y - 201 + Math.sin(a) * 520);
      g.addColorStop(0, `rgba(255,240,170,${0.55 * night})`); g.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 201);
      ctx.lineTo(x + Math.cos(a - 0.09) * 520, y - 201 + Math.sin(a - 0.09) * 520);
      ctx.lineTo(x + Math.cos(a + 0.09) * 520, y - 201 + Math.sin(a + 0.09) * 520); ctx.closePath(); ctx.fill(); }
  } else if (lm.icon === 'anchor') { // harbour: long dock, cranes, moored hulls
    ctx.fillStyle = '#8a5f3a'; ctx.fillRect(x - 260, y + 40, 520, 46);
    ctx.fillStyle = '#a4744a'; for (let i = 0; i < 16; i++) ctx.fillRect(x - 256 + i * 33, y + 40, 24, 46);
    for (const dx of [-170, 60]) { ctx.strokeStyle = '#54606e'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x + dx, y + 40); ctx.lineTo(x + dx, y - 150); ctx.lineTo(x + dx + 130, y - 150); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + dx + 110, y - 150); ctx.lineTo(x + dx + 110, y - 70); ctx.stroke();
      ctx.fillStyle = '#c9553e'; ctx.fillRect(x + dx + 82, y - 70, 56, 40); }
    for (const [dx, c] of [[-190, '#2e7fa8'], [10, '#c9553e'], [190, '#3d8a5a']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + dx - 78, y + 118); ctx.lineTo(x + dx + 78, y + 118); ctx.lineTo(x + dx + 48, y + 152); ctx.lineTo(x + dx - 48, y + 152); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4efe4'; ctx.fillRect(x + dx - 26, y + 86, 52, 34);
      ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + dx + 34, y + 118); ctx.lineTo(x + dx + 34, y + 30); ctx.stroke(); }
  } else if (lm.icon === 'mill') { // windmill, sails turning
    ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(x - 52, y + 60); ctx.lineTo(x - 30, y - 110); ctx.lineTo(x + 30, y - 110); ctx.lineTo(x + 52, y + 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a9a3d'; ctx.beginPath(); ctx.moveTo(x - 40, y - 108); ctx.lineTo(x, y - 162); ctx.lineTo(x + 40, y - 108); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 96); ctx.rotate(time * 0.55);
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillStyle = '#f6ecd8'; ctx.fillRect(-9, -138, 30, 128);
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4; ctx.strokeRect(-9, -138, 30, 128); }
    ctx.restore(); ctx.fillStyle = '#6e4a2c'; ctx.beginPath(); ctx.arc(x, y - 96, 13, 0, 7); ctx.fill();
  } else if (lm.icon === 'temple') { // tiered temple of tides
    const tiers = [[190, '#5d8a8c'], [150, '#4a7a7e'], [108, '#38686e'], [66, '#2c565e']];
    tiers.forEach(([w, c], i) => { ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x - w, y + 44 - i * 52); ctx.lineTo(x, y - 6 - i * 52); ctx.lineTo(x + w, y + 44 - i * 52); ctx.lineTo(x + w * 0.7, y + 62 - i * 52); ctx.lineTo(x - w * 0.7, y + 62 - i * 52); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x - w * 0.55, y + 44 - i * 52, w * 1.1, 20); });
    ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.arc(x, y - 212, 13, 0, 7); ctx.fill();
  } else if (lm.icon === 'falls') { // waterfall into a plunge pool
    ctx.fillStyle = '#6d7a72'; ctx.beginPath(); ctx.moveTo(x - 170, y + 60); ctx.lineTo(x - 90, y - 170); ctx.lineTo(x + 90, y - 170); ctx.lineTo(x + 170, y + 60); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(x, y - 170, x, y + 90);
    g.addColorStop(0, '#bfe9f7'); g.addColorStop(1, '#3d9fc4'); ctx.fillStyle = g;
    ctx.fillRect(x - 46, y - 168, 92, 240);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) { const fx = x - 34 + i * 22, off = (time * 190 + i * 60) % 230;
      ctx.beginPath(); ctx.moveTo(fx, y - 168 + off); ctx.lineTo(fx, y - 120 + off); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - 60 + i * 24, y + 84 + Math.sin(time * 3 + i) * 6, 15, 0, 7); ctx.fill(); }
  } else if (lm.icon === 'volcano') { // Mount Bara with lava cap and smoke
    ctx.fillStyle = '#5a4642'; ctx.beginPath(); ctx.moveTo(x - 300, y + 130); ctx.lineTo(x - 60, y - 230); ctx.lineTo(x + 60, y - 230); ctx.lineTo(x + 300, y + 130); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d564e'; ctx.beginPath(); ctx.moveTo(x - 300, y + 130); ctx.lineTo(x - 60, y - 230); ctx.lineTo(x, y - 230); ctx.lineTo(x - 60, y + 130); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff6a26'; ctx.beginPath(); ctx.ellipse(x, y - 230, 62, 20, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 11; ctx.shadowColor = '#ff5a1a'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(x + 18, y - 216); ctx.quadraticCurveTo(x + 70, y - 90, x + 130, y + 60); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(240,240,240,0.6)';
    for (let i = 0; i < 4; i++) { const t = (time * 0.22 + i / 4) % 1;
      ctx.beginPath(); ctx.arc(x + t * 90, y - 262 - t * 110, 22 + t * 34, 0, 7); ctx.fill(); }
  } else if (lm.icon === 'statue') { // the First Courier, satchel raised
    ctx.fillStyle = '#9aa4ac'; ctx.fillRect(x - 78, y + 34, 156, 40);
    ctx.fillStyle = '#7e8a94'; ctx.fillRect(x - 56, y - 6, 112, 42);
    ctx.fillStyle = '#8b98a2';
    ctx.beginPath(); ctx.roundRect(x - 30, y - 118, 60, 116, 22); ctx.fill();          // torso
    ctx.beginPath(); ctx.arc(x, y - 146, 30, 0, 7); ctx.fill();                        // head
    ctx.save(); ctx.translate(x + 26, y - 104); ctx.rotate(-0.85); ctx.fillRect(0, -13, 92, 26); ctx.restore(); // raised arm
    ctx.fillStyle = '#c9a441'; ctx.fillRect(x + 78, y - 196, 52, 42);                  // golden parcel
    ctx.strokeStyle = '#8a6a1e'; ctx.lineWidth = 5; ctx.strokeRect(x + 78, y - 196, 52, 42);
    ctx.beginPath(); ctx.moveTo(x + 104, y - 196); ctx.lineTo(x + 104, y - 154); ctx.stroke();
    ctx.fillStyle = '#5d9a4a'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - 70 + i * 23, y + 78, 13, 0, 7); ctx.fill(); }
  } else if (lm.icon === 'clock') { // clocktower over the desert plaza
    ctx.fillStyle = '#e8d3a8'; ctx.fillRect(x - 44, y - 190, 88, 250);
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.moveTo(x - 58, y - 188); ctx.lineTo(x, y - 262); ctx.lineTo(x + 58, y - 188); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(x, y - 140, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y - 140, 34, 0, 7); ctx.stroke();
    const mins = (time * 2) % (Math.PI * 2);
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y - 140); ctx.lineTo(x + Math.cos(mins - 1.57) * 26, y - 140 + Math.sin(mins - 1.57) * 26); ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y - 140); ctx.lineTo(x + 15, y - 122); ctx.stroke();
    ctx.fillStyle = '#6e4a2c'; ctx.fillRect(x - 16, y + 8, 32, 52);
  }
  // name plate
  ctx.font = 'bold 25px system-ui'; ctx.textAlign = 'center';
  const w = ctx.measureText(lm.name).width + 30;
  ctx.fillStyle = 'rgba(16,34,40,0.72)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y + 96, w, 36, 18); ctx.fill();
  ctx.fillStyle = '#ffe9b8'; ctx.fillText(lm.name, x, y + 121);
}
export { LANDMARKS };
