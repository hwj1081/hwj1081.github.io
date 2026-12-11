// 화면 연출: 도시별 날씨 입자, 도시 그림 천천히 흐르기, 돈 숫자 굴리기, 버튼 먹물 번짐, 전투 타격 효과
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ---------------- 날씨 입자 (머리 그림과 타이틀 위) ----------------
// 화면을 다시 그려도 끊기지 않게, #app 바깥의 캔버스 하나가 .hero 또는 .title 자리를 따라다닌다
export const CITY_WEATHER = {
  hanyang: 'petal', busanpo: 'petal', hangzhou: 'petal', nagasaki: 'petal', beijing: 'dust',
  kyoto: 'maple', geonju: 'snow', naha: 'glow', luzon: 'glow', title: 'petal',
};
let cv = null, cx = null, kind = null, parts = [], raf = 0, lastT = 0;

function spawn(k, w, h, anywhere) {
  const p = { x: Math.random() * w, y: anywhere ? Math.random() * h : -10, life: 0 };
  if (k === 'petal') Object.assign(p, { vx: 8 + Math.random() * 14, vy: 14 + Math.random() * 16, r: 2.2 + Math.random() * 2.2, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 3, c: Math.random() < 0.7 ? '#f3c6cf' : '#fbe3e6' });
  if (k === 'maple') Object.assign(p, { vx: 6 + Math.random() * 12, vy: 18 + Math.random() * 14, r: 3 + Math.random() * 2.5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 4, c: ['#d9572b', '#e8862f', '#b8341f'][Math.floor(Math.random() * 3)] });
  if (k === 'snow') Object.assign(p, { vx: -4 + Math.random() * 8, vy: 10 + Math.random() * 14, r: 0.8 + Math.random() * 1.8, rot: 0, vr: 0, c: '#ffffff' });
  if (k === 'dust') Object.assign(p, { vx: 10 + Math.random() * 12, vy: -2 + Math.random() * 4, r: 0.6 + Math.random() * 1.2, rot: 0, vr: 0, c: '#e8cf9a', x: anywhere ? p.x : -10, y: Math.random() * h });
  if (k === 'coin') Object.assign(p, { vx: -3 + Math.random() * 6, vy: 40 + Math.random() * 40, r: 2.6 + Math.random() * 2, rot: 0, vr: 0, c: Math.random() < 0.6 ? '#e8c35a' : '#f7dc8a' });
  if (k === 'rain' || k === 'storm') Object.assign(p, { vx: k === 'storm' ? -60 - Math.random() * 30 : -18 - Math.random() * 10, vy: 260 + Math.random() * 120, r: 0.8, rot: 0, vr: 0, c: '#cfe0ec', len: 8 + Math.random() * 8 });
  if (k === 'fog') Object.assign(p, { vx: 6 + Math.random() * 8, vy: 0, r: 30 + Math.random() * 40, rot: Math.random() * 6, vr: 0, c: '#e9e4da', y: Math.random() * h });
  if (k === 'glow') Object.assign(p, { vx: (Math.random() - 0.5) * 8, vy: -4 - Math.random() * 6, r: 1 + Math.random() * 1.6, rot: Math.random() * 6, vr: 1 + Math.random() * 2, c: '#ffe9a8', y: anywhere ? p.y : h + 5 });
  return p;
}

