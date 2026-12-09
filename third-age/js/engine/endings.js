// 엔딩: 매달 끝에 확인한다. 이긴 엔딩은 계속 플레이할 수 있고, 진 엔딩(멸망)은 끝이다. DOM을 쓰지 않는다.
import { factionById, FACTIONS } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { rulerOf } from './officers.js';
import { j } from '../josa.js';

const side = st => factionById[st.player]?.side;
const owns = (st, c, test) => { const o = st.cities[c]?.owner; return !!o && test(o); };
const sideOwns = (st, c, sd) => owns(st, c, o => factionById[o]?.side === sd);
const count = (st, f) => Object.values(st.cities).filter(c => c.owner === f).length;
const who = st => F(st).startsWith(ruler(st)) ? ruler(st) : `${F(st)}의 ${ruler(st)}`;
const span = st => yrs(st) < 1 ? '한 해도 채 안 되는' : `${yrs(st)}년에 걸친`;
const ruler = st => { const r = rulerOf(st, st.player); return r && officerById[r] ? officerById[r].name : '이름 없는 군주'; };
const F = st => factionById[st.player].name;
const yrs = st => st.date.y - 3018;

export const ENDINGS = {
  'free-ring': { title: '왕의 귀환', kind: 'win', art: 'ev-mount-doom',
    when: st => side(st) === 'free' && st.ring?.stage === 'destroyed',
    text: st => [`운명의 산 불길 속에 반지가 사라지고, 바랏두르의 탑이 무너졌다.`, `${j(who(st), '은/는')} 자유 민족들과 함께 그 날을 맞았다. 사람들은 제3시대가 저물고 새 시대가 온다고 노래한다.`, `${span(st)} 싸움 끝에, 서쪽의 깃발이 다시 바람에 나부낀다.`] },
  'free-war': { title: '검은 탑의 몰락', kind: 'win', art: 'ev-black-gate',
    when: st => side(st) === 'free' && sideOwns(st, 'barad-dur', 'free'),
    text: st => [`반지 없이도 서쪽의 군대는 검은 문을 넘었다.`, `${F(st)}의 깃발이 바랏두르 폐허 위에 꽂혔다. 어둠의 군주는 형체를 잃고 바람 속에 흩어졌다.`, `칼로 얻은 평화다. 그러나 평화임에는 틀림없다.`] },
  'shadow-ring': { title: '하나의 반지', kind: 'win', art: 'ev-ring-temptation',
    when: st => side(st) === 'shadow' && st.ring?.stage === 'held' && st.ring.holder === 'mordor' && rulerOf(st, 'mordor') === 'sauron',
    text: st => [`잃어버린 반지가 주인의 손가락으로 돌아갔다.`, `바랏두르 꼭대기의 눈이 온 땅을 내려다본다. 그 그늘 아래서 ${j(who(st), '은/는')} 충실한 종으로 큰 몫을 받았다.`, `서쪽의 빛은 하나둘 꺼지고, 세상은 길고 긴 밤으로 들어간다.`] },
  'shadow-war': { title: '백색 도시의 함락', kind: 'win', art: 'ev-osgiliath',
    when: st => side(st) === 'shadow' && sideOwns(st, 'minas-tirith', 'shadow') && sideOwns(st, 'edoras', 'shadow'),
    text: st => [`미나스 티리스의 흰 탑이 무너지고, 에도라스의 황금 궁전이 불탔다.`, `서쪽의 두 왕국이 쓰러지자 남은 자들은 산과 숲으로 숨었다. ${F(st)}의 군세가 평원을 덮는다.`, `반지는 아직 어딘가에 있다. 그러나 그것을 막을 칼은 이제 없다.`] },
  'ring-lord': { title: '새로운 어둠의 군주', kind: 'special', art: 'ev-ring-temptation',
    when: st => st.ring?.holder === st.player && st.ring.corrupt >= 100 && st.player !== 'mordor',
    text: st => [`${j(ruler(st), '은/는')} 마침내 반지를 손가락에 끼웠다.`, `그 이름은 두려움과 함께 불리고, 옛 벗들은 하나둘 등을 돌렸다. 사우론이 떠난 자리에 새 그림자가 선다.`, `연대기는 이것을 승리라 적을 것인가, 몰락이라 적을 것인가.`] },
  'sail-west': { title: '서쪽 바다 너머로', kind: 'special', art: 'ev-havens',
    when: st => st.flags?.sailWest === st.player,
    text: st => [`반지가 사라지자 요정들의 시대도 저물었다.`, `${F(st)}의 요정들은 회색항구에서 흰 배에 올랐다. 가운데땅은 이제 인간의 땅이 될 것이다.`, `수평선 너머로 금빛 노래가 멀어져 간다.`] },
  conqueror: { title: '패왕', kind: 'win', art: 'ev-coalition',
    when: st => st.player !== 'lord' && count(st, st.player) >= 24,
    text: st => [`서른세 성 가운데 ${count(st, st.player)}곳에 ${F(st)}의 깃발이 오른다.`, `진영도, 반지도 더는 중요하지 않다. ${j(ruler(st), '이/가')} 가운데땅의 패자로 섰다.`, `그러나 넓은 땅을 지키는 일은 얻는 일보다 어렵다는 것을, 역사는 늘 증명해 왔다.`] },
  'lord-king': { title: '이름 없는 왕', kind: 'win', art: 'ev-coalition',
    when: st => st.player === 'lord' && (count(st, 'lord') >= 24 || (st.lord?.route === 'indep' && count(st, 'lord') >= 12 && yrs(st) >= 3)),
    text: st => [`${st.lord.city === 'hobbiton' ? '호빗골' : st.lord.city === 'bree' ? '브리' : '회색항구'}의 작은 영지에서 시작한 ${j(st.lord.name, '이/가')} 이제 ${count(st, 'lord')}개의 성을 다스린다.`, `자유도 어둠도 아닌 길을 걸어, 아무도 이름을 몰랐던 자가 새 왕조의 첫 왕이 되었다.`, `사람들은 그를 "${st.lord.name} 대왕"이라 부르기 시작했다.`] },
  darkness: { title: '긴 밤', kind: 'lose', art: 'ev-ring-temptation',
    when: st => side(st) !== 'shadow' && st.ring?.stage === 'held' && st.ring.holder === 'mordor' && rulerOf(st, 'mordor') === 'sauron'
      && !FACTIONS.some(f => f.side === 'free' && f.id !== st.player && st.factions[f.id]?.alive && count(st, f.id) >= 3) && count(st, st.player) <= 3,
    text: st => [`반지가 주인에게 돌아가고, 서쪽의 나라들은 하나둘 무너졌다.`, `${F(st)}의 성 몇 곳만이 어둠 속 작은 불빛처럼 버티고 있다.`, `싸움은 계속될 수 있다. 그러나 노래는 이미 끝났다.`] },
  'shadow-broken': { title: '주인의 몰락', kind: 'lose', art: 'ev-mount-doom',
    when: st => side(st) === 'shadow' && st.ring?.stage === 'destroyed',
    text: st => [`땅이 울리고 동쪽 하늘이 찢어졌다. 바랏두르가 무너지고 주인의 힘이 사라졌다.`, `${F(st)}의 병사들은 갑자기 목적을 잃은 듯 흩어졌다. ${j(ruler(st), '은/는')} 남은 이들을 모아 버틸 것인가, 무릎 꿇을 것인가.`, `연대기는 여기서 한 장을 접는다. 그러나 이야기는 계속할 수 있다.`] },
  fallen: { title: '연대기의 끝', kind: 'lose', art: null,
    when: st => st.over === 'fallen',
    text: st => [`${F(st)}의 마지막 성이 무너졌다.`, `남은 이들은 뿔뿔이 흩어져 옛 영광을 노래할 뿐이다.`, `${yrs(st)}년의 이야기가 여기서 끝난다.`] },
};

// 이번 달 새로 이른 엔딩 (한 판에 같은 엔딩은 한 번만)
export function checkEnding(st) {
  st.endings ||= [];
  for (const [id, E] of Object.entries(ENDINGS)) {
    if (st.endings.includes(id)) continue;
    if (E.when(st)) { st.endings.push(id); return id; }
  }
  return null;
}

// 엔딩 화면에 쓸 요약
export function summary(st) {
  const cities = count(st, st.player);
  const officers = Object.values(st.officers).filter(o => o.faction === st.player && o.status !== 'dead').length;
  const fallen = (st.chronicle || []).filter(c => c.title === '함락').length;
  return { years: yrs(st), months: (st.date.y - 3018) * 12 + st.date.m - 3, cities, officers, taken: fallen };
}
