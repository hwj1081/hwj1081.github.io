// 시각 효과: 입자(불씨·눈·먼지·재·빛), 흔들림, 터짐, 섬광, 진동. DOM과 캔버스만 쓴다.
// 설정 'ta-fx': 'full'(기본) | 'low'(입자 적게, 흔들림 없음) | 'off'. 기기의 "동작 줄이기"를 따르면 기본이 low.

const KEY = 'ta-fx';
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fxLevel = () => localStorage.getItem(KEY) || (reduced() ? 'low' : 'full');
export function setFxLevel(v) { localStorage.setItem(KEY, v); document.documentElement.dataset.fx = v; }
if (typeof document !== 'undefined') document.documentElement.dataset.fx = fxLevel();

// 입자 종류: 색, 크기, 속도, 수명, 방향
const KINDS = {
  embers: { n: 46, color: ['#ffb347', '#ff7b29', '#ffd27a'], size: [1.2, 3.2], vy: [-0.9, -0.35], vx: [-0.25, 0.25], glow: 10, life: [160, 320], from: 'bottom', twinkle: true },
  snow:   { n: 70, color: ['#ffffff', '#e6eef7'], size: [1, 3.2], vy: [0.35, 1.1], vx: [-0.35, 0.2], glow: 0, life: [400, 700], from: 'top', sway: true },
  dust:   { n: 34, color: ['#f6dc8c', '#fff2c4'], size: [0.8, 2.2], vy: [-0.18, 0.12], vx: [-0.12, 0.18], glow: 6, life: [240, 480], from: 'any', twinkle: true },
  ash:    { n: 50, color: ['#9c958c', '#6f6a64', '#c7c0b6'], size: [1, 2.6], vy: [0.2, 0.6], vx: [-0.3, 0.1], glow: 0, life: [400, 700], from: 'top', sway: true },
  gold:   { n: 60, color: ['#ffe39a', '#f0c75a', '#fff6d6'], size: [1.2, 3.4], vy: [-0.6, -0.15], vx: [-0.3, 0.3], glow: 12, life: [200, 380], from: 'bottom', twinkle: true },
  leaves: { n: 26, color: ['#c8742a', '#a3521c', '#d9a040', '#8a3a14'], size: [2.2, 4.2], vy: [0.4, 0.9], vx: [-0.6, -0.1], glow: 0, life: [400, 700], from: 'top', sway: true, leaf: true },
  petals: { n: 24, color: ['#f6d6e0', '#fff0f4', '#f0c0d0'], size: [1.6, 3], vy: [0.25, 0.6], vx: [-0.1, 0.4], glow: 0, life: [400, 700], from: 'top', sway: true, leaf: true },
  fireflies: { n: 22, color: ['#e8f59a', '#fff7b0'], size: [1, 2], vy: [-0.15, 0.15], vx: [-0.2, 0.2], glow: 14, life: [200, 400], from: 'any', twinkle: true },
  mist:   { n: 14, color: ['#cfd8e0'], size: [40, 90], vy: [-0.05, 0.05], vx: [0.08, 0.25], glow: 0, life: [600, 900], from: 'any', alpha: 0.05 },
};
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];

