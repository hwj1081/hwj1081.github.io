import { REGIONS, ADJ } from '../data/regions.js';
import { FACTIONS } from '../data/factions.js';
import { OFFICERS } from '../data/officers.js';

// ─── 절대반지 원정대 ───────────────────────────────────────────
// s.ring = { region, members, status: hidden|travel|destroyed|seized, plan: {to, hide}, lastSeen: {rid, turn}, hunts: [] }
export const DOOM = 'mountdoom';
export const BEARER = 'frodo';
export const MAX_MEMBERS = 9;
const AI_START = { year: 3018, month: 9 };   // AI 원정대는 9월에 샤이어를 떠난다
const AI_COUNCIL = { rid: 'rivendell', year: 3019, month: 1 }; // 리븐델에서 엘론드 회의 후 출발
const EYE = 0.25;        // 운명의 산에서 사우론의 눈이 더하는 발각률
const CLIMB_TURNS = 2;   // 운명의 산에서 버텨야 하는 턴 수 (도착한 턴 포함)

export function initRing() {
  return { region: 'hobbiton', members: ['frodo', 'sam'], status: 'hidden', plan: { to: null, hide: false }, lastSeen: null, hunts: [] };
}

const sideOf = owner => FACTIONS[owner]?.side || 'neutral';
export const playerSide = s => FACTIONS[s.player].side;
export const ringActive = s => s.ring.status === 'hidden' || s.ring.status === 'travel';

// 두 거점 사이 걸음 수 (BFS)
export function hops(from, to) {
  if (from === to) return 0;
  const seen = { [from]: 0 }, q = [from];
  while (q.length) {
    const c = q.shift();
    for (const n of ADJ[c]) if (seen[n] === undefined) { seen[n] = seen[c] + 1; if (n === to) return seen[n]; q.push(n); }
  }
  return 99;
}

// 위험을 고려한 최단 경로 (다익스트라). 어둠의 땅은 비싸고, 아군 땅은 싸다.
export function safePath(s, from, to = DOOM) {
  const cost = rid => {
    const sd = sideOf(s.regions[rid].owner);
    return (sd === 'shadow' ? 4 : sd === 'neutral' ? 2 : 1) + (REGIONS[rid].terrain === 'mountain' ? 1 : 0);
  };
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  while (open.size) {
    let cur = null;
    for (const n of open) if (cur === null || dist[n] < dist[cur]) cur = n;
    open.delete(cur);
    if (cur === to) break;
    for (const n of ADJ[cur]) {
      const d = dist[cur] + cost(n);
      if (dist[n] === undefined || d < dist[n]) { dist[n] = d; prev[n] = cur; open.add(n); }
    }
  }
  const path = [];
  for (let c = to; c && c !== from; c = prev[c]) path.unshift(c);
  return path;
}

// 이번 달 이 거점에서 발각될 확률
export function ringRisk(s, rid, hide = false) {
  const r = s.regions[rid], sd = sideOf(r.owner);
  // 어둠의 땅은 주둔 병력이 많을수록 위험하다
  let p = sd === 'shadow' ? 0.15 + Math.min(0.3, r.troops / 50000) : sd === 'neutral' ? 0.08 : 0.03;
  for (const h of s.ring.hunts) {
    const d = hops(h.rid, rid);
    if (d <= 2) p += (h.nazgul ? 0.3 : 0.15) * (d <= 1 ? 1 : 0.5);
  }
  p += s.shadow / 500;
  if (rid === DOOM && !eyeDiverted(s)) p += EYE; // 사우론의 눈
  for (const id of s.ring.members) {
    if (OFFICERS[id].skills.includes('은신')) p -= 0.03;
    if (OFFICERS[id].skills.includes('마법')) p -= 0.05;
  }
  if (hide) p *= 0.5;
  if (s.ring.mirror === s.turn) p *= 0.5; // 갈라드리엘의 거울
  return Math.max(0.01, Math.min(0.8, p));
}

