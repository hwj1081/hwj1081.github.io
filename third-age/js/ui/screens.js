// 표지, 세력 선택, 그림 현황
import { h, modal } from './dom.js';
import { FACTIONS, factionById } from '../data/factions.js';
import { j } from '../josa.js';
import { officerById, OFFICERS } from '../data/officers.js';
import { CITIES } from '../data/cities.js';
import { titleArt, emblem, portrait, hasArt } from '../art.js';
import { DIFFICULTY, hasSave } from '../engine/state.js';
import { AWAKEN, FALL, TREASURES } from '../data/items.js';
import { EVENTS } from '../engine/events.js';
import { particles } from '../fx.js';

export function titleScreen(root, { onNew, onContinue, onCodex, onGallery, onImport, install }) {
  const inst = h('button', { class: 'btn ghost', onclick: () => install?.run() }, install?.label?.() || '홈 화면에 설치');
  const paint = () => { inst.hidden = !install?.can(); };
  paint(); install?.watch(paint);
  root.replaceChildren(
    h('section', { class: 'screen title-screen' },
      h('img', { class: 'bg', src: titleArt(), alt: '' }),
      h('div', { class: 'title-shade' }),
      h('header', { class: 'title-head' },
        h('h1', {}, '제3시대 연대기'),
        h('p', {}, '반지 전쟁, 그 서른세 성의 이야기')),
      h('nav', { class: 'title-menu' },
        hasSave() && h('button', { class: 'btn gold', onclick: onContinue }, '이어하기'),
        h('button', { class: hasSave() ? 'btn' : 'btn gold', onclick: onNew }, '새 연대기'),
        h('div', { class: 'row2' },
          h('button', { class: 'btn ghost', onclick: () => onCodex?.() }, '도감'),
          h('button', { class: 'btn ghost', onclick: () => onGallery?.() }, '갤러리 · 업적')),
        h('div', { class: 'row2' },
          h('button', { class: 'btn ghost', onclick: showArtStatus }, '그림 현황'),
          h('button', { class: 'btn ghost', onclick: () => onImport?.() }, '저장 가져오기')),
        inst)));
  particles(root.querySelector('.title-screen'), 'embers', { density: 0.8, area: { x: 0, y: 0.35, w: 1, h: 0.65 } });
  particles(root.querySelector('.title-screen'), 'dust', { density: 0.6, area: { x: 0.3, y: 0.1, w: 0.7, h: 0.5 } });
}

