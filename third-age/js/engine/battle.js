// 전투: 편성 → 라운드마다 자동 카드 대결. 결과 기록(로그)을 돌려주고, 화면은 그 기록을 다시 재생한다.
// DOM을 쓰지 않는다.
import { officerById } from '../data/officers.js';
import { talentFx } from '../data/talents.js';
import { onCapture, hasGood } from './realm.js';
import { cityById, neighbors as neighborsOf } from '../data/cities.js';
import { factionById } from '../data/factions.js';
import { OFFICER_SKILLS, SKILLS, BONDS } from '../data/skills.js';
import { DIFFICULTY } from './state.js';
import { cityFx } from './domestic.js';
import { sideOf, isRuler, rulerOf, gainExp, capture, nearestCity, setSuccession } from './officers.js';
import { PERSONA, AI_WAR, canAttack } from './diplomacy.js';
import { ringPower, ringCity, transfer } from './ring.js';
import { stats, gearFx, battleSkill, strip } from './items.js';
import { chron } from './chronicle.js';
import { j } from '../josa.js';

export const ROWS = ['선봉', '중군', '후위'];
export const MAX_ROUNDS = 5;

export const FORMATIONS = {
  atk: { name: '공격', desc: '주는 피해 +15%, 받는 피해 +10%', out: 1.15, in: 1.1 },
  def: { name: '방어', desc: '받는 피해 −20%', out: 1, in: 0.8 },
  wing: { name: '학익', desc: '적 후열을 노려 협공한다 (35%)', out: 1.05, in: 1, flank: 0.35 },
  ambush: { name: '매복', desc: '숲·산에서만. 첫 라운드 기습 피해 +60%', out: 1, in: 1, ambush: 1.6, terrain: ['forest', 'mountain'] },
};
export const formationOk = (k, terrain) => !FORMATIONS[k].terrain || FORMATIONS[k].terrain.includes(terrain);

// 병종 상성: 보병 > 기병 > 궁병 > 보병. 공성은 야전에 약하고 성벽을 무시한다. 특수는 조금 강하다.
const BEATS = { inf: 'cav', cav: 'arc', arc: 'inf' };
export function unitMul(a, b) {
  if (BEATS[a] === b) return 1.3;
  if (BEATS[b] === a) return 0.8;
  if (a === 'spc') return 1.1;
  return 1;
}
export const UNIT_NOTE = { inf: '기병에 강함', cav: '궁병에 강함', arc: '보병에 강함', sie: '성벽 무시, 야전 약함', spc: '모두에 조금 강함' };
const TERRAIN_UNIT = {
  plains: { cav: 1.15 }, forest: { cav: 0.85, arc: 1.1 }, mountain: { cav: 0.8, inf: 1.1 }, river: {}, ash: {}, desert: { cav: 1.05 }, marsh: { cav: 0.85 },
};
const UNDYING = new Set(['maia', 'wraith']); // 죽거나 사로잡히지 않는다

// 결정적 난수 (예상 승률을 안정되게)
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 편성 ----------------------------------------------------------------
export const power = (st, id) => { const o = st.officers[id]; return o.troops * (o.s[0] * 0.45 + o.s[1] * 0.55 + o.level * 1.5) * (0.7 + o.train / 250); };

export function attackers(st, cityId, fid) {
  return Object.keys(st.officers).filter(id => {
    const o = st.officers[id];
    return o.faction === fid && o.city === cityId && o.status === 'serving' && o.troops >= 100;
  });
}

// 이 도시를 지킬 장수 (장군 먼저, 그다음 힘 순서)와 수비대
export function defenseOf(st, cityId) {
  const cs = st.cities[cityId], c = cityById[cityId];
  const ids = cs.owner ? Object.keys(st.officers).filter(id => {
    const o = st.officers[id];
    return o.faction === cs.owner && o.city === cityId && o.status === 'serving' && o.troops > 0;
  }) : [];
  ids.sort((a, b) => (b === cs.general) - (a === cs.general) || power(st, b) - power(st, a));
  const pick = ids.slice(0, 3);
  const fx = cityFx(st, cityId);
  const garrison = Math.round((cs.owner ? 200 + c.def * 200 : 500) + c.pop * (cs.owner ? 150 : 350) + (fx.def || 0) * 150) + (cs.owner ? cs.levy || 0 : 0);
  return { fid: cs.owner, city: cityId, ids: pick, form: 'def', garrison };
}

