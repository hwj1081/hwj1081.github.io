// 병력 옮기기 창과 행군할 장수 고르기
import { h, fill, fmt, modal, toast } from './dom.js';
import { officerById } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { portrait } from '../art.js';
import { troopCap, levyCap } from '../engine/domestic.js';
import { unitTroops, unitRoom, unitName, unitCity, transferTargets, transfer, cancelConvoy } from '../engine/troops.js';
import { idleOfficers } from '../engine/turn.js';

const face = id => h('img', { class: 'face-s', src: portrait(officerById[id], true), alt: '' });
const unitFace = u => u.levy != null ? h('span', { class: 'face-s levy-ic' }, '🛡') : face(u.oid);
const capOf = (st, u) => u.levy != null ? levyCap(st, u.levy) : troopCap(st, u.oid);
function bar(st, u) {
  const t = unitTroops(st, u), c = capOf(st, u), r = Math.min(1, t / Math.max(1, c));
  return h('span', { class: 'tp-bar' }, h('i', { style: { width: Math.round(r * 100) + '%' } }), h('em', {}, `${fmt(t)} / ${fmt(c)}`));
}

// 병력 옮기기: 보내는 쪽 → 받는 쪽 → 몇 명
export function troopPanel(st, city, refresh) {
  const box = h('div', { class: 'tp' });
  let from = null, to = null, n = 0;
  const close = modal(box, { cls: 'tall' });
  const units = () => [
    ...Object.keys(st.officers).filter(id => { const o = st.officers[id]; return o.faction === st.player && o.city === city && o.status === 'serving'; }).map(oid => ({ oid })),
    { levy: city }];
  const pending = () => (st.convoys || []).map((c, i) => [c, i]).filter(([c]) => unitCity(st, c.from) === city || unitCity(st, c.to) === city);
  const row = (u, onclick, extra = {}) => h('button', { class: 'tp-row' + (extra.on ? ' on' : ''), disabled: extra.disabled, onclick },
    unitFace(u), h('span', { class: 'tp-n' }, h('b', {}, unitName(st, u)), bar(st, u)), extra.tag ? h('small', { class: 'tp-tag' }, extra.tag) : null);
  function draw() {
    const pend = pending();
    const head = [h('h2', {}, `${cityById[city].name} 병력 옮기기`),
      pend.length ? h('div', { class: 'tp-pend' }, h('b', {}, '가는 중 (턴이 끝나면 닿음)'),
        pend.map(([c, i]) => h('div', { class: 'tp-prow' }, h('span', {}, `${unitName(st, c.from)} → ${unitName(st, c.to)} · ${fmt(c.n)}명`),
          h('button', { class: 'btn small ghost', onclick: () => { cancelConvoy(st, i); refresh(); draw(); } }, '취소')))) : null];
    if (!from) {
      const list = units().filter(u => unitTroops(st, u) >= 10);
      return fill(box, head, h('p', { class: 'tp-step' }, '① 누구의 병사를 보낼까'),
        list.length ? h('div', { class: 'tp-list' }, list.map(u => row(u, () => { from = u; draw(); }))) : h('p', { class: 'empty' }, '보낼 병사가 없습니다.'),
        h('p', { class: 'note' }, '같은 성 안에서는 바로 옮겨지고, 이웃 성으로 보내면 턴이 끝날 때 닿습니다(부대마다 한 달 한 번). 수비대를 장수 병사로 돌리면 훈련 30인 병사가 됩니다.'));
    }
    if (!to) {
      const t = transferTargets(st, from);
      const opt = u => { const room = unitRoom(st, u); return row(u, () => { to = u; n = Math.min(unitTroops(st, from), room); n -= n % 10; draw(); }, { disabled: room < 10, tag: room < 10 ? '가득 참' : `+${fmt(room)}까지` }); };
      return fill(box, head, h('p', { class: 'tp-step' }, '② 어디로 보낼까'),
        h('div', { class: 'tp-from' }, row(from, () => { from = null; draw(); }, { on: true, tag: '바꾸기' })),
        h('h4', { class: 'sec-h' }, '이 성 안 (바로)'), h('div', { class: 'tp-list' }, t.here.map(opt)),
        t.away.length ? t.away.map(a => [h('h4', { class: 'sec-h' }, `→ ${cityById[a.city].name} (턴 끝에 닿음)`), h('div', { class: 'tp-list' }, a.units.map(opt))])
          : h('p', { class: 'note' }, '이번 달 이웃 성으로는 이미 보냈거나, 맡기지 않은 이웃 우리 성이 없습니다.'));
    }
    const max = Math.min(unitTroops(st, from), unitRoom(st, to)) - Math.min(unitTroops(st, from), unitRoom(st, to)) % 10;
    const num = h('b', { class: 'tp-num' }, fmt(n));
    const slider = h('input', { type: 'range', min: 10, max, step: 10, value: n, oninput: e => { n = +e.target.value; num.textContent = fmt(n); } });
    const set = v => { n = Math.max(10, v - v % 10); slider.value = n; num.textContent = fmt(n); };
    const same = unitCity(st, from) === unitCity(st, to);
    fill(box, head, h('p', { class: 'tp-step' }, '③ 몇 명을 보낼까'),
      h('div', { class: 'tp-pair' }, row(from, () => { from = null; to = null; draw(); }, { on: true }), h('span', { class: 'tp-arrow' }, '↓'), row(to, () => { to = null; draw(); }, { on: true })),
      h('div', { class: 'tp-amt' }, num, '명'), slider,
      h('div', { class: 'row3' }, ...[['¼', 0.25], ['½', 0.5], ['전부', 1]].map(([l, k]) => h('button', { class: 'btn small', onclick: () => set(Math.round(max * k)) }, l))),
      h('div', { class: 'row2' },
        h('button', { class: 'btn', onclick: () => close() }, '닫기'),
        h('button', { class: 'btn gold', onclick: () => {
          const got = transfer(st, from, to, n);
          if (!got) return toast('옮길 수 없습니다.');
          toast(same ? `${unitName(st, to)}에게 병사 ${fmt(got)}명을 옮겼다.` : `병사 ${fmt(got)}명을 ${cityById[unitCity(st, to)].name}로 보낸다. 턴이 끝나면 닿는다.`);
          from = null; to = null; refresh(); draw();
        } }, same ? '옮기기' : '보내기')));
  }
  draw();
  return close;
}

