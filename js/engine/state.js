import { REGIONS } from '../data/regions.js';
import { FACTIONS } from '../data/factions.js';
import { initOfficers } from './officers.js';
import { initRing, SHADOW_START } from './ring.js';
import { OFFICERS } from '../data/officers.js';
import { restoreCustom } from './lifecycle.js';

export const SAVE_VERSION = 6;
const SAVE_KEY = 'me3a-save';

// 게임 상태는 직렬화 가능한 순수 객체 하나로 관리한다.
// 거점의 정적 정보(이름, 좌표, 지형)는 data/에 두고 상태에는 변하는 값만 둔다.
export function newGame(player, mode = 'conquest') {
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
  return { v: SAVE_VERSION, player, year: 3018, month: 7, turn: 1, regions, factions, officers: initOfficers(), relations: {}, diploTurn: 0,
    ring: initRing(), shadow: SHADOW_START, ended: null, mode, orders: {}, log: [],
    customOfficers: [], genSeq: 0, events: [] };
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
