// 외교: 관계, 동맹·휴전, 교역, 선물, 혼인, 인질, AI 성향. DOM을 쓰지 않는다.
import { FACTIONS, factionById } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { isRuler, nearestCity } from './officers.js';
import { j } from '../josa.js';

// AI 성향: defend 방어, aggr 침략, cunning 교활, trade 교역
export const PERSONA = {
  gondor: 'defend', rohan: 'defend', rivendell: 'defend', lorien: 'defend', mirkwood: 'defend',
  erebor: 'trade', dale: 'trade', mordor: 'aggr', isengard: 'cunning', harad: 'aggr', rhun: 'aggr',
};
export const PERSONA_NAME = { defend: '수비형', aggr: '침략형', cunning: '교활', trade: '교역형' };
export const PERSONA_DESC = {
  defend: '먼저 칼을 뽑는 일이 드물다. 이길 것이 확실할 때만 나선다.',
  aggr: '틈만 보이면 쳐들어온다.',
  cunning: '이익을 따라 편을 바꾼다. 동맹도 믿기 어렵다.',
  trade: '교역을 반기고 선물에 쉽게 마음을 연다.',
};
// 출정 확률(난이도 보정 전)과 출정에 필요한 예상 승률
export const AI_WAR = { defend: [0.18, 0.72], aggr: [0.45, 0.55], cunning: [0.33, 0.62], trade: [0.12, 0.75] };

export const LEVELS = [
  { k: 'ally', name: '동맹' }, { k: 'friend', name: '우호' }, { k: 'neutral', name: '중립' }, { k: 'hostile', name: '적대' },
];

const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
const sideOf = f => factionById[f]?.side;

// 처음 관계
const START = [
  ['gondor', 'rohan', 75, 'ally'], ['erebor', 'dale', 75, 'ally'], ['rivendell', 'lorien', 65, 'ally'],
  ['mordor', 'harad', 70, 'ally'], ['mordor', 'rhun', 70, 'ally'], ['harad', 'rhun', 45],
  ['mordor', 'isengard', 15], ['isengard', 'harad', 10], ['isengard', 'rhun', 10],
  ['lorien', 'mirkwood', 45], ['rivendell', 'mirkwood', 45], ['mirkwood', 'dale', 40],
];
export function initDiplomacy() {
  const dip = {};
  for (const a of FACTIONS) for (const b of FACTIONS) {
    if (a.id >= b.id) continue;
    dip[key(a.id, b.id)] = { v: a.side === b.side ? 30 : -60, ally: false, truce: 0, marriage: null, hostage: {} };
  }
  for (const [a, b, v, t] of START) Object.assign(dip[key(a, b)], { v, ally: t === 'ally' });
  return dip;
}

export const link = (st, a, b) => (a && b && a !== b ? st.dip[key(a, b)] : null);
export const relV = (st, a, b) => link(st, a, b)?.v ?? 0;
export function level(st, a, b) {
  const L = link(st, a, b);
  if (!L) return 'neutral';
  if (L.ally) return 'ally';
  if (L.v >= 30) return 'friend';
  if (L.v >= -30 || L.truce > 0) return 'neutral';
  return 'hostile';
}
export const levelName = k => LEVELS.find(x => x.k === k)?.name || k;
const cap = (st, a, b) => (sideOf(a) === sideOf(b) ? 100 : 35); // 진영이 다르면 우호까지만
export function bump(st, a, b, n) {
  const L = link(st, a, b); if (!L) return;
  L.v = Math.max(-100, Math.min(cap(st, a, b), Math.round(L.v + n)));
}

// 칠 수 있는가: 중립 마을, 적대, 또는 (교활) 중립인 상대
export function canAttack(st, a, b, rnd = Math.random) {
  if (!b) return true;
  const L = link(st, a, b);
  if (!L || L.ally || L.truce > 0) return false;
  if (L.v < -30) return true;
  return PERSONA[a] === 'cunning' && L.v < 0 && rnd() < 0.3;
}

// 전쟁: 공격하면 관계가 무너진다. 동맹을 깨면 같은 진영의 평판이 떨어지고 인질을 잃는다
export function declareWar(st, a, b) {
  const L = link(st, a, b), out = [];
  if (!L) return out;
  if (L.ally || L.truce > 0) {
    out.push(`${j(fname(a), '이/가')} ${j(fname(b), '과/와')}의 ${L.ally ? '동맹' : '휴전'}을 깨뜨렸다!`);
    for (const f of FACTIONS) if (f.id !== a && f.id !== b && f.side === sideOf(a)) bump(st, a, f.id, -10);
    // 깬 쪽이 보낸 인질은 붙잡히고, 상대가 보낸 인질은 돌아간다
    const mine = L.hostage[a];
    if (mine && st.officers[mine]?.status === 'hostage') {
      Object.assign(st.officers[mine], { prevFaction: a, faction: null, status: 'captive', heldBy: b, handled: null });
      out.push(`인질로 가 있던 ${j(officerById[mine].name, '이/가')} 옥에 갇혔다.`);
    }
    const theirs = L.hostage[b];
    if (theirs) returnHostage(st, theirs, b);
    L.hostage = {};
  }
  L.ally = false; L.truce = 0; L.marriage = null;
  L.v = Math.min(L.v, -60);
  return out;
}

