// 소리: 효과음과 배경음악을 모두 Web Audio로 합성한다. 파일은 없다.
// 배경음악은 js/songs.js 의 악보를 악기(호른, 현, 합창, 피리, 바이올린, 하프, 북)로 연주하고 잔향을 입힌다.
import { SONGS, FACTION_SONG } from './songs.js';

const KEY = 'ta-settings';
let set = { sfx: true, music: true };
try { Object.assign(set, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* 처음 */ }
const MUSIC_VOL = 0.42, SFX_VOL = 0.7;

let ctx = null, master, sfxBus, musicBus, noiseBuf;
let want = null, playing = null, timer = null, nextT = 0, bar = 0, voices = [];

// 소리 길(버스)을 만든다: 음악·효과음 → (잔향) → 압축기 → 스피커
function build(c) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
  comp.connect(c.destination);
  const m = c.createGain(); m.gain.value = 0.85; m.connect(comp);
  // 잔향: 지수로 줄어드는 잡음을 임펄스로 쓴다 (큰 석조 홀 느낌)
  const len = Math.floor(c.sampleRate * 3.2), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = lp * Math.pow(1 - i / len, 3.2); }
  }
  const verb = c.createConvolver(); verb.buffer = ir;
  const wet = c.createGain(); wet.gain.value = 0.55; verb.connect(wet); wet.connect(m);
  const mb = c.createGain(), sb = c.createGain();
  const mDry = c.createGain(); mDry.gain.value = 0.8; mb.connect(mDry); mDry.connect(m);
  const mSend = c.createGain(); mSend.gain.value = 0.5; mb.connect(mSend); mSend.connect(verb);
  sb.connect(m);
  const sSend = c.createGain(); sSend.gain.value = 0.12; sb.connect(sSend); sSend.connect(verb);
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return { master: m, musicBus: mb, sfxBus: sb, noiseBuf: nb };
}

function init() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  ({ master, musicBus, sfxBus, noiseBuf } = build(ctx));
  sfxBus.gain.value = set.sfx ? SFX_VOL : 0;
  musicBus.gain.value = set.music ? MUSIC_VOL : 0;
  return ctx;
}
// 브라우저는 사람이 화면을 누른 뒤에야 소리를 낸다
const unlock = () => { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); if (want && playing !== resolve(want)) start(resolve(want)); };
if (globalThis.addEventListener) for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock, { passive: true });
const ready = () => ctx && ctx.state === 'running';

export const settings = () => ({ ...set });
export function toggle(k) {
  set[k] = !set[k];
  try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* 저장 실패 */ }
  if (ctx) {
    const bus = k === 'sfx' ? sfxBus : musicBus;
    bus.gain.setTargetAtTime(set[k] ? (k === 'sfx' ? SFX_VOL : MUSIC_VOL) : 0, ctx.currentTime, 0.1);
  }
  if (k === 'music' && set.music && want) start(resolve(want));
  return set[k];
}

// 작은 부품 -----------------------------------------------------------
function env(g, t, a, peak, dec, sus = 0, rel = 0.05, len = 0) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  if (len) { g.gain.setTargetAtTime(Math.max(0.0001, sus), t + a, dec); g.gain.setTargetAtTime(0.0001, t + len, rel); }
  else g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
