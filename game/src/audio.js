// Procedural WebAudio: a slow island marimba loop, sea wash, and little
// blips for pickups, quest fanfares, engine hum and splashes. No audio files,
// starts on first key/click (browser policy), M or the speaker button mutes.
let ctx = null, master = null, muted = false, chordTimer = 0, step = 0;
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3]; // C major pentatonic-ish
const MELODY = [4, 5, 4, 2, 3, 4, 1, 2, 4, 5, 7, 5, 4, 3, 2, 1];

export function ensureAudio() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // wait for a real gesture
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    // gentle sea wash: filtered noise, slowly breathing
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    const wash = ctx.createGain(); wash.gain.value = 0.035;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain); lfoGain.connect(wash.gain);
    noise.connect(filt); filt.connect(wash); wash.connect(master); noise.start(); lfo.start();
  } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.16, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.05);
}
export function updateMusic(dt, night) {
  if (!ctx || muted) return;
  chordTimer -= dt;
  if (chordTimer <= 0) {
    chordTimer = night > 0.5 ? 0.62 : 0.46;
    tone(SCALE[MELODY[step % MELODY.length]], 1.1, 'triangle', 0.10);          // marimba lead
    if (step % 4 === 0) tone(SCALE[0] / 2, 2.2, 'sine', 0.10);                 // warm bass
    if (step % 8 === 4) tone(SCALE[3], 1.6, 'sine', 0.05);
    step++;
  }
}
export const sfxPickup = () => { tone(880, 0.16, 'sine', 0.16); tone(1318, 0.22, 'sine', 0.13, 0.07); };
export const sfxCoin = () => { tone(1568, 0.12, 'square', 0.06); tone(2093, 0.2, 'square', 0.05, 0.06); };
export const sfxQuest = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, i * 0.11));
export const sfxTalk = () => tone(620, 0.09, 'sine', 0.08);
export const sfxSplash = () => tone(240, 0.3, 'sine', 0.10);
export const sfxHorn = () => { tone(370, 0.28, 'sawtooth', 0.07); tone(466, 0.28, 'sawtooth', 0.06); };
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;
