// Vehicles: motorbikes and jeeps for the road ring, sailboats for the river
// and coast. Simple arcade physics — throttle, steering that bites with speed,
// dust on land, a wake on water — plus garage upgrades that really change them.
import { TOWNS } from './world-data.js';

export function parkVehicles() {
  const v = [];
  const spots = [
    ['jeep', TOWNS[0].x + 210, TOWNS[0].y + 90, -0.4, '#c9553e'],
    ['bike', TOWNS[0].x - 190, TOWNS[0].y + 130, 0.8, '#2e8fb5'],
    ['boat', 1180, 4240, 2.6, '#2e7fa8'],
    ['jeep', TOWNS[1].x + 230, TOWNS[1].y - 60, 0.2, '#5d9a4a'],
    ['bike', TOWNS[2].x - 220, TOWNS[2].y + 80, 1.4, '#e8a13a'],
    ['jeep', TOWNS[3].x - 240, TOWNS[3].y + 70, 3.0, '#d9a441'],
    ['bike', TOWNS[4].x + 210, TOWNS[4].y + 60, -1.2, '#8a5aa8'],
    ['jeep', TOWNS[5].x - 220, TOWNS[5].y + 90, 0.5, '#4a6d8c'],
    ['boat', 2930, 3350, 1.7, '#c9553e'],
    ['boat', 3120, 1500, -1.4, '#3d8a5a'],
  ];
  for (const [kind, x, y, angle, color] of spots)
    v.push({ kind, x, y, angle, color, speed: 0, wake: [], name: { jeep: 'Island Jeep', bike: 'Postie Motorbike', boat: 'Sail Courier' }[kind] });
  return v;
}

export const VEHICLE_STATS = {
  bike: { top: 520, accel: 420, turn: 2.6, label: 'Motorbike' },
  jeep: { top: 620, accel: 380, turn: 2.0, label: 'Jeep' },
  boat: { top: 480, accel: 260, turn: 1.5, label: 'Sailboat' },
};

// One physics step. `throttle` -1..1, `steer` -1..1, upgrades scale the top end.
export function driveVehicle(v, throttle, steer, dt, upgrades) {
  const st = VEHICLE_STATS[v.kind];
  const top = st.top * (1 + upgrades.engine * 0.16);
  v.speed += throttle * st.accel * dt;
  v.speed -= v.speed * (throttle === 0 ? 0.9 : 0.22) * dt;      // drag / coast-down
  v.speed = Math.max(-top * 0.38, Math.min(top, v.speed));
  if (Math.abs(v.speed) > 4)
    v.angle += steer * st.turn * dt * Math.sign(v.speed) * Math.min(1, Math.abs(v.speed) / 160);
  v.x += Math.cos(v.angle) * v.speed * dt;
  v.y += Math.sin(v.angle) * v.speed * dt;
  if (Math.abs(v.speed) > 60) { // dust puffs / wake foam trail
    v.wake.push({ x: v.x - Math.cos(v.angle) * 34, y: v.y - Math.sin(v.angle) * 34, life: 1, boat: v.kind === 'boat' });
    if (v.wake.length > 46) v.wake.shift();
  }
  for (const w of v.wake) w.life -= dt * 0.9;
  v.wake = v.wake.filter((w) => w.life > 0);
}

export function drawWake(ctx, v) {
  for (const w of v.wake) {
    ctx.fillStyle = w.boat ? `rgba(255,255,255,${0.5 * w.life})` : `rgba(214,192,150,${0.4 * w.life})`;
    ctx.beginPath(); ctx.arc(w.x, w.y, (w.boat ? 20 : 13) * (1.6 - w.life * 0.6), 0, 7); ctx.fill();
  }
}

export function drawVehicle(ctx, v, time, occupied) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(5, 9, v.kind === 'boat' ? 74 : 56, 26, 0, 0, 7); ctx.fill();
  if (v.kind === 'jeep') {
    ctx.fillStyle = '#22262c'; // wheels
    for (const [wx, wy] of [[-34, -30], [34, -30], [-34, 30], [34, 30]]) { ctx.beginPath(); ctx.roundRect(wx - 13, wy - 8, 26, 16, 6); ctx.fill(); }
    ctx.fillStyle = v.color; ctx.beginPath(); ctx.roundRect(-54, -30, 108, 60, 14); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.beginPath(); ctx.roundRect(-54, -30, 108, 20, 12); ctx.fill();
    ctx.fillStyle = '#2c3e4a'; ctx.beginPath(); ctx.roundRect(-16, -25, 40, 50, 8); ctx.fill();      // cabin glass
    ctx.fillStyle = 'rgba(180,225,245,0.75)'; ctx.beginPath(); ctx.roundRect(12, -22, 11, 44, 5); ctx.fill(); // windscreen
    ctx.fillStyle = '#f6ecd8'; ctx.fillRect(-50, -22, 26, 44);                                       // mail crates in the back
    ctx.strokeStyle = '#b0824f'; ctx.lineWidth = 3; ctx.strokeRect(-50, -22, 26, 44);
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(54, -19, 6, 0, 7); ctx.arc(54, 19, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#333'; ctx.fillRect(50, -30, 7, 60);
  } else if (v.kind === 'bike') {
    ctx.strokeStyle = '#22262c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.stroke();
    ctx.fillStyle = v.color; ctx.beginPath(); ctx.roundRect(-24, -10, 46, 20, 9); ctx.fill();
    ctx.fillStyle = '#2c2118'; ctx.beginPath(); ctx.roundRect(-26, -8, 22, 16, 7); ctx.fill();       // seat
    ctx.fillStyle = '#c9a441'; ctx.fillRect(-44, -14, 20, 28);                                       // delivery box
    ctx.strokeStyle = '#8a6a1e'; ctx.lineWidth = 3; ctx.strokeRect(-44, -14, 20, 28);
    ctx.strokeStyle = '#444'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(28, -15); ctx.lineTo(28, 15); ctx.stroke();                          // handlebar
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(34, 0, 5.5, 0, 7); ctx.fill();
  } else { // sailboat: hull, deck, mast, billowing sail, flag
    ctx.fillStyle = v.color; ctx.beginPath();
    ctx.moveTo(76, 0); ctx.quadraticCurveTo(40, 34, -58, 30); ctx.lineTo(-72, 0); ctx.quadraticCurveTo(-58, -30, 40, -34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8d9b8'; ctx.beginPath();
    ctx.moveTo(62, 0); ctx.quadraticCurveTo(34, 24, -50, 21); ctx.lineTo(-60, 0); ctx.quadraticCurveTo(-50, -21, 34, -24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -4); ctx.stroke();
    const billow = Math.sin(time * 2.2 + v.x * 0.01) * 9;
    ctx.fillStyle = '#fff8ec'; ctx.beginPath(); ctx.moveTo(10, -2); ctx.quadraticCurveTo(-26, -34 - billow, -58, -6); ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.moveTo(10, 2); ctx.quadraticCurveTo(-16, 26 + billow, -46, 6); ctx.lineTo(10, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c93a2e'; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(30, -2); ctx.lineTo(6, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b0824f'; ctx.fillRect(-52, -13, 26, 26);
  }
  ctx.restore();
  if (!occupied) { // floating label + prompt ring so vehicles read as usable
    ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center';
    const label = `${v.name} · E`;
    const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(16,34,40,0.66)'; ctx.beginPath(); ctx.roundRect(v.x - w / 2, v.y - 86, w, 27, 13); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(label, v.x, v.y - 66);
  }
}
