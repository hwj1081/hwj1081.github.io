// v0.11 후반 콘텐츠 (화면 없음)
// - 후반 도전: 시련의 탑, 대요괴 (전설 장비 재료 '천외운철', 신화 재료 '용린')
// - 돈 쓸 곳: 상단 본거지, 무역선, 도시 투자, 용병 특훈
// - 전쟁: 봉쇄·점령 후유증, 내 편 장수(출정 건의·작전), 용병대 계약, 큰 전투(대회전)
// - 편의: 할 일 알림판 (자동 반복 사냥은 v0.36에 화면에서 뺐다)
import { hardAt, HARD, CITIES, ROUTES, GOODS, UNITS, ENEMIES, HUNTS, HUNT_STAGES, FACTIONS, CART, MAX_LEVEL, toNewLv, toOldLv, shiftLv, v1Lv, TAVERN_POOL, CHARMS, WAR_BOOM, PRICE_MULT, roleOf, TRADE_SCALE } from './data.js';
import * as E from './engine.js';
import { makeItem, UNIQUE_BY_BOSS } from './items.js';
import { createBattle, runToEnd } from './battle.js';
import { ensureQuests } from './quest.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const fname = f => FACTIONS[f]?.name || f;
const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return (c >= 0 && c % 28) ? a : b; };   // 받침에 따라 조사만
const addMat = (s, m, n) => { s.player.mats[m] = (s.player.mats[m] || 0) + n; };
const won = n => `${Math.round(n).toLocaleString()}냥`;

// 저장에 새 칸 채우기 (옛 저장도 처음 쓸 때 채워진다)
export function ensure(s) {
  s.tower ??= { best: 0, claimed: 0, cur: 0 };
  delete s.weekly;   // 주간 강적은 원정으로 합침
  s.mythic ??= {}; s.mythicWk ??= {};
  s.base ??= null;
  s.player.ship ??= 0;
  s.invest ??= {};
  s.warBonus ??= {};
  s.owners ??= Object.fromEntries(Object.keys(CITIES).map(c => [c, s.cities[c].owner]));
  return s;
}
const yokaiBosses = () => Object.keys(UNITS).filter(t => UNITS[t].rarity === 4);
const topLevel = s => Math.max(...s.units.map(u => u.lv));
export const heroLv = s => s.units.find(E.isHero)?.lv || 1;