function card(st, id, row, side) {
  const o = st.officers[id], d = officerById[id];
  const g = gearFx(o), t = talentFx(o), hk = d.unit === 'cav' && hasGood(st, o.faction, 'horse') ? 1.06 : 1;
  return { id, name: d.name, side, row, unit: d.unit, rank: o.rank || d.rank, master: t.master, race: d.race, troops: o.troops, start: o.troops, s: stats(o), lv: o.level, train: o.train, skill: battleSkill(st, id), alive: true, dealt: 0,
    out: g.out * t.out * hk, in: g.in * t.in, vsShadow: g.vsShadow * t.vsShadow, gm: g.morale + t.gm, dodge: g.dodge + t.dodge, fear: g.fear, aw: !!(o.aw || o.fall) };
}
function garrisonCard(n, row, side, owner) {
  return { id: null, name: owner ? '수비대' : '민병대', side, row, unit: 'inf', rank: 'N', troops: n, start: n, s: [55, 55, 40, 40, 40], lv: 1, train: owner ? 50 : 35, skill: null, alive: true, dealt: 0,
    out: 1, in: 1, vsShadow: 1, gm: 0, dodge: 0, fear: 0 };
}

// 전투 한 판 ------------------------------------------------------------
// plan = { atk: { fid, from, ids:[선봉,중군,후위](null 가능), form }, def: defenseOf(...) }
export function fight(st, plan, rnd = Math.random, { record = true } = {}) {
  const city = cityById[plan.def.city], cs = st.cities[plan.def.city];
  const terrain = city.terrain;
  const fx = cityFx(st, plan.def.city);
  const wall = 1 - Math.min(0.5, (fx.def || 0) * 0.06 + city.def * 0.06);
  const diff = DIFFICULTY[st.difficulty] || DIFFICULTY.normal;
  const cards = [];
  plan.atk.ids.forEach((id, row) => { if (id) cards.push(card(st, id, row, 0)); });
  plan.def.ids.forEach((id, row) => cards.push(card(st, id, row, 1)));
  // 수비대: 빈 자리를 채운다 (장수가 셋이면 후위 뒤에 붙지 않는다)
  if (plan.def.ids.length < 3) cards.push(garrisonCard(plan.def.garrison, plan.def.ids.length, 1, plan.def.fid));
  else { const rear = cards.find(c => c.side === 1 && c.row === 2); rear.troops += Math.round(plan.def.garrison * 0.5); rear.start = rear.troops; }
  const form = [FORMATIONS[plan.atk.form] || FORMATIONS.atk, FORMATIONS[plan.def.form] || FORMATIONS.def];
  const fid = [plan.atk.fid, plan.def.fid];
  const sideTag = [factionById[fid[0]]?.side, factionById[fid[1]]?.side];
  const startTroops = [0, 1].map(s => cards.filter(c => c.side === s).reduce((n, c) => n + c.troops, 0));
  const morale = [100, 100];
  for (const c of cards) morale[c.side] += c.gm; // 뿔나팔·안두릴 같은 보물
  // 그날의 운(날씨·사기): 양쪽 0.72~1.28
  const pmul = [0, 1].map(s => (fid[s] === st.player ? diff.playerBattle : 1) * ringPower(st, fid[s]) * (0.72 + rnd() * 0.56));
  // 인연: 같은 편에 함께 있으면 서로 +10%
  for (const c of cards) {
    // 인연 단계(이야기 사건으로 깊어진다): 1 → +10%, 1.5 → +15%, 2 → +20%
    const lv = BONDS.filter(b => (b.a === c.id || b.b === c.id) && cards.some(x => x.side === c.side && x.id === (b.a === c.id ? b.b : b.a)))
      .map(b => st.bonds?.[[b.a, b.b].sort().join('|')] || 1);
    c.bond = c.id && lv.length ? 1 + 0.1 * Math.max(...lv) : 1;
  }
  const events = [];
  const ev = e => { if (record) events.push(e); };
  const idx = c => cards.indexOf(c);
  const alive = s => cards.filter(c => c.side === s && c.alive);
  const total = s => alive(s).reduce((n, c) => n + c.troops, 0);
  let routed = -1, duelDone = false;
  const trig = (c, stat) => rnd() < 0.16 + c.s[stat] / 550 + (c.master || 0);

  function hit(a, t, mul, r, tag) {
    const atkP = (a.s[0] * 0.45 + a.s[1] * 0.55 + a.lv * 1.5) * (0.7 + a.train / 250);
    const defP = (t.s[1] * 0.7 + t.s[2] * 0.3 + t.lv * 1.5) * (0.85 + t.train / 500);
    let m = mul * (atkP / defP) * unitMul(a.unit, t.unit) * (TERRAIN_UNIT[terrain]?.[a.unit] || 1);
    m *= form[a.side].out * form[t.side].in * a.bond * pmul[a.side] * a.out * t.in;
    if (sideTag[t.side] === 'shadow') m *= a.vsShadow;
    if (a.row === 2 && a.unit !== 'arc') m *= 0.85;
    if (a.unit === 'sie') m *= 0.8;
    if (t.side === 1 && !(a.unit === 'sie' || a.skill === 'siegecraft')) m *= wall; // 성벽
    if (a.skill === 'unyielding' && a.troops < a.start * 0.5) m *= 1.35;
    if (a.skill === 'valor') m *= 1 + Math.max(0, a.s[0] - 70) / 100;
    if (t.skill === 'stealth' && rnd() < 0.25) { ev({ r, k: 'dodge', a: idx(a), t: idx(t), skill: 'stealth' }); return 0; }
    if (t.dodge && rnd() < t.dodge) { ev({ r, k: 'dodge', a: idx(a), t: idx(t), skill: null }); return 0; }
    if (t.skill === 'shieldwall' && trig(t, 1)) { m *= 0.55; ev({ r, k: 'skill', a: idx(t), skill: 'shieldwall' }); }
    const dmg = Math.max(1, Math.min(t.troops, Math.round((a.troops * 0.1 + 60) * m * (0.75 + rnd() * 0.5))));
    t.troops -= dmg; a.dealt += dmg;
    morale[t.side] -= dmg / startTroops[t.side] * 75;
    if (t.troops <= 0) { t.troops = 0; t.alive = false; }
    ev({ r, k: 'hit', a: idx(a), t: idx(t), dmg, skill: tag || null, left: t.troops, down: !t.alive });
    return dmg;
  }

  for (let r = 1; r <= MAX_ROUNDS && routed < 0; r++) {
    ev({ r, k: 'round' });
    // 일기토: 양쪽에 무용 높은 장수가 있으면 가끔
    if (!duelDone && r >= 2) {
      const champ = s => alive(s).filter(c => c.id && c.s[0] >= 75).sort((a, b) => b.s[0] - a.s[0])[0];
      const A = champ(0), B = champ(1);
      if (A && B && rnd() < 0.1 + (A.skill === 'valor' || B.skill === 'valor' ? 0.08 : 0)) {
        duelDone = true;
        const sa = A.s[0] + A.lv * 2 + rnd() * 30, sb = B.s[0] + B.lv * 2 + rnd() * 30;
        const [w, l] = sa >= sb ? [A, B] : [B, A];
        const lost = Math.round(l.troops * 0.25);
        l.troops -= lost; l.duelLost = true; morale[l.side] -= 20; morale[w.side] = Math.min(100, morale[w.side] + 10);
        ev({ r, k: 'duel', a: idx(A), t: idx(B), win: idx(w), lose: idx(l), dmg: lost });
      }
    }
    const order = cards.filter(c => c.alive).map(c => ({ c, k: c.s[1] + rnd() * 25 })).sort((a, b) => b.k - a.k).map(x => x.c);
    for (const a of order) {
      if (!a.alive || routed >= 0) continue;
      const foes = alive(1 - a.side);
      if (!foes.length) break;
      const front = Math.min(...foes.map(c => c.row));
      let t = foes.find(c => c.row === front);
      if (a.unit === 'arc' || (form[a.side].flank && rnd() < form[a.side].flank)) t = foes[(rnd() * foes.length) | 0];
      let mul = 1, tag = null;
      if (r === 1 && form[a.side].ambush) { mul *= form[a.side].ambush; tag = 'ambush'; }
      const sk = a.skill, def = sk && SKILLS[sk];
      if (def) {
        const stat = ['charge', 'valor', 'beast', 'unyielding', 'rally', 'shieldwall'].includes(sk) ? 0 : 2;
        if (sk === 'charge' && r <= 2 && trig(a, 0)) { mul *= r === 1 ? 1.8 : 1.3; tag = sk; }
        else if (sk === 'ambush' && r === 1 && (terrain === 'forest' || terrain === 'mountain' || plan.atk.form === 'ambush') && trig(a, stat)) { mul *= 1.6; tag = sk; }
        else if (sk === 'sorcery' && trig(a, 2)) { mul *= 1.25 * (a.s[2] / Math.max(50, a.s[0])); tag = sk; }
        else if (sk === 'light' && trig(a, 2)) { mul *= sideTag[1 - a.side] === 'shadow' ? 1.6 : 1.2; morale[a.side] = Math.min(100, morale[a.side] + 8); tag = sk; }
        else if (sk === 'beast' && trig(a, 0)) { mul *= 1.5; morale[1 - a.side] -= 5; tag = sk; }
        else if (sk === 'sniper' && trig(a, 2)) { mul *= 1.4; morale[1 - a.side] -= 4; tag = sk; t = foes.find(c => c.id) || t; }
        else if (sk === 'terror' && trig(a, 2)) { morale[1 - a.side] -= 12; tag = sk; }
        else if (sk === 'command' && trig(a, 1)) { for (const c of alive(a.side)) c.bond *= 1.05; tag = sk; }
        else if (sk === 'rally' && trig(a, 1) && a.troops < a.start) { const g = Math.round(a.start * 0.07); a.troops = Math.min(a.start, a.troops + g); ev({ r, k: 'rally', a: idx(a), dmg: g, skill: sk }); }
        else if (sk === 'volley' && trig(a, 2)) {
          ev({ r, k: 'skill', a: idx(a), skill: sk });
          for (const f of foes) if (f.alive) hit(a, f, 0.55, r, sk);
          if (total(1 - a.side) <= 0) break;
          continue;
        }
      }
      if (tag && tag !== 'ambush') ev({ r, k: 'skill', a: idx(a), skill: tag });
      hit(a, t, mul, r, tag);
      for (const s of [0, 1]) if (routed < 0 && (morale[s] <= 30 || total(s) <= startTroops[s] * 0.2)) routed = s;
    }
    for (const c of cards) if (c.alive && c.fear) morale[1 - c.side] -= c.fear;
    ev({ r, k: 'end', morale: [...morale].map(Math.round), troops: [total(0), total(1)] });
  }
  let win;
  if (routed === 1) win = 0;
  else if (routed === 0) win = 1;
  else win = total(0) >= total(1) * 1.6 ? 0 : 1; // 버틴 쪽이 지킨다
  return {
    city: plan.def.city, terrain, siege: (fx.def || 0) > 0 || city.def >= 4,
    atk: plan.atk.fid, def: plan.def.fid, from: plan.atk.from, form: [plan.atk.form, plan.def.form],
    cards, events, win, routed, morale: morale.map(Math.round), startTroops, left: [total(0), total(1)],
  };
}

