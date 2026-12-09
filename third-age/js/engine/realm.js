// 나라 살림 (M14): 특산·교역, 질서와 소요, 무너진 세력의 부활. DOM을 쓰지 않는다.
import { CITIES, cityById } from '../data/cities.js';
import { factionById, FACTIONS } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { GOODS, CITY_GOOD, TRADE_PER_GOOD, TRADE_PER_PARTNER } from '../data/goods.js';
import { link, level, bump } from './diplomacy.js';
import { chron } from './chronicle.js';
import { j } from '../josa.js';

const mk = st => st.date.y * 12 + st.date.m;
const fn = f => factionById[f]?.name || '중립';
const clamp = v => Math.max(0, Math.min(100, Math.round(v)));

// 특산 -------------------------------------------------------------------
export const goodOf = city => CITY_GOOD[city] || null;
export function goodsOf(st, fid) {
  const s = new Set();
  if (!fid) return s;
  for (const [c, cs] of Object.entries(st.cities)) if (cs.owner === fid && CITY_GOOD[c]) s.add(CITY_GOOD[c]);
  return s;
}
export const hasGood = (st, fid, g) => !!fid && Object.entries(st.cities).some(([c, cs]) => cs.owner === fid && CITY_GOOD[c] === g);

// 교역 상대: 살아 있는 우호·동맹 세력
export const partners = (st, fid) => Object.keys(st.factions).filter(f => f !== fid && st.factions[f].alive && ['ally', 'friend'].includes(level(st, fid, f)));
// 이번 달 교역 수입 {gold, goods:[받는 특산], partners:[...]}
export function tradeIncome(st, fid) {
  const mine = goodsOf(st, fid), ps = partners(st, fid), got = new Set();
  for (const p of ps) for (const g of goodsOf(st, p)) if (!mine.has(g)) got.add(g);
  let harbor = 0;
  for (const cs of Object.values(st.cities)) if (cs.owner === fid) harbor += cs.buildings.find(b => b?.type === 'harbor')?.lv || 0;
  const base = got.size * TRADE_PER_GOOD + ps.length * TRADE_PER_PARTNER;
  return { gold: Math.round(base * (1 + 0.15 * harbor)), goods: [...got], partners: ps, harbor };
}

// 건물 칸: 인구가 많은 성일수록 많다 (6~8칸)
export const slotCount = city => 6 + (cityById[city]?.pop >= 3 ? 1 : 0) + (cityById[city]?.pop >= 5 ? 1 : 0);
export function padSlots(st) {
  for (const [c, cs] of Object.entries(st.cities)) while (cs.buildings.length < slotCount(c)) cs.buildings.push(null);
}
export const HARBOR_CITIES = new Set(['umbar', 'dol-amroth', 'grey-havens', 'pelargir', 'esgaroth', 'osgiliath', 'dale', 'carrock']);

// 질서 -------------------------------------------------------------------
// 질서는 성을 얼마나 단단히 쥐고 있는가. 수비대·태수의 통솔·사당·수도면 오르고, 막 빼앗은 성은 낮다.
// 낮으면 수입이 줄고, 민심까지 낮으면 소요가 일어난다.
export function orderParts(st, city, fx = {}) {
  const cs = st.cities[city], parts = [['기본', 30]];
  const gov = cs.governor && st.officers[cs.governor]?.city === city ? cs.governor : null;
  if (gov) parts.push(['태수', Math.round(st.officers[gov].s[1] / 6)]);
  const lv = Math.min(15, Math.round((cs.levy || 0) / 200));
  if (lv) parts.push(['수비대', lv]);
  if (fx.order) parts.push(['사당', fx.order]);
  if (factionById[cs.owner]?.capital === city) parts.push(['수도', 8]);
  if (cs.owner && cityById[city].owner && cityById[city].owner !== cs.owner && st.factions[cityById[city].owner] && !st.factions[cityById[city].owner].alive) parts.push(['옛 왕가를 그리워함', -10]);
  return parts;
}
export const orderTarget = (st, city, fx) => clamp(orderParts(st, city, fx).reduce((n, [, v]) => n + v, 0));
export const orderOf = (st, city) => st.cities[city].order ?? 60;
// 질서에 따른 수입 배율 (질서 0 → 0.75, 60 이상 → 1)
export const orderMul = order => Math.min(1, 0.75 + order / 240);

// 매달: 질서가 목표로 3씩 다가간다. 질서·민심이 모두 낮으면 소요
export function monthlyOrder(st, cityFx, rnd = Math.random) {
  const out = { mine: [], world: [], unrest: [] };
  for (const c of CITIES) {
    const cs = st.cities[c.id];
    if (!cs.owner) continue;
    cs.order ??= 60;
    const t = orderTarget(st, c.id, cityFx(st, c.id));
    cs.order = clamp(cs.order + Math.sign(t - cs.order) * Math.min(3, Math.abs(t - cs.order)));
    if (hasGood(st, cs.owner, 'wine')) cs.morale = clamp(cs.morale + 1);
    if (cs.order < 30 && cs.morale < 45 && rnd() < 0.12) {
      if (cs.owner === st.player) { if (!(st.pending || []).some(p => p.id === 'unrest')) out.unrest.push(c.id); }
      else { cs.levy = Math.round((cs.levy || 0) * 0.6 / 100) * 100; cs.morale = clamp(cs.morale - 4); out.world.push(`${c.name}에서 소요가 일어났다. ${fn(cs.owner)}의 수비대가 흩어졌다.`); }
    }
  }
  return out;
}

