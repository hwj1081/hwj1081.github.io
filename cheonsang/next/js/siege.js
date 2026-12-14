// 이번 주 원정 (새 시대 E): 레이드·공동 납품·연합전·주간 강적을 하나로 합쳤다.
// 한 주에 요새 하나를 모두 함께 친다: 보급 → 성문 → 성벽 → 본진. 보급이 차야 성문이 열린다.
// 적은 「각자 내 레벨」로 나오고, 한 번 싸울 때 적 체력을 몇 % 깎았나(이기면 ×1.25)가 그 단계 게이지를 줄인다.
// 그래서 누가 싸우든 한 판의 몫은 같고, 개인 보상만 내 레벨에 비례한다.
import { ENEMIES, CITIES, GOODS, PRICE_MULT } from './data.js';

export const FORTS = {
  waegu: { name: '왜구 본성', city: 'nagasaki', mark: '寇', stages: [
    { name: '성문', foes: ['wako', 'wako', 'water_bandit', 'wako_gun', 'wako_gun'] },
    { name: '성벽', foes: ['wako_gun', 'wako_gun', 'renegade', 'renegade', 'wako'] },
    { name: '본진', foes: ['den_nanhai', 'pirate_chief', 'wako', 'wako_gun'], boss: true } ] },
  mazeok: { name: '마적 산성', city: 'geonju', mark: '狼', stages: [
    { name: '성문', foes: ['bandit_horse', 'bandit_horse', 'ronin', 'bandit', 'bandit_bow'] },
    { name: '성벽', foes: ['mazeok_archer', 'mazeok_archer', 'nobushi_gun', 'greenwood_bow', 'ronin'] },
    { name: '본진', foes: ['den_mazeok', 'bandit_chief', 'ronin', 'mazeok_archer'], boss: true } ] },
  heukseon: { name: '흑선 밀수항', city: 'macau', mark: '黑', stages: [
    { name: '성문', foes: ['water_bandit', 'water_bandit', 'wako', 'renegade', 'renegade'] },
    { name: '성벽', foes: ['wako_gun', 'renegade', 'renegade', 'wako_gun', 'water_bandit'] },
    { name: '본진', foes: ['den_macau', 'pirate_chief', 'renegade', 'wako'], boss: true } ] },
  yogoe: { name: '요괴 산성', city: 'kyoto', mark: '鬼', stages: [
    { name: '성문', foes: ['oni', 'jiangshi', 'kappa', 'ghost', 'maiden'] },
    { name: '성벽', foes: ['crow_tengu', 'fox_spirit', 'fox_spirit', 'maiden', 'oni'] },
    { name: '본진', foes: ['daidara', 'oni', 'crow_tengu', 'fox_spirit'], boss: true } ] },
};
export const FORT_ORDER = ['waegu', 'mazeok', 'heukseon', 'yogoe'];
export const STAGE_NAMES = ['보급', '성문', '성벽', '본진'];
export const FELL = 4;                 // stage가 4면 함락
export const STAGE_PER = [30, 3, 3, 4]; // 한 사람 몫: 보급은 상품 개수, 싸움 단계는 「한 판 다 깎음」 단위
export const TRIES = 5;                // 하루(실제 날짜) 공격 수 (혼자든 함께든)
export const WIN_BONUS = 1.25, RALLY = 1.5;   // 금요일 00:00부터 끝나지 않은 원정은 기여 ×1.5
export const FALL_HOURS = 72, FALL_PRICE = 1.1;   // 함락 혜택: 요새 도시 세금 0, 그 도시 특산품 시세 +10%
export const MYTH_GEAR = 0.02;         // 본진 제 몫 이상: 신화 장비 확률
// 세기: 단계 × 요새 × 레벨 곡선. 목표(같은 레벨 6명, 그 레벨 장비·단련): 성문 대개 이김, 성벽 반쯤, 본진은 깎기만
export const STAGE_MULT = [0, 1, 1.25, 1];   // 본진은 보스가 있어 1로도 깎기만 된다 (한 판에 약 0.33)
export const FORT_FIT = { waegu: 1, mazeok: 0.9, heukseon: 1, yogoe: 0.72 };
// 레벨 곡선: 전직(40·80·120)에서 힘이 뛰어 계단으로 (6명 모의전)
export let LV_K = [[1, 1.7], [30, 2], [39, 2.1], [40, 3.1], [79, 3.3], [80, 5], [100, 4.6], [119, 4], [120, 6.3], [160, 6.6], [200, 6.6]];
export const setLvK = k => { LV_K = k; };
export const lvK = lv => { const K = LV_K; if (lv <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (lv <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * (lv - a) / (b - a); } return K[K.length - 1][1]; };

export const fortOf = id => FORTS[id] || FORTS.waegu;
export const fortCity = F => CITIES[F.city] ? F.city : Object.keys(CITIES)[0];
// 이번 주 보급 상품: 요새 도시가 비싸게 사는 상품 가운데 주마다 하나
export function supplyGood(fort, week) {
  const c = fortCity(fortOf(fort)), want = Object.keys(GOODS).filter(g => GOODS[g].base >= 40 && (PRICE_MULT[c]?.[g] || 1) >= 1.3);
  return want.length ? want[week % want.length] : 'gunpowder';
}
// 특산품: 요새 도시에서 싸게 나는 상품
export const specialties = fort => { const c = fortCity(fortOf(fort)); return Object.keys(GOODS).filter(g => (PRICE_MULT[c]?.[g] || 1) < 0.85); };
// n: 목표 크기(사람 수), basis: 'last'(지난주 함께한 사람) | 'recent'(최근 3일 접속)
export function makeExpedition(week, n, basis) {
  const fort = FORT_ORDER[week % FORT_ORDER.length]; n = Math.max(1, n);
  return { fort, good: supplyGood(fort, week), n, basis, stage: 0, left: STAGE_PER.map(p => p * n), max: STAGE_PER.map(p => p * n),
    by: [{}, {}, {}, {}], names: {}, tries: {}, claimed: {}, honor: {}, fellAt: null, at: Date.now() };
}
// 싸움 단계(1~3)의 적. lv: 싸우는 사람의 레벨, size: 출전 인원 (6명보다 적으면 적도 그만큼 약하게 → 누구나 한 사람 몫)
// 7·8명은 전투의 큰 파티 보정(5명 넘는 한 명당 적 체력 +15%)으로 맞춰진다 (8명 모의전이 6명보다 약 4% 셈)
export const sizeK = size => Math.pow(Math.min(6, Math.max(1, size || 6)) / 6, SIZE_POW);
export let SIZE_POW = 0.6;   // 3·4명 모의전이 6명과 비슷하게 깎는 값
export const setSizePow = v => { SIZE_POW = v; };
export function stageFoes(fort, stage, lv, size = 6) {
  const F = fortOf(fort), st = F.stages[Math.min(2, Math.max(1, stage) - 1)], k = lvK(lv) * sizeK(size);
  return st.foes.filter(e => ENEMIES[e]).map(eid => {
    const boss = !!ENEMIES[eid].boss;
    return { eid, lv, boss, big0: 1, mult: STAGE_MULT[Math.min(3, Math.max(1, stage))] * (FORT_FIT[fort] || 1) * k };   // big0: 예전 큰 파티 보정
  });
}
// 한국 시간 금요일 00:00 ~ 일요일 23:59
export const rallyOn = (t = Date.now()) => { const d = Math.floor((t + 9 * 3600000) / 86400000); return (d + 3) % 7 >= 4; };
// 싸움 결과 → 깎은 게이지 (적 전체 체력 중 깎은 비율 × 이김 × 응원 × 함께 보너스)
export function dealtOf(enemies, win, rally, bonus = 1) {
  const max = enemies.reduce((t, f) => t + f.maxHp, 0), left = enemies.reduce((t, f) => t + Math.max(0, f.hp), 0);
  const frac = max ? (max - left) / max : 0;
  return Math.round(frac * (win ? WIN_BONUS : 1) * (rally ? RALLY : 1) * bonus * 100) / 100;
}
// 깬 단계 보상 (보탠 만큼, 내 레벨에 비례). 본진은 크게, 용린과 신화 장비 기회
export function stageReward(x, stage, uid, lv) {
  const mine = x.by?.[stage]?.[uid] || 0;
  if (!mine || x.stage <= stage) return null;
  const share = Math.min(1.5, mine / Math.max(0.01, x.max[stage] / x.n));
  const k = [0.6, 1, 1.4, 2.4][stage], s = Math.max(0.3, share);
  return { gold: Math.round(lv * 500 * k * s / 10) * 10, tok: [2, 3, 4, 7][stage] + (share >= 0.8 ? 2 : 0), box: stage === 3 ? 3 : 2, share,
    ...(stage === 2 ? { spirit: 2 } : {}), ...(stage === 3 ? { spirit: 3, star: share >= 0.6 ? 2 : 1, dragon: 1, myth: share >= 1 ? MYTH_GEAR : 0 } : {}) };
}
// 함락 혜택이 살아 있나
export const fallActive = (x, t = Date.now()) => !!(x?.fellAt && t - x.fellAt < FALL_HOURS * 3600000);
