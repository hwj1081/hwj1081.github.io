// 자동전투 시뮬레이션. 실시간으로 step(dt)을 호출해 진행하고, 화면은 돌려받은 사건으로 연출한다.
import { SKILLS, UNITS, ENEMIES, ROLES, ROLE_TRAIT, roleOf, formationsOf, TRAIT_LEVEL, ROW, CRIT_MULT, growth, foeTier, DIFF, MYTH } from './data.js';
import { battleWeather } from './season.js';
import { unitStats, unitName, enemyDef, unitRarity, unitSkill, unitTier, partyBonds, unlock } from './engine.js';
import { baseSub } from './gear.js';

const ACT_TIME = 32;      // spd 10이면 3.2초마다 행동
const SP_ATTACK = 22, SP_HIT = 8;
// 역할: 방패·돌격은 근접(앞줄), 사격·책사·의원은 뒷줄
const MELEE = { grd: 1, asl: 1 };
export const defaultRow = role => ROLES[role]?.front ? 'f' : 'b';
export const TAUNT = 0.5, GUARD_CUT = 0.85;   // GUARD_CUT: 옛 방패 피해 감소 (v0.14부터 막기 능력치로 바뀜)
export function traitOf(tid, lv, rarity) {
  const T = UNITS[tid]; if (!T) return null;
  return (rarity >= 3 || lv >= TRAIT_LEVEL) ? ROLE_TRAIT[roleOf(T)] : null;
}

