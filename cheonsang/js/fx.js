// 연출과 효과음 (효과음은 Web Audio로 직접 만든다. 전투 승리만 음원 파일 assets/sfx/win.mp3)
import { AB } from './env.js';
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('cheonsang.mute') === '1'; } catch (e) { /* */ }

export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('cheonsang.mute', v ? '1' : '0'); } catch (e) { /* */ } }

// 효과음과 배경음이 함께 쓰는 오디오 장치
export function audioCtx() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch (e) { return null; }
}
function ac() { return muted ? null : audioCtx(); }

// 짧은 음원 효과음: 처음 한 번 받아 두고 되풀이해 쓴다. 트는 동안 배경음을 줄인다(music.js가 'cheonsang-duck'을 듣는다)
const STING_VOL = 0.8, stings = {};
function playSting(name, sec, fallback) {
  if (muted) return;
  const a = audioCtx();
  let el = stings[name];
  if (el === false) { fallback(); return; }
  if (!el) {
    el = stings[name] = new Audio(`${AB}sfx/${name}.mp3`); el.preload = 'auto';
    el.onerror = () => { stings[name] = false; };
    if (a) { try { const g = a.createGain(); g.gain.value = STING_VOL; a.createMediaElementSource(el).connect(g).connect(a.destination); } catch (e) { el.volume = STING_VOL; } } else el.volume = STING_VOL;
  }
  try { el.currentTime = 0; } catch (e) { /* */ }
  el.play().then(() => dispatchEvent(new CustomEvent('cheonsang-duck', { detail: sec }))).catch(() => fallback());
}

function tone(freq, dur, { type = 'sine', vol = 0.15, at = 0, slide = 0 } = {}) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, at = 0, freq = 1200) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + at;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}

export const sfx = {
  coin() { tone(1320, 0.08, { type: 'square', vol: 0.05 }); tone(1980, 0.18, { type: 'square', vol: 0.05, at: 0.06 }); },
  bigcoin() { for (let i = 0; i < 8; i++) tone(1200 + Math.random() * 1200, 0.12, { type: 'square', vol: 0.035, at: i * 0.07 }); tone(523, 0.5, { vol: 0.12, at: 0.1 }); tone(784, 0.6, { vol: 0.1, at: 0.25 }); tone(1046, 0.8, { vol: 0.1, at: 0.4 }); },
  hit() { noise(0.08, 0.18, 0, 900); },
  crit() { noise(0.12, 0.25, 0, 500); tone(180, 0.15, { type: 'sawtooth', vol: 0.06, slide: -100 }); },
  skill() { tone(392, 0.25, { type: 'triangle', vol: 0.12 }); tone(587, 0.35, { type: 'triangle', vol: 0.12, at: 0.08 }); noise(0.3, 0.12, 0.05, 2400); },
  heal() { tone(660, 0.2, { vol: 0.08 }); tone(990, 0.3, { vol: 0.08, at: 0.1 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.12, at: i * 0.12 })); },
  victory() { playSting('win', 5.2, () => sfx.win()); },   // 2027-01-01 전투 승리: 국악 팡파르 (파일이 없거나 못 틀면 합성음)
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.1, at: i * 0.18 })); },
  tap() { tone(880, 0.04, { vol: 0.04 }); },
  levelup() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.11, at: i * 0.09 })); tone(1568, 0.9, { type: 'sine', vol: 0.08, at: 0.5 }); },
  // 필살기 갈래마다 다른 소리
  theme(t) {
    const T = {
      fire()    { noise(0.6, 0.22, 0, 300); noise(0.4, 0.12, 0.1, 1400); tone(120, 0.5, { type: 'sawtooth', vol: 0.05, slide: -60 }); },
      thunder() { noise(0.08, 0.35, 0, 3000); noise(0.7, 0.25, 0.05, 160); tone(70, 0.8, { type: 'square', vol: 0.06, slide: -30 }); },
      arrow()   { for (let i = 0; i < 6; i++) noise(0.07, 0.12, i * 0.06, 3200 - i * 200); },
      gun()     { for (let i = 0; i < 3; i++) { noise(0.18, 0.3, i * 0.09, 600); tone(90, 0.2, { type: 'square', vol: 0.05, at: i * 0.09, slide: -40 }); } },
      water()   { noise(0.9, 0.2, 0, 500); noise(0.6, 0.1, 0.2, 1800); },
      wind()    { noise(0.9, 0.16, 0, 2400); noise(0.7, 0.1, 0.15, 900); },
      blade()   { noise(0.12, 0.25, 0, 5000); tone(1800, 0.35, { type: 'sine', vol: 0.06, slide: -900 }); },
      charge()  { for (let i = 0; i < 4; i++) noise(0.1, 0.18, i * 0.08, 250); tone(160, 0.4, { type: 'sawtooth', vol: 0.05, slide: 80 }); },
      beast()   { tone(140, 0.5, { type: 'sawtooth', vol: 0.09, slide: -70 }); noise(0.3, 0.15, 0.05, 700); },
      dark()    { tone(220, 0.9, { type: 'sine', vol: 0.08, slide: -110 }); tone(233, 0.9, { type: 'sine', vol: 0.06, slide: -120 }); },
      earth()   { tone(60, 0.7, { type: 'sine', vol: 0.3, slide: -25 }); noise(0.5, 0.25, 0, 120); },
      heal()    { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, { vol: 0.07, at: i * 0.07 })); },
      guard()   { tone(330, 0.6, { type: 'triangle', vol: 0.1 }); tone(495, 0.6, { type: 'triangle', vol: 0.07, at: 0.05 }); noise(0.2, 0.08, 0, 4000); },
    }[t];
    tone(392, 0.2, { type: 'triangle', vol: 0.08 });
    (T || this.skill)();
  },
  gong() { tone(110, 1.6, { type: 'sine', vol: 0.25, slide: -20 }); tone(220, 1.2, { type: 'triangle', vol: 0.08 }); },
};