export function selectScreen(root, { onStart, onBack }) {
  let diff = 'normal';
  const cards = FACTIONS.filter(f => !f.custom).map(f => {
    const ruler = officerById[f.ruler];
    return h('article', { class: 'fcard', 'data-id': f.id },
      h('div', { class: 'fcard-art' },
        h('img', { class: 'ruler', src: portrait(ruler), alt: '' }),
        h('img', { class: 'emb', src: emblem(f.id), alt: '' })),
      h('div', { class: 'fcard-body' },
        h('div', { class: 'fhead' },
          h('h2', {}, f.name),
          h('span', { class: 'side ' + f.side }, f.side === 'free' ? '자유 진영' : '어둠 진영')),
        h('div', { class: 'fruler' }, '군주 ', h('b', {}, ruler.name), ' · ', ruler.title),
        h('div', { class: 'ftrait' }, f.trait, h('span', { class: 'stars', title: '세력 난이도' }, '난이도 ', '★'.repeat(f.stars) + '☆'.repeat(3 - f.stars))),
        h('p', {}, f.desc)));
  });
  cards.push(h('article', { class: 'fcard', 'data-id': 'lord' },
    h('div', { class: 'fcard-art' }, h('img', { class: 'emb solo', src: emblem(null), alt: '' })),
    h('div', { class: 'fcard-body' },
      h('div', { class: 'fhead' }, h('h2', {}, '신생 영주'), h('span', { class: 'side' }, '독자')),
      h('div', { class: 'ftrait' }, '이름·종족·노선을 정한다', h('span', { class: 'stars' }, '난이도 ★★★')),
      h('p', {}, '브리·호빗골·회색항구 가운데 한 곳에서 이름 없는 영주로 시작해, 어느 편에 설지 스스로 정한다. 성 하나와 가신 둘뿐이지만, 근처에는 이름난 방랑자들이 머문다.'))));

  const track = h('div', { class: 'ftrack' }, cards);
  const dots = h('div', { class: 'dots' }, cards.map(() => h('i')));
  const startBtn = h('button', { class: 'btn gold wide' }, '이 세력으로 시작');
  const diffBar = h('div', { class: 'seg' }, Object.entries(DIFFICULTY).map(([k, d]) =>
    h('button', { class: k === diff ? 'on' : '', 'data-k': k, onclick: e => {
      diff = k; diffBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); e.stopPropagation();
    } }, d.name)));

  let current = 0;
  const update = () => {
    const w = track.clientWidth || 1;
    current = Math.max(0, Math.min(cards.length - 1, Math.round(track.scrollLeft / (cards[0].offsetWidth + 14 || w))));
    dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === current));
    const locked = cards[current].classList.contains('locked');
    startBtn.disabled = locked;
    const f = cards[current].dataset.id;
    startBtn.textContent = locked ? '아직 열리지 않았습니다' : f === 'lord' ? '신생 영주 만들기' : `${j(factionById[f].name, '으로/로')} 시작`;
  };
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  startBtn.addEventListener('click', () => onStart(cards[current].dataset.id, diff));

  root.replaceChildren(h('section', { class: 'screen select-screen' },
    h('header', { class: 'bar top' },
      h('button', { class: 'btn small ghost', onclick: onBack }, '‹ 표지'),
      h('h1', {}, '세력을 고르시오')),
    track, dots,
    h('footer', { class: 'select-foot panel' },
      h('div', { class: 'diff' }, h('span', {}, '난이도'), diffBar),
      startBtn)));
  requestAnimationFrame(update);
}

// 그림 현황: 어떤 그림이 들어왔는지 묶음별로 보여 준다.
export const ART_GROUPS = [
  ['A 표지·지도·문장', ['title', 'map', ...FACTIONS.map(f => 'emblem-' + f.id), 'emblem-lord']],
  ['B 도시', CITIES.map(c => 'city-' + c.id)],
  ['C 장수', [...OFFICERS.map(o => 'o-' + o.id), 'o-lord-man', 'o-lord-hobbit', 'o-lord-dwarf']],
  ['D 전장', ['plains', 'forest', 'mountain', 'siege', 'river', 'marsh', 'ashland', 'desert'].map(t => 'bf-' + t)],
  ['E 사건', [...new Set(Object.values(EVENTS).map(e => e.art).filter(a => typeof a === 'string'))]],
  ['F 각성·타락', [...Object.values(AWAKEN).map(a => 'aw-' + a.key), ...Object.values(FALL).map(f => 'fall-' + f.key)]],
  ['G 보물', [...Object.keys(TREASURES), 'ring'].map(k => 'it-' + k)],
];
export function showArtStatus() {
  const rows = ART_GROUPS.map(([name, list]) => {
    const got = list.filter(hasArt);
    const miss = list.filter(n => !hasArt(n));
    return h('details', { class: 'art-row' },
      h('summary', {}, h('b', {}, name), h('span', {}, `${got.length} / ${list.length}`),
        h('span', { class: 'meter' }, h('i', { style: { width: (got.length / list.length * 100) + '%' } }))),
      miss.length ? h('p', { class: 'miss' }, '없음: ', miss.join(', ')) : h('p', {}, '모두 들어왔습니다.'));
  });
  modal(h('div', { class: 'art-status' },
    h('h2', {}, '그림 현황'),
    h('p', { class: 'sub' }, '없는 그림 자리에는 임시 그림이 나옵니다.'),
    rows));
}
