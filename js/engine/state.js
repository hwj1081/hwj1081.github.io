import { REGIONS } from '../data/regions.js';
import { FACTIONS } from '../data/factions.js';
import { initOfficers } from './officers.js';
import { initRing, SHADOW_START } from './ring.js';
import { OFFICERS } from '../data/officers.js';
import { restoreCustom } from './lifecycle.js';

export const SAVE_VERSION = 8;
const SAVE_KEY = 'me3a-save';

// 게임 상태는 직렬화 가능한 순수 객체 하나로 관리한다.
// 거점의 정적 정보(이름, 좌표, 지형)는 data/에 두고 상태에는 변하는 값만 둔다.
// 난이도: 플레이어 수입 배율과, 적 AI가 플레이어 거점을 공격할 때 필요한 승률 보정
export const DIFFICULTY = {
  easy:   { name: '쉬움',   desc: '수입 +30%. 적이 우리 영토 공격을 망설인다', income: 1.3,  aiAtk: 0.12 },
  normal: { name: '보통',   desc: '기본 규칙', income: 1, aiAtk: 0 },
  hard:   { name: '어려움', desc: '수입 −15%. 적이 우리 영토를 먼저 노린다', income: 0.85, aiAtk: -0.08 },
};

export function newGame(player, mode = 'conquest', difficulty = 'normal') {
  const regions = {};
  for (const r of Object.values(REGIONS)) {
    regions[r.id] = {
      owner: r.owner, troops: r.troops, agri: r.agri, comm: r.comm, wall: r.wall,
      loyalty: r.owner === 'neutral' ? 50 : 70,
      train: startTrain(r.owner),
    };
  }
  const factions = {};
  for (const [id, f] of Object.entries(FACTIONS)) {
    factions[id] = { gold: f.gold, food: f.food, alive: true, leader: startLeader(id) };
  }
  const s = { v: SAVE_VERSION, player, year: 3018, month: 7, turn: 1, regions, factions, officers: initOfficers(), relations: {}, diploTurn: 0,
    ring: initRing(), shadow: SHADOW_START, ended: null, mode, orders: {}, log: [],
    customOfficers: [], genSeq: 0, events: [], difficulty, delegate: {}, tips: true, history: [] };
  s.history.push(snapshot(s));
  return s;
}

// 세력 추이 기록: 진영별·내 세력의 거점 수와 병력 (매 턴 끝에 한 점)
export function snapshot(s) {
  const p = { t: s.turn, y: s.year, m: s.month, free: 0, shadow: 0, me: 0, freeT: 0, shadowT: 0, meT: 0 };
  for (const r of Object.values(s.regions)) {
    const sd = FACTIONS[r.owner]?.side;
    if (sd) { p[sd]++; p[sd + 'T'] += r.troops; }
    if (r.owner === s.player) { p.me++; p.meT += r.troops; }
  }
  return p;
}

const startLeader = fid => Object.values(OFFICERS).find(o => o.leader && o.faction === fid)?.id || null;

// 종족별 초기 훈련도
function startTrain(owner) {
  const race = FACTIONS[owner]?.race;
  return race === '요정' ? 70 : race === '드워프' ? 60 : race === '호빗' ? 20 : 45;
}

