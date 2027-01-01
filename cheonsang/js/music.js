// 배경음. assets/bgm/<이름>.mp3 가 있으면 그 파일을 틀고(목록은 js/bgm-list.js),
import { AB } from './env.js';
// 없으면 오음계(평조) 국악풍 루프를 Web Audio로 그 자리에서 만들어 연주한다.
// 합성 곡: city(도시, 가야금풍 느린 가락), travel(이동, 세마치 장단), battle(전투, 빠른 북과 피리풍)
// 파일 곡 이름과 대신 쓸 곡 순서는 BGM.md 참고
import { audioCtx } from './fx.js';
import { BGM_FILES } from './bgm-list.js';

const KEY = 'cheonsang.bgm';
let on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* */ }

let master = null, wet = null, timer = null, cur = null, want = null, step = 0, nextT = 0, phrase = [];
const VOL = 0.45;

export const bgmOn = () => on;
export function setBgm(v) {
  on = v;
  try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* */ }
  if (!v) stop(); else if (want) play(want);
}

// 평조: 솔 라 도 레 미 (G A C D E), 기준음 G3
const SCALE = [0, 2, 5, 7, 9];
const hz = deg => {
  const o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5;
  return 196 * 2 ** ((SCALE[i] + 12 * o) / 12);
};

function setup(a) {
  if (master) return;
  master = a.createGain(); master.gain.value = 0;
  master.connect(a.destination);
  // 간단한 울림: 되먹임 지연 두 갈래
  wet = a.createGain(); wet.gain.value = 0.28;
  for (const [t, fb] of [[0.23, 0.35], [0.37, 0.3]]) {
    const d = a.createDelay(1), g = a.createGain(), lp = a.createBiquadFilter();
    d.delayTime.value = t; g.gain.value = fb; lp.type = 'lowpass'; lp.frequency.value = 2200;
    wet.connect(d); d.connect(lp).connect(g).connect(d); lp.connect(master);
  }
}

function out(a, node, dry = 1, rev = 1) {
  const g = a.createGain(); g.gain.value = dry;
  node.connect(g).connect(master);
  if (rev) { const r = a.createGain(); r.gain.value = rev; node.connect(r).connect(wet); }
}

// 가야금풍 뜯는 소리 + 농현(처음에 살짝 아래에서 올라옴)
function pluck(a, t, f, vol = 0.2, dur = 1.6) {
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = 'triangle'; o2.type = 'sine';
  o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
  o2.frequency.setValueAtTime(f * 2, t);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const g2 = a.createGain(); g2.gain.value = 0.25;
  o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g);
  out(a, g);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}

// 피리·대금풍 길게 부는 소리 (떨림 포함)
function blow(a, t, f, dur, vol = 0.07) {
  const o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.12);
  lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.6);
  lfo.connect(lg).connect(o.frequency);
  lp.type = 'lowpass'; lp.frequency.value = f * 3; lp.Q.value = 1.5;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.09);
  g.gain.setValueAtTime(vol, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp).connect(g); out(a, g, 1, 0.8);
  o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}

// 장구·북: 낮은 울림(쿵)과 채 소리(덕)
function drum(a, t, kind, vol = 0.5) {
  if (kind === 'kung' || kind === 'buk') {
    const o = a.createOscillator(), g = a.createGain();
    const f = kind === 'buk' ? 70 : 110;
    o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'buk' ? 0.5 : 0.35));
    o.connect(g); out(a, g, 1, 0.3); o.start(t); o.stop(t + 0.6);
  } else {
    const n = Math.floor(a.sampleRate * 0.06), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 2; g.gain.value = vol * 0.8;
    src.connect(f).connect(g); out(a, g, 1, 0.2); src.start(t);
  }
}

// 낮은 지속음(드론)
let drone = null;
function startDrone(a, f, vol) {
  stopDrone(a);
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 1.5 * 1.002;
  lp.type = 'lowpass'; lp.frequency.value = 400;
  const g2 = a.createGain(); g2.gain.value = 0.3;
  g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(vol, a.currentTime + 3);
  o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g); out(a, g, 1, 0.4);
  o.start(); o2.start();
  drone = { o, o2, g };
}
function stopDrone(a) {
  if (!drone) return;
  const { o, o2, g } = drone, t = a.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
  o.stop(t + 1.1); o2.stop(t + 1.1); drone = null;
}

