// 지도 화면: 유화 지도 + 길 + 세력 깃발. 끌어서 이동, 두 손가락(또는 휠)으로 확대.
import { particles } from '../fx.js';
import { h, icon, fmt, modal, toast, fill, onBack, swipeClose } from './dom.js';
import { levyCap, canLevy, buyLevy, LEVY_COST } from '../engine/domestic.js';
import { sfx } from '../audio.js';
import { CITIES, ROADS, cityById, neighbors, TERRAIN } from '../data/cities.js';
import { FACTIONS, fac } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { artUrl, cityArt, emblem, emblemMark, hasArt } from '../art.js';
import { mapPlaceholder } from './mapbg.js';
import { miniCard, showCard } from './card.js';
import { dateText, season, cityOfficers, factionTroops, factionCities } from '../engine/state.js';
import { ordersTab, buildTab, officeTab, recommendAll } from './domestic.js';
import { goodOf, GOODS, orderOf, orderParts } from '../engine/realm.js';
import { threatOf, threatFrom, resetThreat } from '../engine/delegate.js';
import { cityFx } from '../engine/domestic.js';
import { idleOfficers } from '../engine/turn.js';
import { rosterScreen } from './roster.js';
import { planBattle, attackSources } from './battle.js';
import { attackers } from '../engine/battle.js';
import { marchTargets, marchOrder } from '../engine/troops.js';
import { troopPanel, pickMarchers } from './troops.js';
import { diplomacyScreen } from './diplomacy.js';
import { level, levelName, link, playerCanAttack } from '../engine/diplomacy.js';

const MW = 1536, MH = 1024;
const capitals = new Set(FACTIONS.map(f => f.capital));

