// 장수 규칙: 능력치, 레벨, 충성, 등용, 포로, 인연. DOM을 쓰지 않는다.
import { officerById } from '../data/officers.js';
import { factionById } from '../data/factions.js';
import { cityById, neighbors } from '../data/cities.js';
import { bondsOf, domesticFx, ALLEGIANCE } from '../data/skills.js';
import { j } from '../josa.js';
import { stats, strip } from './items.js';
import { TALENTS, TALENT_LV, PROMOTE, PROMOTE_BONUS, talentChoices } from '../data/talents.js';

export const S = (st, id) => stats(st.officers[id]);         // 현재 능력치 (레벨업·장비 반영)
export const sideOf = id => ALLEGIANCE[id] || factionById[officerById[id].faction]?.side || 'any';
export const rulerOf = (st, fid) => st.factions[fid]?.ruler ?? factionById[fid]?.ruler;
export const isRuler = (st, id) => !!st.officers[id].faction && rulerOf(st, st.officers[id].faction) === id;
export const skillFx = (id, key, dflt) => domesticFx(id)[key] ?? dflt;

// 레벨 ---------------------------------------------------------------
export const MAX_LV = 10;
export const expNeed = lv => 40 * lv;          // lv → lv+1 에 필요한 경험치
const STAT_FROM_CMD = { develop: 3, recruit: 1, train: 1, patrol: 4, search: 2, court: 4, move: null };

// 지금 등급 (승급하면 바뀐다)
export const rankOf = (st, id) => st?.officers[id]?.rank || officerById[id]?.rank;
// 재능을 갖는다
export function takeTalent(st, oid, k) {
  const live = st.officers[oid], t = TALENTS[k];
  if (!t || (live.tal || []).includes(k)) return null;
  (live.tal ||= []).push(k);
  if (t.s) live.s = live.s.map((v, i) => Math.min(100, v + t.s[i]));
  return `${j(officerById[oid].name, '이/가')} 재능 "${t.name}"을 익혔다. (${t.desc})`;
}
// 레벨 3·5·8: 재능 고르기 (플레이어는 사건으로, AI는 바로) / 레벨 6·9: 승급
function levelMilestone(st, oid, lv) {
  const live = st.officers[oid];
  const mine = live.faction && live.faction === st.player;
  if (TALENT_LV.includes(lv)) {
    if (mine) (st.pending ||= []).push({ id: 'talent', who: oid, lv });
    else { const c = talentChoices(live, oid, lv); if (c[0]) takeTalent(st, oid, c[0]); }
  }
  const to = PROMOTE[lv]?.[rankOf(st, oid)];
  if (to) {
    live.rank = to;
    live.s = live.s.map((v, i) => Math.min(100, v + PROMOTE_BONUS[i]));
    if (mine) (st.pending ||= []).push({ id: 'promote', who: oid, rank: to });
  }
}

// 경험치를 더하고, 레벨이 오르면 문장을 돌려준다
export function gainExp(st, oid, n, statIdx = null, rnd = Math.random) {
  const live = st.officers[oid];
  if (live.level >= MAX_LV) return null;
  if (live.tal?.includes('learner')) n = Math.round(n * TALENTS.learner.exp);
  live.exp = (live.exp || 0) + n;
  const ups = [];
  while (live.level < MAX_LV && live.exp >= expNeed(live.level)) {
    live.exp -= expNeed(live.level);
    live.level++;
    // 쓴 능력치 +1~2, 가장 높은 능력치 둘 중 하나 +1
    const s = live.s;
    const top = [0, 1, 2, 3, 4].sort((a, b) => s[b] - s[a]).slice(0, 2);
    const a = statIdx ?? top[(rnd() * 2) | 0];
    const b = top[(rnd() * 2) | 0];
    s[a] = Math.min(100, s[a] + 1 + (rnd() < 0.5 ? 1 : 0));
    s[b] = Math.min(100, s[b] + 1);
    ups.push(live.level);
    levelMilestone(st, oid, live.level);
  }
  if (!ups.length) return null;
  return `${j(officerById[oid].name, '이/가')} 레벨 ${live.level}에 올랐다!`;
}
export const cmdStat = cmd => STAT_FROM_CMD[cmd] ?? null;

