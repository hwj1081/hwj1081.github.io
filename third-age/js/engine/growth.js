// 장수의 성장과 만남 사건 (M13): 재능 고르기, 승급, 재야 인재와의 만남, 떠돌이 손님.
// DOM을 쓰지 않는다. events.js 가 EVENTS 에 합친다.
import { officerById, RANKS } from '../data/officers.js';
import { cityById, neighbors } from '../data/cities.js';
import { TALENTS, talentChoices } from '../data/talents.js';
import { courtChance, HIRE_COST, join, takeTalent, gainExp } from './officers.js';
import { stats } from './items.js';
import { j } from '../josa.js';

const nm = id => officerById[id]?.name || id;
const F = st => st.factions[st.player];
const ok = (label, hint, run, okv = true) => ({ label, hint, run, ok: okv });
const pct = p => Math.round(p * 100) + '%';
const STAT = ['무용', '통솔', '지력', '정치', '매력'];
const myCities = st => Object.keys(st.cities).filter(c => st.cities[c].owner === st.player);
// 손님을 맞을 우리 장수: 그 성에서 매력이 가장 높은 이
const host = (st, city) => Object.keys(st.officers).filter(id => { const o = st.officers[id]; return o.faction === st.player && o.status === 'serving' && o.city === city; })
  .sort((a, b) => stats(st.officers[b])[4] - stats(st.officers[a])[4])[0];
// 시험: 손님이 가장 자랑하는 능력으로 우리 장수와 겨룬다
const bestStat = id => { const s = officerById[id].s; return s.indexOf(Math.max(...s)); };
const welcome = (st, who, by) => { join(st, who, st.player, 60 + Math.round(stats(st.officers[by])[4] / 6)); st.officers[who].city = st.officers[by].city; (st.stats ||= { wins: 0, losses: 0, joined: 0 }).joined++; };

function meetChoices(st, d) {
  const by = st.officers[d.by]?.faction === st.player ? d.by : host(st, d.city);
  const t = officerById[d.who], o = st.officers[d.who];
  if (!by || !o || o.status !== 'free') return [ok('돌려보낸다', '', () => '손님은 이미 떠나고 없었다.')];
  const p = courtChance(st, by, d.who), cost = HIRE_COST[t.rank];
  const k = bestStat(d.who), mine = stats(st.officers[by])[k], theirs = t.s[k];
  const pt = Math.max(0.1, Math.min(0.9, 0.5 + (mine - theirs) / 40));
  const fail = () => { o.courted = (o.courted || 0) + 1; return `${j(t.name, '은/는')} 고개를 저었다. "아직은 때가 아니오." (다음엔 조금 더 쉬워진다)`; };
  if (p <= 0) return [
    ok('예를 갖추어 보낸다', '이 손님은 아무 군주에게나 오지 않는다', () => `${j(t.name, '은/는')} 말없이 떠났다. 그를 부를 수 있는 이는 따로 있는 듯하다.`)];
  return [
    ok('뜻을 나눈다', `${nm(by)}의 설득 · 성공 ${pct(p)} · 금 −${cost}`, (st, rnd) => { if (rnd() < p) { F(st).gold -= cost; welcome(st, d.who, by); return `밤새 이야기가 이어졌다. ${j(t.name, '이/가')} 마침내 손을 내밀었다. "그대와 함께 가겠소."`; } return fail(); }, F(st).gold >= cost),
    ok('귀한 예물을 내놓는다', `금 −${cost * 2} · 성공 ${pct(Math.min(0.95, p + 0.3))}`, (st, rnd) => { F(st).gold -= cost * 2; if (rnd() < Math.min(0.95, p + 0.3)) { welcome(st, d.who, by); return `${j(t.name, '은/는')} 예물보다 그 마음을 받았다. 우리 편이 되었다.`; } return fail(); }, F(st).gold >= cost * 2),
    ok(`${j(STAT[k], '으로/로')} 겨뤄 본다`, `${nm(by)} ${STAT[k]} ${mine} 대 ${theirs} · 이기면 금 없이 합류 ${pct(pt)} · 지면 ${nm(by)} 경험만`, (st, rnd) => {
      gainExp(st, by, 25);
      if (rnd() < pt) { welcome(st, d.who, by); return `겨룸 끝에 ${j(t.name, '이/가')} 웃었다. "이만한 이가 섬기는 나라라면." 금 한 닢 없이 우리 편이 되었다.`; }
      return `${j(nm(by), '은/는')} 졌다. ${j(t.name, '은/는')} 정중히 인사하고 떠났지만, 이번 겨룸에서 배운 것이 많았다.`;
    }),
    ok('다음에 다시 찾는다', '재야로 남는다 · 명령으로 다시 등용할 수 있다', () => `${j(t.name, '은/는')} ${cityById[o.city]?.name || '그곳'}에 머물기로 했다.`),
  ];
}

