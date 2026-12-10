// 장수 명부: 우리 장수 전체 + 포로. 정렬·거르기, 병력·장비 한눈에, 여러 명을 한 번에 옮기기
import { h, icon, fmt, modal, fill, toast } from './dom.js';
import { officerById, STAT_NAMES, RANKS } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { itemDef, SLOTS } from '../data/items.js';
import { portrait, itemArt } from '../art.js';
import { showCard } from './card.js';
import { captives, persuadeChance, handledThisMonth } from '../engine/officers.js';
import { troopCap, canOrder, moveTargets } from '../engine/domestic.js';
import { j } from '../josa.js';

const SORTS = [
  ['lv', '레벨', o => o.level * 1000 + o.exp],
  ['tr', '병력', o => o.troops],
  ['need', '병력 빈 곳', (o, st, id) => troopCap(st, id) - o.troops],
  ['loy', '충성', o => -o.loyalty],
  ...STAT_NAMES.map((n, i) => ['s' + i, n, o => o.s[i]]),
];
const FILTERS = [
  ['all', '전체', () => true],
  ['idle', '명령 대기', (o, st, id) => canOrder(st, id) && !st.orders[id] && !st.cities[o.city].policy],
  ['low', '병력 부족', (o, st, id) => o.status === 'serving' && o.troops < troopCap(st, id) * 0.6],
  ['hurt', '부상', o => o.status === 'injured'],
  ['loy', '충성 낮음', o => o.loyalty < 60],
];
let sortKey = 'lv', filterKey = 'all', cityKey = '';