export const PARTY_SCALE = 0.15;
// 파티가 클수록 적도 세진다: 4명을 넘는 한 명당 적 체력 +20% (공격은 그 1/3) — 5명 1.2배 … 8명 1.8배.
// 출전 5~8명으로 되돌린 뒤 너무 쉬워져서 (예전 5명 넘는 한 명당 +15%). 막 시작한 일행(장비 없음)도 막히지 않는 선에서 고른 값
// (모의전: 새로 시작 18가지 모두 Lv20까지, 장비 갖춘 Lv5 일행 3단계 사냥 승률 100%→75%, 우두머리 63%→46%). PB는 모의전에서 바꿔 보려고 내보낸다
export const PB = { base: 4, k: 0.2 };
export const partyBig = n => 1 + PB.k * Math.max(0, n - PB.base);
// 협동 보스·이번 주 원정은 6명 기준으로 따로 맞춘 세기라 예전 보정(5명 넘는 한 명당 +15%)을 쓴다
export const partyBigOld = n => 1 + PARTY_SCALE * Math.max(0, n - 5);
export const bigUp = (f, big) => { f.maxHp = f.hp = Math.round(f.maxHp * big); f.atk = Math.round(f.atk * (1 + (big - 1) / 3)); };
export function createBattle(s, partyUnits, enemyList) {
  const allies = partyUnits.map((u, i) => {
    const st = unitStats(s, u), T = UNITS[u.tid];
    return mk({ id: 'a' + i, uid: u.uid, side: 'a', tid: u.tid, name: unitName(s, u), cls: T.cls, role: roleOf(T), maxHp: st.hp, hp: u.hp,
      atk: st.atk, def: st.def, spd: st.spd, skill: unitSkill(u), rarity: unitRarity(u), tier: unitTier(u), atier: u.mythic || u.awakened ? 4 : unitTier(u), nation: T.nation, mark: T.mark,
      row: u.row || defaultRow(roleOf(T)), trait: traitOf(u.tid, u.lv, unitRarity(u)), lv: u.lv,
      skm: u.mythic ? MYTH.skill : 1, crit: st.crit || 0, spm: 1 + (st.sp || 0), drain: st.drain || 0, ward: st.ward || 0,
      eva: st.eva, cdmg: st.cdmg, block: st.block, pierce: st.pierce, weak: st.weak, heal: st.heal });
  });
  // 줄은 넷까지: 넘치면 다른 줄로
  // 동료에게 빌린 지원군(온라인): 빌릴 때 찍어 둔 능력치로 함께 싸운다. 경험치·부상 없음
  const G = s.guest;
  if (G && G.snap && (G.until ?? 0) >= s.day && !G.off) allies.push(fromSnap([G.snap], 'a', 'g')[0]);
  for (const r of ['f', 'b']) allies.filter(f => f.row === r).slice(4).forEach(f => { f.row = r === 'f' ? 'b' : 'f'; });
  const enemies = enemyList.map((e, i) => mkEnemy(e, 'e' + i));
  // 날씨: 비·눈·안개가 양쪽 모두에 작게 영향 (v0.33)
  const bw = s && s.player ? battleWeather(s.day, s.player.travel ? s.player.travel.to : s.player.city) : null;
  // 파티가 5명보다 많으면 적도 한 명당 체력 +15%, 공격 +5% (큰 공격은 아군 모두를 치므로 공격은 조금만)
  const big = enemyList.some(e => e.big0) ? partyBigOld(allies.length) : partyBig(allies.length);
  if (big > 1) for (const f of enemies) bigUp(f, big);
  // 인연: 나라 보너스(공격·방어)와 역사 인연 효과를 아군 전체에
  const bond = partyBonds(s, partyUnits);
  const np = bond.nation?.pct || 0, e = bond.eff;
  if (bond.bonds.length) unlock(s, 'bond');
  for (const f of allies) {
    f.atk = Math.round(f.atk * (1 + np + e.atk)); f.def = Math.round(f.def * (1 + np));
    f.spd = Math.round(f.spd * (1 + e.spd) * 10) / 10; f.crit += e.crit; f.drain += e.drain; f.spm += e.sp;
    f.ward = Math.min(0.6, f.ward + e.ward);
  }
  // 부대 편성: 역할 조합 효과
  const forms = formationsOf(allies.map(f => f.role)), on = id => forms.some(F => F.id === id);
  for (const f of allies) {
    let a = 0, d = 0;
    let sp = 1;
    if (on('wall')) { d += 0.15; sp -= 0.05; }
    if (on('five')) { a += 0.1; d += 0.1; }
    if (on('charge') && f.role === 'asl') { a += 0.15; sp += 0.1; d -= 0.1; }
    if (on('fire')) { if (f.role === 'sht') a += 0.15; d -= 0.05; }
    if (on('plot')) a -= 0.05;
    if (on('cure')) a -= 0.05;
    if (sp !== 1) f.spd = Math.round(f.spd * sp * 10) / 10;
    f.atk = Math.round(f.atk * (1 + a)); f.def = Math.round(f.def * (1 + d));
    if (on('plot')) f.plot = true;
    if (on('cure')) f.cure = 1.3;
  }
  if (bw) for (const f of [...allies, ...enemies]) bw.mod(f);
  return { allies, enemies, t: 0, over: null, autoSkill: false, bond, extra: [], big, forms, weather: bw ? { w: bw.w, text: bw.text } : null };
}

// 온라인: 싸울 준비가 끝난 아군(인연·편성 효과까지 넣은 값)을 동료에게 보낼 수 있게 줄인다
const SNAP_KEYS = ['skm', 'tid', 'name', 'cls', 'role', 'maxHp', 'atk', 'def', 'spd', 'skill', 'rarity', 'tier', 'nation', 'mark', 'row', 'trait', 'lv',
  'crit', 'spm', 'drain', 'ward', 'eva', 'cdmg', 'block', 'pierce', 'weak', 'heal', 'plot', 'cure'];
