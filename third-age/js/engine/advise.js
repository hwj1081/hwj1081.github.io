// 플레이어의 "추천 명령": 나라 사정과 장수 능력을 함께 보고 이번 달 명령을 고른다. DOM을 쓰지 않는다.
// 위임·AI는 domestic.autoOrder를 그대로 쓴다. 이 판단은 플레이어가 직접 다스리는 성에만 쓴다.
//
// 순서
// 1. 나라 사정 읽기: 전쟁 정도(성마다 위협), 금 예산(남길 돈), 식량(다음 수확까지)
// 2. 위태로운 성 돕기: 안전한 성에서 남는 장수만, 위태로운 성마다 한 달에 한 명
// 3. 할 일 후보 만들기: 개발(도시당 하나)·징병·훈련·순찰·등용·탐색, 저마다 점수
// 4. 점수 = 일의 값어치 × 장수 능력 맞춤. 높은 것부터 예산 안에서 고른다
import { cityById, neighbors } from '../data/cities.js';
import { officerById } from '../data/officers.js';
import { buildingInfo } from '../data/buildings.js';
import { factionById } from '../data/factions.js';
import { S, skillFx, courtTargets, courtChance, HIRE_COST } from './officers.js';
import { cityFx, troopCap, cityIncome, upkeep, recruitAmount, recruitCost, developOptions, developCost, levyCap, LEVY_STEP, LEVY_COST } from './domestic.js';
import { threatOf, threatWithout, reinforceTarget, CRISIS, wouldDefend } from './delegate.js';
import { level } from './diplomacy.js';
import { j } from '../josa.js';
import { orderOf } from './realm.js';

const STAT = ['무력', '통솔', '지력', '정치', '매력'];
const pct = x => Math.round(x * 100);

// 이 성이 얼마나 싸움터인가 (0~1)
function warOf(st, city) {
  const fid = st.cities[city].owner;
  const t = threatOf(st, city);
  const front = neighbors(city).some(n => { const o = st.cities[n].owner; return o && o !== fid && level(st, fid, o) === 'hostile'; });
  return Math.min(1, Math.max(t * 1.6, front ? 0.35 : 0));
}

// 건물 한 단계가 매달 주는 값어치 (금으로 어림)
function buildWorth(st, city, type, ctx) {
  const cs = st.cities[city], info = buildingInfo(type, cs.owner);
  if (!info) return 0;
  const fx = info.fx, war = ctx.war[city], n = ctx.here[city] || 1;
  const mil = 0.3 + 1.7 * war;
  let w = 0;
  w += (fx.gold || 0) * (0.5 + cs.morale / 200) * (ctx.goldTight ? 1.4 : 1);
  w += ((fx.food || 0) + (fx.harvest || 0) / 12) * ctx.foodW;
  w += (fx.morale || 0) * (cs.morale < 80 ? 14 : 4);
  w += (fx.order || 0) * ((orderOf(st, city) ?? 60) < 60 ? 3 : 0.8);
  w += (fx.recruit || 0) * 0.08 * mil;
  w += (fx.cap || 0) * 0.03 * mil * n;
  w += (fx.train || 0) * 4 * mil * n;
  w += (fx.def || 0) * 70 * war;
  w += (fx.search || 0) * 120;
  w += (fx.heal || 0) * 8;
  if (type === 'harbor') w += 25;
  return w;
}

// 나라 사정
function context(st, fid) {
  const F = st.factions[fid];
  const mine = Object.keys(st.cities).filter(c => st.cities[c].owner === fid);
  const up = upkeep(st, fid);
  const inc = mine.reduce((s, c) => s + cityIncome(st, c, 5).gold, 0);
  const net = inc - up.gold;
  const war = {}, here = {};
  for (const c of mine) war[c] = warOf(st, c);
  for (const o of Object.values(st.officers)) if (o.faction === fid && o.status === 'serving') here[o.city] = (here[o.city] || 0) + 1;
  // 남길 금: 한 달 치 지출 (적자면 조금 더). 돈 버는 건물은 적자일수록 먼저 짓는다
  const reserve = Math.max(150, Math.round(up.gold * (net < 0 ? 0.8 : 0.4)));
  const m = st.date.m, toHarvest = m >= 9 ? 12 - m + 9 : 9 - m;
  const eat = factionById[fid]?.side === 'shadow' ? 45 : 30;
  const foodInc = mine.reduce((s, c) => s + cityIncome(st, c, 5).food, 0);
  const foodNet = foodInc - up.food;
  const foodLeft = F.food + foodNet * toHarvest; // 다음 수확 때 남을 식량
  const foodW = foodLeft < up.food * 3 ? 0.9 : foodLeft < up.food * 8 ? 0.55 : 0.3;
  const maxWar = Math.max(0, ...Object.values(war));
  return { F, fid, mine, net, reserve, war, here, eat, toHarvest, foodLeft, foodW, goldTight: net < 0 || F.gold < reserve * 2, maxWar, spend: F.gold - reserve };
}

