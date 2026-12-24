// Rendering the world: terrain, dashed quest route, then everything standing
// on it in y-order (nature, buildings, stalls, vehicles, islanders, courier)
// so overlaps read as depth. Day-night tint, weather, drifting cloud shadows
// and birds finish the frame; HUD panels are drawn by hud.js / minimap.js.
import { TOWNS, LANDMARKS, hash2 } from './world-data.js';
import { drawTerrain, natureAt, drawNature, TILE } from './terrain.js';
import { drawBuilding, drawStall, drawLamp, drawCrate, drawLandmark } from './towns.js';
import { drawPerson } from './npc.js';
import { drawVehicle, drawWake } from './vehicles.js';
import { RACE_RINGS } from './quests.js';

export function drawWorld(ctx, state, view) {
  const cam = state.camera, time = state.time;
  ctx.fillStyle = '#1d6f8e'; ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, cam, view, time);
  drawQuestRoute(ctx, state, time);
  drawObjectiveBeacon(ctx, state, time);
  if (state.collectibles) for (const c of state.collectibles) if (!c.taken) drawCollectible(ctx, c, time);
  if (state.questAccepted && state.questIndex === 7) drawRaceRings(ctx, state, time);

  // Gather everything with a ground y, then paint back-to-front.
  const drawables = [];
  const vx = view.w / 2 / cam.zoom + 260, vy = view.h / 2 / cam.zoom + 300;
  const inView = (x, y) => Math.abs(x - cam.x) < vx && Math.abs(y - cam.y) < vy;
  for (let ty = Math.floor((cam.y - vy) / TILE); ty < (cam.y + vy) / TILE; ty++)
    for (let tx = Math.floor((cam.x - vx) / TILE); tx < (cam.x + vx) / TILE; tx++) {
      const n = natureAt(tx, ty);
      if (n) drawables.push({ y: n.y, draw: () => drawNature(ctx, n, time) });
    }
  for (const b of state.layout.buildings) if (inView(b.x, b.y)) drawables.push({ y: b.y + 30, draw: () => drawBuilding(ctx, b, time) });
  for (const s of state.layout.stalls) if (inView(s.x, s.y)) drawables.push({ y: s.y + 20, draw: () => drawStall(ctx, s) });
  for (const c of state.layout.crates) if (inView(c.x, c.y)) drawables.push({ y: c.y, draw: () => drawCrate(ctx, c) });
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y)) drawables.push({ y: lm.y + 60, draw: () => drawLandmark(ctx, lm, time, state.night) });
  for (const v of state.vehicles) if (inView(v.x, v.y)) {
    drawWake(ctx, v);
    drawables.push({ y: v.y + 16, draw: () => drawVehicle(ctx, v, time, state.player.vehicle === v) });
  }
  for (const person of state.people) if (inView(person.x, person.y))
    drawables.push({ y: person.y, draw: () => drawPerson(ctx, person, { label: person.questMark ? person.name : null }) });
  const p = state.player;
  if (!p.vehicle) drawables.push({ y: p.y, draw: () => drawPerson(ctx, p, { courier: true, label: 'You · Courier', scale: 1.12 }) });
  else drawables.push({ y: p.y + 40, draw: () => drawPerson(ctx, { ...p, x: p.vehicle.x, y: p.vehicle.y - 6, moving: false }, { courier: true, scale: 0.95 }) });
  for (const l of state.layout.lamps) if (inView(l.x, l.y)) drawables.push({ y: l.y + 18, draw: () => drawLamp(ctx, l, state.night) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  drawTownSigns(ctx, cam, view);
  drawCloudShadows(ctx, state, view);
  ctx.restore();
  drawDayNightAndWeather(ctx, state, view);
  drawBirds(ctx, state, view);
}

// The dashed red route from courier to objective, marching toward the target.
function drawQuestRoute(ctx, state, time) {
  if (!state.target || !state.started) return;
  const p = state.player;
  ctx.strokeStyle = 'rgba(232,74,58,0.92)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.setLineDash([26, 22]); ctx.lineDashOffset = -time * 90;
  ctx.beginPath(); ctx.moveTo(p.x, p.y);
  ctx.quadraticCurveTo((p.x + state.target.x) / 2, Math.min(p.y, state.target.y) - 220, state.target.x, state.target.y);
  ctx.stroke(); ctx.setLineDash([]);
}
function drawObjectiveBeacon(ctx, state, time) {
  if (!state.target || !state.started) return;
  const { x, y } = state.target, pulse = 1 + Math.sin(time * 3.2) * 0.14;
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y, 62 * pulse, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,94,0.5)';
  ctx.beginPath(); ctx.arc(x, y, 92 * pulse, 0, 7); ctx.stroke();
  const g = ctx.createLinearGradient(x, y - 340, x, y);
  g.addColorStop(0, 'rgba(255,215,94,0)'); g.addColorStop(1, 'rgba(255,215,94,0.4)');
  ctx.fillStyle = g; ctx.fillRect(x - 17, y - 340, 34, 340);
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 44px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('★', x, y - 92 + Math.sin(time * 3.2) * 9); ctx.textAlign = 'left';
}
function drawCollectible(ctx, c, time) {
  const bob = Math.sin(time * 3 + c.x * 0.02) * 7;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 16, 20, 7, 0, 0, 7); ctx.fill();
  const glow = ctx.createRadialGradient(c.x, c.y - 14 + bob, 3, c.x, c.y - 14 + bob, 46);
  glow.addColorStop(0, 'rgba(255,225,130,0.85)'); glow.addColorStop(1, 'rgba(255,225,130,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c.x, c.y - 14 + bob, 46, 0, 7); ctx.fill();
  ctx.fillStyle = '#7ad86a'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 16 + bob, 13, 21, 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.arc(c.x, c.y - 16 + bob, 8, 0, 7); ctx.fill();
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff6e0';
  ctx.fillText(c.kind, c.x, c.y + 44); ctx.textAlign = 'left';
}
function drawRaceRings(ctx, state, time) {
  RACE_RINGS.forEach(([x, y], i) => {
    const active = i === state.ringIndex, done = i < state.ringIndex;
    ctx.strokeStyle = done ? 'rgba(122,216,106,0.8)' : active ? '#ffd75e' : 'rgba(255,246,224,0.55)';
    ctx.lineWidth = active ? 9 : 6;
    ctx.beginPath(); ctx.arc(x, y, 78 + (active ? Math.sin(time * 4) * 8 : 0), 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : `${i + 1}`, x, y + 10); ctx.textAlign = 'left';
  });
}
function drawTownSigns(ctx, cam, view) {
  for (const t of TOWNS) {
    if (Math.abs(t.x - cam.x) > view.w / 2 / cam.zoom + 200) continue;
    ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(t.name).width + 44;
    ctx.fillStyle = 'rgba(20,52,60,0.78)'; ctx.beginPath(); ctx.roundRect(t.x - w / 2, t.y - 252, w, 48, 24); ctx.fill();
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(`⌂ ${t.name}`, t.x, t.y - 218); ctx.textAlign = 'left';
  }
}
function drawCloudShadows(ctx, state, view) {
  ctx.fillStyle = 'rgba(20,40,60,0.13)';
  for (let i = 0; i < 5; i++) {
    const cx = state.camera.x + ((hash2(i, 7) * 2600 + state.time * 26) % 2600) - 1300;
    const cy = state.camera.y + (hash2(i, 11) - 0.5) * view.h / state.camera.zoom;
    ctx.beginPath(); ctx.ellipse(cx, cy, 330, 120, 0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 210, cy + 40, 220, 90, 0.3, 0, 7); ctx.fill();
  }
}
// Night tint with a warm pool around the courier, rain streaks, fog banks,
// and a golden wash at dawn/dusk.
function drawDayNightAndWeather(ctx, state, view) {
  const { night, weather, time } = state;
  if (state.dusk > 0.05) { ctx.fillStyle = `rgba(255,150,70,${state.dusk * 0.16})`; ctx.fillRect(0, 0, view.w, view.h); }
  if (night > 0.03) {
    ctx.fillStyle = `rgba(10,18,54,${night * 0.42})`; ctx.fillRect(0, 0, view.w, view.h);
    const g = ctx.createRadialGradient(view.w / 2, view.h / 2, 60, view.w / 2, view.h / 2, 430);
    g.addColorStop(0, `rgba(255,214,130,${night * 0.20})`); g.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 46; i++) { const sx = hash2(i, 31) * view.w, sy = hash2(i, 37) * view.h * 0.5;
      ctx.globalAlpha = night * (0.4 + 0.6 * Math.abs(Math.sin(time * 1.7 + i)));
      ctx.fillRect(sx, sy, 2.4, 2.4); }
    ctx.globalAlpha = 1;
  }
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,225,250,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (hash2(i, 41) * view.w + time * 260) % view.w;
      const ry = (hash2(i, 43) * view.h + time * 720) % view.h;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 24);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,110,0.16)'; ctx.fillRect(0, 0, view.w, view.h);
  } else if (weather === 'fog') {
    for (let i = 0; i < 6; i++) {
      const fy = (hash2(i, 47) * view.h + Math.sin(time * 0.16 + i) * 40);
      const g = ctx.createLinearGradient(0, fy - 90, 0, fy + 90);
      g.addColorStop(0, 'rgba(235,242,244,0)'); g.addColorStop(0.5, 'rgba(235,242,244,0.34)'); g.addColorStop(1, 'rgba(235,242,244,0)');
      ctx.fillStyle = g; ctx.fillRect(0, fy - 90, view.w, 180);
    }
  }
}
function drawBirds(ctx, state, view) {
  if (state.night > 0.6) return;
  ctx.strokeStyle = 'rgba(30,50,60,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((hash2(i, 53) * 1600 + state.time * (36 + i * 5)) % (view.w + 240)) - 120;
    const by = 90 + hash2(i, 59) * 220 + Math.sin(state.time * 1.3 + i * 2) * 14;
    const flap = Math.sin(state.time * 9 + i * 1.7) * 8;
    ctx.beginPath(); ctx.moveTo(bx - 15, by + flap); ctx.quadraticCurveTo(bx - 5, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 5, by - 6, bx + 15, by + flap); ctx.stroke();
  }
}