function draw(t) {
  raf = requestAnimationFrame(draw);
  const host = document.querySelector('#app .hero, #app .title');
  if (!host || !kind || reduced()) { if (cv.width) { cx.clearRect(0, 0, cv.width, cv.height); } return; }
  const r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.style.left !== r.left + 'px' || cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) {
    Object.assign(cv.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); parts = [];
  }
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
  const w = r.width, h = r.height, want = Math.round(w * h / (kind === 'snow' ? 900 : kind === 'storm' ? 380 : kind === 'rain' ? 700 : kind === 'fog' ? 9000 : kind === 'dust' ? 2200 : 3200));
  while (parts.length < want) parts.push(spawn(kind, w, h, parts.length < want / 2));
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h);
  for (const p of parts) {
    p.life += dt; p.x += p.vx * dt + Math.sin(p.life * 1.3 + p.rot) * 6 * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    cx.globalAlpha = kind === 'glow' ? 0.35 + 0.45 * Math.abs(Math.sin(p.life * p.vr)) : kind === 'dust' ? 0.35 : kind === 'fog' ? 0.07 : kind === 'rain' || kind === 'storm' ? 0.5 : 0.85;
    cx.fillStyle = p.c;
    if (kind === 'rain' || kind === 'storm') {   // 빗줄기
      cx.strokeStyle = p.c; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x + p.vx * 0.03, p.y + p.len); cx.stroke();
    } else if (kind === 'fog') {
      const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, 'rgba(233,228,218,1)'); g.addColorStop(1, 'rgba(233,228,218,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, Math.PI * 2); cx.fill();
    } else if (kind === 'petal' || kind === 'maple') {
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.life * 2)));
      cx.beginPath();
      if (kind === 'petal') cx.ellipse(0, 0, p.r * 1.4, p.r, 0, 0, Math.PI * 2);
      else { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cx.lineTo(Math.cos(a) * p.r * 1.6, Math.sin(a) * p.r * 1.6); cx.lineTo(Math.cos(a + 0.6) * p.r * 0.6, Math.sin(a + 0.6) * p.r * 0.6); } }
      cx.fill(); cx.restore();
    } else {
      if (kind === 'glow') { cx.shadowColor = p.c; cx.shadowBlur = 6; }
      cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, Math.PI * 2); cx.fill(); cx.shadowBlur = 0;
    }
    if (kind === 'fog') { if (p.x > w + p.r) p.x = -p.r; continue; }
    if (p.y > h + 12 || p.x > w + 12 || p.x < -14 || p.y < -14) Object.assign(p, spawn(kind, w, h, false));
  }
  cx.globalAlpha = 1;
}

export function setWeather(k) {
  if (!cv) {
    cv = document.createElement('canvas'); cv.id = 'weather'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv); cx = cv.getContext('2d');
    raf = requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(draw); });
  }
  if (k !== kind) { kind = k; parts = []; }
}

// ---------------- 도시 그림이 천천히 흐르기 (다시 그려도 이어지게) ----------------
export function keepDrift(root = document) {
  const s = (performance.now() / 1000) % 70;
  root.querySelectorAll('.hero .city-art, .title .city-art').forEach(el => { el.style.animationDelay = `-${s}s`; });
}

// ---------------- 돈 숫자 굴리기 ----------------
let shownGold = null, goldAnim = 0;
export function money(el, gold) {
  if (!el) return;
  const from = shownGold ?? gold; shownGold = gold;
  const fmt = n => `${Math.round(n).toLocaleString()}냥`;
  if (from === gold || reduced()) { el.textContent = fmt(gold); return; }
  const d = gold - from, t0 = performance.now(), dur = Math.min(900, 300 + Math.abs(d) / 20);
  cancelAnimationFrame(goldAnim);
  const f = document.createElement('span'); f.className = 'moneyfloat ' + (d > 0 ? 'plus' : 'minus');
  f.textContent = `${d > 0 ? '+' : '−'}${Math.abs(Math.round(d)).toLocaleString()}`;
  el.parentElement.appendChild(f); setTimeout(() => f.remove(), 1300);
  el.classList.toggle('gain', d > 0);
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
    el.textContent = fmt(from + d * e);
    if (k < 1) goldAnim = requestAnimationFrame(step); else el.classList.remove('gain');
  };
  el.textContent = fmt(from);
  goldAnim = requestAnimationFrame(step);
}
export const resetMoney = () => { shownGold = null; };

// ---------------- 버튼을 누르면 먹물이 번진다 ----------------
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || reduced()) return;
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 1.6;
  const i = document.createElement('i'); i.className = 'ink';
  Object.assign(i.style, { width: s + 'px', height: s + 'px', left: e.clientX - r.left - s / 2 + 'px', top: e.clientY - r.top - s / 2 + 'px' });
  b.appendChild(i); setTimeout(() => i.remove(), 600);
}, { passive: true });