// ids: 명령을 받을 장수(놀고 있는). 돌려주는 값: { [id]: { order, why } }
export function adviseOrders(st, ids) {
  const fid = st.player, ctx = context(st, fid), out = {};
  let spend = ctx.spend, foodLeft = ctx.foodLeft;
  const free = new Set(ids.filter(id => !st.orders[id] && st.officers[id]?.status === 'serving'));
  const devN = {}, devType = new Set();
  for (const [id, x] of Object.entries(st.orders)) if (x.cmd === 'develop') { const c = st.officers[id].city; devN[c] = (devN[c] || 0) + 1; devType.add(c + ':' + x.type); }
  for (const [k, v] of Object.entries(st.devDone || {})) if (!k.includes(':')) devN[k] = Math.max(devN[k] || 0, v); else devType.add(k);
  const devBuf = Math.max(400, upkeep(st, fid).gold);
  const courted = new Set([...Object.values(st.orders).filter(x => x.cmd === 'court').map(x => x.target), ...Object.keys(st.courting || {})]);
  const patrolled = {};
  for (const [id, x] of Object.entries(st.orders)) if (x.cmd === 'patrol') patrolled[st.officers[id].city] = (patrolled[st.officers[id].city] || 0) + 1;

  // 2. 위태로운 성 돕기 — 보내도 그 성이 안전하고, 그 성에 둘(수도는 셋) 이상 남을 때만
  const helped = new Set(), sent = new Set(), helpN = {};
  const danger = ctx.mine.filter(c => threatOf(st, c) >= CRISIS).sort((a, b) => threatOf(st, b) - threatOf(st, a));
  if (danger.length) {
    const cands = [...free].filter(id => {
      const o = st.officers[id], c = o.city, cs = st.cities[c];
      if (threatOf(st, c) >= CRISIS || cs.governor === id || o.troops < 500 || sent.has(c)) return false;
      const stay = (ctx.here[c] || 0) - 1;
      return stay >= 2 && threatWithout(st, c, [id]) < CRISIS * 0.6;
    }).sort((a, b) => st.officers[b].troops - st.officers[a].troops);
    for (const id of cands) {
      if (sent.has(st.officers[id].city)) continue;
      const to = reinforceTarget(st, id);
      if (!to) continue;
      // 가는 길 끝의 위태로운 성 (한 성에 한 달 한 명)
      const goal = danger.find(c => c === to) || danger.find(c => neighbors(to).includes(c)) || danger[0];
      if ((helpN[goal] || 0) >= 2 || !wouldDefend(st, goal, id)) continue;
      helped.add(goal); helpN[goal] = (helpN[goal] || 0) + 1; sent.add(st.officers[id].city); free.delete(id);
      out[id] = { order: { cmd: 'move', to }, why: `${cityById[goal].name} 위태로움 (적이 이길 확률 ${pct(threatOf(st, goal))}%) — 병사 ${st.officers[id].troops.toLocaleString()} 지원${goal !== to ? ` (${cityById[to].name} 거쳐)` : ''}` };
      ctx.here[st.officers[id].city]--;
    }
  }

  // 2b. 뒤쪽 성에 장수가 셋 넘게 놀면 한 달에 한 명만 싸움터 쪽으로 (위태로운 성이 없을 때)
  if (!helped.size) {
    const rear = [...free].filter(id => {
      const o = st.officers[id], c = o.city;
      return ctx.war[c] === 0 && (ctx.here[c] || 0) >= 4 && st.cities[c].governor !== id && o.troops >= 1000;
    }).sort((a, b) => st.officers[b].troops - st.officers[a].troops);
    for (const id of rear) {
      const c = st.officers[id].city;
      const to = neighbors(c).filter(n => st.cities[n].owner === fid).sort((a, b) => ctx.war[b] - ctx.war[a])[0];
      if (!to || ctx.war[to] < 0.35) continue;
      free.delete(id); ctx.here[c]--;
      out[id] = { order: { cmd: 'move', to }, why: `${cityById[c].name}에 장수 ${ctx.here[c] + 1}명이 남음 — 싸움터 ${j(cityById[to].name, '으로/로')}` };
      break;
    }
  }

  // 3. 할 일 후보
  const cand = [];
  const add = (id, score, order, why, { cost = 0, food = 0, city = null, key = null, urgent = false } = {}) => { if (score > 0) cand.push({ id, score: score + (urgent ? 1000 : 0), order, why, cost, food, city, key }); };
  for (const id of free) {
    const o = st.officers[id], s = S(st, id), city = o.city, cs = st.cities[city];
    const war = ctx.war[city], crisis = threatOf(st, city) >= CRISIS;
    const cap = troopCap(st, id), fx = cityFx(st, city);
    // 개발 — 도시마다 하나. 정치가 높을수록 싸므로 정치 높은 장수에게 간다
    if ((devN[city] || 0) < 2) for (const b of developOptions(st, id)) {
      if (devType.has(city + ':' + b.type)) continue;
      const cost = developCost(st, id, b.type);
      if (cost == null) continue;
      const w = buildWorth(st, city, b.type, ctx);
      const pay = Math.min(2.2, Math.max(0.15, w * 24 / cost));
      const milB = b.type === 'wall' || b.type === 'barracks';
      if (crisis && !milB) continue; // 위태로운 성은 성벽·병영만
      const score = 38 * pay * (0.75 + s[3] / 200) * (danger.length && !crisis ? 0.7 : 1);
      add(id, score, { cmd: 'develop', type: b.type, label: b.name }, `${crisis ? '위태로움 — ' : ''}${b.name} ${b.lv + 1}단계 · 금 ${cost} · 정치 ${s[3]}`, { cost, city, key: 'dev:' + city + ':' + b.type, urgent: crisis && o.troops >= cap * 0.9 });
    }
    // 징병 — 병력이 빈 만큼, 싸움터일수록. 금·식량을 넘지 않게
    const amt = recruitAmount(st, id);
    if (amt >= 100 && cs.morale > (crisis ? 25 : 45)) {
      const fill = amt / cap, low = 1 - o.troops / cap;
      let v = (24 + 70 * war) * Math.min(1, low * 1.6) * Math.min(1, fill * 3) * (crisis ? 1.6 : 1);
      if (ctx.net < 0 && !crisis) v *= 0.4;
      add(id, v, { cmd: 'recruit' }, `${crisis ? '위태로움 — ' : ''}병력 ${pct(o.troops / cap)}% → +${amt} · 금 ${recruitCost(amt)}${!crisis && war >= 0.35 ? ' · 싸움터' : ''}`, { cost: recruitCost(amt), food: crisis ? 0 : amt / ctx.eat * ctx.toHarvest, urgent: crisis && o.troops < cap * 0.9 });
    }
    // 훈련 — 병사가 있고 훈련이 덜 됐을 때. 통솔이 높을수록 많이 오른다
    if (o.troops >= 100 && o.train < 100) {
      const gain = Math.min(100 - o.train, Math.round((8 + s[1] / 10 + (fx.train || 0)) * skillFx(id, 'train', 1)));
      const v = (8 + 52 * war) * (o.troops / cap) * gain / 15 * (o.train < 60 ? 1.3 : 1) * (crisis ? 1.4 : 1);
      add(id, v, { cmd: 'train' }, `${crisis ? '위태로움 — ' : ''}훈련 ${o.train} → ${o.train + gain} · 통솔 ${s[1]}`, { urgent: crisis && o.train < 85 });
    }
    // 순찰 — 민심이 낮을 때만. 매력이 높을수록 많이 오른다
    const ord = orderOf(st, city) ?? 60;
    if (cs.morale < 80 || ord < 40) {
      const gain = Math.round((3 + s[4] / 12) * skillFx(id, 'patrol', 1));
      const need = (cs.morale < 50 ? (70 - cs.morale) * 1.6 : (80 - cs.morale) * 0.7) + (ord < 40 ? 12 : 0);
      const v = need * gain / 9 * (patrolled[city] ? (cs.morale < 40 ? 0.5 : 0) : 1);
      add(id, v, { cmd: 'patrol' }, `민심 ${cs.morale} → ${Math.min(100, cs.morale + gain)} · 매력 ${s[4]}`, { city, key: cs.morale < 40 ? null : 'patrol:' + city });
    }
    // 등용 — 데려올 만한 재야 장수
    for (const t of courtTargets(st, id)) {
      if (courted.has(t)) continue;
      const p = courtChance(st, id, t), rank = officerById[t].rank, cost = HIRE_COST[rank];
      if (p < 0.25) continue;
      const v = p * (40 + { L: 45, H: 30, E: 18, N: 8 }[rank]);
      add(id, v, { cmd: 'court', target: t }, `${officerById[t].name} 데려오기 ${pct(p)}% · 매력 ${s[4]}`, { cost, key: 'court:' + t });
    }
    // 탐색 — 할 일이 없을 때. 지력이 높을수록 잘 찾는다
    const ch = Math.min(0.9, 0.2 + s[2] / 300 + (fx.search || 0) + skillFx(id, 'search', 0));
    add(id, 2 + ch * 9, { cmd: 'search' }, `더 급한 일 없음 — 인재·보물·금 찾기 ${pct(ch)}% · 지력 ${s[2]}`);
  }

  // 4. 높은 점수부터, 예산 안에서
  cand.sort((a, b) => b.score - a.score);
  const usedKey = new Set();
  for (const c of cand) {
    if (!free.has(c.id) || (c.key && usedKey.has(c.key))) continue;
    if (c.cost && c.cost > spend) continue;
    if (c.order.cmd === 'develop') {
      const n = devN[c.city] || 0;
      if (n >= 2) continue;
      if (n === 1 && (threatOf(st, c.city) >= CRISIS || spend - c.cost < devBuf)) continue; // 두 번째 개발은 돈이 넉넉할 때만
      devN[c.city] = n + 1;
    }
    if (c.food && foodLeft - c.food < upkeep(st, fid).food * 2) continue;
    spend -= c.cost; foodLeft -= c.food;
    free.delete(c.id);
    if (c.key) usedKey.add(c.key);
    if (c.order.cmd === 'patrol') patrolled[c.city] = (patrolled[c.city] || 0) + 1;
    out[c.id] = { order: c.order, why: c.why };
  }
  return out;
}

