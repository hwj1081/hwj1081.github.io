// 견문(見聞) v0.29 규칙: 명소 둘러보기 · 도시 사건 · 숨은 장소 탐사 · 나라별 견문 완성
// 화면은 exploreview.js. 데이터는 explore-data.js
import { CITIES, GOODS, MATS, FACTIONS, UNITS, DIFF, v1Lv } from './data.js';
import * as E from './engine.js';
import { INTRO, SIGHTS, EVENTS, HIDDEN, NATION_BONUS } from './explore-data.js';
import { GRADES } from './grade.js';
import { quitOnce } from './egg.js';

export { INTRO, SIGHTS, EVENTS, HIDDEN, NATION_BONUS };
export function ex(s) {
  const x = s.explore ??= {};
  x.intro ??= {}; x.seen ??= {}; x.ev ??= {}; x.clue ??= {}; x.hid ??= {}; x.nat ??= {}; x.exAgain ??= {}; x.evWon ??= {};
  return x;
}
const josa = (w, a, b) => { const c = (w || '').charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };
// 보상·비용 눈금: 일행 레벨에 맞춰 불어난다 (Lv8까지 1배, Lv50 약 6배, Lv100 약 12배)
export const scale = s => Math.max(1, (E.avgLevel(s) || 1) / 8);
const matScale = s => 1 + v1Lv(E.avgLevel(s) || 1) / 30;
const jo2 = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return (c >= 0 && c % 28) ? '을' : '를'; };
export const costOf = (s, cost) => cost?.gold ? Math.round(cost.gold * scale(s) / 10) * 10 : 0;
export const nationCities = f => Object.keys(CITIES).filter(c => CITIES[c].owner === f);
export const allSights = () => Object.values(SIGHTS).flat();

// 조건 {grade, rank}: 맞으면 null, 아니면 무엇이 모자란지
export function reqText(s, c, req) {
  if (!req) return null;
  if (req.grade && E.gLv(s) < req.grade) return `상단 등급 「${GRADES[req.grade].name}」 이상`;
  if (req.rank && E.rankOf(s, CITIES[c].owner) < req.rank) return `${FACTIONS[CITIES[c].owner].name} 관직 1단계 이상`;
  return null;
}

// 보상을 준다. 돌려주는 값: 얻은 것 글자 목록 (out.items에 상자에서 나온 장비)
export function give(s, c, r, out = {}) {
  const P = s.player, got = [], x = ex(s), sc = scale(s);
  if (!r) return got;
  if (r.gold) { const n = Math.round(r.gold * sc * DIFF.gold / 10) * 10; P.gold += n; got.push(`+${n.toLocaleString()}냥`); }
  for (const m of ['iron', 'spirit', 'star']) if (r[m]) {
    const n = m === 'iron' ? Math.round(r[m] * matScale(s)) : r[m];
    P.mats[m] = (P.mats[m] || 0) + n; got.push(`${MATS[m].name} +${n}`);
  }
  if (r.merit) { const f = CITIES[c].owner; P.merit[f] = (P.merit[f] || 0) + r.merit; got.push(`${FACTIONS[f].name} 공적 +${r.merit}`); }
  if (r.heal) { for (const u of E.partyUnits(s)) { const mx = E.unitStats(s, u).hp; u.hp = Math.min(mx, u.hp + Math.round(mx * r.heal)); } got.push('일행 체력 회복'); }
  if (r.clue && !x.clue[c]) { x.clue[c] = true; got.push(`단서: ${HIDDEN[c].name}`); }
  if (r.rumor) { const t = E.buyRumor(s, true).text; got.push('소문: ' + t); }
  if (r.box) for (let i = 0; i < (r.boxN || 1); i++) { const it = E.openBox(s, r.box, out, { src: '견문' }); if (it) got.push('상자 하나'); }
  if (r.unit) {
    const u = E.addUnit(s, r.unit, Math.max(1, E.avgLevel(s)));
    got.push(`장수 합류: ${UNITS[r.unit].name} (Lv${u.lv})`);
  }
  return got;
}

