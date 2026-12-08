import { OFFICERS } from '../data/officers.js';
import { FACTIONS } from '../data/factions.js';
import { ADJ, REGIONS } from '../data/regions.js';

// 장수 상태: { faction, region, status, loyalty, side, origin }
// status: serving(소속) / free(재야) / hidden(숨은 재야) / captive(포로, faction=억류 세력) / army(출진·이동 중) / dead
//         quest(원정대) / unborn(아직 등장 전) / away(행방불명, 이벤트)
export const NO_OFFICER = 40; // 장수가 없을 때 쓰는 능력치

export function initOfficers() {
  const out = {};
  for (const o of Object.values(OFFICERS)) {
    const f = o.faction;
    const st = { faction: null, region: o.region, status: 'serving', loyalty: o.loyalty, side: null, origin: null };
    if (FACTIONS[f]) { st.faction = f; st.side = FACTIONS[f].side; }
    else { st.status = f[0] === '?' ? 'hidden' : 'free'; st.side = f.slice(1); }
    if (o.captor) { st.status = 'captive'; st.faction = o.captor; }
    if (o.id === 'frodo' || o.id === 'sam') st.status = 'quest'; // 반지 원정대 (ring.js)
    if (o.appear) st.status = 'unborn'; // 훗날 등장하는 후계자 (lifecycle.js)
    out[o.id] = st;
  }
  return out;
}

export const info = id => OFFICERS[id];

export function officersAt(s, rid, status = 'serving', faction = null) {
  return Object.keys(s.officers).filter(id => {
    const o = s.officers[id];
    return o.region === rid && o.status === status && (!faction || o.faction === faction);
  });
}

export function factionOfficers(s, fid) {
  return Object.keys(s.officers).filter(id => s.officers[id].faction === fid && s.officers[id].status === 'serving');
}

export function stat(id, key) {
  const o = OFFICERS[id];
  return key === 'war' && o.skills.includes('용맹') ? o.war + 10 : o[key];
}

export function best(ids, key) {
  let b = null;
  for (const id of ids) if (!b || stat(id, key) > stat(b, key)) b = id;
  return b;
}

// 전투 보정: 가장 높은 통솔/무력/지력과 특기 모음
export function battleMods(ids) {
  const m = { lead: NO_OFFICER, war: NO_OFFICER, int: NO_OFFICER, skills: new Set(), chief: best(ids, 'lead') };
  for (const id of ids) {
    m.lead = Math.max(m.lead, stat(id, 'lead'));
    m.war = Math.max(m.war, stat(id, 'war'));
    m.int = Math.max(m.int, stat(id, 'int'));
    for (const k of OFFICERS[id].skills) m.skills.add(k);
  }
  return m;
}

// 내정 배율: 담당 장수 능력치 50이면 1배, 장수가 없으면 0.8배
export function domesticMult(s, rid, key, skillBonus) {
  const who = best(officersAt(s, rid), key);
  let mult = 0.5 + (who ? stat(who, key) : NO_OFFICER) / 100;
  if (who && OFFICERS[who].skills.includes('통치')) mult *= 1.3;
  if (who && skillBonus && OFFICERS[who].skills.includes(skillBonus)) mult *= 2;
  return { mult, who };
}

export function sideOf(s, fid) { return FACTIONS[fid]?.side; }

// 등용 가능 대상: 거점의 재야 장수와 그 거점에 억류된 포로
export function hireTargets(s, rid, fid) {
  const free = officersAt(s, rid, 'free');
  const caps = officersAt(s, rid, 'captive', fid);
  return [...free, ...caps].filter(id => compatible(s, id, fid));
}

export function compatible(s, id, fid) {
  return OFFICERS[id].any || s.officers[id].side === sideOf(s, fid);
}

export function hireChance(s, rid, id) {
  const who = best(officersAt(s, rid), 'cha');
  if (!who) return 0;
  const o = s.officers[id], d = OFFICERS[id];
  let p = 0.25 + (stat(who, 'cha') - 50) / 100;
  if (OFFICERS[who].skills.includes('설득')) p += 0.2;
  if (OFFICERS[who].race === d.race) p += 0.1;
  if (o.status === 'captive') p -= o.loyalty / 250;   // 옛 주군에 대한 충성
  if (d.fixed && o.status === 'captive') p = 0;          // 충성 고정 장수는 포로가 되어도 등용 불가
  return Math.max(0, Math.min(0.95, p));
}

export function join(s, id, fid, rid) {
  const o = s.officers[id];
  Object.assign(o, { faction: fid, region: rid, status: 'serving', side: sideOf(s, fid), origin: null,
    loyalty: OFFICERS[id].fixed ? 100 : Math.max(o.status === 'captive' ? 50 : 65, OFFICERS[id].loyalty - 20) });
}

