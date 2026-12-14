// v0.11 후반 콘텐츠 (화면 없음)
// - 후반 도전: 시련의 탑, 주간 강적, 대요괴 (전설 장비 재료 '천외운철', 신화 재료 '용린')
// - 돈 쓸 곳: 상단 본거지, 무역선, 도시 투자, 용병 특훈
// - 전쟁: 봉쇄·점령 후유증, 내 편 장수(출정 건의·작전), 용병대 계약, 큰 전투(대회전)
// - 편의: 할 일 알림판 (자동 반복 사냥은 v0.36에 화면에서 뺐다)
import { CITIES, ROUTES, GOODS, UNITS, ENEMIES, HUNTS, HUNT_STAGES, FACTIONS, CART, MAX_LEVEL, toNewLv, toOldLv, shiftLv, v1Lv, TAVERN_POOL, CHARMS, WAR_BOOM, PRICE_MULT, roleOf } from './data.js';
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
  s.weekly ??= null;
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
  const R = seeded(n), lv = Math.min(MAX_LEVEL, Math.max(1, n)), mult = n > 190 ? 1 + (n - 190) * 0.02 : 1;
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
  return { gold: 6000 * k, spirit: 2 + k, star: k >= 2 ? Math.floor(k / 2) : 0 };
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


// ======================= 주간 강적 =======================
// 7일마다 바뀌는 아주 단단한 보스. 한 주에 세 번. 깎은 체력만큼 보상(25·50·75·100%)
export const WEEKLY = { unlock: toNewLv(30), tries: 3, tiers: [25, 50, 75, 100] };
export function weeklyOf(s) {
  ensure(s);
  const wk = Math.floor(s.day / 7);
  if (!s.weekly || s.weekly.week !== wk) {
    const cities = Object.keys(s.player.visited || {}).filter(c => CITIES[c]);
    const boss = pick(yokaiBosses());
    s.weekly = { week: wk, boss, city: pick(cities.length ? cities : Object.keys(CITIES)), lv: Math.max(toNewLv(30), Math.min(MAX_LEVEL + 5, Math.round(shiftLv(Math.round(E.avgLevel(s)), 5)))), tries: WEEKLY.tries, best: 0, got: 0 };
  }
  return s.weekly;
}
export const weeklyOpen = s => heroLv(s) >= WEEKLY.unlock;
export function weeklyFoes(s) {
  const W = weeklyOf(s), adds = UNITS[W.boss].summon && ENEMIES[UNITS[W.boss].summon] ? UNITS[W.boss].summon : pick(TOWER_POOL);
  return [{ eid: W.boss, boss: true, lv: W.lv, mult: 1.15, hpm: 5 }, { eid: adds, lv: shiftLv(W.lv, -2) }, { eid: adds, lv: shiftLv(W.lv, -2) }];
}
export function weeklyCanFight(s) {
  const W = weeklyOf(s);
  if (!weeklyOpen(s)) return `주인공이 Lv${WEEKLY.unlock} 이상이어야 합니다`;
  if (s.player.city !== W.city) return `${CITIES[W.city].name}에 가야 만난다`;
  if (W.tries <= 0) return '이번 주에는 더 도전할 수 없다';
  return null;
}
export function weeklyReward(W, tier) {
  const g = Math.round(v1Lv(W.lv)) * 120;
  return [{ gold: g }, { gold: g, spirit: 3 }, { gold: g * 1.5, spirit: 2, star: 1 }, { gold: g * 3, spirit: 3, star: 2 }][tier];
}
function weeklyAfter(s, win, ctx, out) {
  const W = weeklyOf(s);
  W.tries--;
  const b = (ctx.foeHp || []).find(f => f.boss);
  const pct = win ? 100 : b ? Math.floor(100 * (1 - b.hp / b.max)) : 0;
  W.best = Math.max(W.best, pct);
  const notes = (out.notes ??= []);
  notes.push(`주간 강적의 체력을 ${pct}% 깎았다. (이번 주 최고 ${W.best}%, 남은 도전 ${W.tries}번)`);
  while (W.got < WEEKLY.tiers.length && W.best >= WEEKLY.tiers[W.got]) {
    const R = weeklyReward(W, W.got); W.got++;
    s.player.gold += R.gold; if (R.spirit) addMat(s, 'spirit', R.spirit); if (R.star) addMat(s, 'star', R.star);
    notes.push(`${WEEKLY.tiers[W.got - 1]}% 보상: ${won(R.gold)}${R.spirit ? `, 영석 ${R.spirit}` : ''}${R.star ? `, 천외운철 ${R.star}` : ''}`);
    if (W.got >= 3) E.openBox(s, W.got === 4 ? 3 : 2, out, { ilv: W.lv, src: `강적 ${WEEKLY.tiers[W.got - 1]}% 상자` });
  }
  if (win) E.unlock(s, 'weekly');
}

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
  return [{ eid: k, boss: true, lv: M.lv, mult: M.m }, { eid: H.foes[0], lv: shiftLv(M.lv, -3), mult: 1.1 }, { eid: H.foes[1] || H.foes[0], lv: shiftLv(M.lv, -3), mult: 1.1 }];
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
    if (ck && E.toBag(s, { slot: 'r', kind: ck, plus: 0 })) notes.push(`대요괴의 장신구 「${CHARMS[ck].name}」을 얻었다!`);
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
  build: 30000, move: 20000, cost: [null, 10000, 30000, 80000],
  b: {
    train: { name: '훈련장', desc: lv => `훈련소 자리 ${trainSlots({ base: { b: { train: lv } } })}칸 · 맡기는 값 −${lv * 10}%` },
    inn:   { name: '객사',   desc: lv => `거느릴 수 있는 용병 +${lv * 2}, 본거지에서는 여관이 공짜` },
    hall:  { name: '상회',   desc: lv => `매달 ${won([0, 1500, 4000, 9000][lv])} 수입, 본거지 세금 −${lv}%p` },
    store: { name: '짐꾼 숙소', desc: lv => `수레 +${[0, 20, 40, 70][lv]}칸` },
    dock:  { name: '조선소', desc: lv => `무역선 ${lv}등급까지 띄울 수 있음 (바닷가 도시만)` },
  },
};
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

