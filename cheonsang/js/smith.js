// 대장간: 재료 사기, 장비 제작과 강화 (실패 없음)
import { EQUIP, MATS, UNITS, WEAPON_NAME, CHARMS, CHARM_STATS, CHARM_CRAFT, CHARM_MAX, charmEnhance, BAG_MAX } from './data.js';
import { unitById, unitStats, unlock, charmStats, toBag } from './engine.js';
import { weaponName, roleGearBonus, ROLE_STAT, STAT_FMT, rollAffixes, affixText, REROLL, SETS, itemSet, defaultSet, setBonus } from './gear.js';
import { roleOf } from './data.js';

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

// 체력 비율을 지키며 장비를 바꾼다
function keepHp(s, u, fn) {
  const before = unitStats(s, u).hp; fn();
  u.hp = Math.max(1, Math.round(u.hp * unitStats(s, u).hp / before));
}
export const SLOT_NAME = { w: '무기', a: '갑옷', r: '장신구' };
export function itemName(it, cls) {
  if (!it) return '';
  if (it.slot === 'r' || it.kind) return `${SETS[itemSet(it, 'r')]?.icon || ''} ${CHARMS[it.kind].name}${it.plus ? ` +${it.plus}` : ''}`.trim();
  const base = it.slot === 'w' ? (cls ? weaponName(UNITS[cls] || { cls }) : '무기') : '갑옷';
  return `${it.set ? SETS[it.set].icon + ' ' : ''}${EQUIP.tiers[it.tier].name} ${base}${it.plus ? ` +${it.plus}` : ''}`;
}
const axText = (it, T) => (it.ax || []).map(x => T || x[0] !== 'role' ? affixText(T, x) : '역할 능력치↑').join(' · ');
export function itemBonus(it) {
  if (!it) return '';
  if (it.slot === 'r' || it.kind) { const c = charmStats(it); return Object.keys(CHARM_STATS).filter(k => c[k]).map(k => CHARM_STATS[k].fmt(c[k])).join(' · '); }
  const ax = it.ax?.length ? ` · ${axText(it)}` : '';
  if (it.slot === 'w') return `공격 +${Math.round((EQUIP.weapon.tier * it.tier + EQUIP.weapon.plus * it.plus) * 100)}% · 역할 능력치↑${ax}`;
  return `방어 +${Math.round((EQUIP.armor.tier * it.tier + EQUIP.armor.plus * it.plus) * 100)}% · 체력 +${Math.round((EQUIP.armor.hp * it.tier + EQUIP.armor.plus * it.plus) * 100)}%${ax}`;
}

export function eqName(u, slot) {
  const it = u.eq?.[slot];
  if (slot === 'r') return it ? itemName({ slot, ...it }) : '장신구 없음';
  const base = slot === 'w' ? weaponName(UNITS[u.tid]) : '갑옷';
  if (!it) return `${base} 없음`;
  return `${it.set ? SETS[it.set].icon + ' ' : ''}${EQUIP.tiers[it.tier].name} ${base}${it.plus ? ` +${it.plus}` : ''}`;
}

// 다음 등급 제작 (지금보다 높은 등급만). 강화 수치는 절반을 이어받는다.
export function craftInfo(u, slot) {
  if (slot === 'r') return null;
  const it = u.eq?.[slot];
  const tier = (it?.tier || 0) + 1;
  const T = EQUIP.tiers[tier];
  return T ? { tier, ...T } : null;
}
export function craft(s, uid, slot, set) {
  const u = unitById(s, uid), info = u && craftInfo(u, slot);
  if (!info) return '더 높은 등급이 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if (!hasMats(s, info.mats)) return '재료가 모자랍니다';
  s.player.gold -= info.cost; spend(s, info.mats);
  const plus = Math.floor((u.eq[slot]?.plus || 0) / 2);
  const T = UNITS[u.tid], sr = SETS[set] ? set : u.eq[slot]?.set || defaultSet(T);
  keepHp(s, u, () => { u.eq[slot] = { tier: info.tier, plus, set: sr, ax: rollAffixes(T, info.tier) }; });
  if (info.tier === 3) unlock(s, 'smith');
  return null;
}

export function enhanceInfo(u, slot) {
  const it = u.eq?.[slot];
  if (slot === 'r') {
    if (!it || it.plus >= CHARM_MAX) return null;
    const e = charmEnhance(!!CHARMS[it.kind].legend, it.plus);
    return { cost: e.cost, mat: e.mat, next: it.plus + 1 };
  }
  if (!it || it.plus >= EQUIP.maxPlus) return null;
  return { cost: EQUIP.enhanceCost(it.tier, it.plus), mat: EQUIP.enhanceMat[it.tier], next: it.plus + 1 };
}
export function enhance(s, uid, slot) {
  const u = unitById(s, uid), info = u && enhanceInfo(u, slot);
  if (!info) return '강화할 수 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if ((s.player.mats[info.mat] || 0) < 1) return `${MATS[info.mat].name}이 모자랍니다`;
  s.player.gold -= info.cost; s.player.mats[info.mat]--;
  keepHp(s, u, () => { u.eq[slot].plus++; });
  if (slot !== 'r' && u.eq[slot].plus >= EQUIP.maxPlus) unlock(s, 'plus10');
  return null;
}