// 발각되었을 때 붙잡힐 확률: 그 땅의 어둠 병력과 나즈굴 추적 대 원정대의 무력
function captureChance(s, rid) {
  const r = s.regions[rid];
  let threat = sideOf(r.owner) === 'shadow' ? Math.min(0.6, r.troops / 30000) : 0;
  // 나즈굴은 어둠의 땅 밖에서는 힘이 약하다
  if (s.ring.hunts.some(h => h.nazgul && hops(h.rid, rid) <= 1)) threat += sideOf(r.owner) === 'shadow' ? 0.2 : 0.1;
  if (threat === 0) return 0;
  const guard = s.ring.members.filter(id => OFFICERS[id].race !== '호빗').reduce((t, id) => t + OFFICERS[id].war, 0);
  return Math.max(0.05, Math.min(0.7, 0.1 + threat - Math.min(0.4, guard / 600)));
}

// 이번 달 자유민족이 모르도르 거점을 공격했으면 사우론의 눈이 전장으로 돌아간다
export const eyeDiverted = s => s.ring.diverted === s.turn;
export function noteAttack(s, attacker, defender) {
  if (FACTIONS[attacker]?.side === 'free' && defender === 'mordor') s.ring.diverted = s.turn;
}

export function setPlan(s, to, hide) {
  if (!ringActive(s)) return;
  s.ring.plan = { to: to && ADJ[s.ring.region].includes(to) ? to : null, hide: !!hide };
}

// 같은 거점에 있는 플레이어 장수만 원정대에 합류할 수 있다
export function joinCandidates(s) {
  if (!ringActive(s) || playerSide(s) !== 'free' || s.ring.members.length >= MAX_MEMBERS) return [];
  return Object.keys(s.officers).filter(id => {
    const o = s.officers[id];
    return o.status === 'serving' && o.faction === s.player && o.region === s.ring.region;
  });
}

export function joinQuest(s, id) {
  if (!joinCandidates(s).includes(id)) return false;
  s.officers[id].status = 'quest';
  s.ring.members.push(id);
  return true;
}

export function leaveQuest(s, id) {
  if (id === BEARER || !s.ring.members.includes(id)) return false;
  s.ring.members = s.ring.members.filter(m => m !== id);
  returnHome(s, id, s.ring.region);
  return true;
}

function returnHome(s, id, rid) {
  const o = s.officers[id];
  const fac = o.faction;
  const home = s.regions[rid].owner === fac ? rid
    : s.factions[fac]?.alive ? Object.keys(s.regions).find(r => s.regions[r].owner === fac) : null;
  if (home) Object.assign(o, { status: 'serving', region: home });
  else Object.assign(o, { status: 'free', faction: null, region: rid });
}

// AI가 원정대를 움직인다 (플레이어가 어둠의 세력일 때)
function aiPlan(s) {
  const started = s.year > AI_START.year || (s.year === AI_START.year && s.month >= AI_START.month);
  if (!started) { s.ring.plan = { to: null, hide: true }; return; }
  const council = s.ring.region === AI_COUNCIL.rid &&
    (s.year < AI_COUNCIL.year || (s.year === AI_COUNCIL.year && s.month < AI_COUNCIL.month));
  const next = safePath(s, s.ring.region)[0];
  if (council || !next) { s.ring.plan = { to: null, hide: true }; return; }
  const here = ringRisk(s, s.ring.region, true), there = ringRisk(s, next);
  // 앞길이 위험하고 지금 자리가 안전하면 숨어 지낸다. 어둠의 땅 문턱에서는 더 오래 기다린다.
  const entering = sideOf(s.regions[next].owner) === 'shadow' && sideOf(s.regions[s.ring.region].owner) !== 'shadow';
  const patience = entering ? 8 : 2;
  const hideNow = there > (entering ? 0.35 : 0.3) && here < there * 0.6 && (s.ring.waited || 0) < patience;
  s.ring.waited = hideNow ? (s.ring.waited || 0) + 1 : 0;
  s.ring.plan = hideNow ? { to: null, hide: true } : { to: next, hide: false };
}