// ======================= 무역선 =======================
// 뱃길 전용 큰 짐칸: 바닷가 도시에 있거나 바다 위일 때만 수레에 더해진다. 짐이 수레보다 많으면 육로로는 못 간다
export const SHIPS = [null,
  { name: '정크 상선', cost: 25000,  hold: 80,  speed: 0.8,  storm: 0.6 },
  { name: '대형 정크', cost: 70000,  hold: 180, speed: 0.65, storm: 0.35 },
  { name: '보물선',   cost: 180000, hold: 350, speed: 0.5,  storm: 0.15 },
];
export const landCap = s => Math.round((CART[s.player.cartLv] + [0, 20, 40, 70][bLv(s, 'store')]) * (1 + E.perkVal(s, 'porter') / 100));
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
export const INVEST = { step: 10000, max: 200000, div: 0.015, back: 0.8, tax: [[100000, 3], [30000, 2], [10000, 1]] };
export function invest(s, c, n) {
  ensure(s);
  const cur = s.invest[c] || 0, amt = n * INVEST.step;
  if (cur + amt > INVEST.max) return `한 도시에 ${won(INVEST.max)}까지 투자할 수 있습니다`;
  if (s.player.gold < amt) return '돈이 모자랍니다';
  s.player.gold -= amt; s.invest[c] = cur + amt;
  if (Object.values(s.invest).reduce((t, x) => t + x, 0) >= 300000) E.unlock(s, 'investor');
  return null;
}
export function divest(s, c) {
  const cur = s.invest[c] || 0;
  if (!cur) return '투자한 돈이 없습니다';
  const amt = Math.min(cur, INVEST.step);
  s.invest[c] = cur - amt; s.player.gold += Math.round(amt * INVEST.back);
  if (!s.invest[c]) delete s.invest[c];
  return null;
}
export const investTax = (s, c) => { const v = s.invest?.[c] || 0; return (INVEST.tax.find(([n]) => v >= n)?.[1] || 0) / 100; };
export const dividend = (s, c) => Math.round((s.invest[c] || 0) * INVEST.div * (E.warOf(s, s.cities[c].owner)?.city === c ? 0 : 1));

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
  if (weeklyOpen(s)) { const W = weeklyOf(s); if (W.tries > 0 && W.best < 100) L.push({ k: '강적', t: `이번 주 강적 ${UNITS[W.boss].name} Lv${W.lv} · ${CITIES[W.city].name} · 남은 도전 ${W.tries}번`, go: 'map' }); }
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
    const hall = [0, 1500, 4000, 9000][bLv(s, 'hall')];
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
    if (s.invest[c]) { const loss = Math.round(s.invest[c] * 0.3); s.invest[c] -= loss; E.log(s, `${CITIES[c].name}에 투자한 돈 중 ${won(loss)}을 잃었다.`); }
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

// 전투가 끝나면: 탑·강적·대요괴·용병 계약금
E.BATTLE_HOOKS.push((s, ctx, win, out) => {
  ensure(s);
  if (ctx.kind === 'tower') towerAfter(s, win, out);
  if (ctx.kind === 'weekly') weeklyAfter(s, win, ctx, out);
  if (ctx.kind === 'mythic' && win) mythicAfter(s, ctx.mythic, out);
  if ((ctx.kind === 'war' || ctx.kind === 'siege' || ctx.kind === 'big') && win && ctx.war?.merc) {
    s.player.gold += MERC.perWin; out.gold += MERC.perWin;
    (out.notes ??= []).push(`용병 계약 전과금 ${won(MERC.perWin)}`);
  }
  checkLegendSet(s);
});

// ======================= 엔진 계산에 끼워 넣기 =======================
E.HOOK.cart = s => { ensure(s); return [0, 20, 40, 70][bLv(s, 'store')] + (onSea(s) ? shipHold(s) : 0); };
E.HOOK.tax = (s, c) => (s.warBonus?.[c] >= s.day ? 1 : 0) + investTax(s, c) + (s.base?.city === c ? bLv(s, 'hall') / 100 : 0);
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