// ---------------- 명소 ----------------
export const sightsHere = c => SIGHTS[c] || [];
export const seenCount = s => Object.keys(ex(s).seen).length;
export function sightState(s, c, sg) {
  if (ex(s).seen[sg.id]) return { done: true };
  if (s.player.city !== c || s.player.travel) return { lock: '그 도시에 있어야 한다' };
  const rq = reqText(s, c, sg.req);
  return rq ? { lock: rq } : { ok: true };
}
export function choiceState(s, c, ch) {
  const rq = reqText(s, c, ch.req); if (rq) return { lock: rq };
  const g = costOf(s, ch.cost); if (g > s.player.gold) return { lock: `${g.toLocaleString()}냥 필요`, cost: g };
  return { ok: true, cost: g };
}
// 명소를 둘러본다: 하루가 가고, 고른 선택지의 보상을 받는다
export function visitSight(s, c, id, i) {
  const sg = sightsHere(c).find(x => x.id === id);
  if (!sg) return { err: '없는 명소입니다' };
  const st = sightState(s, c, sg); if (!st.ok) return { err: st.lock || '이미 둘러봤다' };
  const ch = sg.ch[i]; if (!ch) return { err: '없는 선택입니다' };
  const cs = choiceState(s, c, ch); if (!cs.ok) return { err: cs.lock };
  s.player.gold -= cs.cost;
  const news = E.tick(s);
  const out = {};
  ex(s).seen[id] = s.day || 1;
  const got = give(s, c, ch.r, out);
  if (cs.cost) got.unshift(`−${cs.cost.toLocaleString()}냥`);
  const extra = afterSee(s, c);
  return { say: ch.say, got, items: out.items, news, extra };
}
// 나라 견문 완성과 업적
function afterSee(s, c) {
  const x = ex(s), f = CITIES[c].owner, msgs = [];
  if (!x.nat[f] && nationCities(f).every(k => sightsHere(k).every(sg => x.seen[sg.id]))) {
    x.nat[f] = s.day || 1;
    msgs.push(`${FACTIONS[f].name} 견문 완성! ${NATION_BONUS[f].text}`);
    E.log(s, `[견문] ${FACTIONS[f].name}의 명소를 모두 둘러보았다. ${NATION_BONUS[f].text}`);
    E.unlock(s, 'ex_nat');
  }
  const n = seenCount(s);
  if (n >= 10) E.unlock(s, 'ex_sight10');
  if (n >= allSights().length) E.unlock(s, 'ex_sight_all');
  return msgs;
}