const fxEl = () => document.getElementById('fx');

export function coinShower(n = 36) {
  const el = fxEl();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'coin';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.animationDuration = (1.2 + Math.random() * 1.4) + 's';
    c.style.animationDelay = Math.random() * 0.6 + 's';
    const sz = 18 + Math.random() * 14; c.style.width = c.style.height = sz + 'px';
    el.appendChild(c);
    setTimeout(() => c.remove(), 3400);
  }
}

export function bigText(text, sub = '') {
  const el = fxEl();
  const f = document.createElement('div'); f.className = 'flash'; el.appendChild(f);
  const b = document.createElement('div'); b.className = 'big';
  b.textContent = text;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
  el.appendChild(b);
  setTimeout(() => { f.remove(); b.remove(); }, 1900);
}

export function jackpot(profit) {
  sfx.bigcoin(); coinShower(); bigText('대박!', `+${profit.toLocaleString()}냥`);
}

// v0.20 레벨 업: 금빛 빛줄기 + 큰 글씨
// 2026-12-22 cards: 레벨이 오른 장수 카드(HTML)를 큰 글씨 아래에 함께 띄운다
export function levelUpFx(text, sub, cards = '') {
  const el = fxEl();
  const r = document.createElement('div'); r.className = 'lvrays'; el.appendChild(r);
  sfx.levelup(); bigText(text, sub);
  let c = null;
  if (cards) { c = document.createElement('div'); c.className = 'lvcards'; c.innerHTML = cards; el.appendChild(c); }
  setTimeout(() => { r.remove(); c?.remove(); }, cards ? 2400 : 2000);
}

// v0.32 관직 승진: 붉은 관인이 내려찍힌다
export function rankUpFx(rank) {
  const el = fxEl(); if (!el) return;
  const d = document.createElement('div'); d.className = 'rankseal';
  d.innerHTML = `<b>陞</b><small>${String(rank).replace(/[<>&]/g, '')}</small>`;
  el.appendChild(d); sfx.gong(); setTimeout(() => sfx.levelup(), 250);
  setTimeout(() => d.remove(), 1900);
}
// v0.32 업적: 위에서 금빛 띠가 내려왔다 올라간다
export function achFx(name, sub) {
  const el = fxEl(); if (!el) return;
  const d = document.createElement('div'); d.className = 'achband';
  const e = v => String(v).replace(/[<>&]/g, '');
  d.innerHTML = `<i>業</i><span><b>${e(name)}</b><small>${e(sub || '')}</small></span>`;
  el.appendChild(d); setTimeout(() => d.remove(), 3000);
}

// v0.33 빗소리: 비·태풍인 도시에서 아주 작게 깔린다 (소리 끄기를 따른다)
let rainNode = null, rainGain = null, rainWant = 0;
export function rainAmb(level) {   // 0 끔, 1 비, 2 태풍
  rainWant = muted ? 0 : level;
  const a = rainWant ? audioCtx() : ctx; if (!a) return;
  if (rainWant && !rainNode) {
    const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    rainNode = a.createBufferSource(); rainNode.buffer = buf; rainNode.loop = true;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    rainGain = a.createGain(); rainGain.gain.value = 0;
    rainNode.connect(f).connect(rainGain).connect(a.destination); rainNode.start();
  }
  if (rainGain) rainGain.gain.setTargetAtTime(rainWant === 2 ? 0.05 : rainWant ? 0.025 : 0, a.currentTime, 0.8);
}