export function snapTeam(s, units, artKey) {
  const b = createBattle({ ...s, guest: null }, units, []);
  return b.allies.map(f => { const o = {}; for (const k of SNAP_KEYS) if (f[k] !== undefined && f[k] !== null) o[k] = typeof f[k] === 'number' ? Math.round(f[k] * 1000) / 1000 : f[k];
    o.art = artKey(f.tid, f.atier ?? f.tier ?? 0); return o; });
}
// 찍어 둔 능력치 → 전투원. side 'e'면 상대편(대전), 'a'면 지원군
export function fromSnap(list, side, pre = side) {
  return list.map((x, i) => mk({ ...x, name: side === 'a' ? `${x.name}(지원)` : x.name, id: pre + i, side, hp: x.maxHp, uid: null, isUnit: true, guest: side === 'a', art: x.art }));
}

// 싸우기 전 적 미리 보기 (신화 시련 그림자 정보)
export const previewFoe = e => mkEnemy(e, 'p');
function mkEnemy(e, id) {
  const D = enemyDef(e), m = growth(e.lv, 0.07) * (e.ft ?? foeTier(e.lv)) * (e.mult || 1) * DIFF.foe;   // ft: 사냥은 따라잡기를 사냥 곡선에 합쳤다 (engine tierFix)
  const ab = [...(D.ab || [])];
  if (D.summon && D.boss && !ab.includes('summon')) ab.push('summon');
  return mk({ id, side: 'e', tid: e.tid || D.tid || e.eid, name: D.name, cls: D.cls, role: roleOf(D), maxHp: Math.round(D.hp * m * (e.hpm || 1)), hp: Math.round(D.hp * m * (e.hpm || 1)),
    atk: Math.round(D.atk * m), def: Math.round(D.def * m), spd: D.spd, skill: D.skill, boss: !!D.boss, chief: !!D.chief, nation: D.nation || D.fam, fam: D.fam, mark: D.mark, lv: e.lv, isUnit: !!UNITS[e.tid || e.eid],
    row: defaultRow(roleOf(D)), trait: D.boss ? ROLE_TRAIT[roleOf(D)] : null, ab, summon: D.summon, split: D.split, mult: e.mult, art: D.art, ...foeSub(D, !!UNITS[e.tid || e.eid]) });
}
// 적 장수(병종)는 아군과 같은 능력치, 도적·요괴는 역할 고유 능력치만
// 2026-12-16 요괴 의원(여우 요괴 등)은 치료가 약하다(35%): 뒷줄에 숨어 계속 치료해 Lv40~80 승률이 92%→68%로 꺾이던 것 (봇)
const FOE_HEAL = 0.35, FOE_HEAL_AT = 0.5;
function foeSub(D, unit) { const o = baseSub(D); return unit ? o : { block: o.block, pierce: o.pierce, weak: o.weak, heal: o.heal * FOE_HEAL, cdmg: o.cdmg }; }
const has = (f, a) => f.ab?.includes(a);

// 싸움 도중 적이 새로 나온다 (분열, 부하 부르기). 한 번에 살아 있는 적은 여섯까지
function spawn(b, from, eid, lv, ev) {
  if (alive(b.enemies).length >= 6 || !ENEMIES[eid]) return;
  const e = { eid, lv: Math.max(1, lv), spawn: true, mult: from.mult };
  const f = mkEnemy(e, 'e' + b.enemies.length);
  f.gauge = 30;
  if (b.big > 1) bigUp(f, b.big);
  b.enemies.push(f); b.extra.push(e);
  ev.push({ type: 'spawn', id: f.id });
}

// 행동 뒤 특수 능력 처리: 도주, 분열, 부하 부르기
function reactions(b, ev) {
  for (const f of [...b.enemies]) {
    if (f.hp <= 0) {
      if (has(f, 'split') && !f.splitDone) { f.splitDone = true; ev.push({ type: 'tag', id: f.id, text: '분열!' }); spawn(b, f, f.split, f.lv, ev); }
      continue;
    }
    if (has(f, 'flee') && !f.fleeTried && f.hp < f.maxHp * 0.3) {
      f.fleeTried = true;
      if (Math.random() < 0.4) { f.hp = 0; f.fled = true; ev.push({ type: 'tag', id: f.id, text: '도주' }); ev.push({ type: 'die', id: f.id, fled: true }); continue; }
    }
    if (has(f, 'summon') && !f.summoned && f.hp < f.maxHp / 2) {
      f.summoned = true; ev.push({ type: 'tag', id: f.id, text: '부하를 불렀다' });
      for (let i = 0; i < (f.boss ? 2 : 1); i++) spawn(b, f, f.summon, f.lv - 2, ev);
    }
  }
}

