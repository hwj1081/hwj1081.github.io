// 대장간: 재료 사기, 장비 제작과 강화 (실패 없음)
import { EQUIP, MATS, UNITS, WEAPON_NAME, CHARMS, CHARM_STATS, CHARM_CRAFT, CHARM_MAX, charmEnhance, BAG_MAX } from './data.js';
import { unitById, unitStats, unlock, charmStats, toBag } from './engine.js';
import { weaponName, roleGearBonus, ROLE_STAT, STAT_FMT, rollAffixes, affixText, REROLL, SETS, itemSet, defaultSet, setBonus } from './gear.js';
import { roleOf } from './data.js';
import { SLOTS, GRADES, UNIQUE, gradeOf, pwOf, makeItem, canWear, salvageOf, sellOf, enhMat, rollAx, wkOf, natOf, effText, itemName as baseItemName } from './items.js';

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
export const SLOT_NAME = SLOTS;
const isCharm = it => it && (it.slot === 'r' || it.kind);
export function itemName(it) {
  if (!it) return '';
  if (isCharm(it)) return `${SETS[itemSet(it, 'r')]?.icon || ''} ${CHARMS[it.kind].name}${it.plus ? ` +${it.plus}` : ''}`.trim();
  return `${baseItemName(it)}${it.plus ? ` +${it.plus}` : ''}`;
}
const axText = (it, T) => (it.ax || []).map(x => T || x[0] !== 'role' ? affixText(T, x) : affixText({ cls: 'inf', role: it.role }, x)).join(' · ');
const pct = v => Math.round(v * 100);
// 주된 능력치 한 줄 (끼운 사람과 상관없이)
function mainText(it) {
  const p = pwOf(it), n = it.plus || 0;
  if (it.slot === 'w') return `공격 +${pct(EQUIP.weapon.tier * p + EQUIP.weapon.plus * n)}%${it.role ? ` · ${ROLE_STAT[it.role]?.name || ''}↑` : ''}`;
  if (it.slot === 'h') return `방어 +${pct(EQUIP.helm.def * p + EQUIP.helm.plus * n)}% · 체력 +${pct(EQUIP.helm.hp * p + EQUIP.helm.plus * n)}%`;
  return `방어 +${pct(EQUIP.armor.tier * p + EQUIP.armor.plus * n)}% · 체력 +${pct(EQUIP.armor.hp * p + EQUIP.armor.plus * n)}%`;
}
export function itemBonus(it) {
  if (!it) return '';
  if (isCharm(it)) { const c = charmStats(it); return Object.keys(CHARM_STATS).filter(k => c[k]).map(k => CHARM_STATS[k].fmt(c[k])).join(' · '); }
  const ax = it.ax?.length ? ` · ${axText(it)}` : '';
  const uq = it.uq ? ` · ${effText(UNIQUE[it.uq].eff, it.role)}` : '';
  return mainText(it) + uq + ax;
}
export function eqName(u, slot) {
  const it = u.eq?.[slot];
  if (it) return itemName({ slot, ...it });
  return `${slot === 'w' ? weaponName(UNITS[u.tid]) : SLOTS[slot]} 없음`;
}