// ---------------- 전투 효과 ----------------
export function slash(card, strong) {
  const s = document.createElement('i'); s.className = 'slash' + (strong ? ' strong' : '');
  s.style.setProperty('--r', `${-35 + Math.random() * 70}deg`);
  card.appendChild(s); setTimeout(() => s.remove(), 420);
  if (reduced()) return;
  const n = strong ? 9 : 5;
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'); p.className = 'spark' + (strong ? ' gold' : '');
    const a = Math.random() * Math.PI * 2, d = 20 + Math.random() * (strong ? 46 : 28);
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px');
    card.appendChild(p); setTimeout(() => p.remove(), 520);
  }
}
export function shake(root, big) {
  if (reduced()) return;
  root.classList.remove('shake', 'shake2'); void root.offsetWidth; root.classList.add(big ? 'shake2' : 'shake');
}
export function cutin(root, portraitHtml, name, enemy, theme) {
  const c = document.createElement('div'); c.className = 'cutin' + (enemy ? ' e' : '') + (theme ? ' t-' + theme : '');
  c.innerHTML = `<div class="cut-band"></div><div class="cut-pt">${portraitHtml}</div><b>${name}</b>`;
  root.appendChild(c); setTimeout(() => c.remove(), 1100);
}
export function stamp(root, win) {
  const s = document.createElement('div'); s.className = 'stamp ' + (win ? 'win' : 'lose');
  s.innerHTML = `<b>${win ? '勝' : '敗'}</b><small>${win ? '승리' : '패배'}</small>`;
  root.appendChild(s);
}