// 매 턴 원정대 이동과 발각 판정. 플레이어에게 보여줄 줄을 돌려준다.
export function processRing(s) {
  const lines = [];
  const R = s.ring;
  if (!ringActive(s)) { R.hunts = []; return lines; }
  const free = playerSide(s) === 'free';
  if (!free || s.ringAuto) aiPlan(s);
  const { to, hide } = R.plan;
  if (to) {
    // 산을 넘을 때는 지체될 수 있다
    if (REGIONS[to].terrain === 'mountain' && Math.random() < 0.3) { if (free) lines.push(`💍 원정대가 ${REGIONS[to].name}의 험한 산길에서 지체되었습니다`); }
    else { R.region = to; R.status = 'travel'; if (free) lines.push(`💍 원정대가 ${REGIONS[to].name}에 도착했습니다`); }
  }
  R.plan = { to: null, hide: false };

  const rid = R.region;
  if (Math.random() < ringRisk(s, rid, hide && !to)) {
    R.lastSeen = { rid, turn: s.turn };
    const pc = captureChance(s, rid);
    if (Math.random() < pc) {
      R.status = 'seized';
      lines.push(`💀 ${REGIONS[rid].name}에서 반지 운반자가 붙잡혔습니다! 절대반지가 어둠의 손에 넘어갔습니다`);
      R.hunts = [];
      return lines;
    }
    lines.push(free ? `👁️ ${REGIONS[rid].name}에서 원정대가 발각되었지만 간신히 몸을 피했습니다`
                    : `👁️ 첩자들이 ${REGIONS[rid].name}에서 반지 운반자를 목격했습니다!`);
    // 추격 중 동료 한 명을 잃을 수 있다
    const others = R.members.filter(id => id !== BEARER);
    if (pc > 0 && others.length && Math.random() < 0.3) {
      const lost = others[Math.floor(Math.random() * others.length)];
      R.members = R.members.filter(m => m !== lost);
      const owner = s.regions[rid].owner;
      if (sideOf(owner) === 'shadow') {
        Object.assign(s.officers[lost], { status: 'captive', origin: s.officers[lost].faction, faction: owner, region: rid });
        lines.push(`⛓️ ${OFFICERS[lost].name}이(가) 원정대를 지키다 붙잡혔습니다`);
      } else {
        returnHome(s, lost, rid);
        lines.push(`🌫️ ${OFFICERS[lost].name}이(가) 추격 중에 원정대와 헤어졌습니다`);
      }
    }
  }
  R.climb = rid === DOOM ? (R.climb || 0) + 1 : 0;
  if (rid === DOOM && R.climb < CLIMB_TURNS) lines.push(free ? '🌋 원정대가 운명의 산을 오르고 있습니다. 한 달만 더 버티면 됩니다!'
                                                            : '🌋 반지 운반자가 운명의 산을 오르고 있다는 보고입니다!');
  if (rid === DOOM && R.climb >= CLIMB_TURNS) {
    R.status = 'destroyed';
    for (const id of R.members) returnHome(s, id, rid);
    lines.push('🔥 반지가 운명의 산 불길 속으로 떨어졌습니다! 사우론의 힘이 무너집니다');
  }
  R.hunts = [];
  return lines;
}

// 어둠의 세력의 반지 수색 (수색 명령에서 호출)
export function addHunt(s, rid, nazgul) {
  s.ring.hunts.push({ rid, nazgul });
}

// ─── 사우론의 그림자 ───────────────────────────────────────────
export const SHADOW_START = 30;
const SHADOW_PER_TURN = 0.4;

// 그림자가 짙을수록 자유민족의 사기가 떨어지고 어둠의 세력은 오른다
export function morale(s, fid) {
  const sd = FACTIONS[fid]?.side;
  const over = Math.max(0, s.shadow - 50);
  if (sd === 'free') return 1 - over / 250;
  if (sd === 'shadow') return 1 + over / 500;
  return 1;
}

export function onCapture(s, attacker, defender, rid) {
  const a = FACTIONS[attacker]?.side, d = FACTIONS[defender]?.side;
  if (a === 'shadow' && d === 'free') s.shadow += 2;
  if (a === 'free' && d === 'shadow') s.shadow -= 2;
  if (rid === 'baraddur' && a === 'free') s.shadow -= 30;
  if (rid === 'minastirith' && a === 'shadow') s.shadow += 10;
  s.shadow = Math.max(0, Math.min(100, s.shadow));
}

export function shadowTick(s) {
  const lines = s.mode === 'conquest' ? ringAftermath(s) : [];
  const before = s.shadow;
  if (s.ring.status === 'destroyed') s.shadow = Math.max(0, s.shadow - 5);
  else s.shadow = Math.min(100, s.shadow + SHADOW_PER_TURN);
  for (const t of [50, 75, 90]) {
    if (before < t && s.shadow >= t) lines.push(`🌑 사우론의 그림자가 ${t}을(를) 넘었습니다. 자유민족의 사기가 흔들립니다`);
  }
  // 그림자가 60을 넘으면 자유민족 거점의 민심이 서서히 떨어진다
  if (s.shadow > 60) {
    for (const r of Object.values(s.regions)) {
      if (FACTIONS[r.owner]?.side === 'free' && Math.random() < (s.shadow - 60) / 40) r.loyalty = Math.max(0, r.loyalty - 1);
    }
  }
  return lines;
}

