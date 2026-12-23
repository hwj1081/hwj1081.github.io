// 게임 규칙. DOM에 의존하지 않는다.
import {
  START_YEAR, FACTIONS, RANKS, RANK_MERIT, RANK_MERIT_V1, RANK_REQ, OLD_RANK_MERIT, DIFF, CITIES, ROUTES, FERRY_FEE, CART, CART_COST, GOODS, PRICE_MULT,
  WAR_BOOM, WAR_SPOIL, UNITS, PROMOTE, UNSEAL_COST, MAX_LEVEL, TAVERN_POOL, HERO_SPAWN, WANDERERS, WANDER_CHANCE, WANDER_MIN_LV, WANDER_PRICE_X, UNSEAL_SPIRIT, ENEMIES, HUNTS, HUNT_STAGES,
  START_CITY, RIVALS, MARKET_EVENTS, DISASTER, ACHIEVEMENTS, EQUIP, SHOP, MONOPOLY, ASCEND, ASCEND_FORM, LEGEND, LEGEND_FORM, MYTH_SHADOW, TRIALS, MIGRATE_HEROES, ROLE_SKILLS, SKILL_SLOT_LV, NATION_BOND, BONDS, CHARMS, CHARM_STATS, BAG_MAX, LEGEND_CHARM_DROP,
  REGION_FOES, CHIEF_CHANCE, roleOf, growth, LEVEL_REMAP, AWAKEN, PROMOTE_NAME, HERO_BASE_NAME, MYTH,
  toNewLv, toOldLv, shiftLv, hardAt, HARD, tradeScale, v1Lv, perkValue, costScale, PERKS, PERK_CHANGE,
  ROLES, foeTier } from './data.js';
// 상인 특기: 내 특기가 k면 지금 등급의 수치, 아니면 0
export const gLv = s => s.player.gradeGot || 0;
// 나라별 견문 완성 보너스 (v0.29): 그 나라 명소를 모두 보면 켜진다
export function exB(s, k) { const n = s.explore?.nat; let t = 0; if (n) for (const f in n) if (n[f]) t += NATION_BONUS[f]?.[k] || 0; return t; }
const exTax = (s, f) => s.explore?.nat?.[f] ? (NATION_BONUS[f]?.tax || 0) / 100 : 0;
export const perkVal = (s, k) => s.player.perk === k ? perkValue(k, gLv(s)) : 0;
export const perkChangeCost = s => PERK_CHANGE * costScale(gLv(s));
export function changePerk(s, k) {
  if (!PERKS[k]) return '없는 특기입니다';
  if (k === s.player.perk) return '이미 가진 특기입니다';
  const c = perkChangeCost(s);
  if (s.player.gold < c) return '돈이 모자랍니다';
  s.player.gold -= c; s.player.perk = k; return null;
}
export const ferryFee = s => FERRY_FEE * costScale(gLv(s));
import { NATION_BONUS, EVENTS } from './explore-data.js';
import { traded, broke } from './egg.js';
import * as SEA from './season.js';
import { baseSub, ROLE_STAT, roleGearBonus, setBonus, migrateGear } from './gear.js';
import { migrateItem, natOf, pwOf, gradeOf, UNIQUE, MYTH_FX, DROP, rollItem, salvageOf, makeItem, BOX } from './items.js';

// 다른 모듈(점포)이 하루마다 실행할 일을 등록한다
export const DAILY = [];
// 전투가 끝난 뒤 부르는 훅: (s, ctx, won, out). out.notes에 결과 창에 보일 문구를 더할 수 있다
export const BATTLE_HOOKS = [];
// 확장 모듈(late.js)이 끼워 넣는 계산: 수레 칸, 세금 감면, 용병 자리, 길 정보, 풍랑 확률
// 관리자 기간 이벤트 (online.js가 채운다): { exp, gold, drop, trade, until, name }
export const LIVE = { ev: null };
export const evMul = k => { const e = LIVE.ev; return e && e.until > Date.now() && e[k] > 1 ? e[k] : 1; };
export const HOOK = { taxParts: (s, c) => [], loot: (s, it) => {}, flow: (s, c, g) => 0, trade: (s, c, g, q) => {}, profit: (s, p) => {}, cart: (s, land) => 0, tax: (s, c) => 0, roster: s => 0, route: (s, r) => r, storm: s => 0.08, behind: s => false, myth: (s, kind, name) => {}, taxFree: (s, c) => false, priceK: (s, c, g) => 1, flag: (s, c) => false };

export const rnd = (a, b) => a + Math.random() * (b - a);
export const ri = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fname = f => FACTIONS[f]?.name || f;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return (c >= 0 && c % 28) ? a : b; };

// ---------- 날짜 ----------
export function dateOf(day) {
  const t = 60 + day;
  return { y: START_YEAR + Math.floor(t / 360), m: Math.floor((t % 360) / 30) + 1, d: (t % 30) + 1 };
}
export const dateText = day => { const { y, m, d } = dateOf(day); return `${y}년 ${m}월 ${d}일`; };

// ---------- 새 게임 ----------
function targetStock(c, g) {
  const m = PRICE_MULT[c][g];
  const cheap = GOODS[g].base < 60;
  return Math.round((cheap ? 200 : 110) * (m < 0.9 ? 1.6 : m > 1.5 ? 0.6 : 1));
}

export function newGame({ name, nation, gender, job, perk }) {
  const s = {
    v: 1, era: ERA, p8: 1, day: 0, nextUid: 1, nextId: 1, lv100: true, lvScale: true, lvScale2: true,
    player: {
      name, nation, gender, job, perk, gold: 3000, city: START_CITY[nation], cargo: {}, cartLv: 0, travel: null,
      merit: { joseon: 0, ming: 0, japan: 0 }, standing: { joseon: 0, ming: 0, japan: 0 },
      seals: [], tutorial: 0, ach: {}, title: '', freeRumor: {},
    },
    units: [], party: [],
    cities: {}, memory: {}, events: [], wars: [], plannedWar: null, sightings: [],
    hunts: {}, rivals: [], relations: {},
    news: [], collection: {},
  };
  migrate(s);
  s.rivals = RIVALS.map(r => ({ id: r.id, gold: r.gold, city: r.city, cargo: {}, travel: null }));
  const hero = addUnit(s, 'hero_' + job, 1);
  const first = addUnit(s, { joseon: 'joseon_archer', ming: 'ming_spearman', japan: 'japan_gunner' }[nation], 1);
  s.party = [hero.uid, first.uid];
  for (const c in CITIES) refreshTavern(s, c);
  remember(s, s.player.city);
  s.player.visited = { [s.player.city]: true };
  log(s, `${name}, ${CITIES[s.player.city].name}에서 상단을 열다.`);
  GAINED.length = 0;   // 처음 받는 주인공·첫 용병은 연출하지 않는다
  return s;
}

// 옛 저장을 새 버전에 맞춘다 (빠진 필드를 채운다). 새 게임도 이것으로 기본값을 채운다.
const BASE_REL = { 'joseon-ming': 40, 'joseon-japan': -25, 'japan-ming': -10, 'jurchen-ming': -5, 'joseon-jurchen': 5, 'japan-jurchen': 20 };
export function migrate(s) {
  if (!s) return s;
  migrateGear(s);
  const P = s.player;
  for (const f in FACTIONS) { P.merit[f] ??= 0; P.standing[f] ??= 0; }
  for (const g of Object.keys(P.cargo || {})) if (!GOODS[g] || !(P.cargo[g]?.q > 0)) delete P.cargo[g];   // 2026-12-16 이름 없는 짐 정리
  if (!P.rankFloor) {   // 관직 문턱이 높아지기 전 저장: 그때 관직을 바닥으로 지킨다
    P.rankFloor = {}; P.rankMarks ??= {};
    for (const f in FACTIONS) { let r = 0; OLD_RANK_MERIT.forEach((m, i) => { if (P.merit[f] >= m) r = i; }); if (r) P.rankFloor[f] = r; }
  }
  if (!P.rankV2) {   // v0.32 문턱 2배·사건 조건 전: 그때 관직을 바닥으로 지킨다
    P.rankV2 = 1; P.rankMarks ??= {};
    for (const f in FACTIONS) {
      let r = 0; RANK_MERIT_V1.forEach((m, i) => { if ((P.merit[f] || 0) >= m) r = i; });
      const mk = P.rankMarks[f] || {};
      for (const lv of [3, 4]) if (r >= lv && !mk[RANK_REQ[lv].key]) { r = lv - 1; break; }
      r = Math.max(r, P.rankFloor[f] || 0);
      if (r) P.rankFloor[f] = r;
    }
    const ev = s.explore?.ev || {};
    for (const c in ev) if (CITIES[c] && EVENTS[c] && ev[c] >= EVENTS[c].steps.length) markRank(s, CITIES[c].owner, 'event');
  }
  P.mats ??= { iron: 0, spirit: 0 };
  // v0.19: 가죽은 쇠가죽(철)으로 합친다
  if (P.mats.hide != null) { P.mats.iron = (P.mats.iron || 0) + P.mats.hide; delete P.mats.hide; }
  for (const q of s.quests?.active || []) { if (q.m === 'hide') q.m = 'iron'; if (q.mats?.hide) { q.mats.iron = (q.mats.iron || 0) + q.mats.hide; delete q.mats.hide; } }
  P.bag ??= [];
  for (const u of s.units) { u.eq ??= { w: null, a: null }; u.eq.r ??= null; }
  // 옛 저장: 주점에서 고용한 이순신·곽재우·척계광 → 그 인물이 되는 병종의 전설로 (이미 그 인물이 있으면 영웅 단계까지)
  for (const u of s.units) {
    const to = MIGRATE_HEROES[u.tid];
    if (!to) continue;
    const taken = s.units.some(x => x !== u && x.tid === to && x.legend);
    u.tid = to; u.promoted = true; u.ascended = true; u.legend = !taken; u.trial = true;
    u.hp = unitStats(s, u).hp; s.collection[to] = true;
  }
  for (const [k, c] of Object.entries(s.cities || {})) if (c.tavern) {   // v0.35.5 주점엔 그 나라 용병만 (다른 나라 용병이 빠져 비면 새로 채운다)
    const n = c.tavern.length; c.tavern = c.tavern.filter(o => UNITS[o.tid] && (UNITS[o.tid].nation === c.owner || !TAVERN_POOL[c.owner]));
    if (n && !c.tavern.length && CITIES[k] && s.units?.length) refreshTavern(s, k);
  }
  // v0.14: 주점 용병 레벨은 주인공 레벨의 10% (예전에 뜬 제안도 맞춘다)
  if (s.units?.length) for (const c of Object.values(s.cities || {})) for (const o of c.tavern || []) o.lv = Math.min(o.lv, hireLevel(s));
  s.codex ??= {};
  for (const u of s.units) recordCodex(s, u);
  delete P.monopoly;   // 독점 허가 → 도시 깃발
  P.visited ??= { [P.city]: true };
  s.shops ??= {};
  s.ledger ??= { rent: 0, consign: 0 };
  // 관계 키는 늘 알파벳 순('japan-joseon')으로 맞춘다. 옛 저장의 거꾸로 된 키와 NaN을 바로잡는다
  const rel = {};
  for (const [k, v] of Object.entries({ ...BASE_REL, ...s.relations })) {
    const key = k.split('-').sort().join('-'), base = BASE_REL[k] ?? BASE_REL[k.split('-').reverse().join('-')] ?? 0;
    const val = Number.isFinite(v) ? v : base;
    rel[key] = key in rel ? Math.min(rel[key], val) : val;
  }
  s.relations = rel;
  for (const c in CITIES) {
    if (!s.cities[c]) s.cities[c] = { owner: CITIES[c].owner, stock: {}, prev: {}, tavern: [], tavernDay: -99, scarUntil: 0 };
    for (const g in GOODS) s.cities[c].stock[g] ??= targetStock(c, g) * rnd(0.85, 1.15);
    if (s.units.length && s.cities[c].tavernDay < -10) { refreshTavern(s, c); snapshotPrices(s, c); }
  }
  // 2026-12-16 점령 없앰: 다른 나라 손에 넘어간 도시를 원래 나라로 (주점은 새로, 약탈 흔적·점령 혼란은 지운다)
  for (const c in CITIES) { const C = s.cities[c]; if (C.owner === CITIES[c].owner) continue;
    C.owner = CITIES[c].owner; C.scarUntil = 0; C.spoil = null; if (s.units.length) refreshTavern(s, c);
    if (s.owners) s.owners[c] = C.owner; if (s.events) s.events = s.events.filter(e => !(e.city === c && /점령 뒤 혼란/.test(e.text || '')));
    log(s, `[전쟁] ${CITIES[c].name}${josa(CITIES[c].name, '이', '가')} ${fname(C.owner)}에 돌아갔다. 이제 전쟁으로 도시 주인은 바뀌지 않는다.`); }
  if (s.wars) s.wars = s.wars.filter(w => s.cities[w.city]?.owner === w.def);
  if (s.plannedWar && s.cities[s.plannedWar.city]?.owner !== s.plannedWar.def) s.plannedWar = null;
  for (const h in HUNTS) s.hunts[h] ??= { stage: 0, beaten: false };
  s.bestiary ??= {};
  // 레벨 상한 30 → 100: 옛 저장의 레벨을 새 전직 기준에 맞춰 한 번 올린다
  if (!s.lv100) {
    for (const u of s.units) { u.lv = remapLevel(u.lv); u.exp = 0; }
    for (const c in s.cities) for (const o of s.cities[c].tavern || []) o.lv = remapLevel(o.lv);
    s.lv100 = true;
  }
  // 레벨 눈금 v0.15(전직 30·60·90): 저장된 레벨을 힘이 같게 새 눈금으로 옮긴다. 이미 한 전직은 그대로 둔다
  if (!s.lvScale) {
    for (const u of s.units) { u.lv = toNewLv(u.lv); u.exp = 0; }
    for (const c in s.cities) for (const o of s.cities[c].tavern || []) o.lv = toNewLv(o.lv);
    s.lvScale = true; s.lvScale2 = true;
  }
  // 최고 레벨 100 → 120(v0.15b): Lv90 위는 옛 눈금 4칸이던 것을 다시 펼친다 (힘은 그대로)
  if (!s.lvScale2) {
    const up = lv => lv > 90 ? toNewLv(60 + (lv - 90) * 4) : lv;
    for (const u of s.units) if (u.lv > 90) { u.lv = up(u.lv); u.exp = 0; }
    for (const c in s.cities) for (const o of s.cities[c].tavern || []) o.lv = up(o.lv);
    s.lvScale2 = true;
  }
  // 장비 2판: 투구 칸, 옛 무기·갑옷을 등급·레벨 있는 물건으로
  for (const u of s.units) {
    u.eq ??= {}; for (const k of ['w', 'h', 'a', 'r']) u.eq[k] ??= null;
    for (const k of ['w', 'a']) if (u.eq[k]) u.eq[k] = migrateItem(u.eq[k], k, u, natOf(UNITS[u.tid]?.nation || s.player.nation));
  }
  s.player.bag = (s.player.bag || []).map(it => (it.slot === 'w' || it.slot === 'a') && it.g == null ? migrateItem(it, it.slot, null, '_') : it);
  s.player.autoSalv ??= -1;
  s.player.autoGear ??= false;
  s.player.rest ??= { pool: 0, last: kstDay() };
  if (s.party?.length > partyCap(s)) s.party.length = partyCap(s);   // 파티 최대 8
  // 출전 3→5명 되돌림: 한 번만, 빈 자리를 대기 용병(레벨 높은 순)으로 채운다
  if (!s.p8 && s.units?.length && s.party) {
    s.p8 = 1;
    const bench = s.units.filter(u => !s.party.includes(u.uid) && !u.away).sort((a, b) => b.lv - a.lv);
    while (s.party.length < partyCap(s) && bench.length) s.party.push(bench.shift().uid);
    fixRows(s);
  }
  delete s.season;   // v0.19: 시즌은 따로 기록을 두지 않는다
  for (const it of s.player.bag) it.id ??= Math.random().toString(36).slice(2, 10);
  return s;
}

