// 장수 명부: 우리 장수 전체 + 포로. 정렬해서 보고 카드를 연다
import { h, icon, fmt, modal, fill } from './dom.js';
import { officerById, STAT_NAMES, RANKS } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { portrait } from '../art.js';
import { showCard } from './card.js';
import { captives, persuadeChance, handledThisMonth } from '../engine/officers.js';

const SORTS = [
  ['lv', '레벨', o => o.level * 1000 + o.exp],
  ['loy', '충성', o => -o.loyalty],
  ['tr', '병력', o => o.troops],
  ...STAT_NAMES.map((n, i) => ['s' + i, n, o => o.s[i]]),
];
let sortKey = 'lv';

export function rosterScreen(st, { onChange, onGo } = {}) {
  const box = h('div', { class: 'roster scroll' });
  let close;
  const changed = () => { draw(); onChange?.(); };
  function row(id, extra) {
    const o = officerById[id], live = st.officers[id];
    return h('div', { class: 'orow', onclick: () => showCard(st, id, { onChange: changed }) },
      h('img', { class: 'face-s', src: portrait(o, true), alt: '' }),
      h('div', { class: 'on' },
        h('b', {}, o.name, h('span', { class: 'lvs' }, ` Lv${live.level}`), live.status === 'injured' ? h('span', { class: 'tag cap' }, '부상') : live.status === 'hostage' ? h('span', { class: 'tag' }, '인질') : null),
        h('small', {}, extra)),
      h('button', { class: 'btn small ghost', onclick: e => { e.stopPropagation(); close(); onGo?.(live.city); } }, cityById[live.city].name));
  }
  function draw() {
    const fn = SORTS.find(s => s[0] === sortKey)[2];
    const mine = Object.keys(st.officers).filter(id => st.officers[id].faction === st.player && st.officers[id].status !== 'dead')
      .sort((a, b) => fn(st.officers[b]) - fn(st.officers[a]));
    const caps = captives(st);
    const statTxt = live => sortKey.startsWith('s') ? `${STAT_NAMES[+sortKey[1]]} ${live.s[+sortKey[1]]} · ` : '';
    fill(box, 
      h('h2', {}, `우리 장수 ${mine.length}명`),
      h('div', { class: 'seg small sort' }, SORTS.map(([k, n]) => h('button', { class: k === sortKey ? 'on' : '', onclick: () => { sortKey = k; draw(); } }, n))),
      h('div', { class: 'olist' }, mine.map(id => {
        const live = st.officers[id];
        return row(id, `${statTxt(live)}충성 ${live.loyalty} · 병력 ${fmt(live.troops)} · ${RANKS[officerById[id].rank].name}`);
      })),
      caps.length ? h('h4', { class: 'sec-h' }, `포로 ${caps.length}명`) : null,
      caps.length ? h('div', { class: 'olist' }, caps.map(id => {
        const p = persuadeChance(st, id);
        return row(id, handledThisMonth(st, id) ? '이번 달 설득함' : p > 0 ? `설득 ${Math.round(p * 100)}% — 눌러서 처분` : '설득 불가 — 눌러서 처분');
      })) : null);
  }
  draw();
  close = modal(box);
}
