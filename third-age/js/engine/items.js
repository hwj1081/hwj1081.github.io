// 장비·보물, 각성·타락. DOM을 쓰지 않는다.
import { CRAFT, TREASURES, AWAKEN, FALL, itemDef, isTreasure, baseKey, plusOf, MAX_PLUS, enhanceCost } from '../data/items.js';
import { officerById } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { factionById, FACTIONS } from '../data/factions.js';
import { OFFICER_SKILLS } from '../data/skills.js';
import { j } from '../josa.js';
import { hasGood } from './realm.js';
export const craftPrice = (st, k, fid = st.player) => Math.round((CRAFT[k]?.cost || 0) * (hasGood(st, fid, 'iron') ? 0.8 : 1));
export const enhancePrice = (st, k, fid = st.player) => Math.round(enhanceCost(k) * (hasGood(st, fid, 'iron') ? 0.8 : 1));

const SL = ['w', 'a', 't'];
const mk = st => st.date.y * 12 + st.date.m;

// 처음 배치 (새 판, 또는 M6 저장을 불러올 때)
export function initItems(st) {
  for (const o of Object.values(st.officers)) o.eq ||= { w: null, a: null, t: null };
  for (const f of Object.keys(st.factions)) st.factions[f].inv ||= [];
  st.loose ||= {};
  for (const [k, T] of Object.entries(TREASURES)) {
    if (owner(st, k)) continue;
    const o = T.at.o && st.officers[T.at.o];
    if (o && !['dead', 'captive'].includes(o.status) && !o.eq[T.slot]) o.eq[T.slot] = k;
    else if (T.at.f && st.factions[T.at.f]?.alive) st.factions[T.at.f].inv.push(k);
    else { const c = (o && o.city) || officerById[T.at.o]?.city || 'rivendell'; (st.loose[c] ||= []).push(k); }
  }
}

// 보물이 지금 어디에 있는가
export function owner(st, k) {
  for (const [id, o] of Object.entries(st.officers)) if (o.eq && SL.some(s => o.eq[s] === k)) return { o: id };
  for (const [f, F] of Object.entries(st.factions)) if (F.inv?.includes(k)) return { f };
  for (const [c, l] of Object.entries(st.loose || {})) if (l.includes(k)) return { c };
  return null;
}

export const gear = live => SL.map(s => live?.eq?.[s]).filter(Boolean).map(itemDef).filter(Boolean);

// 장비를 더한 능력치
export function stats(live) {
  const s = [...live.s];
  for (const g of gear(live)) g.s?.forEach((v, i) => { s[i] = Math.max(1, Math.min(120, s[i] + v)); });
  return s;
}
// 전투에 쓰는 장비 효과
export function gearFx(live) {
  const fx = { out: 1, in: 1, vsShadow: 1, morale: 0, dodge: 0, fear: 0, heal: 0 };
  for (const g of gear(live)) {
    if (g.out) fx.out *= g.out; if (g.in) fx.in *= g.in; if (g.vsShadow) fx.vsShadow *= g.vsShadow;
    fx.morale += g.morale || 0; fx.dodge += g.dodge || 0; fx.fear += g.fear || 0; fx.heal += g.heal || 0;
  }
  return fx;
}
// 지금 쓰는 전투 기술 (각성·타락이면 바뀐다)
export function battleSkill(st, id) {
  const o = st.officers[id];
  if (o.fall && FALL[id]) return FALL[id].skill;
  if (o.aw && AWAKEN[id]) return AWAKEN[id].skill;
  return OFFICER_SKILLS[id]?.[0] || null;
}
export const formName = (st, id) => { const o = st.officers[id]; return o.fall ? FALL[id]?.name : o.aw ? AWAKEN[id]?.name : null; };
export const artKey = (st, id) => { const o = st.officers[id]; return o?.fall ? 'fall-' + FALL[id].key : o?.aw ? 'aw-' + AWAKEN[id].key : null; };

