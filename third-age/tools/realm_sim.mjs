// 나라 살림 시험 (M14): 세력마다 몇 해를 위임으로 돌리며 소요·봉기·복원·부활, 질서, 교역 수입을 본다.
// node tools/realm_sim.mjs [months]
import { newGame, activate } from '../js/engine/state.js';
import { endTurn } from '../js/engine/turn.js';
import { resolveEvent, eventView } from '../js/engine/events.js';
import { FACTIONS } from '../js/data/factions.js';
import { tradeIncome, goodsOf } from '../js/engine/realm.js';

const months = +(process.argv[2] || 60);
let seed = 23; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let bad = 0;
const total = {};
for (const f of FACTIONS) {
  const st = activate(newGame(f.id, 'normal'));
  for (const c of Object.values(st.cities)) if (c.owner === f.id) c.policy = 'bal';
  const n = {}; let revivals = 0, trade = 0, tm = 0, falls = 0;
  try {
    for (let m = 0; m < months && !st.over; m++) {
      const rep = endTurn(st);
      revivals += rep.world.filter(t => t.includes('반란!')).length;
      falls += rep.world.filter(t => t.includes('무너졌다')).length;
      if (rep.income) { trade += rep.income.trade || 0; tm++; }
      let guard = 0;
      while (st.pending?.length && guard++ < 40) {
        const v = eventView(st, st.pending[0]);
        if (!v.title || !v.text || !v.choices.length) throw new Error('빈 사건 ' + st.pending[0].id);
        const okIdx = v.choices.map((c, i) => (c.ok === false ? -1 : i)).filter(i => i >= 0);
        const id = st.pending[0].id;
        const t = resolveEvent(st, 0, okIdx[Math.floor(Math.random() * okIdx.length)] ?? 0);
        if (t == null) { st.pending.shift(); continue; }
        if (['unrest', 'uprising', 'restore'].includes(id)) { n[id] = (n[id] || 0) + 1; total[id] = (total[id] || 0) + 1; }
      }
    }
  } catch (e) { bad++; console.log('!!', f.id, e.stack.split('\n').slice(0, 4).join(' | ')); }
  const mine = Object.keys(st.cities).filter(c => st.cities[c].owner === st.player);
  const ord = mine.length ? Math.round(mine.reduce((a, c) => a + st.cities[c].order, 0) / mine.length) : 0;
  const alive = Object.values(st.factions).filter(x => x.alive).length;
  console.log(f.id.padEnd(10), JSON.stringify(n), `· 성 ${mine.length} 질서 ${ord} · 특산 ${[...goodsOf(st, st.player)].join(',')} · 교역 월 ${tm ? Math.round(trade / tm) : 0} · 금 ${st.factions[st.player].gold} · 멸망 ${falls} 부활 ${revivals} 생존 ${alive}${st.over ? ' · 끝 ' + st.over : ''}`);
}
console.log('합계', JSON.stringify(total));
process.exit(bad ? 1 : 0);