export function remapLevel(lv) {
  const R = LEVEL_REMAP;
  for (let i = 1; i < R.length; i++) if (lv <= R[i][0]) { const [a, x] = R[i - 1], [b, y] = R[i]; return Math.round(x + (lv - a) * (y - x) / (b - a)); }
  return R[R.length - 1][1] + (lv - R[R.length - 1][0]);
}
export function log(s, text) { s.news.unshift({ day: s.day, text }); s.news.length = Math.min(s.news.length, 60); }

// ---------- 유닛 ----------
// 새로 얻은 장수 (화면에서 획득 연출을 띄운다). 주점·도시 사건·떠돌이·보스 영입 등 모든 경로가 addUnit을 거친다
export const GAINED = [];
export function addUnit(s, tid, lv = 1) {
  const u = { uid: s.nextUid++, tid, lv, exp: 0, promoted: false, hp: 1, eq: { w: null, h: null, a: null, r: null } };
  u.hp = unitStats(s, u).hp;
  s.units.push(u);
  GAINED.push(u.uid);
  s.collection[tid] = true;
  recordCodex(s, u);
  return u;
}
export const unitById = (s, uid) => s.units.find(u => u.uid === uid);
export const isHero = u => u.tid.startsWith('hero_');

// 단련 (새 시대): 10레벨마다 1점. 한 능력에 10점까지. 체력·공격·방어 점당 +3%, 속도 +2%, 치명 +1.5%p
// 다시 찍기: 용병마다 첫 번째는 공짜, 그 뒤로 레벨 × 100냥에서 한 번마다 두 배
export const DRILL = { per: 10, max: 10, k: { hp: 0.03, atk: 0.03, def: 0.03, spd: 0.02, crit: 0.015 },
  name: { hp: '체력', atk: '공격', def: '방어', spd: '속도', crit: '치명' } };
export const drillPts = u => Math.floor(u.lv / DRILL.per);
export const drillUsed = u => Object.values(u.drill || {}).reduce((a, b) => a + b, 0);
export const drillLeft = u => drillPts(u) - drillUsed(u);
export function drill(s, uid, k) {
  const u = unitById(s, uid);
  if (!u || !DRILL.k[k]) return '고를 수 없습니다';
  if (drillLeft(u) <= 0) return `단련 점수가 없다 (${DRILL.per}레벨마다 1점)`;
  if ((u.drill?.[k] || 0) >= DRILL.max) return `${DRILL.name[k]}은(는) ${DRILL.max}점이 끝이다`;
  (u.drill ??= {})[k] = (u.drill[k] || 0) + 1;
  return null;
}
export const drillResetCost = u => (u.drillResets || 0) === 0 ? 0 : u.lv * 100 * 2 ** (u.drillResets - 1);
export function drillReset(s, uid) {
  const u = unitById(s, uid);
  if (!u || !drillUsed(u)) return '찍은 단련 점수가 없다';
  const c = drillResetCost(u);
  if (s.player.gold < c) return '돈이 모자랍니다';
  s.player.gold -= c; u.drill = {}; u.drillResets = (u.drillResets || 0) + 1;
  return null;
}
export function unitStats(s, u, bare = false) {
  const T = UNITS[u.tid];
  let m = growth(u.lv, 0.08);
  if (u.promoted) m *= PROMOTE.mult;
  if (u.ascended) m *= ASCEND.mult;
  if (u.legend) m *= LEGEND.mult;
  if (u.awakened) m *= AWAKEN.mult[UNITS[u.tid].rarity] || 1;
  if (u.mythic) m *= MYTH.mult;
  const mv = perkVal(s, 'martial'); if (mv) m *= 1 + mv / 100 * (isHero(u) ? 2 : 1);
  const sub = baseSub(T, unitRarity(u)), rk = ROLE_STAT[roleOf(T)].k;
  if (bare) return { hp: Math.round(T.hp * m), atk: Math.round(T.atk * m), def: Math.round(T.def * m), spd: T.spd, ...sub, sp: 0, drain: 0, ward: 0, exp: 0, set: false, rk };
  const w = u.eq?.w, a = u.eq?.a, h = u.eq?.h;
  // 부가 옵션과 명품 효과 합계
  const ax = {}; for (const it of [w, h, a]) for (const [k, v] of it?.ax || []) ax[k] = (ax[k] || 0) + v;
  const uq = {}; for (const it of [w, h, a]) for (const [k, v] of Object.entries({ ...UNIQUE[it?.uq]?.eff, ...MYTH_FX[it?.mf]?.eff })) uq[k] = (uq[k] || 0) + v;
  const sb = setBonus(u.eq).o;
  // 힘(pw): 옛 제작 등급과 같은 눈금. 투구는 방어·체력을 갑옷의 절반쯤
  const atkB = (w ? EQUIP.weapon.tier * pwOf(w) + EQUIP.weapon.plus * w.plus : 0) + (ax.atk || 0) + (sb.atk || 0) + (uq.atk || 0);
  const defB = (a ? EQUIP.armor.tier * pwOf(a) + EQUIP.armor.plus * a.plus : 0) + (h ? EQUIP.helm.def * pwOf(h) + EQUIP.helm.plus * h.plus : 0) + (ax.def || 0) + (sb.def || 0) + (uq.def || 0);
  const hpB = (a ? EQUIP.armor.hp * pwOf(a) + EQUIP.armor.plus * a.plus : 0) + (h ? EQUIP.helm.hp * pwOf(h) + EQUIP.helm.plus * h.plus : 0) + (ax.hp || 0) + (sb.hp || 0) + (uq.hp || 0);
  const c = charmStats(u.eq?.r);
  // 전설 장비 세트: 전설 무기와 갑옷을 함께 끼면 공격·방어, 전설 장신구까지 갖추면 필살 게이지
  const set = gradeOf(w) >= 4 && gradeOf(a) >= 4, setSp = set && CHARMS[u.eq?.r?.kind]?.legend ? EQUIP.set.sp : 0;
  const sm = set ? 1 + EQUIP.set.atk : 1;
  const o = { ...sub };
  o[rk] += (w ? roleGearBonus(T, pwOf(w)) : 0) + (ax.role || 0) + (uq.role || 0);
  o.block = Math.min(0.6, o.block);
  o.crit += c.crit + (ax.crit || 0) + (sb.crit || 0) + (uq.crit || 0);
  o.eva = Math.min(0.35, o.eva + (ax.eva || 0) + (sb.eva || 0) + (uq.eva || 0));
  o.cdmg += sb.cdmg || 0;
  const dr = u.drill || {}, dk = DRILL.k;
  o.crit += (dr.crit || 0) * dk.crit;
  const xh = (1 + exB(s, 'hp') / 100) * (1 + (dr.hp || 0) * dk.hp), xa = (1 + exB(s, 'atk') / 100) * (1 + (dr.atk || 0) * dk.atk), xd = (1 + exB(s, 'def') / 100) * (1 + (dr.def || 0) * dk.def);
  return { ...o, hp: Math.round(T.hp * m * (1 + hpB) * xh), atk: Math.round(T.atk * m * (1 + atkB) * sm * xa), def: Math.round(T.def * m * (1 + defB) * sm * xd),
    spd: Math.round(T.spd * (1 + c.spd + (ax.spd || 0) + (sb.spd || 0) + (uq.spd || 0) + (dr.spd || 0) * dk.spd) * 10) / 10, sp: c.sp + setSp + (sb.sp || 0) + (uq.sp || 0), set,
    drain: c.drain + (uq.drain || 0), ward: Math.min(0.6, c.ward + (sb.ward || 0) + (uq.ward || 0)), exp: c.exp + (uq.exp || 0), rk };
}
// 장신구 효과 합계. it = { kind, plus }
export function charmStats(it) {
  const o = {}; for (const k in CHARM_STATS) o[k] = 0;
  const C = it && CHARMS[it.kind];
  if (C) for (const k in C.base) o[k] = C.base[k] + (C.plus[k] || 0) * (it.plus || 0);
  return o;
}
// 장비 가방: 뺀 장비, 내보낸 용병의 장비, 보스 전리품
export function toBag(s, item) {
  if (!item) return true;
  if (s.player.bag.length >= BAG_MAX) return false;
  s.player.bag.push(item); HOOK.loot(s, item); return true;
}
// 새로 얻은 장비·장신구: 「새 장비 자동 끼우기」가 켜져 있으면 먼저 끼우고, 아니면 가방에
export const getGear = (s, item) => !!HOOK.autoWear?.(s, item) || toBag(s, item);
export function unitName(s, u) {
  if (isHero(u)) return s.player.name;
  if (u.mythic) return '신화 ' + unitName(s, { ...u, mythic: false });
  if (u.legend && LEGEND_FORM[u.tid]) return LEGEND_FORM[u.tid].name;
  if (u.ascended && ASCEND_FORM[u.tid]) return ASCEND_FORM[u.tid].name;
  return (u.awakened ? '각성 ' : '') + (u.promoted ? '정예 ' : '') + UNITS[u.tid].name;
}
export const unitRarity = u => u.mythic ? 5 : u.legend ? 4 : u.ascended ? 3 : u.promoted ? 2 : UNITS[u.tid].rarity;
// 전직 단계: 0 일반, 1 정예, 2 영웅, 3 전설
export const unitTier = u => u.legend ? 3 : u.ascended ? 2 : u.promoted ? 1 : 0;
export const artTier = u => u.mythic || u.awakened ? 4 : unitTier(u);   // 그림 단계 4: 신화(<병종>_myth) 또는 각성(<이름>_awake). 그림이 없으면 아래 단계 그림
// 도감: 병종마다 다다른 가장 높은 전직 단계
export function recordCodex(s, u) {
  s.codex ??= {}; const t = u.mythic || u.awakened ? 4 : unitTier(u);   // 4: 신화 (떠돌이·견문 장수·전설 요괴는 각성)
  if ((s.codex[u.tid] ?? -1) >= t) return;
  s.codex[u.tid] = t;
  const commons = Object.keys(UNITS).filter(x => UNITS[x].rarity === 1);
  if (commons.filter(x => s.codex[x] >= 3).length >= 5) unlock(s, 'codex_leg5');
  if (commons.every(x => s.codex[x] >= 3)) unlock(s, 'codex_full');
}
// 다음 전직 단계 안내 (목록 표시용). 없으면 null
export function nextStep(s, u) {
  if (mythReady(u)) return u.mythic || mythTaken(s, u) ? null : { to: u.mtrial ? '신화' : '신화 시련', lv: MYTH.level, ready: u.lv >= MYTH.level };
  if (canAwakenKind(u)) return u.awakened ? null : { to: '각성', lv: AWAKEN.level, ready: u.lv >= AWAKEN.level };
  if (UNITS[u.tid].rarity !== 1 && !isHero(u)) return null;
  if (!u.promoted) return { to: '정예', lv: PROMOTE.level, ready: u.lv >= PROMOTE.level };
  if (!u.ascended) return { to: '영웅', lv: ASCEND.level, ready: u.lv >= ASCEND.level };
  if (!u.legend && !legendTaken(s, u)) return { to: u.trial || isHero(u) ? '전설' : '전설 시험', lv: LEGEND.level, ready: u.lv >= LEGEND.level };
  return null;
}
// 인연: 출전 파티 기준. { nation: {f, n, pct}, bonds: [BOND], eff: {atk, ward, sp, crit, spd, drain} }
export function partyBonds(s, units = partyUnits(s)) {
  const cnt = {};
  for (const u of units) { const f = isHero(u) ? s.player.nation : UNITS[u.tid].nation; if (FACTIONS[f]) cnt[f] = (cnt[f] || 0) + 1; }
  let nation = null;
  for (const [f, n] of Object.entries(cnt)) for (const b of NATION_BOND) if (n >= b.n && (!nation || b.pct > nation.pct)) nation = { f, n, pct: b.pct };
  const legends = new Set(units.filter(u => u.legend).map(u => u.tid));
  const bonds = BONDS.filter(b => b.need.every(t => legends.has(t)));
  const eff = { atk: 0, ward: 0, sp: 0, crit: 0, spd: 0, drain: 0 };
  for (const b of bonds) for (const [k, v] of Object.entries(b.eff)) eff[k] += v;
  return { nation, bonds, eff };
}
export const baseSkill = u => (u.legend && LEGEND_FORM[u.tid]?.skill) || (u.ascended && ASCEND_FORM[u.tid]?.skill) || UNITS[u.tid].skill;
// 고를 수 있는 필살기 (v0.24): [{k, lv, open}] — 첫째는 본래 필살기
export function skillChoices(u) {
  const alt = ROLE_SKILLS[roleOf(UNITS[u.tid])] || [];
  return [{ k: baseSkill(u), lv: 1, open: true }, ...alt.map((k, i) => ({ k, lv: SKILL_SLOT_LV[i], open: u.lv >= SKILL_SLOT_LV[i] }))];
}
export const unitSkill = u => (u.sk && skillChoices(u).some(c => c.open && c.k === u.sk)) ? u.sk : baseSkill(u);
export function pickSkill(s, uid, k) {
  const u = unitById(s, uid); if (!u) return '없는 용병입니다';
  const c = skillChoices(u).find(x => x.k === k);
  if (!c) return '고를 수 없는 필살기입니다';
  if (!c.open) return `Lv${c.lv}에 열린다`;
  u.sk = c.k === baseSkill(u) ? undefined : k;
  return null;
}
export const wageOf = u => Math.round(UNITS[u.tid].wage * (u.mythic ? MYTH.wage : u.legend ? LEGEND.wage : u.ascended ? ASCEND.wage : u.promoted ? 2 : 1));
// 역사 인물은 한 명씩만: 같은 병종의 다른 용병이 이미 그 인물이면 전설 전직 불가
export const legendTaken = (s, u) => s.units.some(x => x !== u && x.tid === u.tid && x.legend);
// 전설 시험 적 목록 (시험에 나서는 용병 레벨 기준)
export let TRIAL_MULT = null;   // 시험용 덮어쓰기. 평소에는 TRIALS[병종].mult (시험 적은 보통 적보다 단단하다)
export const setTrialMult = v => { TRIAL_MULT = v; };
export function trialEnemies(s, u) {
  return TRIALS[u.tid].foes.map(([id, dl]) => ({ ...(UNITS[id] ? { tid: id } : { eid: id }), lv: shiftLv(u.lv, dl), mult: TRIAL_MULT ?? (TRIALS[u.tid].mult ?? 1.6) * HARD.trial }));
}
export function canTrial(s, u) {
  if (!u || !u.ascended || u.legend || u.trial || !TRIALS[u.tid]) return '시험을 볼 수 없습니다';
  if (u.lv < LEGEND.level) return `레벨 ${LEGEND.level} 이상이어야 합니다`;
  if (legendTaken(s, u)) return `이미 「${LEGEND_FORM[u.tid].name}」${josa(LEGEND_FORM[u.tid].name, '이', '가')} 상단에 있습니다`;
  if (!s.party.includes(u.uid)) return '시험에 나서려면 출전시켜야 합니다';
  return null;
}
// 주인공 직업 이름 (전직 단계별)
export function heroTitle(u) {
  if (u.mythic) return '신화 ' + heroTitle({ ...u, mythic: false });
  if (u.legend) return LEGEND_FORM[u.tid].name;
  if (u.ascended) return ASCEND_FORM[u.tid].name;
  return u.promoted ? PROMOTE_NAME[u.tid] : HERO_BASE_NAME[u.tid];
}
// 각성: 떠돌이 장수(★3)와 전설 요괴(★4)가 Lv120에 한 번
export const canAwakenKind = u => !!AWAKEN.mult[UNITS[u.tid].rarity] && !isHero(u);
export function awaken(s, uid) {
  const u = unitById(s, uid);
  if (!u || !canAwakenKind(u) || u.awakened) return '각성할 수 없는 용병입니다';
  if (u.lv < AWAKEN.level) return `레벨 ${AWAKEN.level} 이상이어야 합니다`;
  if (s.player.gold < AWAKEN.cost) return '돈이 모자랍니다';
  for (const [m, n] of Object.entries(AWAKEN.mats)) if ((s.player.mats[m] || 0) < n) return '영석이 모자랍니다 (요괴에게서 얻음)';
  const before = unitStats(s, u).hp;
  s.player.gold -= AWAKEN.cost;
  for (const [m, n] of Object.entries(AWAKEN.mats)) s.player.mats[m] -= n;
  u.awakened = true; recordCodex(s, u);
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  return null;
}
export function legendUp(s, uid) {
  const u = unitById(s, uid);
  if (!u || !u.ascended || u.legend || !LEGEND_FORM[u.tid]) return '전설로 전직할 수 없는 용병입니다';
  if (u.lv < LEGEND.level) return `레벨 ${LEGEND.level} 이상이어야 합니다`;
  if (legendTaken(s, u)) return `이미 「${LEGEND_FORM[u.tid].name}」${josa(LEGEND_FORM[u.tid].name, '이', '가')} 상단에 있습니다`;
  if (!u.trial && !isHero(u)) return '먼저 전설 시험을 통과해야 합니다';
  if (s.player.gold < LEGEND.cost) return '돈이 모자랍니다';
  for (const [m, n] of Object.entries(LEGEND.mats)) if ((s.player.mats[m] || 0) < n) return '영석이 모자랍니다 (요괴에게서 얻음)';
  const before = unitStats(s, u).hp;
  s.player.gold -= LEGEND.cost;
  for (const [m, n] of Object.entries(LEGEND.mats)) s.player.mats[m] -= n;
  u.legend = true;
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  recordCodex(s, u);
  unlock(s, 'legendary');
  return null;
}
// ======================= 신화 (새 시대) =======================
// 일반 병종·주인공은 전설이 된 뒤, 떠돌이 장수(★3)·전설 요괴(★4)는 각성한 뒤에 신화로 오를 수 있다
// 신화는 일반 병종(전설까지 전직한)과 주인공만. 떠돌이 장수·견문 장수·전설 요괴는 각성까지
export const mythReady = u => (isHero(u) || UNITS[u.tid].rarity === 1) && !!u.legend;
export const mythTaken = (s, u) => s.units.some(x => x !== u && x.tid === u.tid && x.mythic);
export function canMythTrial(s, u) {
  if (!u || !mythReady(u) || u.mythic) return '신화 시련을 볼 수 없습니다';
  if (u.mtrial) return '이미 신화 시련을 통과했습니다';
  if (u.lv < MYTH.level) return `레벨 ${MYTH.level} 이상이어야 합니다`;
  if (mythTaken(s, u)) return '이 병종의 신화가 이미 상단에 있습니다';
  if (!s.party.includes(u.uid) && !isHero(u)) return '시련에 나서려면 출전시켜야 합니다';
  return null;
}
// 신화 시련: 자기 그림자(같은 병종을 크게 키운 것) + 대요괴의 부하 둘
export let MYTH_TRIAL_MULT = 6;   // 전설 장비 6인 파티가 반쯤 이기는 세기 (모의전: 전설 0.55, 영웅 0.15)
export const setMythTrialMult = v => { MYTH_TRIAL_MULT = v; };
export function mythTrialEnemies(s, u) {
  const minion = ['oni', 'jiangshi', 'crow_tengu', 'kuntilanak', 'fox_spirit'].filter(k => ENEMIES[k]);
  const a = minion[u.uid % minion.length], b = minion[(u.uid + 2) % minion.length];
  return [{ tid: u.tid, boss: true, shadow: true, lv: shiftLv(u.lv, 2), mult: MYTH_TRIAL_MULT * (MYTH_SHADOW[u.tid] || 1) },
    { eid: a, lv: shiftLv(u.lv, -2), mult: 1.3 }, { eid: b, lv: shiftLv(u.lv, -2), mult: 1.3 }];
}
// 활동 기록 (새 시대 J): 관리자가 볼 수 있게 큰일만 최근 60개
export const ALOG_MAX = 60, ALOG_TRADE = 30000;
export function logAct(s, k, x) {
  const L = (s.alog ??= []);
  L.push({ t: Date.now(), k, x: String(x).slice(0, 120) });
  if (L.length > ALOG_MAX) L.splice(0, L.length - ALOG_MAX);
}
export function mythUp(s, uid) {
  const u = unitById(s, uid);
  if (!u || !mythReady(u) || u.mythic) return '신화로 오를 수 없는 용병입니다';
  if (u.lv < MYTH.level) return `레벨 ${MYTH.level} 이상이어야 합니다`;
  if (mythTaken(s, u)) return '이 병종의 신화가 이미 상단에 있습니다';
  if (!u.mtrial) return '먼저 신화 시련을 이겨야 합니다';
  if (s.player.gold < MYTH.cost) return '돈이 모자랍니다';
  for (const [m, n] of Object.entries(MYTH.mats)) if ((s.player.mats[m] || 0) < n) return '용린이 모자랍니다 (대요괴·시련의 탑 150층 위·이번 주 원정 본진에서 얻음)';
  const before = unitStats(s, u).hp;
  s.player.gold -= MYTH.cost;
  for (const [m, n] of Object.entries(MYTH.mats)) s.player.mats[m] -= n;
  u.mythic = true; recordCodex(s, u);
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  unlock(s, 'myth_unit');
  logAct(s, 'grow', `${unitName(s, u)} 신화 전직 (Lv${Math.round(u.lv)})`);
  HOOK.myth(s, 'unit', unitName(s, u));
  return null;
}
export function ascend(s, uid) {
  const u = unitById(s, uid);
  if (!u || !u.promoted || u.ascended || !ASCEND_FORM[u.tid]) return '영웅으로 전직할 수 없는 용병입니다';
  if (u.lv < ASCEND.level) return `레벨 ${ASCEND.level} 이상이어야 합니다`;
  if (s.player.gold < ASCEND.cost) return '돈이 모자랍니다';
  for (const [m, n] of Object.entries(ASCEND.mats)) if ((s.player.mats[m] || 0) < n) return '영석이 모자랍니다 (요괴에게서 얻음)';
  const before = unitStats(s, u).hp;
  s.player.gold -= ASCEND.cost;
  for (const [m, n] of Object.entries(ASCEND.mats)) s.player.mats[m] -= n;
  u.ascended = true;
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  recordCodex(s, u);
  logAct(s, 'grow', `${unitName(s, u)} 영웅 전직 (Lv${Math.round(u.lv)})`);
  unlock(s, 'ascend');
  return null;
}
export const BENCH_EXP = 0.1;
// 주점에서 고용하는 용병 레벨: 주인공 레벨의 10% (최소 1, 최대 10)
export function hireLevel(s) { const h = s.units.find(isHero); return toNewLv(clamp(Math.round(toOldLv(h?.lv || 1) / 10), 1, 10)); }
// 새 시대 성장 곡선: 하루 20판(20~30분)쯤 싸우는 사람이 [레벨, 누적 일수]에 닿도록 레벨마다 필요한 경험치를 거꾸로 정한다.
// 마디 안에서는 뒤로 갈수록 한 레벨이 1.3배까지 무거워지고, 전직(40·80·120)·신화(160)를 넘으면 한 번 더 무거워진다
export const LV_PLAN = [[1, 0], [10, 1.5], [40, 14], [80, 60], [120, 120], [160, 210], [200, 365]];
export const DAY_BATTLES = 20;
export const battleExp = lv => 16 * toOldLv(lv);   // 제 레벨 사냥터 한 판의 경험치 (적 3~5, 두목 섞임) — resolveBattle과 같은 눈금
function lvDays(lv) {
  const P = LV_PLAN;
  for (let i = 1; i < P.length; i++) if (lv < P[i][0]) {
    const [a, da] = P[i - 1], [b, db] = P[i], n = b - a, p = n > 1 ? (lv - a) / (n - 1) : 0;
    return (db - da) / n / 1.15 * (1 + 0.3 * p);
  }
  return 1;
}
// 경험치 덤 (새 시대). 덤끼리는 더한다: 쉬어 온 기운 +100%, 따라잡기 +50%, 함께 싸움 +30%
// 쉬어 온 기운: 실제 날짜(한국)로 하루도 안 들어온 날마다 20판어치가 쌓이고 사흘치(60판)까지 모인다. 한 판에 하나씩 쓴다
export const REST = { perDay: DAY_BATTLES, maxDays: 3 };
export const kstDay = (t = Date.now()) => Math.floor((t + 9 * 3600e3) / 86400e3);
export function restTick(s, now = Date.now()) {
  const d = kstDay(now), r = (s.player.rest ??= { pool: 0, last: d });
  if (d > r.last + 1) r.pool = Math.min(REST.perDay * REST.maxDays, r.pool + (d - r.last - 1) * REST.perDay);
  if (d > r.last) r.last = d;
  return r.pool;
}
export const guestOn = s => { const G = s.guest; return !!(G && G.snap && (G.until ?? 0) >= s.day && !G.off); };
export function expBonus(s, coop) {
  const L = [];
  if (restTick(s) > 0) L.push({ k: 'rest', name: '쉬어 온 기운', add: 1 });
  if (HOOK.behind(s)) L.push({ k: 'behind', name: '따라잡기', add: 0.5 });
  if (coop) L.push({ k: 'coop', name: '함께 싸움', add: 0.3 });
  return L;
}
export const expNeed = lv => Math.max(20, Math.round(lvDays(lv) * DAY_BATTLES * battleExp(lv) / 10) * 10);