// 독: 1초마다 피해, 6초 동안
function poisonTick(b, dt, ev) {
  for (const t of b.allies) {
    const p = t.poison;
    if (!p || t.hp <= 0) continue;
    if (b.t >= p.until) { t.poison = null; continue; }
    p.acc += dt;
    if (p.acc >= 1) {
      p.acc -= 1;
      const d = Math.max(1, Math.round(p.dps * (1 - (t.ward || 0))));
      t.hp = Math.max(0, t.hp - d);
      ev.push({ type: 'dot', id: t.id, dmg: d });
      if (t.hp <= 0) { t.poison = null; ev.push({ type: 'die', id: t.id }); }
    }
  }
}

function mk(f) {
  return { ...f, gauge: f.trait === 'charge' ? 92 : Math.random() * 60, sp: f.side === 'a' ? 20 : 0, buffAtk: 0, buffDef: 0, buffUntil: 0, acts: 0, charging: false, enraged: false, struck: false };
}
const spGain = (f, n) => { f.sp = Math.min(100, f.sp + n * (f.trait === 'focus' ? 1.5 : 1) * (f.spm || 1)); };

const alive = list => list.filter(f => f.hp > 0);
const foesOf = (b, f) => f.side === 'a' ? b.enemies : b.allies;
const friendsOf = (b, f) => f.side === 'a' ? b.allies : b.enemies;

// 약점 (v0.21): 적 무리마다 약한 역할이 있다. 그 역할로 치면 1.3배 (옛 병종 상성은 v0.13에 없앴다)
export const WEAK_OF = { thief: 'asl', pirate: 'sht', beast: 'sht', yokai: 'tac' };
export const WEAK_MULT = 1.3;
export function advantage(att, def) { return att?.side === 'a' && def?.fam && WEAK_OF[def.fam] === att.role ? WEAK_MULT : 1; }
// 필살기 연계 (v0.21, 2026-12-16 여덟 연계): 다른 아군의 필살기 뒤 2초 안에 쓰면 한 단계마다 +15% (2연계 +15% … 8연계 +105%)
export const CHAIN_WIN = 2, CHAIN_STEP = 0.15, CHAIN_MAX = 7;
const weak = (b, f) => b.t < (f.weakUntil || 0);

// 격전: 싸움이 길어지면 서로 지쳐 피해는 커지고 회복은 줄어든다 (끝없는 버티기 방지)
export const FATIGUE_T = 90;
const fatigue = b => 1 + Math.max(0, b.t - FATIGUE_T) / 15;
function damage(b, att, def, power) {
  const adv = advantage(att, def);
  const atk = att.atk * (1 + (b.t < att.buffUntil ? att.buffAtk : 0)) * (weak(b, att) ? 1 - att.weakPct / 2 : 1);
  const dfn = def.def * (1 + (b.t < def.buffUntil ? def.buffDef : 0)) * (weak(b, def) ? 1 - def.weakPct : 1) * (1 - (att.pierce || 0));
  const guard = b.t < def.buffUntil && def.guard ? 1 - def.guard : 1;
  const crit = !!att.crit && Math.random() < att.crit;
  const block = !!def.block && Math.random() < def.block;
  const d = Math.max(1, Math.round(atk * power * adv * (60 / (60 + dfn * 4)) * (0.9 + Math.random() * 0.2) * guard * (crit ? att.cdmg || CRIT_MULT : 1) * (1 - (def.ward || 0)) * (block ? BLOCK_CUT : 1) * fatigue(b)));
  def.hp = Math.max(0, def.hp - d);
  att.dealt = (att.dealt || 0) + d; def.taken = (def.taken || 0) + d;   // 전투 기록
  if (att.drain && att.hp > 0) att.hp = Math.min(att.maxHp, att.hp + Math.round(d * att.drain));
  spGain(def, SP_HIT);
  return { d, adv, crit, block };
}
export const BLOCK_CUT = 0.5;