// 요소 위에 입자 캔버스를 깐다. 돌려주는 함수를 부르면 멈춘다
export function particles(host, kind, { density = 1, area = null } = {}) {
  const lv = fxLevel();
  if (lv === 'off' || !KINDS[kind] || !host) return () => {};
  const K = KINDS[kind];
  const cv = document.createElement('canvas');
  cv.className = 'fx-canvas';
  host.append(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), raf = 0, alive = true;
  const size = () => { W = host.clientWidth; H = host.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
  ro?.observe(host);
  const count = Math.round(K.n * density * (lv === 'low' ? 0.35 : 1.35));
  const spawn = (p = {}, init = false) => {
    const a = area || { x: 0, y: 0, w: 1, h: 1 };
    const x = (a.x + Math.random() * a.w) * W;
    let y = (a.y + Math.random() * a.h) * H;
    if (!init) y = K.from === 'bottom' ? (a.y + a.h) * H + 5 : K.from === 'top' ? a.y * H - 5 : y;
    return Object.assign(p, { x, y, vx: R(...K.vx), vy: R(...K.vy), r: R(...K.size), c: pick(K.color), t: 0, life: R(...K.life), ph: Math.random() * 6.28 });
  };
  const ps = Array.from({ length: count }, () => spawn({}, true));
  const step = () => {
    if (!alive) return;
    if (!cv.isConnected) { alive = false; ro?.disconnect(); return; } // 화면이 바뀌어 떨어져 나가면 스스로 멈춘다
    if (!document.hidden) {
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.t++; p.x += p.vx + (K.sway ? Math.sin((p.t + p.ph * 50) / 40) * 0.3 : 0); p.y += p.vy;
        const k = Math.min(1, p.t / 30, (p.life - p.t) / 40);
        if (k <= 0 || p.y < -20 || p.y > H + 20 || p.x < -100 || p.x > W + 100) { spawn(p); continue; }
        const tw = K.twinkle ? 0.55 + 0.45 * Math.sin(p.t / 9 + p.ph) : 1;
        ctx.globalAlpha = Math.max(0, k * tw) * (K.alpha || 0.9);
        ctx.fillStyle = p.c;
        if (K.glow) { ctx.shadowColor = p.c; ctx.shadowBlur = K.glow; } else ctx.shadowBlur = 0;
        ctx.beginPath();
        if (K.leaf) ctx.ellipse(p.x, p.y, p.r * 1.6, p.r * 0.7, Math.sin((p.t + p.ph * 40) / 25) * 1.4, 0, 6.283);
        else ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
      }
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => { alive = false; cancelAnimationFrame(raf); ro?.disconnect(); cv.remove(); };
}

// 한 점에서 터지는 불꽃 (전투 타격, 업적 등)
export function burst(host, x, y, { color = ['#ffd27a', '#ff8a3d', '#fff'], n = 16, speed = 4, life = 32, size = 2.4 } = {}) {
  if (fxLevel() === 'off' || !host) return;
  if (fxLevel() === 'low') n = Math.ceil(n / 3);
  const cv = document.createElement('canvas');
  cv.className = 'fx-canvas burst';
  const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
  host.append(cv);
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ps = Array.from({ length: n }, () => { const a = Math.random() * 6.283, v = R(speed * 0.35, speed); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, c: pick(color), r: R(size * 0.5, size) }; });
  let t = 0;
  const step = () => {
    ctx.clearRect(0, 0, W, H);
    t++;
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.vx *= 0.96;
      ctx.globalAlpha = Math.max(0, 1 - t / life);
      ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    if (t < life) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

// 화면 흔들림
export function shake(el, power = 6, ms = 260) {
  if (fxLevel() !== 'full' || !el?.animate) return;
  const f = [];
  for (let i = 0; i < 6; i++) { const k = power * (1 - i / 6); f.push({ transform: `translate(${R(-k, k)}px, ${R(-k, k)}px)` }); }
  f.push({ transform: 'translate(0,0)' });
  el.animate(f, { duration: ms, easing: 'ease-out' });
}

// 화면 전체 섬광
export function flash(el, color = 'rgba(255,240,200,.55)', ms = 380) {
  if (fxLevel() === 'off' || !el) return;
  const d = document.createElement('div');
  d.className = 'fx-flash';
  d.style.background = `radial-gradient(circle at 50% 50%, ${color}, transparent 70%)`;
  d.style.animationDuration = ms + 'ms';
  el.append(d);
  setTimeout(() => d.remove(), ms);
}

// 손에 느껴지는 진동 (안드로이드). 효과를 끄면 함께 꺼진다
export function buzz(pattern = 12) {
  if (fxLevel() === 'off') return;
  try { navigator.vibrate?.(pattern); } catch { /* 지원 안 함 */ }
}

// 화면 가운데 잠깐 떠오르는 띠 (새 달, 계절)
export function banner(text, sub = '', ms = 1500) {
  if (typeof document === 'undefined') return;
  const d = document.createElement('div');
  d.className = 'fx-banner';
  d.innerHTML = `<b></b><small></small>`;
  d.querySelector('b').textContent = text; d.querySelector('small').textContent = sub;
  d.style.animationDuration = (fxLevel() === 'off' ? 900 : ms) + 'ms';
  document.body.append(d);
  setTimeout(() => d.remove(), ms + 50);
}

// 사건 그림에 어울리는 입자
export const EVENT_FX = {
  'ev-mount-doom': 'embers', 'ev-balrog': 'embers', 'ev-beacons': 'embers', 'ev-osgiliath': 'embers', 'ev-pelennor': 'embers',
  'ev-helms-deep': 'embers', 'ev-orthanc': 'embers', 'ev-corsairs': 'embers', 'ev-rebellion': 'embers', 'ev-black-gate': 'ash',
  'ev-fell-winter': 'snow', 'ev-cirith-ungol': 'ash', 'ev-dead': 'mist', 'ev-shire-riders': 'mist', 'ev-ents': 'dust',
  'ev-havens': 'gold', 'ev-council': 'dust', 'ev-coalition': 'dust', 'ev-theoden': 'dust', 'ev-ring-temptation': 'embers',
};
