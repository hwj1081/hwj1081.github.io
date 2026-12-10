// 엔딩, 연대기, 도감, 갤러리·업적
import { h, fill, modal } from './dom.js';
import { artUrl, titleArt, portrait, itemArt, emblem } from '../art.js';
import { OFFICERS, officerById, RANKS, RACES, UNITS, STAT_NAMES } from '../data/officers.js';
import { fac, FACTIONS } from '../data/factions.js';
import { TREASURES, AWAKEN, FALL } from '../data/items.js';
import { EVENTS } from '../engine/events.js';
import { storyProgress } from '../engine/stories.js';
import { ENDINGS, summary } from '../engine/endings.js';
import { meta, ACHIEVEMENTS } from '../engine/meta.js';
import { showCard } from './card.js';
import { sfx, music } from '../audio.js';
import { particles } from '../fx.js';

const dateTxt = d => `${d.y}년 ${d.m}월`;

// 엔딩 ------------------------------------------------------------------
export function showEnding(st, id, { onContinue, onTitle } = {}) {
  const E = ENDINGS[id], S = summary(st);
  music(E.kind === 'lose' ? 'lament' : 'title'); sfx(E.kind === 'lose' ? 'drum' : 'bell');
  const back = h('div', { class: 'modal-back ending-back' });
  let stopFx = () => {};
  const close = () => { stopFx(); back.classList.add('out'); setTimeout(() => back.remove(), 200); };
  const key = (st.chronicle || []).filter(c => !c.world || ['반지 파괴', '반지 탈취', '멸망'].includes(c.title)).slice(-8);
  back.append(h('div', { class: 'ending k-' + E.kind },
    h('div', { class: 'end-art' }, h('img', { src: (E.art && artUrl(E.art)) || titleArt(), alt: '' }),
      h('div', { class: 'end-title' }, h('small', {}, E.kind === 'win' ? '승리' : E.kind === 'lose' ? '패배' : '엔딩'), h('b', {}, E.title))),
    h('div', { class: 'end-body' },
      E.text(st).map(t => h('p', {}, t)),
      h('div', { class: 'end-stats' },
        h('span', {}, h('b', {}, S.years ? S.years + '년' : S.months + '달'), h('small', {}, '흐른 세월')),
        h('span', {}, h('b', {}, S.cities), h('small', {}, '다스리는 성')),
        h('span', {}, h('b', {}, S.officers), h('small', {}, '장수')),
        h('span', {}, h('b', {}, st.stats?.wins || 0), h('small', {}, '전투 승리'))),
      key.length ? h('details', { class: 'chron' }, h('summary', {}, '연대기에서'), h('ul', { class: 'rep' }, key.map(c => h('li', {}, h('b', {}, `${dateTxt(c.date)} ${c.title}`), ' — ', c.text || c.choice)))) : null,
      E.kind !== 'lose' || id !== 'fallen' ? h('button', { class: 'btn gold wide', onclick: () => { close(); music('map'); onContinue?.(); } }, '연대기를 이어 간다') : null,
      h('button', { class: 'btn wide ghost', onclick: () => { close(); onTitle?.(); } }, '표지로'))));
  document.body.append(back);
  stopFx = particles(back, E.kind === 'lose' ? 'ash' : 'gold', { density: 0.9 });
}

// 연대기 ----------------------------------------------------------------
export function chronicleScreen(st) {
  const list = [...(st.chronicle || [])].reverse();
  return modal(h('div', { class: 'chronicle' },
    h('h2', {}, `${fac(st.player).name}의 연대기`),
    (() => { const p = storyProgress(st); return p.total ? h('p', { class: 'note story-prog' }, `세력 이야기 ${p.ch} / ${p.total}장${p.ch >= p.total ? ' · 끝맺음' : p.ch ? ' · 다음 장은 몇 달 뒤에 온다' : ' · 아직 시작되지 않았다'}`) : null; })(),
    list.length ? h('ol', { class: 'chron-list' }, list.map(c => h('li', { class: c.world ? 'world' : '' },
      h('span', { class: 'cd' }, dateTxt(c.date)),
      h('div', {}, h('b', {}, c.title), c.choice ? h('small', { class: 'ch' }, '— ' + c.choice) : null, c.text ? h('p', {}, c.text) : null))))
      : h('p', { class: 'note' }, '아직 기록된 일이 없다.')), { cls: 'tall' });
}

