import { REGIONS, LINKS, TERRAIN } from '../data/regions.js';
import { FACTIONS, factionInfo } from '../data/factions.js';

const W = 1000, H = 820;
const NS = 'http://www.w3.org/2000/svg';
const MIN_W = 220, MAX_W = 1100;
const LABEL_RIGHT = new Set(['osgiliath']); // 이름표를 오른쪽에 표시할 거점 (겹침 방지)

// 지형 장식 (산맥, 강, 바다, 숲)
const SEA = '0,0 30,0 25,120 45,200 30,260 70,320 160,440 260,540 360,620 430,690 500,720 570,730 600,760 560,770 480,765 420,800 430,820 0,820';
const MOUNTAINS = [
  [[470, 40], [468, 150], [462, 260], [440, 340], [400, 420]],          // 안개산맥
  [[405, 565], [470, 575], [540, 585], [585, 600]],                     // 백색산맥
  [[690, 480], [720, 520], [735, 600], [760, 660], [860, 690]],         // 에펠 두아스
  [[705, 470], [790, 480], [880, 485]],                                  // 에레드 리수이
  [[560, 60], [640, 60], [720, 60], [800, 65], [880, 70]],               // 회색산맥
];
const RIVERS = [
  [[505, 130], [510, 200], [530, 290], [525, 360], [565, 440], [615, 500], [640, 565], [625, 640], [615, 700], [595, 760]], // 안두인
  [[380, 480], [340, 520], [300, 560]],                                  // 아이센
];
const FORESTS = [
  { cx: 610, cy: 230, rx: 70, ry: 130, label: '어둠숲' },
  { cx: 430, cy: 440, rx: 28, ry: 30 },
  { cx: 490, cy: 340, rx: 30, ry: 26 },
  { cx: 200, cy: 270, rx: 30, ry: 18, label: '묵은숲' },
];
const LAKES = [
  { cx: 900, cy: 230, rx: 55, ry: 32, label: '룬 내해' },
  { cx: 718, cy: 165, rx: 8, ry: 18 },
];
const MORDOR = '690,470 880,470 905,560 870,690 730,650 705,560';

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

function pts(arr) { return arr.map(p => p.join(',')).join(' '); }

function drawMountains(g, line) {
  for (let i = 0; i < line.length - 1; i++) {
    const [x1, y1] = line[i], [x2, y2] = line[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.floor(len / 16));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const x = x1 + (x2 - x1) * t + (k % 2 ? 3 : -3), y = y1 + (y2 - y1) * t;
      el('path', { d: `M${x - 7},${y + 5} L${x},${y - 7} L${x + 7},${y + 5}`, class: 'mtn' }, g);
    }
  }
}