// ======================= 시련의 탑 =======================
// 층마다 싸움. 체력은 이어지고 5층마다 쉼터에서 회복. 한 번 오를 때 하루.
// 새 시대: 200층, n층 적은 Lv n쯤 (190층 위는 조금 더 세다). 다시 오를 땐 최고 기록 아래 10층 단위(한 칸 아래)에서 시작
export const TOWER = { unlock: 40, max: 200, rest: 5, milestone: 50 };
export const towerFrom = s => Math.max(0, Math.floor((s.tower?.best || 0) / 10) * 10 - 10);
// 층마다 같은 적이 나오도록 층 번호로 정한 순서
const seeded = n => { let x = (n * 2654435761) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const TOWER_POOL = Object.keys(ENEMIES).filter(k => !ENEMIES[k].boss && !ENEMIES[k].bounty);
export function towerFoes(n) {
  const R = seeded(n), lv = Math.min(MAX_LEVEL, Math.max(1, n)), mult = (n > 190 ? 1 + (n - 190) * 0.02 : 1) * hardAt('tower', lv);
  if (n % 10 === 0) {
    const bs = yokaiBosses(), boss = bs[(n / 10 - 1) % bs.length];
    return [{ eid: boss, boss: true, lv, mult }, { eid: TOWER_POOL[Math.floor(R() * TOWER_POOL.length)], lv: shiftLv(lv, -2), mult }, { eid: TOWER_POOL[Math.floor(R() * TOWER_POOL.length)], lv: shiftLv(lv, -2), mult }];
  }
  const cnt = Math.min(5, 3 + Math.floor(n / 40));
  return Array.from({ length: cnt }, () => ({ eid: TOWER_POOL[Math.floor(R() * TOWER_POOL.length)], lv: shiftLv(lv, R() < 0.3 ? 1 : 0), mult }));
}
export const towerOpen = s => heroLv(s) >= TOWER.unlock;
export function towerStart(s) {
  ensure(s);
  if (!towerOpen(s)) return `주인공이 Lv${TOWER.unlock} 이상이어야 오를 수 있습니다`;
  if (s.tower.cur >= TOWER.max) return '탑 꼭대기에 이미 올랐다';
  s.tower.cur = towerFrom(s);
  for (const u of E.partyUnits(s)) u.hp = E.unitStats(s, u).hp;   // 탑 앞에서 몸을 추스르고 오른다
  return null;
}
// 10층마다 처음 오르면 보상
export function towerReward(n) {
  const k = n / 10;
  return { gold: TRADE_SCALE.towerGift * k, spirit: 2 + k, star: k >= 2 ? Math.floor(k / 2) : 0 };
}
// 한 층의 결과 (BATTLE_HOOKS에서)
function towerAfter(s, win, out) {
  const T = s.tower, n = T.cur + 1;
  if (!win) { (out.notes ??= []).push(`${n}층에서 물러났다. 다음엔 ${towerFrom(s) + 1}층부터 다시 오른다. (최고 ${T.best}층)`); T.cur = 0; return; }
  T.cur = n; T.best = Math.max(T.best, n);
  if (n % TOWER.rest === 0) { for (const u of E.partyUnits(s)) u.hp = E.unitStats(s, u).hp; (out.notes ??= []).push(`${n}층 쉼터에서 일행이 기운을 되찾았다.`); }
  if (n % 10 === 0 && n > T.claimed) {
    const R = towerReward(n); T.claimed = n;
    s.player.gold += R.gold; addMat(s, 'spirit', R.spirit); if (R.star) addMat(s, 'star', R.star);
    (out.notes ??= []).push(`${n}층 첫 돌파 보상: ${won(R.gold)}, 영석 ${R.spirit}${R.star ? `, 천외운철 ${R.star}` : ''}`);
    E.openBox(s, n >= 50 ? 3 : 2, out, { src: `${n}층 보상 상자` });
    // 50층마다 큰 보상: 금 상자 하나 더, 업적
    if (n > 150) { addMat(s, 'dragon', 1); out.notes.push('용린 1개를 얻었다.'); }
    if (n === TOWER.max) giveMythGear(s, out, '탑 꼭대기의 보물', TOWER.max);
    if (n % TOWER.milestone === 0) { E.openBox(s, 3, out, { src: `${n}층 큰 보상` }); E.unlock(s, 'tower' + n); (out.notes ??= []).push(`${n}층에 올랐다! 큰 보상 상자를 하나 더 받았다.`); }
  }
  if (n >= 30) E.unlock(s, 'tower30');
}
export function towerEnd(s) { s.tower.cur = 0; E.tick(s); }

// ======================= 이번 주 탑 (2026-12-15) =======================
// 200층을 다 오른 뒤의 기록 경쟁. 실제 한 주(월요일 시작)마다 새로 1층부터, 그 주의 「꼬리표」가 붙는다.
// n층 세기 = 시련의 탑 (160 + n×걸음)층쯤: 40층이 탑 꼭대기와 같고 그 위로는 층마다 2%씩 더 세다. 끝이 없다.
// 봇(Lv200 막 찍은 일행): 꼬리표에 따라 29~69층 — 일행마다 차이가 나서 겨룰 만하다
export const WTOWER = { needBest: 200, base: 160, rest: 5, maxFoes: 6 };
export const WT_TWISTS = [
  { k: 'tough', name: '굳센 적', text: '적의 힘 +10%', mult: 1.1 },
  { k: 'swarm', name: '떼거리', text: '층마다 적이 하나 더', extra: 1 },
  { k: 'norest', name: '쉼터 없음', text: '쉼터가 10층마다', rest: 10 },
  { k: 'yokai', name: '요괴 행렬', text: '5층마다 요괴 우두머리', bossEvery: 5 },
  { k: 'steep', name: '가파른 계단', text: '층마다 1.5배 빨리 세진다', step: 1.5 },
];
export const wtOpen = s => (s.tower?.best || 0) >= WTOWER.needBest;
export const wtTwist = (w = realWeek()) => WT_TWISTS[((w % WT_TWISTS.length) + WT_TWISTS.length) % WT_TWISTS.length];
export function wtState(s) {
  const k = realWeek();
  if (s.wt?.k !== k) s.wt = { k, best: 0, cur: 0, claimed: 0, tries: 0 };
  return s.wt;
}
export const wtRest = (tw = wtTwist()) => tw.rest || WTOWER.rest;
export function wtFoes(n, tw = wtTwist()) {
  const R = seeded(n * 7919 + realWeek()), v = WTOWER.base + n * (tw.step || 1), lv = Math.min(MAX_LEVEL, Math.round(v));
  const mult = (v > 190 ? 1 + (v - 190) * 0.02 : 1) * (tw.mult || 1) * hardAt('tower', lv);
  if (n % (tw.bossEvery || 10) === 0) {
    const bs = yokaiBosses(), boss = bs[Math.floor(R() * bs.length)];
    return [{ eid: boss, boss: true, lv, mult }, ...Array.from({ length: 2 + (tw.extra || 0) }, () => ({ eid: TOWER_POOL[Math.floor(R() * TOWER_POOL.length)], lv: shiftLv(lv, -2), mult }))];
  }
  const cnt = Math.min(WTOWER.maxFoes, 5 + (tw.extra || 0));
  return Array.from({ length: cnt }, () => ({ eid: TOWER_POOL[Math.floor(R() * TOWER_POOL.length)], lv, mult }));
}
// 이번 주 처음 10층마다: 돈·영석·천외운철, 40층부터 용린
export function wtReward(n) {
  const k = n / 10;
  return { gold: TRADE_SCALE.towerGift * (5 + 3 * k), spirit: 4 + 2 * k, star: k, dragon: k >= 4 ? 1 : 0 };
}
export function wtStart(s) {
  ensure(s);
  if (!wtOpen(s)) return `시련의 탑 ${WTOWER.needBest}층을 다 올라야 열린다`;
  const W = wtState(s); W.cur = 0; W.tries++;
  for (const u of E.partyUnits(s)) u.hp = E.unitStats(s, u).hp;
  return null;
}
function wtAfter(s, win, out) {
  const W = wtState(s), n = W.cur + 1, tw = wtTwist();
  if (!win) { (out.notes ??= []).push(`이번 주 탑 ${n}층에서 물러났다. 이번 주 최고 ${W.best}층. 다시 오르면 1층부터.`); W.cur = 0; return; }
  W.cur = n; W.best = Math.max(W.best, n);
  if (n % wtRest(tw) === 0) { for (const u of E.partyUnits(s)) u.hp = E.unitStats(s, u).hp; (out.notes ??= []).push(`${n}층 쉼터에서 일행이 기운을 되찾았다.`); }
  if (n % 10 === 0 && n > W.claimed) {
    const R = wtReward(n); W.claimed = n;
    s.player.gold += R.gold; addMat(s, 'spirit', R.spirit); if (R.star) addMat(s, 'star', R.star); if (R.dragon) addMat(s, 'dragon', R.dragon);
    (out.notes ??= []).push(`이번 주 탑 ${n}층 보상: ${won(R.gold)}, 영석 ${R.spirit}, 천외운철 ${R.star}${R.dragon ? ', 용린 1' : ''}`);
    E.openBox(s, 3, out, { src: `이번 주 탑 ${n}층 상자` });
  }
}
export function wtEnd(s) { wtState(s).cur = 0; E.tick(s); }


// 주간 강적은 새 시대에 「이번 주 원정」(online.js·siege.js)으로 합쳤다

// ======================= 대요괴 (옛 신화 보스) =======================
// 요괴 깊은 골의 보스를 여덟 이상 쓰러뜨리면 사방에 하나씩 나타난다. m: 세기
// 새 시대: 대요괴마다 실제 한 주(월요일 시작)에 한 번만 보상. 처음 잡으면 용린 2, 그 뒤로는 50%로 용린 1, 1.5%로 신화 장비
export const MYTHIC = {
  heukryong: { hunt: 'baekdu_deep',    lv: 175, m: 0.9, tale: '백두산 천지 깊은 물속에서 검은 용이 눈을 떴다. 하늘이 흐려지고 우레가 산을 울린다.' },
  eungryong: { hunt: 'zhongshan_deep', lv: 175, m: 0.98, tale: '날개 달린 옛 용이 종산 위 구름을 가르고 내려왔다. 비바람이 그 뒤를 따른다.' },
  daidara:   { hunt: 'fuji_deep',      lv: 175, m: 0.88, tale: '산을 옮겼다는 거인이 후지산 기슭에 발자국을 남겼다. 한 걸음에 마을 하나가 흔들린다.' },
  garuda:    { hunt: 'krakatau_deep',  lv: 175, m: 0.86, tale: '불의 섬 하늘에 금빛 큰 새가 맴돈다. 날갯짓 한 번에 바다가 뒤집힌다.' },
};
export const MYTHIC_NEED = 8;
export const MYTH_GEAR_CHANCE = 0.015, DRAGON_CHANCE = 0.5;
export const realWeek = (t = Date.now()) => Math.floor((E.kstDay(t) + 3) / 7);   // 월요일 00:00(한국)에 바뀜
export const bossesBeaten = s => Object.keys(HUNTS).filter(h => !HUNTS[h].den && !HUNTS[h].field && s.hunts[h]?.beaten).length;
export const mythicOpen = s => bossesBeaten(s) >= MYTHIC_NEED;
export const mythicHere = s => mythicOpen(s) ? Object.keys(MYTHIC).filter(k => HUNTS[MYTHIC[k].hunt]?.city === s.player.city) : [];
export const mythicDoneWeek = (s, k) => (s.mythicWk ??= {})[k] === realWeek();
export function mythicFoes(k) {
  const M = MYTHIC[k], H = HUNTS[M.hunt];
  const h = HARD.myth;
  return [{ eid: k, boss: true, lv: M.lv, mult: M.m * h }, { eid: H.foes[0], lv: shiftLv(M.lv, -3), mult: 1.1 * h }, { eid: H.foes[1] || H.foes[0], lv: shiftLv(M.lv, -3), mult: 1.1 * h }];
}
// 신화 장비 한 점: 무기·투구·갑옷 중 하나, 무기 역할은 파티 안에서
export function giveMythGear(s, out, src, ilv) {
  const slot = pick(['w', 'h', 'a']), roles = E.partyUnits(s).map(u => roleOf(UNITS[u.tid]));
  const it = makeItem({ slot, g: 5, ilv: ilv || Math.max(...s.units.map(u => u.lv)), role: pick(roles), nat: '_' });
  E.gainItem(s, it, out, src);
  (out.notes ??= []).push(`신화 장비 「${it.nm}」을(를) 얻었다!`);
  E.unlock(s, 'myth_gear');
  E.HOOK.myth(s, 'gear', it.nm);
  return it;
}
function mythicAfter(s, k, out) {
  ensure(s);
  const first = !s.mythic[k], wk = realWeek(), paid = s.mythicWk[k] !== wk;
  s.mythic[k] = (s.mythic[k] || 0) + 1;
  const notes = (out.notes ??= []);
  if (!paid) { notes.push('이번 주에는 이미 이 대요괴의 보상을 받았다. 다음 주 월요일에 다시 나타난다.'); return; }
  s.mythicWk[k] = wk;
  if (first) {
    const ck = Object.keys(CHARMS).find(c => CHARMS[c].legend === k);
    addMat(s, 'star', 3); addMat(s, 'dragon', 2); s.player.gold += 50000; out.gold += 50000;
    notes.push(`${ENEMIES[k].name}${josa(ENEMIES[k].name, '을', '를')} 처음 쓰러뜨렸다! 50,000냥, 천외운철 3개, 용린 2개.`);
    if (ck && E.getGear(s, { slot: 'r', kind: ck, plus: 0 })) notes.push(`대요괴의 장신구 「${CHARMS[ck].name}」을 얻었다!`);
    if (UNIQUE_BY_BOSS[k]) E.gainItem(s, makeItem({ uq: UNIQUE_BY_BOSS[k], ilv: MYTHIC[k].lv, nat: '_' }), out, '대요괴의 명품');
  } else {
    addMat(s, 'star', 1); s.player.gold += 20000; out.gold += 20000; notes.push('천외운철 1개와 20,000냥을 얻었다.');
    if (Math.random() < DRAGON_CHANCE) { addMat(s, 'dragon', 1); notes.push('용린 1개를 주웠다.'); }
    E.openBox(s, 3, out, { ilv: MYTHIC[k].lv, uqFrom: k, src: '대요괴의 금 상자' });
  }
  if (Math.random() < MYTH_GEAR_CHANCE) giveMythGear(s, out, '대요괴의 보물', MYTHIC[k].lv);
  E.unlock(s, 'mythic');
  if (Object.keys(MYTHIC).every(x => s.mythic[x])) E.unlock(s, 'mythic_all');
}

// 전설 장비 세트 업적
function checkLegendSet(s) {
  if (s.units.some(u => (u.eq?.w?.g ?? u.eq?.w?.tier) >= 4 && (u.eq?.a?.g ?? u.eq?.a?.tier) >= 4 && CHARMS[u.eq?.r?.kind]?.legend)) E.unlock(s, 'legend_set');
}

// ======================= 본거지 =======================
export const BASE = {
  build: 30000, move: 20000, cost: [null, 10000, 30000, 80000, 250000, 600000],   // 2026-12-15 후반 사업: 4·5단계
  b: {
    train: { name: '훈련장', desc: lv => `훈련소 자리 ${trainSlots({ base: { b: { train: lv } } })}칸 · 맡기는 값 −${lv * 10}%` },
    inn:   { name: '객사',   desc: lv => `거느릴 수 있는 용병 +${lv * 2}, 본거지에서는 여관이 공짜` },
    hall:  { name: '상회',   desc: lv => `매달 ${won(HALL_INC[lv])} 수입, 본거지 세금 −${lv}%p` },
    store: { name: '짐꾼 숙소', desc: lv => `수레 +${STORE_ADD[lv]}칸` },
    dock:  { name: '조선소', desc: lv => `무역선 ${lv}등급까지 띄울 수 있음 (바닷가 도시만)` },
  },
};
export const HALL_INC = [0, 1500, 4000, 9000, 25000, 60000], STORE_ADD = [0, 20, 40, 70, 110, 160];
export const BASE_MAX = BASE.cost.length - 1;
export const coastal = c => ROUTES.some(r => r[3] && (r[0] === c || r[1] === c));
export const bLv = (s, k) => s.base?.b[k] || 0;
export function buildBase(s) {
  ensure(s);
  const c = s.player.city, moving = !!s.base;
  if (moving && s.base.city === c) return '이미 이곳이 본거지입니다';
  const cost = moving ? BASE.move : BASE.build;
  if (s.player.gold < cost) return '돈이 모자랍니다';
  s.player.gold -= cost;
  if (moving) s.base.city = c; else s.base = { city: c, b: { train: 0, inn: 0, hall: 0, store: 0, dock: 0 } };
  E.log(s, `${CITIES[c].name}에 상단 본거지를 ${moving ? '옮겼다' : '세웠다'}.`);
  E.unlock(s, 'base');
  return null;
}
export function upgradeBuilding(s, k) {
  if (!s.base) return '먼저 본거지를 지어야 합니다';
  if (s.player.city !== s.base.city) return '본거지 도시에서만 지을 수 있습니다';
  const lv = bLv(s, k), cost = BASE.cost[lv + 1];
  if (!cost) return '더 올릴 수 없습니다';
  if (k === 'dock' && !coastal(s.base.city)) return '바닷가 도시에만 조선소를 지을 수 있습니다';
  if (s.player.gold < cost) return '돈이 모자랍니다';
  s.player.gold -= cost; s.base.b[k] = lv + 1;
  return null;
}
export const atBase = s => s.base && s.player.city === s.base.city;

// 본거지 꾸미기: 힘에는 영향이 없는 장식. 동료 화면에 보인다 (돈 쓸 곳)
export const DECO = {
  cost: [null, 50000, 250000, 1000000],
  list: {
    lamp:   { name: '석등', icon: '燈' }, garden: { name: '정원', icon: '園' },
    screen: { name: '병풍', icon: '屛' }, sign:   { name: '현판', icon: '扁' },
    pole:   { name: '깃대', icon: '旗' }, pond:   { name: '연못', icon: '池' },
    pavil:  { name: '정자', icon: '亭' }, bell:   { name: '풍경', icon: '鈴' },
  },
  lvName: ['', '소박한', '번듯한', '화려한'],
};
export const decoLv = (s, k) => s.base?.deco?.[k] || 0;
export const decoScore = s => Object.values(s.base?.deco || {}).reduce((a, b) => a + b, 0);
export function buyDeco(s, k) {
  if (!s.base) return '먼저 본거지를 지어야 합니다';
  if (!DECO.list[k]) return '없는 장식입니다';
  if (s.player.city !== s.base.city) return '본거지 도시에서만 꾸밀 수 있습니다';
  const lv = decoLv(s, k), cost = DECO.cost[lv + 1];
  if (!cost) return '더 꾸밀 수 없습니다';
  if (s.player.gold < cost) return '돈이 모자랍니다';
  s.player.gold -= cost; (s.base.deco ||= {})[k] = lv + 1;
  E.log(s, `본거지에 ${DECO.lvName[lv + 1]} ${DECO.list[k].name}을(를) 들였다.`);
  return null;
}

// ======================= 무역선 =======================
// 뱃길 전용 큰 짐칸: 바닷가 도시에 있거나 바다 위일 때만 수레에 더해진다. 짐이 수레보다 많으면 육로로는 못 간다
export const SHIPS = [null,
  { name: '정크 상선', cost: 25000,  hold: 80,  speed: 0.8,  storm: 0.6 },
  { name: '대형 정크', cost: 70000,  hold: 180, speed: 0.65, storm: 0.35 },
  { name: '보물선',   cost: 180000, hold: 350, speed: 0.5,  storm: 0.15 },
  { name: '대선단',   cost: 450000, hold: 550, speed: 0.45, storm: 0.08 },   // 2026-12-15 후반: 조선소 4·5단계
  { name: '천상 선단', cost: 1000000, hold: 800, speed: 0.4, storm: 0.03 },
];
export const landCap = s => Math.round((CART[s.player.cartLv] + STORE_ADD[bLv(s, 'store')]) * (1 + E.perkVal(s, 'porter') / 100));
export const shipHold = s => SHIPS[s.player.ship || 0]?.hold || 0;
const onSea = s => s.player.travel ? s.player.travel.sea : coastal(s.player.city);
export function buyShip(s) {
  ensure(s);
  const next = (s.player.ship || 0) + 1, S = SHIPS[next];
  if (!S) return '더 큰 배가 없습니다';
  if (!atBase(s)) return '본거지의 조선소에서만 배를 지을 수 있습니다';
  if (bLv(s, 'dock') < next || !coastal(s.base.city)) return `조선소 ${next}단계가 필요합니다`;
  if (s.player.gold < S.cost) return '돈이 모자랍니다';
  s.player.gold -= S.cost; s.player.ship = next;
  E.log(s, `무역선 「${S.name}」을 띄웠다.`);
  if (next === 3) E.unlock(s, 'fleet');
  return null;
}

// ======================= 도시 투자 =======================
// 새 시대: 도시마다 투자 1위가 「도시 깃발」 주인 (그 도시 특산품 10% 싸게). 배당은 20만 냥까지만, 그 위는 깃발 다툼
export const INVEST = { step: 10000, max: 3000000, divMax: 200000, div: 0.015, back: 0.8, tax: [[100000, 3], [30000, 2], [10000, 1]] };
export function invest(s, c, n) {
  ensure(s);
  const cur = s.invest[c] || 0, amt = n * INVEST.step;
  if (cur + amt > INVEST.max) return `한 도시에 ${won(INVEST.max)}까지 투자할 수 있습니다`;
  if (s.player.gold < amt) return '돈이 모자랍니다';
  s.player.gold -= amt; s.invest[c] = cur + amt; (s.investAt ??= {})[c] = Date.now();   // 같은 금액이면 먼저 채운 사람이 깃발
  investLog(s, c, amt, '투자');
  if (E.HOOK.flag(s, c)) E.unlock(s, 'monopoly');
  if (Object.values(s.invest).reduce((t, x) => t + x, 0) >= 300000) E.unlock(s, 'investor');
  return null;
}
export function divest(s, c) {
  const cur = s.invest[c] || 0;
  if (!cur) return '투자한 돈이 없습니다';
  const amt = Math.min(cur, INVEST.step);
  s.invest[c] = cur - amt; s.player.gold += Math.round(amt * INVEST.back);
  investLog(s, c, -amt, '되찾기');
  if (!s.invest[c]) { delete s.invest[c]; delete s.investAt?.[c]; }
  return null;
}
// 2026-12-15 투자 내역: 깃발을 세웠는데 기록이 사라졌다는 일이 있어, 무엇이 언제 바뀌었는지 남긴다 (최근 30개)
export function investLog(s, c, d, why) {
  (s.investLog ??= []).push({ c, d: Math.round(d), v: Math.round(s.invest[c] || 0), why, day: s.day, t: Date.now() });
  if (s.investLog.length > 30) s.investLog.splice(0, s.investLog.length - 30);
}
export const investTax = (s, c) => { const v = s.invest?.[c] || 0; return (INVEST.tax.find(([n]) => v >= n)?.[1] || 0) / 100; };
export const dividend = (s, c) => Math.round(Math.min(INVEST.divMax, s.invest[c] || 0) * INVEST.div * (E.warOf(s, s.cities[c].owner)?.city === c ? 0 : 1));

// ======================= 훈련소 (새 시대) =======================
// 대기 용병을 맡겨 두면 실제 시간 8시간 뒤 반나절 사냥(10판)만큼 경험치를 얻는다. 자리는 1칸, 본거지 훈련장 2·3단계에서 2·3칸
export const TRAIN_AWAY = { hours: 8, battles: 10 };
export const trainSlots = s => Math.max(1, bLv(s, 'train'));
export const trainAwayCost = (s, u) => Math.round(100 * toOldLv(u.lv) * (1 - 0.1 * bLv(s, 'train')) / 10) * 10;
export const trainAwayExp = u => Math.round(TRAIN_AWAY.battles * E.battleExp(u.lv));
export const awayList = s => s.units.filter(u => u.away);
export function trainAway(s, uid, now = Date.now()) {
  const u = E.unitById(s, uid);
  if (!u || E.isHero(u)) return '주인공은 맡길 수 없습니다';
  if (u.away) return '이미 훈련소에 있습니다';
  if (awayList(s).length >= trainSlots(s)) return `훈련소 자리가 다 찼다 (${trainSlots(s)}칸)`;
  if (u.lv >= E.lvCap(s, u)) return '주인공 레벨 +5에 닿아 더 오를 수 없다';
  const c = trainAwayCost(s, u);
  if (s.player.gold < c) return '돈이 모자랍니다';
  s.player.gold -= c;
  s.party = s.party.filter(x => x !== uid);
  u.away = { until: now + TRAIN_AWAY.hours * 3600e3, exp: trainAwayExp(u) };
  return null;
}
export const awayDone = (u, now = Date.now()) => !!u.away && now >= u.away.until;
// 데려오기: 다 되었으면 경험치를 주고, 덜 되었으면 아무것도 못 받고 돌아온다 (값은 돌려주지 않는다)
export function trainBack(s, uid, now = Date.now()) {
  const u = E.unitById(s, uid);
  if (!u?.away) return { err: '훈련소에 없습니다' };
  const done = awayDone(u, now), exp = done ? u.away.exp : 0;
  delete u.away;
  const ups = exp ? E.gainExp(s, u, exp) : [];
  return { done, exp, ups };
}

// ======================= 용병 특훈 =======================
// 뒤처진 용병을 돈으로 한 레벨씩 끌어올린다 (상단에서 가장 높은 레벨보다 6 낮은 데까지)
export function trainCost(s, u) { return Math.round(E.expNeed(u.lv) * 3 * (atBase(s) ? 1 - 0.1 * bLv(s, 'train') : 1)); }
export function trainCap(s) { return topLevel(s) - 6; }
export function train(s, uid) {
  const u = E.unitById(s, uid);
  if (!u) return '용병이 없습니다';
  if (u.lv >= trainCap(s)) return `특훈은 Lv${trainCap(s)}까지만 (가장 높은 용병보다 6 낮게)`;
  const cost = trainCost(s, u);
  if (s.player.gold < cost) return '돈이 모자랍니다';
  s.player.gold -= cost;
  const before = E.unitStats(s, u).hp;
  u.lv++; u.exp = 0;
  u.hp = Math.round(u.hp * E.unitStats(s, u).hp / before);
  return null;
}

// ======================= 전쟁 =======================
// 봉쇄: 싸움이 벌어진 도시의 뱃길은 막힌다 (대형 정크 이상이면 뚫는다)
export const blockaded = (s, c) => s.wars.some(w => w.city === c);
// 내 편 장수: 관직 3(당상관 등) 이상이면 출정을 건의할 수 있다
export const GENERAL = { rank: 3, merit: 60, gold: 10000, orderGap: 10, supply: 8000 };
export const canCommand = (s, f) => !FACTIONS[f].neutral && E.rankOf(s, f) >= GENERAL.rank;
export function warTargets(s, f) {
  return Object.keys(CITIES).filter(c => {
    const o = s.cities[c].owner;
    return o !== f && !FACTIONS[o].neutral && E.neighbors(c).some(n => s.cities[n.to].owner === f) && Object.keys(CITIES).filter(x => s.cities[x].owner === o).length >= 2;
  });
}
export function proposeWar(s, f, c) {
  if (!canCommand(s, f)) return '관직이 더 높아야 합니다';
  if (s.wars.length || s.plannedWar) return '이미 전쟁이 벌어지고 있거나 준비 중입니다';
  if (!warTargets(s, f).includes(c)) return '칠 수 없는 도시입니다';
  if (s.player.merit[f] < GENERAL.merit) return `공적 ${GENERAL.merit}이 필요합니다`;
  if (s.player.gold < GENERAL.gold) return '군자금이 모자랍니다';
  const def = s.cities[c].owner;
  s.player.merit[f] -= GENERAL.merit; s.player.gold -= GENERAL.gold;
  s.plannedWar = { att: f, def, city: c, day: s.day + 7, known: true, byMe: true };
  const k = [f, def].sort().join('-'); s.relations[k] = (s.relations[k] ?? 0) - 15;
  E.log(s, `[출정] ${fname(f)} 조정이 건의를 받아들였다. 이레 뒤 ${CITIES[c].name}${josa(CITIES[c].name, '으로', '로')} 출정한다.`);
  E.unlock(s, 'general');
  return null;
}
// 작전: 열흘에 한 번. 보급(돈으로 전세), 기습(전투, 이기면 크게)
export const orderReady = (s, w) => s.day - (w.orderDay ?? -99) >= GENERAL.orderGap;
export function orderSupply(s, w) {
  if (!orderReady(s, w)) return '작전은 열흘에 한 번입니다';
  if (s.player.gold < GENERAL.supply) return '돈이 모자랍니다';
  s.player.gold -= GENERAL.supply; w.orderDay = s.day;
  E.warContribute(s, w, 10, 8);
  return null;
}
// 용병대 계약: 나라와 상관없이 돈을 받고 한쪽 편에서 싸운다. 공적은 적게, 돈은 많이
export const MERC = { upfront: 3000, perWin: 1500, standing: -8 };
export function mercJoin(s, w, f) {
  if (w.side) return '이미 참전했습니다';
  w.side = w.att === f ? 'att' : 'def'; w.merc = true; E.markRank(s, f, 'war');
  const enemy = w.side === 'att' ? w.def : w.att;
  s.player.standing[enemy] = Math.min(s.player.standing[enemy], MERC.standing);
  s.player.gold += MERC.upfront;
  E.log(s, `${fname(f)}와 용병 계약을 맺었다. 계약금 ${won(MERC.upfront)}.`);
  return null;
}
// 큰 전투: 파티 둘·셋이 차례로 싸우는 대회전. 전쟁마다 한 번, 이번 전쟁 공적 30 이상
export const BIG = { merit: 30, waves: 3 };
export function bigParties(s) {
  const first = [...s.party];
  const rest = s.units.filter(u => !first.includes(u.uid)).sort((a, b) => b.lv - a.lv).map(u => u.uid);
  const out = [first];
  for (let i = 0; i < 2 && rest.length >= 3; i++) out.push(rest.splice(0, 5));   // 셋이 안 되면 우군이 대신 싸운다
  return out;
}
export function bigFoes(s, w, i) {
  const foe = E.mySide(w) === w.att ? w.def : w.att, pool = TAVERN_POOL[foe] || TAVERN_POOL.ming;
  const lv = shiftLv(Math.round(E.avgLevel(s)), 2 + i);
  const list = Array.from({ length: 4 }, () => ({ tid: pick(pool), lv, mult: 1 + 0.08 * i }));
  if (i === BIG.waves - 1) list.unshift({ general: foe, lv: shiftLv(lv, 2), mult: 1.2 });
  return list;
}
export function bigResult(s, w, wins, fought) {
  w.bigDone = true;
  E.warContribute(s, w, 12 * wins, 15 * wins);
  if (wins >= BIG.waves) { E.warContribute(s, w, 20, 20); E.unlock(s, 'bigwar'); }
  E.tick(s);
  return `${fought}판 중 ${wins}판을 이겼다. 전세 ${wins >= BIG.waves ? '+56' : '+' + 12 * wins}, 공적 +${15 * wins + (wins >= BIG.waves ? 20 : 0)}`;
}

// ======================= 할 일 알림판 =======================
export function todos(s) {
  ensure(s);
  const L = [], here = s.player.city;
  const ready = s.units.filter(u => E.nextStep(s, u)?.ready);
  if (ready.length) L.push({ k: '전직', t: `${ready.map(u => E.unitName(s, u)).slice(0, 3).join(', ')}${ready.length > 3 ? ` 외 ${ready.length - 3}명` : ''} — ${ready.length === 1 ? E.nextStep(s, ready[0]).to : '전직·각성'} 가능`, go: 'units' });
  if (s.player.seals.length) L.push({ k: '봉인', t: `봉인석 ${s.player.seals.length}개를 풀 수 있다 (일행 › 치료)`, go: 'temple' });
  const Q = ensureQuests(s);
  for (const q of Q.active.filter(q => q.deadline - s.day <= 7)) L.push({ k: '의뢰', t: `${q.title} — ${Math.max(0, q.deadline - s.day)}일 남음`, go: 'tavern' });
  const w = E.warOf(s, s.cities[here].owner);
  if (w && !w.side) L.push({ k: '전쟁', t: `${CITIES[w.city].name}에서 전쟁 중. 이 나라 관청에서 참전하거나 용병 계약을 맺을 수 있다`, go: 'office' });
  for (const x of s.wars.filter(x => x.side)) {
    if (!x.bigDone && x.warMerit >= BIG.merit) L.push({ k: '전쟁', t: `큰 전투(대회전)를 벌일 수 있다 · ${fname(E.mySide(x))} 관청`, go: 'office' });
    if (canCommand(s, E.mySide(x)) && orderReady(s, x)) L.push({ k: '작전', t: `${fname(E.mySide(x))} 작전 회의를 열 수 있다`, go: 'office' });
  }
  if (s.plannedWar?.known) L.push({ k: '소문', t: `${fname(s.plannedWar.att)}${josa(fname(s.plannedWar.att), '이', '가')} ${CITIES[s.plannedWar.city].name} 침공 준비 중 — 무기·화약을 미리 사 두자`, go: 'office' });
  for (const e of E.jackpots(s)) { const g = Object.keys(e.goods)[0];
    L.push({ k: e.jp === 'boom' ? '대박' : '헐값', t: `${e.text} — ${e.start > s.day ? `${e.start - s.day}일 뒤부터` : `지금! ${e.end - s.day}일 남음`}${e.jp === 'boom' && s.player.cargo[g] ? ` (수레에 ${s.player.cargo[g].q}개)` : ''}`, go: 'map' }); }
  for (const x of s.sightings.filter(x => x.known)) L.push({ k: '출몰', t: `${HUNTS[x.hunt].name}(${CITIES[HUNTS[x.hunt].city].name})에 ${E.foeName(x.boss)} · ${x.until - s.day}일 남음`, go: 'map' });
  if (mythicOpen(s)) { const left = Object.keys(MYTHIC).filter(k => !s.mythic[k]); if (left.length) L.push({ k: '대요괴', t: `대요괴: ${left.map(k => `${ENEMIES[k].name}(${CITIES[HUNTS[MYTHIC[k].hunt].city].name})`).join(', ')}`, go: 'map' }); }
  const pay = 30 - (s.day % 30), wage = E.monthlyWage(s);
  { const dn = awayList(s).filter(u => awayDone(u)); if (dn.length) L.push({ k: '훈련', t: `훈련소: ${dn.map(u => E.unitName(s, u)).join(', ')} 훈련이 끝났다`, go: 'units' }); }
  if (pay <= 5 && wage > s.player.gold) L.push({ k: '급료', t: `${pay}일 뒤 급료 ${won(wage)} — 돈이 모자라다`, go: 'units' });
  return L;
}

// ======================= 날마다 =======================
E.DAILY.push(s => {
  ensure(s);
  // 투자: 특산품이 더 많이 난다
  for (const [c, v] of Object.entries(s.invest)) for (const g in GOODS) if (PRICE_MULT[c][g] < 0.9) s.cities[c].stock[g] += v / INVEST.step * 0.3;
  // 매달: 상회 수입, 투자 배당
  if (s.day % 30 === 0) {
    const hall = HALL_INC[bLv(s, 'hall')];
    const div = Object.keys(s.invest).reduce((t, c) => t + dividend(s, c), 0);
    if (hall + div > 0) { s.player.gold += hall + div; E.log(s, `본거지 상회와 투자 배당으로 ${won(hall + div)}이 들어왔다.`); }
  }
  // 도시 주인이 바뀌었는지: 점령 후유증
  for (const c in CITIES) {
    const now = s.cities[c].owner, was = s.owners[c];
    if (now === was) continue;
    s.owners[c] = now;
    s.events.push({ city: c, goods: Object.fromEntries(Object.keys(WAR_BOOM).map(g => [g, 1.4])), start: s.day, end: s.day + 30, text: `${CITIES[c].name} 점령 뒤 혼란`, known: true });
    E.log(s, `[전쟁] ${CITIES[c].name}의 주인이 바뀌어 한 달 동안 어수선하다. 쌀·약재·무기·화약값이 뛴다.`);
    if (s.invest[c]) { const loss = Math.round(s.invest[c] * 0.3); s.invest[c] -= loss; investLog(s, c, -loss, '점령'); E.log(s, `${CITIES[c].name}에 투자한 돈 중 ${won(loss)}을 잃었다.`); }
    // 내가 이긴 편이면 그 도시 세금 면제 60일
    const fought = (s._lastWars || []).find(w => w.city === c && w.side);
    if (fought && E.mySide(fought) === now) { s.warBonus[c] = s.day + 60; E.log(s, `공신으로 ${CITIES[c].name}에서 60일 동안 세금을 내지 않는다.`); }
  }
  // 내가 건의한 출정이 시작되면 저절로 참전
  for (const w of s.wars) if (!w.side && s.plannedWarMine === w.city && w.att) { E.joinWar(s, w, w.att); s.plannedWarMine = null; }
  if (s.plannedWar?.byMe) s.plannedWarMine = s.plannedWar.city;
  s._lastWars = s.wars.map(w => ({ city: w.city, side: w.side, att: w.att, def: w.def }));
  for (const c in s.warBonus) if (s.warBonus[c] < s.day) delete s.warBonus[c];
  checkLegendSet(s);
});

// 전투가 끝나면: 탑·대요괴·용병 계약금
E.BATTLE_HOOKS.push((s, ctx, win, out) => {
  ensure(s);
  if (ctx.kind === 'tower') towerAfter(s, win, out);
  if (ctx.kind === 'wtower') wtAfter(s, win, out);
  if (ctx.kind === 'mythic' && win) mythicAfter(s, ctx.mythic, out);
  if ((ctx.kind === 'war' || ctx.kind === 'siege' || ctx.kind === 'big') && win && ctx.war?.merc) {
    s.player.gold += MERC.perWin; out.gold += MERC.perWin;
    (out.notes ??= []).push(`용병 계약 전과금 ${won(MERC.perWin)}`);
  }
  checkLegendSet(s);
});

// ======================= 엔진 계산에 끼워 넣기 =======================
E.HOOK.cart = s => { ensure(s); return STORE_ADD[bLv(s, 'store')] + (onSea(s) ? shipHold(s) : 0); };
// 혼자 할 때(동료 정보 없음)는 투자만 하면 깃발. 동료가 있으면 online.js가 1위를 가린다
E.HOOK.flag = (s, c) => (s.invest?.[c] || 0) > 0;
E.HOOK.tax = (s, c) => (s.warBonus?.[c] >= s.day ? 1 : 0) + investTax(s, c) + (s.base?.city === c ? bLv(s, 'hall') / 100 : 0);
// 세금 내역에 보일 감면 (위 HOOK.tax와 같은 것을 하나씩)
E.HOOK.taxParts = (s, c) => {
  const out = [], iv = s.invest?.[c] || 0;
  if (s.warBonus?.[c] >= s.day) out.push({ n: `전쟁 공신 (${s.warBonus[c] - s.day}일 남음, 세금 없음)`, v: 1 });
  if (investTax(s, c)) out.push({ n: `도시 투자 ${won(iv)}`, v: investTax(s, c) });
  if (s.base?.city === c && bLv(s, 'hall')) out.push({ n: `본거지 상회 ${bLv(s, 'hall')}단계`, v: bLv(s, 'hall') / 100 });
  return out;
};
E.HOOK.taxTips = (s, c) => {
  const iv = s.invest?.[c] || 0, nx = [...INVEST.tax].reverse().find(([n]) => iv < n);
  return nx ? [`이 도시에 ${won(nx[0] - iv)} 더 투자하면 투자 감면이 −${nx[1]}%p가 된다 (투자 ${won(nx[0])}부터)`] : [];
};
E.HOOK.roster = s => bLv(s, 'inn') * 2;
E.HOOK.storm = s => 0.08 * (SHIPS[s.player.ship || 0]?.storm ?? 1);
E.HOOK.route = (s, r) => {
  const ship = SHIPS[s.player.ship || 0];
  if (r.sea && ship) { r.days = Math.max(1, Math.round(r.days * ship.speed)); r.fee = 0; r.ship = ship.name; }
  const from = r.from ?? s.player.city;
  if (r.sea && (blockaded(s, from) || blockaded(s, r.to)) && (s.player.ship || 0) < 2) r.blocked = '전쟁으로 항구가 봉쇄되었다 (대형 정크 이상이면 뚫고 갈 수 있다)';
  if (!r.sea && E.cargoCount(s) > landCap(s)) r.blocked = `짐이 수레보다 많아 육로로 갈 수 없다 (수레 ${landCap(s)}칸). 배로 가거나 창고에 맡기자`;
  return r;
};
// 본거지 여관은 공짜
export const freeInn = s => atBase(s) && bLv(s, 'inn') > 0;

// ======================= 진귀각: 희귀품 상점·주간 경매·사치 칭호 (새 시대: 후반 돈 쓸 곳) =======================
// 힘과는 상관없는 꾸밈(문장 테·무늬·바탕색·칭호)이 대부분이고, 재료 묶음이 주마다 조금 나온다. 유지비는 없다.
// 여기서 쓴 돈(경매 낙찰 포함)은 s.lux.spent에 쌓이고, 단계마다 칭호가 열린다.
export const LUX = {
  open: 60,        // 주인공 Lv
  shelf: 5,        // 한 주에 진열되는 꾸밈 수
  lots: 2,         // 한 주에 나오는 재료 묶음 수 (묶음마다 한 주에 한 번)
  aucLots: 3,      // 한 주 경매 물건 수
  aucStep: 0.05,   // 경매: 지금 값보다 5% 넘게 불러야 한다
  newsAt: 1000000, // 이 값 넘게 사면 세상 소식에 알린다
  tiers: [[1e6, '부상(富商)'], [3e6, '호상(豪商)'], [1e7, '대상(大商)'], [3e7, '만금상(萬金商)'], [1e8, '천하거부(天下巨富)']],
};
// kind: fr 문장 테(key) · pt 무늬(key) · co 바탕색(c) · ti 칭호. auc: 경매에만 나오는 것(start 시작값)
export const LUX_ITEMS = {
  fr_silk:  { kind: 'fr', key: 'sk', name: '비단 테', cost: 300000 },
  fr_nacre: { kind: 'fr', key: 'na', name: '자개 테', cost: 800000 },
  fr_cloi:  { kind: 'fr', key: 'cl', name: '칠보 테', cost: 2000000 },
  fr_brocade: { kind: 'fr', key: 'gr', name: '금란 테', cost: 5000000 },
  pt_cloud: { kind: 'pt', key: 'cd', name: '구름 무늬', cost: 400000 },
  pt_lotus: { kind: 'pt', key: 'lo', name: '보상화 무늬', cost: 1000000 },
  pt_thunder: { kind: 'pt', key: 'th', name: '번개 무늬', cost: 700000 },
  co_jade:  { kind: 'co', c: 'linear-gradient(135deg,#9fd9b8,#2f7a5a)', name: '비취', cost: 600000 },
  co_coral: { kind: 'co', c: 'linear-gradient(135deg,#f2a08a,#a8352a)', name: '산호', cost: 600000 },
  co_ink:   { kind: 'co', c: 'linear-gradient(135deg,#4a4a58,#0e0e14)', name: '칠흑', cost: 1000000 },
  co_pearl: { kind: 'co', c: 'linear-gradient(135deg,#f6f1e6,#a89c88)', name: '진주', cost: 1500000 },
  ti_silk:  { kind: 'ti', name: '비단길 나그네', cost: 800000 },
  ti_moon:  { kind: 'ti', name: '달빛 상인', cost: 1200000 },
  ti_spice: { kind: 'ti', name: '향료의 주인', cost: 1500000 },
  ti_jade:  { kind: 'ti', name: '옥을 품은 이', cost: 2500000 },
  ti_sea:   { kind: 'ti', name: '바다의 큰손', cost: 3000000 },
  // 경매 전용
  fr_dragon:  { kind: 'fr', key: 'dr', name: '쌍룡 테', start: 3000000, auc: 1 },
  fr_phoenix: { kind: 'fr', key: 'ph', name: '봉황 테', start: 3000000, auc: 1 },
  pt_galaxy:  { kind: 'pt', key: 'gx', name: '은하 무늬', start: 2500000, auc: 1 },
  co_rainbow: { kind: 'co', c: 'linear-gradient(135deg,#7ad0c8,#8a6ad0 50%,#e0a0c0)', name: '오색', start: 2000000, auc: 1 },
  co_crimson: { kind: 'co', c: 'linear-gradient(135deg,#e04848,#5a0a14)', name: '진홍', start: 2000000, auc: 1 },
  ti_hammer:  { kind: 'ti', name: '경매장의 맹주', start: 2000000, auc: 1 },
  ti_gold:    { kind: 'ti', name: '천금 한 수', start: 1500000, auc: 1 },
  ti_eye:     { kind: 'ti', name: '값을 매기는 눈', start: 1500000, auc: 1 },
};
export const LUX_LOTS = {
  spirit: { m: 'spirit', n: 10, cost: 250000 },
  star:   { m: 'star', n: 3, cost: 600000 },
  dragon: { m: 'dragon', n: 1, cost: 1500000 },
};
export const luxOpen = s => heroLv(s) >= LUX.open;
export function luxEnsure(s) { return (s.lux ??= { spent: 0, own: {}, wk: null, ttl: 'auto' }); }
// 주마다 같은 진열 (모두에게 같다): 주 번호로 섞는다
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const luxShelf = (w = realWeek()) => shuffle(Object.keys(LUX_ITEMS).filter(k => !LUX_ITEMS[k].auc), seeded(w + 101)).slice(0, LUX.shelf);
export const luxLots = (w = realWeek()) => shuffle(Object.keys(LUX_LOTS), seeded(w + 202)).slice(0, LUX.lots);
export const aucLots = (w = realWeek()) => shuffle(Object.keys(LUX_ITEMS).filter(k => LUX_ITEMS[k].auc), seeded(w + 303)).slice(0, LUX.aucLots);
const luxWk = s => { const X = luxEnsure(s), w = realWeek(); if (X.wk?.k !== w) X.wk = { k: w, got: {} }; return X.wk; };
export const lotBought = (s, k) => !!luxWk(s).got[k];
export const luxTier = s => { const v = s.lux?.spent || 0; let t = -1; LUX.tiers.forEach(([n], i) => { if (v >= n) t = i; }); return t; };
// 고를 수 있는 칭호: 'auto'(쓴 돈 단계) · 'tN'(지난 단계) · 꾸밈 칭호 id · ''(안 보이기)
export function luxTitles(s) {
  const X = luxEnsure(s), t = luxTier(s), out = [];
  for (let i = 0; i <= t; i++) out.push({ k: 't' + i, name: LUX.tiers[i][1] });
  for (const k of Object.keys(X.own)) if (LUX_ITEMS[k]?.kind === 'ti') out.push({ k, name: LUX_ITEMS[k].name });
  return out;
}
export function luxTitle(s) {
  const X = s?.lux; if (!X) return '';
  const k = X.ttl ?? 'auto';
  if (k === '') return '';
  if (k === 'auto') { const t = luxTier(s); return t >= 0 ? LUX.tiers[t][1] : ''; }
  if (k[0] === 't' && LUX.tiers[+k.slice(1)] && luxTier(s) >= +k.slice(1)) return LUX.tiers[+k.slice(1)][1];
  return X.own[k] && LUX_ITEMS[k]?.kind === 'ti' ? LUX_ITEMS[k].name : '';
}
export function setLuxTitle(s, k) { luxEnsure(s).ttl = k; }
// 돈을 쓰고 단계가 오르면 그 칭호 이름을 돌려준다
export function luxSpend(s, n) {
  const X = luxEnsure(s), t0 = luxTier(s);
  X.spent = (X.spent || 0) + n;
  const t = luxTier(s);
  if (t > t0) { E.log(s, `[진귀각] 쓴 돈이 ${won(LUX.tiers[t][0])}을 넘어 칭호 「${LUX.tiers[t][1]}」을(를) 얻었다.`); return LUX.tiers[t][1]; }
  return null;
}
export function buyLux(s, k) {
  const X = luxEnsure(s), it = LUX_ITEMS[k];
  if (!luxOpen(s)) return `주인공 Lv${LUX.open}부터 열린다`;
  if (!it || it.auc || !luxShelf().includes(k)) return '이번 주에는 진열되지 않은 물건입니다';
  if (X.own[k]) return '이미 가지고 있습니다';
  if (s.player.gold < it.cost) return '돈이 모자랍니다';
  s.player.gold -= it.cost; X.own[k] = 1; luxSpend(s, it.cost);
  E.log(s, `[진귀각] 「${it.name}」을(를) ${won(it.cost)}에 샀다.`);
  return null;
}
export function buyLot(s, k) {
  const L = LUX_LOTS[k];
  if (!luxOpen(s)) return `주인공 Lv${LUX.open}부터 열린다`;
  if (!L || !luxLots().includes(k)) return '이번 주에는 나오지 않은 묶음입니다';
  if (lotBought(s, k)) return '이번 주에는 이미 샀습니다 (월요일에 새로 들어온다)';
  if (s.player.gold < L.cost) return '돈이 모자랍니다';
  s.player.gold -= L.cost; luxWk(s).got[k] = 1; addMat(s, L.m, L.n); luxSpend(s, L.cost);
  E.log(s, `[진귀각] 재료 묶음을 ${won(L.cost)}에 샀다.`);
  return null;
}

// 상단 가치 (동료 순위): 재산 + 도시 투자 + 본거지·꾸밈·배에 들인 돈 + 진귀각에 쓴 돈·경매에 맡긴 돈.
// 돈을 쓰거나 투자해도 순위가 떨어지지 않게 한다
export function estateValue(s) {
  let v = E.assets(s) + Object.values(s.invest || {}).reduce((a, b) => a + (b || 0), 0) + (s.lux?.spent || 0) + Object.values(s.auc?.held || {}).reduce((a, b) => a + b, 0);
  for (let i = 1; i <= (s.player.ship || 0); i++) v += SHIPS[i]?.cost || 0;
  if (s.base) {
    v += BASE.build;
    for (const lv of Object.values(s.base.b || {})) for (let i = 1; i <= lv; i++) v += BASE.cost[i] || 0;
    for (const lv of Object.values(s.base.deco || {})) for (let i = 1; i <= lv; i++) v += DECO.cost[i] || 0;
  }
  return Math.round(v);
}