// 이전 버전 저장 데이터를 현재 버전으로 변환한다
const MIGRATE = {
  1: s => {
    for (const r of Object.values(s.regions)) r.train = startTrain(r.owner);
    s.orders = {};
  },
  2: s => {
    s.officers = initOfficers();
    for (const o of Object.values(s.officers)) {
      // 이미 다른 세력에 넘어간 거점의 장수는 재야로 둔다
      if (o.status === 'serving' && s.regions[o.region].owner !== o.faction) Object.assign(o, { faction: null, status: 'free' });
    }
    // 진행 중인 명령은 유지한다 (이미 차감된 비용이 사라지지 않게)
    for (const [rid, o] of Object.entries(s.orders)) { o.officers = []; o.faction = s.regions[rid].owner; }
  },
  3: s => { s.relations = {}; s.diploTurn = 0; },
  4: s => {
    s.ring = initRing(); s.shadow = SHADOW_START; s.ended = null; s.mode = 'conquest';
    for (const id of s.ring.members) Object.assign(s.officers[id], { status: 'quest', region: 'hobbiton' });
  },
  5: s => {
    // 새로 추가된 장수(후계자 등)를 넣고, 군주를 상태로 옮긴다
    const fresh = initOfficers();
    for (const [id, o] of Object.entries(fresh)) if (!s.officers[id]) s.officers[id] = o;
    for (const [fid, f] of Object.entries(s.factions)) {
      const l = startLeader(fid);
      f.leader = l && s.officers[l]?.faction === fid && s.officers[l].status === 'serving' ? l : null;
    }
    s.customOfficers = []; s.genSeq = 0; s.events = [];
  },
  6: s => { s.difficulty = 'normal'; s.delegate = {}; },
  7: s => { s.tips = false; s.history = [snapshot(s)]; },
};

export function factionRegions(s, fid) {
  return Object.keys(s.regions).filter(id => s.regions[id].owner === fid);
}

export function factionTotals(s, fid) {
  let troops = 0, count = 0;
  for (const r of Object.values(s.regions)) {
    if (r.owner === fid) { troops += r.troops; count++; }
  }
  return { troops, count };
}

export function dateLabel(s) {
  return `제3시대 ${s.year}년 ${s.month}월`;
}

export function saveGame(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}

export function loadGame() {
  try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}

export function hasSave() {
  return !!localStorage.getItem(SAVE_KEY);
}

export function parseSave(text) {
  if (!text) return null;
  const s = JSON.parse(text);
  if (!s || !s.regions || !FACTIONS[s.player]) return null;
  while (s.v < SAVE_VERSION && MIGRATE[s.v]) MIGRATE[s.v++](s);
  restoreCustom(s);
  return s.v === SAVE_VERSION ? s : null;
}

// ─── 저장 슬롯과 되돌리기 ──────────────────────────────────────
// 자동 저장(SAVE_KEY) 외에 수동 슬롯 3개. 되돌리기는 턴 종료 직전 상태 하나를 보관한다.
export const SLOTS = 3;
const slotKey = n => `me3a-slot${n}`;
const UNDO_KEY = 'me3a-undo';

export function saveSlot(n, s) {
  try { localStorage.setItem(slotKey(n), JSON.stringify(s)); return true; } catch { return false; }
}
export function loadSlot(n) {
  try { return parseSave(localStorage.getItem(slotKey(n))); } catch { return null; }
}
export function deleteSlot(n) { localStorage.removeItem(slotKey(n)); }
// 슬롯 목록에 보여줄 요약 (전체 변환 없이)
export function slotInfo(n) {
  try {
    const s = JSON.parse(localStorage.getItem(slotKey(n)));
    if (!s || !FACTIONS[s.player]) return null;
    return { player: s.player, year: s.year, month: s.month, turn: s.turn, mode: s.mode };
  } catch { return null; }
}

export function saveUndo(s) {
  try { localStorage.setItem(UNDO_KEY, JSON.stringify(s)); } catch { /* 저장 공간 부족 시 되돌리기 생략 */ }
}
export function undoInfo(s) {
  try {
    const u = JSON.parse(localStorage.getItem(UNDO_KEY));
    return u && u.player === s.player && u.turn === s.turn - 1 ? u : null;
  } catch { return null; }
}
export function takeUndo() {
  const t = localStorage.getItem(UNDO_KEY);
  localStorage.removeItem(UNDO_KEY);
  try { return parseSave(t); } catch { return null; }
}
export function clearUndo() { localStorage.removeItem(UNDO_KEY); }
