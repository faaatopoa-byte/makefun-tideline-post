// Islanders: ~76 townsfolk with names, jobs and a small state machine — they
// stroll their plaza, work at stalls, chat in pairs, fish off the dock and
// sweep their doorsteps. The courier player shares the same sprite painter.
import { TOWNS, seededRandom } from './world-data.js';

const FIRST = ['Sari', 'Bimo', 'Rani', 'Dewi', 'Agus', 'Maya', 'Rudi', 'Tari', 'Eko', 'Laras', 'Joko', 'Intan',
  'Bambang', 'Sinta', 'Hendra', 'Putri', 'Wawan', 'Ayu', 'Dedi', 'Nina', 'Yusuf', 'Rina', 'Fajar', 'Wulan'];
const JOBS = ['fisher', 'baker', 'weaver', 'smith', 'farmer', 'sailor', 'teacher', 'gardener', 'potter', 'ferry hand'];
const SHIRTS = ['#c9553e', '#2e8fb5', '#e8a13a', '#5d9a4a', '#8a5aa8', '#d96a8a', '#3d7a8c', '#b45a2e'];
const SKIN = ['#f2c79b', '#e0a878', '#c98a5a', '#a86a42'];
const STATES = ['stroll', 'work', 'chat', 'fish', 'sweep', 'carry'];

export function populateIslanders() {
  const people = [];
  TOWNS.forEach((town, ti) => {
    const rnd = seededRandom(5000 + ti * 131);
    for (let i = 0; i < town.pop; i++) {
      const a = rnd() * Math.PI * 2, r = 60 + rnd() * 250;
      people.push({
        name: FIRST[(ti * 7 + i * 3) % FIRST.length], job: JOBS[(ti + i * 2) % JOBS.length],
        town: town.id, homeX: town.x, homeY: town.y,
        x: town.x + Math.cos(a) * r, y: town.y + Math.sin(a) * r * 0.8,
        tx: 0, ty: 0, state: STATES[i % STATES.length], timer: rnd() * 5,
        shirt: SHIRTS[(ti * 3 + i) % SHIRTS.length], skin: SKIN[i % SKIN.length],
        hat: i % 4, dir: rnd() * Math.PI * 2, walkPhase: rnd() * 9, questMark: null,
      });
      const p = people[people.length - 1]; p.tx = p.x; p.ty = p.y;
    }
  });
  return people;
}

// Advances every islander's little routine; chat partners face each other and
// a speech bubble pops, fishers cast, carriers haul crates across the plaza.
export function updateIslanders(people, dt, time) {
  for (const p of people) {
    p.timer -= dt;
    if (p.timer <= 0) {
      p.timer = 3 + (Math.sin(p.x * 0.01 + time) * 0.5 + 0.5) * 5;
      p.state = STATES[Math.floor(Math.abs(Math.sin(time * 0.7 + p.x)) * STATES.length) % STATES.length];
      const a = Math.sin(time * 1.3 + p.y) * Math.PI * 2, r = 50 + Math.abs(Math.cos(time + p.x)) * 240;
      p.tx = p.homeX + Math.cos(a) * r; p.ty = p.homeY + Math.sin(a) * r * 0.8;
    }
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
    const moving = (p.state === 'stroll' || p.state === 'carry') && d > 14;
    if (moving) {
      const sp = p.state === 'carry' ? 62 : 82;
      p.x += dx / d * sp * dt; p.y += dy / d * sp * dt;
      p.dir = Math.atan2(dy, dx); p.walkPhase += dt * 9;
    } else p.walkPhase += dt * 1.2;
    p.moving = moving;
  }
}