export function release(s, id) {
  const o = s.officers[id];
  const home = o.origin && s.factions[o.origin]?.alive
    ? Object.keys(s.regions).find(r => s.regions[r].owner === o.origin) : null;
  if (home) Object.assign(o, { faction: o.origin, region: home, status: 'serving', origin: null });
  else Object.assign(o, { faction: null, status: 'free', origin: null });
  return home;
}

export function capture(s, id, captor, rid) {
  const o = s.officers[id];
  Object.assign(o, { origin: o.faction, faction: captor, region: rid, status: 'captive' });
}

// 거점이 함락될 때 그곳의 장수 처리. 후퇴 거점이 있으면 탈출 판정, 없으면 포로.
export function onRegionFall(s, rid, loser, winner, fledTo) {
  const lines = [];
  for (const id of officersAt(s, rid, 'serving', loser)) {
    const sneaky = OFFICERS[id].skills.includes('은신');
    const escape = fledTo && (sneaky || Math.random() < 0.6);
    if (escape) s.officers[id].region = fledTo;
    else if (sneaky) Object.assign(s.officers[id], { faction: null, status: 'free', loyalty: 60 });
    else { capture(s, id, winner, rid); lines.push(`⛓️ ${OFFICERS[id].name}이(가) ${FACTIONS[winner].name}의 포로가 됨`); }
  }
  // 억류되어 있던 포로는 풀려난다
  for (const id of officersAt(s, rid, 'captive', loser)) {
    const o = s.officers[id];
    if (o.origin === winner) { join(s, id, winner, rid); lines.push(`🔓 ${OFFICERS[id].name}이(가) 구출되어 합류`); }
    else { Object.assign(o, { faction: null, status: 'free', origin: null }); lines.push(`🔓 ${OFFICERS[id].name}이(가) 풀려나 재야로`); }
  }
  return lines;
}

// 매달 충성 판정: 충성이 40 미만이면 배신하거나 떠날 수 있다.
export function monthlyLoyalty(s) {
  const lines = [];
  for (const [id, o] of Object.entries(s.officers)) {
    if (o.status !== 'serving' || OFFICERS[id].fixed) continue;
    if (o.loyalty >= 40 || Math.random() > (40 - o.loyalty) / 100) continue;
    const old = o.faction;
    const sec = OFFICERS[id].secret;
    const dest = sec && s.factions[sec]?.alive
      ? (ADJ[o.region].find(r => s.regions[r].owner === sec) || Object.keys(s.regions).find(r => s.regions[r].owner === sec))
      : null;
    if (dest) {
      Object.assign(o, { faction: sec, region: dest, side: sideOf(s, sec), loyalty: 80 });
      if (old === s.player || sec === s.player) lines.push(`🗡️ ${OFFICERS[id].name}이(가) 배신하여 ${FACTIONS[sec].name}(으)로 넘어갔습니다!`);
    } else {
      Object.assign(o, { faction: null, status: 'free', loyalty: 50 });
      if (old === s.player) lines.push(`🚪 ${OFFICERS[id].name}이(가) 불만을 품고 떠나 재야가 되었습니다 (${REGIONS[o.region].name})`);
    }
  }
  return lines;
}

// ─── 일기토 ───────────────────────────────────────────────────
// 양쪽에 장수가 있으면 가장 무력이 높은 장수끼리 맞붙을 수 있다.
// 결과: 이긴 쪽 사기 ×1.15, 진 쪽 ×0.9. 진 장수는 15% 확률로 전사한다.
export const DUEL_CHANCE = 0.25;
export function duel(atkIds, defIds) {
  if (!atkIds.length || !defIds.length) return null;
  const a = best(atkIds, 'war'), d = best(defIds, 'war');
  const brave = [a, d].some(id => OFFICERS[id].skills.includes('용맹'));
  if (Math.random() > DUEL_CHANCE + (brave ? 0.15 : 0)) return null;
  // 5합: 매 합마다 무력 + 운으로 겨룬다
  let sa = 0, sd = 0;
  const strikes = []; // 합마다 공격 측이 이겼는지 (연출용)
  for (let i = 0; i < 5; i++) {
    const ra = stat(a, 'war') + Math.random() * 40, rd = stat(d, 'war') + Math.random() * 40;
    if (ra > rd) sa++; else sd++;
    strikes.push(ra > rd);
  }
  const atkWon = sa > sd;
  return { a, d, atkWon, winner: atkWon ? a : d, loser: atkWon ? d : a, killed: Math.random() < 0.15, score: `${sa}:${sd}`, strikes };
}

// ─── 설전 ─────────────────────────────────────────────────────
// 지력으로 겨루는 말싸움. 등용과 외교 성공률에 ±가 붙는다.
export function debate(aId, bId) {
  const ai = aId ? stat(aId, 'int') : 40, bi = bId ? stat(bId, 'int') : 40;
  const win = Math.random() < Math.max(0.1, Math.min(0.9, 0.5 + (ai - bi) / 100));
  return { win, bonus: win ? 0.15 : -0.1 };
}