// 성을 새로 얻었을 때
export function onCapture(st, city) { st.cities[city].order = 20; st.cities[city].levy ||= 0; }

// 부활 -------------------------------------------------------------------
// 무너진 세력의 옛 장수(재야)가 살아 있고, 그 세력의 옛 성이 흔들리면 옛 왕가가 다시 일어선다.
export const heirsOf = (st, f) => Object.keys(st.officers).filter(id => officerById[id]?.faction === f && st.officers[id].status === 'free' && !st.officers[id].returnAt)
  .sort((a, b) => rankV(b) - rankV(a) || st.officers[b].s[4] - st.officers[a].s[4]);
const RV = { L: 4, H: 3, E: 2, N: 1 };
const rankV = id => RV[officerById[id].rank] || 0;
export const homeCities = f => CITIES.filter(c => c.owner === f).map(c => c.id);
// 플레이어 휘하에 있는 옛 장수 (플레이어가 왕가를 다시 세울 때)
export const exilesWithUs = (st, f) => Object.keys(st.officers).filter(id => officerById[id]?.faction === f && st.officers[id].faction === st.player && ['serving', 'injured'].includes(st.officers[id].status) && st.factions[st.player].ruler !== id);

export function revive(st, f, city, rulerId, { patron = null } = {}) {
  const F = st.factions[f], cs = st.cities[city], old = cs.owner;
  Object.assign(F, { alive: true, ruler: rulerId, gold: Math.max(F.gold || 0, 900), food: Math.max(F.food || 0, 2500), heir: null });
  F.inv ||= [];
  // 그 성에 있던 다른 세력의 장수는 이웃 아군 성으로 물러난다 (없으면 재야)
  for (const [id, o] of Object.entries(st.officers)) {
    if (o.city !== city || !o.faction || o.faction === f || ['dead', 'captive'].includes(o.status)) continue;
    const back = Object.keys(st.cities).find(c => c !== city && st.cities[c].owner === o.faction);
    if (back) o.city = back; else Object.assign(o, { faction: null, status: 'free', troops: 0 });
  }
  Object.assign(cs, { owner: f, governor: rulerId, general: null, advisor: null, policy: null, morale: 70, order: 55 });
  cs.levy = 1500;
  // 흩어졌던 옛 장수들이 모인다
  const back = [rulerId, ...heirsOf(st, f).filter(id => id !== rulerId).slice(0, 4)];
  for (const id of back) Object.assign(st.officers[id], { faction: f, status: 'serving', city, hidden: false, loyalty: 90, troops: id === rulerId ? 2500 : 1200, train: 55, heldBy: null });
  // 관계
  for (const g of FACTIONS) { const L = link(st, f, g.id); if (L) { L.ally = false; L.truce = 0; } }
  if (old && link(st, f, old)) { const L = link(st, f, old); if (patron === old) { L.v = 80; L.ally = true; } else L.v = -70; }
  if (patron && patron !== old && link(st, f, patron)) { const L = link(st, f, patron); L.v = 70; L.ally = true; }
  chron(st, patron === st.player || old === st.player ? st.player : null, '부활', `${j(fn(f), '이/가')} ${cityById[city].name}에서 다시 일어섰다. 군주는 ${officerById[rulerId].name}.`);
  return back.length;
}

// 매달 AI가 쥔 옛 성에서 반란으로 일어선다 (플레이어 성이면 사건)
export function monthlyRevival(st, rnd = Math.random) {
  const out = { world: [], events: [] };
  st.fallenAt ||= {};
  for (const f of FACTIONS) {
    const F = st.factions[f.id];
    if (!F || F.alive || f.id === st.player) { if (F?.alive) delete st.fallenAt[f.id]; continue; }
    st.fallenAt[f.id] ??= mk(st);
    if (mk(st) - st.fallenAt[f.id] < 6) continue;
    const heirs = heirsOf(st, f.id);
    if (!heirs.length) continue;
    const shaky = homeCities(f.id).filter(c => st.cities[c].owner && orderOf(st, c) < 45);
    if (!shaky.length || rnd() > 0.06) continue;
    const c = shaky.sort((a, b) => orderOf(st, a) - orderOf(st, b))[0];
    if (st.cities[c].owner === st.player) { if (!(st.pending || []).some(p => p.id === 'uprising')) out.events.push({ id: 'uprising', f: f.id, city: c, who: heirs[0] }); continue; }
    const old = st.cities[c].owner;
    revive(st, f.id, c, heirs[0]);
    out.world.push(`${cityById[c].name}에서 반란! ${j(officerById[heirs[0]].name, '이/가')} ${j(fn(old), '을/를')} 몰아내고 ${j(fn(f.id), '을/를')} 다시 세웠다.`);
  }
  return out;
}

export { GOODS, CITY_GOOD };