// 이번 달 공격할 만한 적 성 (알려 주기만 한다): [{ target, from, p, ids, form }]
export function attackChances(st, bestPlan, attackers, playerCanAttack, need = 0.65) {
  const fid = st.player, seen = new Set(), res = [];
  for (const c of Object.keys(st.cities)) {
    if (st.cities[c].owner !== fid) continue;
    for (const n of neighbors(c)) {
      const ow = st.cities[n].owner;
      if (seen.has(n) || ow === fid) continue;
      seen.add(n);
      if (ow && !(playerCanAttack(st, ow) && level(st, fid, ow) === 'hostile')) continue;
      const srcs = neighbors(n).filter(x => st.cities[x].owner === fid);
      const pool = srcs.flatMap(x => attackers(st, x, fid)).filter(id => st.orders[id]?.cmd !== 'attack' || st.orders[id].target === n);
      if (!pool.length) continue;
      const b = bestPlan(st, pool, n);
      if (!b || b.p < need) continue;
      // 나간 사이 우리 성이 떨어질 듯하면 뺀다
      const away = b.ids.filter(Boolean);
      if (srcs.some(x => away.some(id => st.officers[id].city === x) && threatWithout(st, x, away) >= CRISIS)) continue;
      res.push({ target: n, from: st.officers[away[0]].city, p: b.p, ids: b.ids, form: b.form });
    }
  }
  return res.sort((a, b) => b.p - a.p).slice(0, 3);
}
export { STAT };

