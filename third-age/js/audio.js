// 소리: 효과음과 배경음악을 모두 Web Audio로 합성한다. 파일은 없다.
const KEY = 'ta-settings';
let set = { sfx: true, music: true };
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* 처음 */ }

let ctx = null, master, sfxBus, musicBus, noiseBuf;
let want = null, playing = null, timer = null, nextT = 0, step = 0, voices = [];

function init() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = set.sfx ? 0.7 : 0; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = set.music ? 0.32 : 0; musicBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
// 브라우저는 사람이 화면을 누른 뒤에야 소리를 낸다
const unlock = () => { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); if (want && playing !== want) start(want); };
if (globalThis.addEventListener) for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock, { passive: true });
const ready = () => ctx && ctx.state === 'running';

export const settings = () => ({ ...set });
export function toggle(k) {
  set[k] = !set[k];
  try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* 저장 실패 */ }
  if (ctx) {
    const bus = k === 'sfx' ? sfxBus : musicBus;
    bus.gain.setTargetAtTime(set[k] ? (k === 'sfx' ? 0.7 : 0.32) : 0, ctx.currentTime, 0.1);
  }
  if (k === 'music' && set.music && want) start(want);
  return set[k];
}

// 작은 부품 -----------------------------------------------------------
function env(g, t, a, peak, dec, sus = 0, rel = 0.05, len = 0) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  if (len) { g.gain.setTargetAtTime(Math.max(0.0001, sus), t + a, dec); g.gain.setTargetAtTime(0.0001, t + len, rel); }
  else g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
function osc(type, f, t, dur, peak, bus, { a = 0.005, f2, filter } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  let node = o;
  if (filter) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; o.connect(fl); node = fl; }
  node.connect(g); g.connect(bus);
  env(g, t, a, peak, dur);
  o.start(t); o.stop(t + a + dur + 0.05);
  return o;
}
function noise(t, dur, peak, bus, type = 'bandpass', freq = 1000, q = 1, a = 0.003) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); f.connect(g); g.connect(bus);
  env(g, t, a, peak, dur);
  s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
}

// 효과음 -------------------------------------------------------------
const SFX = {
  flip: t => { noise(t, 0.09, 0.35, sfxBus, 'highpass', 2500, 0.7); osc('triangle', 520, t, 0.06, 0.08, sfxBus, { f2: 820 }); },
  sword: t => {
    noise(t, 0.12, 0.45, sfxBus, 'bandpass', 3200, 2);
    osc('square', 1900 + Math.random() * 400, t, 0.18, 0.05, sfxBus, { f2: 1500, filter: 5000 });
    osc('sine', 2900, t + 0.01, 0.35, 0.04, sfxBus);
  },
  drum: t => { osc('sine', 120, t, 0.45, 0.9, sfxBus, { f2: 45 }); noise(t, 0.12, 0.25, sfxBus, 'lowpass', 600, 0.5); },
  shout: t => {
    for (let i = 0; i < 4; i++) noise(t + i * 0.04, 0.9, 0.18, sfxBus, 'bandpass', 500 + i * 280, 4, 0.15);
    for (const f of [150, 190, 230]) osc('sawtooth', f, t, 0.9, 0.05, sfxBus, { a: 0.12, f2: f * 0.85, filter: 1200 });
  },
  coin: t => { osc('sine', 1320, t, 0.12, 0.25, sfxBus); osc('sine', 1760, t + 0.07, 0.35, 0.22, sfxBus); osc('triangle', 2640, t + 0.07, 0.2, 0.05, sfxBus); },
  bell: t => { for (const [m, v, d] of [[1, 0.3, 2.6], [2.01, 0.12, 1.8], [2.76, 0.09, 1.4], [5.4, 0.04, 0.8]]) osc('sine', 392 * m, t, d, v, sfxBus, { a: 0.004 }); },
};
let last = {};
export function sfx(name) {
  if (!set.sfx || !ready() || !SFX[name]) return;
  const now = ctx.currentTime;
  if (now - (last[name] || 0) < 0.06) return; // 너무 잦으면 건너뛴다
  last[name] = now;
  SFX[name](now + 0.01);
}

