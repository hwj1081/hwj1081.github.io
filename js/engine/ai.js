import { FACTIONS } from '../data/factions.js';
import { REGIONS, ADJ } from '../data/regions.js';
import { OFFICERS } from '../data/officers.js';
import { issue, recruitMax } from './orders.js';
import { officersAt, battleMods, hireTargets, hireChance } from './officers.js';
import { estimateWin } from './battle.js';
import { hostile } from './diplomacy.js';
import { ringActive, hops } from './ring.js';
import { DIFFICULTY } from './state.js';
import { SPECIAL, specialBlock } from './special.js';

// 성향별 기준. attack: 출진에 필요한 예상 승률, keep: 남겨둘 최소 병력 비율
const PROFILE = {
  aggressive:  { attack: 0.55, keep: 0.2 },
  opportunist: { attack: 0.7,  keep: 0.3 },
  defensive:   { attack: 0.85, keep: 0.4 },
};
const FOOD_PER_TROOP = 0.1;

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 인접한 적대 세력의 병력 합
function threat(s, rid, fid) {
  let t = 0;
  for (const n of ADJ[rid]) {
    const o = s.regions[n].owner;
    if (o !== fid && o !== 'neutral' && hostile(s, fid, o)) t += s.regions[n].troops;
  }
  return t;
}

// 전선(공격 가능한 이웃이 있는 거점)까지의 거리
function frontDistance(s, fid) {
  const dist = {}, queue = [];
  for (const [rid, r] of Object.entries(s.regions)) {
    if (r.owner !== fid) continue;
    if (ADJ[rid].some(n => s.regions[n].owner !== fid && hostile(s, fid, s.regions[n].owner))) { dist[rid] = 0; queue.push(rid); }
  }
  while (queue.length) {
    const cur = queue.shift();
    for (const n of ADJ[cur]) {
      if (s.regions[n].owner === fid && dist[n] === undefined) { dist[n] = dist[cur] + 1; queue.push(n); }
    }
  }
  return dist;
}

function tryAttack(s, fid, rid, prof, thr) {
  const r = s.regions[rid];
  const garrison = Math.max(r.troops * prof.keep, thr * 0.6);
  const avail = Math.floor((r.troops - garrison) / 100) * 100;
  if (avail < 500) return false;
  const offs = officersAt(s, rid, 'serving', fid).sort((a, b) => OFFICERS[b].lead - OFFICERS[a].lead);
  const escort = offs.slice(0, Math.min(2, offs.length));
  let pick = null;
  for (const t of ADJ[rid]) {
    const d = s.regions[t];
    if (d.owner === fid || !hostile(s, fid, d.owner)) continue;
    const p = estimateWin({ atk: avail, atkTrain: r.train, def: d.troops, defTrain: d.train, terrain: REGIONS[t].terrain,
      wall: d.wall, atkMods: battleMods(escort), defMods: battleMods(officersAt(s, t, 'serving', d.owner)) }, 40);
    const vsPlayer = d.owner === s.player ? DIFFICULTY[s.difficulty || 'normal'].aiAtk : 0;
    const score = p + (FACTIONS[d.owner]?.capital === t ? 0.05 : 0) + (d.owner === 'neutral' ? -0.05 : 0) - vsPlayer;
    if (p >= prof.attack + vsPlayer && (!pick || score > pick.score)) pick = { t, score, p };
  }
  if (!pick) return false;
  // 저항이 없는 중립 거점에는 소수만 보낸다
  const amount = s.regions[pick.t].troops === 0 ? Math.min(avail, 1000) : avail;
  return issue(s, rid, 'attack', pick.t, amount, escort);
}

function tryMove(s, fid, rid, dist, thr) {
  const r = s.regions[rid];
  if (r.troops < 1000) return false;
  // 후방 거점: 전선 쪽으로 병력을 보낸다 (지휘관 1명은 남긴다)
  if (dist[rid] > 0) {
    const next = ADJ[rid].find(n => s.regions[n].owner === fid && dist[n] === dist[rid] - 1);
    if (!next) return false;
    const offs = officersAt(s, rid, 'serving', fid).sort((a, b) => OFFICERS[b].lead - OFFICERS[a].lead);
    return issue(s, rid, 'move', next, Math.floor(r.troops * 0.8 / 100) * 100, offs.slice(0, Math.max(0, offs.length - 1)));
  }
  // 위협이 없는 전선 거점: 더 위험한 이웃 아군 거점을 돕는다
  if (thr === 0) {
    const weak = ADJ[rid].filter(n => s.regions[n].owner === fid)
      .map(n => ({ n, need: threat(s, n, fid) - s.regions[n].troops })).sort((a, b) => b.need - a.need)[0];
    if (weak && weak.need > 0) return issue(s, rid, 'move', weak.n, Math.floor(r.troops * 0.5 / 100) * 100);
  }
  return false;
}