// 용병은 주인공 레벨 +5까지만 오른다 (넘치는 경험치는 다음 레벨 직전까지만 쌓인다)
export const UNIT_OVER_HERO = 5;
export function lvCap(s, u) { if (isHero(u)) return MAX_LEVEL; const h = s.units.find(isHero); return Math.min(MAX_LEVEL, (h?.lv || 1) + UNIT_OVER_HERO); }
export function gainExp(s, u, n) {
  const ups = [], cap = lvCap(s, u);
  u.exp += n;
  while (u.lv < cap && u.exp >= expNeed(u.lv)) {
    u.exp -= expNeed(u.lv); u.lv++; ups.push(u.lv);
  }
  if (u.lv >= MAX_LEVEL) u.exp = 0;
  else if (u.lv >= cap) u.exp = Math.min(u.exp, expNeed(u.lv) - 1);
  return ups;
}

export const topRank = s => Math.max(...Object.keys(FACTIONS).map(f => rankOf(s, f)));
// 거느릴 용병: 기본 10, 가장 높은 관직 단계마다 +3, 본거지 객사 단계마다 +2 (최대 28)
export function rosterCap(s) { return 10 + 3 * topRank(s) + HOOK.roster(s); }
// 출전 파티: 처음 5명, 가장 높은 관직 2·3·4단계에서 6·7·8명
export const PARTY_BY_RANK = [5, 5, 6, 7, 8];
export const PARTY_BASE = PARTY_BY_RANK[0], PARTY_MAX = PARTY_BY_RANK[PARTY_BY_RANK.length - 1];
export function partyCap(s) { return PARTY_BY_RANK[Math.min(PARTY_BY_RANK.length - 1, topRank(s))]; }
// 출전 인원을 늘리려면: 다음 인원에 필요한 관직 단계와, 거기에 가장 가까운 나라의 공적·조건
export function partyNext(s) {
  const cap = partyCap(s);
  if (cap >= PARTY_MAX) return null;
  const need = PARTY_BY_RANK.findIndex(n => n > cap);   // 다음 인원이 열리는 관직 단계
  const best = Object.keys(FACTIONS).map(f => ({ f, r: rankOf(s, f), m: s.player.merit[f] || 0 }))
    .sort((a, b) => b.r - a.r || b.m - a.m)[0];
  const f = best.f, steps = [];
  for (let lv = best.r + 1; lv <= need; lv++) {
    if (best.m < RANK_MERIT[lv]) { steps.push(`공적 ${best.m}/${RANK_MERIT[need]}`); break; }
  }
  for (let lv = 2; lv <= need; lv++) if (RANK_REQ[lv] && !hasMark(s, f, RANK_REQ[lv].key)) steps.push((FACTIONS[f]?.neutral && NEUTRAL_REQ[RANK_REQ[lv].key]) || RANK_REQ[lv].text);
  return { cap, next: cap + 1, need, f, fname: FACTIONS[f].name, rank: RANKS[f][need], steps };
}

export function promote(s, uid) {
  const u = unitById(s, uid);
  if (!u || u.promoted || (UNITS[u.tid].rarity !== 1 && !isHero(u))) return '전직할 수 없는 용병입니다';
  if (u.lv < PROMOTE.level) return `레벨 ${PROMOTE.level} 이상이어야 합니다`;
  if (s.player.gold < PROMOTE.cost) return '돈이 모자랍니다';
  const before = unitStats(s, u).hp;
  s.player.gold -= PROMOTE.cost; u.promoted = true; recordCodex(s, u);
  logAct(s, 'grow', `${unitName(s, u)} 정예 전직 (Lv${Math.round(u.lv)})`);
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  unlock(s, 'promote');
  return null;
}

export function dismiss(s, uid) {
  const u = unitById(s, uid);
  if (!u || isHero(u)) return;
  let lost = 0;
  for (const k of ['w', 'h', 'a', 'r']) { const it = u.eq?.[k]; if (it && !toBag(s, { slot: k, ...it })) lost++; }
  s.units = s.units.filter(x => x !== u);
  s.party = s.party.filter(x => x !== uid);
  return lost;
}

export function togglePartyMember(s, uid) {
  const u = unitById(s, uid);
  if (!u || isHero(u)) return null;
  if (s.party.includes(uid)) { s.party = s.party.filter(x => x !== uid); return null; }
  if (u.away) return '훈련소에 가 있습니다';
  if (s.party.length >= partyCap(s)) return 'full';   // 화면에서 누구와 바꿀지 묻는다
  s.party.push(uid); fixRows(s); return null;
}
// 파티가 가득 찼을 때: out 자리에 uid를 넣는다 (같은 줄에 선다)
export function swapPartyMember(s, uid, out) {
  const u = unitById(s, uid), o = unitById(s, out);
  if (!u || !o || isHero(o) || !s.party.includes(out) || s.party.includes(uid) || u.away) return '바꿀 수 없습니다';
  s.party[s.party.indexOf(out)] = uid; u.row = rowOf(o);
  fixRows(s); return null;
}
// 줄: 앞줄·뒷줄 각 넷까지
export const ROW_MAX = 4;
export const rowOf = u => u.row || (['grd', 'asl'].includes(roleOf(UNITS[u.tid])) ? 'f' : 'b');
export const rowCount = (s, row, except) => partyUnits(s).filter(u => u.uid !== except && rowOf(u) === row).length;
// 넘치는 줄의 뒤쪽 사람을 다른 줄로 (파티는 여섯까지라 늘 들어간다)
export function fixRows(s) {
  const L = partyUnits(s);
  for (const r of ['f', 'b']) {
    const inRow = L.filter(u => rowOf(u) === r);
    for (const u of inRow.slice(ROW_MAX)) u.row = r === 'f' ? 'b' : 'f';
  }
  for (const u of L) u.row = rowOf(u);
}
// 줄 바꾸기. 가려는 줄이 가득 차면 'full' (화면에서 누구와 자리를 바꿀지 묻는다)
export function moveRow(s, uid, other) {
  const u = unitById(s, uid); if (!u) return '없는 용병입니다';
  const to = rowOf(u) === 'f' ? 'b' : 'f';
  if (!s.party.includes(uid)) { u.row = to; return null; }
  if (other != null) {
    const o = unitById(s, other); if (!o || rowOf(o) !== to) return '바꿀 수 없습니다';
    o.row = rowOf(u); u.row = to; return null;
  }
  if (rowCount(s, to, uid) >= ROW_MAX) return 'full';
  u.row = to; return null;
}