function returnHostage(st, id, fid) {
  const o = st.officers[id];
  if (!o || o.status !== 'hostage') return;
  const home = nearestCity(st, o.city, fid) || Object.keys(st.cities).find(c => st.cities[c].owner === fid);
  if (home) Object.assign(o, { status: 'serving', city: home, heldBy: null });
  else Object.assign(o, { status: 'free', faction: null, hidden: false, heldBy: null });
}

export const fname = f => factionById[f]?.name || '중립';

// 플레이어의 외교 행동 ----------------------------------------------------
const mk = st => st.date.y * 12 + st.date.m;
const done = (st, f, act) => (st.dipDone ||= {})[f + ':' + act] === mk(st);
const mark = (st, f, act) => { (st.dipDone ||= {})[f + ':' + act] = mk(st); };

export const GIFTS = [300, 800];
export function giftGain(st, to, gold) {
  const p = PERSONA[to];
  const k = p === 'trade' ? 1.4 : p === 'aggr' ? 0.6 : 1;
  return Math.round(gold / 40 * k);
}
export function gift(st, to, gold) {
  const F = st.factions[st.player];
  if (F.gold < gold || done(st, to, 'gift')) return null;
  F.gold -= gold; mark(st, to, 'gift');
  const g = giftGain(st, to, gold);
  bump(st, st.player, to, g);
  return `${fname(to)}에 금 ${gold}을 보냈다. 관계 +${g}`;
}

// 교역: 우호 이상. 금 500 ↔ 식량. 데일·교역형은 값을 잘 쳐 준다
export function tradeRate(st, to) {
  const good = PERSONA[to] === 'trade' || st.player === 'dale';
  return { food: good ? 1300 : 1000, gold: good ? 450 : 350 }; // 금 500 → 식량, 식량 1000 → 금
}
export const canTrade = (st, to) => ['ally', 'friend'].includes(level(st, st.player, to)) && !done(st, to, 'trade');
export function trade(st, to, dir) {
  const F = st.factions[st.player], r = tradeRate(st, to);
  if (!canTrade(st, to)) return null;
  if (dir === 'buy') { if (F.gold < 500) return null; F.gold -= 500; F.food += r.food; }
  else { if (F.food < 1000) return null; F.food -= 1000; F.gold += r.gold; }
  mark(st, to, 'trade'); bump(st, st.player, to, 2);
  return dir === 'buy' ? `${fname(to)}에서 식량 ${r.food}을 사 왔다 (금 −500).` : `${fname(to)}에 식량 1000을 팔았다 (금 +${r.gold}).`;
}

// 동맹 제안
export function allyChance(st, to) {
  const L = link(st, st.player, to);
  if (!L || L.ally || sideOf(to) !== sideOf(st.player) || L.v < 55) return 0;
  const p = PERSONA[to];
  return Math.max(0, Math.min(0.95, (L.v - 50) / 40 + (p === 'defend' ? 0.15 : p === 'cunning' ? -0.15 : 0)));
}
export function proposeAlliance(st, to, rnd = Math.random) {
  const p = allyChance(st, to);
  if (!p || done(st, to, 'ally')) return null;
  mark(st, to, 'ally');
  const L = link(st, st.player, to);
  if (rnd() < p) { L.ally = true; L.truce = 0; bump(st, st.player, to, 10); return { ok: true, text: `${j(fname(to), '이/가')} 동맹을 받아들였다!` }; }
  bump(st, st.player, to, -3);
  return { ok: false, text: `${j(fname(to), '은/는')} 아직 때가 아니라며 사양했다.` };
}