// 도감 ------------------------------------------------------------------
export function codexScreen() {
  const m = meta();
  const box = h('div', { class: 'codex' });
  let tab = 'officers', facSel = 'all', q = '';
  const draw = () => {
    const tabs = h('div', { class: 'seg' }, [['officers', '장수'], ['items', '보물']].map(([k, n]) => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; draw(); } }, n)));
    if (tab === 'officers') {
      const all = OFFICERS.filter(o => !o.custom);
      const got = o => m.officers.includes(o.id);
      const groups = [...FACTIONS.map(f => ({ id: f.id, name: f.name, color: f.color })), { id: null, name: '재야', color: '#4a4338' }];
      const grid = h('div', { class: 'cx-groups' });
      const drawGrid = () => {
        const shown = all.filter(o => (facSel === 'all' || o.faction === facSel) && (!q || (got(o) && (o.name + o.title).includes(q))));
        fill(grid, shown.length ? groups.map(g => {
          const list = shown.filter(o => o.faction === g.id);
          if (!list.length) return null;
          return [h('h3', { class: 'cx-h' }, h('i', { style: `background:${g.color}` }), g.name, h('small', {}, `${list.filter(got).length} / ${list.length}`)),
            h('div', { class: 'codex-grid' }, list.map(o => h('button', { class: 'cx r-' + o.rank + (got(o) ? '' : ' locked'), onclick: got(o) ? () => officerView(o, m) : null },
              h('img', { src: artUrl('o-' + o.id, true) || portrait(o, true), alt: '', loading: 'lazy' }),
              got(o) && (AWAKEN[o.id] || FALL[o.id]) ? h('em', { class: 'cx-v' }, '✦') : null,
              h('small', {}, got(o) ? o.name : '???'))))];
        }) : h('p', { class: 'note' }, '찾는 장수가 없다.'));
      };
      const chips = h('div', { class: 'cx-chips' }, [{ id: 'all', name: '전체' }, ...groups.map(g => ({ id: g.id, name: g.name }))].map(g =>
        h('button', { class: 'chip' + (g.id === facSel ? ' on' : ''), onclick: e => { facSel = g.id; chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === e.currentTarget)); drawGrid(); } }, g.name)));
      const search = h('input', { class: 'cx-q', type: 'search', placeholder: '만난 장수 이름·칭호 검색', value: q, oninput: e => { q = e.target.value.trim(); drawGrid(); } });
      fill(box, h('h2', {}, '장수 도감'), tabs,
        h('p', { class: 'note' }, `만난 장수 ${all.filter(got).length} / ${all.length} · 섬기거나, 사로잡거나, 재야에서 찾은 장수가 기록된다.`),
        search, chips, grid);
      drawGrid();
    } else {
      const all = Object.entries(TREASURES);
      fill(box, h('h2', {}, '보물 도감'), tabs,
        h('p', { class: 'note' }, `손에 넣은 보물 ${all.filter(([k]) => m.items.includes(k)).length} / ${all.length}`),
        h('div', { class: 'codex-items' }, all.map(([k, d]) => {
          const got = m.items.includes(k);
          return h('div', { class: 'cxi' + (got ? '' : ' locked') }, h('img', { src: itemArt(k), alt: '' }),
            h('div', {}, h('b', {}, got ? d.name : '???'), h('small', {}, got ? d.desc : '아직 손에 넣지 못했다.')));
        })));
    }
  };
  draw();
  return modal(box, { cls: 'tall' });
}

