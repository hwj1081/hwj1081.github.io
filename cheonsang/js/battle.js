// 자동전투 시뮬레이션. 실시간으로 step(dt)을 호출해 진행하고, 화면은 돌려받은 사건으로 연출한다.
import { CLASS, SKILLS, UNITS, ENEMIES, CLASS_TRAIT, TRAIT_LEVEL, ROW, CRIT_MULT, growth, foeTier } from './data.js';
import { unitStats, unitName, enemyDef, unitRarity, unitSkill, unitTier, partyBonds, unlock } from './engine.js';

const ACT_TIME = 32;      // spd 10이면 3.2초마다 행동
const SP_ATTACK = 22, SP_HIT = 8;
const MELEE = { inf: 1, cav: 1 };
export const defaultRow = cls => MELEE[cls] ? 'f' : 'b';
export function traitOf(tid, lv, rarity) {
  const T = UNITS[tid]; if (!T) return null;
  return (rarity >= 3 || lv >= TRAIT_LEVEL) ? CLASS_TRAIT[T.cls] : null;
}

export function createBattle(s, partyUnits, enemyList) {
  const allies = partyUnits.map((u, i) => {
    const st = unitStats(s, u), T = UNITS[u.tid];
    return mk({ id: 'a' + i, uid: u.uid, side: 'a', tid: u.tid, name: unitName(s, u), cls: T.cls, maxHp: st.hp, hp: u.hp,
      atk: st.atk, def: st.def, spd: st.spd, skill: unitSkill(u), rarity: unitRarity(u), tier: unitTier(u), nation: T.nation, mark: T.mark,
      row: u.row || defaultRow(T.cls), trait: traitOf(u.tid, u.lv, unitRarity(u)), lv: u.lv,
      crit: st.crit || 0, spm: 1 + (st.sp || 0), drain: st.drain || 0, ward: st.ward || 0 });
  });
  const enemies = enemyList.map((e, i) => mkEnemy(e, 'e' + i));
  // 인연: 나라 보너스(공격·방어)와 역사 인연 효과를 아군 전체에
  const bond = partyBonds(s, partyUnits);
  const np = bond.nation?.pct || 0, e = bond.eff;
  if (bond.bonds.length) unlock(s, 'bond');
  for (const f of allies) {
    f.atk = Math.round(f.atk * (1 + np + e.atk)); f.def = Math.round(f.def * (1 + np));
    f.spd = Math.round(f.spd * (1 + e.spd) * 10) / 10; f.crit += e.crit; f.drain += e.drain; f.spm += e.sp;
    f.ward = Math.min(0.6, f.ward + e.ward);
  }
  return { allies, enemies, t: 0, over: null, autoSkill: false, bond, extra: [] };
}

function mkEnemy(e, id) {
  const D = enemyDef(e), m = growth(e.lv, 0.07) * foeTier(e.lv) * (e.mult || 1);
  const ab = [...(D.ab || [])];
  if (D.summon && D.boss && !ab.includes('summon')) ab.push('summon');
  return mk({ id, side: 'e', tid: e.tid || D.tid || e.eid, name: D.name, cls: D.cls, maxHp: Math.round(D.hp * m * (e.hpm || 1)), hp: Math.round(D.hp * m * (e.hpm || 1)),
    atk: Math.round(D.atk * m), def: Math.round(D.def * m), spd: D.spd, skill: D.skill, boss: !!D.boss, chief: !!D.chief, nation: D.nation || D.fam, mark: D.mark, lv: e.lv, isUnit: !!UNITS[e.tid || e.eid],
    row: defaultRow(D.cls), trait: D.boss ? CLASS_TRAIT[D.cls] : null, ab, summon: D.summon, split: D.split, mult: e.mult });
}
const has = (f, a) => f.ab?.includes(a);