// 예상 승률 (같은 편성으로 여러 번 굴려 본다)
export function predict(st, plan, n = 24) {
  let w = 0;
  for (let i = 0; i < n; i++) if (fight(st, plan, seeded(9173 + i * 7919), { record: false }).win === 0) w++;
  return w / n;
}

// 결과 반영 ---------------------------------------------------------------
// 문장 목록과 운명 표를 돌려준다. rnd로 부상·포로·전사를 정한다.
export function applyBattle(st, b, rnd = Math.random) {
  const out = [], fates = {};
  const cityId = b.city, cs = st.cities[cityId], cn = cityById[cityId].name;
  const winF = b.win === 0 ? b.atk : b.def, loseF = b.win === 0 ? b.def : b.atk;
  const taken = b.win === 0;
  const ringHere = taken && st.ring?.stage === 'held' && st.ring.holder && st.ring.holder === cs.owner && ringCity(st) === cityId;
  const fn = f => factionById[f]?.name || '중립';
  for (const c of b.cards) {
    if (!c.id) continue;
    const o = st.officers[c.id];
    const lost = c.side !== b.win;
    o.troops = Math.max(0, Math.round(c.troops * (lost ? 0.85 : 1)));
    // 경험치
    const msg = gainExp(st, c.id, 15 + (lost ? 0 : 15) + Math.min(20, Math.round(c.dealt / 150)), rnd() < 0.5 ? 0 : 1, rnd);
    if (msg) (st.notes ||= []).push({ fid: o.faction, text: msg });
    let fate = 'ok';
    const broken = !c.alive || c.duelLost;
    if (lost && broken) {
      const capP = c.side === 1 ? (taken ? 0.45 : 0.25) : 0.25;
      const x = rnd();
      fate = x < 0.03 ? 'dead' : x < 0.03 + capP ? 'captured' : 'injured';
    } else if (lost && rnd() < 0.08) fate = 'injured';
    else if (!lost && broken) fate = 'injured';
    if (UNDYING.has(c.race) && (fate === 'dead' || fate === 'captured')) fate = 'injured';
    fates[c.id] = fate;
  }
  // 수비대 손실: 지킨 쪽이 잃은 비율만큼 줄고, 성을 잃으면 흩어진다
  if (cs.levy) {
    const d = b.cards.filter(c => c.side === 1), st0 = d.reduce((n, c) => n + c.start, 0), st1 = d.reduce((n, c) => n + c.troops, 0);
    cs.levy = taken ? 0 : Math.round(cs.levy * (st0 ? st1 / st0 : 1));
  }
  // 점령
  if (taken) {
    const old = cs.owner;
    cs.owner = b.atk;
    cs.governor = cs.general = cs.advisor = null;
    cs.policy = null;
    cs.morale = Math.max(15, cs.morale - 20);
    onCapture(st, cityId);
    const wall = cs.buildings.find(x => x?.type === 'wall');
    if (wall) { wall.lv--; if (!wall.lv) cs.buildings[cs.buildings.indexOf(wall)] = null; }
    // 특수 건물은 새 주인의 것으로 바뀐다 (효과는 새 세력 기준)
    out.push(`${cn} 함락! ${j(fn(b.atk), '이/가')} ${fn(old)}의 성을 차지했다.`);
    if (b.atk === st.player || old === st.player) chron(st, st.player, b.atk === st.player ? '함락' : '상실', b.atk === st.player ? `${j(cn, '을/를')} 손에 넣었다.` : `${j(cn, '을/를')} ${fn(b.atk)}에게 잃었다.`);
  } else {
    out.push(b.atk === b.def ? '' : `${cn} 공방전 — ${j(fn(b.def), '이/가')} ${fn(b.atk)}의 공격을 막아 냈다.`);
  }
  // 운명 반영
  for (const [id, fate] of Object.entries(fates)) {
    const o = st.officers[id], name = officerById[id].name;
    if (fate === 'dead') { const got = strip(st, id, winF, { lose: true }); die(st, id); if (got.length) out.push(`${j(fn(winF), '이/가')} 전사한 ${officerById[id].name}의 보물을 거두었다.`); out.push(`${j(name, '이/가')} 전사했다.`); }
    else if (fate === 'captured') { const was = isRuler(st, id); capture(st, id, winF, cityId); out.push(`${j(name, '이/가')} 사로잡혔다!`); if (was) out.push(...succession(st, loseF)); }
    else if (fate === 'injured') { o.status = 'injured'; o.injured = 1 + ((rnd() * 3) | 0); out.push(`${j(name, '이/가')} 다쳤다 (${o.injured}달).`); }
  }
  // 나즈굴을 무찌른 자 (에오윈 각성 조건)
  if (b.cards.some(c => c.side !== b.win && c.race === 'wraith')) for (const c of b.cards) if (c.id && c.side === b.win) st.officers[c.id].slewWraith = true;
    // 공격군 이동: 이기면 성으로 들어간다
  if (taken) {
    for (const c of b.cards) if (c.id && c.side === 0 && st.officers[c.id].faction === b.atk) st.officers[c.id].city = cityId;
    const gen = b.cards.filter(c => c.id && c.side === 0 && st.officers[c.id].status === 'serving').sort((a, x) => x.s[3] - a.s[3])[0];
    if (gen) cs.governor = gen.id;
    // 남은 옛 주인 장수: 달아나거나 사로잡힌다
    for (const [id, o] of Object.entries(st.officers)) {
      if (o.city !== cityId || !b.def || o.faction !== b.def) continue;
      const home = nearestCity(st, cityId, b.def);
      if (!home || rnd() < 0.35) { if (!UNDYING.has(officerById[id].race)) { const was = isRuler(st, id); capture(st, id, b.atk, cityId); out.push(`${j(officerById[id].name, '이/가')} 사로잡혔다!`); if (was) out.push(...succession(st, b.def)); } else o.city = home || o.city; }
      else o.city = home;
    }
    // 옛 주인이 가두어 둔 포로들은 풀려난다
    for (const [id, o] of Object.entries(st.officers)) {
      if (o.status !== 'captive' || o.city !== cityId || o.heldBy !== b.def) continue;
      const back = o.prevFaction && st.factions[o.prevFaction]?.alive && nearestCity(st, cityId, o.prevFaction);
      if (o.prevFaction === b.atk || back) Object.assign(o, { faction: o.prevFaction, status: 'serving', heldBy: null, city: o.prevFaction === b.atk ? cityId : back });
      else Object.assign(o, { faction: null, status: 'free', hidden: false, heldBy: null });
      out.push(`갇혀 있던 ${j(officerById[id].name, '이/가')} 풀려났다.`);
    }
    if (ringHere) {
      out.push(...transfer(st, b.atk));
      if (b.atk === st.player) (st.trig ||= []).push('ring-found');
      else if (st.ring.holder === b.atk && factionById[st.player]?.side === 'free') (st.trig ||= []).push('ring-seized');
    }
    if (b.def) out.push(...checkFall(st, b.def));
  } else {
    // 진 공격군은 출발한 성으로 돌아간다 (이미 그 성에 있다)
  }
  return { lines: out.filter(Boolean), fates, taken };
}

