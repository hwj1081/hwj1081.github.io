// 내정 규칙: 도시 효과, 수입, 명령. DOM을 쓰지 않는다.
import { cityById, neighbors } from '../data/cities.js';
import { officerById } from '../data/officers.js';
import { BUILDINGS, BUILD_ORDER, buildingInfo } from '../data/buildings.js';
import { factionById } from '../data/factions.js';
import { DIFFICULTY } from './state.js';
import { j } from '../josa.js';
import { findLoose } from './items.js';
import { itemDef } from '../data/items.js';
import { level } from './diplomacy.js';
import { threatOf, reinforceTarget, CRISIS, isSpare, threatWithout } from './delegate.js';
import { hasGood, slotCount, HARBOR_CITIES, orderOf, orderMul } from './realm.js';
import { S, skillFx, gainExp as addExp, cmdStat, court, courtTargets, courtChance, HIRE_COST } from './officers.js';

export const SALARY = { L: 30, H: 20, E: 12, N: 8 };
export const COMMANDS = {
  develop: { name: '개발', stat: 3, desc: '건물을 짓거나 올린다. 정치가 높을수록 싸다.' },
  recruit: { name: '징병', stat: 1, desc: '병사를 모은다. 금이 들고 민심이 조금 내려간다.' },
  train: { name: '훈련', stat: 1, desc: '병사의 훈련도를 올린다.' },
  patrol: { name: '순찰', stat: 4, desc: '민심을 올린다. 매력이 높을수록 많이 오른다.' },
  search: { name: '탐색', stat: 2, desc: '숨은 인재나 재물을 찾는다. 지력이 높을수록 잘 찾는다.' },
  court: { name: '등용', stat: 4, desc: '이 도시의 재야 장수를 찾아가 데려온다. 매력이 높을수록 잘 된다.' },
  move: { name: '이동', stat: null, desc: '병사와 함께 이웃한 아군 도시로 옮긴다.' },
};
export const POLICIES = { dev: '내정', mil: '군사', bal: '균형' };

// 도시의 건물 효과 합
export function cityFx(st, cityId) {
  const cs = st.cities[cityId], fx = {};
  for (const b of cs.buildings) {
    if (!b) continue;
    const info = buildingInfo(b.type, cs.owner);
    if (!info) continue;
    for (const [k, v] of Object.entries(info.fx)) fx[k] = (fx[k] || 0) + v * b.lv;
  }
  return fx;
}

export const buildingLv = (st, cityId, type) => st.cities[cityId].buildings.find(b => b?.type === type)?.lv || 0;

// 장수의 병력 상한
export function troopCap(st, oid) {
  const live = st.officers[oid];
  return 1000 + live.s[1] * 30 + (cityFx(st, live.city).cap || 0);
}

// 도시 한 달 수입 (금, 식량, 9월이면 수확 포함)
export function cityIncome(st, cityId, month = st.date.m) {
  const c = cityById[cityId], cs = st.cities[cityId], fx = cityFx(st, cityId);
  const gov = cs.governor && st.officers[cs.governor]?.city === cityId ? cs.governor : null;
  const pol = gov ? S(st, gov)[3] : 40;
  const mf = 0.5 + cs.morale / 200;
  const pf = 0.8 + pol / 250;
  const om = orderMul(orderOf(st, cityId)), o = cs.owner;
  const gk = hasGood(st, o, 'gem') ? 1.08 : 1, fk = 1 + (hasGood(st, o, 'grain') ? 0.1 : 0) + (hasGood(st, o, 'fish') ? 0.06 : 0);
  let gold = (c.pop * 45 + (fx.gold || 0)) * mf * pf * om * gk * (1 + (gov ? skillFx(gov, 'gov', 0) : 0));
  let food = (c.pop * 25 + (fx.food || 0)) * mf * fk;
  if (month === 9) food += (c.pop * 350 + (fx.harvest || 0)) * mf * pf * fk;
  if (cs.owner === 'lord') { gold *= 1.4; food *= 1.2; } // 작은 영지라 영주가 손수 살핀다
  if (cs.owner && cs.owner !== st.player) {
    const k = DIFFICULTY[st.difficulty]?.aiIncome ?? 1;
    gold *= k; food *= k;
  }
  return { gold: Math.round(gold), food: Math.round(food) };
}

