// 재능: 장수가 레벨 3·5·8에 오르면 셋 가운데 하나를 고른다(성장 갈래).
// 전투 재능은 전투 카드에, 능력 재능은 능력치에 바로 더해진다.
//   out 주는 피해 배율, in 받는 피해 배율, dodge 피할 확률, gm 전투 시작 사기, master 기술 발동 확률 가산, exp 경험치 배율, s 능력치
export const TALENTS = {
  blade:   { name: '칼날', kind: 'battle', out: 1.08, desc: '주는 피해 +8%' },
  iron:    { name: '강철', kind: 'battle', in: 0.92, desc: '받는 피해 −8%' },
  swift:   { name: '날램', kind: 'battle', dodge: 0.06, desc: '공격을 피할 확률 +6%' },
  master:  { name: '숙련', kind: 'battle', master: 0.08, desc: '전투 기술 발동 확률 +8%p' },
  banner:  { name: '깃발', kind: 'battle', gm: 6, desc: '전투 시작 사기 +6' },
  hunter:  { name: '사냥꾼', kind: 'battle', vsShadow: 1.1, desc: '어둠 진영에 주는 피해 +10%' },
  learner: { name: '배움', kind: 'growth', exp: 1.5, desc: '얻는 경험치 +50%' },
  might:   { name: '완력', kind: 'stat', s: [5, 0, 0, 0, 0], desc: '무용 +5' },
  general: { name: '용병술', kind: 'stat', s: [0, 5, 0, 0, 0], desc: '통솔 +5' },
  sage:    { name: '지혜', kind: 'stat', s: [0, 0, 5, 0, 0], desc: '지력 +5' },
  ruler:   { name: '다스림', kind: 'stat', s: [0, 0, 0, 5, 0], desc: '정치 +5' },
  grace:   { name: '인품', kind: 'stat', s: [0, 0, 0, 0, 5], desc: '매력 +5' },
};
export const TALENT_LV = [3, 5, 8];
// 승급: 이 레벨에 이르면 등급이 한 단계 오른다 (전설로는 오르지 않는다)
export const PROMOTE = { 4: { N: 'E' }, 6: { E: 'H' } };
export const PROMOTE_BONUS = [3, 3, 2, 2, 3];

// 셋을 고른다: 전투 둘 + 능력·성장 하나. 장수와 레벨로 정해져 매번 같다
export function talentChoices(live, id, lv) {
  const own = new Set(live.tal || []);
  let h = 7; for (const ch of id + lv) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = (list, n) => { const a = list.filter(k => !own.has(k)); const out = []; while (a.length && out.length < n) { h = (h * 1103515245 + 12345) >>> 0; out.push(a.splice(h % a.length, 1)[0]); } return out; };
  const battle = Object.keys(TALENTS).filter(k => TALENTS[k].kind === 'battle');
  // 능력 재능은 장수의 가장 높은 능력 둘 쪽으로
  const top = [0, 1, 2, 3, 4].sort((a, b) => live.s[b] - live.s[a]).slice(0, 2);
  const stat = Object.keys(TALENTS).filter(k => TALENTS[k].kind === 'stat' && top.includes(TALENTS[k].s.findIndex(v => v > 0)));
  return [...pick(battle, 2), ...pick([...stat, 'learner'], 1)];
}
// 전투에 쓰는 재능 효과
export function talentFx(live) {
  const fx = { out: 1, in: 1, dodge: 0, gm: 0, master: 0, vsShadow: 1 };
  for (const k of live?.tal || []) {
    const t = TALENTS[k]; if (!t) continue;
    if (t.out) fx.out *= t.out; if (t.in) fx.in *= t.in; if (t.vsShadow) fx.vsShadow *= t.vsShadow;
    fx.dodge += t.dodge || 0; fx.gm += t.gm || 0; fx.master += t.master || 0;
  }
  return fx;
}
