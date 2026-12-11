// 병력 옮기기. DOM을 쓰지 않는다.
// - 행군: 먼 우리 성까지 길을 따라 한 달에 한 성씩 저절로 간다 (장수.march = 목적지)
// - 같은 성 안: 장수끼리, 장수와 수비대 사이에 병사를 바로 주고받는다
// - 이웃 성으로 보내기: 병사나 수비대를 보낸다. 이동 명령처럼 턴이 끝날 때(전투 뒤) 닿는다 (st.convoys)
import { neighbors, cityById } from '../data/cities.js';
import { officerById } from '../data/officers.js';
import { troopCap, levyCap } from './domestic.js';
import { j } from '../josa.js';

const LEVY_TRAIN = 30; // 수비대를 장수 병사로 돌리면 이만큼 훈련된 병사

// 우리 성만 지나는 가장 짧은 길 (from 다음부터 to까지). 못 가면 null
export function pathTo(st, from, to, fid = st.player) {
  if (from === to) return [];
  const prev = { [from]: null }; let q = [from];
  while (q.length) {
    const nq = [];
    for (const c of q) for (const n of neighbors(c)) {
      if (n in prev || st.cities[n].owner !== fid) continue;
      prev[n] = c;
      if (n === to) { const path = [n]; let s = c; while (s !== from) { path.unshift(s); s = prev[s]; } return path; }
      nq.push(n);
    }
    q = nq;
  }
  return null;
}
// 이 장수가 갈 수 있는 우리 성과 걸리는 달 수 { city: months }
export function marchTargets(st, oid) {
  const live = st.officers[oid], fid = live.faction, out = {};
  const dist = { [live.city]: 0 }; let q = [live.city];
  while (q.length) {
    const nq = [];
    for (const c of q) for (const n of neighbors(c)) {
      if (n in dist || st.cities[n].owner !== fid) continue;
      dist[n] = dist[c] + 1; out[n] = dist[n]; nq.push(n);
    }
    q = nq;
  }
  return out;
}
// 행군 명령: 첫걸음은 이웃 성, 나머지는 다음 달부터 저절로
export function marchOrder(st, oid, dest) {
  const p = pathTo(st, st.officers[oid].city, dest, st.officers[oid].faction);
  if (!p || !p.length) return null;
  return p.length === 1 ? { cmd: 'move', to: p[0] } : { cmd: 'move', to: p[0], dest };
}
// 턴이 끝난 뒤: 행군 중인 장수에게 다음 걸음 명령을 미리 넣는다
export function continueMarches(st) {
  for (const [oid, live] of Object.entries(st.officers)) {
    if (!live.march) continue;
    if (live.faction !== st.player || live.status !== 'serving' || live.city === live.march || st.cities[live.city].owner !== live.faction || st.cities[live.city].policy) { delete live.march; continue; }
    const o = marchOrder(st, oid, live.march);
    if (!o) { delete live.march; continue; }
    st.orders[oid] = o;
  }
}

// 부대: { oid } 장수, 또는 { levy: city } 수비대
const isLevy = u => u && u.levy != null;
export const unitCity = (st, u) => isLevy(u) ? u.levy : st.officers[u.oid].city;
export function unitTroops(st, u) { return isLevy(u) ? st.cities[u.levy].levy || 0 : st.officers[u.oid].troops; }
// 받을 수 있는 병사 수
export function unitRoom(st, u) {
  if (isLevy(u)) return Math.max(0, levyCap(st, u.levy) - (st.cities[u.levy].levy || 0) - pendingTo(st, u));
  return Math.max(0, troopCap(st, u.oid) - st.officers[u.oid].troops - pendingTo(st, u));
}
const sameUnit = (a, b) => isLevy(a) ? isLevy(b) && a.levy === b.levy : !isLevy(b) && a.oid === b.oid;
const pendingTo = (st, u) => (st.convoys || []).filter(c => sameUnit(c.to, u)).reduce((s, c) => s + c.n, 0);
export const unitName = (st, u) => isLevy(u) ? `${cityById[u.levy].name} 수비대` : officerById[u.oid].name;