// One painter for everyone: shadow, swinging legs, tunic, arms, head, hat,
// plus job props (fishing rod, broom, crate, satchel for the courier).
export function drawPerson(ctx, p, opts = {}) {
  const s = opts.scale || 1, bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(p.walkPhase) * 0.8;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(3, 20, 17, 6, 0, 0, 7); ctx.fill();
  const legSwing = p.moving ? Math.sin(p.walkPhase) * 9 : 0;
  ctx.strokeStyle = '#4a4038'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, 4 - bob); ctx.lineTo(-5 + legSwing * 0.6, 19); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 4 - bob); ctx.lineTo(5 - legSwing * 0.6, 19); ctx.stroke();
  ctx.fillStyle = p.shirt; ctx.beginPath(); ctx.roundRect(-13, -20 - bob, 26, 27, 9); ctx.fill(); // tunic
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-13, -8 - bob, 26, 5);                  // sash
  ctx.strokeStyle = p.skin; ctx.lineWidth = 6;
  const armSwing = p.moving ? Math.sin(p.walkPhase) * 8 : Math.sin(p.walkPhase * 2) * 2;
  ctx.beginPath(); ctx.moveTo(-13, -14 - bob); ctx.lineTo(-19, 2 - bob + armSwing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -14 - bob); ctx.lineTo(19, 2 - bob - armSwing * 0.5); ctx.stroke();
  ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -31 - bob, 11, 0, 7); ctx.fill();          // head
  ctx.fillStyle = '#2c2118'; ctx.beginPath(); ctx.arc(0, -35 - bob, 11, Math.PI, Math.PI * 2); ctx.fill(); // hair
  if (p.hat === 0) { ctx.fillStyle = '#e8c95a'; ctx.beginPath(); ctx.ellipse(0, -38 - bob, 19, 6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -40 - bob, 10, Math.PI, 0); ctx.fill(); }                        // straw hat
  if (p.hat === 1) { ctx.fillStyle = '#c93a2e'; ctx.beginPath(); ctx.arc(0, -37 - bob, 11, Math.PI, 0); ctx.fill();
    ctx.fillRect(2, -39 - bob, 15, 4); }                                                          // cap
  if (p.hat === 2) { ctx.fillStyle = '#2e8fb5'; ctx.beginPath(); ctx.arc(0, -38 - bob, 12, Math.PI, 0); ctx.fill(); } // headscarf
  if (opts.courier) { // the player's mail satchel + cap + scarf, unmistakable
    ctx.fillStyle = '#8a5a2e'; ctx.beginPath(); ctx.roundRect(8, -12 - bob, 17, 20, 4); ctx.fill();
    ctx.fillStyle = '#f6ecd8'; ctx.fillRect(11, -17 - bob, 11, 8);
    ctx.strokeStyle = '#c93a2e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-6, -22 - bob); ctx.quadraticCurveTo(-20 - (p.moving ? 7 : 0), -14 - bob, -24 - (p.moving ? 10 : 0), -4 - bob); ctx.stroke();
    ctx.fillStyle = '#14666e'; ctx.beginPath(); ctx.arc(0, -38 - bob, 12, Math.PI, 0); ctx.fill();
    ctx.fillRect(0, -40 - bob, 17, 5);
  }
  if (p.state === 'fish') { ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(16, -6 - bob); ctx.lineTo(52, -42 - bob); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(52, -42 - bob); ctx.lineTo(58, 6); ctx.stroke();
    ctx.fillStyle = '#e84a3a'; ctx.beginPath(); ctx.arc(58, 8, 4, 0, 7); ctx.fill(); }
  if (p.state === 'sweep') { ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, -10 - bob); ctx.lineTo(30, 16); ctx.stroke();
    ctx.fillStyle = '#d9b96a'; ctx.beginPath(); ctx.moveTo(22, 20); ctx.lineTo(40, 20); ctx.lineTo(32, 8); ctx.closePath(); ctx.fill(); }
  if (p.state === 'carry') { ctx.fillStyle = '#b0824f'; ctx.fillRect(-16, -34 - bob, 32, 26);
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 3; ctx.strokeRect(-16, -34 - bob, 32, 26); }
  ctx.restore();
  if (opts.label) {
    ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(opts.label).width + 18;
    ctx.fillStyle = 'rgba(16,34,40,0.66)'; ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 86, w, 27, 13); ctx.fill();
    ctx.fillStyle = '#fff6e0'; ctx.fillText(opts.label, p.x, p.y - 66);
  }
  if (p.questMark) { // bouncing ! / ? over quest givers
    const by = p.y - 104 + Math.sin(performance.now() / 260) * 5;
    ctx.fillStyle = p.questMark === '!' ? '#ffd75e' : '#7ad8f2';
    ctx.beginPath(); ctx.arc(p.x, by, 16, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7a5a1e'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4a3410'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(p.questMark, p.x, by + 8);
  }
  if (p.state === 'chat' && !opts.courier) { // speech bubble
    ctx.fillStyle = 'rgba(255,252,244,0.92)'; ctx.beginPath(); ctx.roundRect(p.x + 14, p.y - 88, 44, 26, 12); ctx.fill();
    ctx.fillStyle = '#8a7a5a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.x + 26 + i * 11, p.y - 75, 3.4, 0, 7); ctx.fill(); }
  }
}