// 남는 금으로 수비대를 사자고 권한다: 이번 달 명령에 들 금과 남길 금을 빼고,
// 위태로운 성 → 싸움터 성 순서로. 수비대는 매달 금을 먹으므로 흑자를 넘지 않게 (위태로운 성은 예외)
export function levyAdvice(st) {
  const fid = st.player, F = st.factions[fid], up = upkeep(st, fid);
  const mine = Object.keys(st.cities).filter(c => st.cities[c].owner === fid);
  let net = mine.reduce((s, c) => s + cityIncome(st, c, 5).gold, 0) - up.gold;
  let committed = 0;
  for (const [id, o] of Object.entries(st.orders)) {
    if (st.officers[id]?.faction !== fid) continue;
    if (o.cmd === 'develop') committed += developCost(st, id, o.type) || 0;
    else if (o.cmd === 'recruit') committed += recruitCost(recruitAmount(st, id));
    else if (o.cmd === 'court') committed += HIRE_COST[officerById[o.target]?.rank] || 0;
  }
  const left = F.gold - committed;
  let spare = left - Math.max(700, up.gold * 1.5);   // 싸움터 성: 넉넉히 남기고
  let spareC = left - Math.max(600, up.gold);          // 위태로운 성: 한 달 치만 남기고
  const order = mine.map(c => ({ c, t: threatOf(st, c), w: warOf(st, c) }))
    .filter(x => x.t >= CRISIS || x.w >= 0.35).sort((a, b) => b.t - a.t || b.w - a.w);
  const res = [];
  for (const { c, t } of order) {
    const crisis = t >= CRISIS;
    let n = 0;
    const room = levyCap(st, c) - (st.cities[c].levy || 0);
    while (room - n >= 100) {
      const step = Math.min(LEVY_STEP, room - n), cost = step * LEVY_COST, eat = step / 25;
      if (cost > (crisis ? spareC : spare) || (!crisis && net - eat < 50)) break;
      n += step; spare -= cost; spareC -= cost; net -= eat;
    }
    if (n) res.push({ city: c, n, cost: n * LEVY_COST, why: crisis ? `위태로움 ${pct(t)}%` : '싸움터' });
  }
  return res;
}