function die(st, id) {
  const o = st.officers[id], cs = st.cities[o.city];
  const was = isRuler(st, id), fid = o.faction;
  if (cs) for (const k of ['governor', 'general', 'advisor']) if (cs[k] === id) cs[k] = null;
  Object.assign(o, { status: 'dead', troops: 0, heldBy: null });
  if (was) (st.notes ||= []).push(...succession(st, fid).map(text => ({ fid, text })));
  o.faction = null;
}

// 군주가 사라지면 가장 걸맞은 장수가 뒤를 잇는다
export function succession(st, fid) {
  const F = st.factions[fid];
  if (!F) return [];
  const rankV = { L: 400, H: 300, E: 200, N: 100 };
  const heir = F.heir && st.officers[F.heir];
  if (heir && heir.faction === fid && ['serving', 'injured'].includes(heir.status) && F.heir !== F.ruler) {
    const id = F.heir; F.ruler = id; F.heir = null; heir.loyalty = 100;
    chron(st, fid, '새 군주', `${j(officerById[id].name, '이/가')} 지정된 후계자로서 ${factionById[fid].name}의 군주가 되었다.`);
    return [`${j(officerById[id].name, '이/가')} 지정된 후계자로서 ${factionById[fid].name}의 새 군주로 섰다.`];
  }
  const cand = Object.keys(st.officers).filter(id => {
    const o = st.officers[id];
    return o.faction === fid && (o.status === 'serving' || o.status === 'injured') && id !== F.ruler;
  }).sort((a, b) => (rankV[officerById[b].rank] + st.officers[b].s[4] + st.officers[b].s[1]) - (rankV[officerById[a].rank] + st.officers[a].s[4] + st.officers[a].s[1]));
  if (!cand.length) { F.ruler = null; return []; }
  F.ruler = cand[0];
  st.officers[cand[0]].loyalty = 100;
  chron(st, fid, '새 군주', `${j(officerById[cand[0]].name, '이/가')} ${factionById[fid].name}의 군주가 되었다.`);
  return [`${j(officerById[cand[0]].name, '이/가')} ${factionById[fid].name}의 새 군주로 섰다.`];
}