export function mapScreen(root, st, { onEndTurn, onMenu }) {
  const player = fac(st.player);
  const vp = h('div', { class: 'map-vp' });
  const layer = h('div', { class: 'map-layer', style: { width: MW + 'px', height: MH + 'px' } });
  const img = h('img', { class: 'map-img', alt: '', draggable: 'false' });
  const roads = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  roads.setAttribute('viewBox', `0 0 ${MW} ${MH}`); roads.setAttribute('class', 'roads');
  roads.innerHTML = ROADS.map(([a, b]) => {
    const A = cityById[a], B = cityById[b];
    return `<line data-a="${a}" data-b="${b}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
  }).join('');
  const glow = h('div', { class: 'mordor-glow', style: { left: '1300px', top: '440px' } });
  const clouds = h('div', { class: 'clouds' });
  // 세력 영역: 성마다 세력 색을 흐리게 번지게 한다
  const NS = 'http://www.w3.org/2000/svg';
  const land = document.createElementNS(NS, 'svg');
  land.setAttribute('viewBox', `0 0 ${MW} ${MH}`); land.setAttribute('class', 'land');
  // 이번 달 명령 화살표 (출정·이동)
  const arrows = document.createElementNS(NS, 'svg');
  arrows.setAttribute('viewBox', `0 0 ${MW} ${MH}`); arrows.setAttribute('class', 'arrows');
  layer.append(img, land, roads, arrows, glow, clouds);
  const marks = h('div', { class: 'marks' });
  vp.append(layer, marks);
  const tint = h('div', { class: 'season-tint' });
  vp.append(tint);
  let snowStop = null, seasonNow = '';
  function paintSeason() {
    const s = season(st.date.m);
    if (s === seasonNow) return;
    seasonNow = s;
    vp.dataset.season = s;
    snowStop?.(); snowStop = null;
    snowStop = particles(vp, { 봄: 'petals', 여름: 'fireflies', 가을: 'leaves', 겨울: 'snow' }[s], { density: s === '겨울' ? 0.7 : 0.6 });
  }
  requestAnimationFrame(paintSeason);

  const mapUrl = artUrl('map');
  if (mapUrl) img.src = mapUrl; else mapPlaceholder().then(u => { img.src = u; });

  // 도시 깃발
  const markers = {};
  for (const c of CITIES) {
    const m = h('button', { class: 'mk' + (capitals.has(c.id) ? ' cap' : ''), 'data-id': c.id, 'aria-label': c.name },
      h('span', { class: 'hit' }),
      h('span', { class: 'flag' }, h('img', { alt: '' })),
      h('span', { class: 'lbl' }, c.name),
      h('span', { class: 'badge' }));
    m.addEventListener('click', () => { if (!dragged) tapCity(c.id); });
    markers[c.id] = m; marks.append(m);
  }
  const prevOwner = {};
  let threatKey = '', threatMap = {};
  function paintMarkers() {
    const idleBy = {};
    for (const id of idleOfficers(st)) idleBy[st.officers[id].city] = (idleBy[st.officers[id].city] || 0) + 1;
    const tk = `${st.date.y}-${st.date.m}`;
    if (tk !== threatKey) {
      threatKey = tk; threatMap = {}; resetThreat();
      for (const c of CITIES) if (st.cities[c.id].owner === st.player) threatMap[c.id] = threatOf(st, c.id);
    }
    for (const c of CITIES) {
      const own = st.cities[c.id].owner, F = fac(own), m = markers[c.id];
      if (c.id in prevOwner && prevOwner[c.id] !== own) { m.classList.remove('flip'); void m.offsetWidth; m.classList.add('flip'); setTimeout(() => m.classList.remove('flip'), 1600); }
      prevOwner[c.id] = own;
      const n = own === st.player ? idleBy[c.id] || 0 : 0;
      m.querySelector('.badge').textContent = n || '';
      m.classList.toggle('has-idle', n > 0);
      m.classList.toggle('danger', own === st.player && (threatMap[c.id] || 0) >= 0.6);
      m.style.setProperty('--fc', F.color); m.style.setProperty('--fc2', F.color2);
      const im = m.querySelector('img'); im.src = emblemMark(own); im.classList.toggle('art', hasArt('emblem-' + (own || 'lord')));
      m.classList.toggle('mine', own === st.player);
      m.classList.toggle('neutral', !own);
      m.classList.toggle('ally', !!own && own !== st.player && level(st, st.player, own) === 'ally');
      m.classList.toggle('tgt', Object.values(st.orders).some(o => o.cmd === 'attack' && o.target === c.id));
    }
    // 영역
    land.innerHTML = '<defs><filter id="lb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter></defs><g filter="url(#lb)">'
      + CITIES.filter(c => st.cities[c.id].owner).map(c => `<circle cx="${c.x}" cy="${c.y}" r="${62 + c.pop * 6}" fill="${st.cities[c.id].owner === st.player ? '#ffd85a' : fac(st.cities[c.id].owner).color}" opacity="${st.cities[c.id].owner === st.player ? .55 : .6}"/>`).join('') + '</g>';
    // 화살표: 같은 출발·도착은 하나로
    const seen = new Set(), segs = [];
    for (const [oid, o] of Object.entries(st.orders)) {
      const from = st.officers[oid]?.city, to = o.cmd === 'attack' ? o.target : o.cmd === 'move' ? o.to : null;
      if (!from || !to || seen.has(o.cmd + from + to)) continue;
      seen.add(o.cmd + from + to); segs.push([o.cmd, cityById[from], cityById[to]]);
    }
    for (const c of st.convoys || []) {
      const from = c.from.levy ?? st.officers[c.from.oid]?.city, to = c.to.levy ?? st.officers[c.to.oid]?.city;
      if (!from || !to || from === to || seen.has('move' + from + to)) continue;
      seen.add('move' + from + to); segs.push(['move', cityById[from], cityById[to]]);
    }
    arrows.innerHTML = '<defs><marker id="ah-a" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff7a4a"/></marker>'
      + '<marker id="ah-m" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9fd0ff"/></marker></defs>'
      + segs.map(([k, A, B]) => {
        const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        const x1 = A.x + ux * 14, y1 = A.y + uy * 14, x2 = B.x - ux * 20, y2 = B.y - uy * 20;
        const cx = (x1 + x2) / 2 - uy * L * 0.18, cy = (y1 + y2) / 2 + ux * L * 0.18;
        return `<path class="${k === 'attack' ? 'atk' : 'mov'}" d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" marker-end="url(#ah-${k === 'attack' ? 'a' : 'm'})"/>`;
      }).join('');
  }

  // 이동·확대 --------------------------------------------------------
  let scale = 1, tx = 0, ty = 0, dragged = false;
  let sheet = null, sheetCity = null, sheetTab = null, sheetShow = null, sheetRelease = null;
  const minScale = () => Math.max(vp.clientWidth / MW, vp.clientHeight / MH);
  // 가장자리 도시도 위·아래 막대에 가리지 않게, 지도를 조금 더 밀 수 있게 둔다. 시트가 열리면 시트 위 빈 곳까지 끌어올릴 수 있다
  const sheetTop = () => sheet && !sheet.classList.contains('away') ? (sheet.classList.contains('peek') ? vp.clientHeight - 84 - (sheet.offsetHeight || 300) : vp.clientHeight * 0.24) : vp.clientHeight;
  const pads = () => ({ x: 48, t: 70, b: sheet && !sheet.classList.contains('away') ? vp.clientHeight - sheetTop() + 40 : 84 });
  function clamp() {
    scale = Math.min(2.2, Math.max(minScale(), scale));
    const p = pads();
    tx = Math.min(p.x, Math.max(vp.clientWidth - MW * scale - p.x, tx));
    ty = Math.min(p.t, Math.max(vp.clientHeight - MH * scale - p.b, ty));
  }
  function apply(free = false) {
    if (!free) clamp();
    layer.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    const k = Math.min(1.25, Math.max(0.75, scale));
    vp.classList.toggle('far', scale < 0.8);
    for (const c of CITIES) markers[c.id].style.transform = `translate(${tx + c.x * scale}px,${ty + c.y * scale}px) scale(${k})`;
  }
  function centerOn(id, s = scale, smooth = false) {
    const c = cityById[id];
    const ntx = vp.clientWidth / 2 - c.x * s, nty = (sheet && !sheet.classList.contains('away') ? (84 + sheetTop()) / 2 + 20 : vp.clientHeight * 0.42) - c.y * s;
    if (smooth && typeof glide === 'function') return glide(s, ntx, nty);
    scale = s; tx = ntx; ty = nty; apply();
  }
  const pts = new Map();
  let start = null;
  vp.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { dragged = false; start = { x: e.clientX, y: e.clientY, tx, ty }; }
    if (pts.size === 2) start = pinchStart();
  });
  function pinchStart() {
    const [a, b] = [...pts.values()];
    const r = vp.getBoundingClientRect();
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top, scale, tx, ty, pinch: true };
  }
  const onMove = e => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (start.pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const ns = Math.min(2.2, Math.max(minScale(), start.scale * Math.hypot(a.x - b.x, a.y - b.y) / start.d));
      tx = start.mx - (start.mx - start.tx) * ns / start.scale; ty = start.my - (start.my - start.ty) * ns / start.scale; scale = ns;
      dragged = true; apply();
    } else if (!start.pinch) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) dragged = true;
      if (dragged) { tx = start.tx + dx; ty = start.ty + dy; apply(); }
    }
  };
  const onUp = e => {
    pts.delete(e.pointerId);
    if (pts.size === 1) { const [p] = pts.values(); start = { x: p.x, y: p.y, tx, ty }; }
    if (pts.size === 0) { start = null; setTimeout(() => { dragged = false; }, 0); }
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  vp.addEventListener('wheel', e => {
    e.preventDefault();
    const r = vp.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    const ns = Math.min(2.2, Math.max(minScale(), scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    tx = mx - (mx - tx) * ns / scale; ty = my - (my - ty) * ns / scale; scale = ns; apply();
  }, { passive: false });
  // 부드럽게 옮기기
  let anim = 0;
  function glide(ns, ntx, nty, ms = 320) {
    cancelAnimationFrame(anim);
    const s0 = scale, x0 = tx, y0 = ty, t0 = performance.now();
    scale = ns; tx = ntx; ty = nty; clamp(); ns = scale; ntx = tx; nty = ty; scale = s0; tx = x0; ty = y0;
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      scale = s0 + (ns - s0) * e; tx = x0 + (ntx - x0) * e; ty = y0 + (nty - y0) * e; apply(k < 1);
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function zoomAt(mx, my, ns) {
    ns = Math.min(2.2, Math.max(minScale(), ns));
    glide(ns, mx - (mx - tx) * ns / scale, my - (my - ty) * ns / scale);
  }
  let lastTap = 0;
  vp.addEventListener('click', e => {
    if (dragged || e.target.closest('.mk,.map-tools')) return;
    // 깃발을 정확히 누르지 않아도 가까운 도시를 연다
    const r0 = vp.getBoundingClientRect();
    let best = null, bd = 42;
    for (const c of CITIES) {
      const d = Math.hypot(tx + c.x * scale - (e.clientX - r0.left), ty + c.y * scale - 10 - (e.clientY - r0.top));
      if (d < bd) { bd = d; best = c.id; }
    }
    if (best) { lastTap = 0; tapCity(best); return; }
    const now = Date.now();
    if (now - lastTap < 320) {
      const r = vp.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, scale < 1.3 ? scale * 1.6 : minScale());
      lastTap = 0;
    } else lastTap = now;
  });
  const onResize = () => apply();
  window.addEventListener('resize', onResize);

  // 위·아래 막대 -----------------------------------------------------
  const top = h('header', { class: 'hud top' });
  let prevRes = null;
  function paintTop() {
    const me = st.factions[st.player];
    const nowRes = [me.gold, me.food, factionTroops(st, st.player)];
    fill(top, 
      h('img', { class: 'hud-emb', src: emblem(st.player), alt: '' }),
      h('div', { class: 'hud-name' }, h('b', {}, player.name), h('small', {}, `${dateText(st.date).replace(/^제3시대 /, '')} · ${season(st.date.m)}`)),
      h('div', { class: 'hud-res' },
        h('span', {}, icon('gold', 15), fmt(me.gold)),
        h('span', {}, icon('food', 15), fmt(me.food)),
        h('span', {}, icon('troops', 15), fmt(factionTroops(st, st.player)))));
    if (prevRes) top.querySelectorAll('.hud-res > span').forEach((sp, i) => {
      const d = nowRes[i] - prevRes[i];
      if (!d) return;
      sp.append(h('em', { class: 'delta ' + (d > 0 ? 'up' : 'down') }, (d > 0 ? '+' : '−') + fmt(Math.abs(d))));
    });
    prevRes = nowRes;
  }
  // 아래 막대: 아이콘 위, 글자 아래. 손가락으로 누르기 쉬운 크기
  const hb = (cls, ic, label, onclick, aria) => h('button', { class: 'hb ' + cls, onclick, 'aria-label': aria || label }, icon(ic, 22), h('span', { class: 'hb-l' }, label));
  const idleBtn = hb('idle', 'orders', '명령', nextIdle);
  const recBtn = hb('rec', 'spark', '추천', recAll, '모든 성 추천 명령');
  function recAll() { recommendAll(st, idleOfficers(st), () => api.refresh(), { onGo: id => openCity(id, 'orders') }); }
  const endBtn = h('button', { class: 'btn gold end', onclick: () => onEndTurn() }, '턴 종료');
  const bottom = h('footer', { class: 'hud bottom' },
    hb('', 'menu', '메뉴', () => onMenu()),
    hb('', 'diplo', '외교', () => diplomacyScreen(st, { onChange: () => api.refresh() })),
    hb('', 'people', '장수', () => rosterScreen(st, { onChange: () => api.refresh(), onGo: id => openCity(id, 'officers') })),
    idleBtn, recBtn,
    endBtn);
  function paintIdle() {
    const n = idleOfficers(st).length;
    idleBtn.querySelector('.hb-n')?.remove();
    if (n) idleBtn.append(h('em', { class: 'hb-n' }, n));
    idleBtn.querySelector('.hb-l').textContent = n ? '명령' : '완료';
    idleBtn.classList.toggle('has', n > 0);
    recBtn.disabled = !n;
    endBtn.classList.toggle('ready', n === 0);
  }
  // 명령이 남은 장수가 있는 다음 도시를 연다
  function nextIdle() {
    const ids = idleOfficers(st);
    if (!ids.length) { centerOn(player.capital); return; }
    const cities = [...new Set(ids.map(id => st.officers[id].city))];
    const i = Math.max(0, cities.indexOf(sheetCity) + 1) % cities.length;
    openCity(cities[i], 'orders');
  }

  const tools = h('div', { class: 'map-tools' },
    h('button', { 'aria-label': '도시 목록', title: '도시 목록', onclick: () => cityPicker() }, icon('city', 18)),
    h('button', { 'aria-label': '수도로', title: '수도로', onclick: () => centerOn(st.factions[st.player].capital || player.capital, Math.max(scale, 1), true) }, icon('crown', 18)),
    h('button', { 'aria-label': '전체 지도', title: '전체 지도', onclick: () => scale > minScale() + 0.05 ? glide(minScale(), (vp.clientWidth - MW * minScale()) / 2, (vp.clientHeight - MH * minScale()) / 2) : centerOn(st.factions[st.player].capital || player.capital, 1, true) }, icon('map', 18)));
  root.replaceChildren(h('section', { class: 'screen map-screen' }, vp, top, tools, bottom));
  paintMarkers(); paintTop(); paintIdle();
  requestAnimationFrame(() => centerOn(player.capital, 1));

  // 도시 시트 --------------------------------------------------------
  // 내 도시 차례: 수도 먼저, 그다음 지도 순서
  const myCities = () => {
    const cap = st.factions[st.player].capital;
    return CITIES.map(c => c.id).filter(id => st.cities[id].owner === st.player).sort((a, b) => (b === cap) - (a === cap));
  };
  function step(d) {
    const list = myCities();
    if (!list.length) return;
    const i = list.indexOf(sheetCity);
    const next = list[i < 0 ? 0 : (i + d + list.length) % list.length];
    openCity(next, sheetTab === 'peek' ? null : sheetTab, d);
  }
  // 도시 고르기: 내 도시(명령 남은 수·위협)와 다른 세력의 도시
  function cityPicker() {
    const idleBy = {};
    for (const id of idleOfficers(st)) idleBy[st.officers[id].city] = (idleBy[st.officers[id].city] || 0) + 1;
    const nIdle = Object.values(idleBy).reduce((a, b) => a + b, 0);
    let close;
    const go = id => { close(); openCity(id, st.cities[id].owner === st.player && sheetTab && sheetTab !== 'peek' ? sheetTab : null); };
    const row = id => {
      const cs = st.cities[id], t = threatMap[id] || 0, mine = cs.owner === st.player;
      const troops = cityOfficers(st, id).reduce((n, oid) => n + (st.officers[oid].faction === cs.owner && !st.officers[oid].hidden ? st.officers[oid].troops : 0), 0);
      return h('button', { class: 'pk-row' + (id === sheetCity ? ' cur' : ''), style: { '--fc': fac(cs.owner).color }, onclick: () => go(id) },
        h('img', { src: emblem(cs.owner), alt: '' }),
        h('span', { class: 'pk-n' }, h('b', {}, cityById[id].name), h('small', {}, (capitals.has(id) && cs.owner && fac(cs.owner).capital === id ? '수도 · ' : '') + `병력 ${fmt(troops)}`)),
        mine && t >= 0.35 ? h('span', { class: 'thr ' + (t >= 0.6 ? 'bad' : 'warn') }, t >= 0.6 ? '위험' : '주의') : null,
        mine && cs.policy ? h('span', { class: 'pk-tag' }, '위임') : null,
        mine && idleBy[id] ? h('span', { class: 'pk-idle' }, `명령 ${idleBy[id]}`) : null);
    };
    const mine = myCities();
    const others = FACTIONS.filter(f => f.id !== st.player).map(f => [f, CITIES.filter(c => st.cities[c.id].owner === f.id).map(c => c.id)]).filter(([, l]) => l.length);
    const neutral = CITIES.filter(c => !st.cities[c.id].owner).map(c => c.id);
    close = modal(h('div', { class: 'picker' },
      h('h2', {}, '도시 목록'),
      nIdle ? h('button', { class: 'btn gold wide', onclick: () => { close(); recAll(); } }, `모든 성 추천 명령 (${nIdle}명)`) : null,
      h('h4', { class: 'sec-h' }, `${player.name} · ${mine.length}성`),
      h('div', { class: 'pk-list' }, mine.map(row)),
      others.map(([f, l]) => h('details', { class: 'pk-fac' }, h('summary', {}, h('i', { style: { background: f.color } }), f.name, h('small', {}, `${l.length}성`)), h('div', { class: 'pk-list' }, l.map(row)))),
      neutral.length ? h('details', { class: 'pk-fac' }, h('summary', {}, h('i', { style: { background: '#555' } }), '주인 없는 땅', h('small', {}, `${neutral.length}성`)), h('div', { class: 'pk-list' }, neutral.map(row))) : null), { cls: 'tall' });
  }
  // 지도에서 성 누르기: 목적지 고르는 중이면 고르고, 아니면 작은 도시 창(peek)을 연다
  let pick = null;
  function tapCity(id) {
    if (pick) {
      if (!(id in pick.cands)) { toast('그 성은 고를 수 없습니다.'); return; }
      const p = pick; endPick(); p.onPick(id); return;
    }
    const full = sheet && !sheet.classList.contains('peek') && sheetCity && st.cities[id].owner === st.player;
    openCity(id, full ? sheetTab : null);
  }
  function startPick(title, cands, onPick) {
    endPick(true);
    const banner = h('div', { class: 'pick-banner' }, h('b', {}, title), h('button', { class: 'btn small', onclick: () => endPick() }, '취소'));
    pick = { cands, onPick, banner, release: onBack(() => endPick()) };
    root.querySelector('.map-screen').append(banner);
    sheet?.classList.add('away');
    for (const [k, label] of Object.entries(cands)) { markers[k].classList.add('cand'); markers[k].append(h('span', { class: 'cand-l' }, label)); }
    vp.classList.add('picking');
    // 후보 성(과 지금 성)이 모두 보이게 맞춘다
    const ks = [...Object.keys(cands), ...(sheetCity ? [sheetCity] : [])];
    if (ks.length) {
      const xs = ks.map(k => cityById[k].x), ys = ks.map(k => cityById[k].y);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const W = vp.clientWidth - 90, H = vp.clientHeight - 150 - 120 - 60; // 위 막대·알림, 아래 막대
      const ns = Math.max(minScale(), Math.min(1.4, W / Math.max(1, x1 - x0), H / Math.max(1, y1 - y0)));
      glide(ns, vp.clientWidth / 2 - (x0 + x1) / 2 * ns, 150 + 30 + H / 2 - (y0 + y1) / 2 * ns);
    }
  }
  function endPick(silent) {
    if (!pick) return;
    pick.banner.remove(); pick.release?.();
    for (const m of Object.values(markers)) { m.classList.remove('cand'); m.querySelector('.cand-l')?.remove(); }
    vp.classList.remove('picking');
    pick = null;
    if (!silent) { sheet?.classList.remove('away'); if (sheetCity) centerOn(sheetCity, scale, true); }
  }
  // 행동: 이동(행군)·공격
  function doMarch(city) {
    pickMarchers(st, city, ids => {
      const t = marchTargets(st, ids[0]);
      const cands = Object.fromEntries(Object.entries(t).map(([k, m]) => [k, m === 1 ? '1달' : `${m}달`]));
      if (!Object.keys(cands).length) return toast('갈 수 있는 우리 성이 없습니다.');
      startPick(`${ids.length === 1 ? officerById[ids[0]].name : ids.length + '명'} — 갈 성을 누르세요`, cands, to => {
        for (const id of ids) { const o = marchOrder(st, id, to); if (o) { st.orders[id] = o; delete st.officers[id].march; } }
        sfx('click'); toast(`${ids.length}명이 ${cityById[to].name}${t[to] > 1 ? `까지 ${t[to]}달에 걸쳐 행군합니다` : '로 옮깁니다'}.`);
        api.refresh(); openCity(city, null);
      });
    });
  }
  function attackTargets(city) {
    return neighbors(city).filter(n => st.cities[n].owner !== st.player && playerCanAttack(st, st.cities[n].owner) && attackSources(st, n).includes(city));
  }
  function doAttack(city) {
    const ts = attackTargets(city);
    if (!ts.length) return toast('칠 수 있는 이웃 성이 없습니다.');
    const go = t => planBattle(st, city, t, { onDone: () => api.refresh() });
    if (ts.length === 1) return go(ts[0]);
    startPick('칠 성을 누르세요', Object.fromEntries(ts.map(t => [t, fac(st.cities[t].owner).name || '주인 없음'])), go);
  }
  function highlight(id) {
    roads.querySelectorAll('line').forEach(l => l.classList.toggle('hl', !!id && (l.dataset.a === id || l.dataset.b === id)));
    for (const k in markers) markers[k].classList.toggle('sel', k === id);
  }
  // tab이 없으면 작은 창(peek): 요약과 행동 단추. '자세히'로 펼친다
  function openCity(id, tab = null, dir = 0) {
    const was = sheet;
    const c = cityById[id], cs = st.cities[id], F = fac(cs.owner);
    highlight(id);
    if (tab === 'officers') tab = 'info';
    const peek = !tab;
    const tabs = [['info', '개요'], ['orders', '명령'], ['build', '건물'], ['office', '관직']];
    sheetCity = id; sheetTab = null;
    const body = h('div', { class: 'sheet-body' });
    const idleHere = cs.owner === st.player ? idleOfficers(st).filter(oid => st.officers[oid].city === id).length : 0;
    const tabBar = h('nav', { class: 'tabs' }, tabs.map(([k, n]) => h('button', { 'data-k': k, onclick: () => show(k) }, n, k === 'orders' && idleHere ? h('em', { class: 'tab-n' }, idleHere) : null)));
    function show(k) {
      if (k === 'peek' || !k) { sheetTab = 'peek'; body.replaceChildren(peekView()); return; }
      sheet?.classList.remove('peek');
      tabBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
      const y = sheetTab === k ? body.scrollTop : 0;
      if (sheetTab === 'peek') requestAnimationFrame(() => centerOn(id, scale, true));
      sheetTab = k;
      body.replaceChildren(TAB[k]());
      body.scrollTop = y;
    }
    sheetShow = show;
    const refresh = () => { show(sheetTab); paintTop(); paintIdle(); paintMarkers(); const n = cs.owner === st.player ? idleOfficers(st).filter(oid => st.officers[oid].city === id).length : 0; const b = tabBar.querySelector('[data-k=orders]'); b.querySelector('.tab-n')?.remove(); if (n) b.append(h('em', { class: 'tab-n' }, n)); };
    const offs = () => cityOfficers(st, id).filter(oid => !st.officers[oid].hidden);
    const TAB = {
      info: () => {
        const gov = cs.governor && st.officers[cs.governor]?.city === id && officerById[cs.governor];
        const troops = offs().reduce((n, oid) => n + (st.officers[oid].faction === cs.owner ? st.officers[oid].troops : 0), 0);
        return h('div', { class: 'info' },
          h('p', { class: 'desc' }, c.desc),
          h('div', { class: 'kv' },
            kv('소속', h('span', { class: 'own', style: { '--fc': F.color, '--fc2': F.color2 } }, F.name)),
            kv('지형', TERRAIN[c.terrain]),
            kv('인구', '●'.repeat(c.pop) + '○'.repeat(5 - c.pop)),
            kv('방어', '■'.repeat(c.def) + '□'.repeat(5 - c.def)),
            kv('민심', h('span', { class: 'meter' }, h('i', { style: { width: cs.morale + '%' } })), ' ' + cs.morale),
            cs.owner ? kv('질서', h('span', { class: 'meter ord' + (orderOf(st, id) < 30 ? ' low' : '') }, h('i', { style: { width: orderOf(st, id) + '%' } })), ' ' + orderOf(st, id)) : null,
            cs.owner === st.player ? (() => { resetThreat(); const t = threatOf(st, id), f = threatFrom(st, id); const lv = t >= 0.6 ? ['위험', 'bad'] : t >= 0.35 ? ['주의', 'warn'] : ['낮음', 'ok'];
              return kv('위협', h('span', { class: 'thr ' + lv[1] }, lv[0]), f && t >= 0.35 ? h('small', { class: 'gd' }, ` ${cityById[f].name} 쪽 · ${Math.round(t * 100)}%`) : null); })() : null,
            goodOf(id) ? kv('특산', h('span', { class: 'good' }, GOODS[goodOf(id)].name), h('small', { class: 'gd' }, ' ' + GOODS[goodOf(id)].desc)) : null,
            kv('병력', fmt(troops)),
            cs.owner ? kv('수비대', `${fmt(cs.levy || 0)} / ${fmt(levyCap(st, id))}`) : null,
            kv('태수', gov ? gov.name : '없음')),
          cs.owner === st.player ? h('p', { class: 'note ordp' }, '질서 목표 ' + orderParts(st, id, cityFx(st, id)).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(' · ') + (orderOf(st, id) < 30 ? ' — 질서와 민심이 낮으면 소요가 일어난다.' : '')) : null,
          cs.owner === st.player ? (() => {
            const n = canLevy(st, id), full = (cs.levy || 0) >= levyCap(st, id) - 100;
            return h('div', { class: 'levy' },
              h('button', { class: 'btn wide', disabled: !n, onclick: () => { const got = buyLevy(st, id); if (got) { sfx('coin'); toast(`수비대 ${fmt(got)}명을 모았다.`); refresh(); } } },
                full ? '수비대가 가득 찼다' : `수비대 모집 +${fmt(n || 500)} (금 ${fmt((n || 500) * LEVY_COST)})`),
              h('small', { class: 'note' }, '수비대는 장수 없이도 성을 지킨다. 25명당 매달 금 1이 든다.'));
          })() : null,
          cs.owner && cs.owner !== st.player ? kv('관계', h('span', { class: 'rel ' + level(st, st.player, cs.owner) }, levelName(level(st, st.player, cs.owner))), link(st, st.player, cs.owner).truce > 0 ? ` 휴전 ${link(st, st.player, cs.owner).truce}달` : '') : null,
          cs.owner !== st.player && attackSources(st, id).length && !playerCanAttack(st, cs.owner) ? h('p', { class: 'note' }, `${link(st, st.player, cs.owner).ally ? '동맹' : '휴전'} 중이라 칠 수 없다. 외교에서 먼저 관계를 끊어야 한다.`) : null,
          cs.owner !== st.player && attackSources(st, id).length && playerCanAttack(st, cs.owner) ? h('button', { class: 'btn gold wide war', onclick: () => {
            planBattle(st, attackSources(st, id)[0], id, { onDone: refresh });
          } }, '이 성을 공격') : null,
          h('div', { class: 'nb' }, h('span', {}, '이어진 곳'),
            neighbors(id).map(n => h('button', { class: 'chip', style: { '--fc': fac(st.cities[n].owner).color }, onclick: () => openCity(n) }, cityById[n].name))),
          h('h4', { class: 'sec-h' }, '장수', cs.owner === st.player ? h('button', { class: 'btn small', style: { marginLeft: 'auto' }, onclick: () => troopPanel(st, id, refresh) }, '병력 옮기기') : null),
          TAB.officers());
      },
      officers: () => {
        const list = offs();
        if (!list.length) return h('p', { class: 'empty' }, '이곳에 알려진 장수가 없습니다.');
        const grp = k => list.filter(oid => k(st.officers[oid]));
        const grid = ids => h('div', { class: 'card-grid' }, ids.map(oid => miniCard(st, oid, () => showCard(st, oid, { onChange: refresh }))));
        const own = grp(o => o.faction && o.status !== 'captive'), free = grp(o => o.status === 'free'), cap = grp(o => o.status === 'captive');
        return h('div', {},
          own.length ? grid(own) : null,
          free.length ? h('h4', { class: 'sec-h' }, '재야 인재', h('span', { class: 'tag free' }, cs.owner === st.player ? '명령 탭의 "등용"으로 맞아들인다' : '')) : null,
          free.length ? grid(free) : null,
          cap.length ? h('h4', { class: 'sec-h' }, '갇힌 포로') : null,
          cap.length ? grid(cap) : null);
      },
      build: () => buildTab(st, id),
      orders: () => ordersTab(st, id, refresh),
      office: () => officeTab(st, id, refresh),
    };
    function peekView() {
      const own = cs.owner === st.player;
      const list = offs().filter(oid => st.officers[oid].faction === cs.owner && cs.owner);
      const troops = list.reduce((n, oid) => n + st.officers[oid].troops, 0);
      const idleN = own ? idleOfficers(st).filter(oid => st.officers[oid].city === id).length : 0;
      let thr = null;
      if (own) { resetThreat(); const t = threatOf(st, id); thr = t >= 0.6 ? ['위험', 'bad'] : t >= 0.35 ? ['주의', 'warn'] : null; }
      const chip = (k, v, cls = '') => h('span', { class: 'pk-chip ' + cls }, h('small', {}, k), h('b', {}, v));
      const goings = own ? Object.entries(st.orders).filter(([oid, o]) => st.officers[oid].city === id && (o.cmd === 'move' || o.cmd === 'attack'))
        .map(([oid, o]) => `${officerById[oid].name} → ${cityById[o.dest || o.to || o.target].name}${o.cmd === 'attack' ? ' 공격' : o.dest ? ' 행군' : ''}`) : [];
      const conv = (st.convoys || []).filter(x => (x.from.levy ?? st.officers[x.from.oid]?.city) === id).length;
      const act = (ic, label, onclick, extra = {}) => h('button', { class: 'pk-act' + (extra.cls ? ' ' + extra.cls : ''), disabled: extra.disabled, onclick }, h('span', { class: 'pk-ic' }, ic), h('span', {}, label), extra.n ? h('em', { class: 'hb-n' }, extra.n) : null);
      const ats = attackTargets(id);
      return h('div', { class: 'peek-v' },
        h('div', { class: 'pk-chips' },
          chip('병력', fmt(troops)), cs.owner ? chip('수비대', fmt(cs.levy || 0)) : null, chip('장수', list.length + '명'), chip('민심', cs.morale),
          thr ? h('span', { class: 'thr ' + thr[1] }, thr[0]) : null,
          !own && cs.owner ? h('span', { class: 'rel ' + level(st, st.player, cs.owner) }, levelName(level(st, st.player, cs.owner))) : null),
        goings.length || conv ? h('p', { class: 'pk-going' }, [...goings, conv ? `병력 보냄 ${conv}건` : null].filter(Boolean).join(' · ')) : null,
        own ? h('div', { class: 'pk-acts' },
          act('📋', '명령', () => show('orders'), { n: idleN, cls: idleN ? 'hot' : '' }),
          act('🚶', '이동·행군', () => doMarch(id)),
          act('⇄', '병력 옮기기', () => troopPanel(st, id, refresh)),
          act('⚔', '공격', () => doAttack(id), { disabled: !ats.length }),
          act('✦', '추천', () => recommendAll(st, idleOfficers(st).filter(oid => st.officers[oid].city === id), refresh), { disabled: !idleN }),
          act('▲', '자세히', () => show('info')))
        : h('div', { class: 'pk-acts' },
          act('⚔', '이 성 공격', () => { const src = attackSources(st, id); if (src.length) planBattle(st, src[0], id, { onDone: refresh }); }, { disabled: !attackSources(st, id).length || (cs.owner && !playerCanAttack(st, cs.owner)), cls: 'war' }),
          act('▲', '자세히', () => show('info'))));
    }
    const mine = myCities(), mi = mine.indexOf(id);
    const art = h('div', { class: 'sheet-art' + (dir ? (dir > 0 ? ' from-r' : ' from-l') : '') },
      h('img', { src: cityArt(c), alt: '' }),
      mine.length > 1 || mi < 0 ? h('div', { class: 'sheet-nav' },
        h('button', { 'aria-label': '이전 도시', onclick: () => step(-1) }, '‹'),
        h('button', { class: 'pick', onclick: () => cityPicker() }, mi >= 0 ? `${mi + 1} / ${mine.length}` : '내 도시'),
        h('button', { 'aria-label': '다음 도시', onclick: () => step(1) }, '›')) : null,
      h('div', { class: 'sheet-title', onclick: () => cityPicker() },
        h('img', { class: 'emb', src: emblem(cs.owner), alt: '' }),
        h('div', {}, h('h2', {}, c.name), h('small', {}, F.name + (capitals.has(id) && cs.owner && fac(cs.owner).capital === id ? ' · 수도' : '')))),
      h('button', { class: 'x', 'aria-label': '닫기', onclick: closeSheet }, icon('close', 22)));
    sheet = h('div', { class: 'sheet panel' + (was ? ' in' : '') + (peek ? ' peek' : '') }, art, tabBar, body);
    const collapse = () => { if (!sheet || sheet.classList.contains('peek')) return closeSheet(); sheet.classList.add('peek'); show('peek'); requestAnimationFrame(() => centerOn(id, scale, true)); };
    swipeClose(art, collapse); swipeClose(tabBar, collapse);
    art.prepend(h('button', { class: 'sheet-grip', 'aria-label': '창 크기', onclick: () => sheet.classList.contains('peek') ? show('info') : collapse() }));
    // 그림을 옆으로 밀면 이전·다음 내 도시
    let sx = null, sy = 0;
    art.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    art.addEventListener('touchend', e => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 60 && Math.abs(dy) < 50) step(dx < 0 ? 1 : -1);
      else if (dy < -50 && Math.abs(dx) < 50 && sheet?.classList.contains('peek')) show('info');
    });
    sheetRelease ||= onBack(closeSheet);
    root.querySelector('.map-screen').append(sheet);
    was?.remove();
    if (!was) requestAnimationFrame(() => sheet.classList.add('in'));
    show(tab || 'peek');
    requestAnimationFrame(() => centerOn(id, Math.max(scale, minScale()), true));
  }
  function closeSheet() {
    sheetRelease?.(); sheetRelease = null;
    if (!sheet) return;
    const s = sheet; sheet = null; sheetCity = null; highlight(null);
    s.classList.remove('in'); setTimeout(() => s.remove(), 220);
    glide(scale, tx, ty);
  }
  const kv = (k, ...v) => h('div', { class: 'kvr' }, h('span', {}, k), h('b', {}, ...v));

  const api = {
    refresh() { paintSeason(); paintMarkers(); paintTop(); paintIdle(); if (sheet && sheetShow) sheetShow(sheetTab); },
    destroy() {
      snowStop?.();
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp); window.removeEventListener('resize', onResize);
    },
    closeSheet, openCity, toast,
  };
  return api;
}