export function bonusText(u, slot) {
  const it = u.eq?.[slot];
  if (!it) return '';
  if (slot === 'r') return itemBonus({ slot, ...it });
  const T = UNITS[u.tid], R = ROLE_STAT[roleOf(T)];
  if (slot === 'w') return `공격 +${Math.round((EQUIP.weapon.tier * it.tier + EQUIP.weapon.plus * it.plus) * 100)}% · ${R.name} +${STAT_FMT[R.k](roleGearBonus(T, it.tier)).replace('×', '')}`;
  return `방어 +${Math.round((EQUIP.armor.tier * it.tier + EQUIP.armor.plus * it.plus) * 100)}% · 체력 +${Math.round((EQUIP.armor.hp * it.tier + EQUIP.armor.plus * it.plus) * 100)}%`;
}
// 부가 옵션 글 (끼운 사람 역할 기준)
export const affixLine = (u, slot) => { const it = u.eq?.[slot]; return it?.ax?.length ? axText(it, UNITS[u.tid]) : ''; };
// 부가 옵션 다시 뽑기
export function rerollInfo(u, slot) {
  const it = u.eq?.[slot];
  if (slot === 'r' || !it) return null;
  return { cost: REROLL.cost(it.tier), mat: REROLL.mat(it.tier) };
}
export function reroll(s, uid, slot) {
  const u = unitById(s, uid), info = u && rerollInfo(u, slot);
  if (!info) return '다시 뽑을 장비가 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if ((s.player.mats[info.mat] || 0) < 1) return `${MATS[info.mat].name}이 모자랍니다`;
  s.player.gold -= info.cost; s.player.mats[info.mat]--;
  keepHp(s, u, () => { u.eq[slot].ax = rollAffixes(UNITS[u.tid], u.eq[slot].tier); });
  return null;
}
// 세트 상태 한 줄: "虎 맹호 2/3 · 공격 +6%"
export function setLines(u) {
  const { n } = setBonus(u.eq);
  return Object.entries(n).map(([k, c]) => ({ k, c, S: SETS[k], on2: c >= 2, on3: c >= 3 }));
}

// ---------- 장신구 제작 ----------
export const CRAFTABLE_CHARMS = Object.keys(CHARMS).filter(k => !CHARMS[k].legend);
export function craftCharm(s, uid, kind) {
  const u = unitById(s, uid);
  if (!u || !CRAFTABLE_CHARMS.includes(kind)) return '만들 수 없습니다';
  if (s.player.gold < CHARM_CRAFT.cost) return '돈이 모자랍니다';
  if (!hasMats(s, CHARM_CRAFT.mats)) return '재료가 모자랍니다';
  if (u.eq.r && s.player.bag.length >= BAG_MAX) return '가방이 가득 찼습니다';
  s.player.gold -= CHARM_CRAFT.cost; spend(s, CHARM_CRAFT.mats);
  keepHp(s, u, () => { if (u.eq.r) toBag(s, { slot: 'r', ...u.eq.r }); u.eq.r = { kind, plus: 0 }; });
  return null;
}

// ---------- 가방: 빼기, 끼우기, 분해 ----------
export function unequip(s, uid, slot) {
  const u = unitById(s, uid);
  if (!u?.eq?.[slot]) return '뺄 장비가 없습니다';
  if (s.player.bag.length >= BAG_MAX) return `가방은 ${BAG_MAX}칸까지입니다`;
  keepHp(s, u, () => { toBag(s, { slot, ...u.eq[slot] }); u.eq[slot] = null; });
  return null;
}
export function equipFromBag(s, uid, idx) {
  const u = unitById(s, uid), it = s.player.bag[idx];
  if (!u || !it) return '장비가 없습니다';
  const { slot, ...rest } = it;
  keepHp(s, u, () => {
    s.player.bag.splice(idx, 1);
    if (u.eq[slot]) s.player.bag.push({ slot, ...u.eq[slot] });
    u.eq[slot] = rest;
  });
  return null;
}
// 분해: 들인 재료의 절반쯤을 돌려받는다 (전설 장신구는 영석 5)
export function salvageValue(it) {
  if (it.slot === 'r') return CHARMS[it.kind].legend ? { spirit: 5 } : { hide: 1 + Math.floor(it.plus / 2), spirit: it.plus >= 3 ? 1 : 0 };
  const need = EQUIP.tiers[it.tier].mats, out = {};
  for (const [m, n] of Object.entries(need)) out[m] = Math.floor(n / 2);
  const em = EQUIP.enhanceMat[it.tier]; out[em] = (out[em] || 0) + Math.floor(it.plus / 2);
  return out;
}
export function salvage(s, idx) {
  const it = s.player.bag[idx];
  if (!it) return '장비가 없습니다';
  for (const [m, n] of Object.entries(salvageValue(it))) if (n) s.player.mats[m] = (s.player.mats[m] || 0) + n;
  s.player.bag.splice(idx, 1);
  return null;
}
// 장착 전후 능력치 비교 (미리보기)
export function preview(s, u, slot, item) {
  const now = unitStats(s, u);
  const saved = u.eq[slot];
  u.eq[slot] = item; const next = unitStats(s, u); u.eq[slot] = saved;
  return { now, next };
}