// 싸움 도중 적이 새로 나온다 (분열, 부하 부르기). 한 번에 살아 있는 적은 여섯까지
function spawn(b, from, eid, lv, ev) {
  if (alive(b.enemies).length >= 6 || !ENEMIES[eid]) return;
  const e = { eid, lv: Math.max(1, lv), spawn: true, mult: from.mult };
  const f = mkEnemy(e, 'e' + b.enemies.length);
  f.gauge = 30;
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

export function advantage(att, def) {
  if (CLASS[att.cls]?.beats === def.cls) return 1.5;
  if (CLASS[def.cls]?.beats === att.cls) return 0.7;
  return 1;
}

// 격전: 싸움이 길어지면 서로 지쳐 피해는 커지고 회복은 줄어든다 (끝없는 버티기 방지)
export const FATIGUE_T = 90;
const fatigue = b => 1 + Math.max(0, b.t - FATIGUE_T) / 15;
function damage(b, att, def, power) {
  const adv = advantage(att, def);
  const atk = att.atk * (1 + (b.t < att.buffUntil ? att.buffAtk : 0));
  const dfn = def.def * (1 + (b.t < def.buffUntil ? def.buffDef : 0));
  const guard = b.t < def.buffUntil && def.guard ? 1 - def.guard : 1;
  const crit = !!att.crit && Math.random() < att.crit;
  const d = Math.max(1, Math.round(atk * power * adv * (60 / (60 + dfn * 4)) * (0.9 + Math.random() * 0.2) * guard * (crit ? CRIT_MULT : 1) * (1 - (def.ward || 0)) * fatigue(b)));
  def.hp = Math.max(0, def.hp - d);
  att.dealt = (att.dealt || 0) + d; def.taken = (def.taken || 0) + d;   // 전투 기록
  if (att.drain && att.hp > 0) att.hp = Math.min(att.maxHp, att.hp + Math.round(d * att.drain));
  spGain(def, SP_HIT);
  return { d, adv, crit };
}

function chooseTarget(b, f, skill = false) {
  let foes = alive(foesOf(b, f));
  if (!foes.length) return null;
  // 큰 공격을 준비하는 보스가 있으면 아군 필살기는 그쪽을 노린다
  if (skill && f.side === 'a') { const c = foes.find(e => e.charging); if (c) return c; }
  // 근접 공격은 앞줄을 먼저 노린다
  if (MELEE[f.cls]) { const front = foes.filter(e => e.row === 'f'); if (front.length && Math.random() < ROW.frontBias) foes = front; }
  const good = foes.filter(e => advantage(f, e) > 1);
  if (good.length && Math.random() < 0.6) return good[Math.floor(Math.random() * good.length)];
  if (Math.random() < 0.4) return foes.reduce((a, e) => e.hp < a.hp ? e : a);
  return foes[Math.floor(Math.random() * foes.length)];
}

function attack(b, f, ev, again = false) {
  const t = chooseTarget(b, f);
  if (!t) return;
  if (has(t, 'evade') && Math.random() < 0.2) { spGain(f, SP_ATTACK / 2); ev.push({ type: 'tag', id: t.id, text: '회피' }); return; }
  let power = MELEE[f.cls] && f.row === 'b' ? ROW.backMelee : 1;
  if (f.trait === 'charge' && !f.struck) { power *= 1.5; f.struck = true; }
  const r = damage(b, f, t, power);
  spGain(f, SP_ATTACK);
  ev.push({ type: 'hit', from: f.id, to: t.id, dmg: r.d, adv: r.adv, crit: r.crit });
  if (t.hp <= 0) { ev.push({ type: 'die', id: t.id }); afterHit(b, t, ev); return; }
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
  const foes = alive(foesOf(b, f)), friends = alive(friendsOf(b, f));
  const hitOne = (t, p) => {
    const r = damage(b, f, t, p);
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
  if (S.kind === 'heal' || S.heal) friends.forEach(t => {
    const h = Math.round(t.maxHp * (S.kind === 'heal' ? S.power : S.heal) / fatigue(b) ** 2);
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
      if (canSkill(f) && (f.side === 'e' || b.autoSkill)) ev.push(...useSkill(b, f.id));
      else attack(b, f, ev);
      checkOver(b, ev);
    }
  }
  return ev;
}

// 화면 없이 끝까지 (건너뛰기)
export function runToEnd(b) {
  b.autoSkill = true;
  let guard = 0;
  while (!b.over && guard++ < 20000) step(b, 0.1);
  if (!b.over) b.over = 'lose';
  return b.over;
}
