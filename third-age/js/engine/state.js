// 게임 상태: 만들기, 저장, 불러오기. DOM을 쓰지 않는다.
import { FACTIONS } from '../data/factions.js';
import { CITIES } from '../data/cities.js';
import { OFFICERS, START_TROOPS } from '../data/officers.js';
import { initDiplomacy } from './diplomacy.js';
import { initRing } from './ring.js';
import { initEvents } from './events.js';
import { initItems } from './items.js';
import { levyCap } from './domestic.js';
import { slotCount, padSlots } from './realm.js';
import { registerLord, LORD_ROUTES } from '../data/lord.js';
import { ageOf } from '../data/ages.js';

export const SAVE_VERSION = 10;
export const SAVE_KEY = 'ta-save';
export const DIFFICULTY = {
  easy: { name: '쉬움', aiIncome: 0.8, playerBattle: 1.1 },
  normal: { name: '보통', aiIncome: 1, playerBattle: 1 },
  hard: { name: '어려움', aiIncome: 1.25, playerBattle: 1 },
};

// 어둠의 무리는 수가 많다
const HORDE = { mordor: 1.8, isengard: 1.4, harad: 1.2, rhun: 1.2 };
const START_GOLD = { 1: 2400, 2: 1600, 3: 1200 };

// 이 판을 지금 판으로 삼는다 (신생 영주를 세력 표에 끼워 넣는다)
export function activate(st) { registerLord(st?.lord || null); return st; }

function addAge(id, o, race) {
  const a = ageOf(id, race);
  if (a) { o.age = a[0]; o.life = a[1]; }
}

export function newGame(playerFaction, difficulty = 'normal', lord = null) {
  registerLord(playerFaction === 'lord' ? lord : null);
  const factions = {};
  for (const f of FACTIONS) {
    factions[f.id] = { gold: START_GOLD[f.stars] ?? 1500, food: 4000, alive: true, ruler: f.ruler };
  }
  const cities = {};
  for (const c of CITIES) {
    cities[c.id] = {
      owner: c.owner,
      morale: c.owner ? 65 + c.pop * 3 : 55, // 민심
      buildings: Array(slotCount(c.id)).fill(null), order: 60, // 질서
      governor: null, general: null, advisor: null,
      policy: null, // 위임 방침: null 직접, dev 내정, mil 군사, bal 균형
    };
  }
  const officers = {};
  for (const o of OFFICERS) {
    officers[o.id] = {
      faction: o.faction,
      city: o.city,
      troops: o.faction ? Math.round(START_TROOPS[o.rank] * (HORDE[o.faction] || 1) / 100) * 100 : 0,
      loyalty: o.faction ? 80 : 0,
      level: 1, exp: 0, train: 50,
      s: [...o.s], // 현재 능력치 (레벨이 오르면 바뀐다)
      status: o.faction ? 'serving' : 'free', // serving 임관 / free 재야 / captive 포로 / injured 부상 / dead 전사
      hidden: !o.faction, // 재야 장수는 탐색으로 찾아야 보인다
    };
    addAge(o.id, officers[o.id], o.race);
  }
  for (const c of CITIES) {
    if (!c.owner) continue;
    const here = OFFICERS.filter(o => o.faction === c.owner && o.city === c.id);
    const ruler = FACTIONS.find(f => f.id === c.owner).ruler;
    const gov = here.find(o => o.id === ruler) || [...here].sort((a, b) => b.s[3] - a.s[3])[0];
    if (gov) cities[c.id].governor = gov.id;
  }
  if (playerFaction === 'lord') setupLord(cities, officers, factions, lord);
  const st = {
    version: SAVE_VERSION,
    date: { y: 3018, m: 3 },
    player: playerFaction,
    difficulty,
    factions, cities, officers,
    orders: {},   // 이번 달 명령 {장수id: {cmd, ...}}
    reports: [],  // 지난 월말 보고 (최근 12개)
    dip: initDiplomacy(), // 세력 사이 관계
    proposals: [], // 다른 세력이 보내온 제안
    ring: initRing(), // 절대반지
    events: initEvents(), // 일어난 사건
    pending: [], // 플레이어가 골라야 할 사건
    flags: {}, chronicle: [],
    loose: {}, // 성에 숨은 보물
  };
  if (lord && playerFaction === 'lord') {
    st.lord = lord;
    const side = LORD_ROUTES[lord.route]?.side;
    for (const [k, L] of Object.entries(st.dip)) {
      if (!k.split('|').includes('lord')) continue;
      const other = k.split('|').find(x => x !== 'lord');
      const os = FACTIONS.find(f => f.id === other)?.side;
      L.v = side === 'indep' ? -15 : os === side ? 35 : side === 'shadow' ? -15 : -60;
      if (side === 'shadow' && other === 'mordor') L.v = 50;
    }
  }
  for (const [id, cs] of Object.entries(st.cities)) if (cs.owner) cs.levy = Math.round(levyCap(st, id) * 0.4 / 100) * 100; // 처음부터 있는 수비대
  initItems(st);
  return st;
}

