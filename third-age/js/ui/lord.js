// 신생 영주 만들기: 이름, 종족, 재능, 노선, 시작 성, 문장 색, 능력치
import { h, fill, toast } from './dom.js';
import { artUrl, portraitPlaceholder, emblem } from '../art.js';
import { STAT_NAMES } from '../data/officers.js';
import { LORD_RACES, LORD_PATHS, LORD_ROUTES, LORD_CITIES, LORD_COLORS, LORD_POINTS, LORD_BASE, LORD_MAX, makeLord } from '../data/lord.js';
import { SKILLS } from '../data/skills.js';

const CITY_NAME = { bree: '브리', hobbiton: '호빗골', 'grey-havens': '회색항구' };
const CITY_DESC = {
  bree: '길이 모이는 마을. 순찰자들이 드나들고 넓히기 좋지만, 남쪽 듄랜드를 통해 아이센가드와 바로 맞닿는다.',
  hobbiton: '조용한 샤이어. 호빗들이 많고, 반지 원정이 시작되는 곳이다.',
  'grey-havens': '서쪽 끝의 항구. 멀고 안전하지만 넓히기 어렵다.',
};
const MIN = 30;

export function lordScreen(root, { onStart, onBack }) {
  const L = { name: '', race: 'man', path: 'captain', route: 'free', city: 'bree', color: 0, s: Array(5).fill(LORD_BASE) };
  const left = () => LORD_POINTS - L.s.reduce((a, v) => a + v - LORD_BASE, 0);
  const body = h('div', { class: 'lord-body' });
  const seg = (opts, cur, set) => h('div', { class: 'seg' }, Object.entries(opts).map(([k, v]) =>
    h('button', { class: k === cur ? 'on' : '', onclick: () => { set(k); draw(); } }, v)));
  const preview = () => {
    const fake = { id: 'lord', faction: 'lord', name: L.name };
    return artUrl('o-lord-' + L.race, true) || portraitPlaceholder({ ...fake, id: 'lord-' + L.race });
  };
  const nameIn = h('input', { class: 'lord-name', maxlength: 8, placeholder: '영주의 이름', value: '' });
  nameIn.addEventListener('input', () => { L.name = nameIn.value.trim(); });
  const draw = () => {
    const R = LORD_RACES[L.race], final = makeLord({ ...L, color: LORD_COLORS[L.color] }).s;
    fill(body,
      h('div', { class: 'lord-top' },
        h('div', { class: 'lord-pt', style: { borderColor: LORD_COLORS[L.color][1] } }, h('img', { src: preview(), alt: '' })),
        h('div', { class: 'lord-id' },
          h('label', {}, '이름'), nameIn,
          h('label', {}, '문장 색'),
          h('div', { class: 'swatches' }, LORD_COLORS.map(([a, b], i) => h('button', { class: 'sw' + (i === L.color ? ' on' : ''), style: { background: a, borderColor: b }, 'aria-label': '색 ' + (i + 1), onclick: () => { L.color = i; draw(); } }))))),
      h('h3', {}, '종족'), seg(Object.fromEntries(Object.entries(LORD_RACES).map(([k, v]) => [k, v.name])), L.race, v => { L.race = v; }),
      h('p', { class: 'note' }, R.desc),
      h('h3', {}, '재능'), seg(Object.fromEntries(Object.entries(LORD_PATHS).map(([k, v]) => [k, v.name])), L.path, v => { L.path = v; }),
      h('p', { class: 'note' }, LORD_PATHS[L.path].skills.filter(Boolean).map(k => `${SKILLS[k].name}: ${SKILLS[k].desc}`).join(' ')),
      h('h3', {}, '노선'),
      h('div', { class: 'routes' }, Object.entries(LORD_ROUTES).map(([k, v]) => h('button', { class: 'route' + (k === L.route ? ' on' : ''), onclick: () => { L.route = k; draw(); } },
        h('b', {}, v.name), h('small', {}, v.desc)))),
      h('h3', {}, '시작할 곳'), seg(Object.fromEntries(LORD_CITIES.map(c => [c, CITY_NAME[c]])), L.city, v => { L.city = v; }),
      h('p', { class: 'note' }, CITY_DESC[L.city]),
      h('h3', {}, '능력치 ', h('small', { class: left() ? 'pts' : 'pts done' }, `남은 점수 ${left()}`)),
      h('div', { class: 'lord-stats' }, STAT_NAMES.map((n, i) => h('div', { class: 'lstat' },
        h('span', {}, n),
        h('button', { class: 'btn small', disabled: L.s[i] <= MIN, onclick: () => { L.s[i] -= 2; draw(); } }, '−'),
        h('b', {}, final[i], R.mod[i] ? h('small', { class: R.mod[i] > 0 ? 'up' : 'down' }, ` (${R.mod[i] > 0 ? '+' : ''}${R.mod[i]})`) : null),
        h('button', { class: 'btn small', disabled: L.s[i] >= LORD_MAX || left() < 2, onclick: () => { L.s[i] += 2; draw(); } }, '+')))));
  };
  draw();
  const go = h('button', { class: 'btn gold wide', onclick: () => {
    if (left() > 0) return toast(`능력치 점수가 ${left()}점 남았습니다.`);
    onStart(makeLord({ ...L, name: L.name || '하랄드', color: LORD_COLORS[L.color] }));
  } }, '이 영주로 시작');
  root.replaceChildren(h('section', { class: 'screen lord-screen' },
    h('header', { class: 'bar top' }, h('button', { class: 'btn small ghost', onclick: onBack }, '‹ 세력'), h('h1', {}, '신생 영주')),
    body,
    h('footer', { class: 'select-foot panel' }, go)));
}
