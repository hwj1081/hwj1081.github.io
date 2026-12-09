// 사건 창: 그림, 글, 얽힌 장수, 선택지 → 결과. 반지 창.
import { h, fill, icon, fmt, toast } from './dom.js';
import { artUrl, cityArt, titleArt, portrait } from '../art.js';
import { cityById } from '../data/cities.js';
import { officerById } from '../data/officers.js';
import { factionById } from '../data/factions.js';
import { eventView, resolveEvent } from '../engine/events.js';
import { sfx, music } from '../audio.js';
import { tip } from './advisor.js';
import { setVariants } from '../art.js';
import { particles, EVENT_FX, buzz, flash, burst } from '../fx.js';
import { RANKS } from '../data/officers.js';
import { STAGES, stageOf, danger, ringStatusText, canSupport, support, canHunt, hunt, RING_COST } from '../engine/ring.js';

const eventArt = v => (v.art && artUrl(v.art)) || (v.city && cityById[v.city] && cityArt(cityById[v.city]))
  || (v.officers[0] && portrait(officerById[v.officers[0]])) || titleArt();

// 쌓인 사건을 차례로 보여 준다. 끝나면 done(결과 글 목록)
export function showEvents(st, done) {
  const results = [];
  const next = () => {
    if (!st.pending?.length) { if (results.length) { music('map'); tip(st, 'event'); } return done?.(results); }
    music('event');
    const p = st.pending[0];
    const go = () => showEvent(st, 0, t => { if (t) results.push(t); next(); });
    if (REVEAL[p.id] && st.officers[p.who]) reveal(st, p, go); else go();
  };
  next();
}

// 각성·승급·재능: 사건 창 앞에 카드가 빛나며 떠오르는 연출
const REVEAL = { awaken: { k: '각성', cls: 'aw' }, promote: { k: '승급', cls: 'pr' }, talent: { k: '재능', cls: 'ta' } };
function reveal(st, p, then) {
  setVariants(st);
  const R = REVEAL[p.id], o = officerById[p.who];
  const sub = p.id === 'promote' ? `${RANKS[p.rank].name}의 반열에 오르다` : p.id === 'talent' ? `Lv ${p.lv} · 새로운 재능` : '새로운 모습으로 일어서다';
  const el = h('div', { class: 'reveal ' + R.cls, role: 'dialog', 'aria-label': `${o.name} ${R.k}` },
    h('div', { class: 'rv-rays' }),
    h('div', { class: 'rv-card r-' + (st.officers[p.who].rank || o.rank) }, h('img', { src: portrait({ id: p.who, faction: st.officers[p.who].faction }), alt: '' })),
    h('div', { class: 'rv-text' }, h('small', {}, R.k), h('b', {}, o.name), h('span', {}, sub)),
    h('p', { class: 'rv-hint' }, '눌러서 계속'));
  document.body.append(el);
  sfx('fanfare'); buzz([20, 40, 60]);
  const stop = particles(el, 'gold', { density: 1.4 });
  setTimeout(() => { const r = el.querySelector('.rv-card')?.getBoundingClientRect(); if (r) burst(el, r.left + r.width / 2, r.top + r.height / 2, { n: 40, speed: 7, life: 50, size: 3 }); flash(el, 'rgba(255,236,180,.7)', 500); }, 450);
  let done = false;
  const end = () => { if (done) return; done = true; stop(); el.classList.add('out'); setTimeout(() => el.remove(), 350); then(); };
  setTimeout(() => el.addEventListener('click', end), 600);
  setTimeout(end, 4200);
}

export function showEvent(st, i, after) {
  setVariants(st);
  const v = eventView(st, st.pending[i]);
  sfx('bell');
  // 바깥을 눌러도 닫히지 않는다: 반드시 골라야 한다
  const back = h('div', { class: 'modal-back ev-back' });
  const box = h('div', { class: 'modal event' });
  back.append(box);
  document.body.append(back);
  let stopFx = () => {};
  const close = () => { stopFx(); back.classList.add('out'); setTimeout(() => back.remove(), 180); };
  const header = h('div', { class: 'ev-art' },
    h('img', { src: eventArt(v), alt: '' }),
    h('div', { class: 'ev-title' }, h('small', {}, `${st.date.y}년 ${st.date.m}월${v.city && cityById[v.city] ? ' · ' + cityById[v.city].name : ''}`), h('b', {}, v.title)));
  const faces = v.officers.length ? h('div', { class: 'ev-faces' }, v.officers.map(id => h('figure', {},
    h('img', { src: portrait({ id, faction: st.officers[id].faction }, true), alt: '' }), h('figcaption', {}, officerById[id].name)))) : null;
  stopFx = particles(header, EVENT_FX[v.art] || 'dust', { density: 0.8 });
  const choose = k => {
    const t = resolveEvent(st, i, k);
    if (t == null) { toast('고를 수 없습니다.'); return; }
    buzz(15); flash(header, 'rgba(255,230,170,.35)');
    fill(box, header, h('div', { class: 'ev-body' },
      h('p', { class: 'ev-chose' }, '— ' + v.choices[k].label),
      h('p', { class: 'ev-text' }, t),
      h('button', { class: 'btn gold wide', onclick: () => { close(); after?.(t ? `${v.title}: ${t}` : null); } }, '계속')));
    box.scrollTop = 0;
  };
  fill(box, header, h('div', { class: 'ev-body' },
    h('p', { class: 'ev-text' }, v.text),
    faces,
    h('div', { class: 'ev-choices' }, v.choices.map((c, k) => h('button', { class: 'ev-choice', disabled: c.ok === false, onclick: () => choose(k) },
      h('b', {}, c.label), c.hint ? h('small', {}, c.ok === false ? '(금·식량이 모자란다) ' + c.hint : c.hint) : null)))));
}

