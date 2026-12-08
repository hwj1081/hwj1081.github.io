// 연출과 효과음 (효과음은 Web Audio로 직접 만든다)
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
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.1, at: i * 0.18 })); },
  tap() { tone(880, 0.04, { vol: 0.04 }); },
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
