// 나라 살림 사건 (M14): 소요, 옛 왕가의 봉기, 왕가 복원. events.js 가 EVENTS 에 합친다.
import { cityById, CITIES } from '../data/cities.js';
import { officerById } from '../data/officers.js';
import { factionById, FACTIONS } from '../data/factions.js';
import { revive, heirsOf, homeCities, exilesWithUs } from './realm.js';
import { bump } from './diplomacy.js';
import { j } from '../josa.js';

const mk = st => st.date.y * 12 + st.date.m;
const F = st => st.factions[st.player];
const ok = (label, hint, run, okv = true) => ({ label, hint, run, ok: okv });
const cl = v => Math.max(0, Math.min(100, Math.round(v)));
const fn = f => factionById[f]?.name || '';
const nm = id => officerById[id]?.name || id;
const myCities = st => Object.keys(st.cities).filter(c => st.cities[c].owner === st.player);

export const REALM_EVENTS = {
  unrest: {
    title: (st, d) => `소요 — ${cityById[d.city].name}`, trigger: true,
    player: () => true,
    text: (st, d) => `${cityById[d.city].name}의 거리에 불길이 솟았다. 굶주리고 성난 사람들이 창고 문을 두드리고, 수비대는 갈팡질팡한다. (질서 ${st.cities[d.city].order} · 민심 ${st.cities[d.city].morale})`,
    choices: (st, d) => {
      const cs = st.cities[d.city], pop = cityById[d.city].pop, relief = pop * 120;
      return [
        ok('군을 풀어 누른다', '질서 +20 · 민심 −5 · 수비대 −40%', () => { cs.order = cl(cs.order + 20); cs.morale = cl(cs.morale - 5); cs.levy = Math.round((cs.levy || 0) * 0.6 / 100) * 100; return '창끝이 거리를 쓸었다. 성은 조용해졌지만 사람들의 눈빛은 차갑다.'; }),
        ok('곡식을 풀고 세금을 깎는다', `금 −${relief} · 식량 −${relief * 2} · 민심 +15 · 질서 +10`, () => { F(st).gold -= relief; F(st).food -= relief * 2; cs.morale = cl(cs.morale + 15); cs.order = cl(cs.order + 10); return '성문 앞에 곡식 자루가 쌓였다. 사람들이 하나둘 집으로 돌아갔다.'; }, F(st).gold >= relief && F(st).food >= relief * 2),
        ok('내버려 둔다', `민심 −8 · 수비대 −20% · 금 −${pop * 50}을 빼앗긴다`, () => { cs.morale = cl(cs.morale - 8); cs.levy = Math.round((cs.levy || 0) * 0.8 / 100) * 100; F(st).gold = Math.max(0, F(st).gold - pop * 50); return '사흘 밤낮 소요가 이어졌다. 창고 몇 채가 털렸다.'; }),
      ];
    },
  },
  uprising: {
    title: (st, d) => `옛 왕가의 봉기 — ${fn(d.f)}`, trigger: true,
    officers: (st, d) => [d.who], player: () => true,
    text: (st, d) => `${cityById[d.city].name}의 사람들이 옛 깃발을 다시 꺼내 들었다. 흩어졌던 ${fn(d.f)}의 ${j(nm(d.who), '이/가')} 성 밖에 나타나 외친다. "이 땅은 본디 우리 것이다!"`,
    choices: (st, d) => {
      const live = st.officers[d.who], ok2 = live?.status === 'free';
      return [
        ok('옛 왕가에 성을 돌려준다', `${j(cityById[d.city].name, '을/를')} 내주고 ${j(fn(d.f), '이/가')} 동맹으로 다시 선다 · 다른 성 민심 +5`, () => {
          if (!ok2 || myCities(st).length < 2) return '성을 내주려 했으나 때를 놓쳤다. 봉기는 흩어졌다.';
          revive(st, d.f, d.city, d.who, { patron: st.player });
          for (const c of myCities(st)) st.cities[c].morale = cl(st.cities[c].morale + 5);
          return `${j(nm(d.who), '이/가')} 성문 앞에서 무릎을 꿇고 감사했다. ${j(fn(d.f), '이/가')} 다시 일어섰고, 그대의 이름은 의로운 군주로 퍼졌다.`;
        }, myCities(st).length >= 2),
        ok(`${j(nm(d.who), '을/를')} 우리 장수로 맞는다`, '금 −400 · 그 장수가 합류 · 질서 +15', () => {
          if (!ok2) return '그는 이미 떠나고 없었다.';
          F(st).gold -= 400;
          Object.assign(live, { faction: st.player, status: 'serving', city: d.city, hidden: false, loyalty: 55, troops: 0, train: 40 });
          st.cities[d.city].order = cl(st.cities[d.city].order + 15);
          return `${j(nm(d.who), '은/는')} 깃발을 내리고 우리 편이 되었다. "백성이 다치지 않는다면."`;
        }, F(st).gold >= 400),
        ok('봉기를 짓밟는다', '질서 +25 · 민심 −15 · 수비대 −50% · 그는 1년 동안 숨는다', () => {
          const cs = st.cities[d.city];
          cs.order = cl(cs.order + 25); cs.morale = cl(cs.morale - 15); cs.levy = Math.round((cs.levy || 0) * 0.5 / 100) * 100;
          if (live) Object.assign(live, { hidden: true, returnAt: mk(st) + 12 });
          return '피가 성문을 적셨다. 봉기는 꺾였지만, 옛 깃발은 사람들의 가슴속에 남았다.';
        }),
      ];
    },
  },
  restore: {
    title: (st, d) => `왕가의 복원 — ${fn(d.f)}`, repeat: 8,
    officers: (st, d) => [d.who],
    pickData: (st, rnd) => {
      if (rnd() > 0.25 || myCities(st).length < 3) return null;
      for (const f of FACTIONS) {
        if (f.id === st.player || st.factions[f.id]?.alive) continue;
        const city = homeCities(f.id).find(c => st.cities[c].owner === st.player && factionById[st.player]?.capital !== c);
        if (!city) continue;
        const who = exilesWithUs(st, f.id)[0] || heirsOf(st, f.id)[0];
        if (who) return { f: f.id, city, who };
      }
      return null;
    },
    player: () => true,
    text: (st, d) => `${j(nm(d.who), '이/가')} 그대 앞에 섰다. "${j(cityById[d.city].name, '은/는')} ${fn(d.f)}의 옛 땅입니다. 저에게 그 성을 맡겨 주신다면, ${fn(d.f)}은 다시 일어나 영원히 그대의 벗이 되겠습니다."`,
    choices: (st, d) => [
      ok('왕가를 다시 세운다', `${j(cityById[d.city].name, '과/와')} ${fn(d.f)}의 옛 장수들이 떠나 동맹국이 된다 · 모든 성 민심 +5 · 같은 진영 관계 +10`, () => {
        const exiles = exilesWithUs(st, d.f);
        if (st.factions[st.player].heir && exiles.includes(st.factions[st.player].heir)) st.factions[st.player].heir = null;
        for (const id of exiles) for (const c of Object.values(st.cities)) for (const k of ['governor', 'general', 'advisor']) if (c[k] === id) c[k] = null;
        revive(st, d.f, d.city, d.who, { patron: st.player });
        for (const id of exiles) Object.assign(st.officers[id], { faction: d.f, city: d.city, loyalty: 90 });
        for (const c of myCities(st)) st.cities[c].morale = cl(st.cities[c].morale + 5);
        for (const f of FACTIONS) if (f.side === factionById[st.player]?.side && f.id !== st.player) bump(st, st.player, f.id, 10);
        return `${cityById[d.city].name}의 탑에 ${fn(d.f)}의 깃발이 다시 올랐다. ${j(nm(d.who), '이/가')} 왕관을 쓰고 그대에게 먼저 고개를 숙였다.`;
      }),
      ok('아직은 우리가 다스린다', '아무 일도 없다', () => `${j(nm(d.who), '은/는')} 말없이 물러났다. 때가 오기를 기다릴 것이다.`),
    ],
  },
};