// 가락 만들기: 오음계 안에서 이웃 음으로 걷다가 가끔 뛴다. 한 구절(8음)을 두 번 되풀이해 노래처럼 들리게.
function makePhrase(len, lo, hi, rest = 0.3) {
  const p = []; let d = Math.floor((lo + hi) / 2);
  for (let i = 0; i < len; i++) {
    if (i > 0 && Math.random() < rest) { p.push(null); continue; }
    const r = Math.random();
    d += r < 0.4 ? 1 : r < 0.8 ? -1 : (Math.random() < 0.5 ? 2 : -2);
    d = Math.max(lo, Math.min(hi, d));
    p.push(d);
  }
  p[len - 1] = lo + 5 * Math.round((Math.floor((lo + hi) / 2) - lo) / 5); // 구절 끝은 으뜸음(솔)으로
  return p;
}

const TRACKS = {
  city: {
    beat: 0.42, len: 16,
    start(a) { startDrone(a, hz(-5), 0.05); },
    note(a, t, s) {
      if (s % 16 === 0 && (s / 16) % 2 === 0) phrase = makePhrase(16, 3, 11, 0.4);
      const d = phrase[s % 16];
      if (d != null) pluck(a, t, hz(d), 0.17, 2.2);
      if (s % 8 === 0) pluck(a, t, hz(d != null ? d - 5 : 0), 0.08, 2.8);
      if (s % 32 === 30 && Math.random() < 0.5) pluck(a, t + this.beat / 2, hz((d ?? 5) + 1), 0.08, 1.2);
    },
  },
  travel: {
    // 세마치: 3박, 한 박을 셋으로. 덩(쿵+덕) · 쿵 · 덕
    beat: 0.19, len: 9,
    start(a) { startDrone(a, hz(0), 0.03); },
    note(a, t, s) {
      const i = s % 9;
      if (i === 0) { drum(a, t, 'kung', 0.4); drum(a, t, 'deok', 0.35); }
      if (i === 3) drum(a, t, 'kung', 0.3);
      if (i === 5 || i === 6) drum(a, t, 'deok', i === 6 ? 0.3 : 0.15);
      if (s % 36 === 0 && (s / 36) % 2 === 0) phrase = makePhrase(12, 4, 12, 0.25);
      if (i % 3 === 0) { const d = phrase[(s / 3) % 12 | 0]; if (d != null) pluck(a, t, hz(d), 0.14, 1.1); }
    },
  },
  battle: {
    beat: 0.14, len: 16,
    start(a) { stopDrone(a); },
    note(a, t, s) {
      const i = s % 16;
      if (i === 0 || i === 6 || i === 10) drum(a, t, 'buk', 0.55);
      if (i % 4 === 2) drum(a, t, 'deok', 0.25);
      if (i === 14 || i === 15) drum(a, t, 'deok', 0.18);
      if (s % 64 === 0) phrase = makePhrase(8, 7, 13, 0.1);
      if (i % 8 === 0) { const d = phrase[(s / 8) % 8 | 0] ?? 10; blow(a, t, hz(d), this.beat * 7.5, 0.05); }
      if (i % 4 === 0) pluck(a, t, hz(i === 0 ? 0 : 2), 0.09, 0.5);
    },
  },
};

function tickLoop() {
  const a = audioCtx(); if (!a || !cur) return;
  const T = TRACKS[cur];
  if (nextT < a.currentTime) nextT = a.currentTime + 0.05;
  while (nextT < a.currentTime + 0.35) {
    T.note(a, nextT, step);
    step++; nextT += T.beat * (cur === 'city' && step % 2 ? 1.08 : 1); // 도시 가락은 살짝 밀고 당김
  }
}

function playSynth(name) {
  const a = audioCtx(); if (!a) return;
  setup(a);
  if (cur === name && timer) return;
  cur = name; step = 0; nextT = a.currentTime + 0.4; phrase = [];
  const t = a.currentTime;
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(VOL * (name === 'battle' ? 0.9 : 1), t + 1.2);
  TRACKS[name].start(a);
  clearInterval(timer); timer = setInterval(tickLoop, 90);
}