// 휴전: 적대일 때 금으로 산다 (12달)
export function truceCost(st, to) {
  const mine = Object.values(st.cities).filter(c => c.owner === st.player).length;
  const theirs = Object.values(st.cities).filter(c => c.owner === to).length;
  return Math.round((400 + Math.max(0, theirs - mine) * 300 + (PERSONA[to] === 'aggr' ? 400 : 0)) / 50) * 50;
}
export function truceChance(st, to) {
  const L = link(st, st.player, to);
  if (!L || L.ally || L.truce > 0 || level(st, st.player, to) !== 'hostile') return 0;
  const p = PERSONA[to];
  return p === 'aggr' ? 0.35 : p === 'cunning' ? 0.55 : 0.7;
}
export function proposeTruce(st, to, rnd = Math.random) {
  const p = truceChance(st, to), cost = truceCost(st, to), F = st.factions[st.player];
  if (!p || F.gold < cost || done(st, to, 'truce')) return null;
  mark(st, to, 'truce');
  if (rnd() < p) { F.gold -= cost; const L = link(st, st.player, to); L.truce = 12; L.v = Math.max(L.v, -25); return { ok: true, text: `${j(fname(to), '과/와')} 12달 휴전을 맺었다 (금 −${cost}).` }; }
  return { ok: false, text: `${j(fname(to), '은/는')} 사신을 돌려보냈다.` };
}

// 혼인: 동맹 사이. 우리 장수 한 명이 상대 왕가와 혼례를 올린다 → 동맹이 굳어지고 그 장수 충성 하한 70
export const MARRY_COST = 600;
export const marriageable = (st, id) => {
  const o = st.officers[id];
  return o && o.faction === st.player && o.status === 'serving' && !o.spouse && !isRuler(st, id);
};
export function marry(st, to, id) {
  const L = link(st, st.player, to), F = st.factions[st.player];
  if (!L?.ally || L.marriage || !marriageable(st, id) || F.gold < MARRY_COST) return null;
  F.gold -= MARRY_COST;
  L.marriage = id; st.officers[id].spouse = to; st.officers[id].loyalty = Math.max(st.officers[id].loyalty, 80);
  bump(st, st.player, to, 20);
  return `${j(officerById[id].name, '이/가')} ${fname(to)} 왕가와 혼례를 올렸다. 두 나라의 맹약이 굳어졌다.`;
}

// 인질: 동맹에게 장수를 보낸다 → 관계 +15, 상대는 동맹을 깨지 않는다
export function sendHostage(st, to, id) {
  const L = link(st, st.player, to);
  if (!L?.ally || L.hostage[st.player] || !marriageable(st, id)) return null;
  const host = Object.keys(st.cities).find(c => st.cities[c].owner === to && factionById[to].capital === c) || Object.keys(st.cities).find(c => st.cities[c].owner === to);
  if (!host) return null;
  const o = st.officers[id], cs = st.cities[o.city];
  for (const k of ['governor', 'general', 'advisor']) if (cs[k] === id) cs[k] = null;
  delete st.orders[id];
  Object.assign(o, { status: 'hostage', heldBy: to, city: host });
  L.hostage[st.player] = id;
  bump(st, st.player, to, 15);
  return `${j(officerById[id].name, '이/가')} 인질로 ${cityById[host].name}에 갔다.`;
}
export function recallHostage(st, to) {
  const L = link(st, st.player, to), id = L?.hostage[st.player];
  if (!id) return null;
  returnHostage(st, id, st.player);
  delete L.hostage[st.player];
  bump(st, st.player, to, -10);
  return `${j(officerById[id].name, '이/가')} 인질에서 풀려 돌아왔다.`;
}

export function breakAlliance(st, to) { return declareWar(st, st.player, to); }

// 다른 세력이 보낸 제안에 답한다
export function answer(st, i, yes) {
  const p = st.proposals?.[i];
  if (!p) return null;
  st.proposals.splice(i, 1);
  const L = link(st, st.player, p.from);
  if (!yes) { bump(st, st.player, p.from, -5); return `${fname(p.from)}의 제안을 물리쳤다.`; }
  if (p.type === 'ally') { L.ally = true; L.truce = 0; bump(st, st.player, p.from, 10); return `${j(fname(p.from), '과/와')} 동맹을 맺었다!`; }
  if (p.type === 'truce') { L.truce = 12; L.v = Math.max(L.v, -25); st.factions[st.player].gold += p.gold || 0; return `${j(fname(p.from), '과/와')} 12달 휴전을 맺었다${p.gold ? ` (금 +${p.gold})` : ''}.`; }
  if (p.type === 'tribute') { const F = st.factions[st.player]; if (F.gold < p.gold) return '바칠 금이 모자라다.'; F.gold -= p.gold; L.v = Math.max(L.v, -25); L.truce = 6; return `${fname(p.from)}에 금 ${p.gold}을 바쳐 6달의 평화를 샀다.`; }
  return null;
}