// 인연 ---------------------------------------------------------------
// 같은 세력, 같은 도시에 있는 인연 상대
export function activeBonds(st, oid) {
  const me = st.officers[oid];
  return bondsOf(oid).filter(b => {
    const o = st.officers[b.other];
    return o && o.status !== 'dead' && me.faction && o.faction === me.faction && o.city === me.city && o.status !== 'captive';
  });
}

// 충성 ---------------------------------------------------------------
export function loyaltyTarget(st, oid) {
  const live = st.officers[oid], F = factionById[live.faction];
  if (!F) return 0;
  if (isRuler(st, oid)) return 100;
  const ruler = st.officers[rulerOf(st, live.faction)];
  const rulerCha = ruler && ruler.status !== 'dead' ? ruler.s[4] : 50;
  const side = sideOf(oid);
  let t = 50 + rulerCha / 5 + (live.level - 1) * 2;
  if (side === F.side) t += 10; else if (side !== 'any') t -= 25;
  if (officerById[oid].faction === live.faction) t += 10; // 본래 이 나라 사람
  t += activeBonds(st, oid).length * 5;
  if (st.factions[live.faction].gold <= 0) t -= 10;         // 급료가 밀림
  if (live.spouse) t = Math.max(t, 70);                     // 혼인한 장수는 쉽게 떠나지 않는다
  return Math.max(0, Math.min(100, Math.round(t)));
}

// 한 달 충성 변화와 출분. 보고 문장 목록을 돌려준다
export function monthlyLoyalty(st, rnd = Math.random) {
  const out = [];
  for (const [id, o] of Object.entries(st.officers)) {
    if (o.status !== 'serving' && o.status !== 'injured') continue;
    if (!o.faction) continue;
    if (isRuler(st, id)) { o.loyalty = 100; continue; }
    const t = loyaltyTarget(st, id);
    o.loyalty += Math.sign(t - o.loyalty) * Math.min(2, Math.abs(t - o.loyalty));
    if (o.loyalty < 25 && rnd() < 0.12) {
      const fid = o.faction;
      leave(st, id);
      out.push({ fid, text: `${cityById[o.city].name} — ${j(officerById[id].name, '이/가')} 불만을 품고 떠나 재야로 숨었다.` });
    }
  }
  return out;
}

function leave(st, id) {
  const o = st.officers[id], cs = st.cities[o.city];
  for (const k of ['governor', 'general', 'advisor']) if (cs[k] === id) cs[k] = null;
  delete st.orders[id];
  Object.assign(o, { faction: null, status: 'free', hidden: false, troops: 0, loyalty: 0 });
}

// 포상: 금으로 충성을 산다. 한 달에 한 번
export const REWARD_COST = { L: 400, H: 250, E: 150, N: 100 };
export function canReward(st, oid) {
  const o = st.officers[oid];
  return o.faction === st.player && !isRuler(st, oid) && o.status !== 'captive' && o.rewarded !== monthKey(st)
    && st.factions[st.player].gold >= REWARD_COST[officerById[oid].rank] && o.loyalty < 100;
}
export function reward(st, oid) {
  if (!canReward(st, oid)) return null;
  const o = st.officers[oid];
  st.factions[st.player].gold -= REWARD_COST[officerById[oid].rank];
  o.loyalty = Math.min(100, o.loyalty + 12);
  o.rewarded = monthKey(st);
  return o.loyalty;
}
const monthKey = st => st.date.y * 12 + st.date.m;

// 등용 ---------------------------------------------------------------
const BASE = { L: 0.15, H: 0.3, E: 0.5, N: 0.65 };
export const HIRE_COST = { L: 600, H: 350, E: 180, N: 100 };