// ---------------- 이동 화면 풍경 (겹겹이 흐르는 산수화) ----------------
const svgUrl = (body, vb = '0 0 400 200') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}' preserveAspectRatio='none'>${body}</svg>`)}")`;
const pines = (xs, base, h, col) => xs.map(x => `<path d='M${x} ${base} l${-h * 0.35} 0 l${h * 0.35} ${-h} l${h * 0.35} ${h}z M${x - 1} ${base} h2 v6 h-2z' fill='${col}'/>`).join('');
const LAYERS = {
  land: {
    far: svgUrl(`<path d='M0 118 L35 86 L70 104 L120 58 L165 98 L215 72 L270 108 L325 64 L370 96 L400 118 V200 H0Z' fill='#514233' opacity='.75'/><path d='M120 58 l-14 16 l10 -3 l6 8 l7 -9 l9 3z' fill='#efe6d6' opacity='.5'/><path d='M325 64 l-12 14 l9 -3 l5 7 l6 -8 l8 3z' fill='#efe6d6' opacity='.5'/>`),
    mid: svgUrl(`<path d='M0 150 Q50 122 100 144 T200 138 T300 132 T400 150 V200 H0Z' fill='#463826'/>${pines([30, 44, 150, 162, 175, 260, 330, 345], 146, 22, '#2e251a')}`),
    near: svgUrl(`<path d='M0 172 Q100 166 200 172 T400 172 V200 H0Z' fill='#2d2317'/><path d='M0 184 H400' stroke='#786046' stroke-width='3' stroke-dasharray='18 14'/>${[20, 95, 170, 240, 310, 380].map(x => `<path d='M${x} 172 q3 -10 6 0 q3 -8 5 0' stroke='#5a6b3a' stroke-width='2' fill='none'/>`).join('')}`),
  },
  sea: {
    far: svgUrl(`<path d='M0 128 L30 122 L60 110 L90 118 L120 126 L250 126 L280 112 L310 100 L340 114 L370 124 L400 128 V200 H0Z' fill='#4f5a5c' opacity='.6'/>`),
    mid: svgUrl(`<path d='M0 142 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V200 H0Z' fill='#3e6578'/><path d='M0 150 q25 -6 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0' fill='none' stroke='#a9cbd8' stroke-width='1.2' opacity='.5'/>`),
    near: svgUrl(`<path d='M0 168 q33 -12 66 0 t67 0 t67 0 t67 0 t66 0 t67 0 V200 H0Z' fill='#264654'/><path d='M0 176 q33 -9 66 0 t67 0 t67 0 t67 0 t66 0 t67 0' fill='none' stroke='#dfeef2' stroke-width='1.6' opacity='.55'/>`),
  },
};
const CART = `<svg viewBox='0 0 160 80' xmlns='http://www.w3.org/2000/svg'><g fill='#1c140d'><ellipse cx='122' cy='42' rx='26' ry='13'/><path d='M142 34 q14 -4 16 6 q-2 6 -10 6z'/><path d='M150 33 l6 -8 M146 33 l-2 -9' stroke='#1c140d' stroke-width='2.5'/><rect x='102' y='50' width='4' height='20'/><rect x='112' y='50' width='4' height='20'/><rect x='128' y='50' width='4' height='20'/><rect x='138' y='50' width='4' height='20'/><path d='M96 44 L60 46' stroke='#1c140d' stroke-width='3'/><rect x='8' y='26' width='56' height='24' rx='2'/><path d='M8 26 q28 -22 56 0z' fill='#3d2c1a'/></g><g class='wheel'><circle cx='34' cy='56' r='15' fill='none' stroke='#1c140d' stroke-width='4'/><path d='M34 41 V71 M19 56 H49 M23 45 L45 67 M45 45 L23 67' stroke='#1c140d' stroke-width='2'/></g></svg>`;
const SHIP = `<svg viewBox='0 0 160 110' xmlns='http://www.w3.org/2000/svg'><path d='M10 78 L150 78 L136 98 L28 98Z' fill='#2a1c10'/><path d='M14 78 L150 78' stroke='#6b4a28' stroke-width='3'/><path d='M70 78 V8 M110 78 V28' stroke='#2a1c10' stroke-width='3'/><path d='M72 12 Q104 20 100 74 L72 74Z' fill='#c9a46a' stroke='#2a1c10' stroke-width='1.5'/><path d='M72 24 H100 M72 36 H101 M72 48 H101 M72 60 H101' stroke='#6b4a28' stroke-width='1.2'/><path d='M112 32 Q134 38 132 74 L112 74Z' fill='#b8925a' stroke='#2a1c10' stroke-width='1.5'/><path d='M112 44 H132 M112 56 H133' stroke='#6b4a28' stroke-width='1.2'/><path d='M70 8 l14 4 l-14 4z' fill='#b8402b'/></svg>`;
export function travelScene(sea, artUrl) {
  const L = LAYERS[sea ? 'sea' : 'land'];
  const layer = (k, h) => `<div class="layer ${k}" style="background-image:${L[k]};background-size:50% ${h}%"></div>`;
  return `<div class="scene ${sea ? 'sea' : 'land'}">
    ${artUrl ? `<div class="bgart" style="background-image:url(${artUrl})"></div>` : ''}
    ${layer('far', 100)}${layer('mid', 100)}<div class="veh">${sea ? SHIP : CART}${sea ? '<i class="wake"></i><i class="wake w2"></i>' : '<i class="dust"></i><i class="dust d2"></i><i class="dust d3"></i>'}</div>${layer('near', 100)}
    <div class="sunlight"></div>
  </div>`;
}

