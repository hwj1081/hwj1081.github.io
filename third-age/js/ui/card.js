// 장수 카드: 초상화 전면 + 나무·금테 틀. 큰 카드는 눌러서 뒤집는다.
import { h, icon, modal, fmt, toast, fill } from './dom.js';
import { portrait, itemArt } from '../art.js';
import { sfx } from '../audio.js';
import { stats, battleSkill, formName, itemText, canEquip, equip, unequip, smithLevel, craftLeft, canCraft, craft, canEnhance, enhance, enhancePrice, craftPrice } from '../engine/items.js';
import { SLOTS, CRAFT, itemDef, isTreasure, baseKey, plusOf, MAX_PLUS, enhanceCost } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { TALENTS } from '../data/talents.js';
import { fac } from '../data/factions.js';
import { cityById } from '../data/cities.js';
import { officerById, STAT_NAMES, RANKS, UNITS, RACES } from '../data/officers.js';
import { skillsOf, bondsOf } from '../data/skills.js';
import {
  MAX_LV, expNeed, activeBonds, isRuler, loyaltyTarget, canReward, reward, REWARD_COST,
  persuadeChance, persuade, release, execute, handledThisMonth, courtTargets, canHeir, setHeir,
} from '../engine/officers.js';
import { tip } from './advisor.js';
import { j } from '../josa.js';

const STATUS = { serving: '임관', free: '재야', captive: '포로', injured: '부상', dead: '전사', hostage: '인질' };
const pct = p => Math.round(p * 100) + '%';

function gems(rank) {
  return h('span', { class: 'gems r-' + rank }, ...Array.from({ length: RANKS[rank].gems }, () => h('i')));
}

function front(o, live, big, st0) {
  const F = fac(live?.faction ?? o.faction);
  const s = live ? stats(live) : o.s;
  const tag = live?.status === 'captive' ? '포' : live?.status === 'free' || !(live ? live.faction : o.faction) ? '재' : F.name[0];
  return h('div', { class: 'face front' + (live?.status === 'captive' ? ' captive' : '') + (live?.status === 'injured' ? ' injured' : '') },
    h('img', { class: 'pt', src: portrait(o, !big), alt: '', loading: 'lazy', decoding: 'async' }),
    h('div', { class: 'top' },
      h('span', { class: 'flag', style: { background: tag === F.name[0] ? F.color : '#3a2c1c', color: tag === F.name[0] ? F.color2 : '#e8d9b0' } }, tag),
      h('span', { class: 'nm' }, o.name, live?.aw ? h('i', { class: 'awk' }, '각성') : live?.fall ? h('i', { class: 'awk fall' }, '타락') : null),
      gems(live?.rank || o.rank)),
    live?.level > 1 && h('span', { class: 'lvb' }, live.level),
    h('div', { class: 'bot' },
      big && h('div', { class: 'ttl' }, (live?.aw || live?.fall) && st0 ? formName(st0, o.id) : o.title),
      h('div', { class: 'stats' }, ...s.map((v, i) =>
        h('span', { class: 'st' + (v >= 90 ? ' hi' : '') + (v > o.s[i] ? ' up' : '') }, h('b', {}, v), h('small', {}, STAT_NAMES[i])))),
      h('div', { class: 'meta' },
        icon(o.unit, big ? 16 : 12), h('span', {}, UNITS[o.unit]),
        live && live.troops > 0 && h('span', { class: 'tr' }, icon('troops', big ? 14 : 11), fmt(live.troops)),
        live && big && h('span', { class: 'lv' }, 'Lv ' + live.level))));
}