function chooseTarget(b, f, skill = false) {
  let foes = alive(foesOf(b, f));
  if (!foes.length) return null;
  // 큰 공격을 준비하는 보스가 있으면 아군 필살기는 그쪽을 노린다
  if (skill && f.side === 'a') { const c = foes.find(e => e.charging); if (c) return c; }
  // 방패의 도발: 앞줄에 선 방패가 있으면 반쯤은 그쪽으로 끌려간다 (필살기는 예외, 뒷줄 방패는 끌지 못함)
  if (!skill) { const g = foes.filter(e => e.role === 'grd' && e.row === 'f'); if (g.length && Math.random() < TAUNT) return g[Math.floor(Math.random() * g.length)]; }
  // 근접 공격은 앞줄이 살아 있으면 거의 앞줄만 노린다 (2026-12-15: 뒷줄이 지켜지지 않아 줄이 의미 없던 것)
  if (MELEE[f.role]) { const front = foes.filter(e => e.row === 'f'); if (front.length && Math.random() < ROW.frontBias) foes = front; }
  if (Math.random() < 0.4) return foes.reduce((a, e) => e.hp < a.hp ? e : a);
  return foes[Math.floor(Math.random() * foes.length)];
}

function attack(b, f, ev, again = false) {
  const t = chooseTarget(b, f);
  if (!t) return;
  if ((has(t, 'evade') && Math.random() < 0.2) || (t.eva && Math.random() < t.eva)) { spGain(f, SP_ATTACK / 2); ev.push({ type: 'tag', id: t.id, text: '회피' }); return; }
  let power = MELEE[f.role] && f.row === 'b' ? ROW.backMelee : 1;
  if (f.trait === 'charge' && !f.struck) { power *= 1.5; f.struck = true; }
  const r = damage(b, f, t, power);
  spGain(f, SP_ATTACK);
  ev.push({ type: 'hit', from: f.id, to: t.id, dmg: r.d, adv: r.adv, crit: r.crit, block: r.block });
  if (t.hp <= 0) { ev.push({ type: 'die', id: t.id }); afterHit(b, t, ev); return; }
  // 책사: 때린 적을 약하게 (연환계면 더 깊고 길게)
  if (f.role === 'tac') {
    if (!weak(b, t)) ev.push({ type: 'tag', id: t.id, text: '약화' });
    t.weakUntil = b.t + (f.plot ? 9 : 6); t.weakPct = Math.min(0.6, (f.weak || 0.2) + (f.plot ? 0.1 : 0));
  }
  if (has(f, 'poison') && t.side === 'a') {
    if (!t.poison) ev.push({ type: 'tag', id: t.id, text: '중독' });
    t.poison = { until: b.t + 6, dps: Math.max(1, Math.round(f.atk * 0.2)), acc: t.poison?.acc || 0 };
  }
  afterHit(b, t, ev);
  if (t.trait === 'counter' && Math.random() < 0.25 && f.hp > 0) {
    const c = damage(b, t, f, 0.6);
    ev.push({ type: 'hit', from: t.id, to: f.id, dmg: c.d, adv: c.adv, crit: c.crit, tag: '반격' });
    if (f.hp <= 0) ev.push({ type: 'die', id: f.id });
  }
  if (!again && f.trait === 'double' && Math.random() < 0.2 && f.hp > 0) { ev.push({ type: 'tag', id: f.id, text: '연사' }); attack(b, f, ev, true); }
}