setSuccession(succession);

// 성이 하나도 남지 않으면 세력이 무너진다
export function checkFall(st, fid) {
  if (!fid || !st.factions[fid].alive) return [];
  if (Object.values(st.cities).some(c => c.owner === fid)) return [];
  st.factions[fid].alive = false;
  for (const o of Object.values(st.officers)) {
    if (o.faction !== fid) continue;
    Object.assign(o, { faction: null, status: o.status === 'dead' ? 'dead' : 'free', hidden: false, troops: 0 });
  }
  if (fid === st.player) st.over = 'fallen';
  chron(st, null, '멸망', `${j(factionById[fid].name, '이/가')} 무너졌다.`);
  return [`${j(factionById[fid].name, '이/가')} 무너졌다. 남은 장수들은 뿔뿔이 흩어졌다.`];
}

// AI 출정 ---------------------------------------------------------------
const AGGR = { easy: 0.7, normal: 1, hard: 1.3 };
const GRACE = { easy: 6, normal: 4, hard: 2 };
export function aiPlans(st, rnd = Math.random) {
  const plans = [];
  const months = (st.date.y - 3018) * 12 + st.date.m - 3;
  if (months < 2) return plans; // 처음 두 달은 조용하다
  const busy = new Set(); // 이미 공격받기로 된 도시
  for (const [fid, F] of Object.entries(st.factions)) {
    if (!F.alive || fid === st.player) continue;
    const [war, need] = AI_WAR[PERSONA[fid]] || [0.3, 0.6];
    if (rnd() > war * (AGGR[st.difficulty] ?? 1)) continue;
    let best = null;
    for (const [cid, cs] of Object.entries(st.cities)) {
      if (cs.owner !== fid) continue;
      const av = attackers(st, cid, fid).sort((a, b) => power(st, b) - power(st, a));
      if (av.length < 2) continue;
      const ids = av.slice(0, Math.min(3, av.length - 1));
      for (const n of neighborsOf(cid)) {
        const ts = st.cities[n];
        if (ts.owner === fid || busy.has(n)) continue;
        if (ts.owner === st.player && months < (GRACE[st.difficulty] ?? 4) + (st.player === 'lord' ? 8 : 0)) continue; // 처음 몇 달은 플레이어를 건드리지 않는다
        if (!canAttack(st, fid, ts.owner, rnd)) continue; // 동맹·휴전·우호는 치지 않는다
        if (!ts.owner && rnd() < 0.6) continue;     // 중립 마을은 가끔만
        const plan = { atk: { fid, from: cid, ids: [...ids, null, null].slice(0, 3), form: 'atk' }, def: defenseOf(st, n) };
        const p = predict(st, plan, 10);
        const score = p + (ts.owner === st.player ? 0.02 : 0) + rnd() * 0.1;
        if (p >= need && (!best || score > best.score)) best = { plan, score };
      }
    }
    if (best) { busy.add(best.plan.def.city); plans.push(best.plan); }
  }
  return plans;
}