// 한 달의 외교 흐름 --------------------------------------------------------
// 관계가 제자리로 돌아가고, AI끼리 맺고 끊고, 플레이어에게 제안이 온다
export function monthlyDiplomacy(st, rnd = Math.random) {
  const world = [], mine = [];
  st.proposals = (st.proposals || []).filter(p => mk(st) - p.at < 2);
  for (const [k, L] of Object.entries(st.dip)) {
    const [a, b] = k.split('|');
    const A = st.factions[a], B = st.factions[b];
    if (!A.alive || !B.alive) continue;
    if (L.truce > 0) L.truce--;
    const same = sideOf(a) === sideOf(b);
    const indep = sideOf(a) === 'indep' || sideOf(b) === 'indep';
    const target = L.ally ? 70 : indep ? -10 : same ? (k === key('mordor', 'isengard') ? 10 : 30) : -50;
    if (L.v !== target) L.v += Math.sign(target - L.v);
    // 인질이 머무는 성을 잃었으면 돌려보낸다
    for (const [f, id] of Object.entries(L.hostage)) {
      const o = st.officers[id], host = f === a ? b : a;
      if (!o || o.status !== 'hostage' || st.cities[o.city]?.owner !== host) { returnHostage(st, id, f); delete L.hostage[f]; }
    }
    const player = a === st.player || b === st.player;
    if (player) continue;
    // AI끼리: 교활한 쪽은 동맹을 깰 수 있다
    if (L.ally && !Object.keys(L.hostage).length && !L.marriage && (PERSONA[a] === 'cunning' || PERSONA[b] === 'cunning') && rnd() < 0.03) {
      const br = PERSONA[a] === 'cunning' ? a : b;
      world.push(...declareWar(st, br, br === a ? b : a));
    }
    if (!L.ally && same && L.v >= 25 && rnd() < 0.012) { L.ally = true; world.push(`${j(fname(a), '과/와')} ${j(fname(b), '이/가')} 동맹을 맺었다.`); }
  }
  // 사루만의 야심: 가끔 모르도르와 틀어진다
  const MI = link(st, 'mordor', 'isengard');
  if (MI && st.factions.mordor.alive && st.factions.isengard.alive && !MI.ally && rnd() < 0.025) {
    MI.v -= 45; world.push('사루만이 반지를 탐내 모르도르와 사이가 틀어졌다는 소문이 돈다.');
  }
  // 플레이어에게 오는 제안
  for (const f of FACTIONS) {
    if (f.id === st.player || !st.factions[f.id].alive) continue;
    if (st.proposals.some(p => p.from === f.id)) continue;
    const L = link(st, st.player, f.id), lv = level(st, st.player, f.id);
    if (!L.ally && f.side === sideOf(st.player) && L.v >= 55 && rnd() < 0.08) {
      st.proposals.push({ from: f.id, type: 'ally', at: mk(st) }); mine.push(`${j(f.name, '이/가')} 동맹을 청해 왔다. (외교 화면에서 답한다)`);
    } else if (lv === 'hostile' && strength(st, f.id) < strength(st, st.player) * 0.7 && rnd() < 0.08) {
      const gold = Math.round(strength(st, f.id) / 40 / 50) * 50 + 200;
      st.proposals.push({ from: f.id, type: 'truce', gold, at: mk(st) }); mine.push(`${j(f.name, '이/가')} 금 ${gold}을 바치며 휴전을 청해 왔다.`);
    } else if (lv === 'hostile' && PERSONA[f.id] === 'aggr' && st.factions[st.player].gold >= 800 && strength(st, f.id) > strength(st, st.player) * 1.8 && rnd() < 0.05) {
      const gold = Math.round(st.factions[st.player].gold * 0.3 / 50) * 50 + 300;
      st.proposals.push({ from: f.id, type: 'tribute', gold, at: mk(st) }); mine.push(`${j(f.name, '이/가')} 금 ${gold}의 공물을 요구한다. 바치면 6달 동안 건드리지 않겠다고 한다.`);
    }
  }
  return { world, mine };
}

export function strength(st, fid) {
  let n = 0;
  for (const o of Object.values(st.officers)) if (o.faction === fid && (o.status === 'serving' || o.status === 'injured')) n += o.troops;
  return n;
}

// 전투가 관계에 남기는 흔적
export function afterBattle(st, atk, def) {
  if (!atk || !def) return [];
  const out = level(st, atk, def) !== 'hostile' || link(st, atk, def)?.truce > 0 ? declareWar(st, atk, def) : [];
  bump(st, atk, def, -10);
  // 같은 적과 싸우는 세력들은 고마워한다
  for (const f of FACTIONS) {
    if (f.id === atk || f.id === def || !st.factions[f.id].alive) continue;
    if (level(st, f.id, def) === 'hostile' && f.side === sideOf(atk)) bump(st, atk, f.id, 3);
  }
  return out;
}

// 플레이어가 이 세력의 성을 칠 수 있는가 (동맹·휴전 중이면 먼저 깨야 한다)
export function playerCanAttack(st, fid) {
  const L = link(st, st.player, fid);
  return !L || (!L.ally && !(L.truce > 0));
}