export function rosterScreen(st, { onChange, onGo } = {}) {
  const box = h('div', { class: 'roster scroll' });
  let close, picking = false;
  const sel = new Set();
  const changed = () => { draw(); onChange?.(); };
  const orderTxt = id => {
    const o = st.orders[id];
    if (!o) return null;
    return o.cmd === 'move' ? `→ ${cityById[o.to].name}` : o.cmd === 'attack' ? `⚔ ${cityById[o.target].name}` : '명령 받음';
  };
  function row(id, extra, { captive = false } = {}) {
    const o = officerById[id], live = st.officers[id];
    const cap = captive ? 0 : troopCap(st, id), ratio = cap ? Math.min(1, live.troops / cap) : 0;
    const gear = Object.keys(SLOTS).map(k => live.eq?.[k]).filter(Boolean);
    const can = !captive && canOrder(st, id);
    const on = sel.has(id);
    const tags = [
      live.status === 'injured' ? h('span', { class: 'tag cap' }, `부상 ${live.injured || ''}달`) : null,
      live.status === 'hostage' ? h('span', { class: 'tag' }, '인질') : null,
      !captive && live.loyalty < 60 ? h('span', { class: 'tag warn' }, `충성 ${live.loyalty}`) : null,
      orderTxt(id) ? h('span', { class: 'tag ok' }, orderTxt(id)) : null,
    ];
    return h('div', { class: 'orow rs' + (on ? ' picked' : '') + (picking && !can ? ' dim' : ''), onclick: () => {
      if (picking) { if (!can) return toast('지금 명령할 수 없는 장수다.'); on ? sel.delete(id) : sel.add(id); return draw(); }
      showCard(st, id, { onChange: changed });
    } },
      picking ? h('span', { class: 'pickbox' + (on ? ' on' : '') }, on ? '✓' : '') : null,
      h('img', { class: 'face-s', src: portrait(o, true), alt: '' }),
      h('div', { class: 'on' },
        h('b', {}, o.name, h('span', { class: 'lvs' }, ` Lv${live.level}`), h('span', { class: 'rk r-' + (live.rank || o.rank) }, RANKS[live.rank || o.rank].name), ...tags),
        captive ? h('small', {}, extra) : h('div', { class: 'tr-line' },
          icon(o.unit, 13),
          h('span', { class: 'tbar' + (ratio < 0.6 ? ' low' : ratio < 0.9 ? ' mid' : '') }, h('i', { style: { width: Math.round(ratio * 100) + '%' } })),
          h('small', {}, `${fmt(live.troops)}/${fmt(cap)}`)),
        !captive ? h('small', { class: 'sub' }, picking ? null : h('button', { class: 'city-link', onclick: e => { e.stopPropagation(); close(); onGo?.(live.city); } }, cityById[live.city].name + ' ›'), picking ? cityById[live.city].name + ' · ' : ' · ', extra) : null,
        gear.length ? h('span', { class: 'gear' }, gear.map(k => h('img', { src: itemArt(k), alt: itemDef(k)?.name || '', title: itemDef(k)?.name || '' }))) : null),
      captive && !picking ? h('button', { class: 'btn small ghost', onclick: e => { e.stopPropagation(); close(); onGo?.(live.city); } }, cityById[live.city].name) : null);
  }
  // 고른 장수들을 한 도시로: 이웃한 아군 도시로만 갈 수 있다 (한 달에 한 칸)
  function moveSel() {
    const ids = [...sel];
    const reach = {};
    for (const id of ids) for (const c of moveTargets(st, id)) (reach[c] ||= []).push(id);
    const opts = Object.entries(reach).sort((a, b) => b[1].length - a[1].length);
    let c2;
    c2 = modal(h('div', {}, h('h2', {}, `${ids.length}명을 어디로`),
      opts.length ? opts.map(([c, who]) => h('button', { class: 'cmd', onclick: () => {
        for (const id of who) st.orders[id] = { cmd: 'move', to: c };
        toast(`${who.length}명이 ${j(cityById[c].name, '으로/로')} 옮긴다.` + (who.length < ids.length ? ` ${ids.length - who.length}명은 이웃이 아니라 남는다.` : ''));
        sel.clear(); picking = false; c2(); changed();
      } }, h('span', { class: 'cn' }, cityById[c].name), h('span', { class: 'cs' }, `${who.length} / ${ids.length}명`),
        h('small', {}, who.length < ids.length ? `갈 수 있는 장수: ${who.map(id => officerById[id].name).join(', ')}` : '모두 갈 수 있다')))
        : h('p', { class: 'note' }, '고른 장수들이 함께 갈 수 있는 이웃 아군 도시가 없다.'),
      h('p', { class: 'note' }, '이동은 이웃한 우리 도시로 한 달에 한 칸이다. 하던 명령은 이동으로 바뀐다.')));
  }
  function draw() {
    const fn = SORTS.find(s => s[0] === sortKey)[2], ff = FILTERS.find(f => f[0] === filterKey)[2];
    const all = Object.keys(st.officers).filter(id => st.officers[id].faction === st.player && st.officers[id].status !== 'dead');
    const cities = [...new Set(all.map(id => st.officers[id].city))].sort((a, b) => all.filter(x => st.officers[x].city === b).length - all.filter(x => st.officers[x].city === a).length);
    if (cityKey && !cities.includes(cityKey)) cityKey = '';
    const mine = all.filter(id => ff(st.officers[id], st, id) && (!cityKey || st.officers[id].city === cityKey))
      .sort((a, b) => fn(st.officers[b], st, b) - fn(st.officers[a], st, a));
    const caps = captives(st);
    const statTxt = live => sortKey.startsWith('s') ? `${STAT_NAMES[+sortKey[1]]} ${live.s[+sortKey[1]]} · ` : '';
    const cnt = k => all.filter(id => FILTERS.find(f => f[0] === k)[2](st.officers[id], st, id)).length;
    fill(box,
      h('h2', {}, `우리 장수 ${all.length}명`),
      h('div', { class: 'rs-filters' }, FILTERS.map(([k, n]) => {
        const c = k === 'all' ? all.length : cnt(k);
        return h('button', { class: 'chip' + (k === filterKey ? ' on' : ''), disabled: k !== 'all' && !c, onclick: () => { filterKey = k; draw(); } }, n, h('em', {}, c));
      })),
      h('div', { class: 'rs-bar' },
        h('select', { class: 'rs-city', onchange: e => { cityKey = e.target.value; draw(); } },
          h('option', { value: '' }, '모든 도시'), cities.map(c => h('option', { value: c, ...(c === cityKey ? { selected: true } : {}) }, `${cityById[c].name} (${all.filter(x => st.officers[x].city === c).length})`))),
        h('select', { class: 'rs-sort', onchange: e => { sortKey = e.target.value; draw(); } },
          SORTS.map(([k, n]) => h('option', { value: k, ...(k === sortKey ? { selected: true } : {}) }, n + ' 순'))),
        h('button', { class: 'btn small' + (picking ? ' gold' : ''), onclick: () => { picking = !picking; sel.clear(); draw(); } }, picking ? '고르기 끝' : '여러 명 이동')),
      picking ? h('p', { class: 'note' }, '옮길 장수를 누르고 아래 "이동"을 누르세요.') : null,
      mine.length ? h('div', { class: 'olist' }, mine.map(id => {
        const live = st.officers[id];
        return row(id, `${statTxt(live)}${UNIT_TRAIN(live)}`);
      })) : h('p', { class: 'empty' }, '조건에 맞는 장수가 없습니다.'),
      !picking && caps.length ? h('h4', { class: 'sec-h' }, `포로 ${caps.length}명`) : null,
      !picking && caps.length ? h('div', { class: 'olist' }, caps.map(id => {
        const p = persuadeChance(st, id);
        return row(id, handledThisMonth(st, id) ? '이번 달 설득함' : p > 0 ? `설득 ${Math.round(p * 100)}% — 눌러서 처분` : '설득 불가 — 눌러서 처분', { captive: true });
      })) : null,
      picking ? h('div', { class: 'rs-foot' },
        h('span', {}, `${sel.size}명 골랐다`),
        h('button', { class: 'btn small ghost', onclick: () => { for (const id of mine) if (canOrder(st, id)) sel.add(id); draw(); } }, '보이는 장수 모두'),
        h('button', { class: 'btn gold', disabled: !sel.size, onclick: moveSel }, '이동')) : null);
  }
  const UNIT_TRAIN = live => `훈련 ${live.train} · 충성 ${live.loyalty}`;
  draw();
  close = modal(box, { cls: 'tall' });
}