// 장비 바꾸기 ----------------------------------------------------------
export function canEquip(st, id, fid = st.player) {
  const o = st.officers[id];
  return o && o.faction === fid && ['serving', 'injured'].includes(o.status);
}
export function equip(st, id, k) {
  const o = st.officers[id], F = st.factions[o.faction], d = itemDef(k);
  if (!d || !canEquip(st, id, o.faction) || !F.inv.includes(k)) return null;
  F.inv.splice(F.inv.indexOf(k), 1);
  if (o.eq[d.slot]) F.inv.push(o.eq[d.slot]);
  o.eq[d.slot] = k;
  return `${j(officerById[id].name, '이/가')} ${j(d.name, '을/를')} 갖추었다.`;
}
export function unequip(st, id, slot) {
  const o = st.officers[id];
  if (!o.eq[slot] || !canEquip(st, id, o.faction)) return null;
  st.factions[o.faction].inv.push(o.eq[slot]); o.eq[slot] = null;
  return true;
}

// 대장간 -------------------------------------------------------------
export function smithLevel(st, fid = st.player) {
  let lv = 0, n = 0;
  for (const cs of Object.values(st.cities)) {
    if (cs.owner !== fid) continue;
    const b = cs.buildings.find(x => x?.type === 'smithy');
    if (b) { lv = Math.max(lv, b.lv); n++; }
  }
  return { lv, n };
}
export const craftLeft = (st, fid = st.player) => {
  const used = st.factions[fid].crafted?.m === mk(st) ? st.factions[fid].crafted.n : 0;
  return smithLevel(st, fid).n - used;
};
export function canCraft(st, k, fid = st.player) {
  const d = CRAFT[k];
  return !!d && smithLevel(st, fid).lv >= d.tier && craftLeft(st, fid) > 0 && st.factions[fid].gold >= craftPrice(st, k, fid);
}
// 강화: 갖춘 만든 장비를 한 단계 (대장간 필요, 이번 달 만들기 횟수를 하나 쓴다)
export function canEnhance(st, id, slot, fid = st.player) {
  const k = st.officers[id]?.eq?.[slot];
  return !!k && !!CRAFT[baseKey(k)] && plusOf(k) < MAX_PLUS && smithLevel(st, fid).lv >= 1 && craftLeft(st, fid) > 0 && st.factions[fid].gold >= enhancePrice(st, k, fid);
}
export function enhance(st, id, slot, fid = st.player) {
  if (!canEnhance(st, id, slot, fid)) return null;
  const o = st.officers[id], k = o.eq[slot], F = st.factions[fid];
  F.gold -= enhancePrice(st, k, fid);
  F.crafted = { m: mk(st), n: (F.crafted?.m === mk(st) ? F.crafted.n : 0) + 1 };
  o.eq[slot] = baseKey(k) + '+' + (plusOf(k) + 1);
  return `대장장이가 ${j(CRAFT[baseKey(k)].name, '을/를')} 다시 벼려 냈다 (+${plusOf(k) + 1}).`;
}
export function craft(st, k, fid = st.player) {
  if (!canCraft(st, k, fid)) return null;
  const F = st.factions[fid], d = CRAFT[k];
  F.gold -= craftPrice(st, k, fid); F.inv.push(k);
  F.crafted = { m: mk(st), n: (F.crafted?.m === mk(st) ? F.crafted.n : 0) + 1 };
  return `대장간에서 ${j(d.name, '을/를')} 만들었다.`;
}

// 잡히거나 죽은 장수의 장비 ------------------------------------------------
export function strip(st, id, toFid, { lose = false } = {}) {
  const o = st.officers[id], out = [];
  if (!o.eq) return out;
  for (const s of SL) {
    const k = o.eq[s]; if (!k) continue;
    o.eq[s] = null;
    if (lose && !isTreasure(k)) continue; // 죽은 이의 보통 장비는 사라진다
    if (toFid && st.factions[toFid]) { st.factions[toFid].inv.push(k); if (isTreasure(k)) out.push(k); }
    else (st.loose[o.city] ||= []).push(k);
  }
  return out;
}

// 탐색으로 숨은 보물을 찾는다
export function findLoose(st, cityId, fid) {
  const l = st.loose?.[cityId];
  if (!l?.length) return null;
  const k = l.shift();
  st.factions[fid].inv.push(k);
  return k;
}