// 수비대: 금으로 모으는 도시 병력. 장수와 상관없이 성을 지킨다
export const LEVY_STEP = 500, LEVY_COST = 1;
export function levyCap(st, cityId) {
  const c = cityById[cityId], cs = st.cities[cityId];
  const cap = 600 + c.pop * 400 + c.def * 200 + (cityFx(st, cityId).def || 0) * 400;
  const k = hasGood(st, cs.owner, 'stone') ? 1.1 : 1;
  return Math.round((factionById[cs.owner]?.capital === cityId ? cap * 1.5 : cap) * k); // 수도는 더 많이
}
export function canLevy(st, cityId, fid = st.player) {
  const cs = st.cities[cityId], F = st.factions[fid];
  const n = Math.min(LEVY_STEP, levyCap(st, cityId) - (cs.levy || 0));
  return cs.owner === fid && n >= 100 && F.gold >= n * LEVY_COST ? n : 0;
}
export function buyLevy(st, cityId, fid = st.player) {
  const n = canLevy(st, cityId, fid);
  if (!n) return 0;
  st.factions[fid].gold -= n * LEVY_COST;
  st.cities[cityId].levy = (st.cities[cityId].levy || 0) + n;
  return n;
}
// 남는 금을 수비대에 쓴다 (AI, 위임한 플레이어 성). 적과 맞닿은 성부터
export function spendSurplus(st, fid) {
  const F = st.factions[fid];
  const mine = Object.keys(st.cities).filter(c => st.cities[c].owner === fid && (fid !== st.player || st.cities[c].policy));
  if (!mine.length) return;
  const danger = fid === st.player ? mine.filter(c => threatOf(st, c) >= CRISIS).sort((a, b) => threatOf(st, b) - threatOf(st, a)) : [];
  // 위태로운 성은 남는 돈이 적어도 수비대부터 채운다 (금 600은 남긴다)
  for (const c of danger) while (F.gold - LEVY_STEP * LEVY_COST >= 600) { if (!buyLevy(st, c, fid)) break; }
  const reserve = 1500 + mine.length * 500;
  const inc = Object.keys(st.cities).filter(c => st.cities[c].owner === fid).reduce((n, c) => n + cityIncome(st, c, 5).gold, 0);
  let net = inc - upkeep(st, fid).gold;
  const front = c => neighbors(c).some(n => st.cities[n].owner && st.cities[n].owner !== fid) ? 0 : 1;
  mine.sort((a, b) => front(a) - front(b) || (st.cities[a].levy || 0) - (st.cities[b].levy || 0));
  for (const c of mine) while (net > 150 && F.gold - LEVY_STEP * LEVY_COST >= reserve) { const n = buyLevy(st, c, fid); if (!n) break; net -= n / 25; }
}

// 세력 한 달 지출
export function upkeep(st, fid) {
  let troops = 0, salary = 0;
  let levy = 0;
  for (const cs of Object.values(st.cities)) if (cs.owner === fid) levy += cs.levy || 0;
  troops += levy;
  for (const [id, o] of Object.entries(st.officers)) {
    if (o.faction !== fid || o.status === 'dead' || o.status === 'free') continue;
    troops += o.troops; salary += SALARY[officerById[id].rank];
  }
  const eat = factionById[fid]?.side === 'shadow' ? 45 : 30; // 오크는 덜 먹는다
  return { food: Math.round(troops / eat), gold: salary + Math.round((troops - levy) / 80 + levy / 25), salary, army: Math.round((troops - levy) / 80 + levy / 25) };
}

// 명령을 내릴 수 있는 장수
export function canOrder(st, oid, fid = st.player) {
  const o = st.officers[oid];
  return !!o && o.faction === fid && o.status === 'serving' && st.cities[o.city]?.owner === fid;
}

// 개발 비용 (정치로 할인)
export function developCost(st, oid, type) {
  const city = st.officers[oid].city, lv = buildingLv(st, city, type);
  if (lv >= 3) return null;
  const pol = S(st, oid)[3];
  return Math.round(BUILDINGS[type].cost[lv] * (1.2 - pol / 250) * skillFx(oid, 'devCost', 1) * (hasGood(st, st.officers[oid].faction, 'timber') ? 0.85 : 1));
}

// 지을 수 있는 건물 목록 [{type, name, lv, cost}]
export function developOptions(st, oid) {
  const city = st.officers[oid].city, cs = st.cities[city];
  const used = cs.buildings.filter(Boolean).length;
  return BUILD_ORDER.map(type => {
    const info = buildingInfo(type, cs.owner);
    if (!info) return null;
    const lv = buildingLv(st, city, type);
    if (lv >= 3) return null;
    if (lv === 0 && used >= Math.max(cs.buildings.length, slotCount(city))) return null;
    if (type === 'harbor' && !HARBOR_CITIES.has(city)) return null;
    return { type, name: info.name, lv, cost: developCost(st, oid, type), desc: info.desc };
  }).filter(Boolean);
}

