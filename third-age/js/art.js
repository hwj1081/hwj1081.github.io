// 그림 불러오기. art/manifest.json에 있는 그림은 실제 그림을, 없는 그림은 코드로 그린 임시 그림을 쓴다.
import { fac } from './data/factions.js';
import { AWAKEN, FALL, TREASURES, itemDef } from './data/items.js';

let have = new Set();
export async function initArt() {
  try {
    const r = await fetch('art/manifest.json', { cache: 'no-cache' });
    if (r.ok) have = new Set((await r.json()).names || []);
  } catch { /* 그림이 하나도 없을 때 */ }
}
export const hasArt = name => have.has(name);
export const artFiles = () => [...have].flatMap(n => [`art/${n}.webp`, `art/t/${n}.webp`]);

// thumb: 카드·목록용 작은 그림
export function artUrl(name, thumb = false) {
  if (!have.has(name)) return null;
  return thumb ? `art/t/${name}.webp` : `art/${name}.webp`;
}

// ---- 임시 그림 ------------------------------------------------------
const cache = new Map();
function rng(seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
function mix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
// 붓질 질감
function strokes(g, w, h, r, colors, n, len = 40, alpha = 0.08) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = (r() - 0.5) * 0.9, l = len * (0.5 + r());
    g.strokeStyle = colors[(r() * colors.length) | 0];
    g.globalAlpha = alpha * (0.5 + r());
    g.lineWidth = 2 + r() * 7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
}
function vignette(g, w, h, k = 0.75) {
  const v = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${k})`);
  g.fillStyle = v; g.fillRect(0, 0, w, h);
}
function ridge(g, w, y0, amp, r, color, step = 40) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, y0 + 200);
  let y = y0;
  for (let x = 0; x <= w + step; x += step) { y = y0 - r() * amp; g.lineTo(x, y); }
  g.lineTo(w, y0 + 400); g.lineTo(0, y0 + 400); g.fill();
}

// 장수 초상 (2:3)
export function portraitPlaceholder(o) {
  const key = 'p:' + o.id;
  if (cache.has(key)) return cache.get(key);
  const F = fac(o.faction), W = 400, H = 600, r = rng(o.id);
  const [c, g] = canvas(W, H);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, mix(F.color, '#d9b77a', 0.35)); bg.addColorStop(0.6, mix(F.color, '#1a120a', 0.3)); bg.addColorStop(1, '#120c07');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  strokes(g, W, H, r, [F.color2, '#e8c987', '#2a1c10', F.color], 520, 50, 0.09);
  // 두건 쓴 인물의 실루엣 (짙은 그라데이션 + 가장자리 빛)
  const cx = W / 2 + (r() - 0.5) * 24, hy = H * 0.4;
  const body = g.createLinearGradient(0, hy - 120, 0, H);
  body.addColorStop(0, mix(F.color, '#2a2118', 0.55)); body.addColorStop(1, mix(F.color, '#080604', 0.8));
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(cx - 200, H);
  g.bezierCurveTo(cx - 190, hy + 150, cx - 130, hy + 90, cx - 80, hy + 60);
  g.bezierCurveTo(cx - 100, hy - 20, cx - 80, hy - 120, cx, hy - 130);
  g.bezierCurveTo(cx + 80, hy - 120, cx + 100, hy - 20, cx + 80, hy + 60);
  g.bezierCurveTo(cx + 130, hy + 90, cx + 190, hy + 150, cx + 200, H);
  g.closePath(); g.fill();
  // 두건 속 그늘진 얼굴
  const face = g.createRadialGradient(cx, hy, 5, cx, hy, 70);
  face.addColorStop(0, 'rgba(0,0,0,.75)'); face.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = face; g.beginPath(); g.ellipse(cx, hy, 52, 66, 0, 0, Math.PI * 2); g.fill();
  // 가장자리 빛
  g.strokeStyle = 'rgba(245,210,140,.45)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx - 92, hy + 40); g.bezierCurveTo(cx - 100, hy - 30, cx - 80, hy - 115, cx, hy - 128); g.stroke();
  g.strokeStyle = 'rgba(245,210,140,.25)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx - 80, hy + 62); g.bezierCurveTo(cx - 140, hy + 95, cx - 185, hy + 150, cx - 196, H); g.stroke();
  // 망토 깃 장식(세력 문양색)
  g.strokeStyle = F.color2; g.globalAlpha = 0.35; g.lineWidth = 6;
  g.beginPath(); g.moveTo(cx - 70, hy + 90); g.quadraticCurveTo(cx, hy + 140, cx + 70, hy + 90); g.stroke(); g.globalAlpha = 1;
  strokes(g, W, H, r, [mix(F.color, '#000', 0.5), '#e8c987'], 160, 30, 0.06);
  vignette(g, W, H, 0.8);
  const url = c.toDataURL('image/jpeg', 0.8);
  cache.set(key, url); return url;
}

const TERRAIN_SKY = {
  plains: ['#e9c58a', '#7d9bb0'], forest: ['#c9b07a', '#4d6650'], mountain: ['#e2c9a0', '#6d7f94'], river: ['#efd09a', '#6f97b3'],
  marsh: ['#a9b39a', '#4f5c55'], ash: ['#c6522b', '#2a1512'], desert: ['#f2c47d', '#c97f44'],
};
const TERRAIN_GROUND = {
  plains: ['#7d8a3f', '#4a5426'], forest: ['#3f5530', '#1f2c18'], mountain: ['#5f5a52', '#2e2a26'], river: ['#5d7d5a', '#2f4a52'],
  marsh: ['#4f5a43', '#262d22'], ash: ['#2a1d1a', '#0f0909'], desert: ['#c99a5b', '#7a5230'],
};
// 도시 풍경 (3:2)
export function cityPlaceholder(city) {
  const key = 'c:' + city.id;
  if (cache.has(key)) return cache.get(key);
  const W = 600, H = 400, r = rng(city.id);
  const [c, g] = canvas(W, H);
  const [s1, s2] = TERRAIN_SKY[city.terrain] || TERRAIN_SKY.plains;
  const [g1, g2] = TERRAIN_GROUND[city.terrain] || TERRAIN_GROUND.plains;
  const sky = g.createLinearGradient(0, 0, 0, H * 0.7);
  sky.addColorStop(0, s2); sky.addColorStop(1, s1);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  strokes(g, W, H * 0.6, r, [s1, s2, '#fff3d6'], 260, 70, 0.08);
  ridge(g, W, H * 0.5, 60, r, mix(s2, '#20252c', 0.45), 50);
  ridge(g, W, H * 0.6, 35, r, mix(g1, '#1a1a1a', 0.3), 35);
  // 성의 실루엣
  const cx = W * (0.35 + r() * 0.3), base = H * 0.62, col = mix(g2, '#0c0a08', 0.5);
  g.fillStyle = col;
  const towers = 3 + ((r() * 4) | 0);
  for (let i = 0; i < towers; i++) {
    const tw = 14 + r() * 22, th = 30 + r() * (city.pop * 22), tx = cx - 80 + i * (160 / towers) + r() * 10;
    g.fillRect(tx, base - th, tw, th + 4);
    g.beginPath(); g.moveTo(tx - 3, base - th); g.lineTo(tx + tw / 2, base - th - 14 - r() * 16); g.lineTo(tx + tw + 3, base - th); g.fill();
  }
  g.fillRect(cx - 95, base - 22, 190, 26);
  const gr = g.createLinearGradient(0, H * 0.62, 0, H);
  gr.addColorStop(0, g1); gr.addColorStop(1, g2);
  g.fillStyle = gr; g.fillRect(0, H * 0.62, W, H);
  strokes(g, W, H, r, [g1, g2, '#000'], 220, 50, 0.1);
  vignette(g, W, H, 0.55);
  const url = c.toDataURL('image/jpeg', 0.8);
  cache.set(key, url); return url;
}

// 전경(표지) (2:3)
export function titlePlaceholder() {
  if (cache.has('title')) return cache.get('title');
  const W = 600, H = 900, r = rng('title');
  const [c, g] = canvas(W, H);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b1a2a'); sky.addColorStop(0.35, '#6b3a2c'); sky.addColorStop(0.55, '#e0975a'); sky.addColorStop(0.7, '#3a2a22'); sky.addColorStop(1, '#0d0907');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  strokes(g, W, H * 0.6, r, ['#f0b070', '#3b2a3a', '#a85a3a'], 500, 90, 0.07);
  // 오른쪽 위 붉은 구름
  g.fillStyle = 'rgba(120,20,10,.35)'; g.beginPath(); g.ellipse(W * 0.85, H * 0.3, 260, 90, -0.2, 0, Math.PI * 2); g.fill();
  ridge(g, W, H * 0.6, 90, r, '#2b2230', 45);
  // 멀리 빛나는 흰 도시
  g.fillStyle = '#f3dcb0'; g.globalAlpha = 0.85;
  for (let i = 0; i < 6; i++) g.fillRect(W * 0.3 + i * 7, H * 0.56 - i * 9, 26 - i * 3, 12 + i * 9);
  g.fillRect(W * 0.3 + 18, H * 0.47, 5, 40); g.globalAlpha = 1;
  ridge(g, W, H * 0.7, 40, r, '#1d1812', 60);
  // 언덕 위 기수
  g.fillStyle = '#0a0806';
  g.beginPath(); g.ellipse(W * 0.2, H * 0.83, 260, 80, 0, Math.PI, 0); g.fill();
  g.fillRect(0, H * 0.83, W, H);
  const rx = W * 0.22, ry = H * 0.76;
  g.beginPath(); g.ellipse(rx, ry, 30, 13, 0, 0, Math.PI * 2); g.fill(); // 말 몸
  g.fillRect(rx - 24, ry, 5, 28); g.fillRect(rx + 20, ry, 5, 28); g.fillRect(rx - 10, ry, 5, 26); g.fillRect(rx + 8, ry, 5, 26);
  g.beginPath(); g.moveTo(rx + 24, ry - 6); g.lineTo(rx + 44, ry - 24); g.lineTo(rx + 48, ry - 18); g.lineTo(rx + 30, ry + 2); g.fill(); // 목과 머리
  g.fillRect(rx - 5, ry - 34, 10, 26); g.beginPath(); g.arc(rx, ry - 40, 7, 0, Math.PI * 2); g.fill(); // 기수
  g.strokeStyle = '#0a0806'; g.lineWidth = 3; g.beginPath(); g.moveTo(rx + 8, ry - 60); g.lineTo(rx + 2, ry - 10); g.stroke(); // 창
  vignette(g, W, H, 0.6);
  const url = c.toDataURL('image/jpeg', 0.82);
  cache.set('title', url); return url;
}

// 문장 (정사각)
export function emblemPlaceholder(fid) {
  const key = 'e:' + fid;
  if (cache.has(key)) return cache.get(key);
  const F = fac(fid), S = 256, r = rng(key);
  const [c, g] = canvas(S, S);
  g.fillStyle = '#16110c'; g.fillRect(0, 0, S, S);
  // 깃발 천
  g.fillStyle = F.color;
  g.beginPath(); g.moveTo(48, 28); g.lineTo(208, 28); g.lineTo(208, 200); g.lineTo(128, 236); g.lineTo(48, 200); g.closePath(); g.fill();
  strokes(g, S, S, r, [F.color2, '#000'], 90, 30, 0.07);
  g.strokeStyle = '#c9a227'; g.lineWidth = 5; g.stroke();
  g.fillStyle = F.color2; g.font = '700 92px "Noto Serif KR", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(fid ? F.name[0] : '?', 128, 120);
  const url = c.toDataURL('image/png');
  cache.set(key, url); return url;
}

// 각성·타락한 장수는 다른 그림을 쓴다 (setVariants로 알려 준다)
let variants = {};
export function setVariants(st) {
  variants = {};
  if (st?.lord) { variants.lord = 'o-lord-' + st.lord.race; }
  for (const [id, o] of Object.entries(st?.officers || {})) {
    if (o.fall && FALL[id]) variants[id] = 'fall-' + FALL[id].key;
    else if (o.aw && AWAKEN[id]) variants[id] = 'aw-' + AWAKEN[id].key;
  }
}
export const portrait = (o, thumb) => (variants[o.id] && artUrl(variants[o.id], thumb)) || artUrl('o-' + o.id, thumb) || portraitPlaceholder(o);

// 보물·장비 (정사각). 그림이 없으면 코드로 그린 표식
export function itemArt(k) {
  k = String(k).replace(/\+\d$/, '');
  const a = artUrl('it-' + k, true);
  if (a) return a;
  const key = 'i:' + k;
  if (cache.has(key)) return cache.get(key);
  const d = itemDef(k), W = 128, r = rng(k);
  const [c, g] = canvas(W, W);
  const tre = !!TREASURES[k];
  const bg = g.createRadialGradient(W / 2, W / 2, 8, W / 2, W / 2, W * 0.7);
  bg.addColorStop(0, tre ? '#5a4318' : '#3a3530'); bg.addColorStop(1, '#120c07');
  g.fillStyle = bg; g.fillRect(0, 0, W, W);
  strokes(g, W, W, r, tre ? ['#f0d27a', '#8a6a16'] : ['#9a948a', '#4a4540'], 60, 20, 0.12);
  g.strokeStyle = tre ? '#f0d27a' : '#c9c2b2'; g.fillStyle = g.strokeStyle; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath();
  if (d?.slot === 'w') { g.moveTo(34, 94); g.lineTo(94, 34); g.moveTo(40, 74); g.lineTo(54, 88); g.stroke(); }
  else if (d?.slot === 'a') { g.moveTo(64, 28); g.lineTo(96, 40); g.lineTo(92, 76); g.quadraticCurveTo(80, 98, 64, 104); g.quadraticCurveTo(48, 98, 36, 76); g.lineTo(32, 40); g.closePath(); g.stroke(); }
  else { g.arc(64, 64, 22, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(64, 64, 8, 0, Math.PI * 2); g.fill(); }
  const url = c.toDataURL('image/png');
  cache.set(key, url); return url;
}
export const cityArt = city => artUrl('city-' + city.id) || cityPlaceholder(city);
export function emblemGlyph(fid) {
  const key = 'g:' + fid;
  if (cache.has(key)) return cache.get(key);
  const F = fac(fid), S = 96;
  const [c, g] = canvas(S, S);
  g.fillStyle = F.color2; g.font = '700 58px "Noto Serif KR", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(fid ? F.name[0] : '·', S / 2, S / 2 + 3);
  const url = c.toDataURL('image/png');
  cache.set(key, url); return url;
}
export const emblemMark = fid => artUrl('emblem-' + (fid || 'lord'), true) || emblemGlyph(fid);
export const emblem = fid => artUrl('emblem-' + (fid || 'lord'), true) || emblemPlaceholder(fid);
export const titleArt = () => artUrl('title') || titlePlaceholder();

// 전장 (2:3). kind: plains forest mountain river marsh ashland desert siege
const BF_TERRAIN = { ashland: 'ash' };
export function battlefieldPlaceholder(kind, terrain = 'plains') {
  const key = 'bf:' + kind + ':' + terrain;
  if (cache.has(key)) return cache.get(key);
  const W = 480, H = 720, r = rng(key), t = kind === 'siege' ? terrain : (BF_TERRAIN[kind] || kind);
  const [c, g] = canvas(W, H);
  const [s1, s2] = TERRAIN_SKY[t] || TERRAIN_SKY.plains;
  const [g1, g2] = TERRAIN_GROUND[t] || TERRAIN_GROUND.plains;
  const sky = g.createLinearGradient(0, 0, 0, H * 0.45);
  sky.addColorStop(0, mix(s2, '#0a0806', 0.35)); sky.addColorStop(1, s1);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  strokes(g, W, H * 0.4, r, [s1, s2, '#fff3d6'], 240, 60, 0.08);
  ridge(g, W, H * 0.36, 50, r, mix(s2, '#20252c', 0.5), 40);
  if (t === 'forest') for (let i = 0; i < 26; i++) { const x = r() * W, h = 60 + r() * 120; g.fillStyle = mix(g2, '#050805', 0.4 + r() * 0.3); g.beginPath(); g.moveTo(x, H * 0.42 - h); g.lineTo(x - 22, H * 0.44); g.lineTo(x + 22, H * 0.44); g.fill(); }
  if (kind === 'siege') {
    const col = mix(g2, '#0c0a08', 0.45); g.fillStyle = col;
    g.fillRect(0, H * 0.27, W, H * 0.16);
    for (let x = 0; x < W; x += 28) g.fillRect(x, H * 0.27 - 12, 16, 12);
    for (const tx of [W * 0.15, W * 0.78]) { g.fillRect(tx, H * 0.18, 46, H * 0.25); g.beginPath(); g.moveTo(tx - 6, H * 0.18); g.lineTo(tx + 23, H * 0.13); g.lineTo(tx + 52, H * 0.18); g.fill(); }
    g.fillStyle = '#0a0705'; g.beginPath(); g.arc(W / 2, H * 0.43, 34, Math.PI, 0); g.fill(); g.fillRect(W / 2 - 34, H * 0.43 - 1, 68, 2);
  }
  const gr = g.createLinearGradient(0, H * 0.42, 0, H);
  gr.addColorStop(0, g1); gr.addColorStop(1, g2);
  g.fillStyle = gr; g.fillRect(0, H * 0.42, W, H);
  if (t === 'river') { g.fillStyle = 'rgba(120,160,190,.35)'; g.beginPath(); g.moveTo(0, H * 0.55); g.bezierCurveTo(W * 0.3, H * 0.5, W * 0.6, H * 0.62, W, H * 0.56); g.lineTo(W, H * 0.62); g.bezierCurveTo(W * 0.6, H * 0.68, W * 0.3, H * 0.56, 0, H * 0.61); g.fill(); }
  if (t === 'ash') { g.strokeStyle = 'rgba(255,90,30,.55)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); let x = r() * W, y = H * (0.5 + r() * 0.5); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 60; y += r() * 30; g.lineTo(x, y); } g.stroke(); } }
  strokes(g, W, H, r, [g1, g2, '#000'], 300, 50, 0.1);
  vignette(g, W, H, 0.7);
  const url = c.toDataURL('image/jpeg', 0.8);
  cache.set(key, url); return url;
}
const BF_OF = { plains: 'plains', forest: 'forest', mountain: 'mountain', river: 'river', marsh: 'marsh', ash: 'ashland', desert: 'desert' };
export function battleArt(terrain, siege) {
  const kind = siege ? 'siege' : BF_OF[terrain] || 'plains';
  return artUrl('bf-' + kind) || battlefieldPlaceholder(kind, terrain);
}