// 보스: 체력이 절반 아래로 내려가면 분노
function afterHit(b, t, ev) {
  if (t.boss && !t.enraged && t.hp > 0 && t.hp < t.maxHp / 2) {
    t.enraged = true; t.atk = Math.round(t.atk * 1.25); t.spd = Math.round(t.spd * 1.2 * 10) / 10;
    ev.push({ type: 'enrage', id: t.id });
  }
}

// 보스 차례: 다섯 번에 한 번 큰 공격을 모으고, 다음 차례에 아군 전체를 친다. 그 사이 아군 필살기에 맞으면 끊긴다
function bossTurn(b, f, ev) {
  f.acts++;
  if (f.charging) {
    f.charging = false;
    ev.push({ type: 'heavy', id: f.id });
    for (const t of alive(b.allies)) {
      const r = damage(b, f, t, 1.15);
      ev.push({ type: 'hit', from: f.id, to: t.id, dmg: r.d, adv: r.adv, crit: r.crit, skill: true });
      if (t.hp <= 0) ev.push({ type: 'die', id: t.id });
    }
    return true;
  }
  if (f.acts % 5 === 4) { f.charging = true; ev.push({ type: 'charge', id: f.id }); return true; }
  return false;
}

export function canSkill(f) { return f.hp > 0 && f.sp >= 100 && f.skill; }

export function useSkill(b, id) {
  const f = [...b.allies, ...b.enemies].find(x => x.id === id);
  const ev = [];
  if (!f || !canSkill(f) || b.over) return ev;
  const S = SKILLS[f.skill];
  f.sp = 0;
  ev.push({ type: 'skill', id: f.id, name: S.name, side: f.side });
  let cm = f.skm || 1;
  if (f.side === 'a') {
    b.chain = b.t - (b.chainT ?? -99) <= CHAIN_WIN && b.chainBy !== f.id ? Math.min(CHAIN_MAX, (b.chain || 0) + 1) : 0;
    b.chainT = b.t; b.chainBy = f.id;
    if (b.chain) { cm *= 1 + CHAIN_STEP * b.chain; b.chains = (b.chains || 0) + 1; ev.push({ type: 'chain', id: f.id, n: b.chain + 1, pct: Math.round(CHAIN_STEP * b.chain * 100) }); }
  }
  const foes = alive(foesOf(b, f)), friends = alive(friendsOf(b, f));
  const hitOne = (t, p) => {
    const r = damage(b, f, t, p * cm);
    ev.push({ type: 'hit', from: f.id, to: t.id, dmg: r.d, adv: r.adv, crit: r.crit, skill: true });
    if (t.hp <= 0) ev.push({ type: 'die', id: t.id });
  };
  const hitOne2 = (t, p) => {
    hitOne(t, p);
    if (f.side === 'a' && t.charging && t.hp > 0) { t.charging = false; t.gauge = 0; ev.push({ type: 'stagger', id: t.id }); }
    afterHit(b, t, ev);
  };
  if (S.kind === 'all') foes.forEach(t => hitOne2(t, S.power));
  if (S.kind === 'single') { const t = chooseTarget(b, f, true); if (t) hitOne2(t, S.power); }
  if (S.kind === 'multi') for (let i = 0; i < S.n; i++) { const t = chooseTarget(b, f, true); if (t) hitOne2(t, S.power); }
  const hm = S.kind === 'heal' || S.heal ? healMul(b, f) : 1;
  if (S.kind === 'heal' || S.heal) friends.forEach(t => {
    const h = Math.round(t.maxHp * (S.kind === 'heal' ? S.power : S.heal) * cm * hm / fatigue(b) ** 2);
    f.healed = (f.healed || 0) + Math.min(h, t.maxHp - t.hp);   // 전투 기록: 실제로 채운 만큼
    t.hp = Math.min(t.maxHp, t.hp + h);
    ev.push({ type: 'heal', id: t.id, amt: h });
  });
  if (S.kind === 'guard' || S.guard || S.rally) friends.forEach(t => {
    t.buffUntil = b.t + 8;
    if (S.kind === 'guard' || S.guard) t.guard = S.kind === 'guard' ? S.power : S.guard;
    if (S.rally) t.buffAtk = S.rally;
    ev.push({ type: 'buff', id: t.id, text: S.rally ? '공격↑' : '방어↑' });
  });
  checkOver(b, ev);
  return ev;
}