// ---------------- 필살기 갈래별 효과 ----------------
// 필살기 이름표(키)로 갈래를 고른다: 불·번개·화살·총포·물·바람·칼·돌격·짐승·저주·땅·치유·방어
const THEMES = [
  ['fire', /fire|torch|hwacha|cannon|culverin|jinju|sulayman|l_xu/],
  ['gun', /musket|salvo|saika|snipe/],
  ['thunder', /thunder|starfall|dragonstorm/],
  ['arrow', /volley|arrow|horsebow|falcon|haengju|shoot2|bolt/],
  ['water', /tidal|tsunami|flood|whirl|deng|boarding|sumo/],
  ['wind', /gale|cloud|goldwing|smoke|staff|jana/],
  ['beast', /claw|howl|roar|maul|pester|peck|coil|leech/],
  ['dark', /hex|wail|corpse|bloodfeast|foxlight|ruse|anito|lakandula/],
  ['earth', /club|bonk|giantstep/],
  ['blade', /iai|slash|kensei|niten|cut|liu|kampilan|cleave|eidu|redrobe/],
  ['charge', /charge|lancer|ironhorse|pyongyang|jeong|banner|yari|pike|raid|ambush|plunder|hook|gore|hop|ironwall|fiongdon/],
];
export function skillTheme(key, S) {
  if (S?.kind === 'heal') return 'heal';
  if (S?.kind === 'guard') return 'guard';
  for (const [t, re] of THEMES) if (re.test(key)) return t;
  return S?.kind === 'all' ? 'wind' : 'blade';
}
const rnd = (a, b) => a + Math.random() * (b - a);
// 화면 전체 연출 (카드는 움직이지 않는다)
export function skillFx(root, theme, enemy) {
  if (reduced()) return;
  const d = document.createElement('div'); d.className = `sfx t-${theme}${enemy ? ' e' : ''}`;
  let h = '<i class="sfx-wash"></i>';
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  if (theme === 'fire') h += many(22, () => `<i class="ember" style="left:${rnd(0, 100)}%;--d:${rnd(0, .5)}s;--s:${rnd(4, 10)}px;--x:${rnd(-30, 30)}px"></i>`);
  if (theme === 'thunder') h += many(3, i => `<svg class="bolt" style="left:${10 + i * 30 + rnd(0, 12)}%;--d:${i * .12}s" viewBox="0 0 40 200"><path d="M24 0 L8 86 L22 86 L4 200 L34 70 L19 70 L32 0Z"/></svg>`);
  if (theme === 'arrow' || theme === 'gun') h += many(theme === 'arrow' ? 16 : 6, () => `<i class="${theme === 'arrow' ? 'arw' : 'muz'}" style="left:${rnd(4, 96)}%;--d:${rnd(0, .45)}s"></i>`);
  if (theme === 'water') h += '<i class="wave"></i><i class="wave w2"></i>' + many(14, () => `<i class="drop" style="left:${rnd(0, 100)}%;--d:${rnd(.1, .5)}s"></i>`);
  if (theme === 'wind') h += many(7, i => `<i class="gust" style="top:${8 + i * 13}%;--d:${rnd(0, .35)}s"></i>`);
  if (theme === 'blade') h += '<i class="bigslash"></i><i class="bigslash s2"></i>';
  if (theme === 'charge') h += many(12, () => `<i class="speed" style="top:${rnd(5, 95)}%;--d:${rnd(0, .3)}s;--w:${rnd(30, 70)}%"></i>`);
  if (theme === 'beast') h += many(3, i => `<i class="claw" style="left:${32 + i * 13}%;--d:${i * .06}s"></i>`);
  if (theme === 'dark') h += many(10, () => `<i class="wisp" style="left:${rnd(5, 95)}%;top:${rnd(20, 80)}%;--d:${rnd(0, .5)}s"></i>`);
  if (theme === 'earth') h += '<i class="quake"></i><i class="quake q2"></i>' + many(12, () => `<i class="rock" style="left:${rnd(10, 90)}%;--d:${rnd(0, .3)}s;--x:${rnd(-40, 40)}px"></i>`);
  if (theme === 'heal') h += many(18, () => `<i class="mote" style="left:${rnd(5, 95)}%;--d:${rnd(0, .6)}s"></i>`);
  if (theme === 'guard') h += '<i class="ward"></i>';
  d.innerHTML = h;
  root.appendChild(d); setTimeout(() => d.remove(), 1500);
  if (theme === 'thunder' || theme === 'earth') shake(root.querySelector('.bt-shk') || root, true);
}
// 필살기에 맞은 카드 위의 작은 효과
export function hitFx(card, theme) {
  if (theme === 'blade' || theme === 'charge') { slash(card, true); return; }
  const i = document.createElement('i'); i.className = `hfx t-${theme}`;
  card.appendChild(i); setTimeout(() => i.remove(), 650);
  if (!reduced() && theme !== 'heal' && theme !== 'guard') slash(card, false);
}