export function recruitAmount(st, oid) {
  const o = officerById[oid], live = st.officers[oid], c = cityById[live.city], fx = cityFx(st, live.city);
  const amt = (300 + c.pop * 100 + (fx.recruit || 0)) * (0.6 + live.s[4] / 250) * skillFx(oid, 'recruit', 1) * (hasGood(st, live.faction, 'fur') ? 1.1 : 1);
  return Math.max(0, Math.min(Math.round(amt / 10) * 10, troopCap(st, oid) - live.troops));
}
export const recruitCost = amount => Math.round(amount * 0.3);

export function moveTargets(st, oid) {
  const live = st.officers[oid];
  return neighbors(live.city).filter(id => st.cities[id].owner === live.faction);
}

// 명령의 예상 결과 (UI 미리보기용 짧은 글)
export function preview(st, oid, cmd) {
  const live = st.officers[oid], fx = cityFx(st, live.city), o = { id: oid, s: live.s };
  switch (cmd) {
    case 'recruit': { const a = recruitAmount(st, oid); return a ? `병사 +${a} · 금 −${recruitCost(a)}` : '병력이 상한에 찼다'; }
    case 'train': return `훈련 ${live.train} → ${Math.min(100, live.train + trainGain(o, fx))}`;
    case 'patrol': return `민심 +${patrolGain(o)}`;
    case 'search': return `발견 확률 약 ${Math.round(searchChance(o, fx) * 100)}%`;
    case 'court': { const t = courtTargets(st, oid); return t.length ? `재야 장수 ${t.length}명` : '이 도시에 알려진 재야 장수가 없다'; }
    default: return '';
  }
}
const trainGain = (o, fx) => Math.round((8 + o.s[1] / 10 + (fx.train || 0)) * skillFx(o.id, 'train', 1));
const patrolGain = o => Math.round((3 + o.s[4] / 12) * skillFx(o.id, 'patrol', 1));
const searchChance = (o, fx) => Math.min(0.9, 0.2 + o.s[2] / 300 + (fx.search || 0) + skillFx(o.id, 'search', 0));

// 명령 실행. 결과 문장을 돌려준다(없으면 null).
export function execute(st, oid, order, rnd = Math.random) {
  const live = st.officers[oid], o = { id: oid, name: officerById[oid].name, s: S(st, oid) };
  if (!canOrder(st, oid, live.faction)) return null;
  const gainExp = (_st, id, n) => { const m = addExp(st, id, n, cmdStat(order.cmd)); if (m) (st.notes ||= []).push({ fid: live.faction, text: m }); };
  const fid = live.faction, F = st.factions[fid], city = live.city, cs = st.cities[city], cn = cityById[city].name;
  const fx = cityFx(st, city);
  switch (order.cmd) {
    case 'develop': {
      const type = order.type, cost = developCost(st, oid, type);
      if (cost == null) return null;
      st.devDone ||= {};
      const dk = city + ':' + type;
      if ((st.devDone[city] || 0) >= 2 || st.devDone[dk]) return null; // 한 도시 한 달에 두 번, 같은 건물은 한 번
      st.devDone[city] = (st.devDone[city] || 0) + 1; st.devDone[dk] = true;
      if (F.gold < cost) return `${cn} — ${j(o.name, '이/가')} 개발하려 했으나 금이 모자랐다.`;
      F.gold -= cost;
      const b = cs.buildings.find(x => x?.type === type);
      const info = buildingInfo(type, cs.owner);
      if (b) b.lv++;
      else {
        while (cs.buildings.length < slotCount(city)) cs.buildings.push(null);
        const i = cs.buildings.findIndex(x => !x);
        if (i < 0) { F.gold += cost; return null; }
        cs.buildings[i] = { type, lv: 1 };
      }
      gainExp(st, oid, 10);
      return `${cn} — ${j(o.name, '이/가')} ${j(info.name, '을/를')} ${b ? '증축했다' : '세웠다'} (${b ? b.lv : 1}단계, 금 −${cost}).`;
    }
    case 'recruit': {
      const amt = recruitAmount(st, oid), cost = recruitCost(amt);
      if (!amt) return null;
      if (F.gold < cost) return `${cn} — ${j(o.name, '이/가')} 병사를 모으려 했으나 금이 모자랐다.`;
      F.gold -= cost;
      const old = live.troops;
      live.troops += amt;
      live.train = Math.round((live.train * old + 20 * amt) / live.troops); // 신병은 훈련도 20
      cs.morale = Math.max(0, cs.morale - 3);
      gainExp(st, oid, 8);
      return `${cn} — ${j(o.name, '이/가')} 병사 ${amt}명을 모았다.`;
    }
    case 'train': {
      const g = trainGain(o, fx), before = live.train;
      live.train = Math.min(100, live.train + g);
      gainExp(st, oid, 8);
      return before >= 100 ? null : `${cn} — ${j(o.name, '이/가')} 병사를 조련했다 (훈련 ${live.train}).`;
    }
    case 'patrol': {
      const g = patrolGain(o);
      cs.morale = Math.min(100, cs.morale + g);
      gainExp(st, oid, 6);
      return `${cn} — ${j(o.name, '이/가')} 고을을 돌보았다 (민심 ${cs.morale}).`;
    }
    case 'search': {
      gainExp(st, oid, 8);
      if (rnd() >= searchChance(o, fx)) return `${cn} — ${j(o.name, '이/가')} 수소문했으나 얻은 것이 없었다.`;
      const hidden = Object.keys(st.officers).filter(id => st.officers[id].city === city && st.officers[id].hidden && st.officers[id].status === 'free');
      if (hidden.length) {
        const found = hidden[(rnd() * hidden.length) | 0];
        st.officers[found].hidden = false;
        return { text: `${cn} — ${j(o.name, '이/가')} 재야의 인재 ${j(officerById[found].name, '을/를')} 찾아냈다!`, found };
      }
      const tr = findLoose(st, city, fid);
      if (tr) return { text: `${cn} — ${j(o.name, '이/가')} 오래 잊힌 보물 ${j(itemDef(tr).name, '을/를')} 찾아냈다!`, treasure: tr };
      const g = 60 + Math.round(rnd() * 120);
      F.gold += g;
      return `${cn} — ${j(o.name, '이/가')} 숨은 재물을 찾았다 (금 +${g}).`;
    }
    case 'court': {
      gainExp(st, oid, 10);
      return court(st, oid, order.target, rnd);
    }
    case 'move': {
      if (!moveTargets(st, oid).includes(order.to)) return null;
      live.city = order.to;
      for (const k of ['governor', 'general', 'advisor']) if (cs[k] === oid) cs[k] = null;
      if (order.dest && order.dest !== order.to) live.march = order.dest; else delete live.march;
      return `${j(o.name, '이/가')} 병사 ${live.troops}명을 이끌고 ${j(cityById[order.to].name, '으로/로')} 옮겼다.` + (live.march ? ` (${cityById[live.march].name}까지 행군 중)` : '');
    }
  }
  return null;
}