// 배경음악 3곡 ----------------------------------------------------------
// 음 이름 → 주파수
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  // 지도: 느린 현악풍 화음 (D단조)
  map: { beat: 4.0, run(t, i) {
    const prog = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]];
    const ch = prog[i % 4];
    for (const n of ch) pad(t, N(n), this.beat * 1.05, 0.05, 'sawtooth', 900);
    if (i % 2 === 0) { const mel = [74, 72, 69, 77, 76, 74, 72, 69][(i / 2) % 8 | 0]; pad(t + this.beat * 0.5, N(mel), this.beat * 0.9, 0.035, 'triangle', 2200); }
  } },
  // 전투: 북과 금관풍 (100bpm, 한 마디씩)
  battle: { beat: 2.4, run(t, i) {
    const q = this.beat / 4;
    for (let k = 0; k < 4; k++) { osc('sine', 110, t + k * q, 0.35, k % 2 ? 0.35 : 0.6, musicBus, { f2: 45 }); }
    noise(t + q * 1.5, 0.08, 0.12, musicBus, 'highpass', 3000, 0.5);
    noise(t + q * 3.5, 0.08, 0.12, musicBus, 'highpass', 3000, 0.5);
    const riff = [[50, 53, 57], [50, 53, 58], [48, 52, 55], [45, 49, 52]][i % 4];
    for (const n of riff) brass(t, N(n), q * 1.6, 0.06);
    if (i % 2) brass(t + q * 2, N(riff[2] + 12), q * 1.8, 0.05);
  } },
  // 사건: 합창풍 패드 (A단조)
  event: { beat: 5.0, run(t, i) {
    const prog = [[57, 64, 69, 72], [53, 60, 65, 69], [48, 55, 64, 67], [55, 62, 67, 71]];
    for (const n of prog[i % 4]) choir(t, N(n), this.beat * 1.1, 0.045);
  } },
};
function pad(t, f, dur, v, type, cut) {
  for (const det of [-6, 6]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f; o.detune.value = det;
    fl.type = 'lowpass'; fl.frequency.value = cut;
    o.connect(fl); fl.connect(g); g.connect(musicBus);
    env(g, t, dur * 0.35, v, dur * 0.25, v * 0.8, dur * 0.2, dur * 0.8);
    o.start(t); o.stop(t + dur * 1.6); voices.push(o);
  }
}
function brass(t, f, dur, v) {
  const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = f;
  fl.type = 'lowpass'; fl.frequency.setValueAtTime(400, t); fl.frequency.linearRampToValueAtTime(1800, t + 0.08); fl.frequency.linearRampToValueAtTime(900, t + dur);
  o.connect(fl); fl.connect(g); g.connect(musicBus);
  env(g, t, 0.04, v, 0.2, v * 0.7, 0.08, dur);
  o.start(t); o.stop(t + dur + 0.4); voices.push(o);
}
function choir(t, f, dur, v) {
  for (const [type, det] of [['triangle', -8], ['sine', 7], ['triangle', 0]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = det;
    lfo.frequency.value = 5 + Math.random(); lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune);
    fl.type = 'bandpass'; fl.frequency.value = 900; fl.Q.value = 0.6;
    o.connect(fl); fl.connect(g); g.connect(musicBus);
    env(g, t, dur * 0.4, v, dur * 0.3, v * 0.8, dur * 0.25, dur * 0.85);
    o.start(t); lfo.start(t); o.stop(t + dur * 1.7); lfo.stop(t + dur * 1.7); voices.push(o, lfo);
  }
}

function start(name) {
  stop();
  if (!set.music || !ready() || !SONGS[name]) return;
  playing = name; step = 0; nextT = ctx.currentTime + 0.1;
  const song = SONGS[name];
  timer = setInterval(() => {
    voices = voices.filter(v => { try { return v.context && true; } catch { return false; } }).slice(-200);
    while (nextT < ctx.currentTime + 1.2) { song.run(nextT, step++); nextT += song.beat; }
  }, 250);
}
function stop() {
  clearInterval(timer); timer = null; playing = null;
  if (!ctx) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  for (const v of voices) { try { v.stop(now + 0.6); } catch { /* 이미 멈춤 */ } }
  voices = [];
  if (set.music) { musicBus.gain.setValueAtTime(0.0001, now); musicBus.gain.exponentialRampToValueAtTime(0.32, now + 0.8); }
}

// 곡을 바꾼다 (같은 곡이면 그대로)
export function music(name) {
  want = name;
  if (playing === name) return;
  if (ready()) start(name);
}