function checkOver(b, ev) {
  if (b.over) return;
  reactions(b, ev);
  if (!alive(b.enemies).length) { b.over = 'win'; ev.push({ type: 'end', result: 'win' }); }
  else if (!alive(b.allies).length) { b.over = 'lose'; ev.push({ type: 'end', result: 'lose' }); }
}

// dt초만큼 진행하고 사건 목록을 돌려준다
export function step(b, dt) {
  const ev = [];
  if (b.over) return ev;
  b.t += dt;
  if (!b.tired && b.t >= FATIGUE_T) { b.tired = true; const f = b.enemies.find(x => x.hp > 0); if (f) ev.push({ type: 'tag', id: f.id, text: '격전! 모두 지쳐 간다' }); }
  poisonTick(b, dt, ev);
  checkOver(b, ev);
  for (const f of [...b.allies, ...b.enemies]) {
    if (f.hp <= 0 || b.over) continue;
    f.gauge += f.spd * dt * 100 / ACT_TIME;
    if (f.gauge >= 100) {
      f.gauge -= 100;
      if (has(f, 'regen') && f.hp < f.maxHp) { const h = Math.round(f.maxHp * 0.05 / fatigue(b) ** 2); f.hp = Math.min(f.maxHp, f.hp + h); ev.push({ type: 'heal', id: f.id, amt: h }); }
      if (f.boss && bossTurn(b, f, ev)) { checkOver(b, ev); continue; }
      if (canSkill(f) && (f.side === 'e' || b.autoSkill || f.auto)) ev.push(...useSkill(b, f.id));
      else if (!(f.role === 'med' && mend(b, f, ev))) attack(b, f, ev);
      checkOver(b, ev);
    }
  }
  return ev;
}

// 의원 치료 배율: 앞줄이면 줄고, 같은 편 의원이 여럿이면 나눠 줄어든다 (의원이 아닌 이의 치료 필살기는 그대로)
function healMul(b, f) {
  if (f.role !== 'med') return 1;
  const n = alive(friendsOf(b, f)).filter(x => x.role === 'med').length;
  return (f.row === 'f' ? ROW.frontHeal : 1) / (1 + ROW.healStack * Math.max(0, n - 1));
}
// 의원: 가장 다친 동료(체력 75% 아래)를 치료한다. 없으면 false → 공격
function mend(b, f, ev) {
  const hurt = alive(friendsOf(b, f)).filter(t => t.hp < t.maxHp * (f.side === 'e' && !f.isUnit ? FOE_HEAL_AT : 0.75));   // 요괴 의원은 절반 넘게 다친 적만
  if (!hurt.length) return false;
  const t = hurt.reduce((a, x) => x.hp / x.maxHp < a.hp / a.maxHp ? x : a);
  const h = Math.max(1, Math.round(f.atk * (f.heal || MEND) * (f.cure || 1) * healMul(b, f) / fatigue(b) ** 2));
  f.healed = (f.healed || 0) + Math.min(h, t.maxHp - t.hp);
  t.hp = Math.min(t.maxHp, t.hp + h);
  spGain(f, SP_ATTACK);
  ev.push({ type: 'heal', id: t.id, amt: h, from: f.id });
  return true;
}
export const MEND = 1.8;

// 화면 없이 끝까지 (건너뛰기)
export function runToEnd(b) {
  b.autoSkill = true;
  let guard = 0;
  while (!b.over && guard++ < 20000) step(b, 0.1);
  if (!b.over) b.over = 'lose';
  return b.over;
}
