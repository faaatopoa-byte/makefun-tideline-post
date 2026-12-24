// HUD and panels: quest tracker, compass strip, stamina/coin/XP bars, dialog
// box, inventory (Tab), garage/shop upgrades, campaign menu with progress,
// pause and help. Parchment-and-teal styling so every panel reads as one game.
import { CAMPAIGN, objectiveText } from './quests.js';
import { exploredPercent } from './player.js';
import { isMuted } from './audio.js';

export function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(14,38,46,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,184,0.85)'; ctx.lineWidth = 2.4; ctx.stroke();
}
function bar(ctx, x, y, w, frac, colour, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.roundRect(x, y, w, 15, 7); ctx.fill();
  ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x, y, Math.max(14, w * Math.max(0, Math.min(1, frac))), 15, 7); ctx.fill();
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 12);
}

export function drawHud(ctx, state, view) {
  const p = state.player, obj = objectiveText(state);
  // quest tracker, top-left
  panel(ctx, 18, 18, 392, 104);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`★ CAMPAIGN ${Math.min(state.questIndex + 1, 12)}/12`, 38, 46);
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 24px system-ui'; ctx.fillText(obj.title, 38, 76);
  ctx.fillStyle = '#cfe4ea'; ctx.font = '18px system-ui'; ctx.fillText(obj.line, 38, 104);
  if (state.target) {
    const d = Math.round(Math.hypot(state.target.x - p.x, state.target.y - p.y) / 10);
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(`${d} m`, 392, 46); ctx.textAlign = 'left';
  }
  // compass strip, top-centre
  const cw = 380, cx = view.w / 2 - cw / 2;
  panel(ctx, cx, 18, cw, 40, 0.72);
  const heading = ((p.dir * 180 / Math.PI) + 90 + 360) % 360;
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  for (const [deg, label] of [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']]) {
    let off = ((deg - heading + 540) % 360) - 180;
    if (Math.abs(off) < 78) {
      ctx.fillStyle = label === 'N' ? '#ffd75e' : '#cfe4ea';
      ctx.fillText(label, view.w / 2 + off * 2.2, 45);
    }
  }
  ctx.fillStyle = '#e84a3a'; ctx.beginPath();
  ctx.moveTo(view.w / 2 - 7, 18); ctx.lineTo(view.w / 2 + 7, 18); ctx.lineTo(view.w / 2, 30); ctx.closePath(); ctx.fill();
  // clock + weather chip under the compass
  const hh = Math.floor(state.dayTime * 24), mm = Math.floor((state.dayTime * 24 - hh) * 60);
  panel(ctx, view.w / 2 - 108, 66, 216, 34, 0.66);
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 16px system-ui';
  const wx = state.weather === 'rain' ? '🌧 Rain' : state.weather === 'fog' ? '🌫 Fog' : '☀ Clear';
  ctx.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}   ${wx}   ${isMuted() ? '🔇' : '🔊'}`, view.w / 2, 88);
  // status bars, bottom-left
  panel(ctx, 18, view.h - 132, 300, 114);
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`Courier Lv ${p.level}`, 38, view.h - 102);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd75e';
  ctx.fillText(`🪙 ${p.coins}`, 298, view.h - 102); ctx.textAlign = 'left';
  bar(ctx, 38, view.h - 92, 260, p.stamina / 100, '#7ad86a', 'STAMINA');
  bar(ctx, 38, view.h - 68, 260, (p.xp % 200) / 200, '#5ab8e8', `XP ${p.xp}`);
  ctx.fillStyle = '#cfe4ea'; ctx.font = '15px system-ui';
  ctx.fillText(p.vehicle ? `Driving: ${p.vehicle.name} — E to hop out` : 'On foot — Shift sprint · E interact', 38, view.h - 30);
  // controls hint, bottom-right
  ctx.font = '15px system-ui'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,246,224,0.92)';
  ctx.fillText('WASD move · E talk/ride · M map · Tab bag · wheel zoom · Esc pause', view.w - 20, view.h - 20);
  ctx.textAlign = 'left';
  if (state.toast && state.toastTimer > 0) { // centre toast (quest done, level up…)
    ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(state.toast).width + 56;
    panel(ctx, view.w / 2 - w / 2, 128, w, 58, 0.92);
    ctx.fillStyle = '#ffd75e'; ctx.fillText(state.toast, view.w / 2, 166); ctx.textAlign = 'left';
  }
  if (state.prompt) { // contextual E prompt above the courier
    ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(state.prompt).width + 40;
    panel(ctx, view.w / 2 - w / 2, view.h - 196, w, 44, 0.9);
    ctx.fillStyle = '#fff6e0'; ctx.fillText(state.prompt, view.w / 2, view.h - 167); ctx.textAlign = 'left';
  }
}

export function drawDialog(ctx, state, view) {
  if (!state.dialog) return;
  const w = state.invOpen ? 660 : Math.min(880, view.w - 80);
  const x = state.invOpen ? 24 : (view.w - w) / 2, y = view.h - 252;
  panel(ctx, x, y, w, 150, 0.94);
  ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.arc(x + 58, y + 62, 38, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a1e'; ctx.font = 'bold 40px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(state.dialog.name[0], x + 58, y + 76);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 24px system-ui';
  ctx.fillText(`${state.dialog.name} — ${state.dialog.role}`, x + 116, y + 44);
  ctx.fillStyle = '#fff6e0'; ctx.font = '21px system-ui';
  wrapText(ctx, state.dialog.text, x + 116, y + 78, w - 150, 28);
  ctx.fillStyle = '#7ad8f2'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'right';
  ctx.fillText(state.dialog.action || 'E / click to continue', x + w - 26, y + 132); ctx.textAlign = 'left';
}
function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' '); let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, ly); line = ''; ly += lineH; }
    line += word + ' ';
  }
  ctx.fillText(line, x, ly);
}

export function drawInventory(ctx, state, view) {
  const w = 560, h = 438, x = view.w - w - 30, y = 74;
  panel(ctx, x, y, w, h, 0.95);
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 28px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('🎒 Courier Satchel', x + 30, y + 48);
  ctx.font = '19px system-ui'; ctx.fillStyle = '#cfe4ea';
  ctx.fillText(`Coins ${state.player.coins} · Level ${state.player.level} · Explored ${exploredPercent(state.player)}%`, x + 30, y + 82);
  let ly = y + 122;
  for (const item of state.player.inventory) {
    ctx.fillStyle = 'rgba(255,246,224,0.10)'; ctx.beginPath(); ctx.roundRect(x + 26, ly - 26, w - 52, 44, 10); ctx.fill();
    ctx.fillStyle = '#ffd75e'; ctx.font = '22px system-ui'; ctx.fillText('▣', x + 44, ly + 4);
    ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 20px system-ui'; ctx.fillText(item.name, x + 82, ly + 4);
    ctx.textAlign = 'right'; ctx.fillStyle = '#7ad8f2'; ctx.fillText(`× ${item.count}`, x + w - 44, ly + 4); ctx.textAlign = 'left';
    ly += 49;
  }
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 21px system-ui'; ctx.fillText('Upgrades', x + 30, ly + 16);
  ctx.font = '18px system-ui'; ctx.fillStyle = '#cfe4ea';
  const u = state.player.upgrades;
  ctx.fillText(`Engine Lv ${u.engine}   Boots Lv ${u.boots}   Satchel Lv ${u.satchel}`, x + 30, ly + 48);
  ctx.fillText('Buy more at any town GARAGE or SHOP (walk up, press E).', x + 30, ly + 78);
}

export const SHOP_ITEMS = [
  { key: 'engine', name: 'Engine tuning', desc: '+16% vehicle top speed', price: 90 },
  { key: 'boots', name: 'Trail boots', desc: '+13% walking & sprint speed', price: 70 },
  { key: 'satchel', name: 'Bigger satchel', desc: '+25% quest coin rewards', price: 80 },
  { key: 'snack', name: 'Snack bun', desc: 'Restores stamina on the road', price: 12 },
];
export function drawShop(ctx, state, view) {
  const w = 620, h = 500, x = (view.w - w) / 2, y = (view.h - h) / 2;
  panel(ctx, x, y, w, h, 0.96);
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`🔧 ${state.shopTown} — Garage & Shop`, x + 34, y + 54);
  ctx.font = '19px system-ui'; ctx.fillStyle = '#ffd75e';
  ctx.fillText(`🪙 ${state.player.coins} coins — press 1–4 to buy, Esc to leave`, x + 34, y + 90);
  SHOP_ITEMS.forEach((item, i) => {
    const ly = y + 128 + i * 82, owned = item.key === 'snack' ? '' : `  (Lv ${state.player.upgrades[item.key]})`;
    ctx.fillStyle = 'rgba(255,246,224,0.10)'; ctx.beginPath(); ctx.roundRect(x + 28, ly, w - 56, 68, 12); ctx.fill();
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 24px system-ui'; ctx.fillText(`${i + 1}`, x + 50, ly + 43);
    ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 22px system-ui'; ctx.fillText(item.name + owned, x + 92, ly + 32);
    ctx.fillStyle = '#cfe4ea'; ctx.font = '17px system-ui'; ctx.fillText(item.desc, x + 92, ly + 56);
    ctx.textAlign = 'right'; ctx.fillStyle = state.player.coins >= item.price ? '#7ad86a' : '#e88a7a';
    ctx.font = 'bold 22px system-ui'; ctx.fillText(`🪙 ${item.price}`, x + w - 52, ly + 43); ctx.textAlign = 'left';
  });
}

// Campaign menu: title, progress, the twelve jobs, controls. Shown at boot.
export function drawMenu(ctx, state, view, time) {
  ctx.fillStyle = 'rgba(8,26,34,0.55)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(980, view.w - 60), h = Math.min(640, view.h - 40);
  const x = (view.w - w) / 2, y = (view.h - h) / 2;
  panel(ctx, x, y, w, h, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('TIDELINE POST', view.w / 2, y + 76);
  ctx.fillStyle = '#7ad8f2'; ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText('— Archipelago Courier —', view.w / 2, y + 112);
  ctx.fillStyle = '#fff6e0'; ctx.font = '20px system-ui';
  ctx.fillText('Six towns, seven biomes, one satchel. Walk, ride and sail Selaras delivering the island post.', view.w / 2, y + 148);
  // progress strip
  const done = state.questIndex, px = x + 70, pw = w - 140;
  ctx.fillStyle = 'rgba(255,246,224,0.14)'; ctx.beginPath(); ctx.roundRect(px, y + 172, pw, 22, 11); ctx.fill();
  ctx.fillStyle = '#7ad86a'; ctx.beginPath(); ctx.roundRect(px, y + 172, Math.max(22, pw * done / 12), 22, 11); ctx.fill();
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 17px system-ui';
  ctx.fillText(`Campaign ${done}/12 jobs · Explored ${exploredPercent(state.player)}% · Towns visited ${state.player.townsVisited.size}/6 · 🪙 ${state.player.coins}`, view.w / 2, y + 222);
  // two columns of jobs
  ctx.textAlign = 'left'; ctx.font = '18px system-ui';
  CAMPAIGN.forEach((q, i) => {
    const col = i < 6 ? 0 : 1, row = i % 6;
    const jx = x + 70 + col * (pw / 2 + 10), jy = y + 262 + row * 34;
    ctx.fillStyle = i < done ? '#7ad86a' : i === done ? '#ffd75e' : '#9fb8c0';
    ctx.fillText(`${i < done ? '✓' : i === done ? '★' : '·'} ${i + 1}. ${q.title}`, jx, jy);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#cfe4ea'; ctx.font = '18px system-ui';
  ctx.fillText('WASD / arrows move · Shift sprint · E talk, ride, deliver · M map · Tab satchel · wheel zoom', view.w / 2, y + h - 78);
  const pulse = 0.75 + Math.sin(time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,215,94,${pulse})`; ctx.font = 'bold 27px system-ui';
  ctx.fillText(state.questIndex === 0 && !state.started ? '▶  Press ENTER or click to start your first shift' : '▶  Press ENTER or click to keep delivering', view.w / 2, y + h - 36);
  ctx.textAlign = 'left';
}

export function drawPause(ctx, view) {
  ctx.fillStyle = 'rgba(8,26,34,0.62)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = 620, h = 520, x = (view.w - w) / 2, y = (view.h - h) / 2;
  panel(ctx, x, y, w, h, 0.96);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('Paused — Tea Break', view.w / 2, y + 70);
  ctx.textAlign = 'left'; ctx.font = '20px system-ui'; ctx.fillStyle = '#fff6e0';
  const lines = [
    'WASD / Arrow keys — walk & steer', 'Shift — sprint (uses stamina)',
    'E — talk, accept & deliver, enter / leave vehicle', 'Mouse — lean camera · click to interact',
    'Mouse wheel — zoom in / out', 'M — island chart        Tab — satchel & upgrades',
    '1–4 — buy at a garage/shop      N — mute sound', 'Esc — pause / close panel',
    '', 'Follow the dashed red route and the ★ on your minimap.',
    'Boats ride the river and coast; jeeps and bikes love the road ring.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, x + 56, y + 128 + i * 34));
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 22px system-ui';
  ctx.fillText('Esc / Enter to resume', view.w / 2, y + h - 34); ctx.textAlign = 'left';
}