function keep(node, end) { voices.push({ node, end }); }
function osc(type, f, t, dur, peak, bus, { a = 0.005, f2, filter } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  let node = o;
  if (filter) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; o.connect(fl); node = fl; }
  node.connect(g); g.connect(bus);
  env(g, t, a, peak, dur);
  o.start(t); o.stop(t + a + dur + 0.05);
  if (bus === musicBus) keep(o, t + a + dur + 0.05);
  return o;
}
function noise(t, dur, peak, bus, type = 'bandpass', freq = 1000, q = 1, a = 0.003) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); f.connect(g); g.connect(bus);
  env(g, t, a, peak, dur);
  s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
  if (bus === musicBus) keep(s, t + a + dur + 0.05);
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
  // 기술을 쓸 때: 쇳소리 섞인 솟구침
  skill: t => {
    noise(t, 0.5, 0.3, sfxBus, 'bandpass', 1200, 0.8, 0.2);
    osc('sawtooth', 220, t, 0.5, 0.08, sfxBus, { a: 0.2, f2: 880, filter: 2500 });
    for (const [m, v] of [[1, 0.12], [1.5, 0.08], [2, 0.06]]) osc('sine', 660 * m, t + 0.35, 1.2, v, sfxBus);
  },
  // 성이 무너질 때: 깊은 쿵과 돌 무너지는 소리
  fall: t => {
    osc('sine', 70, t, 1.4, 1, sfxBus, { f2: 30 });
    for (let i = 0; i < 6; i++) noise(t + i * 0.09 + Math.random() * 0.05, 0.35, 0.3, sfxBus, 'lowpass', 500 + Math.random() * 600, 0.7);
  },
  // 승리의 나팔
  fanfare: t => { [[62, 0, 0.3], [69, 0.3, 0.3], [74, 0.6, 1.2]].forEach(([n, d, l]) => { for (const det of [-5, 5]) { const o = osc('sawtooth', N(n), t + d, l, 0.07, sfxBus, { a: 0.03, filter: 1800 }); o.detune.value = det; } }); },
  whoosh: t => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.3); s.connect(f); f.connect(g); g.connect(sfxBus); env(g, t, 0.12, 0.35, 0.25); s.start(t); s.stop(t + 0.5); },
};
let last = {};
export function sfx(name) {
  if (!set.sfx || !ready() || !SFX[name]) return;
  const now = ctx.currentTime;
  if (now - (last[name] || 0) < 0.06) return; // 너무 잦으면 건너뛴다
  last[name] = now;
  SFX[name](now + 0.01);
}