// 장수 크게 보기: 기본 초상화와, 본 적 있는 각성·타락 그림
function officerView(o, m) {
  const f = o.faction ? fac(o.faction) : { name: '재야', color: '#4a4338' };
  const pics = [{ art: 'o-' + o.id, label: '기본 초상화', seen: true },
    ...(AWAKEN[o.id] ? [{ art: 'aw-' + AWAKEN[o.id].key, label: '각성 · ' + AWAKEN[o.id].name, seen: m.events.includes('aw:' + AWAKEN[o.id].key), hint: '각성 조건: ' + AWAKEN[o.id].cond }] : []),
    ...(FALL[o.id] ? [{ art: 'fall-' + FALL[o.id].key, label: '타락 · ' + FALL[o.id].name, seen: m.events.includes('fall:' + FALL[o.id].key), hint: '반지의 유혹에 무너지면 볼 수 있다.' }] : [])];
  let close;
  close = modal(h('div', { class: 'ov-view' },
    h('div', { class: 'ov-head' }, h('b', {}, o.name), h('small', {}, o.title)),
    h('div', { class: 'ov-tags' }, h('span', { style: `border-color:${f.color}` }, f.name), h('span', {}, RANKS[o.rank].name), h('span', {}, RACES[o.race]), h('span', {}, UNITS[o.unit])),
    h('div', { class: 'ov-stats' }, o.s.map((v, i) => [h('span', {}, STAT_NAMES[i]), h('div', { class: 'bar' }, h('div', { style: `width:${v}%` })), h('b', {}, v)])),
    pics.map(p => h('figure', { class: 'ov-pic' + (p.seen ? '' : ' locked') },
      h('img', { src: (p.seen && artUrl(p.art)) || (p.seen ? portrait(o) : titleArt()), alt: '' }),
      h('figcaption', {}, p.seen ? p.label : '??? — ' + p.hint))),
    h('button', { class: 'btn wide', onclick: () => { close?.(); showCard(null, o.id); } }, '장수 카드 보기')), { cls: 'tall' });
}

// 갤러리·업적 ------------------------------------------------------------
export function galleryScreen() {
  const m = meta();
  const box = h('div', { class: 'gallery' });
  let tab = 'art';
  const pics = [
    ...[...new Set(Object.values(EVENTS).map(e => e.art).filter(a => typeof a === 'string'))].map(a => ({ art: a, title: Object.values(EVENTS).find(e => e.art === a).title, got: Object.entries(EVENTS).some(([id, e]) => e.art === a && m.events.includes(id)) })),
    ...Object.values(AWAKEN).map(a => ({ art: 'aw-' + a.key, title: a.name, got: m.events.includes('aw:' + a.key) })),
    ...Object.entries(ENDINGS).filter(([, e]) => e.art).map(([id, e]) => ({ art: e.art, title: '엔딩: ' + e.title, got: m.endings.includes(id), ending: true })),
  ];
  const view = p => modal(h('div', { class: 'gview' }, h('img', { src: artUrl(p.art) || titleArt(), alt: '' }), h('b', {}, p.title)), { cls: 'bare' });
  const draw = () => {
    const tabs = h('div', { class: 'seg' }, [['art', '그림'], ['ach', '업적'], ['end', '엔딩']].map(([k, n]) => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; draw(); } }, n)));
    if (tab === 'art') {
      const list = pics.filter(p => !p.ending);
      fill(box, h('h2', {}, '갤러리'), tabs, h('p', { class: 'note' }, `본 장면 ${list.filter(p => p.got).length} / ${list.length}`),
        h('div', { class: 'gal-grid' }, list.map(p => h('button', { class: 'gp' + (p.got ? '' : ' locked'), onclick: p.got ? () => view(p) : null },
          h('img', { src: p.got ? (artUrl(p.art, true) || artUrl(p.art) || titleArt()) : titleArt(), alt: '' }), h('small', {}, p.got ? p.title : '???')))));
    } else if (tab === 'ach') {
      fill(box, h('h2', {}, '업적'), tabs, h('p', { class: 'note' }, `${m.ach.length} / ${ACHIEVEMENTS.length}`),
        h('div', { class: 'ach-list' }, ACHIEVEMENTS.map(a => h('div', { class: 'ach' + (m.ach.includes(a.id) ? ' got' : '') },
          h('i', {}, m.ach.includes(a.id) ? '★' : '☆'), h('div', {}, h('b', {}, a.name), h('small', {}, a.desc))))));
    } else {
      fill(box, h('h2', {}, '엔딩'), tabs, h('p', { class: 'note' }, `${m.endings.length} / ${Object.keys(ENDINGS).length}`),
        h('div', { class: 'ach-list' }, Object.entries(ENDINGS).map(([id, e]) => h('div', { class: 'ach' + (m.endings.includes(id) ? ' got' : '') },
          h('i', {}, m.endings.includes(id) ? '★' : '☆'), h('div', {}, h('b', {}, m.endings.includes(id) ? e.title : '???'), h('small', {}, { win: '승리', lose: '패배', special: '특별' }[e.kind]))))));
    }
  };
  draw();
  return modal(box, { cls: 'tall' });
}
