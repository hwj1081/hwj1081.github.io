// 추천 명령 시험: 플레이어가 매달 "추천 명령"만 누르고 넘길 때, 옛 판단(위임과 같은 autoOrder)과 새 판단(advise)을 견준다.
// node tools/recommend_sim.mjs [months] [faction]
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { newGame, activate } = await import(root + '/js/engine/state.js');
const { endTurn, idleOfficers } = await import(root + '/js/engine/turn.js');
const { resolveEvent, eventView } = await import(root + '/js/engine/events.js');
const { FACTIONS } = await import(root + '/js/data/factions.js');
const { autoOrder } = await import(root + '/js/engine/domestic.js');
const { S } = await import(root + '/js/engine/officers.js');
const { resetThreat } = await import(root + '/js/engine/delegate.js');
const { adviseOrders, levyAdvice } = await import(root + '/js/engine/advise.js');
const { buyLevy } = await import(root + '/js/engine/domestic.js');
const LEVY = process.env.LEVY !== '0';
const months = +(process.argv[2] || 24), only = process.argv[3];
const STAT = { develop: 3, patrol: 4, court: 4 }; // 도시에 하나뿐인 일: 가장 잘 맞는 장수에게 갔는가

const run = (fid, mode, seed0) => {
  let seed = seed0; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const st = activate(newGame(fid, 'normal'));
  const mix = {}, fit = { n: 0, s: 0 };
  for (let m = 0; m < months && !st.over; m++) {
    resetThreat();
    const ids = idleOfficers(st);
    if (mode === 'old') { st.courting = {}; st.moving = {}; for (const id of ids) { const o = autoOrder(st, id, 'bal'); if (o) st.orders[id] = o; } }
    else { for (const [id, r] of Object.entries(adviseOrders(st, ids))) st.orders[id] = r.order; if (LEVY) for (const l of levyAdvice(st)) { let k = l.n; while (k >= 100) { const g = buyLevy(st, l.city, fid); if (!g) break; k -= g; } } }
    for (const [id, o] of Object.entries(st.orders)) {
      mix[o.cmd] = (mix[o.cmd] || 0) + 1;
      // 맞춤: 그 일에 쓰이는 능력이 그 성 장수들 가운데 몇 등인가 (1이 가장 잘 맞음)
      const k = STAT[o.cmd]; if (k == null) continue;
      const mates = Object.keys(st.officers).filter(x => st.officers[x].faction === fid && st.officers[x].city === st.officers[id].city && st.officers[x].status === 'serving');
      if (mates.length < 2) continue;
      const rank = mates.filter(x => S(st, x)[k] > S(st, id)[k]).length / (mates.length - 1);
      fit.n++; fit.s += rank;
    }
    endTurn(st);
    let g = 0; while (st.pending?.length && g++ < 40) { const v = eventView(st, st.pending[0]); const ok = v.choices.map((c, i) => c.ok === false ? -1 : i).filter(i => i >= 0); if (resolveEvent(st, 0, ok[Math.floor(Math.random() * ok.length)] ?? 0) == null) st.pending.shift(); }
  }
  const mine = Object.values(st.cities).filter(c => c.owner === fid);
  const offs = Object.values(st.officers).filter(o => o.faction === fid && o.status !== 'dead');
  return {
    n: mine.length, levy: mine.reduce((s, c) => s + (c.levy || 0), 0), gold: st.factions[fid].gold, food: st.factions[fid].food,
    bld: mine.reduce((s, c) => s + c.buildings.reduce((t, b) => t + (b?.lv || 0), 0), 0),
    troops: offs.reduce((s, o) => s + o.troops, 0), train: Math.round(offs.reduce((s, o) => s + o.train, 0) / offs.length),
    morale: Math.round(mine.reduce((s, c) => s + c.morale, 0) / mine.length), offs: offs.length,
    mix, fit: fit.n ? fit.s / fit.n : 0,
  };
};
const tot = { old: {}, new: {} };
for (const f of FACTIONS) {
  if (only && f.id !== only) continue;
  const line = [];
  for (const mode of ['old', 'new']) {
    const T = tot[mode];
    for (const s of [3, 17, 41]) {
      const r = run(f.id, mode, s);
      for (const k of ['n', 'levy', 'gold', 'food', 'bld', 'troops', 'train', 'morale', 'offs', 'fit']) T[k] = (T[k] || 0) + r[k];
      for (const [k, v] of Object.entries(r.mix)) (T.mix ||= {})[k] = (T.mix[k] || 0) + v;
      T.runs = (T.runs || 0) + 1;
      (T.per ||= {})[f.id] = [...(T.per[f.id] || []), r.n];
      if (s === 3) line.push(`${mode} 성${r.n} 금${r.gold} 건물${r.bld} 병${r.troops} 훈${r.train} 민${r.morale} 장${r.offs}`);
    }
  }
  console.log(f.id.padEnd(10), 'old', tot.old.per[f.id].join(','), 'new', tot.new.per[f.id].join(','));
}
for (const mode of ['old', 'new']) {
  const T = tot[mode], n = T.runs, avg = k => Math.round(T[k] / n);
  const all = Object.values(T.mix).reduce((a, b) => a + b, 0);
  console.log(mode, `성 ${T.n} · 수비대 ${avg('levy')} · 금 ${avg('gold')} · 식량 ${avg('food')} · 건물 ${avg('bld')} · 병 ${avg('troops')} · 훈련 ${avg('train')} · 민심 ${avg('morale')} · 장수 ${avg('offs')} · 맞춤(0 최고) ${(T.fit / n).toFixed(2)}`);
  console.log('   ', Object.entries(T.mix).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join(' · '));
}