// ---------------- v0.32 연출 ----------------
export const reducedFx = () => !!reduced();
// 치명타: 화면 가장자리가 붉게(아군이 맞으면) 또는 금빛으로(적이 맞으면) 번쩍
export function critFlash(root, allyHit) {
  if (reduced()) return;
  const v = document.createElement('i'); v.className = 'critv' + (allyHit ? ' bad' : '');
  root.appendChild(v); setTimeout(() => v.remove(), 380);
}
// 쓰러질 때 먹물이 튄다 (적은 검은 먹, 아군은 붉은 먹). 보스는 더 크게
export function inkBurst(card, enemy, boss) {
  if (reduced()) return;
  const n = boss ? 16 : 9;
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'); p.className = 'inkdot' + (enemy ? '' : ' red');
    const a = Math.random() * Math.PI * 2, d = 26 + Math.random() * (boss ? 80 : 46), z = 5 + Math.random() * (boss ? 12 : 8);
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px');
    p.style.width = p.style.height = z + 'px';
    card.appendChild(p); setTimeout(() => p.remove(), 700);
  }
  const r = document.createElement('i'); r.className = 'inkring'; card.appendChild(r); setTimeout(() => r.remove(), 600);
}
// 보스를 쓰러뜨리면 「擊破」 낙관
export function bossDown(root, name) {
  const d = document.createElement('div'); d.className = 'bossdown';
  d.innerHTML = `<b>擊破</b><small>${String(name).replace(/[<>&]/g, '')}</small>`;
  root.appendChild(d); setTimeout(() => d.remove(), 1400);
}
// 도착: 먹 붓질 위에 도시 이름
export function arriveFx(name, sub) {
  const el = document.getElementById('fx'); if (!el) return;
  const d = document.createElement('div'); d.className = 'arrive';
  d.innerHTML = `<i class="brush"></i><b>${String(name).replace(/[<>&]/g, '')}</b>${sub ? `<small>${String(sub).replace(/[<>&]/g, '')}</small>` : ''}`;
  el.appendChild(d); setTimeout(() => d.remove(), 2300);
}
// 닫히는 창의 잔상: 실제 창은 바로 닫히고(입력은 막지 않음) 겉모습만 사라진다
export function ghostOut(node, cls) {
  if (reduced() || !node || !node.isConnected) return;
  const r = node.getBoundingClientRect(); if (!r.width || !r.height) return;
  const all = node.getElementsByTagName('*'); if (all.length > 300) return;   // 너무 큰 창은 그냥 닫는다
  const g = node.cloneNode(true), src = [node, ...all], dst = [g, ...g.getElementsByTagName('*')];
  // id로 꾸민 모양이 사라지지 않게 계산된 모양을 그대로 옮긴다
  const KEYS = ['background', 'border', 'borderRadius', 'boxShadow', 'padding', 'color', 'font', 'letterSpacing', 'lineHeight', 'textAlign', 'display', 'gap', 'gridTemplateColumns', 'flexDirection', 'alignItems', 'justifyContent', 'margin', 'width', 'height', 'opacity'];
  src.forEach((n, i) => { const cs = getComputedStyle(n), d = dst[i]; if (!d) return; for (const k of KEYS) d.style[k] = cs[k]; d.removeAttribute('id'); });
  g.classList.add('ghostout', cls);
  Object.assign(g.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, pointerEvents: 'none', zIndex: 60, maxHeight: 'none', overflow: 'hidden' });
  document.body.appendChild(g); setTimeout(() => g.remove(), 260);
}

// 계절·날씨에 맞는 입자 (v0.33): 비·눈·안개·태풍이면 그것, 맑으면 계절(봄 꽃잎, 가을 단풍, 겨울 북쪽 눈발), 여름은 도시 고유
export function seasonWeather(season, weather, city) {
  if (weather === 'rain' || weather === 'storm' || weather === 'snow' || weather === 'fog') return weather;
  if (season === 'spring') return 'petal';
  if (season === 'autumn') return 'maple';
  const base = CITY_WEATHER[city] || null;
  if (season === 'winter') return base === 'glow' ? 'glow' : null;
  return base === 'petal' || base === 'maple' || base === 'snow' ? null : base;
}
