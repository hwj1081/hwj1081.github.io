// 위임의 판단: 위협 읽기, 위기 때의 방어, 이길 만한 싸움만 고르는 출정. DOM을 쓰지 않는다.
// 플레이어가 맡긴 성(방침이 있는 성)과 "추천 명령"에서 쓴다.
import { neighbors } from '../data/cities.js';
import { attackers, defenseOf, predict, power } from './battle.js';
import { level, link, playerCanAttack } from './diplomacy.js';
import { factionById } from '../data/factions.js';

const mk = st => st.date.y * 12 + st.date.m;
const hostileTo = (st, a, b) => !!a && !!b && a !== b && level(st, a, b) === 'hostile' && !(link(st, a, b)?.truce > 0);

// 이웃의 적이 이 성을 쳤을 때 이길 확률 가운데 가장 큰 값 (0~1). 한 차례 계산해 둔다
let cache = { st: null, key: null, map: {} };
export function resetThreat() { cache = { st: null, key: null, map: {} }; }
export function threatOf(st, city) {
  const key = mk(st);
  if (cache.st !== st || cache.key !== key) cache = { st, key, map: {} };
  if (city in cache.map) return cache.map[city];
  const me = st.cities[city].owner;
  let worst = 0, from = null;
  for (const n of neighbors(city)) {
    const foe = st.cities[n].owner;
    if (!foe || foe === me) continue;
    const L = link(st, foe, me);
    // 적대면 그대로, 동맹이 아닌 다른 진영(휴전·중립)은 언제 돌아설지 몰라 반만 친다
    const k = hostileTo(st, foe, me) ? 1 : (!L?.ally && (factionById[foe]?.side !== factionById[me]?.side || (L?.v ?? 0) < 0)) ? 0.5 : 0;
    if (!k) continue;
    const av = attackers(st, n, foe).sort((a, b) => power(st, b) - power(st, a));
    if (av.length < 2) continue;
    const ids = av.slice(0, Math.min(3, av.length - 1));
    const p = predict(st, { atk: { fid: foe, from: n, ids: [...ids, null, null].slice(0, 3), form: 'atk' }, def: defenseOf(st, city) }, 8);
    if (p * k > worst) { worst = p * k; from = n; }
  }
  cache.map[city] = worst;
  (cache.from ||= {})[city] = from;
  return worst;
}
export const threatFrom = (st, city) => { threatOf(st, city); return cache.from?.[city] || null; };
export const CRISIS = 0.35;

// 이 장수들이 성을 비우면 그 성이 얼마나 위태로워지는가 (잠시 빼 놓고 계산)
export function threatWithout(st, city, ids) {
  const keep = ids.filter(Boolean).map(id => [id, st.officers[id].city]);
  for (const [id] of keep) st.officers[id].city = '__away';
  const saved = cache; cache = { st: null, key: null, map: {} };
  const t = threatOf(st, city);
  cache = saved;
  for (const [id, c] of keep) st.officers[id].city = c;
  return t;
}

// 성을 지키는 장수는 셋까지다. 이 장수가 그 성에 가면 지키는 셋 안에 드는가
const defenders = (st, city, fid) => Object.keys(st.officers).filter(id => { const o = st.officers[id]; return o.faction === fid && o.city === city && o.status === 'serving' && o.troops > 0; })
  .sort((a, b) => power(st, b) - power(st, a));
export const wouldDefend = (st, city, oid) => { const d = defenders(st, city, st.officers[oid].faction).filter(id => id !== oid); return d.length < 3 || power(st, oid) > power(st, d[2]); };
export const isSpare = (st, oid) => { const o = st.officers[oid]; return !defenders(st, o.city, o.faction).slice(0, 3).includes(oid); };

// 장수를 가장 위태로운 우리 성으로 보낸다 (우리 성만 지나서, 가서 지키는 셋 안에 들 곳만)
// force: 지금 성이 위태로워도 (그 성에서 남는 장수일 때)
export function reinforceTarget(st, oid, force = false) {
  const live = st.officers[oid], fid = live.faction, from = live.city;
  const mine = Object.keys(st.cities).filter(c => st.cities[c].owner === fid);
  const danger = mine.filter(c => c !== from && threatOf(st, c) >= CRISIS && wouldDefend(st, c, oid)).sort((a, b) => threatOf(st, b) - threatOf(st, a));
  if (!danger.length || (!force && threatOf(st, from) >= CRISIS)) return null;
  const prev = { [from]: null }; let q = [from];
  while (q.length) {
    const nq = [];
    for (const c of q) for (const n of neighbors(c)) { if (n in prev || st.cities[n].owner !== fid) continue; prev[n] = c; nq.push(n); }
    q = nq;
  }
  const goal = danger.find(c => c in prev);
  if (!goal) return null;
  let step = goal;
  while (prev[step] !== from) step = prev[step];
  return step;
}

// 맡긴 성에서 이길 만한 출정을 고른다. 균형은 아주 유리할 때만, 군사는 조금 더 과감하게. 내정은 치지 않는다.
const NEED = { bal: 0.75, mil: 0.62 };
const MAX = { bal: 1, mil: 2 };
export function delegatePlans(st, taken = new Set()) {
  const fid = st.player, plans = [];
  const busy = new Set(taken), used = new Set();
  const per = {};
  const cities = Object.keys(st.cities).filter(c => st.cities[c].owner === fid && NEED[st.cities[c].policy]);
  const cand = [];
  for (const cid of cities) {
    const pol = st.cities[cid].policy;
    if (threatOf(st, cid) >= CRISIS) continue; // 위태로운 성은 지킨다
    const av = attackers(st, cid, fid).filter(id => !st.orders[id]).sort((a, b) => power(st, b) - power(st, a));
    if (av.length < 2) continue;
    const ids = av.slice(0, Math.min(3, av.length - 1));
    for (const n of neighbors(cid)) {
      const ts = st.cities[n], owner = ts.owner;
      if (owner === fid || busy.has(n)) continue;
      if (owner && !(playerCanAttack(st, owner) && hostileTo(st, fid, owner))) continue;
      const plan = { atk: { fid, from: cid, ids: [...ids, null, null].slice(0, 3), form: 'atk' }, def: defenseOf(st, n), auto: true };
      const p = predict(st, plan, 12);
      if (p >= NEED[pol]) cand.push({ plan, p, pol, cid });
    }
  }
  cand.sort((a, b) => b.p - a.p);
  for (const c of cand) {
    const k = st.cities[c.cid].policy;
    if ((per[k] || 0) >= MAX[k] || busy.has(c.plan.def.city) || c.plan.atk.ids.some(id => id && used.has(id))) continue;
    if (threatWithout(st, c.cid, c.plan.atk.ids) >= CRISIS) continue; // 나간 사이 성이 떨어질 듯하면 참는다
    per[k] = (per[k] || 0) + 1; busy.add(c.plan.def.city);
    for (const id of c.plan.atk.ids) if (id) used.add(id);
    plans.push(c.plan);
  }
  return plans;
}