// 매달: AI 장비 갖추기·만들기, 각성 확인 ---------------------------------------
export function monthlyItems(st, rnd = Math.random) {
  const out = { mine: [], world: [], awaken: [] };
  for (const f of FACTIONS) {
    const F = st.factions[f.id];
    if (!F.alive || f.id === st.player) continue;
    if (F.gold > 1800 && !F.inv.length && rnd() < 0.35) {
      const { lv } = smithLevel(st, f.id);
      const k = ['w3', 'a3', 'w2', 'a2', 'w1', 'a1'].find(x => CRAFT[x].tier <= lv && F.gold - CRAFT[x].cost > 1000);
      if (k) craft(st, k, f.id);
    }
    autoEquip(st, f.id);
  }
  // 각성
  for (const [id, A] of Object.entries(AWAKEN)) {
    const o = st.officers[id];
    if (!o || o.aw || o.fall || o.status === 'dead' || !awakenReady(st, id)) continue;
    o.aw = true;
    o.s = o.s.map((v, i) => Math.min(100, v + A.s[i]));
    const t = `${j(officerById[id].name, '이/가')} 각성했다 — ${A.name}!`;
    if (o.faction === st.player) out.awaken.push(id); else out.world.push(t);
  }
  return out;
}

// 가장 좋은 장비를 힘센 장수부터
export function autoEquip(st, fid) {
  const F = st.factions[fid];
  if (!F.inv.length) return;
  const ids = Object.keys(st.officers).filter(id => canEquip(st, id, fid))
    .sort((a, b) => (st.officers[b].troops + st.officers[b].s[0] * 30) - (st.officers[a].troops + st.officers[a].s[0] * 30));
  const val = k => { const d = itemDef(k); return d ? d.s.reduce((a, b) => a + b, 0) + ((d.out || 1) - 1) * 100 + (1 - (d.in || 1)) * 100 + (d.morale || 0) : 0; };
  for (const k of [...F.inv].sort((a, b) => val(b) - val(a))) {
    const d = itemDef(k);
    const who = ids.find(id => { const cur = st.officers[id].eq[d.slot]; return !cur || val(cur) < val(k); });
    if (who) equip(st, who, k);
  }
}

function awakenReady(st, id) {
  const o = st.officers[id], f = o.faction, R = st.ring;
  const owns = c => f && st.cities[c]?.owner === f;
  const dead = x => ['dead', 'captive'].includes(st.officers[x]?.status);
  switch (id) {
    case 'gandalf': return !!o.awakened;
    case 'aragorn': return !!f && o.level >= 4 && Object.values(o.eq || {}).includes('anduril') && owns('minas-tirith');
    case 'eomer': return !!f && o.level >= 4 && (st.factions[f]?.ruler === 'eomer' || dead('theoden'));
    case 'faramir': return !!f && o.level >= 4 && R?.stage === 'destroyed';
    case 'eowyn': return !!f && (o.slewWraith || o.level >= 7);
    case 'gimli': return !!f && o.level >= 5 && owns('helms-deep');
    case 'legolas': return !!f && o.level >= 5 && (R?.stage === 'destroyed' || owns('henneth-annun'));
    case 'sam': return ['cirith', 'doom', 'destroyed'].includes(R?.stage) && o.status !== 'dead' && (o.status === 'quest' || R.stage === 'destroyed');
    case 'merry': return f === 'rohan' && o.level >= 4;
  }
  return false;
}

// 타락 (반지에 무너진 군주, 원정대의 보로미르)
export function fall(st, id) {
  const o = st.officers[id], F = FALL[id];
  if (!o || !F || o.fall) return null;
  o.fall = true; o.aw = false;
  o.s = o.s.map((v, i) => Math.max(1, Math.min(100, v + F.s[i])));
  return `${j(officerById[id].name, '이/가')} 무너졌다 — ${F.name}.`;
}

export const itemText = k => {
  const d = itemDef(k); if (!d) return '';
  const S = ['무용', '통솔', '지력', '정치', '매력'];
  const p = [];
  d.s?.forEach((v, i) => { if (v) p.push(`${S[i]} ${v > 0 ? '+' : ''}${v}`); });
  if (d.out && d.out !== 1) p.push(`피해 +${Math.round((d.out - 1) * 100)}%`);
  if (d.in && d.in !== 1) p.push(`받는 피해 −${Math.round((1 - d.in) * 100)}%`);
  if (d.vsShadow) p.push(`어둠에게 +${Math.round((d.vsShadow - 1) * 100)}%`);
  if (d.morale) p.push(`사기 +${d.morale}`);
  if (d.dodge) p.push(`회피 ${Math.round(d.dodge * 100)}%`);
  if (d.fear) p.push(`적 사기 −${d.fear}/합`);
  if (d.heal) p.push('부상 회복 빠름');
  return p.join(' · ');
};
