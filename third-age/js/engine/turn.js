// 턴(한 달) 처리. 명령 실행 → 수입·지출 → 민심 → 날짜. 월말 보고를 돌려준다.
import { CITIES, cityById } from '../data/cities.js';
import { FACTIONS } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { execute, autoOrder, canOrder, cityIncome, upkeep, cityFx, spendSurplus } from './domestic.js';
import { dateText, season } from './state.js';
import { monthlyLoyalty, S } from './officers.js';
import { j } from '../josa.js';
import { fight, applyBattle, aiPlans, playerPlans, defenseOf } from './battle.js';
import { afterBattle, monthlyDiplomacy } from './diplomacy.js';
import { monthlyRing } from './ring.js';
import { checkEvents } from './events.js';
import { monthlyItems, gearFx } from './items.js';
import { yearlyAging } from './officers.js';
import { checkEnding } from './endings.js';
import { chron } from './chronicle.js';
import { AWAKEN } from '../data/items.js';
import { delegatePlans, resetThreat } from './delegate.js';
import { deliverConvoys, continueMarches } from './troops.js';
import { tradeIncome, monthlyOrder, monthlyRevival, hasGood } from './realm.js';

// 이번 달 명령이 남은 아군 장수 (위임 도시는 빼고)
export function idleOfficers(st) {
  return Object.keys(st.officers).filter(id =>
    canOrder(st, id) && !st.orders[id] && !st.cities[st.officers[id].city].policy);
}

