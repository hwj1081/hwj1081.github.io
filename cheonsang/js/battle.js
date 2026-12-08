// 자동전투 시뮬레이션. 실시간으로 step(dt)을 호출해 진행하고, 화면은 돌려받은 사건으로 연출한다.
import { CLASS, SKILLS, UNITS } from './data.js';
import { unitStats, unitName, enemyDef } from './engine.js';

const ACT_TIME = 32;      // spd 10이면 3.2초마다 행동
const SP_ATTACK = 22, SP_HIT = 8;

export function createBattle(s, partyUnits, enemyList) {
  const allies = partyUnits.map((u, i) => {
    const st = unitStats(s, u), T = UNITS[u.tid];
    return mk({ id: 'a' + i, uid: u.uid, side: 'a', tid: u.tid, name: unitName(s, u), cls: T.cls, maxHp: st.hp, hp: u.hp,
      atk: st.atk, def: st.def, spd: st.spd, skill: T.skill, rarity: u.promoted ? 2 : T.rarity, nation: T.nation, mark: T.mark });
  });
  const enemies = enemyList.map((e, i) => {
    const D = enemyDef(e), m = 1 + 0.07 * (e.lv - 1);
    return mk({ id: 'e' + i, side: 'e', tid: e.tid || D.tid || e.eid, name: D.name, cls: D.cls, maxHp: Math.round(D.hp * m), hp: Math.round(D.hp * m),
      atk: Math.round(D.atk * m), def: Math.round(D.def * m), spd: D.spd, skill: D.skill, boss: !!D.boss, nation: D.nation, mark: D.mark, lv: e.lv, isUnit: !!UNITS[e.tid || e.eid] });
  });
  return { allies, enemies, t: 0, over: null, autoSkill: false };
}

function mk(f) {
  return { ...f, gauge: Math.random() * 60, sp: f.side === 'a' ? 20 : 0, buffAtk: 0, buffDef: 0, buffUntil: 0 };
}

const alive = list => list.filter(f => f.hp > 0);
const foesOf = (b, f) => f.side === 'a' ? b.enemies : b.allies;
const friendsOf = (b, f) => f.side === 'a' ? b.allies : b.enemies;

export function advantage(att, def) {
  if (CLASS[att.cls]?.beats === def.cls) return 1.5;
  if (CLASS[def.cls]?.beats === att.cls) return 0.7;
  return 1;
}

function damage(b, att, def, power) {
  const adv = advantage(att, def);
  const atk = att.atk * (1 + (b.t < att.buffUntil ? att.buffAtk : 0));
  const dfn = def.def * (1 + (b.t < def.buffUntil ? def.buffDef : 0));
  const guard = b.t < def.buffUntil && def.guard ? 1 - def.guard : 1;
  const d = Math.max(1, Math.round(atk * power * adv * (60 / (60 + dfn * 4)) * (0.9 + Math.random() * 0.2) * guard));
  def.hp = Math.max(0, def.hp - d);
  def.sp = Math.min(100, def.sp + SP_HIT);
  return { d, adv };
}

function chooseTarget(b, f) {
  const foes = alive(foesOf(b, f));
  if (!foes.length) return null;
  const good = foes.filter(e => advantage(f, e) > 1);
  if (good.length && Math.random() < 0.6) return good[Math.floor(Math.random() * good.length)];
  if (Math.random() < 0.4) return foes.reduce((a, e) => e.hp < a.hp ? e : a);
  return foes[Math.floor(Math.random() * foes.length)];
}

function attack(b, f, ev) {
  const t = chooseTarget(b, f);
  if (!t) return;
  const r = damage(b, f, t, 1);
  f.sp = Math.min(100, f.sp + SP_ATTACK);
  ev.push({ type: 'hit', from: f.id, to: t.id, dmg: r.d, adv: r.adv });
  if (t.hp <= 0) ev.push({ type: 'die', id: t.id });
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
    ev.push({ type: 'hit', from: f.id, to: t.id, dmg: r.d, adv: r.adv, skill: true });
    if (t.hp <= 0) ev.push({ type: 'die', id: t.id });
  };
  if (S.kind === 'all') foes.forEach(t => hitOne(t, S.power));
  if (S.kind === 'single') { const t = chooseTarget(b, f); if (t) hitOne(t, S.power); }
  if (S.kind === 'multi') for (let i = 0; i < S.n; i++) { const t = chooseTarget(b, f); if (t) hitOne(t, S.power); }
  if (S.kind === 'heal' || S.heal) friends.forEach(t => {
    const h = Math.round(t.maxHp * (S.kind === 'heal' ? S.power : S.heal));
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
  if (!alive(b.enemies).length) { b.over = 'win'; ev.push({ type: 'end', result: 'win' }); }
  else if (!alive(b.allies).length) { b.over = 'lose'; ev.push({ type: 'end', result: 'lose' }); }
}

// dt초만큼 진행하고 사건 목록을 돌려준다
export function step(b, dt) {
  const ev = [];
  if (b.over) return ev;
  b.t += dt;
  for (const f of [...b.allies, ...b.enemies]) {
    if (f.hp <= 0 || b.over) continue;
    f.gauge += f.spd * dt * 100 / ACT_TIME;
    if (f.gauge >= 100) {
      f.gauge -= 100;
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