// 악기 ----------------------------------------------------------------
const N = n => 440 * Math.pow(2, (n - 69) / 12);
// 떨림(비브라토)을 소리에 건다
function vib(o, t, rate, cents, delay = 0.25, end = t + 4) {
  const l = ctx.createOscillator(), g = ctx.createGain();
  l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cents, t + delay + 0.2);
  l.connect(g); g.connect(o.detune); l.start(t); l.stop(end); keep(l, end);
}
function voice(t, dur, v, a, rel, chain) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.setTargetAtTime(v * 0.85, t + a, dur * 0.5);
  g.gain.setTargetAtTime(0.0001, t + dur, rel);
  chain(g); g.connect(musicBus);
  return t + dur + rel * 5;
}
const INST = {
  // 현악 합주: 어긋나게 맞춘 톱니파 셋을 부드럽게 거른다
  strings(t, f, dur, v) {
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = Math.min(2600, 900 + f * 2); fl.Q.value = 0.4;
    const end = voice(t, dur, v, Math.min(0.6, dur * 0.35), 0.5, g => fl.connect(g));
    for (const det of [-9, 0, 8]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(fl); vib(o, t, 4.5 + Math.random(), 5, 0.4, end); o.start(t); o.stop(end); keep(o, end); }
  },
  cello(t, f, dur, v) { INST.fiddle(t, f, dur, v * 1.2, 1300); },
  fiddle(t, f, dur, v, cut = 3200) {
    const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 1500; bp.gain.value = 6;
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut;
    bp.connect(fl);
    const end = voice(t, dur * 0.95, v, 0.05, 0.12, g => fl.connect(g));
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(bp);
    vib(o, t, 6, 16, 0.18, end); o.start(t); o.stop(end); keep(o, end);
  },
  // 호른: 둥근 금관. 처음에 밝아졌다 가라앉는다
  horn(t, f, dur, v) {
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 1.2;
    fl.frequency.setValueAtTime(350, t); fl.frequency.linearRampToValueAtTime(1500, t + 0.12); fl.frequency.setTargetAtTime(950, t + 0.12, 0.3);
    const end = voice(t, dur * 0.97, v, 0.07, 0.18, g => fl.connect(g));
    for (const [type, det, k] of [['sawtooth', -4, 1], ['sawtooth', 5, 1], ['triangle', 0, 1.5]]) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; og.gain.value = k;
      o.connect(og); og.connect(fl); vib(o, t, 5, 6, 0.35, end); o.start(t); o.stop(end); keep(o, end);
    }
  },
  // 합창: 성대(톱니파)를 모음의 공명(포먼트) 두 개로 거른다
  choir(t, f, dur, v, vowel = 'a') {
    const F = vowel === 'o' ? [[450, 1], [800, 0.5], [2830, 0.08]] : [[730, 1], [1090, 0.6], [2440, 0.1]];
    const sum = ctx.createGain(); sum.gain.value = 3.2;
    const end = voice(t, dur, v, Math.min(0.5, dur * 0.3), 0.45, g => sum.connect(g));
    const fs = F.map(([fr, k]) => { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = 5; bg.gain.value = k; b.connect(bg); bg.connect(sum); return b; });
    for (const det of [-11, 0, 10]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      for (const b of fs) o.connect(b);
      vib(o, t, 5 + Math.random() * 0.8, 14, 0.3, end); o.start(t); o.stop(end); keep(o, end);
    }
  },
  // 나무 피리(틴 휘슬): 맑은 사인파에 숨소리, 앞꾸밈음처럼 살짝 미끄러져 들어간다
  whistle(t, f, dur, v) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), gg = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
    o2.type = 'sine'; o2.frequency.value = f * 2; gg.gain.value = 0.12; o2.connect(gg);
    const out = voice(t, dur * 0.92, v, 0.03, 0.08, g => { o.connect(g); gg.connect(g); });
    vib(o, t, 5.6, 14, 0.3, out);
    o.start(t); o.stop(out); o2.start(t); o2.stop(out); keep(o, out); keep(o2, out);
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    s.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
    env(ng, t, 0.02, v * 0.25, 0.12); s.connect(bp); bp.connect(ng); ng.connect(musicBus); s.start(t, Math.random()); s.stop(t + 0.2); keep(s, t + 0.2);
  },
  // 사막의 피리(두둑 비슷): 좁은 공명과 깊은 떨림, 아래에서 꺾어 올라간다
  reed(t, f, dur, v) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.max(600, f * 2.2); bp.Q.value = 1.6;
    const end = voice(t, dur * 0.95, v * 1.6, 0.06, 0.12, g => bp.connect(g));
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    o.connect(bp); vib(o, t, 6.2, 24, 0.25, end); o.start(t); o.stop(end); keep(o, end);
  },
  // 하프: 튕기고 길게 울린다
  harp(t, f, dur, v) {
    for (const [m, k, d] of [[1, 1, 2.2], [2, 0.35, 0.9], [3, 0.12, 0.5]]) osc(m === 1 ? 'triangle' : 'sine', f * m, t, d, v * k, musicBus, { a: 0.003 });
  },
  pluck(t, f, dur, v) { osc('triangle', f, t, 0.5, v, musicBus, { a: 0.002, filter: 1800 }); osc('sawtooth', f, t, 0.18, v * 0.3, musicBus, { a: 0.002, filter: 2400 }); },
  bass(t, f, dur, v) {
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 380;
    const end = voice(t, dur * 0.95, v, 0.03, 0.15, g => fl.connect(g));
    for (const type of ['sawtooth', 'triangle']) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(fl); o.start(t); o.stop(end); keep(o, end); }
  },
};
// 타악기
const timp = (t, f, v) => { osc('sine', f * 1.05, t, 1.1, v, musicBus, { f2: f, a: 0.004 }); osc('sine', f * 1.5, t, 0.4, v * 0.3, musicBus); noise(t, 0.08, v * 0.4, musicBus, 'lowpass', 400, 0.5); };
const boom = (t, v) => { osc('sine', 75, t, 0.55, v, musicBus, { f2: 38, a: 0.002 }); noise(t, 0.1, v * 0.5, musicBus, 'lowpass', 220, 0.6); };
const snare = (t, v) => { noise(t, 0.14, v, musicBus, 'bandpass', 1900, 0.9); osc('triangle', 190, t, 0.06, v * 0.4, musicBus); };
const anvil = (t, v) => { for (const [m, k, d] of [[1, 1, 0.7], [2.76, 0.6, 0.4], [5.4, 0.35, 0.25], [8.9, 0.2, 0.15]]) osc('sine', 1150 * m, t, d, v * k, musicBus, { a: 0.001 }); };
const hand = (t, v, hi) => { osc('sine', hi ? 330 : 160, t, hi ? 0.12 : 0.25, v, musicBus, { f2: hi ? 260 : 110, a: 0.002 }); noise(t, 0.04, v * 0.5, musicBus, 'bandpass', hi ? 2500 : 900, 1.2); };
const bell = (t, f, v) => { for (const [m, k, d] of [[1, 1, 3], [2.01, 0.4, 2], [2.76, 0.3, 1.5], [5.4, 0.12, 0.8]]) osc('sine', f * m, t, d, v * k, musicBus, { a: 0.003 }); };