// ---------------- 도시 사건 ----------------
// 상태: ex.ev[c] = 다음에 할 단계 번호. EV.steps.length면 끝
// 새 시대: 견문 장수는 아주 드물게 합류한다. 사건을 마쳐도 EX_JOIN_CHANCE 확률로만 (일행 최고 Lv EX_JOIN_LV부터).
// 합류하지 않으면 EX_RETRY_DAYS일 뒤 그 사건이 다시 열려 또 도전할 수 있다
export const EX_JOIN_CHANCE = 0.15, EX_JOIN_LV = 40, EX_RETRY_DAYS = 30;   // 2026-12-15 요청: 10%·Lv80 → 15%·Lv40
export const exAgainDay = (s, c) => ex(s).exAgain[c] || 0;
export function eventState(s, c) {
  const x = ex(s), EV = EVENTS[c]; if (!EV) return null;
  if (x.exAgain[c] && s.day >= x.exAgain[c] && (x.ev[c] || 0) >= EV.steps.length) { x.ev[c] = 0; delete x.exAgain[c]; }   // 다시 열림
  const opened = sightsHere(c).some(sg => x.seen[sg.id]);
  const k = x.ev[c] || 0, done = k >= EV.steps.length;
  return { EV, opened, k, done, step: done ? null : EV.steps[k] };
}
export const eventsDone = s => Object.keys(EVENTS).filter(c => eventState(s, c).done || ex(s).evWon[c]).length;
// 다른 도시에서 마무리할 사건 (이 도시에 와야 끝나는 것)
export const visitsHere = (s, here) => Object.keys(EVENTS).filter(c => { const st = eventState(s, c); return st.opened && st.step?.k === 'visit' && st.step.c === here; });
export const stepGold = (s, st) => Math.round(st.n * scale(s) / 100) * 100;
// 사건 글의 금액을 실제로 낼 금액(레벨에 맞춘 값)으로 바꿔 보여 준다 (글에는 기준 금액이 적혀 있어 실제 값과 달랐던 것, 2026-12-16)
export const stepText = (s, st) => st && st.k === 'gold' ? st.text.replace(/[\d,]+냥/, stepGold(s, st).toLocaleString() + '냥') : st?.text || '';
export function stepCheck(s, c, st) {
  const P = s.player;
  if (P.travel) return '길 위에서는 할 수 없다';
  if (st.k === 'visit') return P.city === st.c ? null : `${CITIES[st.c].name}에 가야 한다`;
  if (P.city !== c) return `${CITIES[c].name}에 있어야 한다`;
  if (st.k === 'goods') { const h = P.cargo[st.g]?.q || 0; return h >= st.q ? null : `${GOODS[st.g].name} ${st.q}개 필요 (지금 ${h}개)`; }
  if (st.k === 'gold') { const n = stepGold(s, st); return P.gold >= n ? null : `${n.toLocaleString()}냥 필요`; }
  if (st.k === 'fight') return E.partyUnits(s).length ? null : '일행이 없다';
  return null;
}
export function stepLabel(s, st) {
  if (st.k === 'goods') return `${GOODS[st.g].name} ${st.q}개 바치기`;
  if (st.k === 'gold') return `${stepGold(s, st).toLocaleString()}냥 보태기`;
  if (st.k === 'fight') return `싸우러 가기 (${st.n}명)`;
  if (st.k === 'visit') return `${CITIES[st.c].name}에서 마무리`;
  return '하기';
}
// 싸움 단계의 적. 이기면 advanceEvent를 부른다
export const stepFoes = (s, st) => E.regionFoes(s, st.fam, st.n, 0, st.sea ? true : undefined, st.foes, st.chief);
// 단계를 해낸다 (싸움은 이긴 뒤에 부른다)
export function advanceEvent(s, c, won = true) {
  const st0 = eventState(s, c), st = st0?.step;
  if (!st || !st0.opened) return { err: '할 사건이 없습니다' };
  if (st.k !== 'fight') { const e = stepCheck(s, c, st); if (e) return { err: e }; }
  else if (!won) return { lost: true };
  const P = s.player;
  if (st.k === 'goods') {
    const it = P.cargo[st.g]; it.q -= st.q; if (it.here) it.here.q = Math.max(0, Math.min(it.here.q, it.q));
    if (it.q <= 0) delete P.cargo[st.g];
  }
  if (st.k === 'gold') P.gold -= stepGold(s, st);
  const x = ex(s); x.ev[c] = st0.k + 1;
  if (x.ev[c] < st0.EV.steps.length) return { next: st0.EV.steps[x.ev[c]] };
  const out = {}, r = { ...st0.EV.r };
  let left = null;
  if (r.unit) {
    const has = s.units.some(u => u.tid === r.unit), top = Math.max(0, ...s.units.map(u => u.lv));
    if (has || top < EX_JOIN_LV || Math.random() >= EX_JOIN_CHANCE) {
      left = r.unit; delete r.unit; r.gold = (r.gold || 0) + 1000;
      if (!has) x.exAgain[c] = s.day + EX_RETRY_DAYS;
    }
  }
  x.evWon[c] = true;
  const got = give(s, c, r, out);
  if (!x.clue[c]) got.push(...give(s, c, { clue: 1 }));
  E.log(s, `[견문] ${CITIES[c].name} 「${st0.EV.name}」${jo2(st0.EV.name)} 해결했다.`);
  E.markRank(s, CITIES[c].owner, 'event');
  if (eventsDone(s) >= 10) E.unlock(s, 'ex_event10');
  if (left) {
    const nm = UNITS[left].name, top = Math.max(0, ...s.units.map(u => u.lv));
    const why = s.units.some(u => u.tid === left) ? '이미 함께하고 있다.' : top < EX_JOIN_LV ? `"상단이 더 커지면 다시 보지요." (일행 최고 Lv${EX_JOIN_LV}부터 합류할 수 있다)` : '"아직은 때가 아니오."';
    return { done: true, left, say: `${nm}${josa(nm, '은', '는')} 고개를 숙여 고마워했지만 따라나서지는 않았다. ${why}${x.exAgain[c] ? ` ${EX_RETRY_DAYS}일 뒤 다시 찾아오면 사건이 다시 열린다.` : ''}`, got, items: out.items };
  }
  return { done: true, say: st0.EV.done, got, items: out.items };
}