function take(st, u, n) {
  if (isLevy(u)) { st.cities[u.levy].levy -= n; return { n, train: LEVY_TRAIN }; }
  const live = st.officers[u.oid]; live.troops -= n; return { n, train: live.train };
}
function give(st, u, n, train) {
  if (isLevy(u)) { st.cities[u.levy].levy = (st.cities[u.levy].levy || 0) + n; return; }
  const live = st.officers[u.oid], old = live.troops;
  live.troops += n;
  live.train = live.troops ? Math.round((live.train * old + train * n) / live.troops) : live.train;
}
// 이 부대가 이번 달 이웃 성으로 보낼 수 있는가 (부대마다 한 달 한 번)
const sentAlready = (st, u) => (st.convoys || []).some(c => sameUnit(c.from, u));

// 보낼 수 있는 곳: 같은 성의 다른 부대(바로), 이웃 우리 성의 부대(턴 끝에)
export function transferTargets(st, from) {
  const fid = st.player, city = unitCity(st, from);
  const unitsIn = c => [
    ...Object.keys(st.officers).filter(id => { const o = st.officers[id]; return o.faction === fid && o.city === c && o.status === 'serving'; }).map(oid => ({ oid })),
    { levy: c }];
  const here = unitsIn(city).filter(u => !sameUnit(u, from));
  const away = sentAlready(st, from) ? [] : neighbors(city).filter(n => st.cities[n].owner === fid && !st.cities[n].policy).map(n => ({ city: n, units: unitsIn(n) }));
  return { here, away };
}

// 병사 옮기기. 같은 성이면 바로, 이웃 성이면 턴 끝에 닿는다. 옮긴 수를 돌려준다
export function transfer(st, from, to, n) {
  const fc = unitCity(st, from), tc = unitCity(st, to);
  if (st.cities[fc].owner !== st.player || st.cities[tc].owner !== st.player) return 0;
  if (fc !== tc && (!neighbors(fc).includes(tc) || sentAlready(st, from))) return 0;
  n = Math.min(Math.floor(n / 10) * 10, unitTroops(st, from), unitRoom(st, to));
  if (n < 10) return 0;
  const got = take(st, from, n);
  if (fc === tc) give(st, to, n, got.train);
  else (st.convoys ||= []).push({ from, to, n, train: got.train });
  return n;
}
export function cancelConvoy(st, i) {
  const c = st.convoys?.[i];
  if (!c) return;
  st.convoys.splice(i, 1);
  give(st, c.from, c.n, c.train);
}
// 턴 끝(명령 실행 때): 보낸 병사가 닿는다. 받을 곳이 사라졌으면 보낸 곳으로 돌아간다
export function deliverConvoys(st) {
  const lines = [];
  for (const c of st.convoys || []) {
    const ok = u => st.cities[unitCity(st, u)].owner === st.player && (isLevy(u) || st.officers[u.oid].status === 'serving');
    if (ok(c.to)) {
      const room = isLevy(c.to) ? levyCap(st, c.to.levy) - (st.cities[c.to.levy].levy || 0) : troopCap(st, c.to.oid) - st.officers[c.to.oid].troops;
      const n = Math.min(c.n, Math.max(0, room));
      give(st, c.to, n, c.train);
      if (c.n > n && ok(c.from)) give(st, c.from, c.n - n, c.train);
      lines.push(`${unitName(st, c.from)}의 병사 ${n}명이 ${unitName(st, c.to)}에게 닿았다.`);
    } else if (ok(c.from)) {
      give(st, c.from, c.n, c.train);
      lines.push(`${j(unitName(st, c.to), '이/가')} 사라져 병사 ${c.n}명이 돌아왔다.`);
    } else lines.push(`보낸 병사 ${c.n}명이 길을 잃고 흩어졌다.`);
  }
  st.convoys = [];
  return lines;
}