function domestic(s, fid, rid, thr, upkeep) {
  const r = s.regions[rid], f = s.factions[fid];
  const offs = officersAt(s, rid, 'serving', fid);
  const foodOk = f.food > upkeep * 8;
  const plan = [];
  const sp = SPECIAL[fid];
  if (sp && !specialBlock(s, rid) && sp.ai(s, rid, thr)) plan.push(['special']);
  if (r.loyalty < 45) plan.push(['relief']);
  if (thr > r.troops * 0.8 && foodOk) plan.push(['recruit', Math.min(recruitMax(s, rid), Math.ceil((thr - r.troops) / 100) * 100 + 1000)]);
  if (thr > 0 && r.wall < 70) plan.push(['wall']);
  if (r.troops >= 2000 && r.train < 70) plan.push(['train']);
  if (f.gold > 1500 && offs.some(id => !OFFICERS[id].fixed && s.officers[id].loyalty < 60)) plan.push(['reward']);
  if (foodOk && f.gold > 1500 && recruitMax(s, rid) >= 1000) plan.push(['recruit', Math.min(recruitMax(s, rid), 2000)]);
  if (offs.length && Math.random() < 0.15) plan.push(['search']);
  plan.push(r.agri <= r.comm ? ['agri'] : ['comm'], r.agri <= r.comm ? ['comm'] : ['agri']);
  for (const [type, amount] of plan) {
    if (type === 'recruit' && !(amount >= 100)) continue;
    if (issue(s, rid, type, null, amount || 0)) return true;
  }
  return false;
}

// 어둠의 세력: 나즈굴은 반지를 쫓는다. 최근 목격지 근처라면 더 적극적으로.
function tryHunt(s, fid, rid) {
  if (FACTIONS[fid].side !== 'shadow' || !ringActive(s)) return false;
  const offs = officersAt(s, rid, 'serving', fid);
  if (!offs.length) return false;
  const nazgul = offs.some(id => OFFICERS[id].race === '나즈굴');
  const seen = s.ring.lastSeen && s.turn - s.ring.lastSeen.turn <= 3 && hops(s.ring.lastSeen.rid, rid) <= 3;
  const p = (nazgul ? 0.35 : 0.05) + (seen ? 0.4 : 0);
  return Math.random() < p && issue(s, rid, 'hunt');
}

// 플레이어가 아닌 모든 세력의 이번 달 명령을 정한다.
export function runAI(s) {
  for (const [fid, f] of Object.entries(s.factions)) {
    if (!f.alive || fid === s.player) continue;
    const prof = PROFILE[FACTIONS[fid].ai] || PROFILE.defensive;
    const dist = frontDistance(s, fid);
    const mine = shuffle(Object.keys(s.regions).filter(rid => s.regions[rid].owner === fid));
    let upkeep = 0;
    for (const rid of mine) upkeep += s.regions[rid].troops * FOOD_PER_TROOP * FACTIONS[fid].upkeep;
    for (const rid of mine) {
      if (s.orders[rid]) continue;
      const thr = threat(s, rid, fid);
      // 인재 등용이 가능하면 먼저
      const hire = hireTargets(s, rid, fid).map(id => ({ id, p: hireChance(s, rid, id) })).sort((a, b) => b.p - a.p)[0];
      if (hire && hire.p >= 0.2 && issue(s, rid, 'hire', hire.id)) continue;
      if (tryHunt(s, fid, rid)) continue;
      if (tryAttack(s, fid, rid, prof, thr)) continue;
      if (tryMove(s, fid, rid, dist, thr)) continue;
      domestic(s, fid, rid, thr, upkeep);
    }
  }
}

// 위임: 플레이어가 위임한 거점 중 이번 달 명령이 없는 곳은 AI 내정 규칙으로 명령을 정한다.
export function delegateOrders(s) {
  const fid = s.player, del = s.delegate || {};
  const mine = Object.keys(s.regions).filter(rid => s.regions[rid].owner === fid);
  let upkeep = 0;
  for (const rid of mine) upkeep += s.regions[rid].troops * FOOD_PER_TROOP * FACTIONS[fid].upkeep;
  const done = {};
  for (const rid of mine) {
    if (!del[rid] || s.orders[rid]) continue;
    if (domestic(s, fid, rid, threat(s, rid, fid), upkeep)) done[s.orders[rid].type] = (done[s.orders[rid].type] || 0) + 1;
  }
  return done;
}