// 반지 창 --------------------------------------------------------------
export function ringPanel(st, { onChange } = {}) {
  const R = st.ring, F = factionById[st.player];
  const el = h('div', { class: 'ring' });
  const draw = () => {
    const idx = STAGES.findIndex(s => s.k === R.stage);
    const onQuest = idx >= 0;
    const d = onQuest ? Math.round(danger(st) * 100) : null;
    fill(el,
      h('h2', {}, '절대반지'),
      h('div', { class: 'ring-art' }, h('img', { src: artUrl('it-ring') || artUrl('ev-ring-temptation') || titleArt(), alt: '' })),
      h('p', { class: 'ring-status' }, ringStatusText(st)),
      h('ol', { class: 'ring-path' }, STAGES.map((s, k) => h('li', { class: k < idx || R.stage === 'destroyed' ? 'done' : k === idx ? 'here' : '' },
        h('i', {}), h('span', {}, s.name), k === idx ? h('small', {}, `${Math.min(99, Math.round(R.progress))}%`) : null))),
      onQuest ? h('div', { class: 'ring-kv' },
        h('span', {}, '이번 달 위험'), h('b', { class: d >= 15 ? 'bad' : '' }, d + '%'),
        h('span', {}, '원정대'), h('b', {}, ['frodo', 'sam', ...R.fellowship].filter(id => ['quest'].includes(st.officers[id]?.status)).map(id => officerById[id].name).join(', ') || '—')) : null,
      R.stage === 'held' ? h('div', { class: 'ring-kv' },
        h('span', {}, '쥔 세력'), h('b', {}, factionById[R.holder]?.name || '—'),
        h('span', {}, '타락'), h('b', { class: R.corrupt >= 60 ? 'bad' : '' }, R.corrupt + '%')) : null,
      onQuest && F.side === 'free' ? h('button', { class: 'btn gold wide', disabled: !canSupport(st), onclick: () => { toast(support(st)); onChange?.(); draw(); } },
        icon('gold', 15), ` 원정대를 몰래 돕는다 (${fmt(RING_COST)})`) : null,
      onQuest && F.side === 'shadow' ? h('button', { class: 'btn gold wide', disabled: !canHunt(st), onclick: () => { toast(hunt(st)); onChange?.(); draw(); } },
        icon('gold', 15), ` 수색대를 푼다 (${fmt(RING_COST)})`) : null,
      onQuest && F.side === 'shadow' && !canHunt(st) && !R.hunt ? h('p', { class: 'note' }, stageOf(R.stage).city ? `${cityById[stageOf(R.stage).city].name}이나 그 옆 성을 쥐어야 수색할 수 있다.` : '') : null,
      onQuest ? h('p', { class: 'note' }, F.side === 'free'
        ? '지원하면 이번 달 위험이 줄고 걸음이 빨라진다. 길목의 성을 자유 진영이 쥐고 있으면 더 안전하다.'
        : '수색하면 이번 달 반지를 빼앗을 확률이 크게 오른다. 반지를 쥐면 전투에서 강해지지만 군주가 타락해 간다.') : null,
      R.stage === 'held' && R.holder !== st.player ? h('p', { class: 'note' }, '반지가 있는 성을 빼앗으면 반지를 손에 넣는다.') : null,
      st.chronicle?.length ? h('details', { class: 'chron' }, h('summary', {}, `연대기 (${st.chronicle.length})`),
        h('ul', { class: 'rep' }, [...st.chronicle].reverse().map(c => h('li', {}, h('b', {}, `${c.date.y}.${c.date.m} ${c.title}`), ` — ${c.choice || c.text}`)))) : null);
  };
  draw();
  return el;
}