// 이 장수(oid)가 재야 장수(tid)를 데려올 확률
export function courtChance(st, oid, tid, captive = false) {
  const t = officerById[tid], live = st.officers[tid], fid = st.officers[oid].faction;
  if (tid === 'king-dead' && !(st.officers.aragorn?.faction === fid && st.officers.aragorn.status === 'serving')) return 0;
  const side = sideOf(tid), fside = factionById[fid]?.side;
  let p = BASE[t.rank] + (S(st, oid)[4] - 60) / 150 + skillFx(oid, 'persuade', 0) + (live.courted || 0) * 0.05;
  if (side === fside) p += 0.15; else if (side !== 'any') p -= 0.45;
  if (captive) {
    p -= 0.15 + (live.loyalty || 0) / 250;              // 옛 주인에게 충성할수록 어렵다
    const old = live.prevFaction;
    if (live.wasRuler) p = 0;   // 군주는 설득되지 않는다
  }
  return Math.max(0, Math.min(0.95, p));
}

export function courtTargets(st, oid) {
  const city = st.officers[oid].city;
  return Object.keys(st.officers).filter(id => {
    const o = st.officers[id];
    return o.city === city && o.status === 'free' && !o.hidden;
  });
}

// 등용 명령 실행
export function court(st, oid, tid, rnd = Math.random) {
  const me = officerById[oid], t = officerById[tid], live = st.officers[tid], F = st.factions[st.officers[oid].faction];
  const cn = cityById[st.officers[oid].city].name;
  if (live.status !== 'free' || live.city !== st.officers[oid].city) return null;
  const cost = HIRE_COST[t.rank];
  if (F.gold < cost) return `${cn} — ${j(me.name, '이/가')} ${j(t.name, '을/를')} 맞으려 했으나 예물로 쓸 금이 모자랐다.`;
  if (rnd() < courtChance(st, oid, tid)) {
    F.gold -= cost;
    join(st, tid, st.officers[oid].faction, 55 + Math.round(S(st, oid)[4] / 5));
    return { text: `${cn} — ${j(me.name, '이/가')} ${j(t.name, '을/를')} 설득했다. ${j(t.name, '이/가')} 뜻을 함께하기로 했다! (금 −${cost})`, joined: tid };
  }
  live.courted = (live.courted || 0) + 1;
  return `${cn} — ${j(me.name, '이/가')} ${j(t.name, '을/를')} 찾아갔으나 거절당했다. (다음엔 조금 더 쉬워진다)`;
}

export function join(st, tid, fid, loyalty) {
  Object.assign(st.officers[tid], { faction: fid, status: 'serving', hidden: false, loyalty, troops: 0, train: 30, courted: 0, heldBy: null });
}

// 포로 ---------------------------------------------------------------
export function captives(st, fid = st.player) {
  return Object.keys(st.officers).filter(id => st.officers[id].status === 'captive' && st.officers[id].heldBy === fid);
}

// 포로로 잡는다 (M4 전투에서 쓴다)
export function capture(st, tid, byFid, cityId) {
  const o = st.officers[tid], cs = st.cities[o.city];
  if (cs) for (const k of ['governor', 'general', 'advisor']) if (cs[k] === tid) cs[k] = null;
  delete st.orders[tid];
  const wasRuler = isRuler(st, tid) ? o.faction : null;
  strip(st, tid, byFid);
  Object.assign(o, { prevFaction: o.faction, wasRuler, faction: null, status: 'captive', heldBy: byFid, city: cityId, troops: 0, handled: null, loyalty: Math.max(50, o.loyalty) });
}

// 설득: 군주의 매력으로 한다. 포로마다 한 달 한 번
export function persuadeChance(st, tid, fid = st.player) {
  const ruler = rulerOf(st, fid);
  if (st.officers[ruler]?.status !== 'serving' || st.officers[ruler].faction !== fid) return 0;
  return courtChance(st, ruler, tid, true);
}
export const handledThisMonth = (st, tid) => st.officers[tid].handled === monthKey(st);

export function persuade(st, tid, rnd = Math.random) {
  const o = st.officers[tid], t = officerById[tid];
  if (o.status !== 'captive' || handledThisMonth(st, tid)) return null;
  o.handled = monthKey(st);
  if (rnd() < persuadeChance(st, tid, o.heldBy)) {
    join(st, tid, o.heldBy, 45);
    if (o.faction === st.player) (st.stats ||= { wins: 0, losses: 0, joined: 0 }).joined++;
    return { ok: true, text: `${j(t.name, '이/가')} 마침내 무릎을 꿇고 충성을 맹세했다.` };
  }
  o.loyalty = Math.max(0, (o.loyalty || 70) - 8); // 옛 주인에 대한 마음이 조금씩 흔들린다
  return { ok: false, text: `${j(t.name, '은/는')} 고개를 돌렸다. "옛 주인을 저버릴 수는 없소."` };
}

