// 이야기 사건 시험: 세력마다 몇 해를 위임으로 돌리며 사건을 아무 선택지나 골라 넘긴다.
// node tools/story_sim.mjs [months] [choice: first|last|random]
import { newGame, activate } from '../js/engine/state.js';
import { endTurn } from '../js/engine/turn.js';
import { resolveEvent, eventView } from '../js/engine/events.js';
import { FACTIONS } from '../js/data/factions.js';
import { makeLord } from '../js/data/lord.js';

const months = +(process.argv[2] || 30), how = process.argv[3] || 'random';
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const list = [...FACTIONS.map(f => f.id), 'lord'];
let bad = 0;
for (const fid of list) {
  const lord = fid === 'lord' ? makeLord({ name: '시험', race: 'man', path: 'free', route: 'free', city: 'bree', color: '#844', s: [70, 70, 70, 70, 70] }) : null;
  const st = activate(newGame(fid, 'normal', lord));
  for (const c of Object.values(st.cities)) if (c.owner === fid) c.policy = 'bal';
  const seen = [];
  try {
    for (let m = 0; m < months && !st.over; m++) {
      endTurn(st);
      while (st.pending?.length) {
        const v = eventView(st, st.pending[0]);
        if (!v.title || !v.text) throw new Error('빈 사건 ' + st.pending[0].id);
        const okIdx = v.choices.map((c, i) => (c.ok === false ? -1 : i)).filter(i => i >= 0);
        const k = how === 'first' ? okIdx[0] : how === 'last' ? okIdx[okIdx.length - 1] : okIdx[Math.floor(Math.random() * okIdx.length)];
        const id = st.pending[0].id;
        const t = resolveEvent(st, 0, k ?? 0);
        if (t == null) { st.pending.shift(); continue; }
        if (/^story-|^bond|^rivalry/.test(id)) seen.push(`${st.date.y}.${st.date.m} ${v.title}`);
      }
    }
  } catch (e) { bad++; console.log('!!', fid, e.stack.split('\n').slice(0, 3).join(' | ')); }
  const s = st.story?.[fid] || st.story?.[st.player];
  console.log(fid.padEnd(10), `장 ${s?.ch || 0}/3 길 ${s?.path || '-'} · 인연 ${Object.keys(st.bonds || {}).length} · ${seen.length}건`);
  if (process.env.V) seen.forEach(x => console.log('   ', x));
}
process.exit(bad ? 1 : 0);