export function createMap(svg, onSelect) {
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const defs = el('defs', {}, svg);
  defs.innerHTML = `
    <radialGradient id="parch" cx="50%" cy="45%" r="75%">
      <stop offset="0%" stop-color="#f3e7c8"/><stop offset="100%" stop-color="#d9c294"/>
    </radialGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="3"/></filter>`;

  const base = el('g', {}, svg);
  el('rect', { x: -500, y: -500, width: W + 1000, height: H + 1000, fill: '#9fb3b0' }, base);
  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#parch)' }, base);
  el('polygon', { points: MORDOR, class: 'mordor' }, base);
  el('polygon', { points: SEA, class: 'sea' }, base);
  for (const l of LAKES) {
    el('ellipse', { cx: l.cx, cy: l.cy, rx: l.rx, ry: l.ry, class: 'sea' }, base);
    if (l.label) el('text', { x: l.cx, y: l.cy + 4, class: 'deco-label' }, base).textContent = l.label;
  }
  for (const f of FORESTS) {
    el('ellipse', { cx: f.cx, cy: f.cy, rx: f.rx, ry: f.ry, class: 'forest' }, base);
    if (f.label) el('text', { x: f.cx + 20, y: f.cy + 60, class: 'deco-label' }, base).textContent = f.label;
  }
  for (const r of RIVERS) el('polyline', { points: pts(r), class: 'river' }, base);
  for (const m of MOUNTAINS) drawMountains(base, m);
  el('text', { x: 80, y: 560, class: 'deco-label sea-label' }, base).textContent = '대해';

  const linkLayer = el('g', {}, svg);
  for (const [a, b] of LINKS) {
    const A = REGIONS[a], B = REGIONS[b];
    el('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'link', 'data-a': a, 'data-b': b }, linkLayer);
  }
  const orderLayer = el('g', {}, svg);
  const nodeLayer = el('g', {}, svg);
  const fxLayer = el('g', { class: 'fx' }, svg);

  // 시점(viewBox) 관리
  const vb = { x: 0, y: 0, w: W, h: H };
  const apply = () => svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const aspect = () => { const r = svg.getBoundingClientRect(); return r.height / r.width || 1; };
  function clamp() {
    vb.w = Math.min(MAX_W, Math.max(MIN_W, vb.w));
    vb.h = vb.w * aspect();
    // 지도 밖으로 15% 이상 벗어나지 않게 한다 (화면이 지도보다 크면 가운데 정렬)
    const lim = (v, size, full) => size >= full ? (full - size) / 2 : Math.min(full - size * 0.85, Math.max(-size * 0.15, v));
    vb.x = lim(vb.x, vb.w, W);
    vb.y = lim(vb.y, vb.h, H);
    apply();
  }
  function zoomAt(factor, cx, cy) {
    const r = svg.getBoundingClientRect();
    const fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height;
    const px = vb.x + fx * vb.w, py = vb.y + fy * vb.h;
    vb.w = Math.min(MAX_W, Math.max(MIN_W, vb.w * factor));
    vb.h = vb.w * aspect();
    vb.x = px - fx * vb.w; vb.y = py - fy * vb.h;
    clamp();
  }
  function centerOn(id, w = 460) {
    const R = REGIONS[id];
    vb.w = w; vb.h = w * aspect();
    vb.x = R.x - vb.w / 2; vb.y = R.y - vb.h / 2;
    clamp();
  }

  // 터치/마우스 입력: 한 손가락 드래그 = 이동, 두 손가락 = 확대/축소, 짧은 탭 = 선택
  const ptrs = new Map();
  let moved = 0, pinch = null;
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) moved = 0;
    if (ptrs.size === 2) pinch = null;
  });
  svg.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const r = svg.getBoundingClientRect();
    if (ptrs.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      moved += Math.abs(dx) + Math.abs(dy);
      vb.x -= dx * vb.w / r.width; vb.y -= dy * vb.h / r.height;
      clamp();
    }
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinch) {
        zoomAt(pinch.d / d, mx, my);
        vb.x -= (mx - pinch.mx) * vb.w / r.width; vb.y -= (my - pinch.my) * vb.h / r.height;
        clamp();
      }
      pinch = { d, mx, my };
      moved = 999;
    }
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0 && moved < 10) {
      const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-id]');
      onSelect(t ? t.dataset.id : null);
    }
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; moved = 999; });
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY > 0 ? 1.12 : 0.89, e.clientX, e.clientY); }, { passive: false });
  window.addEventListener('resize', clamp);

  function render(s, selected) {
    const freeAt = new Set(Object.values(s.officers).filter(o => o.status === 'free').map(o => o.region));
    nodeLayer.textContent = '';
    orderLayer.textContent = '';
    // 원정대: 자유민족 플레이어는 위치와 계획을, 어둠의 플레이어는 최근 목격지만 본다
    const ring = s.ring, active = ring.status === 'hidden' || ring.status === 'travel';
    const freeSide = FACTIONS[s.player].side === 'free';
    const ringAt = active && freeSide ? ring.region : null;
    const seenAt = active && !freeSide && ring.lastSeen && s.turn - ring.lastSeen.turn <= 3 ? ring.lastSeen.rid : null;
    if (ringAt && ring.plan.to) {
      const A = REGIONS[ringAt], B = REGIONS[ring.plan.to];
      el('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'arrow ring' }, orderLayer);
    }
    for (const [rid, o] of Object.entries(s.orders)) {
      if (!o.target || s.regions[rid].owner !== s.player) continue;
      const A = REGIONS[rid], B = REGIONS[o.target];
      const len = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;
      const x2 = B.x - ux * 16, y2 = B.y - uy * 16;
      el('line', { x1: A.x + ux * 14, y1: A.y + uy * 14, x2, y2, class: 'arrow ' + o.type }, orderLayer);
      el('path', { d: `M${x2 + ux * 6},${y2 + uy * 6} L${x2 - ux * 8 - uy * 7},${y2 - uy * 8 + ux * 7} L${x2 - ux * 8 + uy * 7},${y2 - uy * 8 - ux * 7}Z`, class: 'head ' + o.type }, orderLayer);
    }
    const adj = new Set();
    for (const line of linkLayer.children) {
      const on = selected && (line.dataset.a === selected || line.dataset.b === selected);
      line.classList.toggle('active', !!on);
      if (on) adj.add(line.dataset.a === selected ? line.dataset.b : line.dataset.a);
    }
    for (const R of Object.values(REGIONS)) {
      const st = s.regions[R.id];
      const f = factionInfo(st.owner);
      const mine = st.owner === s.player;
      const capital = FACTIONS[st.owner]?.capital === R.id;
      const g = el('g', { 'data-id': R.id, class: 'node' + (mine ? ' mine' : '') + (adj.has(R.id) ? ' adj' : '') }, nodeLayer);
      el('circle', { cx: R.x, cy: R.y, r: 22, class: 'hit' }, g);
      if (R.id === selected) el('circle', { cx: R.x, cy: R.y, r: 20, class: 'sel' }, g);
      el('circle', { cx: R.x, cy: R.y, r: capital ? 13 : 10, fill: f.color, class: 'dot' }, g);
      const icon = TERRAIN[R.terrain].icon;
      if (icon) el('text', { x: R.x, y: R.y + 4, class: 'ticon' }, g).textContent = icon;
      if (capital) el('text', { x: R.x, y: R.y - 15, class: 'crown' }, g).textContent = '★';
      const side = LABEL_RIGHT.has(R.id);
      el('text', side ? { x: R.x + 14, y: R.y + 14, class: 'label side' }
                      : { x: R.x, y: R.y + (capital ? 27 : 24), class: 'label' }, g).textContent = R.name;
      const k = st.troops >= 1000 ? (st.troops / 1000).toFixed(st.troops >= 10000 ? 0 : 1) + 'k' : st.troops;
      el('text', { x: R.x + 13, y: R.y - 8, class: 'troop' }, g).textContent = k;
      if (R.id === ringAt) el('text', { x: R.x, y: R.y - 28, class: 'ringmark' }, g).textContent = '💍';
      if (R.id === seenAt) el('text', { x: R.x, y: R.y - 28, class: 'ringmark' }, g).textContent = '👁️';
      if (freeAt.has(R.id)) el('text', { x: R.x - 15, y: R.y + 12, class: 'ordered' }, g).textContent = '👤';
      if (s.orders[R.id] && mine) el('text', { x: R.x - 15, y: R.y - 8, class: 'ordered' }, g).textContent = '📜';
      else if (mine && s.delegate?.[R.id]) el('text', { x: R.x - 15, y: R.y - 8, class: 'ordered' }, g).textContent = '🤖';
    }
  }

  // 주인이 바뀐 거점을 몇 초간 깜빡인다. cls: gain(내가 얻음) / loss(잃음) / other
  function flash(items) {
    fxLayer.textContent = '';
    for (const { rid, cls } of items) {
      const R = REGIONS[rid];
      el('circle', { cx: R.x, cy: R.y, r: 18, class: `flash ${cls}` }, fxLayer);
    }
    clearTimeout(flash.t);
    flash.t = setTimeout(() => { fxLayer.textContent = ''; }, 3600);
  }

  return { render, centerOn, flash, fit: () => { vb.x = 0; vb.y = 0; vb.w = W; clamp(); } };
}
