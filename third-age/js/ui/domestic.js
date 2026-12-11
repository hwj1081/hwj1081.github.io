// 도시 시트의 명령·건물·관직 탭, 월말 보고
import { h, icon, fmt, modal, fill } from './dom.js';
import { officerById, STAT_NAMES } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { buildingInfo } from '../data/buildings.js';
import { portrait } from '../art.js';
import { cityOfficers } from '../engine/state.js';
import { COMMANDS, POLICIES, canOrder, developOptions, moveTargets, preview, troopCap, cityIncome, cityFx } from '../engine/domestic.js';
import { j } from '../josa.js';
import { courtTargets, courtChance, HIRE_COST } from '../engine/officers.js';
import { ROWS, FORMATIONS, defenseOf } from '../engine/battle.js';
import { planBattle, playBattle } from './battle.js';
import { neighbors } from '../data/cities.js';
import { fac } from '../data/factions.js';
import { playerCanAttack, level, levelName } from '../engine/diplomacy.js';
import { RANKS } from '../data/officers.js';
import { goodsOf, tradeIncome, GOODS, slotCount } from '../engine/realm.js';
import { autoOrder } from '../engine/domestic.js';
import { resetThreat, threatOf, threatFrom, CRISIS } from '../engine/delegate.js';
import { adviseOrders, attackChances, levyAdvice } from '../engine/advise.js';
import { buyLevy, LEVY_COST } from '../engine/domestic.js';
import { bestPlan, attackers } from '../engine/battle.js';

export const orderLabel = o => {
  if (!o) return null;
  const c = COMMANDS[o.cmd]?.name || o.cmd;
  if (o.cmd === 'develop') return `${c}: ${o.label || ''}`;
  if (o.cmd === 'move') return `${c}: ${cityById[o.to].name}`;
  if (o.cmd === 'court') return `${c}: ${officerById[o.target].name}`;
  if (o.cmd === 'attack') return `출정: ${cityById[o.target].name} (${ROWS[o.row]} · ${FORMATIONS[o.form]?.name || ''})`;
  return c;
};

const face = oid => h('img', { class: 'face-s', src: portrait(officerById[oid], true), alt: '' });

// 명령 탭 -------------------------------------------------------------
export function ordersTab(st, cityId, refresh) {
  const cs = st.cities[cityId];
  if (cs.owner !== st.player) return h('p', { class: 'note' }, '다른 세력의 도시입니다.');
  const list = cityOfficers(st, cityId, st.player).filter(id => st.officers[id].status === 'serving');
  const policyBar = h('div', { class: 'policy' },
    h('span', {}, '위임'),
    h('div', { class: 'seg small' },
      h('button', { class: !cs.policy ? 'on' : '', onclick: () => { cs.policy = null; refresh(); } }, '직접'),
      ...Object.entries(POLICIES).map(([k, n]) => h('button', { class: cs.policy === k ? 'on' : '', onclick: () => { cs.policy = k; for (const id of list) delete st.orders[id]; refresh(); } }, n))),
    h('button', { class: 'btn small ghost all', onclick: () => { const mine = Object.keys(st.cities).filter(c => st.cities[c].owner === st.player); for (const c of mine) { st.cities[c].policy = cs.policy; if (cs.policy) for (const id of cityOfficers(st, c, st.player)) if (st.orders[id]?.cmd !== 'attack') delete st.orders[id]; } refresh(); } }, '모든 성에 같게'));
  if (cs.policy) {
    return h('div', {}, policyBar,
      h('p', { class: 'note' }, `이 도시는 태수에게 맡겼습니다(${POLICIES[cs.policy]}). 턴이 끝날 때 장수 ${list.length}명이 방침에 따라 스스로 명령합니다.`),
      h('p', { class: 'note' }, '위임한 성은 이웃의 위협을 읽는다. 위태로우면 징병·훈련·성벽부터 하고 수비대를 채우며, 안전한 성의 남는 장수를 위태로운 성으로 보낸다. '
        + (cs.policy === 'dev' ? '내정 방침은 먼저 치지 않는다.' : cs.policy === 'mil' ? '군사 방침은 이길 확률이 62% 넘으면 한 달에 두 번까지 출정한다.' : '균형 방침은 이길 확률이 75% 넘을 때만 한 달에 한 번 출정한다.') + ' 출정하는 사이 성이 위태로워지면 참는다.'),
      h('div', { class: 'olist' }, list.map(id => h('div', { class: 'orow dim' }, face(id), h('div', { class: 'on' }, h('b', {}, officerById[id].name), h('small', {}, '위임'))))));
  }
  const rows = list.map(id => {
    const o = officerById[id], ord = st.orders[id];
    return h('div', { class: 'orow' + (ord ? ' done' : '') },
      face(id),
      h('div', { class: 'on' }, h('b', {}, o.name), h('small', {}, ord ? orderLabel(ord) : '명령 대기')),
      ord ? h('button', { class: 'btn small ghost', onclick: () => { cancelOrder(st, id); refresh(); } }, '취소')
        : h('button', { class: 'btn small gold', onclick: () => chooseCommand(st, id, refresh) }, '명령'));
  });
  const idle = list.filter(id => !st.orders[id]);
  return h('div', {}, policyBar, list.length ? h('div', { class: 'olist' }, rows) : h('p', { class: 'empty' }, '명령할 장수가 없습니다.'),
    idle.length ? h('button', { class: 'btn wide', onclick: () => recommendAll(st, idle, refresh) }, `남은 ${idle.length}명에게 추천 명령`) : null,
    h('p', { class: 'note' }, '장수 한 명이 한 달에 명령 하나를 맡습니다. 개발은 한 도시에 한 달 두 번까지(같은 건물은 한 번)입니다. 명령은 턴을 끝낼 때 실행됩니다.'));
}