// 플레이어 출정 명령을 편성으로 묶는다. 같은 성을 치는 장수는 어느 성에서 오든 한 군으로 싸운다 (최대 3명)
export function playerPlans(st) {
  const groups = {};
  for (const [id, ord] of Object.entries(st.orders)) {
    if (ord.cmd !== 'attack') continue;
    const o = st.officers[id];
    if (o.faction !== st.player || o.status !== 'serving') continue;
    const g = (groups[ord.target] ||= { atk: { fid: st.player, from: o.city, ids: [null, null, null], form: ord.form || 'atk' }, target: ord.target });
    const row = g.atk.ids[ord.row] == null ? ord.row : g.atk.ids.indexOf(null);
    if (row < 0) continue;
    g.atk.ids[row] = id;
    if (row === 0) g.atk.from = o.city;
  }
  return Object.values(groups);
}

// 자동 편성: 진형마다 열을 하나씩, 이길 확률을 가장 올리는 장수로 채운다
export function bestPlan(st, pool, target, { forms } = {}) {
  const def = defenseOf(st, target), terrain = cityById[target].terrain;
  const cand = [...pool].sort((a, b) => power(st, b) - power(st, a)).slice(0, 6);
  const from = id => st.officers[id].city;
  let best = null;
  for (const form of forms || Object.keys(FORMATIONS).filter(k => formationOk(k, terrain))) {
    const ids = [null, null, null];
    for (let r = 0; r < 3; r++) {
      let pick = null, pv = -1;
      for (const id of cand) {
        if (ids.includes(id)) continue;
        ids[r] = id;
        const v = predict(st, { atk: { fid: st.player, from: from(ids[0]), ids, form }, def }, 10) + power(st, id) * 1e-9;
        if (v > pv) { pv = v; pick = id; }
      }
      ids[r] = pick;
    }
    const p = predict(st, { atk: { fid: st.player, from: from(ids[0]), ids, form }, def }, 24);
    if (!best || p > best.p) best = { ids: [...ids], form, p };
  }
  return best;
}

export const battleTitle = b => `${cityById[b.city].name} ${b.siege ? '공성전' : '전투'}`;