function back(st, o, live) {
  const F = fac(live?.faction ?? o.faction);
  const where = live?.city ? cityById[live.city]?.name : '-';
  const s = live ? stats(live) : o.s;
  const id = o.id;
  const bs = st && live ? battleSkill(st, id) : null;
  const skills = skillsOf(id).map(k => (k.kind === 'battle' && bs && SKILLS[bs] && k.id !== bs ? { id: bs, ...SKILLS[bs], changed: true } : k));
  if (bs && bs !== skillsOf(id).find(k => k.kind === 'battle')?.id && !skills.some(k => k.kind === 'battle')) skills.unshift({ id: bs, ...SKILLS[bs], changed: true });
  const act = st ? new Set(activeBonds(st, id).map(b => b.other)) : new Set();
  const bonds = bondsOf(id);
  const lvRow = live && (live.level >= MAX_LV
    ? h('span', {}, `Lv ${live.level} (최고)`)
    : h('span', {}, h('span', { class: 'meter xp' }, h('i', { style: { width: Math.min(100, live.exp / expNeed(live.level) * 100) + '%' } })), ` Lv ${live.level} · ${live.exp}/${expNeed(live.level)}`));
  const loyal = live && live.faction && st && !isRuler(st, id);
  return h('div', { class: 'face back' },
    h('div', { class: 'bk-head' }, h('b', {}, o.name), h('span', {}, o.title)),
    h('table', { class: 'bk' },
      h('tr', {}, h('th', {}, '소속'), h('td', {}, live?.status === 'captive' ? `포로 (${fac(live.heldBy).name})` : live?.faction || (!live && o.faction) ? F.name : '재야')),
      h('tr', {}, h('th', {}, '종족·등급'), h('td', {}, `${RACES[o.race]} · ${RANKS[live?.rank || o.rank].name}` + (live?.rank && live.rank !== o.rank ? ' (승급)' : ''))),
      h('tr', {}, h('th', {}, '병종'), h('td', {}, UNITS[o.unit] + (live?.troops ? ` · ${fmt(live.troops)}명 · 훈련 ${live.train}` : ''))),
      live && h('tr', {}, h('th', {}, '상태·위치'), h('td', {}, `${STATUS[live.status] || ''} · ${where}`)),
      live && h('tr', {}, h('th', {}, '경험'), h('td', {}, lvRow)),
      live?.age != null && live.status !== 'dead' && h('tr', {}, h('th', {}, '나이'), h('td', {}, `${live.age}세` + (live.age >= live.life - 4 ? ' · 늙어 기력이 다해 간다' : ''))),
      live?.spouse && h('tr', {}, h('th', {}, '혼인'), h('td', {}, `${fac(live.spouse).name} 왕가와 혼인`)),
      loyal && h('tr', {}, h('th', {}, '충성'), h('td', {}, h('span', { class: 'meter' + (live.loyalty < 40 ? ' low' : '') }, h('i', { style: { width: live.loyalty + '%' } })),
        ` ${live.loyalty}`, h('small', { class: 'tgt' }, ` → ${loyaltyTarget(st, id)}`)))),
    h('div', { class: 'bk-stats' }, ...s.map((v, i) =>
      h('div', { class: 'row' }, h('span', {}, STAT_NAMES[i]), h('span', { class: 'meter' }, h('i', { style: { width: Math.min(100, v) + '%' } })),
        h('b', {}, v, v > o.s[i] ? h('small', { class: 'up' }, `+${v - o.s[i]}`) : null)))),
    h('h4', { class: 'bk-h' }, '기술'),
    skills.length ? h('div', { class: 'skills' }, skills.map(k => h('div', { class: 'sk ' + k.kind },
      h('b', {}, k.name, k.changed ? h('i', { class: 'awk' }, '각성') : null), h('small', {}, (k.kind === 'battle' ? '전투 · ' : '내정 · ') + k.desc))))
      : h('p', { class: 'bk-note' }, '특별한 기술이 없다.'),
    live?.tal?.length ? h('h4', { class: 'bk-h' }, '재능') : null,
    live?.tal?.length ? h('div', { class: 'skills' }, live.tal.map(k => TALENTS[k] && h('div', { class: 'sk tal' }, h('b', {}, TALENTS[k].name), h('small', {}, TALENTS[k].desc)))) : null,
    bonds.length ? h('h4', { class: 'bk-h' }, '인연') : null,
    bonds.length ? h('div', { class: 'bonds' }, bonds.map(b => h('div', { class: 'bond' + (act.has(b.other) ? ' on' : '') },
      h('b', {}, b.name, (st?.bonds?.[[id, b.other].sort().join('|')] || 1) >= 2 ? h('i', { class: 'awk' }, '깊은 인연') : null),
      h('small', {}, officerById[b.other].name + ` · 같은 전투 +${Math.round(((st?.bonds?.[[id, b.other].sort().join('|')] || 1)) * 10)}%` + (act.has(b.other) ? ' · 함께 있음 (충성 +5)' : ''))))) : null,
    live?.eq ? h('h4', { class: 'bk-h' }, '장비') : null,
    live?.eq ? h('div', { class: 'gear' }, Object.entries(SLOTS).map(([sl, nm]) => {
      const k = live.eq[sl], d = k && itemDef(k);
      return h('div', { class: 'gslot' + (k && isTreasure(k) ? ' tre' : '') }, k ? h('img', { src: itemArt(k), alt: '' }) : h('span', { class: 'empty-i' }),
        h('div', {}, h('b', {}, d ? d.name : `${nm} 없음`), d ? h('small', {}, itemText(k)) : null));
    })) : null);
}