export const GROWTH = {
  talent: {
    title: (st, d) => `재능 — ${nm(d.who)} Lv ${d.lv}`, trigger: true,
    officers: (st, d) => [d.who], player: () => true,
    text: (st, d) => `${j(nm(d.who), '이/가')} 싸움과 일 속에서 단단해졌다. 이제 어느 길로 자랄지 정할 때다. 하나를 고르면 평생의 재능이 된다.`,
    choices: (st, d) => talentChoices(st.officers[d.who], d.who, d.lv).map(k => ok(`${TALENTS[k].name}`, TALENTS[k].desc, (st, rnd, d) => takeTalent(st, d.who, k) || '이미 익힌 재능이었다.')),
  },
  promote: {
    title: (st, d) => `승급 — ${nm(d.who)}`, trigger: true,
    officers: (st, d) => [d.who], player: () => true,
    text: (st, d) => `${j(nm(d.who), '은/는')} 이제 이름 없는 병사가 아니다. 공을 쌓아 ${RANKS[d.rank].name}의 반열에 올랐다. 모든 능력이 오르고 카드의 테가 바뀐다.`,
    choices: (st, d) => [
      ok('칭호를 내린다', '그 장수 충성 +10', (st, rnd, d) => { const o = st.officers[d.who]; o.loyalty = Math.min(100, (o.loyalty || 0) + 10); return `${j(nm(d.who), '이/가')} 무릎을 꿇고 칭호를 받았다. 성 안에 환호가 울렸다.`; }),
      ok('잔치로 기린다', '금 −150 · 그 성 민심 +6', (st, rnd, d) => { F(st).gold -= 150; const c = st.cities[st.officers[d.who].city]; if (c?.owner === st.player) c.morale = Math.min(100, c.morale + 6); return '사흘 동안 잔치가 이어졌다. 젊은 병사들이 그의 이름을 부르며 잔을 들었다.'; }, F(st).gold >= 150),
    ],
  },
  meet: {
    title: (st, d) => `만남 — ${nm(d.who)}`, trigger: true,
    officers: (st, d) => [d.who], player: () => true,
    text: (st, d) => `${j(nm(d.by), '이/가')} 수소문 끝에 ${cityById[d.city]?.name || ''}에서 ${j(officerById[d.who].title + ' ' + nm(d.who), '을/를')} 찾아냈다. 손님은 우리를 가만히 살핀다. 어떻게 맞을 것인가?`,
    choices: meetChoices,
  },
  traveler: {
    title: (st, d) => `떠돌이 손님 — ${nm(d.who)}`, repeat: 5,
    officers: (st, d) => [d.who],
    pickData: (st, rnd) => {
      const inn = myCities(st).some(c => st.cities[c].buildings.some(b => b?.type === 'inn'));
      if (rnd() > (inn ? 0.35 : 0.22)) return null;
      const mine = new Set(myCities(st)), near = new Set([...mine].flatMap(c => neighbors(c)));
      const c = Object.keys(st.officers).filter(id => { const o = st.officers[id]; return o.status === 'free' && !o.faction && !o.returnAt && officerById[id] && (near.has(o.city) || mine.has(o.city)); });
      if (!c.length) return null;
      const who = c[Math.floor(rnd() * c.length)], city = mine.has(st.officers[who].city) ? st.officers[who].city : [...mine].find(m => neighbors(m).includes(st.officers[who].city));
      if (!city || !host(st, city)) return null;
      st.officers[who].hidden = false; st.officers[who].city = city;
      return { who, by: host(st, city), city };
    },
    player: () => true,
    text: (st, d) => `해 질 녘, ${cityById[d.city].name}의 성문에 낯선 이가 나타났다. ${officerById[d.who].title} ${nm(d.who)}. 하룻밤 묵어 갈 곳을 청한다. ${j(nm(d.by), '이/가')} 손님을 맞는다.`,
    choices: meetChoices,
  },
};
