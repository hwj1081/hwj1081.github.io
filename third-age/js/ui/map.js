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
import { ordersTab, buildTab, officeTab } from './domestic.js';
import { goodOf, GOODS, orderOf, orderParts } from '../engine/realm.js';
import { threatOf, threatFrom, resetThreat } from '../engine/delegate.js';
import { cityFx } from '../engine/domestic.js';
import { idleOfficers } from '../engine/turn.js';
import { rosterScreen } from './roster.js';
import { planBattle, attackSources } from './battle.js';
import { attackers } from '../engine/battle.js';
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
  layer.append(img, roads, glow, clouds);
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
      h('span', { class: 'flag' }, h('img', { alt: '' })),
      h('span', { class: 'lbl' }, c.name));
    m.addEventListener('click', () => { if (!dragged) openCity(c.id); });
    markers[c.id] = m; marks.append(m);
  }
  function paintMarkers() {
    for (const c of CITIES) {
      const own = st.cities[c.id].owner, F = fac(own), m = markers[c.id];
      m.style.setProperty('--fc', F.color); m.style.setProperty('--fc2', F.color2);
      const im = m.querySelector('img'); im.src = emblemMark(own); im.classList.toggle('art', hasArt('emblem-' + (own || 'lord')));
      m.classList.toggle('mine', own === st.player);
      m.classList.toggle('neutral', !own);
      m.classList.toggle('ally', !!own && own !== st.player && level(st, st.player, own) === 'ally');
      m.classList.toggle('tgt', Object.values(st.orders).some(o => o.cmd === 'attack' && o.target === c.id));
    }
  }

  // 이동·확대 --------------------------------------------------------
  let scale = 1, tx = 0, ty = 0, dragged = false;
  const minScale = () => Math.max(vp.clientWidth / MW, vp.clientHeight / MH);
  function clamp() {
    scale = Math.min(2.2, Math.max(minScale(), scale));
    tx = Math.min(0, Math.max(vp.clientWidth - MW * scale, tx));
    ty = Math.min(0, Math.max(vp.clientHeight - MH * scale, ty));
  }
  function apply() {
    clamp();
    layer.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    const k = Math.min(1.25, Math.max(0.75, scale));
    vp.classList.toggle('far', scale < 0.8);
    for (const c of CITIES) markers[c.id].style.transform = `translate(${tx + c.x * scale}px,${ty + c.y * scale}px) scale(${k})`;
  }
  function centerOn(id, s = scale, smooth = false) {
    const c = cityById[id];
    const ntx = vp.clientWidth / 2 - c.x * s, nty = vp.clientHeight * 0.42 - c.y * s;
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
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      scale = s0 + (ns - s0) * e; tx = x0 + (ntx - x0) * e; ty = y0 + (nty - y0) * e; apply();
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
      h('div', { class: 'hud-name' }, h('b', {}, player.name), h('small', {}, `${dateText(st.date)} · ${season(st.date.m)}`)),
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
  const idleBtn = h('button', { class: 'btn small idle', onclick: nextIdle });
  const endBtn = h('button', { class: 'btn gold end', onclick: () => onEndTurn() }, '턴 종료');
  const bottom = h('footer', { class: 'hud bottom' },
    h('button', { class: 'btn small', onclick: () => onMenu() }, '메뉴'),
    h('button', { class: 'btn small', onclick: () => diplomacyScreen(st, { onChange: () => api.refresh() }) }, '외교'),
    h('button', { class: 'btn small', onclick: () => rosterScreen(st, { onChange: () => api.refresh(), onGo: id => { centerOn(id); openCity(id, 'officers'); } }) }, '장수'),
    idleBtn,
    endBtn);
  function paintIdle() {
    const n = idleOfficers(st).length;
    idleBtn.replaceChildren(n ? `명령 ${n}` : '명령 완료');
    idleBtn.classList.toggle('has', n > 0);
    endBtn.classList.toggle('ready', n === 0);
  }
  // 명령이 남은 장수가 있는 다음 도시를 연다
  function nextIdle() {
    const ids = idleOfficers(st);
    if (!ids.length) { centerOn(player.capital); return; }
    const cities = [...new Set(ids.map(id => st.officers[id].city))];
    const i = Math.max(0, cities.indexOf(sheetCity) + 1) % cities.length;
    centerOn(cities[i]); openCity(cities[i], 'orders');
  }

  const tools = h('div', { class: 'map-tools' },
    h('button', { 'aria-label': '수도로', title: '수도로', onclick: () => centerOn(st.factions[st.player].capital || player.capital, Math.max(scale, 1), true) }, icon('crown', 18)),
    h('button', { 'aria-label': '전체 지도', title: '전체 지도', onclick: () => scale > minScale() + 0.05 ? glide(minScale(), (vp.clientWidth - MW * minScale()) / 2, (vp.clientHeight - MH * minScale()) / 2) : centerOn(st.factions[st.player].capital || player.capital, 1, true) }, icon('map', 18)));
  root.replaceChildren(h('section', { class: 'screen map-screen' }, vp, top, tools, bottom));
  paintMarkers(); paintTop(); paintIdle();
  requestAnimationFrame(() => centerOn(player.capital, 1));

  // 도시 시트 --------------------------------------------------------
  let sheet = null, sheetCity = null, sheetTab = null, sheetShow = null, sheetRelease = null;
  function highlight(id) {
    roads.querySelectorAll('line').forEach(l => l.classList.toggle('hl', !!id && (l.dataset.a === id || l.dataset.b === id)));
    for (const k in markers) markers[k].classList.toggle('sel', k === id);
  }
  function openCity(id, tab = 'info') {
    sheet?.remove();
    const c = cityById[id], cs = st.cities[id], F = fac(cs.owner);
    highlight(id);
    const tabs = [['info', '정보'], ['orders', '명령'], ['officers', '장수'], ['build', '건물'], ['office', '관직']];
    sheetCity = id; sheetTab = null;
    const body = h('div', { class: 'sheet-body' });
    const tabBar = h('nav', { class: 'tabs' }, tabs.map(([k, n]) => h('button', { 'data-k': k, onclick: () => show(k) }, n)));
    function show(k) {
      tabBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
      const y = sheetTab === k ? body.scrollTop : 0;
      sheetTab = k;
      body.replaceChildren(TAB[k]());
      body.scrollTop = y;
    }
    sheetShow = show;
    const refresh = () => { show(sheetTab); paintTop(); paintIdle(); };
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
            const src = attackSources(st, id);
            const go = from => planBattle(st, from, id, { onDone: refresh });
            if (src.length === 1) return go(src[0]);
            const close = modal(h('div', {}, h('h2', {}, '어디에서 출정할까'), src.map(s => h('button', { class: 'cmd', onclick: () => { close(); go(s); } },
              h('span', { class: 'cn' }, cityById[s].name), h('small', {}, `출정할 수 있는 장수 ${attackers(st, s, st.player).length}명`)))));
          } }, '이 성을 공격') : null,
          h('div', { class: 'nb' }, h('span', {}, '이어진 곳'),
            neighbors(id).map(n => h('button', { class: 'chip', style: { '--fc': fac(st.cities[n].owner).color }, onclick: () => { centerOn(n); openCity(n); } }, cityById[n].name))));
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
    const art = h('div', { class: 'sheet-art' },
      h('img', { src: cityArt(c), alt: '' }),
      h('div', { class: 'sheet-title' },
        h('img', { class: 'emb', src: emblem(cs.owner), alt: '' }),
        h('div', {}, h('h2', {}, c.name), h('small', {}, F.name + (capitals.has(id) && cs.owner && fac(cs.owner).capital === id ? ' · 수도' : '')))),
      h('button', { class: 'x', 'aria-label': '닫기', onclick: closeSheet }, icon('close', 22)));
    sheet = h('div', { class: 'sheet panel' }, art, tabBar, body);
    swipeClose(art, closeSheet); swipeClose(tabBar, closeSheet);
    sheetRelease ||= onBack(closeSheet);
    root.querySelector('.map-screen').append(sheet);
    requestAnimationFrame(() => sheet.classList.add('in'));
    show(tab);
  }
  function closeSheet() {
    sheetRelease?.(); sheetRelease = null;
    if (!sheet) return;
    const s = sheet; sheet = null; sheetCity = null; highlight(null);
    s.classList.remove('in'); setTimeout(() => s.remove(), 220);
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