// 작은 카드 (목록용)
export function miniCard(st, id, onClick) {
  const o = officerById[id], live = st?.officers[id];
  return h('button', { class: 'card mini r-' + (live?.rank || o.rank) + (live?.status === 'captive' ? ' is-captive' : '') + (live?.status === 'free' ? ' is-free' : ''), onclick: onClick, 'aria-label': o.name },
    h('div', { class: 'inner' }, front(o, live, false, st)));
}

// 카드 아래 행동 단추
function actions(st, id, redraw, close) {
  const live = st.officers[id], o = officerById[id], out = [];
  if (live.faction === st.player && !isRuler(st, id) && live.status !== 'dead') {
    const cost = REWARD_COST[o.rank];
    const ok = canReward(st, id);
    out.push(h('button', { class: 'btn small gold', disabled: !ok, onclick: () => {
      const v = reward(st, id);
      if (v != null) { sfx('coin'); toast(`${j(o.name, '이/가')} 포상에 감격했다. 충성 ${v}`); redraw(); }
    } }, `포상 (금 ${fmt(cost)})`));
    if (!ok && live.rewarded === st.date.y * 12 + st.date.m) out.push(h('small', { class: 'why' }, '이번 달에는 이미 포상했다'));
  }
  if (canEquip(st, id)) out.push(h('button', { class: 'btn small', onclick: () => showEquip(st, id, { onChange: redraw }) }, '장비'));
  if (canHeir(st, id)) out.push(st.factions[st.player].heir === id ? h('small', { class: 'why heir' }, '♛ 후계자')
    : h('button', { class: 'btn small ghost', onclick: () => { toast(setHeir(st, id)); redraw(); } }, '후계자 지정'));
  if (live.status === 'captive' && live.heldBy === st.player) {
    const done = handledThisMonth(st, id);
    const p = persuadeChance(st, id);
    out.push(h('button', { class: 'btn small gold', disabled: done || p <= 0, onclick: () => {
      const r = persuade(st, id); if (!r) return;
      toast(r.text); redraw();
    } }, p <= 0 ? '설득 불가' : `설득 ${pct(p)}`));
    out.push(h('button', { class: 'btn small', onclick: () => { toast(release(st, id)); close(); } }, '석방'));
    out.push(h('button', { class: 'btn small danger', onclick: () => {
      const back = modal(h('div', { class: 'confirm' },
        h('p', {}, `${j(o.name, '을/를')} 처형하겠습니까? 자유 진영 장수들이 실망할 것입니다.`),
        h('div', { class: 'row2' },
          h('button', { class: 'btn', onclick: () => back() }, '그만두기'),
          h('button', { class: 'btn danger', onclick: () => { back(); toast(execute(st, id)); close(); } }, '처형'))));
    } }, '처형'));
    if (done) out.push(h('small', { class: 'why' }, '이번 달에는 이미 설득했다'));
  }
  if (live.status === 'free' && !live.hidden) {
    const here = Object.keys(st.officers).filter(x => st.officers[x].faction === st.player && st.officers[x].status === 'serving' && courtTargets(st, x).includes(id));
    out.push(h('small', { class: 'why' }, here.length
      ? `${cityById[live.city].name}에 있는 아군 장수에게 "등용" 명령을 내려 맞아들일 수 있다.`
      : `${cityById[live.city].name}에 머무는 재야 인재다. 이곳에 아군 장수가 있어야 등용할 수 있다.`));
  }
  return out.length ? h('div', { class: 'card-acts' }, out) : null;
}

// 손가락을 따라 살짝 기우는 카드와 그 위를 지나는 빛
function tilt(card) {
  if (document.documentElement.dataset.fx !== 'full') return;
  const set = (x, y) => { card.style.setProperty('--rx', (y * -8).toFixed(2) + 'deg'); card.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); card.style.setProperty('--gx', (50 + x * 60) + '%'); };
  card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
  card.addEventListener('pointerleave', () => set(0, 0));
  card.classList.add('tilt');
}