// 자동 편성 (v0.24 기준 넷). bal: 주인공 + 방패·의원·책사 하나씩, 남은 자리는 센 순서로 (방패·의원·책사는 둘까지)
// power: 역할 상관없이 센 순서 · grow: 방패·의원 하나씩 두고 레벨 낮은 용병부터(키우기) · weak: 상대 무리의 약점 역할을 먼저(fam)
// 전투력: 자동 편성 「최강」과 용병 목록 「전투력」 정렬이 같은 기준을 쓴다
export function unitPower(s, u) { const st = unitStats(s, u); return st.atk * Math.sqrt(st.hp) * (1 + st.def / 40); }
export const AUTO_MODES = { bal: '균형', power: '최강', grow: '키우기', weak: '약점' };
export function autoParty(s, mode, fam) {
  mode = AUTO_MODES[mode] ? mode : (s.autoMode || 'bal');
  const busy = awayIds(s);
  const power = u => unitPower(s, u);
  const pool = s.units.filter(u => !isHero(u) && !busy.has(u.uid)).sort((a, b) => power(b) - power(a));
  const hero = s.units.find(isHero), cap = partyCap(s), pick = hero ? [hero.uid] : [], n = {};
  const rl = u => roleOf(UNITS[u.tid]);
  const take = u => { if (!u || pick.length >= cap || pick.includes(u.uid)) return; pick.push(u.uid); n[rl(u)] = (n[rl(u)] || 0) + 1; };
  const first = r => pool.find(x => !pick.includes(x.uid) && rl(x) === r);
  if (mode === 'power') pool.forEach(take);
  else if (mode === 'grow') {
    take(first('grd')); take(first('med'));
    [...pool].sort((a, b) => a.lv - b.lv || power(b) - power(a)).forEach(take);
  } else {
    const want = mode === 'weak' && WEAK_ROLE[fam];
    for (const r of ['grd', 'med']) take(first(r));
    if (want) for (const u of pool) if (rl(u) === want && pick.length < cap - 1) take(u);
    if (!want) take(first('tac'));
    const lim = { grd: 2, med: 2, tac: 2 };
    for (const u of pool) if ((n[rl(u)] || 0) < (lim[rl(u)] || 9)) take(u);
    pool.forEach(take);
  }
  s.party = pick; fixRows(s);
  if (mode !== s.autoMode) s.autoMode = mode;
  return null;
}
// 약점 역할 (battle.js WEAK_OF와 같은 값: 도적엔 돌격, 해적·짐승엔 사격, 요괴엔 책사)
const WEAK_ROLE = { thief: 'asl', pirate: 'sht', beast: 'sht', yokai: 'tac' };
// 지금 도시 사냥터에 가장 많은 무리
export function localFam(s) {
  const cnt = {};
  for (const H of Object.values(HUNTS)) if (H.city === s.player.city) for (const f of H.foes) { const m = ENEMIES[f]?.fam; if (m) cnt[m] = (cnt[m] || 0) + 1; }
  return Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

// 파티 편성 저장: 사냥용·보스용·전쟁용 세 칸
export const PRESETS = { hunt: '사냥용', boss: '보스용', war: '전쟁용' };
export function savePreset(s, k) {
  if (!PRESETS[k]) return '없는 칸입니다';
  (s.presets ??= {})[k] = [...s.party];
  return null;
}
export function loadPreset(s, k) {
  const L = s.presets?.[k];
  if (!L) return '저장된 편성이 없습니다';
  const busy = awayIds(s), hero = s.units.find(isHero);
  const pick = hero ? [hero.uid] : [];
  for (const uid of L) if (!pick.includes(uid) && !busy.has(uid) && unitById(s, uid) && pick.length < partyCap(s)) pick.push(uid);
  const lost = L.filter(uid => !pick.includes(uid)).length;
  s.party = pick; fixRows(s);
  return lost ? `${lost}명은 떠났거나 훈련소에 가 있어 빠졌습니다` : null;
}

export function monthlyWage(s) {
  return Math.round(s.units.reduce((t, u) => t + wageOf(u), 0) * (1 - perkVal(s, 'charm') / 100) * (1 - exB(s, 'wage') / 100));
}

// ---------- 시장 ----------
// 2026-12-15 시장 사건은 끝날 무렵 EVENT_FADE일에 걸쳐 원래 값으로 (한번에 뚝 떨어지지 않게)
export const EVENT_FADE = 8;
export function eventK(s, e, g) {
  const m = e.goods[g], left = e.end - s.day;
  return e.fade && left <= EVENT_FADE ? 1 + (m - 1) * left / (EVENT_FADE + 1) : m;
}
// 내가 아는 사건: 알려진 것(대박·소문), 지금 있는 도시, 그 도시를 사건 중에 본 적이 있으면
export const eventsSeen = (s, c) => s.events.filter(e => e.city === c && e.start <= s.day && s.day < e.end && (e.known || e.jp || c === s.player.city || (s.memory[c]?.day ?? -1) >= e.start));
export function eventMult(s, c, g) {
  let m = 1;
  for (const e of s.events) if (e.city === c && e.start <= s.day && s.day < e.end && e.goods[g]) m *= eventK(s, e, g);
  const owner = s.cities[c].owner;
  if (WAR_BOOM[g] && s.wars.some(w => w.att === owner || w.def === owner)) m *= WAR_BOOM[g];
  return m;
}

// 공유 시세: 동료들이 이 도시에서 팔고 산 만큼(팔면 +, 사면 −) 재고가 움직인 것으로 본다. 효과는 ±20%까지
export const FLOW_CAP = 0.2;
const stockF = (s, c, g, stock) => {
  const T = targetStock(c, g) * (s.cities[c].scarUntil > s.day && PRICE_MULT[c][g] < 1 ? 0.45 : 1);
  return clamp(Math.pow(T / Math.max(stock, 1), 0.5), 0.35, 3.5);
};
export function flowPct(s, c, g, stock = s.cities[c].stock[g]) {
  const fl = HOOK.flow(s, c, g);
  if (!fl) return 0;
  return clamp(stockF(s, c, g, stock + fl) / stockF(s, c, g, stock) - 1, -FLOW_CAP, FLOW_CAP);
}
// 교역 규모: 주인공 레벨에 따른 물건값 배율(PK)·시장 깊이(DK)
const tradeLv = s => s.units?.find(isHero)?.lv || 1;
export const bountyOf = (s, b) => Math.round(b * tradeScale('bounty', tradeLv(s)) / 100) * 100;   // 레벨에 맞춘 현상금
export const tradePK = s => tradeScale('price', tradeLv(s));
export const tradeDK = s => tradeScale('depth', tradeLv(s));
export function priceAt(s, c, g, stock = s.cities[c].stock[g]) {
  const f = stockF(s, c, g, stock) * (1 + flowPct(s, c, g, stock));
  return Math.max(1, Math.round(GOODS[g].base * PRICE_MULT[c][g] * f * eventMult(s, c, g) * SEA.seasonPrice(s.day, c, g) * HOOK.priceK(s, c, g) * tradePK(s)));
}

export function cargoCount(s) { return Object.values(s.player.cargo).reduce((t, x) => t + x.q, 0); }
// land: 육로 칸 (배 짐칸 빼고). 바닷가 도시·뱃길에서는 cartCap에 배 짐칸이 더해진다 (2026-12-17 육로 칸과 같은 식으로)
export const cartCap = (s, land) => Math.round((CART[s.player.cartLv] + HOOK.cart(s, land)) * (1 + (perkVal(s, 'porter') + exB(s, 'cart')) / 100)) + (s.player.egg?.cart || 0);
export const landCap = s => cartCap(s, true);
export const shipPart = s => cartCap(s) - landCap(s);   // 지금 쓸 수 있는 배 짐칸 (없으면 0)
export const cartNext = s => s.player.cartLv < CART_COST.length ? { cap: CART[s.player.cartLv + 1], cost: CART_COST[s.player.cartLv] } : null;
export function upgradeCart(s) {
  const n = cartNext(s);
  if (!n) return '더 키울 수 없습니다';
  if (s.player.gold < n.cost) return '돈이 모자랍니다';
  s.player.gold -= n.cost; s.player.cartLv++; return null;
}

// 도시 깃발 (새 시대: 독점 허가를 합침): 그 도시 투자 1위는 그 도시 특산품을 싸게 산다
export const hasMonopoly = (s, c, g) => PRICE_MULT[c][g] < 0.9 && HOOK.flag(s, c);
export function monopolyOptions(s, c) {
  return Object.keys(GOODS).filter(g => PRICE_MULT[c][g] < 0.9);
}

// 공적으로 오를 수 있는 관직에서, 조건(참전·공성 승리)을 못 채운 단계는 막는다. 옛 저장에서 이미 오른 관직은 지킨다
export function rankOf(s, f) {
  let r = 0;
  RANK_MERIT.forEach((m, i) => { if ((s.player.merit[f] || 0) >= m) r = i; });
  for (const lv of [2, 3, 4]) if (r >= lv && !hasMark(s, f, RANK_REQ[lv].key)) { r = lv - 1; break; }
  return Math.max(r, s.player.rankFloor?.[f] || 0);
}
// 다음 관직을 막는 조건 (없으면 null)
// 중립국(류큐·루손·대월·시암·포르투갈·반텐)은 전쟁을 하지 않는다: 참전·공성은 어느 전쟁에서든 한 것으로 친다
// (남쪽에서 공적을 쌓으면 관직 2단계에서 영영 멈추던 것, 2026-12-15 봇)
export const NEUTRAL_REQ = { war: '어느 전쟁이든 한 번 참전 (중립국은 전쟁을 하지 않는다)', siege: '어느 전쟁이든 공성전·수성전 승리 (중립국은 전쟁을 하지 않는다)' };
export function hasMark(s, f, key) {
  const M = s.player.rankMarks || {};
  if (M[f]?.[key]) return true;
  return !!FACTIONS[f]?.neutral && key !== 'event' && Object.values(M).some(m => m?.[key]);
}
export function rankBlock(s, f) {
  const r = rankOf(s, f), q = RANK_REQ[r + 1];
  return q && !hasMark(s, f, q.key) ? (FACTIONS[f]?.neutral && NEUTRAL_REQ[q.key]) || q.text : null;
}
export function markRank(s, f, key) { ((s.player.rankMarks ??= {})[f] ??= {})[key] = true; }
export const rankName = (s, f) => RANKS[f][rankOf(s, f)];
// 관직이 오르면 관청 포상: 그 나라 모양의 장비가 든 쇠 상자 (높은 관직은 금 상자). 처음 볼 때는 지금 관직을 기준으로 삼는다
export function rankRewards(s) {
  const got = (s.player.rankGot ??= {}), res = [];
  for (const f of Object.keys(RANKS)) {
    const r = rankOf(s, f);
    if (got[f] == null) { got[f] = r; continue; }
    while (got[f] < r) {
      got[f]++;
      const out = {};
      openBox(s, got[f] >= 4 ? 3 : 2, out, { nat: natOf(f), src: `${RANKS[f][got[f]]} 승진 포상` });
      res.push({ f, rank: RANKS[f][got[f]], items: out.items });
    }
  }
  return res;
}
export const hostile = (s, f) => (s.player.standing[f] || 0) < 0;

// 전승 특혜: 싸운 도시에서 이긴 나라 관직이 있으면 세금 감면 (WAR_SPOIL)
export const spoilOf = (s, c) => { const p = s.cities[c]?.spoil; return p && p.until >= s.day ? p : null; };
export { WAR_SPOIL };
export const spoilPct = +(WAR_SPOIL.tax * 100).toFixed(1);
export const spoilTax = (s, c) => { const p = spoilOf(s, c); return p && rankOf(s, p.f) >= 1 ? WAR_SPOIL.tax : 0; };
export function taxRate(s, c) {
  if (HOOK.taxFree(s, c)) return 0;   // 원정 함락 혜택: 요새 도시 세금 0
  const f = s.cities[c].owner;
  if (hostile(s, f)) return Math.max(0, DIFF.taxHostile - HOOK.tax(s, c) - exTax(s, f) - spoilTax(s, c));
  return Math.max(0, DIFF.tax - rankOf(s, f) * 0.0125 - HOOK.tax(s, c) - exTax(s, f) - spoilTax(s, c) - (s.player.egg?.gate?.[c] ? 0.005 : 0));
}

// 수량 q를 살 때 총액 (한 개씩 사면서 값이 오른다)
export function quoteBuy(s, c, g, q) {
  let st = s.cities[c].stock[g], t = 0;
  let hg = 1 - perkVal(s, 'haggle') / 100;
  if (hasMonopoly(s, c, g)) hg *= MONOPOLY.discount;
  if (s.player.egg?.reg?.[g]) hg *= 0.99;   // 단골
  const dk = 1 / tradeDK(s);
  for (let i = 0; i < q; i++) { t += Math.round(priceAt(s, c, g, st) * hg); st -= dk; }
  return t;
}
export function quoteSell(s, c, g, q) {
  let st = s.cities[c].stock[g], t = 0;
  const hg = 1 + (perkVal(s, 'haggle') + exB(s, 'sell')) / 100;
  const dk = 1 / tradeDK(s);
  for (let i = 0; i < q; i++) { t += Math.round(priceAt(s, c, g, st) * hg); st += dk; }
  t = Math.round(t * (1 - taxRate(s, c)));
  // 이번에 이 도시에서 산 물건을 그대로 되팔면 산 값을 넘겨 받을 수 없다 (사고팔기만으로 돈 불리기 방지)
  const n = resaleQ(s, c, g, q), it = s.player.cargo[g];
  if (n) t -= Math.round(n * Math.max(0, t / q - it.cost * RESALE));
  return t;
}
export const RESALE = 0.97;   // 되팔 때 받는 최대: 산 값의 97%
// 이번 방문에 이 도시에서 산 개수 (떠나면 지워진다)
export function resaleQ(s, c, g, q = Infinity) {
  const it = s.player.cargo[g];
  return it?.here?.c === c && c === s.player.city ? Math.min(q, it.here.q) : 0;
}
export function maxBuy(s, c, g) {
  const room = cartCap(s) - cargoCount(s);
  let lo = 0, hi = Math.min(room, Math.floor((s.cities[c].stock[g] - 1) * tradeDK(s)));
  while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (quoteBuy(s, c, g, m) <= s.player.gold) lo = m; else hi = m - 1; }
  return Math.max(0, lo);
}

export function buy(s, g, q) {
  const c = s.player.city;
  if (q <= 0) return { err: '수량을 정하세요' };
  if (cargoCount(s) + q > cartCap(s)) return { err: '수레가 가득 찼습니다' };
  const cost = quoteBuy(s, c, g, q);
  if (cost > s.player.gold) return { err: '돈이 모자랍니다' };
  s.player.gold -= cost;
  s.cities[c].stock[g] -= q / tradeDK(s);
  const it = s.player.cargo[g] || (s.player.cargo[g] = { q: 0, cost: 0 });
  it.cost = Math.round((it.cost * it.q + cost) / (it.q + q)); it.q += q;
  if (it.here?.c !== c) it.here = { c, q: 0 };
  it.here.q += q;
  HOOK.trade(s, c, g, -q / tradeDK(s), -q);
  if (cost >= ALOG_TRADE) logAct(s, 'trade', `${CITIES[c]?.name || c}에서 ${GOODS[g]?.name || g} ${q}개 삼 (${Math.round(cost).toLocaleString()}냥)`);
  traded(s, g);
  tutorialEvent(s, 'buy');
  return { cost };
}

export function sell(s, g, q, { supply = false } = {}) {
  const c = s.player.city, it = s.player.cargo[g];
  if (!it || q <= 0 || q > it.q) return { err: '팔 물건이 없습니다' };
  let rev = quoteSell(s, c, g, q);
  if (supply) rev = Math.round(quoteSell(s, c, g, q) / (1 - taxRate(s, c)) * 1.15);
  s.cities[c].stock[g] += q / tradeDK(s);
  HOOK.trade(s, c, g, q / tradeDK(s), q);
  if (it.here) it.here.q = Math.max(0, it.here.q - q);
  let profit = rev - it.cost * q;
  const evb = profit > 0 && evMul('trade') > 1 ? Math.round(profit * (evMul('trade') - 1)) : 0;   // 관리자 이벤트: 장사 이익 배수
  if (evb) { rev += evb; profit += evb; }
  s.player.gold += rev; it.q -= q;
  if (it.q <= 0) delete s.player.cargo[g];
  HOOK.profit(s, profit);
  if (rev >= ALOG_TRADE) logAct(s, 'trade', `${CITIES[c]?.name || c}에서 ${GOODS[g]?.name || g} ${q}개 팖 (${Math.round(rev).toLocaleString()}냥, 이익 ${Math.round(profit).toLocaleString()})`);
  traded(s, g);
  if (profit > 0) { unlock(s, 'first_profit'); tutorialEvent(s, 'profit'); }
  if (profit >= 3000) unlock(s, 'big_profit');
  // 세금 (2026-12-14): 낸 세금과 감면으로 아낀 돈을 보여 준다
  const tr = taxRate(s, c), gross = !supply && tr < 1 ? (rev - evb) / (1 - tr) : 0, ti = supply ? null : taxInfo(s, c);
  const tax = Math.round(gross * tr), saved = ti ? Math.max(0, Math.round(gross * (ti.base - tr))) : 0;
  return { rev, profit, evb, tax, saved, big: profit >= 1500 || (profit > 300 && profit >= rev * 0.45) };
}

