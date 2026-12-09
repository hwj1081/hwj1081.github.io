// 성장 시험 (M13): 몇 해를 위임으로 돌리며 재능·승급·만남·떠돌이 사건이 얼마나 나오는지 센다.
// node tools/growth_sim.mjs [months]
import { newGame, activate } from '../js/engine/state.js';
import { endTurn } from '../js/engine/turn.js';
import { resolveEvent, eventView } from '../js/engine/events.js';
import { FACTIONS } from '../js/data/factions.js';
import { enhance, canEnhance, craft } from '../js/engine/items.js';
import { itemDef } from '../js/data/items.js';

const months = +(process.argv[2] || 48);
let seed = 11; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let bad = 0;
const total = {};
for (const f of FACTIONS) {
  const st = activate(newGame(f.id, 'normal'));
  for (const c of Object.values(st.cities)) if (c.owner === f.id) { c.policy = 'bal'; }
  const n = {};
  try {
    for (let m = 0; m < months && !st.over; m++) {
      endTurn(st);
      let guard = 0;
      while (st.pending?.length && guard++ < 40) {
        const v = eventView(st, st.pending[0]);
        if (!v.title || !v.text || !v.choices.length) throw new Error('빈 사건 ' + st.pending[0].id);
        const okIdx = v.choices.map((c, i) => (c.ok === false ? -1 : i)).filter(i => i >= 0);
        const id = st.pending[0].id;
        const t = resolveEvent(st, 0, okIdx[Math.floor(Math.random() * okIdx.length)] ?? 0);
        if (t == null) { st.pending.shift(); continue; }
        if (['talent', 'promote', 'meet', 'traveler'].includes(id)) { n[id] = (n[id] || 0) + 1; total[id] = (total[id] || 0) + 1; }
      }
    }
  } catch (e) { bad++; console.log('!!', f.id, e.stack.split('\n').slice(0, 3).join(' | ')); }
  const all = Object.values(st.officers);
  const tal = all.filter(o => o.tal?.length).length, rk = all.filter(o => o.rank).length;
  console.log(f.id.padEnd(10), JSON.stringify(n), `· 재능 가진 장수 ${tal} · 승급 ${rk}`);
}
console.log('합계', JSON.stringify(total));
// 강화 시험
{
  const st = activate(newGame('gondor', 'normal'));
  const F = st.factions.gondor; F.gold = 99999;
  const c = Object.keys(st.cities).find(c => st.cities[c].owner === 'gondor');
  const cs = st.cities[c]; const i = cs.buildings.indexOf(null); if (i >= 0) cs.buildings[i] = { type: 'smithy', lv: 3 };
  const id = 'boromir'; st.officers[id].eq.w = null;
  F.inv.push('w2'); st.officers[id].eq.w = F.inv.pop();
  for (let k = 0; k < 4; k++) { st.date.m = 1 + k; console.log(canEnhance(st, id, 'w'), enhance(st, id, 'w'), st.officers[id].eq.w); }
  console.log(JSON.stringify(itemDef(st.officers[id].eq.w)));
}
process.exit(bad ? 1 : 0);
