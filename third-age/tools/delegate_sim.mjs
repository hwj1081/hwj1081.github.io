// 위임 시험: 같은 세력을 AI로, 또 모든 성을 균형 위임한 플레이어로 돌려 몇 해 뒤 성 수를 견준다.
// node tools/delegate_sim.mjs [months] [faction]
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { newGame, activate } = await import(root + '/js/engine/state.js');
const { endTurn } = await import(root + '/js/engine/turn.js');
const { resolveEvent, eventView } = await import(root + '/js/engine/events.js');
const { FACTIONS } = await import(root + '/js/data/factions.js');
const { cityById } = await import(root + '/js/data/cities.js');
const months = +(process.argv[2] || 36), only = process.argv[3];
const run = (fid, asPlayer, seed0) => {
  let seed = seed0; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const st = activate(newGame(asPlayer ? fid : (fid === 'dale' ? 'erebor' : 'dale'), 'normal'));
  if (asPlayer) for (const c of Object.values(st.cities)) if (c.owner === fid) c.policy = 'bal';
  const log = [];
  for (let m = 0; m < months && !st.over; m++) {
    const rep = endTurn(st);
    if (asPlayer) for (const b of rep.battles) log.push(`${st.date.y}.${st.date.m} ${b.atk}→${cityById[b.city].name} ${b.win === 0 ? '함락' : '막음'}`);
    let g = 0; while (st.pending?.length && g++ < 40) { const v = eventView(st, st.pending[0]); const ok = v.choices.map((c, i) => c.ok === false ? -1 : i).filter(i => i >= 0); if (resolveEvent(st, 0, ok[Math.floor(Math.random() * ok.length)] ?? 0) == null) st.pending.shift(); }
  }
  const n = Object.values(st.cities).filter(c => c.owner === fid).length;
  return { n, gold: st.factions[fid].gold, log, over: st.over };
};
let tot = [0, 0];
for (const f of FACTIONS) {
  if (only && f.id !== only) continue;
  const a = [], p = [];
  for (const s of [3, 17, 41]) { a.push(run(f.id, false, s).n); const r = run(f.id, true, s); p.push(r.n); if (only && s === 3) console.log(r.log.join('\n')); }
  tot[0] += a.reduce((x, y) => x + y); tot[1] += p.reduce((x, y) => x + y);
  console.log(f.id.padEnd(10), 'AI', a.join(','), ' 위임', p.join(','));
}
console.log('합', tot);