// 위임: 방침에 따라 장수 한 명의 명령을 고른다.
export function autoOrder(st, oid, policy = 'bal') {
  const live = st.officers[oid], cs = st.cities[live.city], F = st.factions[live.faction];
  const reserve = 150;
  const cap = troopCap(st, oid);
  const dev = () => {
    if (st.devDone?.[live.city] || Object.entries(st.orders).some(([id, x]) => x.cmd === 'develop' && st.officers[id].city === live.city)) return null;
    const opts = developOptions(st, oid).filter(x => x.cost + reserve <= F.gold);
    if (!opts.length) return null;
    const prio = policy === 'mil' ? ['barracks', 'wall', 'smithy', 'special', 'temple', 'market', 'farm', 'granary', 'library', 'harbor', 'inn']
      : ['market', 'farm', 'special', 'harbor', 'temple', 'granary', 'library', 'inn', 'barracks', 'wall', 'smithy'];
    if ((cs.order ?? 60) < 40) prio.unshift('temple');
    opts.sort((a, b) => (a.lv - b.lv) || (prio.indexOf(a.type) - prio.indexOf(b.type)));
    return { cmd: 'develop', type: opts[0].type };
  };
  const rec = () => {
    const amt = recruitAmount(st, oid);
    const ration = upkeep(st, live.faction).food;
    const foodOk = F.food > ration * (st.date.m >= 9 ? 12 - (st.date.m - 9) + 4 : 9 - st.date.m + 4); // 다음 수확까지 버틸 식량
    return amt >= 100 && foodOk && recruitCost(amt) + reserve <= F.gold && cs.morale > 45 ? { cmd: 'recruit' } : null;
  };
  if (live.faction === st.player) { const m = playerDefense(st, oid, policy, rec, cap); if (m) return m; }
  else { const m = reinforce(st, oid); if (m) return m; }
  if (cs.morale < 50) return { cmd: 'patrol' };
  const tgt = courtTargets(st, oid).filter(t => !Object.values(st.orders).some(x => x.target === t) && !(st.courting || {})[t])
    .map(t => ({ t, p: courtChance(st, oid, t) })).filter(x => x.p >= 0.3 && F.gold >= HIRE_COST[officerById[x.t].rank] + reserve).sort((a, b) => b.p - a.p)[0];
  if (tgt) { (st.courting ||= {})[tgt.t] = true; return { cmd: 'court', target: tgt.t }; }
  if (policy === 'mil') return rec() || (live.train < 90 ? { cmd: 'train' } : dev()) || { cmd: 'patrol' };
  if (policy === 'dev') return dev() || (cs.morale < 85 ? { cmd: 'patrol' } : { cmd: 'search' });
  if (live.troops < cap * 0.5) { const r = rec(); if (r) return r; }
  if (cs.morale < 65) return { cmd: 'patrol' };
  const d = dev(); if (d) return d;
  if (live.train < 70) return { cmd: 'train' };
  return rec() || { cmd: 'search' };
}