// ─── 승리 조건 ─────────────────────────────────────────────────
// mode: lore(원작: 반지로 결판) / conquest(통일: 상대 진영을 모두 멸망시켜야 승리, 반지는 큰 사건)
export const MODES = {
  conquest: { name: '통일 모드', desc: '상대 진영을 모두 멸망시켜야 승리합니다. 반지의 운명은 판도를 바꾸는 큰 사건이 됩니다. 긴 캠페인.' },
  lore:     { name: '원작 모드', desc: '반지가 파괴되거나 사우론의 손에 들어가면 결판이 납니다. 보통 2~3년 안에 끝납니다.' },
};

// 통일 모드에서 반지의 운명이 정해졌을 때의 여파 (한 번만)
function ringAftermath(s) {
  const lines = [];
  if (s.ring.aftermath) return lines;
  if (s.ring.status === 'destroyed') {
    s.ring.aftermath = true;
    s.shadow = 0;
    for (const [id, o] of Object.entries(s.officers)) {
      if (id === 'sauron' || OFFICERS[id].race === '나즈굴') o.status = 'dead';
    }
    for (const r of Object.values(s.regions)) if (r.owner === 'mordor') { r.troops = Math.floor(r.troops / 2); r.loyalty = Math.min(r.loyalty, 30); }
    lines.push('🌅 사우론과 나즈굴이 사라졌습니다! 모르도르의 군대가 흩어지고 그림자가 걷힙니다');
  } else if (s.ring.status === 'seized') {
    s.ring.aftermath = true;
    s.shadow = Math.min(100, s.shadow + 15);
    if (s.factions.mordor.alive) s.factions.mordor.gold += 10000;
    lines.push('🌑 절대반지를 되찾은 사우론의 힘이 크게 늘어났습니다! (그림자 +15)');
  }
  return lines;
}

export function checkVictory(s) {
  if (s.ended) return null;
  const alive = side => Object.entries(FACTIONS).some(([id, f]) => f.side === side && s.factions[id].alive);
  const sideHolds = (rid, side) => FACTIONS[s.regions[rid].owner]?.side === side;
  let r = null;
  if (s.mode === 'conquest') {
    // 통일 모드에서는 그림자 100이 패배가 아니라 효과 최대치다
    if (!alive('shadow')) r = { winner: 'free', reason: '어둠의 세력이 모두 멸망했습니다. 가운데땅이 통일되었습니다.' };
    else if (!alive('free')) r = { winner: 'shadow', reason: '자유민족이 모두 멸망했습니다. 가운데땅이 어둠 아래 통일되었습니다.' };
    if (r) s.ended = { ...r, turn: s.turn, year: s.year, month: s.month };
    return r;
  }
  if (s.ring.status === 'destroyed') r = { winner: 'free', reason: '절대반지가 운명의 산에서 파괴되었습니다.' };
  else if (s.ring.status === 'seized') r = { winner: 'shadow', reason: '절대반지가 사우론의 손에 돌아갔습니다.' };
  else if (!s.factions.mordor.alive) r = { winner: 'free', reason: '모르도르가 무너지고 사우론이 몰락했습니다.' };
  else if (sideHolds('minastirith', 'shadow') && sideHolds('rivendell', 'shadow')) r = { winner: 'shadow', reason: '미나스 티리스와 리븐델이 모두 함락되었습니다.' };
  else if (s.shadow >= 100) r = { winner: 'shadow', reason: '사우론의 그림자가 가운데땅을 뒤덮었습니다.' };
  else if (!alive('shadow')) r = { winner: 'free', reason: '어둠의 세력이 모두 멸망했습니다.' };
  else if (!alive('free')) r = { winner: 'shadow', reason: '자유민족이 모두 멸망했습니다.' };
  if (r) s.ended = { ...r, turn: s.turn, year: s.year, month: s.month };
  return r;
}
