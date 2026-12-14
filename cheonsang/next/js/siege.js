// 상단 연합전 (v0.22, 3차): 한 주에 요새 하나를 모두 함께 친다. 성문 → 성벽 → 본진 세 단계.
// 한 번 싸울 때마다 깎은 적 체력 비율(이기면 +25%)만큼 그 단계의 「공성 게이지」가 줄고,
// 요새가 있는 도시에 화약을 대면 모두의 공성 피해가 오른다. 깬 단계마다 보탠 사람이 보상을 받는다.
import { ENEMIES, CITIES, v1Lv } from './data.js';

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
// 단계마다 적 세기와 게이지(한 사람 몫, 「한 판 다 깎음」 단위)
export const STAGE_MULT = [1, 0.97, 0.8];
// 요새마다 맞춤 (모의 전투로 맞춘 값: 같은 레벨 다섯이 성문은 대개 이기고, 성벽은 반쯤, 본진은 깎기만)
export const FORT_FIT = { waegu: 1.85, mazeok: 1.8, heukseon: 1.9, yogoe: 1.35 };
export const BOSS_FIT = { den_nanhai: 0.55, den_mazeok: 0.6, den_macau: 0.6, daidara: 0.42 };
export const STAGE_PER = [3, 3, 4];
export const SIEGE_TRIES = 3;          // 하루(실제 날짜) 도전 수 (혼자든 함께든)
export const SUPPLY_GOOD = 'gunpowder', SUPPLY_PER = 60;   // 한 사람 몫 60개면 공성 피해 +50%
export const WIN_BONUS = 1.25;

// 도시가 없으면(옛 자료) 첫 도시로
export const fortOf = id => FORTS[id] || FORTS.waegu;
export const fortCity = F => CITIES[F.city] ? F.city : Object.keys(CITIES)[0];
export function makeSiege(week, act, lv) {
  const fort = FORT_ORDER[week % FORT_ORDER.length], n = Math.max(1, act);
  return { fort, lv, act: n, stage: 0, hp: STAGE_PER.map(p => p * n), max: STAGE_PER.map(p => p * n), supply: 0,
    by: [{}, {}, {}], names: {}, tries: {}, claimed: {}, at: Date.now() };
}
export function stageFoes(sg, stage = sg.stage) {
  const F = fortOf(sg.fort), st = F.stages[Math.min(2, stage)], lvAdj = Math.max(0.6, Math.min(1.05, 1 - 0.005 * (v1Lv(sg.lv) - 30)));
  return st.foes.filter(e => ENEMIES[e]).map((eid, i) => {
    const boss = !!ENEMIES[eid].boss;
    return { eid, lv: sg.lv, boss, mult: STAGE_MULT[stage] * (FORT_FIT[sg.fort] || 1.8) * lvAdj * (boss ? (BOSS_FIT[eid] || 0.5) : 1) };
  });
}
// 화약 보급: 모두의 공성 피해 배수 (최대 1.5)
export const supplyMult = sg => 1 + Math.min(0.5, (sg.supply || 0) / (Math.max(1, sg.act) * SUPPLY_PER) * 0.5);
// 싸움 결과 → 깎은 게이지. 적 전체 체력 중 깎은 비율 (이기면 ×1.25) × 보급 × 함께 보너스
export function siegeDealt(enemies, win, sg, bonus = 1) {
  const max = enemies.reduce((t, f) => t + f.maxHp, 0), left = enemies.reduce((t, f) => t + Math.max(0, f.hp), 0);
  const frac = max ? (max - left) / max : 0;
  return Math.round(frac * (win ? WIN_BONUS : 1) * supplyMult(sg) * bonus * 100) / 100;
}
// 깬 단계 보상 (보탠 만큼). 본진은 크게
export function stageReward(sg, stage, uid) {
  const mine = sg.by?.[stage]?.[uid] || 0;
  if (!mine || (sg.hp[stage] > 0)) return null;
  const share = Math.min(1.5, mine / Math.max(1, sg.max[stage]) * sg.act);
  const k = [1, 1.4, 2.4][stage];
  // 제 몫을 다 하면 성문 Lv×400, 성벽 ×1.4, 본진 ×2.4 (세 단계 합이 레이드 한 주 보상쯤)
  return { gold: Math.round(sg.lv * 400 * k * Math.max(0.3, share) / 10) * 10, tok: [3, 4, 7][stage] + (share >= 0.8 ? 2 : 0), box: stage === 2 ? 3 : 2, share };
}