// 석방: 옛 세력의 가까운 도시로 돌려보낸다. 아군 자유 진영 장수의 충성 +2
export function release(st, tid) {
  const o = st.officers[tid], t = officerById[tid], fid = o.prevFaction;
  const home = fid && nearestCity(st, o.city, fid);
  o.wasRuler = null;
  if (home) Object.assign(o, { faction: fid, status: 'serving', city: home, heldBy: null, loyalty: Math.min(100, (o.loyalty || 70) + 10) });
  else Object.assign(o, { faction: null, status: 'free', hidden: false, heldBy: null });
  bumpLoyalty(st, 'free', 2);
  return `${j(t.name, '을/를')} 풀어 주었다. 너그러운 처사에 사람들이 감복했다.`;
}

// 처형: 자유 진영 장수들은 실망하고(충성 −4), 어둠 진영은 개의치 않는다
export function execute(st, tid) {
  const o = st.officers[tid], t = officerById[tid];
  Object.assign(o, { status: 'dead', heldBy: null, faction: null });
  bumpLoyalty(st, 'free', -4);
  return `${j(t.name, '이/가')} 처형되었다.`;
}

function bumpLoyalty(st, side, n) {
  for (const [id, o] of Object.entries(st.officers)) {
    if (o.faction === st.player && o.status === 'serving' && sideOf(id) === side && !isRuler(st, id)) o.loyalty = Math.max(0, Math.min(100, o.loyalty + n));
  }
}

export function nearestCity(st, from, fid) {
  const seen = new Set([from]); let q = [from];
  while (q.length) {
    const nq = [];
    for (const c of q) for (const n of neighbors(c)) {
      if (seen.has(n)) continue;
      if (st.cities[n].owner === fid) return n;
      seen.add(n); nq.push(n);
    }
    q = nq;
  }
  return null;
}

// 나이와 수명 ---------------------------------------------------------------
// 해가 바뀔 때 한 살씩. 수명이 가까우면 세상을 떠날 수 있다. 문장 목록 [{fid, text}]
export function yearlyAging(st, rnd = Math.random) {
  const out = [];
  for (const [id, o] of Object.entries(st.officers)) {
    if (o.age == null || o.status === 'dead') continue;
    o.age++;
    if (o.status === 'quest') continue;
    const over = o.age - o.life;
    const p = over >= 0 ? 0.3 + over * 0.08 : over >= -4 ? 0.06 : 0;
    if (p && rnd() < p) out.push(...naturalDeath(st, id));
  }
  return out;
}

// 늙어서 세상을 떠난다. 보물은 세력 창고로, 군주였다면 승계
export function naturalDeath(st, id) {
  const o = st.officers[id], fid = o.faction, name = officerById[id].name;
  const cs = st.cities[o.city];
  if (cs) for (const k of ['governor', 'general', 'advisor']) if (cs[k] === id) cs[k] = null;
  delete st.orders?.[id];
  const was = fid && rulerOf(st, fid) === id;
  strip(st, id, fid, { lose: false });
  Object.assign(o, { status: 'dead', troops: 0, heldBy: null, faction: null });
  const out = [{ fid, text: `${j(name, '이/가')} ${o.age}세로 세상을 떠났다.` }];
  if (fid && st.factions[fid]?.heir === id) st.factions[fid].heir = null;
  if (was) for (const t of succeedFn(st, fid)) out.push({ fid, text: t });
  return out;
}
let succeedFn = () => [];
export const setSuccession = fn => { succeedFn = fn; };

// 후계자 지정 (군주가 쓰러지면 이 장수가 잇는다)
export const canHeir = (st, id) => {
  const o = st.officers[id];
  return o.faction === st.player && ['serving', 'injured'].includes(o.status) && !isRuler(st, id);
};
export function setHeir(st, id) {
  if (!canHeir(st, id)) return null;
  st.factions[st.player].heir = id;
  return `${j(officerById[id].name, '을/를')} 후계자로 정했다.`;
}