export function endTurn(st, rnd = Math.random) {
  const rep = { date: { ...st.date }, title: dateText(st.date), mine: [], world: [], income: null, found: [], joined: [], battles: [] };
  const say = (fid, text) => { if (fid === st.player) rep.mine.push(text); };

  // 0) 전투: 플레이어 출정 → AI 출정. 싸운 장수는 이번 달 다른 일을 하지 않는다
  const fought = new Set();
  const battle = plan => {
    const b = fight(st, plan, rnd);
    const war = afterBattle(st, plan.atk.fid, plan.def.fid);
    const res = applyBattle(st, b, rnd);
    res.lines.unshift(...war);
    Object.assign(b, { fates: res.fates, lines: res.lines, date: { ...st.date } });
    for (const c of b.cards) if (c.id) fought.add(c.id);
    if (plan.atk.fid === st.player || plan.def.fid === st.player) {
      const st2 = (st.stats ||= { wins: 0, losses: 0, joined: 0 });
      if ((b.win === 0) === (plan.atk.fid === st.player)) st2.wins++; else st2.losses++;
      rep.battles.push(b); rep.mine.push(...res.lines); }
    else { rep.world.push(...war); if (res.taken) rep.world.push(res.lines[war.length]); }
  };
  resetThreat();
  const mineP = playerPlans(st);
  const auto = delegatePlans(st, new Set(mineP.map(g => g.target)));
  for (const g of mineP) {
    if (st.cities[g.target].owner === st.player) { rep.mine.push('출정할 곳이 이미 우리 땅이 되어 군사를 거두었다.'); continue; }
    battle({ atk: g.atk, def: defenseOf(st, g.target) });
  }
  for (const p of auto) {
    const ok = id => !id || (st.officers[id].faction === st.player && st.officers[id].status === 'serving' && st.officers[id].city === p.atk.from && !fought.has(id));
    if (st.cities[p.def.city].owner === st.player || !p.atk.ids.every(ok)) continue;
    rep.mine.push(`${cityName(p.atk.from)}의 태수가 ${j(cityName(p.def.city), '으로/로')} 출정했다. (위임)`);
    battle({ atk: p.atk, def: defenseOf(st, p.def.city) });
    if (st.cities[p.def.city].owner === st.player) st.cities[p.def.city].policy = st.cities[p.atk.from].policy; // 맡긴 성이 얻은 성도 같은 방침으로
  }
  for (const plan of aiPlans(st, rnd)) {
    const ok = id => !id || (st.officers[id].faction === plan.atk.fid && st.officers[id].status === 'serving' && st.officers[id].city === plan.atk.from && !fought.has(id));
    if (st.cities[plan.def.city].owner === plan.atk.fid || st.cities[plan.atk.from].owner !== plan.atk.fid || !plan.atk.ids.every(ok)) continue;
    battle({ atk: plan.atk, def: defenseOf(st, plan.def.city) });
  }
  if (st.over) { checkEnding(st); st.reports.unshift(rep); return rep; }

  resetThreat(); // 전투가 끝난 뒤의 형세로 다시 읽는다
  // 1) 명령: 플레이어의 직접 명령 → 위임 도시 → AI 세력 (도시 순서대로)
  const ids = Object.keys(st.officers);
  for (const oid of ids) {
    const order = st.orders[oid];
    if (!order || order.cmd === 'attack' || fought.has(oid) || !canOrder(st, oid)) continue;
    const r = execute(st, oid, order, rnd);
    if (r) say(st.player, r.text || r);
    if (r?.found) { rep.found.push(r.found); if (st.officers[oid].faction === st.player) (st.pending ||= []).push({ id: 'meet', who: r.found, by: oid, city: st.officers[oid].city }); }
    if (r?.joined) rep.joined.push(r.joined);
  }
  for (const line of deliverConvoys(st)) say(st.player, line);
  for (const oid of ids) {
    const live = st.officers[oid];
    if (st.orders[oid] || fought.has(oid) || !canOrder(st, oid, live.faction)) continue;
    const cs = st.cities[live.city];
    const isPlayer = live.faction === st.player;
    if (isPlayer && !cs.policy) continue;
    const order = autoOrder(st, oid, isPlayer ? cs.policy : 'bal');
    const r = execute(st, oid, order, rnd);
    if (r && isPlayer) say(st.player, (r.text || r) + ' (위임)');
    if (r?.found && isPlayer) { rep.found.push(r.found); (st.pending ||= []).push({ id: 'meet', who: r.found, by: oid, city: live.city }); }
    if (r?.joined && isPlayer) rep.joined.push(r.joined);
  }
  (st.stats ||= { wins: 0, losses: 0, joined: 0 }).joined += rep.joined.length;
  st.orders = {}; st.devDone = {}; st.courting = {}; st.moving = {};
  for (const n of st.notes || []) say(n.fid, n.text);
  st.notes = [];

  // 2) 수입과 지출
  for (const f of FACTIONS) {
    const F = st.factions[f.id];
    if (!F.alive) continue;
    let gold = 0, food = 0;
    for (const c of CITIES) {
      if (st.cities[c.id].owner !== f.id) continue;
      const inc = cityIncome(st, c.id);
      gold += inc.gold; food += inc.food;
    }
    const up = upkeep(st, f.id);
    const tr = tradeIncome(st, f.id).gold;
    gold += tr;
    F.gold += gold - up.gold; F.food += food - up.food;
    if (f.id === st.player) rep.income = { gold, food, salary: up.gold, ration: up.food, harvest: st.date.m === 9, trade: tr };
    // 굶주림: 식량이 바닥나면 병사가 달아난다
    if (F.food < 0) {
      F.food = 0;
      for (const [id, o] of Object.entries(st.officers)) if (o.faction === f.id && o.status === 'serving') o.troops = Math.round(o.troops * 0.92);
      for (const c of CITIES) if (st.cities[c.id].owner === f.id) st.cities[c.id].morale = Math.max(0, st.cities[c.id].morale - 5);
      say(f.id, '식량이 바닥나 병사들이 흩어지고 민심이 흉흉하다!');
    }
    if (F.gold < 0) { // 군비를 못 대면 수비대가 흩어진다
      F.gold = 0;
      let cut = false;
      for (const c of CITIES) { const cs = st.cities[c.id]; if (cs.owner === f.id && cs.levy) { cs.levy = Math.round(cs.levy * 0.8 / 100) * 100; cut = true; } }
      if (cut) say(f.id, '군비가 모자라 수비대 일부가 흩어졌다.');
    }
    spendSurplus(st, f.id);
  }
  if (rep.income?.harvest) rep.mine.unshift('가을걷이가 끝나 창고가 가득 찼다.');

  // 3) 민심: 태수의 매력을 향해 천천히 움직이고, 건물 효과를 더한다
  for (const c of CITIES) {
    const cs = st.cities[c.id];
    if (!cs.owner) continue;
    const gov = cs.governor && st.officers[cs.governor]?.city === c.id ? cs.governor : null;
    const target = 45 + (gov ? S(st, gov)[4] / 4 + (domesticMorale(gov)) : 0);
    const fx = cityFx(st, c.id);
    cs.morale += Math.sign(target - cs.morale) * Math.min(1, Math.abs(target - cs.morale)) + (fx.morale || 0);
    cs.morale = Math.max(0, Math.min(100, Math.round(cs.morale)));
  }

  // 3.2) 질서와 소요
  const od = monthlyOrder(st, cityFx, rnd);
  rep.world.push(...od.world);
  for (const c of od.unrest) (st.pending ||= []).push({ id: 'unrest', city: c });
  // 3.5) 충성과 출분
  for (const m of monthlyLoyalty(st, rnd)) say(m.fid, m.text);
  // 3.6) 외교
  const dp = monthlyDiplomacy(st, rnd);
  rep.mine.push(...dp.mine); rep.world.push(...dp.world);
  // 부상 회복
  for (const o of Object.values(st.officers)) {
    if (o.status !== 'injured') continue;
    o.injured -= 1 + (o.faction && st.cities[o.city]?.owner === o.faction && cityFx(st, o.city).heal ? 1 : 0) + gearFx(o).heal + (o.faction && hasGood(st, o.faction, 'herb') ? 1 : 0); // 치유의 집, 저녁별, 약초
    if (o.injured <= 0) o.status = 'serving';
  }

  // 4) 날짜
  st.date.m++;
  if (st.date.m > 12) { st.date.m = 1; st.date.y++; }
  // 5) 반지와 사건 (새 달 첫머리에 일어난다)
  const rg = monthlyRing(st, rnd);
  rep.mine.push(...rg.mine); rep.world.push(...rg.world);
  rep.world.push(...checkEvents(st, [...(st.trig || []), ...rg.events], rnd));
  const rv = monthlyRevival(st, rnd);
  rep.world.push(...rv.world);
  for (const e of rv.events) (st.pending ||= []).push(e);
  const it = monthlyItems(st, rnd);
  rep.world.push(...it.world);
  for (const id of it.awaken) (st.pending ||= []).push({ id: 'awaken', who: id });
  // 6) 해가 바뀌면 모두 한 살씩
  if (st.date.m === 1) for (const m of yearlyAging(st, rnd)) { if (m.fid === st.player) { rep.mine.push(m.text); chron(st, st.player, '별세', m.text); } else rep.world.push(m.text); }
  // 7) 엔딩
  if (st.over === 'fallen') checkEnding(st);
  else rep.ending = checkEnding(st);
  st.trig = [];
  if (st.date.m === 9) rep.world.push('들판이 누렇게 익어 간다. 이달에 수확이 있다.');
  if (st.date.m === 12) rep.world.push('겨울이 다가온다.');

  continueMarches(st); // 행군 중인 장수는 다음 걸음을 미리 정해 둔다
  st.reports.unshift(rep);
  st.reports.length = Math.min(st.reports.length, 12);
  return rep;
}

export { season };
import { domesticFx } from '../data/skills.js';
const domesticMorale = id => domesticFx(id).morale || 0;
export const cityName = id => cityById[id]?.name;