// 플레이어가 맡긴 성의 방어 판단: 위태로운 성은 병사·훈련·성벽부터, 안전한 성의 남는 장수는 가장 위태로운 성으로
function playerDefense(st, oid, policy, rec, cap) {
  const live = st.officers[oid], city = live.city, cs = st.cities[city], F = st.factions[live.faction];
  const t = threatOf(st, city);
  if (t >= CRISIS) {
    // 지키는 셋에 들지 못하는 장수는 다른 위태로운 성에서 셋 안에 들 수 있으면 그리로 간다
    if (isSpare(st, oid) && cs.governor !== oid && live.troops >= 300 && !(st.moving ||= {})[city]) { const to = reinforceTarget(st, oid, true); if (to) { st.moving[city] = true; return { cmd: 'move', to }; } }
    if (live.troops < cap * 0.9) { const amt = recruitAmount(st, oid); if (amt >= 100 && F.gold >= recruitCost(amt) + 50 && cs.morale > 25) return { cmd: 'recruit' }; }
    if (live.train < 85) return { cmd: 'train' };
    const busy = st.devDone?.[city] || Object.entries(st.orders).some(([id, x]) => x.cmd === 'develop' && st.officers[id].city === city);
    if (!busy) { const w = developOptions(st, oid).find(x => (x.type === 'wall' || x.type === 'barracks') && x.cost + 100 <= F.gold); if (w) return { cmd: 'develop', type: w.type }; }
    return cs.morale < 60 ? { cmd: 'patrol' } : { cmd: 'train' };
  }
  // 안전한 성: 태수가 아니고 병사가 있으면 위태로운 성으로 간다 (한 성에서 한 달에 한 명)
  if (cs.governor !== oid && live.troops >= 300 && !(st.moving ||= {})[city]) {
    const here = Object.values(st.officers).filter(o => o.faction === live.faction && o.city === city && o.status === 'serving').length;
    const cap0 = factionById[live.faction]?.capital === city;
    const to = (here >= (cap0 ? 3 : 2) || (!cap0 && threatWithout(st, city, [oid]) < 0.2)) && threatWithout(st, city, [oid]) < CRISIS ? reinforceTarget(st, oid) : null;
    if (to) { st.moving[city] = true; return { cmd: 'move', to }; }
  }
  if (policy !== 'dev') return reinforce(st, oid);
  return null;
}

export const ruler = fid => factionById[fid]?.ruler;

// AI: 뒤쪽 성에 남는 장수를 싸움터 쪽 성으로 보낸다 (한 성에서 한 달에 한 명)
export const isFront = (st, cityId, fid) => neighbors(cityId).some(n => {
  const o = st.cities[n].owner;
  return o !== fid && (!o || level(st, fid, o) === 'hostile');
});
function reinforce(st, oid) {
  const live = st.officers[oid], fid = live.faction, from = live.city, cs = st.cities[from];
  if (isFront(st, from, fid) || cs.governor === oid || live.troops < 300) return null;
  const here = Object.values(st.officers).filter(o => o.faction === fid && o.city === from && o.status === 'serving').length;
  if (here < 2 || (st.moving ||= {})[from]) return null;
  // 우리 성만 지나서 가장 가까운 싸움터 성을 찾는다
  const prev = { [from]: null }; let q = [from], goal = null;
  while (q.length && !goal) {
    const nq = [];
    for (const c of q) for (const n of neighbors(c)) {
      if (n in prev || st.cities[n].owner !== fid) continue;
      prev[n] = c; nq.push(n);
      if (isFront(st, n, fid)) { goal = n; break; }
    }
    q = nq;
  }
  if (!goal) return null;
  let step = goal;
  while (prev[step] !== from) step = prev[step];
  st.moving[from] = true;
  return { cmd: 'move', to: step };
}
