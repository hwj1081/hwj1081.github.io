// 대장간: 재료 사기, 장비 제작과 강화 (실패 없음)
import { EQUIP, MATS, UNITS, WEAPON_NAME, CHARMS, CHARM_STATS, CHARM_CRAFT, CHARM_MAX, charmEnhance, BAG_MAX } from './data.js';
import { unitById, unitStats, unlock, charmStats, toBag, partyUnits, isHero, HOOK } from './engine.js';
import { weaponName, roleGearBonus, ROLE_STAT, STAT_FMT, rollAffixes, affixText, SETS, itemSet, defaultSet, setBonus } from './gear.js';
import { roleOf } from './data.js';
import { SLOTS, GRADES, UNIQUE, MYTH_FX, gradeOf, pwOf, lvF, makeItem, canWear, salvageOf, sellOf, enhMat, rollAx, wkOf, natOf, effText, itemName as baseItemName } from './items.js';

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
  const mf = it.mf ? ` · 신화 「${MYTH_FX[it.mf].name}」 ${MYTH_FX[it.mf].desc}` : '';
  return mainText(it) + mf + uq + ax;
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
// 새 시대 돈 속도: 높은 레벨 장비일수록 만들기·강화 값이 오른다 (Lv20까지 1배, Lv80 3.7배, Lv120 5.5배, Lv200 9.2배)
export const ilvK = ilv => 1 + Math.max(0, (ilv || 1) - 20) / 22;
export function craftInfo(u, slot, g) {
  if (slot === 'r') return null;
  if (g == null) { const cur = gradeOf(u.eq?.[slot]); g = Math.min(4, Math.max(1, cur + 1)); }
  const c = craftCost(g, slot);
  return c ? { g, tier: g, name: GRADES[g].name, ilv: u.lv, ...c, cost: Math.round(c.cost * ilvK(u.lv) / 10) * 10 } : null;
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
  return { cost: Math.round(EQUIP.enhanceCost(g, it.plus) * k * ilvK(it.ilv) / 10) * 10, mat: enhMat(it), next: it.plus + 1 };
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

// ---------- 재련 (2026-12-15): 강화·옵션·이름은 그대로 두고 장비 레벨만 용병 레벨로 올린다 ----------
// 새로 만들면 강화가 0부터라 오래된 +10 장비를 끝까지 쓰던 것. 후반 돈·영혼석을 쓸 곳이기도 하다.
// 값: 같은 등급을 지금 레벨로 만드는 값의 (0.5 + 강화 단계×0.05)배, 재료는 만들기와 같음 (신화 장비는 전설의 2배)
export const REFORGE_GAP = 5;
export function reforgeInfo(u, slot) {
  const it = u.eq?.[slot];
  if (slot === 'r' || !it || (it.ilv || 1) > u.lv - REFORGE_GAP) return null;
  const g = Math.max(1, Math.min(4, gradeOf(it))), c = craftCost(g, slot), k2 = gradeOf(it) >= 5 ? 2 : 1;
  const mats = Object.fromEntries(Object.entries(c.mats).map(([m, n]) => [m, n * k2]));
  return { cost: Math.round(c.cost * k2 * ilvK(u.lv) * (0.5 + 0.05 * (it.plus || 0)) / 10) * 10, mats, from: it.ilv || 1, to: Math.round(u.lv) };
}
export function reforge(s, uid, slot) {
  const u = unitById(s, uid), info = u && reforgeInfo(u, slot);
  if (!info) return '재련할 수 없습니다';
  if (s.player.gold < info.cost) return '돈이 모자랍니다';
  if (!hasMats(s, info.mats)) return '재료가 모자랍니다';
  s.player.gold -= info.cost; spend(s, info.mats);
  keepHp(s, u, () => {
    const it = u.eq[slot], r = lvF(info.to) / lvF(info.from);
    it.ilv = info.to; it.pw = Math.round(pwOf(it) * r * 100) / 100;
    if (it.ax) it.ax = it.ax.map(([k, v]) => [k, Math.round(v * r * 1000) / 1000]);
  });
  return null;
}

// 낡은 장비: 용병보다 장비 레벨이 OLD_GAP 이상 낮다 (장비 창 배지·아이콘 표시·알림판·일괄 재련)
export const OLD_GAP = 20;
export const isOld = (u, slot) => { const it = u.eq?.[slot]; return !!it && slot !== 'r' && (it.ilv || 1) <= u.lv - OLD_GAP; };
// 출전 일행의 낡은 장비 (강화 높은 것부터)
export function oldGear(s) {
  const L = [];
  for (const u of partyUnits(s)) for (const k of CRAFT_SLOTS) if (isOld(u, k)) { const r = reforgeInfo(u, k); if (r) L.push({ u, k, plus: u.eq[k].plus || 0, ...r }); }
  return L.sort((a, b) => b.plus - a.plus || a.from - b.from);
}
// 돈·재료가 되는 만큼 차례로 재련할 목록 (미리 보기·실행 같은 계산)
export function reforgePlan(s) {
  let g = s.player.gold; const m = { ...s.player.mats }, out = [];
  for (const x of oldGear(s)) {
    if (x.cost > g || Object.entries(x.mats).some(([k, n]) => (m[k] || 0) < n)) continue;
    g -= x.cost; for (const [k, n] of Object.entries(x.mats)) m[k] -= n; out.push(x);
  }
  return { list: out, cost: out.reduce((t, x) => t + x.cost, 0), all: oldGear(s).length };
}
export function reforgeAll(s) {
  const P = reforgePlan(s); let n = 0;
  for (const x of P.list) if (!reforge(s, x.u.uid, x.k)) n++;
  return n;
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
  if (it.mf) t += ` · 신화 「${MYTH_FX[it.mf].name}」 ${MYTH_FX[it.mf].desc}`;
  return t;
}
export const affixLine = (u, slot) => { const it = u.eq?.[slot]; return it?.ax?.length ? axText(it, UNITS[u.tid]) : ''; };
export function setLines(u) {
  const { n } = setBonus(u.eq);
  return Object.entries(n).map(([k, c]) => ({ k, c, S: SETS[k], on: c >= 3 }));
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


// ---------- v0.37 알아서 입히기 ----------
// 역할에 맞춰 장수가 얼마나 센지 (세트·장신구·부가 옵션까지 unitStats로 계산한 값을 역할별로 묶는다)
export function gearScore(s, u, eq = u.eq) {
  const st = unitStats(s, { ...u, eq }), role = roleOf(UNITS[u.tid]);
  const crit = 1 + Math.min(0.9, st.crit || 0) * Math.max(0, (st.cdmg || 1.5) - 1);
  const surv = Math.sqrt(st.hp * (1 + st.def / 40)) * (1 + (st.eva || 0)) * (1 + (st.ward || 0));
  const tempo = Math.sqrt(st.spd || 1) * (1 + (st.sp || 0));
  let v;
  if (role === 'grd') v = st.hp * (1 + st.def / 30) * (1 + (st.block || 0) * 1.5) * (1 + (st.ward || 0)) * (1 + (st.eva || 0)) * Math.pow(Math.max(1, st.atk), 0.3) * tempo;
  else if (role === 'med') v = st.atk * (1 + (st.heal || 0)) * surv * tempo;
  else if (role === 'tac') v = st.atk * (1 + (st.weak || 0) * 3) * crit * surv * tempo;
  else if (role === 'asl') v = st.atk * (1 + (st.pierce || 0)) * crit * surv * tempo;
  else v = st.atk * crit * surv * tempo;
  return v * (1 + (st.drain || 0));
}
const G_SLOTS = ['w', 'a', 'h', 'r'];
const slotOf = it => it.slot || (it.kind ? 'r' : null);
// 우선순위: 주인공 → 출전 파티 → 대기 장수(레벨 높은 순)
function gearOrder(s) {
  const party = partyUnits(s), hero = s.units.find(isHero);
  const L = [...(hero ? [hero] : []), ...party.filter(u => u !== hero)];
  return [...L, ...s.units.filter(u => !L.includes(u)).sort((a, b) => b.lv - a.lv)];
}
const strip = it => { if (!it) return null; const { slot, lock, ...rest } = it; return rest; };
// 계획만 세운다 (바꾸지 않음). 가방(잠금 제외)과 모두가 낀 장비를 한데 모아 우선순위대로 가장 센 조합을 고른다
export function planGear(s) {
  ensureIds(s);
  for (const u of s.units) for (const k of G_SLOTS) if (u.eq?.[k]) u.eq[k].id ??= Math.random().toString(36).slice(2, 10);
  const pool = [];
  for (const it of s.player.bag) if (!it.lock && slotOf(it)) pool.push({ it: { ...it, slot: slotOf(it) }, from: null, taken: false });
  for (const u of s.units) for (const k of G_SLOTS) if (u.eq?.[k]) pool.push({ it: { slot: k, ...u.eq[k] }, from: u.uid, taken: false });
  const toEq = P => Object.fromEntries(G_SLOTS.map(k => [k, strip(P[k]?.it)]));
  const res = [];
  for (const u of gearOrder(s)) {
    const P = { w: null, a: null, h: null, r: null };
    for (let pass = 0; pass < 2; pass++) for (const k of G_SLOTS) {
      const cur = P[k]; if (cur) cur.taken = false;
      let best = null, bestV = gearScore(s, u, toEq({ ...P, [k]: null }));
      for (const p of pool) {
        if (p.taken || p.it.slot !== k || canWear(u, p.it)) continue;
        const v = gearScore(s, u, toEq({ ...P, [k]: p }));
        // 거의 같으면 지금 낀 것을 그대로 (괜히 바꾸지 않게)
        if (v > bestV * 1.002 || (v > bestV * 0.998 && p.from === u.uid && best?.from !== u.uid)) { bestV = v; best = p; }
      }
      P[k] = best; if (best) best.taken = true;
    }
    const before = gearScore(s, u), after = gearScore(s, u, toEq(P));
    const ch = G_SLOTS.filter(k => (u.eq?.[k]?.id || null) !== (P[k]?.it.id || null))
      .map(k => ({ k, from: u.eq?.[k] ? { slot: k, ...u.eq[k] } : null, to: P[k]?.it || null, src: P[k]?.from ?? null }));
    res.push({ u, P, ch, before, after });
  }
  const left = pool.filter(p => !p.taken);
  const bag = [...s.player.bag.filter(it => it.lock || !slotOf(it)), ...left.map(p => p.it)];
  return { units: res, bag, changed: res.filter(r => r.ch.length) };
}
export function applyGear(s, plan) {
  if (plan.bag.length > BAG_MAX && plan.bag.length > s.player.bag.length) return `가방이 넘친다 (${BAG_MAX}칸). 가방을 조금 비우고 다시 해 보자`;
  for (const r of plan.units) keepHp(s, r.u, () => { r.u.eq = Object.fromEntries(G_SLOTS.map(k => [k, strip(r.P[k]?.it)])); });
  s.player.bag = plan.bag;
  ensureIds(s);
  return null;
}
// 새 장비를 얻었을 때: 가장 크게 세지는 장수에게 바로 끼운다 (출전 파티 먼저). 낀 사람 이름을 돌려준다
export function autoWear(s, it) {
  const k = slotOf(it); if (!k) return null;
  const order = gearOrder(s), nParty = 1 + partyUnits(s).length;
  let best = null, bestG = 1.01;
  for (const [i, u] of order.entries()) {
    if (i >= nParty && best) break;   // 출전 파티에서 쓸 사람이 있으면 대기 장수는 보지 않는다
    if (canWear(u, { ...it, slot: k })) continue;
    const g = gearScore(s, u, { ...u.eq, [k]: strip(it) }) / gearScore(s, u);
    if (g > bestG) { bestG = g; best = u; }
  }
  if (!best) return null;
  const old = best.eq?.[k];
  keepHp(s, best, () => { best.eq = { ...best.eq, [k]: strip(it) }; });
  if (old && !toBag(s, { slot: k, ...old })) for (const [m, n] of Object.entries(salvageOf({ slot: k, ...old }))) if (n) s.player.mats[m] = (s.player.mats[m] || 0) + n;
  ensureIds(s);
  return best;
}
HOOK.autoWear = (s, it) => s.player.autoGear ? autoWear(s, it) : null;
// 자동 끼우기를 켤 때: 가방에 있던 장비(잠금 제외)도 좋은 것부터 한 번 끼워 본다. 끼운 수를 돌려준다
export function wearBag(s) {
  let n = 0;
  const list = s.player.bag.filter(it => !it.lock && !it.box && slotOf(it)).sort((a, b) => gradeOf(b) - gradeOf(a) || (b.ilv || 0) - (a.ilv || 0) || (b.plus || 0) - (a.plus || 0));
  for (const it of list) {
    const i = s.player.bag.indexOf(it); if (i < 0) continue;
    s.player.bag.splice(i, 1);
    if (autoWear(s, it)) n++; else s.player.bag.splice(i, 0, it);
  }
  return n;
}