const PERC = {
  timp(t, k, m, spb, L) { if (k % 4 === 3) { for (let i = 0; i < 6; i++) timp(t + (m - 1.5) * spb + i * spb / 4, 73.4, 0.05 + i * 0.03); } else if (k % 2 === 0) timp(t, 73.4, 0.12); },
  gallop(t, k, m, spb) { for (let b = 0; b < m; b++) { hand(t + b * spb, b === 0 ? 0.3 : 0.18); hand(t + (b + 0.66) * spb, 0.12, true); } },
  frame(t, k, m, spb) { for (let b = 0; b < m; b++) { hand(t + b * spb, b === 0 ? 0.25 : 0.12); if (b) hand(t + (b + 0.5) * spb, 0.08, true); } },
  hand(t, k, m, spb) { const pat = [[0, 0.3], [0.75, 0.12, 1], [1.5, 0.2], [2, 0.14, 1], [2.5, 0.12, 1], [3, 0.25], [3.5, 0.1, 1]]; for (const [b, v, hi] of pat) hand(t + b * spb, v, hi); },
  war(t, k, m, spb) { const hits = m === 5 ? [0, 1, 3] : [0, 1.5, 2]; hits.forEach(b => boom(t + b * spb, b === 0 ? 0.55 : 0.4)); if (m === 5) anvil(t + 2 * spb, 0.05); else snare(t + 3 * spb, 0.12); if (k % 4 === 3) for (let i = 0; i < 4; i++) snare(t + (m - 1 + i / 4) * spb, 0.06 + i * 0.03); },
  battle(t, k, m, spb) { for (let b = 0; b < m; b++) { timp(t + b * spb, b % 2 ? 98 : 73.4, b === 0 ? 0.22 : 0.12); snare(t + (b + 0.5) * spb, b % 2 ? 0.1 : 0.05); } if (k % 4 === 3) for (let i = 0; i < 8; i++) snare(t + (m - 2 + i / 4) * spb, 0.05 + i * 0.015); },
  anvil(t, k, m, spb) { if (k % 2 === 0) { anvil(t, 0.07); anvil(t + 2 * spb, 0.05); } boom(t, 0.25); },
};

// 악보 읽기 -----------------------------------------------------------
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) return null;
  return (+m[3] + 1) * 12 + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
function chord(name) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  const pc = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  const q = m[3];
  const ints = q.startsWith('dim') ? [0, 3, 6] : q.startsWith('sus') ? [0, 5, 7] : q.startsWith('m') ? [0, 3, 7] : [0, 4, 7];
  return { pc, ints };
}
// 노래 하나를 연주할 수 있게 푼다 (한 번만)
export function compile(song) {
  if (song._ev) return song;
  song._chords = song.prog.trim().split(/\s+/).map(chord);
  let beat = 0;
  song._ev = [];
  for (const tok of song.theme.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const [n, d] = tok.split(':'); const dur = +d;
    if (n !== '-') song._ev.push({ beat, m: midi(n), dur });
    beat += dur;
  }
  song._beats = beat;
  return song;
}

