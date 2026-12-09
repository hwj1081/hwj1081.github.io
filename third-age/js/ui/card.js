// 장수 카드: 초상화 전면 + 나무·금테 틀. 큰 카드는 눌러서 뒤집는다.
import { h, icon, modal, fmt } from './dom.js';
import { portrait } from '../art.js';
import { fac } from '../data/factions.js';
import { cityById } from '../data/cities.js';
import { STAT_NAMES, RANKS, UNITS, RACES } from '../data/officers.js';

const STATUS = { serving: '임관', free: '재야', captive: '포로', injured: '부상', dead: '전사' };

function gems(rank) {
  return h('span', { class: 'gems r-' + rank }, ...Array.from({ length: RANKS[rank].gems }, () => h('i')));
}

function front(o, live, big) {
  const F = fac(live?.faction ?? o.faction);
  return h('div', { class: 'face front' },
    h('img', { class: 'pt', src: portrait(o, !big), alt: '', loading: 'lazy', decoding: 'async' }),
    h('div', { class: 'top' },
      h('span', { class: 'flag', style: { background: F.color, color: F.color2 } }, live?.faction || o.faction ? F.name[0] : '재'),
      h('span', { class: 'nm' }, o.name),
      gems(o.rank)),
    h('div', { class: 'bot' },
      big && h('div', { class: 'ttl' }, o.title),
      h('div', { class: 'stats' }, ...o.s.map((v, i) =>
        h('span', { class: 'st' + (v >= 90 ? ' hi' : '') }, h('b', {}, v), h('small', {}, STAT_NAMES[i])))),
      h('div', { class: 'meta' },
        icon(o.unit, big ? 16 : 12), h('span', {}, UNITS[o.unit]),
        live && live.troops > 0 && h('span', { class: 'tr' }, icon('troops', big ? 14 : 11), fmt(live.troops)),
        live && live.level && big && h('span', { class: 'lv' }, 'Lv ' + live.level))));
}

function back(o, live) {
  const F = fac(live?.faction ?? o.faction);
  const where = live?.city ? cityById[live.city]?.name : '-';
  return h('div', { class: 'face back' },
    h('div', { class: 'bk-head' }, h('b', {}, o.name), h('span', {}, o.title)),
    h('table', { class: 'bk' },
      h('tr', {}, h('th', {}, '소속'), h('td', {}, live?.faction || o.faction ? F.name : '재야')),
      h('tr', {}, h('th', {}, '종족'), h('td', {}, RACES[o.race])),
      h('tr', {}, h('th', {}, '등급'), h('td', {}, RANKS[o.rank].name)),
      h('tr', {}, h('th', {}, '병종'), h('td', {}, UNITS[o.unit])),
      live && h('tr', {}, h('th', {}, '상태'), h('td', {}, STATUS[live.status] || '')),
      live && h('tr', {}, h('th', {}, '위치'), h('td', {}, where)),
      live && h('tr', {}, h('th', {}, '병력'), h('td', {}, fmt(live.troops))),
      live && live.faction && h('tr', {}, h('th', {}, '충성'), h('td', {}, h('span', { class: 'meter' }, h('i', { style: { width: live.loyalty + '%' } })), ' ' + live.loyalty))),
    h('div', { class: 'bk-stats' }, ...o.s.map((v, i) =>
      h('div', { class: 'row' }, h('span', {}, STAT_NAMES[i]), h('span', { class: 'meter' }, h('i', { style: { width: v + '%' } })), h('b', {}, v)))),
    h('p', { class: 'bk-note' }, '기술·장비·인연은 다음 단계(M3~M7)에서 열립니다.'));
}

// 작은 카드 (목록용)
export function miniCard(o, live, onClick) {
  return h('button', { class: 'card mini r-' + o.rank, onclick: onClick, 'aria-label': o.name }, h('div', { class: 'inner' }, front(o, live, false)));
}

// 큰 카드 모달
export function showCard(o, live) {
  const inner = h('div', { class: 'inner' }, front(o, live, true), back(o, live));
  const card = h('div', { class: 'card big r-' + o.rank, role: 'button', tabindex: '0', 'aria-label': o.name + ' 카드, 눌러서 뒤집기' }, inner);
  card.addEventListener('click', () => card.classList.toggle('flipped'));
  modal(h('div', { class: 'card-wrap' }, card, h('p', { class: 'hint' }, '카드를 누르면 뒤집힙니다')), { cls: 'bare' });
}