function stopSynth() {
  clearInterval(timer); timer = null; cur = null;
  const a = audioCtx(); if (!a || !master) return;
  const t = a.currentTime;
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.6);
  stopDrone(a);
}

// ---------------- 음원 파일 ----------------
// 파일이 없을 때 대신 쓸 곡 (앞에서부터). 마지막엔 이름의 앞부분(city·travel·battle)을 쓴다
const FALL = {
  title: ['city_joseon', 'city'], mythic: ['battle_boss', 'battle'], tower: ['battle_boss', 'battle'],
  battle_boss: ['battle'], battle_war: ['battle_boss', 'battle'], battle_legend: ['battle_boss', 'battle'],
  travel_sea: ['travel_land', 'travel'], travel_land: ['travel'], ending: ['title', 'city_joseon', 'city'],
};
const FILE_VOL = 0.55;
const bad = new Set();
let fileEl = null, fileName = null;
const chain = name => { const c = [name, ...(FALL[name] || [])], base = name.split('_')[0]; if (!c.includes(base)) c.push(base); return c; };

function playFile(n) {
  if (fileName === n && fileEl) { if (fileEl.paused) fileEl.play().catch(() => { /* 첫 터치 전 */ }); return; }
  stopFile();
  const a = audioCtx(), el = new Audio();
  el.src = `${AB}bgm/${n}.mp3`; el.loop = true; el.preload = 'auto';
  fileEl = el; fileName = n;
  if (a) {
    try {   // 아이폰은 audio.volume을 무시하므로 Web Audio로 소리 크기를 조절한다
      const g = a.createGain(), t = a.currentTime;
      a.createMediaElementSource(el).connect(g).connect(a.destination);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(FILE_VOL, t + 1.5); el._g = g;
    } catch (e) { el.volume = FILE_VOL; }
  } else el.volume = FILE_VOL;
  el.onerror = () => { bad.add(n); if (fileEl === el) { fileEl = null; fileName = null; } if (want) play(want); };
  el.play().catch(() => { /* 첫 터치 전에는 막힌다. 터치 때 다시 */ });
}
function stopFile() {
  const el = fileEl; if (!el) return;
  fileEl = null; fileName = null;
  const a = audioCtx(), g = el._g;
  if (g && a) {
    const t = a.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.8);
    setTimeout(() => { el.pause(); el.removeAttribute('src'); el.load(); }, 900);
  } else el.pause();
}

// 곡 이름: title, city_joseon/ming/japan/north/south, travel_land/sea, battle, battle_boss, battle_war, battle_legend, tower, mythic, ending
export function play(name) {
  want = name;
  if (!on || document.hidden) return;
  const c = chain(name);
  const file = c.find(n => BGM_FILES.includes(n) && !bad.has(n));
  if (file) { stopSynth(); playFile(file); return; }
  stopFile();
  playSynth(c.find(n => TRACKS[n]) || 'city');
}
export function stop() { stopSynth(); stopFile(); }

// 승리 팡파르 같은 짧은 음원이 나오는 동안 배경음을 줄였다가 되돌린다 (2027-01-01)
addEventListener('cheonsang-duck', ev => {
  const a = audioCtx(), sec = ev.detail || 4; if (!a) return;
  const t = a.currentTime;
  for (const g of [fileEl?._g?.gain, master?.gain]) {
    if (!g) continue;
    const v = g.value; if (v < 0.01) continue;   // 꺼져 있는 쪽은 그대로
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * 0.2, t + 0.25);
    g.setValueAtTime(v * 0.2, t + sec - 0.6); g.linearRampToValueAtTime(v, t + sec + 0.8);
  }
});

// 화면을 벗어나면 멈추고 돌아오면 다시
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { const w = want; stop(); want = w; } else if (want) play(want);
});
// 브라우저는 첫 터치 전에는 소리를 못 내게 한다. 첫 터치 때 원하던 곡을 튼다.
const kick = () => { if (!want) return; if (fileEl) { if (fileEl.paused) fileEl.play().catch(() => { /* */ }); } else if (!cur) play(want); };
document.addEventListener('pointerdown', kick, { passive: true });