// 추천 명령: 나라 사정과 장수 능력을 보고 이번 달 명령만 채운다 (방침은 그대로 '직접'). 정한 까닭은 WHY에 둔다
const WHY = new Map();
export const whyOf = id => WHY.get(id);
export function fillRecommended(st, ids) {
  resetThreat();
  const res = adviseOrders(st, ids);
  for (const [id, r] of Object.entries(res)) { st.orders[id] = r.order; WHY.set(id, r.why); }
  return res;
}

// 추천 명령을 주고, 무엇을 왜 정했는지 보여 준다 (되돌릴 수 있다). 공격할 만한 성이 있으면 알려 준다
export function recommendAll(st, ids, refresh, { onGo } = {}) {
  if (!ids.length) return;
  const before = new Set(Object.keys(st.orders));
  fillRecommended(st, ids);
  const got = ids.filter(id => st.orders[id] && !before.has(id));
  refresh();
  const byCity = {};
  for (const id of got) (byCity[st.officers[id].city] ||= []).push(id);
  const rest = ids.length - got.length;
  const kinds = {};
  for (const id of got) { const k = st.orders[id].cmd; kinds[k] = (kinds[k] || 0) + 1; }
  const sum = Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${COMMANDS[k]?.name || k} ${n}`).join(' · ');
  const chances = attackChances(st, bestPlan, attackers, playerCanAttack);
  const levy = levyAdvice(st), bought = [];
  const levyBox = levy.length ? h('div', { class: 'rec-levy' }) : null;
  const drawLevy = () => levyBox && fill(levyBox, h('b', {}, '🛡 남는 금으로 수비대'),
    levy.map(l => h('div', { class: 'rec-levy-row' }, h('span', {}, cityById[l.city].name, h('small', {}, l.why)), h('em', {}, `+${fmt(l.n)}명`))),
    bought.length ? h('p', { class: 'note' }, `수비대 ${fmt(bought.reduce((a, b) => a + b.n, 0))}명을 모았습니다.`)
      : h('button', { class: 'btn small gold', onclick: () => {
        for (const l of levy) { let k = l.n; while (k >= 100) { const g = buyLevy(st, l.city); if (!g) break; k -= g; bought.push({ city: l.city, n: g }); } }
        refresh(); drawLevy();
      } }, `수비대 사기 (금 −${fmt(levy.reduce((a, b) => a + b.cost, 0))})`),
    h('small', { class: 'note' }, '수비대는 장수 없이 성을 지킵니다. 매달 25명에 금 1씩 듭니다.'));
  drawLevy();
  let close;
  close = modal(h('div', { class: 'rec-all' },
    h('h2', {}, '추천 명령'),
    h('p', { class: 'note' }, got.length ? `장수 ${got.length}명에게 명령을 내렸습니다.` + (rest ? ` ${rest}명은 할 만한 일이 없어 쉽니다.` : '') : '지금 할 만한 일이 없습니다.'),
    sum ? h('p', { class: 'rec-sum' }, sum) : null,
    chances.length ? h('div', { class: 'rec-atk' }, h('b', {}, '⚔ 공격 기회'),
      chances.map(c => h('button', { class: 'rec-atk-row', onclick: () => { close(); planBattle(st, c.from, c.target, { plan: c, onDone: refresh }); } },
        h('span', {}, cityById[c.target].name, h('small', {}, st.cities[c.target].owner ? fac(st.cities[c.target].owner)?.name || '' : '주인 없음')),
        h('em', {}, `이길 확률 ${Math.round(c.p * 100)}% ›`)))) : null,
    levyBox,
    h('div', { class: 'rec-list' }, Object.entries(byCity).map(([c, list]) => h('div', { class: 'rec-city' },
      h('button', { class: 'rec-h', onclick: () => { close(); onGo?.(c); } }, cityById[c].name, h('small', {}, `${list.length}명 ›`)),
      list.map(id => h('div', { class: 'rec-row' }, face(id), h('div', { class: 'rec-t' },
        h('div', {}, h('b', {}, officerById[id].name), h('span', { class: 'rec-o' }, orderLabel(st.orders[id]))),
        WHY.get(id) ? h('small', {}, WHY.get(id)) : null)))))),
    h('div', { class: 'row2' },
      h('button', { class: 'btn', onclick: () => {
        for (const id of got) delete st.orders[id];
        for (const b of bought) { st.cities[b.city].levy -= b.n; st.factions[st.player].gold += b.n * LEVY_COST; }
        close(); refresh();
      } }, '되돌리기'),
      h('button', { class: 'btn gold', onclick: () => close() }, '좋다'))), { cls: 'tall' });
}

function chooseCommand(st, oid, refresh) {
  const o = officerById[oid], live = st.officers[oid];
  // 개발은 한 도시에 한 달 두 번까지, 같은 건물은 한 번
  const devTypes = Object.entries(st.orders).filter(([id, x]) => id !== oid && x.cmd === 'develop' && st.officers[id].city === live.city).map(([, x]) => x.type);
  const devTaken = devTypes.length >= 2;
  const taken = new Set(Object.entries(st.orders).filter(([id, x]) => x.cmd === 'court' && id !== oid).map(([, x]) => x.target));
  let close;
  const pick = order => { st.orders[oid] = order; close(); refresh(); };
  const items = Object.entries(COMMANDS).map(([k, c]) => {
    let disabled = false, sub = preview(st, oid, k);
    if (k === 'develop') { disabled = devTaken || !developOptions(st, oid).length; sub = devTaken ? '이번 달 이 도시의 개발 두 번을 이미 정했다' : devTypes.length ? '건물을 고른다 (이 도시 두 번째 개발)' : '건물을 고른다'; }
    if (k === 'move') { disabled = !moveTargets(st, oid).length; sub = disabled ? '이웃한 아군 도시가 없다' : '갈 곳을 고른다'; }
    if (k === 'recruit' && sub.startsWith('병력이')) disabled = true;
    if (k === 'court') { const n = courtTargets(st, oid).filter(t => !taken.has(t)).length; disabled = !n; sub = n ? `재야 인재 ${n}명 — 누구를 찾아갈지 고른다` : '이 도시에 알려진 재야 인재가 없다 (탐색으로 찾는다)'; }
    const stat = c.stat != null ? `${STAT_NAMES[c.stat]} ${live.s[c.stat]}` : '';
    return h('button', { class: 'cmd', disabled, onclick: () => {
      if (k === 'develop') return chooseBuilding(st, oid, devTypes, b => pick({ cmd: 'develop', type: b.type, label: b.name }));
      if (k === 'move') return chooseMove(st, oid, to => pick({ cmd: 'move', to }));
      if (k === 'court') return chooseCourt(st, oid, taken, target => pick({ cmd: 'court', target }));
      pick({ cmd: k });
    } },
      h('span', { class: 'cn' }, c.name), h('span', { class: 'cs' }, stat), h('small', {}, sub || c.desc));
  });
  const foes = neighbors(live.city).filter(n => st.cities[n].owner !== st.player && playerCanAttack(st, st.cities[n].owner));
  items.push(h('button', { class: 'cmd war', disabled: !foes.length || live.troops < 100, onclick: () => { close(); chooseTarget(st, oid, foes, refresh); } },
    h('span', { class: 'cn' }, '출정'), h('span', { class: 'cs' }, `통솔 ${live.s[1]}`),
    h('small', {}, !foes.length ? '칠 수 있는 이웃 성이 없다 (동맹·휴전 제외)' : live.troops < 100 ? '병력이 모자라다' : `이웃한 적 성 ${foes.length}곳 — 편성과 진형을 정한다`)));
  close = modal(h('div', { class: 'cmd-pick' },
    h('div', { class: 'who' }, h('img', { src: portrait(o, true), alt: '' }),
      h('div', {}, h('b', {}, o.name), h('small', {}, `병력 ${fmt(live.troops)} / ${fmt(troopCap(st, oid))} · 훈련 ${live.train}`))),
    h('div', { class: 'cmds' }, items)));
}

export function cancelOrder(st, id) {
  const ord = st.orders[id];
  if (ord?.cmd === 'attack') {
    const city = st.officers[id].city;
    for (const [k, x] of Object.entries(st.orders)) if (x.cmd === 'attack' && x.target === ord.target && st.officers[k].city === city) delete st.orders[k];
  } else delete st.orders[id];
}

function chooseTarget(st, oid, foes, refresh) {
  const from = st.officers[oid].city;
  if (foes.length === 1) return planBattle(st, from, foes[0], { preset: oid, onDone: refresh });
  let close;
  close = modal(h('div', {}, h('h2', {}, '어디를 칠까'),
    foes.map(t => {
      const d = defenseOf(st, t), troops = d.ids.reduce((n, id) => n + st.officers[id].troops, 0) + d.garrison;
      return h('button', { class: 'cmd', onclick: () => { close(); planBattle(st, from, t, { preset: oid, onDone: refresh }); } },
        h('span', { class: 'cn' }, cityById[t].name, h('em', {}, fac(st.cities[t].owner).name)),
        h('span', { class: 'cs' }, icon('troops', 13), '약 ' + fmt(Math.round(troops / 500) * 500)),
        h('small', {}, d.ids.length ? '장수 ' + d.ids.map(id => officerById[id].name).join(', ') : '지키는 장수가 없다'));
    })));
}

function chooseCourt(st, oid, taken, done) {
  const F = st.factions[st.player];
  let close;
  const ts = courtTargets(st, oid).filter(t => !taken.has(t)).sort((a, b) => courtChance(st, oid, b) - courtChance(st, oid, a));
  close = modal(h('div', {}, h('h2', {}, '누구를 맞아들일까'),
    ts.map(t => {
      const p = courtChance(st, oid, t), cost = HIRE_COST[officerById[t].rank];
      return h('button', { class: 'cmd', disabled: cost > F.gold, onclick: () => { close(); done(t); } },
        h('span', { class: 'cn' }, face(t), officerById[t].name, h('em', {}, RANKS[officerById[t].rank].name)),
        h('span', { class: 'cs' }, `${Math.round(p * 100)}%`),
        h('small', {}, `예물 금 ${fmt(cost)} (성공할 때만) · ${officerById[t].title}`));
    }),
    h('p', { class: 'note' }, '매력이 높을수록, 같은 진영일수록 잘 따라온다. 거절당해도 다시 찾아가면 조금씩 쉬워진다.')));
}

function chooseBuilding(st, oid, taken, done) {
  const F = st.factions[st.player];
  let close;
  const opts = developOptions(st, oid);
  close = modal(h('div', { class: 'build-pick' }, h('h2', {}, '무엇을 지을까'),
    opts.map(b => h('button', { class: 'cmd', disabled: b.cost > F.gold || taken.includes(b.type), onclick: () => { close(); done(b); } },
      h('span', { class: 'cn' }, b.name, ' ', h('em', {}, taken.includes(b.type) ? '이번 달 이미 정함' : b.lv ? `${b.lv}→${b.lv + 1}단계` : '새로 짓기')),
      h('span', { class: 'cs' }, icon('gold', 14), fmt(b.cost)),
      h('small', {}, b.desc))),
    h('p', { class: 'note' }, `가진 금 ${fmt(F.gold)}. 금은 턴이 끝날 때 빠져나갑니다.`)));
}

function chooseMove(st, oid, done) {
  let close;
  close = modal(h('div', {}, h('h2', {}, '어디로 옮길까'),
    moveTargets(st, oid).map(id => h('button', { class: 'cmd', onclick: () => { close(); done(id); } },
      h('span', { class: 'cn' }, cityById[id].name), h('small', {}, `장수 ${cityOfficers(st, id, st.player).length}명`)))));
}

// 건물 탭 -------------------------------------------------------------
export function buildTab(st, cityId) {
  const cs = st.cities[cityId];
  const slots = cs.buildings.map(b => {
    if (!b) return h('div', { class: 'slot' }, h('span', {}, '빈 터'));
    const info = buildingInfo(b.type, cs.owner);
    return h('div', { class: 'slot built b-' + b.type },
      h('b', {}, info.name), h('span', { class: 'lv' }, '★'.repeat(b.lv) + '☆'.repeat(3 - b.lv)), h('small', {}, info.desc));
  });
  const inc = cityIncome(st, cityId), fx = cityFx(st, cityId);
  const mine = cs.owner === st.player, tr = mine ? tradeIncome(st, st.player) : null, gs = mine ? [...goodsOf(st, st.player)] : [];
  return h('div', {},
    h('div', { class: 'slots' }, slots),
    h('p', { class: 'note' }, `건물 칸 ${cs.buildings.filter(Boolean).length} / ${Math.max(cs.buildings.length, slotCount(cityId))} (인구가 많은 성일수록 칸이 많다)`),
    mine ? h('div', { class: 'trade' },
      h('h4', { class: 'sec-h' }, '나라의 특산과 교역'),
      h('div', { class: 'goods' }, gs.map(g => h('span', { class: 'good', title: GOODS[g].desc }, GOODS[g].name, h('small', {}, GOODS[g].desc)))),
      h('p', { class: 'note' }, tr.partners.length
        ? `교역 상대 ${tr.partners.length}곳(우호·동맹)에게서 ${tr.goods.length ? tr.goods.map(g => GOODS[g].name).join('·') : '새 특산 없음'}을 받아 매달 금 +${fmt(tr.gold)}${tr.harbor ? ` (항구 +${tr.harbor * 15}%)` : ''}.`
        : '우호·동맹 세력이 없어 교역이 없다. 외교로 관계를 쌓으면 그들의 특산을 사고팔아 매달 금이 들어온다.')) : null,
    h('div', { class: 'kv one' },
      h('div', { class: 'kvr' }, h('span', {}, '월 수입'), h('b', {}, icon('gold', 14), fmt(inc.gold), ' ', icon('food', 14), fmt(inc.food))),
      h('div', { class: 'kvr' }, h('span', {}, '9월 수확'), h('b', {}, icon('food', 14), fmt(cityIncome(st, cityId, 9).food))),
      fx.def ? h('div', { class: 'kvr' }, h('span', {}, '방어 보정'), h('b', {}, '+' + fx.def)) : null),
    h('p', { class: 'note' }, cs.owner === st.player ? '건물은 명령 탭에서 장수에게 "개발"을 맡겨 짓습니다. 정치가 높은 장수일수록 쌉니다.' : ''));
}

// 관직 탭 -------------------------------------------------------------
const OFFICES = [
  ['governor', '태수', 3, '정치가 높을수록 수입이, 매력이 높을수록 민심이 오른다.'],
  ['general', '장군', 1, '적이 쳐들어오면 맨 앞에서 성을 지킨다.'],
  ['advisor', '책사', 2, '계략을 막고 탐색을 돕는다(M3~).'],
];
export function officeTab(st, cityId, refresh) {
  const cs = st.cities[cityId], mine = cs.owner === st.player;
  const here = cityOfficers(st, cityId, cs.owner).filter(id => st.officers[id].status !== 'dead');
  return h('div', { class: 'offices' }, OFFICES.map(([k, name, stat, desc]) => {
    const cur = cs[k] && st.officers[cs[k]]?.city === cityId ? cs[k] : null;
    return h('div', { class: 'office' },
      h('div', { class: 'oh' }, h('b', {}, name), h('small', {}, desc)),
      h('div', { class: 'orow' },
        cur ? face(cur) : h('span', { class: 'face-s empty' }),
        h('div', { class: 'on' }, h('b', {}, cur ? officerById[cur].name : '비어 있음'), cur && h('small', {}, `${STAT_NAMES[stat]} ${st.officers[cur].s[stat]}`)),
        mine && here.length ? h('button', { class: 'btn small', onclick: () => pickOfficer(st, here, stat, id => { cs[k] = id; refresh(); }, cur) }, '임명') : null));
  }));
}

function pickOfficer(st, ids, stat, done, cur) {
  let close;
  const sorted = [...ids].sort((a, b) => st.officers[b].s[stat] - st.officers[a].s[stat]);
  close = modal(h('div', {}, h('h2', {}, '누구를 임명할까'),
    sorted.map(id => h('button', { class: 'cmd' + (id === cur ? ' cur' : ''), onclick: () => { close(); done(id); } },
      h('span', { class: 'cn' }, face(id), officerById[id].name), h('span', { class: 'cs' }, `${STAT_NAMES[stat]} ${st.officers[id].s[stat]}`)))));
}

// 월말 보고 -----------------------------------------------------------
// 월말 보고: 맨 위에 요약 칸과 중요한 일, 나머지(성장·장수들의 일·천하 소식)는 접어 둔다
const IMPORTANT = /함락|사로잡|전사|잃었|빼앗|소요|반란|봉기|각성|타락|합류|등용|떠났|배신|멸망|부흥|일어섰|동맹|휴전|전쟁|선전|포로|풀려|굶주|모자라/;
const GROWTH = /레벨|재능|승급|강화|경험/;
const ROUTINE = [['징병', /모았다|징병/], ['훈련', /조련|훈련/], ['이동', /옮겼다|이동/], ['개발', /지었다|올렸다|개발|세웠다/], ['민심', /돌보았다|민심/], ['탐색', /찾아|탐색|살폈다/], ['교역', /교역/]];
export function showReport(st, rep, { onFound } = {}) {
  const inc = rep.income;
  const imp = [], grow = [], rest = [];
  for (const t of rep.mine) (IMPORTANT.test(t) ? imp : GROWTH.test(t) ? grow : rest).push(t);
  const counts = {};
  for (const t of rest) { const k = ROUTINE.find(([, re]) => re.test(t))?.[0] || '기타'; counts[k] = (counts[k] || 0) + 1; }
  const bs = rep.battles || [];
  const won = bs.filter(b => (b.win === 0) === (b.atk === st.player)).length;
  const gained = bs.filter(b => b.atk === st.player && b.win === 0).length, lost = bs.filter(b => b.def === st.player && b.win === 0).length;
  const nCities = Object.values(st.cities).filter(c => c.owner === st.player).length;
  const net = (a, b) => a - b;
  const tile = (ic, label, val, cls = '', sub = '') => h('div', { class: 'rt ' + cls }, ic ? icon(ic, 16) : null, h('b', {}, val), h('small', {}, label), sub ? h('em', {}, sub) : null);
  const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
  const body = [
    h('h2', {}, rep.title + ' 보고'),
    h('div', { class: 'rep-tiles' },
      inc ? tile('gold', '금', sign(net(inc.gold, inc.salary)), net(inc.gold, inc.salary) >= 0 ? 'up' : 'down', `${fmt(inc.gold)} − ${fmt(inc.salary)}`) : null,
      inc ? tile('food', '식량', sign(net(inc.food, inc.ration)), net(inc.food, inc.ration) >= 0 ? 'up' : 'down', `${fmt(inc.food)} − ${fmt(inc.ration)}`) : null,
      tile('city', '성', String(nCities), gained > lost ? 'up' : lost > gained ? 'down' : '', gained || lost ? `${gained ? '+' + gained : ''}${lost ? ' −' + lost : ''}` : '변화 없음'),
      tile('troops', '전투', bs.length ? `${won}승 ${bs.length - won}패` : '-', bs.length ? (won * 2 >= bs.length ? 'up' : 'down') : '')),
    inc?.trade || inc?.harvest ? h('p', { class: 'note rep-sub' }, [inc.trade ? `교역 수입 ${fmt(inc.trade)} 포함` : '', inc.harvest ? '가을 수확' : ''].filter(Boolean).join(' · ')) : null,
    imp.length ? h('ul', { class: 'rep imp' }, imp.map(t => h('li', { class: /함락|잃|사로잡|전사|소요|반란|봉기|배신|굶주|모자라/.test(t) && !/차지했다|손에 넣/.test(t) ? 'bad' : 'good' }, t)))
      : h('p', { class: 'note' }, '큰일 없이 한 달이 지났다.'),
    rep.found?.length || rep.joined?.length ? h('div', { class: 'found' },
      (rep.joined || []).map(id => h('button', { class: 'chip new', onclick: () => onFound?.(id) }, face(id), j(officerById[id].name, '이/가'), ' 합류')),
      (rep.found || []).map(id => h('button', { class: 'chip', onclick: () => onFound?.(id) }, face(id), j(officerById[id].name, '을/를'), ' 만나 보기'))) : null,
    bs.length ? h('div', { class: 'found' }, bs.map(b => h('button', { class: 'chip war', onclick: () => playBattle(st, b) },
      icon('troops', 14), `${cityById[b.city].name} 전투 다시 보기`))) : null,
    grow.length ? h('details', { class: 'rep-more' }, h('summary', {}, h('span', {}, `성장 ${grow.length}건`)), h('ul', { class: 'rep' }, grow.map(t => h('li', {}, t)))) : null,
    rest.length ? h('details', { class: 'rep-more' }, h('summary', {}, h('span', {}, `장수들의 일 ${rest.length}건`), h('small', {}, Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(' · '))),
      h('ul', { class: 'rep' }, rest.map(t => h('li', {}, t)))) : null,
    // 천하의 큰일(함락·멸망·반지)은 펼쳐 두고, 나머지 소식은 접는다
    ...(() => {
      const big = rep.world.filter(t => /함락|멸망|반지|일어섰|부흥/.test(t)).slice(0, 3), other = rep.world.filter(t => !big.includes(t));
      return [big.length ? h('div', { class: 'rep-world' }, h('h4', { class: 'sec-h' }, '천하의 큰일'), h('ul', { class: 'rep world' }, big.map(t => h('li', {}, t)))) : null,
        other.length ? h('details', { class: 'rep-more' }, h('summary', {}, h('span', {}, `천하 소식 ${other.length}건`), h('small', {}, other[0])),
          h('ul', { class: 'rep world' }, other.map(t => h('li', {}, t)))) : null];
    })(),
  ];
  let close;
  body.push(h('button', { class: 'btn gold wide rep-ok', onclick: () => close() }, '확인'));
  close = modal(h('div', { class: 'report scroll' }, body));
  return close;
}