export function snapshotPrices(s, c) { for (const g in GOODS) s.cities[c].prev[g] = priceAt(s, c, g); }
// 도착: 등락 기준(prev)은 「지난번에 본 값」. 처음 온 도시는 비워 둔다. 소문통은 둘레 도시 시세도 알게 된다
export function arrivePrices(s, c) {
  s.cities[c].prev = { ...(s.memory[c]?.prices || {}) };
  remember(s, c);
  const ev = perkVal(s, 'ears');
  if (!ev) return;
  let ring = [c]; const seen = new Set(ring);
  for (let d = 0; d < (ev >= 3 ? 99 : ev) && ring.length; d++) {
    const nx = [];
    for (const x of ring) for (const n of neighbors(x)) if (!seen.has(n.to)) { seen.add(n.to); nx.push(n.to); remember(s, n.to); }
    ring = nx;
  }
}
export function remember(s, c, src) {
  const prices = {};
  for (const g in GOODS) prices[g] = priceAt(s, c, g);
  const st = {};
  for (const g in GOODS) st[g] = Math.round(s.cities[c].stock[g] * 10) / 10;
  s.memory[c] = { day: s.day, prices, st, sig: priceSig(s, c), ...(src ? { src } : {}) };   // st: 그때 재고 (많이 팔면 값이 얼마나 내려갈지 어림하는 데 쓴다)
}
// 2026-12-15 「오래된 시세」는 날짜가 아니라 큰 변화로: 시세는 며칠로는 거의 안 움직이고(5일 1%·20일 2% 안팎),
// 크게 바뀌는 건 大·廉 품목·흉년·풍문 같은 시장 사건, 전쟁, 도시 주인 바뀜이다. 본 뒤 그것이 달라졌으면 「달라졌을 수 있다」
export function priceSig(s, c) {
  const C = s.cities[c];
  const ev = s.events.filter(e => e.city === c && e.goods && e.start <= s.day && e.end > s.day).map(e => e.start + ':' + Object.keys(e.goods).join('.')).sort().join(',');
  return `${C.owner}|${C.scarUntil > s.day ? 1 : 0}|${ev}`;
}
export const priceStale = (s, c) => { const m = s.memory[c]; if (!m || c === s.player.city) return false; return m.sig != null ? m.sig !== priceSig(s, c) : s.day - m.day >= 15; };
// 직접 가지 않아도 시세가 들어오는 길: 내 점포 도시(매일), 주점에서 산 「시세 소문」(모든 도시)
export function refreshKnown(s) {
  for (const c of Object.keys(s.shops || {})) if (CITIES[c]) remember(s, c, '점포');
}
export const priceRumorCost = s => rumorCost(s) * 3;
export function buyPriceRumor(s) {
  const cost = priceRumorCost(s);
  if (s.player.gold < cost) return { err: '돈이 모자랍니다' };
  s.player.gold -= cost;
  for (const c in CITIES) if (c !== s.player.city) remember(s, c, '소문');
  return { cost };
}

// ---------- 세금 내역 (2026-12-14): 기본 세율과 감면을 하나씩 ----------
// { rate, base, hostile, free, parts: [{ n: 이름, v: 감면 비율 }], tips: [더 줄이는 방법] }
export function taxInfo(s, c) {
  const f = s.cities[c].owner, rate = taxRate(s, c);
  if (HOOK.taxFree(s, c)) return { rate: 0, base: 0, hostile: false, free: true, parts: [{ n: '원정 함락 혜택 (요새 도시 세금 없음)', v: 0 }], tips: [] };
  const hos = hostile(s, f), base = hos ? DIFF.taxHostile : DIFF.tax, parts = [], tips = [], rk = rankOf(s, f);
  if (!hos && rk) parts.push({ n: `${fname(f)} 관직 ${RANKS[f]?.[rk] || rk + '단계'}`, v: rk * 0.0125 });
  for (const x of HOOK.taxParts(s, c)) parts.push(x);
  if (exTax(s, f)) parts.push({ n: `${fname(f)} 견문 완수`, v: exTax(s, f) });
  { const p = spoilOf(s, c); if (p) { if (spoilTax(s, c)) parts.push({ n: `${fname(p.f)} ${p.tribute ? '조공' : '승전 특혜'} (${p.until - s.day}일 남음)`, v: WAR_SPOIL.tax });
    else tips.push(`${fname(p.f)} 관직이 있으면 ${p.until - s.day}일 동안 ${p.tribute ? '조공' : '승전 특혜'}로 −${WAR_SPOIL.tax * 100}%p`); } }
  if (!hos && s.player.egg?.gate?.[c]) parts.push({ n: '성문지기 단골', v: 0.005 });
  if (hos) tips.push(`${fname(f)}에 적으로 찍혀 세금이 무겁다 (${Math.round(DIFF.taxHostile * 100)}%). 평판이 회복되면 ${Math.round(DIFF.tax * 100)}%부터 다시 깎인다.`);
  else if (rk < 4) tips.push(`${fname(f)} 관직이 한 단계 오르면 −1.25%p`);
  if (!exTax(s, f) && !hos) tips.push(`${fname(f)} 견문을 모두 채우면 −1%p`);
  tips.push(...HOOK.taxTips?.(s, c) || []);
  return { rate, base, hostile: hos, free: false, parts, tips };
}
export const pct = v => `${Math.round(v * 1000) / 10}%`;

// ---------- 거래 어림 (2026-12-14): 한 개 값이 아니라 실제 수량으로 ----------
// 기억한 값 p(재고 st일 때)에서 q개를 팔면 받는 돈 (세금 뒤). 많이 팔수록 값이 내려간다
export function estSell(s, c, g, p, st, q) {
  st = Math.max(1, st ?? targetStock(c, g));
  const dk = 1 / tradeDK(s), hg = 1 + (perkVal(s, 'haggle') + exB(s, 'sell')) / 100;
  let t = 0, x = st;
  for (let i = 0; i < q; i++) { t += Math.round(p * Math.sqrt(st / x) * hg); x += dk; }
  return Math.round(t * (1 - taxRate(s, c)));
}
// 지금 도시(a)에서 g를 사서 b에 팔 때: 몇 개까지 남는지(best), 그때 이익, 수레 가득(qMax)일 때 이익.
// b 시세는 기억(memory)으로, 지금 있는 도시면 지금 값으로
export function tradeEst(s, b, g, qMax) {
  const a = s.player.city, m = b === a ? { prices: { [g]: priceAt(s, b, g) }, st: { [g]: s.cities[b].stock[g] }, day: s.day } : s.memory[b];
  if (!m || !m.prices?.[g]) return null;
  const pb = m.prices[g], stb = m.st?.[g], tx = 1 - taxRate(s, b), dk = 1 / tradeDK(s);
  const hgS = 1 + (perkVal(s, 'haggle') + exB(s, 'sell')) / 100;
  let hgB = 1 - perkVal(s, 'haggle') / 100; if (hasMonopoly(s, a, g)) hgB *= MONOPOLY.discount; if (s.player.egg?.reg?.[g]) hgB *= 0.99;
  let sa = s.cities[a].stock[g], sb = Math.max(1, stb ?? targetStock(b, g)), sb0 = sb, profit = 0, best = 0, bestP = 0, cost = 0, rev = 0;
  qMax = Math.max(0, qMax);
  for (let i = 1; i <= qMax; i++) {
    if (sa - dk < 1) break;
    const buyP = Math.round(priceAt(s, a, g, sa) * hgB), sellP = Math.round(pb * Math.sqrt(sb0 / sb) * hgS) * tx;
    profit += sellP - buyP; cost += buyP; rev += sellP; sa -= dk; sb += dk;
    if (profit > bestP) { bestP = profit; best = i; }
  }
  return { best, bestProfit: Math.round(bestP), profit: Math.round(profit), cost, rev: Math.round(rev), age: s.day - m.day, tax: taxRate(s, b) };
}

export function assets(s) {
  let v = s.player.gold + Object.entries(s.player.cargo).reduce((t, [g, x]) => t + (x.q || 0) * (GOODS[g]?.base || 0), 0);
  for (const [c, sh] of Object.entries(s.shops || {})) {
    v += Math.round(SHOP.price[c] * 0.5 * sh.lv);
    v += Object.entries(sh.store).reduce((t, [g, x]) => t + x.q * GOODS[g].base, 0);
  }
  return v;
}
export function ranking(s) {
  const list = [{ id: 'me', name: s.player.name + ' 상단', value: assets(s), me: true }];
  for (const r of s.rivals) {
    const R = RIVALS.find(x => x.id === r.id);
    list.push({ id: r.id, name: R.name, value: r.gold + Object.entries(r.cargo).reduce((t, [g, q]) => t + q * GOODS[g].base, 0) });
  }
  return list.sort((a, b) => b.value - a.value);
}

// ---------- 이동 ----------
export function neighbors(c) {
  return ROUTES.filter(r => r[0] === c || r[1] === c).map(r => ({ to: r[0] === c ? r[1] : r[0], days: r[2], sea: r[3] }));
}
// a→b 한 구간이 막혔는지 (지금 도시와 상관없이; 길 안내용)
export function legInfo(s, a, b) {
  const n = neighbors(a).find(x => x.to === b);
  return n ? HOOK.route(s, { ...n, from: a, fee: 0 }) : null;
}
export function routeInfo(s, to) {
  const n = neighbors(s.player.city).find(x => x.to === to);
  if (!n) return null;
  // 발 빠름: 2일 넘는 길은 적어도 하루 줄인다
  const sw = perkVal(s, 'swift'), days = sw && n.days >= 2 ? Math.max(1, Math.min(n.days - 1, Math.round(n.days * (1 - sw / 100)))) : n.days;
  return HOOK.route(s, { ...n, days, fee: n.sea ? ferryFee(s) : 0 });
}
export function startTravel(s, to) {
  const r = routeInfo(s, to);
  if (!r) return '바로 갈 수 없는 곳입니다';
  if (r.blocked) return r.blocked;
  if (s.player.gold < r.fee) return '뱃삯이 모자랍니다';
  s.player.gold -= r.fee;
  for (const it of Object.values(s.player.cargo)) delete it.here;
  s.player.travel = { from: s.player.city, to, left: r.days, total: r.days, sea: r.sea };
  return null;
}

// 하루 이동. {arrived} 또는 {encounter: 적 목록} 또는 {storm}
export function travelDay(s) {
  const t = s.player.travel;
  if (!t) return { arrived: true };
  const news = tick(s);
  t.left--;
  for (const u of partyUnits(s)) u.hp = Math.min(unitStats(s, u).hp, u.hp + Math.round(unitStats(s, u).hp * 0.1));
  let enc = null, storm = false;
  let late = false;
  if (t.sea) { if (Math.random() < (HOOK.storm(s) + SEA.stormExtra(s.day, t.to)) * (1 - exB(s, 'storm') / 100)) { storm = true; t.left++; } }
  else {
    const value = Object.entries(s.player.cargo).reduce((a, [g, x]) => a + x.q * GOODS[g].base, 0);
    const calm = (s.player.dongji || 0) > s.day ? 0.5 : 1;   // 동지 팥죽: 열흘 동안 덜 만난다
    if (Math.random() < (value > 8000 ? 0.16 : 0.1) * SEA.ambushMult(s.day, t.to) * calm) enc = travelEncounter(s);
    if (t.left > 0 && Math.random() < SEA.roadDelay(s.day, t.to)) { late = true; t.left++; }   // 비·눈길
  }
  if (t.left <= 0) {
    s.player.city = t.to; s.player.travel = null;
    if (t.from && t.from !== t.to) s.trail = [{ a: t.from, b: t.to, t: Date.now() }, ...(s.trail || [])].filter(x => Date.now() - x.t < 2 * 86400e3).slice(0, 12);   // 친구 흔적: 최근 이틀 지나간 길
    arrivePrices(s, t.to);
    tutorialEvent(s, 'arrive');
    s.player.visited[t.to] = true;
    if (Object.keys(CITIES).every(c => s.player.visited[c])) unlock(s, 'frontier');
    return { arrived: true, encounter: enc?.foes, encTitle: enc?.title, news };
  }
  return { encounter: enc?.foes, encTitle: enc?.title, storm, late, weather: SEA.weatherOf(s.day, t.to), news };
}

// 훈련소에 맡긴 용병 (새 시대)
export const awayIds = s => new Set(s.units.filter(u => u.away).map(u => u.uid));
export function partyUnits(s) { return s.party.map(id => unitById(s, id)).filter(Boolean); }
export function avgLevel(s) { const p = partyUnits(s); return Math.round(p.reduce((t, u) => t + u.lv, 0) / p.length); }

// 지금 있는 곳의 지역: 이동 중이면 도착할 도시의 나라, 뱃길이면 바다
export function regionOf(s, sea) {
  const t = s.player.travel;
  if (sea ?? t?.sea) return 'sea';
  return CITIES[t ? t.to : s.player.city].owner;
}
// 2026-12-16 적도 앞줄·뒷줄을 갖춰 나온다: 셋 이상이면 앞줄(방패·돌격) 하나·뒷줄(사격·책사·의원) 하나, 넷 이상이면 앞줄 둘은 있게.
// 사냥터 목록에서 모자란 줄의 적을 골라 바꾸고, 목록에 없으면 같은 무리(도적·해적·짐승·요괴)의 흔한 적으로 채운다. 보스·두목·제철 사냥감은 그대로 둔다
const ROW_FILL = { thief: { f: 'bandit', b: 'bandit_bow' }, pirate: { f: 'wako', b: 'wako_gun' }, beast: { f: 'wolf', b: 'python' }, yokai: { f: 'imp', b: 'ghost' } };
const foeFront = id => !!ROLES[roleOf(ENEMIES[id] || UNITS[id])]?.front;
export function rowFix(list, pool, rnd = Math.random) {
  const n = list.length;
  if (n < 3) return list;
  const free = i => { const e = list[i], D = ENEMIES[e.eid]; return !!D && !e.boss && !e.season && !D.boss && !D.chief; };
  const cnt = fr => list.filter(e => foeFront(e.eid || e.tid) === fr).length;
  const fams = {}; for (const e of list) { const f = ENEMIES[e.eid]?.fam; if (f) fams[f] = (fams[f] || 0) + 1; }
  const fam = Object.keys(fams).sort((a, b) => fams[b] - fams[a])[0];
  const need = { true: n >= 4 ? 2 : 1, false: 1 };
  for (const fr of [true, false]) {
    const src0 = [...new Set(pool)].filter(id => ENEMIES[id] && !ENEMIES[id].boss && !ENEMIES[id].chief && foeFront(id) === fr);
    const src = src0.length ? src0 : [ROW_FILL[fam]?.[fr ? 'f' : 'b']].filter(id => ENEMIES[id]);
    if (!src.length) continue;
    for (let i = n - 1; i >= 0 && cnt(fr) < need[fr]; i--) {
      if (!free(i) || foeFront(list[i].eid) === fr || cnt(!fr) <= need[!fr]) continue;
      list[i] = { ...list[i], eid: src[Math.floor(rnd() * src.length)] };
    }
  }
  return list;
}
// 지역의 적 무리. kind: thief / beast / yokai. 넷 이상이면 두목이 섞여 나올 수 있다
// only: 글에서 이름을 댄 적만 (견문 사건, 2026-12-15) · chief: 두목을 꼭 넣기
export function regionFoes(s, kind, n, dl = 0, sea, only, chief) {
  const R = REGION_FOES[regionOf(s, sea)] || REGION_FOES.joseon;
  const lv = shiftLv(avgLevel(s), dl), pool = only?.length ? only : R[kind];
  const list = Array.from({ length: n }, (_, i) => ({ eid: only?.length ? pool[i % pool.length] : pick(pool), lv: shiftLv(lv, ri(-1, 0)) }));
  if (chief || (!only?.length && kind === 'thief' && n >= 4 && Math.random() < CHIEF_CHANCE)) list[0] = { eid: R.chief, lv: shiftLv(lv, 1) };
  return only?.length ? list : rowFix(list, pool);
}
function travelEncounter(s) {
  const n = Math.min(s.party.length + 1, ri(2, 4)), r = Math.random();
  if (r < 0.2) return { foes: regionFoes(s, 'beast', n, -1), title: '맹수 습격' };
  if (r < 0.3) return { foes: regionFoes(s, 'yokai', n, -1), title: '요괴 습격' };
  return { foes: regionFoes(s, 'thief', n, -1), title: '도적 습격' };
}
export const foeName = id => UNITS[id]?.name || ENEMIES[id]?.name || id;