// 큰 카드 모달. st가 있으면 기술·인연·행동까지 보인다
export function showCard(st, id, { onChange } = {}) {
  const o = officerById[id];
  const wrap = h('div', { class: 'card-wrap' });
  let flipped = false, close;
  function draw() {
    const live = st?.officers[id];
    const inner = h('div', { class: 'inner' }, front(o, live, true, st), back(st, o, live));
    const card = h('div', { class: 'card big r-' + (live?.rank || o.rank) + (flipped ? ' flipped' : ''), role: 'button', tabindex: '0', 'aria-label': o.name + ' 카드, 눌러서 뒤집기' }, inner);
    card.addEventListener('click', e => {
      if (e.target.closest('.face.back') && e.target.closest('.skills,.bonds,.bk-stats')) return; // 뒷면 읽는 중 스크롤 터치는 뒤집지 않음
      flipped = !flipped; card.classList.toggle('flipped', flipped); sfx('flip');
    });
    if (['L', 'H'].includes(live?.rank || o.rank)) tilt(card);
    fill(wrap, card, st ? actions(st, id, () => { draw(); onChange?.(); }, () => close()) : null,
      h('p', { class: 'hint' }, '카드를 누르면 뒤집힙니다'));
  }
  draw();
  close = modal(wrap, { cls: 'bare', onClose: onChange });
  return close;
}

// 장비 창: 칸 셋, 창고, 대장간
export function showEquip(st, id, { onChange } = {}) {
  const box = h('div', { class: 'equip' });
  tip(st, 'equip');
  const F = st.factions[st.player];
  const row = (k, btn) => { const d = itemDef(k); return h('div', { class: 'irow' + (isTreasure(k) ? ' tre' : '') },
    h('img', { src: itemArt(k), alt: '' }), h('div', {}, h('b', {}, d.name, h('small', { class: 'sl' }, ' · ' + SLOTS[d.slot])), h('small', {}, itemText(k)), isTreasure(k) ? h('small', { class: 'desc' }, d.desc) : null), btn); };
  const draw = () => {
    const live = st.officers[id], sm = smithLevel(st), left = craftLeft(st);
    fill(box,
      h('h2', {}, `${officerById[id].name}의 장비`),
      h('div', { class: 'islots' }, Object.entries(SLOTS).map(([sl, nm]) => live.eq[sl]
        ? row(live.eq[sl], h('div', { class: 'ibtns' },
            CRAFT[baseKey(live.eq[sl])] && plusOf(live.eq[sl]) < MAX_PLUS && sm.lv ? h('button', { class: 'btn small', disabled: !canEnhance(st, id, sl), onclick: () => { toast(enhance(st, id, sl)); sfx('sword'); draw(); onChange?.(); } }, `강화 ${fmt(enhancePrice(st, live.eq[sl]))}`) : null,
            h('button', { class: 'btn small ghost', onclick: () => { unequip(st, id, sl); draw(); onChange?.(); } }, '벗기')))
        : h('div', { class: 'irow none' }, h('span', { class: 'empty-i' }), h('div', {}, h('b', {}, nm), h('small', {}, '비어 있음'))))),
      h('h4', { class: 'bk-h' }, `창고 (${F.inv.length})`),
      F.inv.length ? h('div', { class: 'ilist' }, [...new Set(F.inv)].map(k => row(k, h('button', { class: 'btn small gold', onclick: () => { toast(equip(st, id, k)); sfx('flip'); draw(); onChange?.(); } }, '갖추기'))))
        : h('p', { class: 'note' }, '창고가 비어 있다. 보물은 탐색·전투·포로에게서 얻는다.'),
      h('h4', { class: 'bk-h' }, '대장간'),
      sm.lv ? h('div', { class: 'ilist' },
        h('p', { class: 'note' }, `대장간 ${sm.n}곳 · 최고 ${sm.lv}단계 · 이번 달 ${Math.max(0, left)}번 더 만들 수 있다.`),
        Object.entries(CRAFT).filter(([, d]) => d.tier <= sm.lv).map(([k, d]) => row(k,
          h('button', { class: 'btn small', disabled: !canCraft(st, k), onclick: () => { toast(craft(st, k)); sfx('coin'); draw(); onChange?.(); } }, `금 ${fmt(craftPrice(st, k))}`))))
        : h('p', { class: 'note' }, '대장간을 지으면 무기와 갑옷을 만들 수 있다. 단계가 높을수록 좋은 장비가 나온다.'));
  };
  draw();
  return modal(box, { cls: 'tall', onClose: onChange });
}