// 행군할 장수 고르기 → done(ids)
export function pickMarchers(st, city, done) {
  const list = Object.keys(st.officers).filter(id => { const o = st.officers[id]; return o.faction === st.player && o.city === city && o.status === 'serving'; });
  const idle = new Set(idleOfficers(st));
  const sel = new Set(list.filter(id => idle.has(id) && st.officers[id].troops > 0).slice(0, 1));
  const box = h('div', { class: 'tp' });
  const close = modal(box);
  const draw = () => fill(box, h('h2', {}, '누가 갈까'),
    h('div', { class: 'tp-list' }, list.map(id => h('button', { class: 'tp-row' + (sel.has(id) ? ' on' : ''), onclick: () => { sel.has(id) ? sel.delete(id) : sel.add(id); draw(); } },
      h('span', { class: 'pickbox' + (sel.has(id) ? ' on' : '') }), face(id),
      h('span', { class: 'tp-n' }, h('b', {}, officerById[id].name), bar(st, { oid: id })),
      st.orders[id] ? h('small', { class: 'tp-tag' }, '명령 있음') : null))),
    h('p', { class: 'note' }, '고른 장수는 병사와 함께 갑니다. 먼 성은 길을 따라 한 달에 한 성씩 저절로 갑니다.'),
    h('div', { class: 'row2' }, h('button', { class: 'btn', onclick: () => close() }, '닫기'),
      h('button', { class: 'btn gold', disabled: !sel.size, onclick: () => { close(); done([...sel]); } }, `지도에서 갈 곳 고르기 (${sel.size}명)`)));
  draw();
}