// ---------- 여관, 의원 ----------
export function healCost(s, instant) {
  const missing = partyUnits(s).concat(s.units).filter((u, i, a) => a.indexOf(u) === i)
    .reduce((t, u) => t + (unitStats(s, u).hp - u.hp), 0);
  return missing <= 0 ? 0 : Math.max(10, Math.round(missing * (instant ? 0.6 : 0.15) * tradeScale('heal', tradeLv(s)) * (1 - exB(s, 'heal') / 100)));
}
export function heal(s, instant) {
  let cost = healCost(s, instant);
  if (cost === 0) return '모두 멀쩡합니다';
  // 여관 하루 쉬기는 돈이 모자라도 가진 돈만 내고 쉴 수 있다 (빈털터리로 다친 채 계속 지는 일 막기)
  if (s.player.gold < cost) { if (instant) return '돈이 모자랍니다'; cost = Math.max(0, s.player.gold); }
  s.player.gold -= cost;
  for (const u of s.units) u.hp = unitStats(s, u).hp;
  if (!instant) tick(s);
  return null;
}

// ---------- 주점 ----------
// 출전 일행에 없는 중요한 역할 (방패·의원) — 주점이 한 자리를 그 역할로 채우고, 화면에 추천 표시
export const missingRoles = s => ['grd', 'med'].filter(r => !partyUnits(s).some(u => roleOf(UNITS[u.tid]) === r));
export function refreshTavern(s, c) {
  const C = s.cities[c];
  // v0.35.5: 그 도시를 다스리는 나라의 용병만. 가능하면 서로 다른 병종으로 셋
  const all = TAVERN_POOL[C.owner] || [], own = [...new Set(all.filter(t => UNITS[t]?.nation === C.owner))], pool = own.length ? own : all;
  const lv = hireLevel(s), bag = [...pool].sort(() => Math.random() - .5);
  C.tavern = Array.from({ length: 3 }, (_, i) => ({ tid: i < bag.length ? bag[i] : pick(pool), lv }));
  // 2026-12-15: 출전 일행에 방패·의원이 없으면 세 자리 중 하나는 그 역할로 (그 나라에 있을 때)
  const miss = missingRoles(s).filter(r => pool.some(t => roleOf(UNITS[t]) === r));
  if (miss.length && !C.tavern.some(o => miss.includes(roleOf(UNITS[o.tid])))) {
    const r = pick(miss), t = pick(pool.filter(t => roleOf(UNITS[t]) === r));
    if (t) C.tavern[Math.floor(Math.random() * C.tavern.length)] = { tid: t, lv };
  }
  for (const [h, hc] of Object.entries(HERO_SPAWN)) {
    const nat = UNITS[h].nation;
    if (hc === c && C.owner === nat && rankOf(s, nat) >= 1 && !s.units.some(u => u.tid === h) && Math.random() < 0.5)
      C.tavern.push({ tid: h, lv: hireLevel(s) });
  }
  // 떠돌이 장수 (새 게임 첫 주점에는 나오지 않음)
  const free = WANDERERS.filter(t => !s.units.some(u => u.tid === t) && !Object.values(s.cities).some(x => x !== C && (x.tavern || []).some(o => o.tid === t)));
  if (s.units.length && free.length && Math.max(...s.units.map(u => u.lv)) >= WANDER_MIN_LV && Math.random() < WANDER_CHANCE) {
    const home = free.filter(t => UNITS[t].nation === C.owner);   // 떠돌이 장수도 그 나라 사람만
    if (home.length) C.tavern.push({ tid: pick(home), lv: hireLevel(s), wander: true });
  }
  C.tavernDay = s.day;
}
export function hirePrice(o, s) { return Math.round((UNITS[o.tid].price || 400 + Math.round(v1Lv(o.lv)) * 60) * (o.wander ? WANDER_PRICE_X : 1) * (1 - (s ? perkVal(s, 'charm') : 0) / 100)); }
export function hire(s, idx) {
  const C = s.cities[s.player.city], o = C.tavern[idx];
  if (!o) return '이미 떠났습니다';
  if (s.units.length >= rosterCap(s)) return `용병은 ${rosterCap(s)}명까지 거느릴 수 있습니다 (관직이 오르면 늘어남)`;
  const p = hirePrice(o, s);
  if (s.player.gold < p) return '돈이 모자랍니다';
  s.player.gold -= p;
  const u = addUnit(s, o.tid, o.lv);
  C.tavern.splice(idx, 1);
  if (s.party.length < partyCap(s)) { s.party.push(u.uid); fixRows(s); }
  if (s.units.length - 1 >= 5) unlock(s, 'hire5');
  if (UNITS[o.tid].rarity === 3) unlock(s, 'hero');
  tutorialEvent(s, 'hire');
  return null;
}

// 소문: 아직 모르는 미래 정보 하나를 알려 준다
export function rumorCost(s) { return Math.round(100 * costScale(gLv(s)) * (1 - exB(s, 'rumor') / 100)); }
// 소문통: 도시마다 하루 한 번 공짜
export const freeRumorHere = s => !!perkVal(s, 'ears') && s.player.freeRumor?.[s.player.city] !== s.day;
export function buyRumor(s, free = false) {
  if (!free) {
    if (s.player.gold < rumorCost(s)) return { err: '돈이 모자랍니다' };
    s.player.gold -= rumorCost(s);
  }
  const ev = s.events.find(e => !e.known && e.start > s.day);
  if (ev) { ev.known = true; return { text: `${ev.start - s.day}일쯤 뒤에 ${ev.text}고 하더이다.` }; }
  const si = s.sightings.find(x => !x.known);
  if (si) { si.known = true; return { text: `${HUNTS[si.hunt].name}에 ${foeName(si.boss)}${josa(foeName(si.boss), '이', '가')} 나타났다는구려. ${si.until - s.day}일 안에 가 보시오.` }; }
  const pw = s.plannedWar;
  if (pw && !pw.known) { pw.known = true; return { text: `${fname(pw.att)}${josa(fname(pw.att), '이', '가')} ${CITIES[pw.city].name}${josa(CITIES[pw.city].name, "을", "를")} 노리고 군사를 모으고 있다오. ${Math.max(1, pw.day - s.day)}일 안에 전쟁이 날 게요.` }; }
  const act = s.events.find(e => !e.known && e.start <= s.day && s.day < e.end);
  if (act) { act.known = true; return { text: `요즘 ${act.text}더군요.` }; }
  // 그 밖: 지금 가장 이문이 큰 길
  let best = null;
  for (const c in CITIES) for (const d in CITIES) if (c !== d) for (const g in GOODS) {
    const m = priceAt(s, d, g) - priceAt(s, c, g);
    if (!best || m > best.m) best = { c, d, g, m };
  }
  return { text: `${CITIES[best.c].name}에서 ${GOODS[best.g].name}${josa(GOODS[best.g].name, '을', '를')} 사서 ${CITIES[best.d].name}에 팔면 남는다는 얘기가 돌더군요.` };
}

// ---------- 세계 진행 (하루) ----------
export function tick(s) {
  broke(s);   // 이스터에그: 0냥으로 하루를 넘기면 국밥
  s.day++;
  const before = s.news.length;
  // 시세 흐름
  for (const c in CITIES) {
    const C = s.cities[c];
    for (const g in GOODS) {
      const T = targetStock(c, g) * (C.scarUntil > s.day && PRICE_MULT[c][g] < 1 ? 0.45 : 1);
      C.stock[g] = Math.max(2, C.stock[g] + (T - C.stock[g]) * 0.07 + rnd(-2.5, 2.5));
    }
  }
  // 시장 사건
  for (const e of s.events) if (e.start === s.day) log(s, `[소식] ${e.text}.`);
  s.events = s.events.filter(e => e.end > s.day);
  refreshKnown(s);
  if (s.events.length < 6 && Math.random() < 0.055) scheduleEvent(s);   // 2026-12-15 사건이 두 배 길어져 생기는 빈도 0.08→0.055 (동시에 열린 사건 수가 크게 늘지 않게)
  // 대박 기회 (v0.21): 보름~스무날마다 한 번, 미리 알려 주는 짧고 큰 시세 사건
  s.jpNext ??= s.day + ri(6, 12);
  if (s.day >= s.jpNext) { scheduleJackpot(s); s.jpNext = s.day + ri(14, 22); }
  // 요괴 출현
  s.sightings = s.sightings.filter(x => x.until > s.day);
  if (!s.sightings.length && Math.random() < 0.015) {
    const h = pick(Object.keys(HUNTS));
    s.sightings.push({ hunt: h, boss: HUNTS[h].boss, until: s.day + 20, known: false });
  }
  rivalsTick(s);
  warTick(s);
  for (const f of DAILY) f(s);
  if (s.day - Math.min(...Object.values(s.cities).map(c => c.tavernDay)) >= 10) for (const c in CITIES) if (s.day - s.cities[c].tavernDay >= 10) refreshTavern(s, c);
  if (s.day % 30 === 0) {
    const w = monthlyWage(s);
    if (w > 0) {
      if (s.player.gold >= w) { s.player.gold -= w; log(s, `용병 급료 ${w.toLocaleString()}냥을 치렀다.`); }
      else { log(s, `급료 ${w.toLocaleString()}냥 중 ${s.player.gold.toLocaleString()}냥만 치렀다. 용병들이 투덜댄다.`); s.player.gold = 0; }
    }
    for (const f in s.player.standing) if (s.player.standing[f] < 0) s.player.standing[f]++;
  }
  checkAchievements(s);
  return s.news.slice(0, s.news.length - before);
}

export const JACKPOT = { boom: 3.2, sale: 0.35 };
export function scheduleJackpot(s) {
  const here = s.player.city, cs = Object.keys(CITIES).filter(c => c !== here);
  const sale = Math.random() < 0.4, c = pick(cs);
  // 대박: 그 도시에서 원래 귀한 물건이 품귀 → 값이 세 배 넘게 / 헐값: 흔한 물건이 넘쳐 1/3 값
  const pool = Object.keys(GOODS).filter(g => sale ? PRICE_MULT[c][g] < 1.1 : PRICE_MULT[c][g] >= 1);
  const g = pick(pool); if (!g) return;
  const start = s.day + ri(7, 12), end = start + ri(8, 12), C = CITIES[c].name, G = GOODS[g].name;   // 2026-12-15: 예고 4~7→7~12일, 기간 4~6→8~12일 (이동 중앙 13일)
  const text = sale ? `${C}에 ${G} 헐값 매물이 쏟아진다` : `${C}에 ${G} 품귀, 값이 세 배로 뛴다`;
  s.events = s.events.filter(e => !(e.city === c && e.goods[g]));
  s.events.push({ city: c, goods: { [g]: sale ? JACKPOT.sale : JACKPOT.boom }, start, end, text, known: true, jp: sale ? 'sale' : 'boom' });
  log(s, `[대박 기회] ${text} — ${start - s.day}일 뒤부터 ${end - start}일 동안.`);
}
export const jackpots = s => s.events.filter(e => e.jp && e.end > s.day);

function scheduleEvent(s) {
  const c = pick(Object.keys(CITIES));
  const start = s.day + ri(5, 12), end = start + ri(25, 45);   // 2026-12-15: 12~25일 → 25~45일 (도시 사이 이동 중앙 13일, 갔다 오면 26일)
  if (Math.random() < 0.18) {
    s.events.push({ city: c, goods: DISASTER.goods, start, end, text: DISASTER.text(CITIES[c].name), known: false, fade: true });
    return;
  }
  const E = pick(MARKET_EVENTS);
  const goods = Object.keys(GOODS).filter(g => E.kind === 'glut' ? PRICE_MULT[c][g] >= 1 : PRICE_MULT[c][g] >= 0.9);
  const g = pick(goods);
  if (s.events.some(e => e.city === c && e.goods[g])) return;
  s.events.push({ city: c, goods: { [g]: E.mult }, start, end, text: E.text(CITIES[c].name, GOODS[g].name), known: false, fade: true });
}

function rivalsTick(s) {
  for (const r of s.rivals) {
    const R = RIVALS.find(x => x.id === r.id);
    r.gold -= Math.round(Math.max(0, r.gold - 5000) * 0.008); // 상단 유지비: 클수록 많이 든다
    if (r.travel) {
      if (s.day < r.travel.arrive) continue;
      r.city = r.travel.to; r.travel = null;
      for (const [g, q] of Object.entries(r.cargo)) {
        for (let i = 0; i < q; i++) { r.gold += Math.round(priceAt(s, r.city, g) * 0.95); s.cities[r.city].stock[g] += 1; }
      }
      r.cargo = {};
      continue;
    }
    // 다음 장사 계획
    let best = null;
    for (const n of neighbors(r.city)) for (const g in GOODS) {
      if (hasMonopoly(s, r.city, g)) continue;
      const buyP = priceAt(s, r.city, g), sellP = priceAt(s, n.to, g);
      let score = (sellP - buyP) / n.days;
      if (R.style === 'opportunist' && WAR_BOOM[g]) score *= 1.5;
      if (R.style === 'careful' && n.sea) score *= 0.7;
      if (!best || score > best.score) best = { n, g, score, buyP };
    }
    const frac = R.style === 'hoard' ? 0.7 : R.style === 'careful' ? 0.35 : 0.5;
    const capQ = R.style === 'hoard' ? 70 : 40;
    const q = best && best.score > 0 ? Math.min(capQ, Math.floor(r.gold * frac / best.buyP), Math.floor(s.cities[r.city].stock[best.g] * 0.5)) : 0;
    const dest = best ? best.n : pick(neighbors(r.city));
    if (q > 0) {
      for (let i = 0; i < q; i++) { r.gold -= priceAt(s, r.city, best.g); s.cities[r.city].stock[best.g] -= 1; }
      r.cargo[best.g] = q;
    }
    r.travel = { to: dest.to, arrive: s.day + dest.days + ri(0, 1) };
  }
}

// ---------- 전쟁 ----------
export function factionPower(s, f) {
  return FACTIONS[f].basePower + 40 * Object.values(s.cities).filter(c => c.owner === f).length;
}
const relKey = (a, b) => [a, b].sort().join('-');