// 신생 영주의 첫 성과 군주
function setupLord(cities, officers, factions, lord) {
  const cs = cities[lord.city];
  Object.assign(cs, { owner: 'lord', governor: 'lord', morale: 70 });
  for (const t of ['farm', 'market']) { const i = cs.buildings.findIndex(b => !b); if (i >= 0 && !cs.buildings.some(b => b?.type === t)) cs.buildings[i] = { type: t, lv: 1 }; }
  const o = officers.lord;
  Object.assign(o, { faction: 'lord', city: lord.city, troops: 2000, loyalty: 100, status: 'serving', hidden: false, age: 30, life: { man: 75, hobbit: 100, dwarf: 250 }[lord.race] || 75 });
  factions.lord.gold = 2400; factions.lord.food = 5000;
  o.troops = 2800;
  for (const id of ['lord-r1', 'lord-r2']) if (officers[id]) Object.assign(officers[id], { troops: 1800, loyalty: 90, age: 40, life: o.life });
}

export const season = m => (m >= 3 && m <= 5 ? '봄' : m <= 8 ? '여름' : m <= 11 ? '가을' : '겨울');
export const dateText = d => `제3시대 ${d.y}년 ${d.m}월`;

export function cityOfficers(st, cityId, factionId) {
  return Object.entries(st.officers)
    .filter(([, o]) => o.city === cityId && o.status !== 'dead' && (factionId === undefined || o.faction === factionId))
    .map(([id]) => id);
}

export function factionTroops(st, fid) {
  let n = 0;
  for (const o of Object.values(st.officers)) if (o.faction === fid && o.status === 'serving') n += o.troops;
  return n;
}

export function factionCities(st, fid) {
  return Object.keys(st.cities).filter(id => st.cities[id].owner === fid);
}

// 저장 ---------------------------------------------------------------
function migrate(s) {
  if (!s || typeof s !== 'object' || !s.version) return null;
  if (s.version === 1) { // M1 → M2: 명령·관직·위임·훈련도
    for (const c of Object.values(s.cities)) Object.assign(c, { general: null, advisor: null, policy: null });
    for (const o of Object.values(s.officers)) o.train = 50;
    s.orders = {}; s.reports = []; delete s.log;
    s.version = 2;
  }
  if (s.version === 2) { // M2 → M3: 장수마다 현재 능력치
    for (const [id, o] of Object.entries(s.officers)) o.s = [...(OFFICERS.find(x => x.id === id)?.s || [50, 50, 50, 50, 50])];
    s.version = 3;
  }
  if (s.version === 3) { // M3 → M4: 군주 승계
    for (const f of FACTIONS) if (s.factions[f.id]) s.factions[f.id].ruler ??= f.ruler;
    s.version = 4;
  }
  if (s.version === 4) { // M4 → M5: 외교
    s.dip = initDiplomacy(); s.proposals = [];
    s.version = 5;
  }
  if (s.version === 5) { // M5 → M6: 사건과 반지
    Object.assign(s, { ring: initRing(), events: initEvents(), pending: [], flags: {}, chronicle: [] });
    s.version = 6;
  }
  if (s.version === 6) { // M6 → M7: 장비와 보물
    initItems(s);
    s.version = 7;
  }
  if (s.version === 7) { // M7 → M8: 나이·수명, 후계자
    for (const [id, o] of Object.entries(s.officers)) if (o.age == null) addAge(id, o, OFFICERS.find(x => x.id === id)?.race);
    s.chronicle ||= [];
    s.version = 8;
  }
  if (s.version === 8) { // M8 → M9: 수비대
    for (const [id, cs] of Object.entries(s.cities)) if (cs.owner && cs.levy == null) cs.levy = Math.round(levyCap(s, id) * 0.4 / 100) * 100;
    s.version = 9;
  }
  if (s.version === 9) { // M9 → M14: 질서, 건물 칸
    for (const cs of Object.values(s.cities)) cs.order ??= 60;
    padSlots(s);
    s.version = 10;
  }
  return s.version === SAVE_VERSION ? s : null;
}

export function save(st, key = SAVE_KEY, store = globalThis.localStorage) {
  try { store.setItem(key, JSON.stringify(st)); return true; } catch { return false; }
}

export function load(key = SAVE_KEY, store = globalThis.localStorage) {
  try { return migrate(JSON.parse(store.getItem(key))); } catch { return null; }
}

export const SLOTS = ['ta-slot1', 'ta-slot2', 'ta-slot3'];
export function slotInfo(key, store = globalThis.localStorage) {
  const s = load(key, store);
  return s ? { date: s.date, player: s.player, difficulty: s.difficulty, lord: s.lord?.name } : null;
}

export function hasSave(key = SAVE_KEY, store = globalThis.localStorage) {
  return !!load(key, store);
}
