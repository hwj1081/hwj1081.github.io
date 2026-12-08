// 대장간: 재료 사기, 장비 제작과 강화 (실패 없음)
import { EQUIP, MATS, UNITS, WEAPON_NAME } from './data.js';
import { unitById, unitStats, unlock } from './engine.js';

export function buyMat(s, m, n) {
  const M = MATS[m];
  if (!M.price) return `${M.name}은 살 수 없다. 요괴에게서 얻는다`;
  const cost = M.price * n;
  if (s.player.gold < cost) return '돈이 모자랍니다';
  s.player.gold -= cost; s.player.mats[m] = (s.player.mats[m] || 0) + n;
  return null;
}

const hasMats = (s, need) => Object.entries(need).every(([m, n]) => (s.player.mats[m] || 0) >= n);
const spend = (s, need) => { for (const [m, n] of Object.entries(need)) s.player.mats[m] -= n; };

export function eqName(u, slot) {
  const it = u.eq?.[slot];
  const base = slot === 'w' ? WEAPON_NAME[UNITS[u.tid].cls] : '갑옷';
  if (!it) return `${base} 없음`;
  return `${EQUIP.tiers[it.tier].name} ${base}${it.plus ? ` +${it.plus}` : ''}`;
}

// 다음 등급 제작 (지금보다 높은 등급만). 강화 수치는 절반을 이어받는다.
export function craftInfo(u, slot) {
  const it = u.eq?.[slot];
  const tier = (it?.tier || 0) + 1;
  const T = EQUIP.tiers[tier];
  return T ? { tier, ...T } : null;
}
export function craft(s, uid, slot) {
  const u = unitById(s, uid), info = u && craftInfo(u, slot);
  if (!info) return '더 높은 등급이 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if (!hasMats(s, info.mats)) return '재료가 모자랍니다';
  const before = unitStats(s, u).hp;
  s.player.gold -= info.cost; spend(s, info.mats);
  const plus = Math.floor((u.eq[slot]?.plus || 0) / 2);
  u.eq[slot] = { tier: info.tier, plus };
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  if (info.tier === 3) unlock(s, 'smith');
  return null;
}

export function enhanceInfo(u, slot) {
  const it = u.eq?.[slot];
  if (!it || it.plus >= EQUIP.maxPlus) return null;
  return { cost: EQUIP.enhanceCost(it.tier, it.plus), mat: EQUIP.enhanceMat[it.tier], next: it.plus + 1 };
}
export function enhance(s, uid, slot) {
  const u = unitById(s, uid), info = u && enhanceInfo(u, slot);
  if (!info) return '강화할 수 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if ((s.player.mats[info.mat] || 0) < 1) return `${MATS[info.mat].name}이 모자랍니다`;
  const before = unitStats(s, u).hp;
  s.player.gold -= info.cost; s.player.mats[info.mat]--;
  u.eq[slot].plus++;
  u.hp = Math.round(u.hp * unitStats(s, u).hp / before);
  if (u.eq[slot].plus >= EQUIP.maxPlus) unlock(s, 'plus10');
  return null;
}

export function bonusText(u, slot) {
  const it = u.eq?.[slot];
  if (!it) return '';
  if (slot === 'w') return `공격 +${Math.round((EQUIP.weapon.tier * it.tier + EQUIP.weapon.plus * it.plus) * 100)}%`;
  return `방어 +${Math.round((EQUIP.armor.tier * it.tier + EQUIP.armor.plus * it.plus) * 100)}% · 체력 +${Math.round((EQUIP.armor.hp * it.tier + EQUIP.armor.plus * it.plus) * 100)}%`;
}