function warTick(s) {
  const pw = s.plannedWar;
  if (pw && s.day >= pw.day) {
    s.plannedWar = null;
    if (s.cities[pw.city].owner === pw.def && !s.wars.length) {
      s.wars.push({ id: s.nextId++, att: pw.att, def: pw.def, city: pw.city, progress: 0, start: s.day, side: null, warMerit: 0, siegeDone: false });
      log(s, `[전쟁] ${fname(pw.att)}${josa(fname(pw.att), '이', '가')} ${fname(pw.def)}의 ${CITIES[pw.city].name}${josa(CITIES[pw.city].name, '을', '를')} 침공했다! 무기·화약·쌀값이 들썩인다.`);
    }
  }
  for (const w of s.wars) {
    w.progress += (factionPower(s, w.att) - factionPower(s, w.def)) / 45 + 0.4 + rnd(-4, 4);
    if (w.progress >= 100) endWar(s, w, 'att');
    else if (w.progress <= -100) endWar(s, w, 'def');
    else if (s.day - w.start > 90) endWar(s, w, 'truce');
  }
  s.wars = s.wars.filter(w => !w.over);
  for (const c in s.cities) if (s.cities[c].spoil && s.cities[c].spoil.until < s.day) s.cities[c].spoil = null;
  if (s.day % 30 === 0) for (const k in s.relations) {   // 시간이 지나면 원래 사이로 조금씩 돌아간다
    const base = BASE_REL[k] ?? BASE_REL[k.split('-').reverse().join('-')] ?? 0;
    s.relations[k] += (base - s.relations[k]) * 0.06;
  }
  if (s.day % 30 === 15 && !s.plannedWar && !s.wars.length) planWar(s);
}

function planWar(s) {
  const pairs = Object.entries(s.relations).map(([k, v]) => ({ k, v })).filter(p => p.v < 20 && p.k.split('-').every(f => !FACTIONS[f].neutral));
  if (!pairs.length) return;
  const p = pick(pairs);
  if (Math.random() > (p.v < 0 ? 0.6 : 0.15)) return;
  let [a, b] = p.k.split('-');
  if (Math.random() < 0.5) [a, b] = [b, a];
  const ownA = Object.keys(CITIES).filter(c => s.cities[c].owner === a);
  const ownB = Object.keys(CITIES).filter(c => s.cities[c].owner === b);
  if (!ownA.length || ownB.length < 2) return;
  const targets = ownB.filter(c => neighbors(c).some(n => s.cities[n.to].owner === a));
  if (!targets.length) return;
  s.plannedWar = { att: a, def: b, city: pick(targets), day: s.day + ri(8, 16), known: false };
}

function endWar(s, w, result) {
  w.over = true;
  s.relations[relKey(w.att, w.def)] -= 10;
  const cn = CITIES[w.city].name, C = s.cities[w.city], until = s.day + WAR_SPOIL.days, pct = `${WAR_SPOIL.tax * 100}%p`;
  // 2026-12-16 도시 주인은 바뀌지 않는다. 이긴 나라가 그 도시에서 교역 특혜를 얻는다
  if (result === 'att') {
    C.scarUntil = until; C.spoil = { f: w.att, until, tribute: true };
    log(s, `[전쟁] ${fname(w.att)}${josa(fname(w.att), '이', '가')} ${cn}에서 이겼다. 약탈로 ${WAR_SPOIL.days}일 동안 특산품이 덜 나고, ${fname(w.def)}${josa(fname(w.def), '은', '는')} 조공으로 ${fname(w.att)} 관직이 있는 상인의 ${cn} 세금을 ${pct} 깎아 준다.`);
  } else if (result === 'def') {
    C.spoil = { f: w.def, until };
    log(s, `[전쟁] ${fname(w.def)}${josa(fname(w.def), '이', '가')} ${cn}에서 ${fname(w.att)}${josa(fname(w.att), '을', '를')} 물리쳤다. ${WAR_SPOIL.days}일 동안 ${fname(w.def)} 관직이 있는 상인의 ${cn} 세금이 ${pct} 준다.`);
  } else log(s, `[전쟁] ${cn}의 싸움이 지루하게 이어지다 휴전으로 끝났다.`);
  if (w.side) {
    const mine = w.side === 'att' ? w.att : w.def;
    const won = (result === 'att' && w.side === 'att') || (result === 'def' && w.side === 'def');
    if (won) {
      s.player.merit[mine] += 40; s.player.gold += 2000;
      const bx = WAR_SPOIL.box.find(([m]) => (w.warMerit || 0) >= m)[1], out = {};
      openBox(s, bx, out, { src: '승전 상자' });
      (s.warBonus ??= {})[w.city] = until;
      log(s, `${fname(mine)}에서 승전 포상으로 2,000냥과 공적, ${BOX[bx].name}를 내렸다. 공신으로 ${cn}에서 ${WAR_SPOIL.days}일 동안 세금을 내지 않는다.`);
    }
  }
}

export function warOf(s, f) { return s.wars.find(w => w.att === f || w.def === f); }

export function joinWar(s, w, faction) {
  if (w.side) return '이미 참전했습니다';
  w.side = w.att === faction ? 'att' : 'def'; markRank(s, faction, 'war');
  const enemy = w.side === 'att' ? w.def : w.att;
  s.player.standing[enemy] = Math.min(s.player.standing[enemy], -20);
  log(s, `${fname(faction)} 편에 서서 참전했다. ${fname(enemy)}의 도시에서는 세금이 무거워진다.`);
  return null;
}
export const mySide = w => w.side === 'att' ? w.att : w.def;
export const enemySide = w => w.side === 'att' ? w.def : w.att;

export function warContribute(s, w, amount, merit) {
  const sign = w.side === 'att' ? 1 : -1;
  w.progress = clamp(w.progress + sign * amount, -99, 99);
  s.player.merit[mySide(w)] += merit; w.warMerit += merit;
  unlock(s, 'war');
  if (rankOf(s, mySide(w)) >= 2) unlock(s, 'rank2');
}

export function warSquad(s, w, siege) {
  const foe = enemySide(w);
  const lv = shiftLv(avgLevel(s), siege ? 3 : 1);
  const pool = TAVERN_POOL[foe];
  const list = Array.from({ length: siege ? 3 : ri(3, 4) }, () => ({ tid: pick(pool), lv }));
  if (siege) list.unshift({ general: foe, lv: shiftLv(lv, 2) });
  return list;
}

// ---------- 사냥 ----------
export function huntParty(s, h, boss) {
  const H = HUNTS[h], st = s.hunts[h];
  const mult = (H.mult || 1) * hardAt('hunt', H.lv);
  const bm = (H.bmult || H.mult || 1) * hardAt('boss', H.lv);
  if (boss) return tierFix(rowFix([{ eid: H.boss, boss: true, lv: H.bossLv, mult: bm }, { eid: H.foes[0], lv: shiftLv(H.bossLv, -3), mult: bm }, { eid: H.foes[1], lv: shiftLv(H.bossLv, -3), mult: bm }], H.foes), H.lv);
  // 초반(주인공 Lv10 아래): 단계가 오를 때 레벨과 마릿수가 한꺼번에 뛰어 1단계 53%·2단계 0%로 꺾이던 것을 누그러뜨린다.
  // 적 레벨은 주인공 레벨+단계를 넘지 않고(명·일본 시작 사냥터가 Lv7이라 Lv1이 지던 것), 마릿수는 두 단계마다 하나씩
  const hl = s.units.find(isHero)?.lv || 1, early = hl < 10;
  const lv = early ? Math.min(shiftLv(H.lv, st.stage * 2), Math.max(1, hl - 1 + st.stage)) : shiftLv(H.lv, st.stage * 2);
  const list = Array.from({ length: Math.min(5, 3 + (early ? st.stage >> 1 : st.stage)) }, () => ({ eid: pick(H.foes), lv: shiftLv(lv, ri(-1, 1)), mult }));
  if (H.chief && st.stage >= 1 && Math.random() < 0.35) list[0] = { eid: H.chief, lv: shiftLv(lv, 1), mult };
  // 제철 사냥감: 네 번에 한 번 무리 끝에 섞인다 (돈 +25%)
  if (Math.random() < 0.25) { const sf = SEA.SEASON_FOES[SEA.seasonOf(s.day)].eids, e = pick(sf); if (ENEMIES[e] && !ENEMIES[e].boss) list[list.length - 1] = { eid: e, lv: shiftLv(lv, 1), mult, season: true }; }
  return tierFix(rowFix(list, H.foes), H.lv);
}
// 2026-12-16 사냥 적 세기는 HARD.hunt·boss 곡선 하나로 정한다: 다른 전투에 쓰는 「전직 따라잡기」(foeTier)는 사냥터 레벨 몫을 빼고,
// 단계·두목으로 적 레벨이 사냥터보다 높을 때의 차이만 남긴다 (ft = foeTier(적 레벨) ÷ foeTier(사냥터 레벨))
const tierFix = (list, lv) => { const t0 = foeTier(lv); return list.map(e => ({ ...e, ft: foeTier(e.lv) / t0 })); };
export function bossAvailable(s, h) {
  return s.hunts[h].stage >= HUNT_STAGES || s.sightings.some(x => x.hunt === h && x.known);
}

// 전투 결과 처리. ctx: {kind:'road'|'hunt'|'boss'|'war'|'siege', hunt, war}
const NO_LOSS = { trial: 1, mtrial: 1, tower: 1, weekly: 1, big: 1, dungeon: 1 };   // 져도 돈을 잃지 않는 싸움
const NO_TICK = { tower: 1, auto: 1, big: 1, dungeon: 1 };               // 한 번에 하루가 지나지 않는 싸움 (따로 하루를 센다)
// ---------- 장비 얻기 (v0.18) ----------
// 자동 분해 등급 이하(명품 제외)는 바로 재료로. 가방이 차도 재료로 바꾼다.
export function gainItem(s, it, out, src) {
  // v0.37 알아서 입히기가 켜져 있으면, 더 세지는 장수에게 먼저 끼운다 (자동 분해보다 먼저)
  const wore = HOOK.autoWear?.(s, it);
  if (wore) {
    if (it.uq) (s.player.uqSeen ??= {})[it.uq] = 1;
    s.player.itemsGot = (s.player.itemsGot || 0) + 1;
    if (out) (out.items ??= []).push({ it, how: 'worn', src, who: unitName(s, wore) });
    return 'worn';
  }
  const keep = it.uq || gradeOf(it) > (s.player.autoSalv ?? -1);
  let how = 'bag';
  if (!keep || !toBag(s, it)) {
    how = keep ? 'full' : 'salv';
    for (const [k, n] of Object.entries(salvageOf(it))) if (n) s.player.mats[k] = (s.player.mats[k] || 0) + n;
  }
  if (it.uq) (s.player.uqSeen ??= {})[it.uq] = 1;
  s.player.itemsGot = (s.player.itemsGot || 0) + 1;
  if (out) (out.items ??= []).push({ it, how, src });
  return how;
}
export const partyRoles = s => partyUnits(s).map(u => roleOf(UNITS[u.tid]));
export const gearLv = s => Math.max(1, ...partyUnits(s).map(u => u.lv));
// 상자는 받는 즉시 열린다
export function openBox(s, n, out, { ilv, nat, uqFrom, src } = {}) {
  const B = BOX[n] || BOX[1];
  const it = rollItem({ w: B.w, ilv: ilv ?? gearLv(s), roles: partyRoles(s), nat: nat ?? pick(['joseon', 'ming', 'japan', '_']), uqFrom, uqChance: B.uq || 0 });
  gainItem(s, it, out, src || B.name);
  return it;
}
const DROP_KIND = { road: 'field', hunt: 'field', big: 'field', war: 'war', siege: 'war' };
function battleDrops(s, ctx, enemies, out, kind) {
  kind ??= DROP_KIND[ctx.kind];
  const D = DROP[kind]; if (!D) return;
  const chiefs = enemies.filter(e => { const d = enemyDef(e); return d?.chief || d?.boss; }).length;
  if (Math.random() >= (D.chance + (D.per || 0) * chiefs) * evMul('drop')) return;
  const top = enemies.reduce((a, e) => (e.lv || 0) > (a?.lv || 0) ? e : a, null);
  const ilv = Math.max(1, Math.min(MAX_LEVEL, top?.lv || gearLv(s)));
  const n = enemyDef(top || {})?.nation;
  const nat = n ? natOf(n) : pick(['joseon', 'ming', 'japan', '_']);
  const it = rollItem({ w: D.w, ilv, roles: partyRoles(s), nat, uqFrom: kind === 'boss' ? ctx.bossId : null, uqChance: D.uq || 0 });
  gainItem(s, it, out, '전리품');
}