// ---------------- 숨은 장소 ----------------
// 상태: ex.clue[c] 단서, ex.hid[c] 다녀옴, ex.run = { c, st } 탐사 중
export function hiddenState(s, c) {
  const x = ex(s), H = HIDDEN[c];
  return { H, clue: !!x.clue[c], done: !!x.hid[c], run: x.run?.c === c ? x.run : null };
}
export const hiddenDone = s => Object.keys(ex(s).hid).length;
export const clueCost = s => E.rumorCost(s) * 3;
// 명소를 다 보고도 단서가 없으면 주점 소문으로 산다
export function buyClue(s, c) {
  const x = ex(s);
  if (x.clue[c]) return { err: '이미 단서가 있다' };
  if (!sightsHere(c).every(sg => x.seen[sg.id])) return { err: '명소부터 둘러보자' };
  const n = clueCost(s); if (s.player.gold < n) return { err: '돈이 모자랍니다' };
  s.player.gold -= n; x.clue[c] = true;
  return { got: [`−${n.toLocaleString()}냥`, `단서: ${HIDDEN[c].name}`] };
}
export function startHidden(s, c) {
  const st = hiddenState(s, c);
  if (!st.clue) return { err: '단서가 없다' };
  if (st.done) return { err: '이미 다녀왔다' };
  if (s.player.city !== c || s.player.travel) return { err: '그 도시에 있어야 한다' };
  if (!E.partyUnits(s).length) return { err: '일행이 없다' };
  const news = E.tick(s);
  ex(s).run = { c, st: 0 };
  return { news };
}
export function stageOf(s) {
  const r = ex(s).run; if (!r) return null;
  const [text, gs] = HIDDEN[r.c].stages[r.st];
  return { c: r.c, i: r.st, n: HIDDEN[r.c].stages.length, text, gs };
}
// 갈래를 고른다: {say, got, fight?, foes?, hurt?}. 싸움이면 화면이 싸운 뒤 afterFight를 부른다
export function chooseStage(s, i, roll = Math.random()) {
  const x = ex(s), g = stageOf(s)?.gs[i]; if (!g) return { err: '탐사 중이 아닙니다' };
  const c = x.run.c;
  if (roll < g.ok) {
    const out = {};
    const got = give(s, c, g.win?.r, out);
    return { ...nextStage(s), say: g.win?.say || '무사히 지나갔다.', got, items: out.items, good: true };
  }
  const L = g.lose || {};
  if (L.fight) return { say: L.say || '적이 나타났다!', fight: true, foes: E.regionFoes(s, L.fight, L.n || 3, 0, L.sea ? true : undefined, L.foes, L.chief) };
  let got = [];
  if (L.hurt) {
    for (const u of E.partyUnits(s)) { const mx = E.unitStats(s, u).hp; u.hp = Math.max(1, u.hp - Math.round(mx * L.hurt)); }
    got = [`일행 체력 −${Math.round(L.hurt * 100)}%`];
  }
  return { ...nextStage(s), say: L.say || (L.hurt ? '조금 다쳤다.' : '별일 없었다.'), got };
}
export function afterFight(s, won) {
  if (!won) { ex(s).run = null; return { say: '물러날 수밖에 없었다. 다음에 다시 오자.', end: true, fail: true }; }
  return { ...nextStage(s), say: '적을 물리치고 앞으로 나아갔다.', got: [] };
}
function nextStage(s) {
  const x = ex(s), r = x.run;
  r.st++;
  if (r.st < HIDDEN[r.c].stages.length) return {};
  const c = r.c, out = {};
  x.run = null; x.hid[c] = s.day || 1;
  const fin = HIDDEN[c].end;
  const got = give(s, c, fin.r, out);
  E.log(s, `[견문] 숨은 장소 「${HIDDEN[c].name}」${jo2(HIDDEN[c].name)} 끝까지 탐사했다.`);
  if (hiddenDone(s) >= 5) E.unlock(s, 'ex_hidden5');
  return { end: true, fin: { say: fin.say, got, items: out.items } };
}
export const quitHidden = s => { ex(s).run = null; return quitOnce(s); };

// 이 도시에서 아직 할 것이 있나 (작은 탭 점)
export function hasNew(s) {
  const c = s.player.city; if (s.player.travel || !SIGHTS[c]) return false;
  const x = ex(s);
  return sightsHere(c).some(sg => !x.seen[sg.id] && !reqText(s, c, sg.req)) || visitsHere(s, c).length > 0;
}
// 나라별 진행
export function nationProgress(s) {
  const x = ex(s);
  return Object.keys(NATION_BONUS).map(f => {
    const list = nationCities(f).flatMap(c => sightsHere(c));
    return { f, name: FACTIONS[f]?.name || f, seen: list.filter(sg => x.seen[sg.id]).length, total: list.length, done: !!x.nat[f], text: NATION_BONUS[f].text };
  });
}
export { josa };