// 한 마디를 예약한다
function playBar(song, t, i) {
  const L = song._chords.length, k = i % L, part = song.parts[Math.floor(i / L) % song.parts.length];
  const m = song.meter, spb = 60 / song.bpm, bd = m * spb;
  const c = song._chords[k];
  const r = 48 + c.pc > 55 ? 36 + c.pc + 12 : 48 + c.pc; // 화음 뿌리는 C3~G3 근처
  const tones = [r, r + c.ints[1], r + c.ints[2], r + 12];
  if (part.pad) for (const n of tones.slice(part.pad === 'choir' ? 1 : 0)) {
    if (part.pad === 'choir') INST.choir(t, N(n + 12), bd * 1.02, 0.03, part.vowel);
    else INST.strings(t, N(n), bd * 1.02, 0.022);
  }
  const b = 36 + c.pc;
  if (part.bass === 'hold') INST.bass(t, N(b), bd, 0.06);
  else if (part.bass === 'pulse') for (let x = 0; x < m; x++) INST.bass(t + x * spb, N(x % 2 && m !== 3 ? b + 7 : b), spb * 0.8, x ? 0.04 : 0.06);
  else if (part.bass === 'ost') for (let x = 0; x < m * 2; x++) { const acc = [0, 3, 6, 8].includes(x); INST.bass(t + x * spb / 2, N(x === m * 2 - 1 ? b + 7 : b), spb * 0.42, acc ? 0.1 : 0.055); INST.fiddle(t + x * spb / 2, N(b + 24), spb * 0.4, acc ? 0.018 : 0.01, 1800); }
  if (part.arp === 'harp') { const at = [r + 12, r + 12 + c.ints[1], r + 12 + c.ints[2], r + 24]; const pat = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2]; for (let x = 0; x < m * 2; x++) INST.harp(t + x * spb / 2, N(at[pat[x % pat.length]]), spb, x === 0 ? 0.06 : 0.04); }
  if (part.arp === 'pluck') for (let x = 0; x < m; x++) { if (x === 0) INST.pluck(t, N(r), spb, 0.08); else for (let y = 1; y < 4; y++) INST.pluck(t + x * spb + y * 0.012, N(tones[y] + 12), spb, 0.035); }
  if (part.lead) {
    const from = k * m, to = from + m, oct = part.oct || 0;
    const lv = { horn: 0.055, choir: 0.06, whistle: 0.07, fiddle: 0.04, cello: 0.05, reed: 0.05, strings: 0.05 }[part.lead] || 0.05;
    for (const e of song._ev) if (e.beat >= from && e.beat < to && e.m) INST[part.lead](t + (e.beat - from) * spb, N(e.m + oct), e.dur * spb, lv, part.vowel);
  }
  if (part.perc && PERC[part.perc]) PERC[part.perc](t, k, m, spb, L);
  if (part.bell && k % 4 === 0) bell(t, N(r + 24), 0.04);
}

// 곡 고르기: 'map'·'battle'은 플레이하는 세력에 따라 바뀐다
let theme = { map: 'title', battle: 'battle' };
export function setMusicTheme(player, lord = null) {
  let m = FACTION_SONG[player];
  if (player === 'lord') m = lord?.race === 'hobbit' ? 'shire' : lord?.race === 'dwarf' ? 'dwarf' : lord?.path === 'shadow' ? 'shadow' : 'realm';
  if (!player) m = 'title';
  theme = { map: m || 'title', battle: m === 'shadow' || m === 'south' ? 'battleDark' : 'battle' };
  if (want) music(want);
}
const resolve = n => n === 'map' ? theme.map : n === 'battle' ? theme.battle : n;

function start(name) {
  stop();
  if (!set.music || !ready() || !SONGS[name]) return;
  const song = compile(SONGS[name]);
  playing = name; bar = 0; nextT = ctx.currentTime + 0.15;
  timer = setInterval(() => {
    const now = ctx.currentTime;
    voices = voices.filter(v => v.end > now);
    while (nextT < now + 1.5) { playBar(song, nextT, bar++); nextT += song.meter * 60 / song.bpm; }
  }, 300);
}
function stop() {
  clearInterval(timer); timer = null; playing = null;
  if (!ctx) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  for (const v of voices) { try { v.node.stop(now + 0.6); } catch { /* 이미 멈춤 */ } }
  voices = [];
  if (set.music) { musicBus.gain.setValueAtTime(0.0001, now); musicBus.gain.exponentialRampToValueAtTime(MUSIC_VOL, now + 1.2); }
}

// 곡을 바꾼다 (같은 곡이면 그대로)
export function music(name) {
  want = name;
  const n = resolve(name);
  if (playing === n) return;
  if (ready()) start(n);
}

// 시험용: 곡을 소리 없이 미리 만들어 본다 (OfflineAudioContext)
export async function renderSong(name, secs = 30) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const saved = { ctx, master, musicBus, sfxBus, noiseBuf, voices };
  ctx = new OAC(2, Math.floor(44100 * secs), 44100);
  ({ master, musicBus, sfxBus, noiseBuf } = build(ctx)); musicBus.gain.value = MUSIC_VOL; voices = [];
  try {
    const song = compile(SONGS[name]);
    let t = 0.1, i = 0;
    while (t < secs) { playBar(song, t, i++); t += song.meter * 60 / song.bpm; }
    return await ctx.startRendering();
  } finally { ({ ctx, master, musicBus, sfxBus, noiseBuf, voices } = saved); }
}