// 경험치를 주고, 레벨이 오르면 연출용 기록(오른 능력치·다음 목표)을 돌려준다 (v0.20, 협동 사냥에서도 씀)
export function expUp(s, u, n) {
  const b4 = unitStats(s, u), from = u.lv;
  if (!gainExp(s, u, Math.round(n * (1 + b4.exp))).length) return null;
  const af = unitStats(s, u), nx = nextStep(s, u);
  u.hp = Math.max(u.hp, Math.round(af.hp * 0.5));
  return { uid: u.uid, tid: u.tid, name: unitName(s, u), from, lv: u.lv, hero: isHero(u),
    gain: { hp: af.hp - b4.hp, atk: af.atk - b4.atk, def: af.def - b4.def, spd: Math.round((af.spd - b4.spd) * 10) / 10 },
    next: nx ? (nx.ready ? `${nx.to} 할 수 있다!` : `Lv${nx.lv}에 ${nx.to}`) : null, ready: !!(nx?.ready && from < nx.lv) ? nx.to : null };
}
// 2026-12-15 최고 관직이 Lv200까지 안 닿던 것: 사냥터 레벨이 높을수록 공적을 더 (레벨 ÷ per, 최소 1)
export const HUNT_MERIT = { per: 20 };
export const huntMerit = h => Math.max(1, Math.round((HUNTS[h]?.lv || 1) / HUNT_MERIT.per));
export const HUNT_EASE = { loss: 3, wins: 10, drop: 8 };   // 연패 안내: 몇 번 지면, 몇 번 이길 때까지, 몇 레벨 낮은 곳
export function resolveBattle(s, ctx, won, enemies, survivors) {
  const out = { won, exp: 0, gold: 0, ups: [], seal: null, lost: 0 };
  for (const f of survivors) { const u = unitById(s, f.uid); if (u) u.hp = Math.max(1, Math.round(f.hp)); }
  const lvSum = enemies.reduce((t, e) => t + toOldLv(e.lv) * (e.boss || e.general ? 4 : ENEMIES[e.eid]?.chief ? 2 : e.spawn ? 0.5 : 1), 0);
  if (!won) {
    // 지면 가진 돈의 10%를 잃되, 이 싸움을 이겼을 때 받을 돈까지만 (부자가 한 번 져서 사냥 수백 판 벌이를 날리지 않게. 반 넘게 이기면 남는다)
    out.lost = NO_LOSS[ctx.kind] ? 0 : Math.round(Math.min(Math.max(0, s.player.gold) * 0.1, lvSum * (ctx.kind === 'road' ? 18 : 12) * DIFF.gold * tradeScale('hunt', tradeLv(s))));
    // 사냥터에서 지면 단계가 하나 내려간다 (너무 높아진 단계에 갇혀 계속 지지 않게)
    if (ctx.kind === 'hunt' && s.hunts[ctx.hunt]?.stage > 0) { s.hunts[ctx.hunt].stage--; out.stageDown = true; }
    // 2026-12-15 사냥터에서 연달아 3번 지면 「가기」가 당분간(10번 이길 때까지) 낮은 사냥터를 짚고 대장간을 알려 준다
    if (ctx.kind === 'hunt') {
      s.player.huntLoss = (s.player.huntLoss || 0) + 1;
      if (s.player.huntLoss >= HUNT_EASE.loss && !(s.player.huntEase > 0)) {
        s.player.huntEase = HUNT_EASE.wins; s.player.huntLoss = 0;
        (out.notes ??= []).push('연달아 졌다. 당분간 「가기」가 더 낮은 사냥터를 짚는다. 대장간에서 장비를 만들고 강화하면 다시 올라설 수 있다.');
      }
    }
    s.player.gold -= out.lost;
    for (const u of partyUnits(s)) u.hp = Math.max(1, Math.round(unitStats(s, u).hp * 0.15));
    if (!NO_TICK[ctx.kind]) tick(s);
    return out;
  }
  // 적 도감
  const bk = () => Object.keys(s.bestiary).filter(k => ENEMIES[k] && !ENEMIES[k].fb).length, BEAST_N = Object.keys(ENEMIES).filter(k => !ENEMIES[k].fb).length;   // 들판 우두머리(fb)는 도감 수에 안 센다
  const known = bk();
  for (const e of enemies) if (ENEMIES[e.eid]) s.bestiary[e.eid] = (s.bestiary[e.eid] || 0) + 1;
  const seen = bk();
  if (seen > known) (out.notes ??= []).push(`적 도감에 ${seen - known}종이 새로 올랐다. (${seen}/${BEAST_N})`);
  if (seen >= 20) unlock(s, 'beast20');
  if (seen >= BEAST_N) unlock(s, 'beast_all');
  const seasonal = enemies.some(e => e.season);
  out.exp = Math.round(lvSum * 4 * evMul('exp'));
  const bon = out.exp ? expBonus(s, ctx.coop || guestOn(s)) : [];
  if (bon.length) {
    out.exp = Math.round(out.exp * (1 + bon.reduce((a, b) => a + b.add, 0)));
    out.bonus = bon.map(b => b.name);
    if (bon.some(b => b.k === 'rest')) s.player.rest.pool--;
  }
  out.gold = Math.round(lvSum * (ctx.kind === 'road' ? 18 : 12) * DIFF.gold * tradeScale('hunt', tradeLv(s)) * (ctx.kind === 'tower' || ctx.kind === 'wtower' ? tradeScale('tower', tradeLv(s)) : 1) * (seasonal ? 1.25 : 1) * evMul('gold'));
  if (seasonal && won) (out.notes ??= []).push(`제철 사냥감을 잡았다! 돈 +25%`);
  s.player.gold += out.gold;
  for (const u of partyUnits(s)) { const up = expUp(s, u, out.exp); if (up) out.ups.push(up); }
  // 대기 중인 용병도 출전 용병의 10%만큼 경험치를 얻는다 (뒤처진 용병은 훈련소에 맡긴다)
  if (out.exp) for (const u of s.units) if (!s.party.includes(u.uid)) {
    const ups = gainExp(s, u, Math.round(out.exp * BENCH_EXP * (1 + unitStats(s, u).exp)));
    if (ups.length) out.ups.push({ name: unitName(s, u), lv: u.lv, bench: true });
  }
  out.mats = {};
  const reTower = ctx.kind === 'tower' && s.tower && s.tower.cur + 1 <= (s.tower.best || 0);   // 이미 넘은 탑 층은 영석 없음 (다시 오르기로 쌓이던 것)
  for (const e of enemies) {
    const D = enemyDef(e);
    let m = D.drop || (e.tid || e.general ? 'iron' : null), n = 0;
    // 2026-12-15 영석이 Lv200에 2,000개 넘게 남던 것: 영석은 보스 2·두목 1·잡몹 10%로 (쇠는 그대로)
    if (D.boss && UNITS[e.eid]) { m = 'spirit'; n = 2; }
    else if (D.boss || D.chief) n = m === 'spirit' ? (D.boss ? 2 : 1) : D.boss ? 3 : 2;
    else if (m && Math.random() < (m === 'spirit' ? 0.1 : 0.5)) n = 1;
    if (reTower && m === 'spirit') n = 0;
    if (m && n) { s.player.mats[m] = (s.player.mats[m] || 0) + n; out.mats[m] = (out.mats[m] || 0) + n; }
  }
  if (ctx.kind === 'hunt') { const st = s.hunts[ctx.hunt]; st.stage = Math.min(HUNT_STAGES, st.stage + 1);
    s.player.huntLoss = 0; if (s.player.huntEase > 0 && !--s.player.huntEase) (out.notes ??= []).push('일행이 다시 손에 익었다. 「가기」가 맞는 사냥터를 다시 짚는다.');
    // 2026-12-15 진행 막힘: 평소 사냥도 그 나라 관아에 공적 +1 (보스·의뢰·전쟁만으로는 관직 목표에서 수십 일 멈추던 것)
    const f = CITIES[HUNTS[ctx.hunt]?.city]?.owner; if (f) { const mm = huntMerit(ctx.hunt); s.player.merit[f] = (s.player.merit[f] || 0) + mm; out.merit = (out.merit || 0) + mm; } }
  if (ctx.kind === 'boss') {
    const st = s.hunts[ctx.hunt], bossId = HUNTS[ctx.hunt].boss;
    if (!UNITS[bossId]) {   // 산채 두령: 현상금과 공적
      const B = ENEMIES[bossId], f = CITIES[HUNTS[ctx.hunt].city].owner;
      const bty = bountyOf(s, B.bounty);
      s.player.gold += bty; out.gold += bty;
      const fld = !!HUNTS[ctx.hunt].field, mr = fld ? 10 : 25;   // 들판 우두머리는 공적이 적다
      s.player.merit[f] = (s.player.merit[f] || 0) + mr; out.merit = mr;
      (out.notes ??= []).push(`${B.name}${josa(B.name, '을', '를')} 잡아 현상금 ${bty.toLocaleString()}냥을 받았다. ${fname(f)} 관아에 공적 +${mr}.`);
      const ck = pick(Object.keys(CHARMS).filter(k => !CHARMS[k].legend));
      if (Math.random() < (fld ? 0.25 : 0.5) && getGear(s, { slot: 'r', kind: ck, plus: 1 })) out.notes.push(`${fld ? '우두머리 굴' : '산채 창고'}에서 「${CHARMS[ck].name} +1」을 찾았다.`);
      battleDrops(s, ctx, enemies, out, 'den');
      st.beaten = true; st.stage = 0;
      s.sightings = s.sightings.filter(x => x.hunt !== ctx.hunt);
      if (Object.keys(HUNTS).filter(h => HUNTS[h].den).every(h => s.hunts[h].beaten)) unlock(s, 'den3');
      tutorialEvent(s, 'win'); tick(s);
      return out;
    }
    const owned = s.units.some(u => u.tid === bossId) || s.player.seals.includes(bossId);
    if (!owned && Math.random() < SEAL_CHANCE) { s.player.seals.push(bossId); out.seal = bossId; }
    else if (!owned) { const g = Math.round((1000 + toOldLv(HUNTS[ctx.hunt].bossLv) * 50) / 100) * 100; s.player.gold += g; out.gold += g; (out.notes ??= []).push(`${ENEMIES[bossId]?.name || UNITS[bossId]?.name}${josa(ENEMIES[bossId]?.name || UNITS[bossId]?.name || '', '이', '가')} 봉인을 뿌리치고 달아났다. 봉인석은 얻지 못했다. (흘린 재물 ${g.toLocaleString()}냥)`); }
    else { const g = Math.max(3000, Math.round((1000 + toOldLv(HUNTS[ctx.hunt].bossLv) * 100) / 100) * 100); s.player.gold += g; out.gold += g; (out.notes ??= []).push(`이미 거느린 우두머리라 대신 ${g.toLocaleString()}냥을 받았다.`); }
    const ck = Object.keys(CHARMS).find(k => CHARMS[k].legend === bossId);
    const have = ck && (s.player.bag.some(i => i.kind === ck) || s.units.some(x => x.eq?.r?.kind === ck));
    if (ck && !have && Math.random() < LEGEND_CHARM_DROP && getGear(s, { slot: 'r', kind: ck, plus: 0 })) {
      out.charm = ck; (out.notes ??= []).push(`전설 장신구 「${CHARMS[ck].name}」을 얻었다! 대장간에서 용병에게 달아 주자.`);
    }
    battleDrops(s, { ...ctx, bossId }, enemies, out, 'boss');
    st.beaten = true; st.stage = 0;
    s.sightings = s.sightings.filter(x => x.hunt !== ctx.hunt);
  }
  if (ctx.kind === 'war') { warContribute(s, ctx.war, 9, 12); out.merit = 12; }
  if (ctx.kind === 'mtrial') {
    const u = unitById(s, ctx.uid);
    if (u) { u.mtrial = true; (out.notes ??= []).push(`자기 그림자를 이겨 냈다! 이제 ${unitName(s, u)}은(는) 신화로 오를 수 있다. (용린 ${MYTH.mats.dragon}개·${MYTH.cost.toLocaleString()}냥)`); }
  }
  if (ctx.kind === 'trial') {
    const u = unitById(s, ctx.uid);
    if (u) { u.trial = true; (out.notes ??= []).push(`「${TRIALS[u.tid].title}」${josa(TRIALS[u.tid].title, "을", "를")} 이겨 냈다! 이제 ${LEGEND_FORM[u.tid].name}(으)로 전직할 수 있다.`); }
  }
  if (ctx.kind === 'siege') { warContribute(s, ctx.war, 35, 40); ctx.war.siegeDone = true; out.merit = 40; markRank(s, mySide(ctx.war), 'siege'); }
  if (ctx.kind !== 'boss') battleDrops(s, ctx, enemies, out);
  tutorialEvent(s, 'win');
  if (ctx.kind !== 'road' && !NO_TICK[ctx.kind]) tick(s);
  return out;
}

// 새 시대: 전설 요괴의 봉인석은 보스를 잡을 때마다 1% 확률로만 나온다 (거느리지 않은 요괴일 때)
export const SEAL_CHANCE = 0.01;
export function unseal(s, bossId) {
  if (!s.player.seals.includes(bossId)) return '봉인석이 없습니다';
  if (s.units.length >= rosterCap(s)) return '용병 자리가 없습니다';
  if (s.player.gold < UNSEAL_COST) return '해봉 비용이 모자랍니다';
  if ((s.player.mats.spirit || 0) < UNSEAL_SPIRIT) return `영석이 모자랍니다 (${UNSEAL_SPIRIT}개 필요)`;
  s.player.gold -= UNSEAL_COST; s.player.mats.spirit -= UNSEAL_SPIRIT;
  s.player.seals = s.player.seals.filter(x => x !== bossId);
  const u = addUnit(s, bossId, clamp(avgLevel(s), toNewLv(10), MAX_LEVEL));
  if (s.party.length < partyCap(s)) { s.party.push(u.uid); fixRows(s); }
  unlock(s, 'legend');
  return null;
}

// ---------- 전투 준비 ----------
// 전쟁 적장 그림: 그 나라 기병 영웅, 기병이 없는 나라는 대표 병종 (2026-12-15 그림 없이 나오던 것 고침)
const GEN_ART = { joseon: 'joseon_cavalry_hero', ming: 'ming_cavalry_hero', japan: 'japan_cavalry_hero', jurchen: 'jurchen_ironclad', ryukyu: 'ryukyu_staff', luzon: 'luzon_kris', daiviet: 'daiviet_marine', siam: 'siam_elephant', portugal: 'portugal_halberd', banten: 'banten_pikeman' };
export function enemyDef(e) {
  if (e.general) return { name: `${fname(e.general)} 장수`, cls: 'cav', hp: 330, atk: 24, def: 12, spd: 11, mark: '將', skill: 'crane', nation: e.general, boss: true, art: GEN_ART[e.general] };
  if (e.shadow) return { ...UNITS[e.tid], name: `${UNITS[e.tid].name}의 그림자`, mark: '影', nation: 'yokai', boss: true, skill: LEGEND_FORM[e.tid]?.skill || UNITS[e.tid].skill };
  if (e.tid) return { ...UNITS[e.tid], nation: UNITS[e.tid].nation };
  if (UNITS[e.eid]) { const T = UNITS[e.eid]; return { ...T, hp: T.hp * 2.6, atk: T.atk * 0.8, boss: true, tid: e.eid }; }
  return ENEMIES[e.eid];
}

// ---------- 튜토리얼 ----------
export const TUTORIAL = [
  // go: [아래 탭, 작은 탭, 빛낼 곳] — 「보여 줘」를 누르면 그 화면으로 가서 할 곳을 반짝인다 (v0.20 따라 하기)
  { ev: 'buy',    go: ['market', 'market', '.good:has(.tag.sp)'], text: '먼저 시장에서 이 고장 특산품을 사 보게. 「특산」이라 붙은 물건이 싸다네. 다른 나라에 가져가면 값이 훨씬 뛰지.' },
  { ev: 'arrive', go: ['map', 'map', 'g.city.adj'], text: '이제 지도 탭에서 이웃 도시로 떠나 보게. 점선 테두리 도시가 바로 갈 수 있는 곳이네. 가는 길엔 도적이 나올 수도 있지.' },
  { ev: 'profit', go: ['market', 'market', '[data-act=sell-all]'], text: '도착했으면 시장에서 산 물건을 팔아 이문을 남겨 보게. 「이문 남는 것 모두 팔기」를 누르면 한 번에 되네.' },
  { ev: 'hire',   go: ['market', 'tavern', '[data-act=hire]'], text: '이문이 남았으면 장터 › 주점에서 용병을 하나 더 고용하게. 길이 험하다네.' },
  { ev: 'win',    go: ['map', 'map', '[data-act=hunt]'], text: '마지막으로 사냥터에서 한 번 싸워 보게. 지도 탭 아래에 그 고장 사냥터가 있다네. 처음엔 적 레벨이 낮은 곳부터 가 보게.' },
];
// 안내는 30일이 지나면 저절로 끝난다 (한 단계를 건너뛰어도 계속 남지 않게)
export function tutorialTick(s) { if (s.player.tutorial < TUTORIAL.length && s.day >= 30) s.player.tutorial = TUTORIAL.length; }
// 다음 급료일까지 남은 날 (날짜가 30의 배수가 되는 날 아침에 나간다)
export const paydayIn = s => 30 - (s.day % 30);
export function tutorialEvent(s, ev) {
  (s.storyEv ??= {})[ev] = (s.storyEv[ev] || 0) + 1;   // 장(章) 이야기 목표가 센다 (story.js)
  const t = TUTORIAL[s.player.tutorial];
  if (t && t.ev === ev) {
    s.player.tutorial++;
    if (s.player.tutorial === TUTORIAL.length) { s.player.gold += 500; log(s, '허 행수: "이제 혼자서도 되겠군. 노자로 500냥을 주지."'); }
  }
}

// ---------- 업적 ----------
export function unlock(s, id) {
  if (s.player.ach[id] !== undefined) return;
  s.player.ach[id] = s.day;
  const a = ACHIEVEMENTS.find(x => x.id === id);
  log(s, `[업적] ${a.name} — 칭호 「${a.title}」${josa(a.title, '을', '를')} 얻었다.`);
  s.player.title = a.title;
  s.pendingAch = (s.pendingAch || []).concat(id);
}
function checkAchievements(s) {
  const a = assets(s);
  if (a >= 10000) unlock(s, 'rich10k');
  if (a >= 50000) unlock(s, 'rich50k');
  if (s.player.ending != null) unlock(s, 'top1');
}
export function checkNow(s) { checkAchievements(s); }

// ---------- 저장 ----------
export { save, wipe } from './storage.js';
import { localLoad } from './storage.js';
import { ERA, TEST } from './env.js';
// 새 시대: 시대 번호가 다른 저장은 이어 하지 않고 「지난 기록」으로만 남겨 새 시대 안내에 보여 준다
// (시험판의 저장 키는 시험판 것뿐이므로 번호가 없으면 이번 시대로 본다)
export const isCurrentEra = s => !!s && (s.era ?? (TEST ? ERA : 1)) === ERA;
let legacySave = null;
export function noteLegacy(s) {
  if (!s?.player || isCurrentEra(s)) return;
  const lv = Math.max(1, ...(s.units || []).map(u => u.lv || 1));
  const cur = legacySave;
  if (!cur || (s.savedAt || 0) > (cur.savedAt || 0)) legacySave = { name: s.player.name, lv: Math.round(lv), gold: Math.round(s.player.gold || 0), units: (s.units || []).length, savedAt: s.savedAt || 0 };
}
export function legacy() {
  if (TEST && !legacySave) { try { const raw = typeof localStorage !== 'undefined' ? localStorage['cheonsang.save.v1'] : null; if (raw) noteLegacy({ era: 1, ...JSON.parse(raw) }); } catch (e) { /* */ } }   // 시험판: 지금 게임의 저장을 지난 기록으로 본다
  return legacySave;
}
export const load = () => { const s = localLoad(); if (s && !isCurrentEra(s)) { noteLegacy(s); return null; } return migrate(s); };
export function exportCode(s) { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
export function importCode(code) {
  const s = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!s || s.v !== 1 || !s.player) throw new Error('bad');
  if (!isCurrentEra(s)) throw new Error('old-era');   // 지난 시대 백업은 새 시대에서 이어 하지 않는다
  return migrate(s);
}