// ---------- 만들기: 등급을 골라 이 용병 레벨에 맞춰 만든다. 지금 끼운 것은 가방으로 ----------
export const CRAFT_SLOTS = ['w', 'h', 'a'];
const HELM_K = 0.6;   // 투구는 값·재료가 갑옷의 60%
export function craftCost(g, slot) {
  const T = EQUIP.tiers[g]; if (!T) return null;
  if (slot !== 'h') return { cost: T.cost, mats: { ...T.mats } };
  return { cost: Math.round(T.cost * HELM_K / 10) * 10, mats: Object.fromEntries(Object.entries(T.mats).map(([m, n]) => [m, Math.max(1, Math.round(n * HELM_K))])) };
}
export function craftInfo(u, slot, g) {
  if (slot === 'r') return null;
  if (g == null) { const cur = gradeOf(u.eq?.[slot]); g = Math.min(4, Math.max(1, cur + 1)); }
  const c = craftCost(g, slot);
  return c ? { g, tier: g, name: GRADES[g].name, ilv: u.lv, ...c } : null;
}
export function craftItem(u, slot, g, set) {
  const T = UNITS[u.tid];
  return makeItem({ slot, g, ilv: u.lv, role: roleOf(T), wk: slot === 'w' ? wkOf(T) : undefined, nat: natOf(T.nation), set: SETS[set] ? set : u.eq[slot]?.set || defaultSet(T), roll: 1 });
}
export function craft(s, uid, slot, set, g) {
  const u = unitById(s, uid), info = u && craftInfo(u, slot, g);
  if (!info) return '만들 수 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if (!hasMats(s, info.mats)) return '재료가 모자랍니다';
  if (u.eq[slot] && s.player.bag.length >= BAG_MAX) return '가방이 가득 찼습니다 (지금 장비를 넣을 자리가 없다)';
  s.player.gold -= info.cost; spend(s, info.mats);
  const it = craftItem(u, slot, info.g, set);
  keepHp(s, u, () => { if (u.eq[slot]) toBag(s, { slot, ...u.eq[slot] }); u.eq[slot] = it; });
  if (info.g >= 3) unlock(s, 'smith');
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
  const g = Math.max(1, gradeOf(it)), k = slot === 'h' ? HELM_K : 1;
  return { cost: Math.round(EQUIP.enhanceCost(g, it.plus) * k / 10) * 10, mat: enhMat(it), next: it.plus + 1 };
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

// 끼운 사람 기준 글 (역할 능력치를 숫자로)
export function bonusText(u, slot) {
  const it = u.eq?.[slot];
  if (!it) return '';
  if (slot === 'r') return itemBonus({ slot, ...it });
  const T = UNITS[u.tid], R = ROLE_STAT[roleOf(T)];
  let t = mainText({ slot, ...it });
  if (slot === 'w') t = `공격 +${pct(EQUIP.weapon.tier * pwOf(it) + EQUIP.weapon.plus * it.plus)}% · ${R.name} +${STAT_FMT[R.k](roleGearBonus(T, pwOf(it))).replace('×', '')}`;
  if (it.uq) t += ` · ${effText(UNIQUE[it.uq].eff, roleOf(T))}`;
  return t;
}
export const affixLine = (u, slot) => { const it = u.eq?.[slot]; return it?.ax?.length ? axText(it, UNITS[u.tid]) : ''; };
// 부가 옵션 다시 뽑기
export function rerollInfo(u, slot) {
  const it = u.eq?.[slot];
  if (slot === 'r' || !it || gradeOf(it) < 1) return null;
  const g = Math.max(1, gradeOf(it));
  return { cost: REROLL.cost(g), mat: REROLL.mat(g) };
}
export function reroll(s, uid, slot) {
  const u = unitById(s, uid), info = u && rerollInfo(u, slot);
  if (!info) return '다시 뽑을 장비가 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if ((s.player.mats[info.mat] || 0) < 1) return `${MATS[info.mat].name}이 모자랍니다`;
  s.player.gold -= info.cost; s.player.mats[info.mat]--;
  const it = u.eq[slot];
  keepHp(s, u, () => { it.ax = it.g != null ? rollAx(gradeOf(it), pwOf(it), slot, it.role || roleOf(UNITS[u.tid])) : rollAffixes(UNITS[u.tid], it.tier); });
  return null;
}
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

// ---------- 가방: 빼기, 끼우기, 분해, 팔기, 잠금 (가방 물건은 id로 찾는다) ----------
const bagIdx = (s, key) => typeof key === 'number' ? key : s.player.bag.findIndex(it => it.id === key);
export function ensureIds(s) {   // 장신구·옛 물건에도 id
  for (const it of s.player.bag) it.id ??= Math.random().toString(36).slice(2, 10);
}
export function unequip(s, uid, slot) {
  const u = unitById(s, uid);
  if (!u?.eq?.[slot]) return '뺄 장비가 없습니다';
  if (s.player.bag.length >= BAG_MAX) return `가방은 ${BAG_MAX}칸까지입니다`;
  keepHp(s, u, () => { toBag(s, { slot, ...u.eq[slot] }); u.eq[slot] = null; });
  ensureIds(s);
  return null;
}
export const wearErr = (u, it) => canWear(u, it);
export function equipFromBag(s, uid, key) {
  const u = unitById(s, uid), i = bagIdx(s, key), it = s.player.bag[i];
  if (!u || !it) return '장비가 없습니다';
  const why = canWear(u, it); if (why) return why;
  const { slot, ...rest } = it;
  delete rest.lock;
  keepHp(s, u, () => {
    s.player.bag.splice(i, 1);
    if (u.eq[slot]) s.player.bag.push({ slot, ...u.eq[slot] });
    u.eq[slot] = rest;
  });
  ensureIds(s);
  return null;
}
export const salvageValue = it => salvageOf(it);
export function salvage(s, key) {
  const i = bagIdx(s, key), it = s.player.bag[i];
  if (!it) return '장비가 없습니다';
  if (it.lock) return '잠근 장비입니다';
  for (const [m, n] of Object.entries(salvageOf(it))) if (n) s.player.mats[m] = (s.player.mats[m] || 0) + n;
  s.player.bag.splice(i, 1);
  return null;
}
export const sellValue = it => sellOf(it);
export function sell(s, key) {
  const i = bagIdx(s, key), it = s.player.bag[i];
  if (!it) return '장비가 없습니다';
  if (it.lock) return '잠근 장비입니다';
  const g = sellOf(it);
  s.player.gold += g; s.player.bag.splice(i, 1);
  return null;
}
export function toggleLock(s, key) {
  const it = s.player.bag[bagIdx(s, key)];
  if (!it) return '장비가 없습니다';
  it.lock = !it.lock; return null;
}
// 등급 이하 한꺼번에 분해 (잠금·명품·장신구 빼고)
export function bulkTargets(s, maxG) { return s.player.bag.filter(it => !it.lock && !it.uq && !isCharm(it) && gradeOf(it) <= maxG); }
export function bulkSalvage(s, maxG) {
  const L = bulkTargets(s, maxG), got = {};
  for (const it of L) for (const [m, n] of Object.entries(salvageOf(it))) if (n) { s.player.mats[m] = (s.player.mats[m] || 0) + n; got[m] = (got[m] || 0) + n; }
  s.player.bag = s.player.bag.filter(it => !L.includes(it));
  return { n: L.length, got };
}
export function setAutoSalv(s, g) { s.player.autoSalv = Math.max(-1, Math.min(2, +g)); }
// 장착 전후 능력치 비교 (미리보기)
export function preview(s, u, slot, item) {
  const now = unitStats(s, u);
  const saved = u.eq[slot];
  u.eq[slot] = item; const next = unitStats(s, u); u.eq[slot] = saved;
  return { now, next };
}
// 한 줄 점수: 끼우면 전투력이 얼마나 바뀌나 (체력·공격·방어 % 합)
export function gainScore(s, u, slot, item) {
  const { now, next } = preview(s, u, slot, item);
  return Math.round(((next.hp / now.hp + next.atk / now.atk + next.def / now.def) / 3 - 1) * 1000) / 10;
}
