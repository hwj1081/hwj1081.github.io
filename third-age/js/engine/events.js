// 사건: 원작 사건, 반지 사건, 위기, 작은 사건. 조건이 맞으면 일어나고, 플레이어와 얽히면 선택지를 준다.
// DOM을 쓰지 않는다. 사건마다:
//   when(st) 조건 / player(st) 플레이어가 고르는가 / text(st,d) 글 / choices(st,d) [{label, hint, ok, run(st,rnd,d)→글}]
//   ai(st,rnd) 플레이어가 아닐 때 저절로 일어나는 일(세상 소식) / art 그림 이름 / city 관련 성
import { factionById, FACTIONS } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { cityById, neighbors } from '../data/cities.js';
import { rulerOf, capture, isRuler, gainExp } from './officers.js';
import { bump, link, declareWar, level } from './diplomacy.js';
import { STAGES, stageOf, joinFellowship, sendToDestroy, ringCity } from './ring.js';
import { j } from '../josa.js';
import { AWAKEN } from '../data/items.js';
import { STORIES } from './stories.js';
import { GROWTH } from './growth.js';
import { REALM_EVENTS } from './realm_events.js';

const mk = st => st.date.y * 12 + st.date.m;
const at = (y, m) => y * 12 + m;
const P = st => st.player;
const side = (st, f = st.player) => factionById[f]?.side;
const alive = (st, f) => !!st.factions[f]?.alive;
const owns = (st, c, f = st.player) => st.cities[c]?.owner === f;
const live = (st, id) => st.officers[id];
const usable = (st, id) => { const o = live(st, id); return o && (o.status === 'serving' || o.status === 'injured'); };
const nm = id => officerById[id].name;
const F = st => st.factions[st.player];
const cityOf = (st, f) => Object.keys(st.cities).filter(c => st.cities[c].owner === f);
const best = (st, f, n = 1, filter = () => true) => Object.keys(st.officers)
  .filter(id => st.officers[id].faction === f && st.officers[id].status === 'serving' && filter(id))
  .sort((a, b) => (st.officers[b].troops + st.officers[b].s[1] * 20) - (st.officers[a].troops + st.officers[a].s[1] * 20)).slice(0, n);
const addTroops = (st, id, n) => { const o = live(st, id); if (o) o.troops = Math.max(0, Math.round(o.troops + n)); };
const scaleTroops = (st, f, cities, k) => { for (const o of Object.values(st.officers)) if (o.faction === f && cities.includes(o.city)) o.troops = Math.round(o.troops * k); };
const morale = (st, f, n, only) => { for (const [c, cs] of Object.entries(st.cities)) if (cs.owner === f && (!only || only.includes(c))) cs.morale = Math.max(0, Math.min(100, cs.morale + n)); };
const boost = (st, id, n) => { const o = live(st, id); if (o) o.s = o.s.map(v => Math.min(100, v + n)); };
const wallUp = (st, c, n) => {
  const cs = st.cities[c], w = cs.buildings.find(b => b?.type === 'wall');
  if (w) w.lv = Math.max(0, Math.min(3, w.lv + n)); else if (n > 0) { const i = cs.buildings.indexOf(null); if (i >= 0) cs.buildings[i] = { type: 'wall', lv: n }; }
  const ww = cs.buildings.find(b => b?.type === 'wall'); if (ww && !ww.lv) cs.buildings[cs.buildings.indexOf(ww)] = null;
};
const ok = (label, hint, run, okv = true) => ({ label, hint, run, ok: okv });

export const EVENTS = {
  // ---------------------------------------------------------------- 반지
  'shire-riders': {
    title: '샤이어의 검은 기사', art: 'ev-shire-riders', city: 'hobbiton', trigger: true, officers: ['frodo', 'sam'],
    player: () => true,
    text: st => `${st.date.y}년 가을, 조용한 샤이어의 길에 검은 옷의 기사들이 나타났다. 그들은 "배긴스"라는 이름을 묻고 다녔고, 같은 밤 젊은 호빗 하나가 친구들과 함께 동쪽으로 길을 떠났다. 그의 품에는 작은 금반지 하나가 있었다.`,
    choices: st => side(st) === 'free'
      ? [ok('순찰자들에게 길을 지키게 한다', '금 −300 · 다음 달 원정의 위험이 줄어든다', st => { F(st).gold -= 300; st.ring.support = 1; return '북방의 순찰자들이 몰래 길을 지키기 시작했다.'; }, F(st).gold >= 300),
        ok('소문으로 흘려듣는다', '아무 일도 하지 않는다', () => '먼 서쪽의 소문일 뿐이라 여겼다.')]
      : [ok('나즈굴의 길을 돕는다', '금 −300 · 다음 달 반지를 노릴 기회가 커진다', st => { F(st).gold -= 300; st.ring.hunt = st.player; return '우리의 첩자들이 검은 기사들의 길잡이가 되었다.'; }, F(st).gold >= 300),
        ok('지켜본다', '아무 일도 하지 않는다', () => '나즈굴의 일에는 끼어들지 않기로 했다.')],
  },
  council: {
    title: '깊은골 회의', art: 'ev-council', city: 'rivendell', trigger: true,
    player: st => side(st) === 'free',
    text: () => '엘론드의 집에 요정과 인간, 난쟁이와 마법사, 그리고 호빗들이 모였다. 오래된 원한과 의심 끝에, 반지를 운명의 산으로 가져가 없애기로 뜻이 모였다. 아홉 원정대가 꾸려진다. 그대의 나라도 사람을 보낼 것인가?',
    choices: st => {
      const cand = best(st, st.player, 2, id => !isRuler(st, id));
      return [
        ...cand.map(id => ok(`${j(nm(id), '을/를')} 원정대에 보낸다`, '그 장수는 원정이 끝날 때까지 돌아오지 않는다 · 원정의 위험이 줄어든다', st => { const t = joinFellowship(st, id); bump(st, st.player, 'rivendell', 10); return t; })),
        ok('금과 보급을 보낸다', '금 −600 · 다음 달 위험이 줄어든다', st => { F(st).gold -= 600; st.ring.support = 1; return '원정대에 금과 보급을 실어 보냈다.'; }, F(st).gold >= 600),
        ok('우리는 우리 땅을 지킨다', '아무것도 보내지 않는다', st => { bump(st, st.player, 'rivendell', -5); return '사신은 빈손으로 돌아갔다.'; }),
      ];
    },
    always: st => {
      const add = [];
      for (const [id, f] of [['gandalf', null], ['aragorn', null], ['legolas', 'mirkwood'], ['gimli', 'erebor'], ['boromir', 'gondor']]) {
        const o = live(st, id);
        if (!o || st.ring.fellowship.includes(id)) continue;
        const wanders = o.status === 'free' && !f;
        const serves = o.status === 'serving' && o.faction !== st.player && side(st, o.faction) === 'free' && (!f || o.faction === f);
        if ((wanders || serves) && joinFellowship(st, id)) add.push(nm(id));
      }
      return `깊은골에서 회의가 열렸다. 반지 원정대가 꾸려졌다${add.length ? ` (${add.join(', ')} 함께)` : ''}.`;
    },
    ai: () => null,
  },
  balrog: {
    title: '모리아의 그림자', art: 'ev-balrog', trigger: true, officers: ['gandalf'],
    player: st => live(st, 'gandalf')?.faction === st.player && usable(st, 'gandalf'),
    text: () => '크하잣둠의 깊은 어둠에서 불과 그림자의 악귀가 깨어났다. 좁은 돌다리 위에서 회색의 마법사가 지팡이를 들었다. "너는 지나갈 수 없다!"',
    choices: st => [
      ok('간달프가 다리를 막게 한다', '간달프가 넉 달 동안 사라진다 · 돌아오면 백색의 간달프(모든 능력 +6) · 원정은 안전하게 빠져나간다', st => gandalfFalls(st)),
      ok('모두 함께 달아난다', '원정대가 흩어질 위험이 있다', (st, rnd) => {
        if (rnd() < 0.5) { st.ring.hunt = null; st.ring.progress = Math.max(0, st.ring.progress - 50); return '모두 빠져나왔으나 길을 잃고 한 달을 헤맸다.'; }
        return gandalfFalls(st);
      }),
    ],
    ai: st => { const g = live(st, 'gandalf'); if (!g || g.status === 'dead' || g.status === 'captive') return '원정대가 모리아의 어둠을 지났다.'; gandalfFalls(st); return '모리아에서 간달프가 불의 악귀와 함께 어둠 속으로 떨어졌다는 소식이 들린다.'; },
  },
  breaking: {
    title: '원정대의 분열', art: null, city: 'henneth-annun', trigger: true, officers: ['boromir'],
    player: st => side(st) === 'shadow' && alive(st, st.player),
    text: () => '라우로스 폭포 위에서 원정대가 흩어졌다. 반지를 지닌 자는 동쪽으로, 나머지는 서쪽으로. 지금이 그들을 덮칠 때다.',
    choices: st => [
      ok('우루크하이를 풀어 뒤쫓는다', '금 −400 · 다음 달 반지를 빼앗을 기회가 크게 오른다', st => { F(st).gold -= 400; st.ring.hunt = st.player; return '추격대가 강가를 따라 달렸다.'; }, F(st).gold >= 400),
      ok('호빗 몇을 잡아 온다', '메리나 피핀을 포로로 잡을 수 있다', (st, rnd) => {
        const t = ['merry', 'pippin'].find(id => live(st, id)?.status === 'free');
        const c = cityOf(st, st.player)[0];
        if (t && c && rnd() < 0.6) { capture(st, t, st.player, c); return `${j(nm(t), '을/를')} 사로잡았다.`; }
        return '작은 놈들은 숲으로 달아났다.';
      }),
    ],
    ai: () => '라우로스 폭포 위에서 원정대가 흩어졌다는 소문이 돈다.',
  },
  'cirith-ungol': {
    title: '키리스 웅골', art: 'ev-cirith-ungol', city: 'cirith-ungol', trigger: true, officers: ['frodo', 'sam'],
    player: () => true,
    text: st => side(st) === 'free'
      ? '두 호빗이 그림자 산맥의 좁은 계단을 오른다. 어둠 속에서 별빛 유리병이 희미하게 빛난다. 저 위에는 거미의 굴과 오크의 탑이 있다.'
      : '키리스 웅골의 탑에서 수상한 것을 보았다는 보고가 올라왔다. 작은 자들이 산길을 오르고 있다고 한다.',
    choices: st => side(st) === 'free'
      ? [ok('모르도르의 눈을 돌릴 군대를 낸다', '우리 가장 강한 장수의 병력 −15% · 다음 달 위험 크게 줄어든다', st => { const b = best(st, st.player)[0]; if (b) addTroops(st, b, -live(st, b).troops * 0.15); st.ring.diversion = true; return '군대가 일부러 요란하게 동쪽으로 움직였다.'; }),
        ok('그들의 운에 맡긴다', '', () => '먼 곳의 두 사람을 위해 기도할 뿐이다.')]
      : [ok('탑을 샅샅이 뒤진다', '금 −300 · 다음 달 반지를 빼앗을 기회가 오른다', st => { F(st).gold -= 300; st.ring.hunt = st.player; return '탑의 오크들을 깨워 산길을 뒤지게 했다.'; }, F(st).gold >= 300),
        ok('헛소문이다', '', () => '보고를 흘려보냈다.')],
  },
  'black-gate': {
    title: '검은 문 앞에서', art: 'ev-black-gate', city: 'morannon', trigger: true, officers: ['aragorn'],
    player: st => side(st) === 'free',
    text: () => '반지를 지닌 자가 운명의 산 기슭에 이르렀다는 예감이 든다. 사우론의 눈을 단 한 달만 돌릴 수 있다면. 검은 문 앞으로 군대를 보낼 것인가?',
    choices: st => [
      ok('검은 문 앞으로 진군한다', '가장 강한 장수 둘의 병력 −30% · 이번 달 마지막 길의 위험이 크게 줄어든다', st => {
        for (const b of best(st, st.player, 2)) addTroops(st, b, -live(st, b).troops * 0.3);
        st.ring.diversion = true; bump(st, st.player, 'mordor', -20);
        for (const f of FACTIONS) if (f.side === 'free' && f.id !== st.player) bump(st, st.player, f.id, 10);
        return '작은 군대가 검은 문 앞에 깃발을 세웠다. 사우론의 눈이 그쪽을 향한다.';
      }),
      ok('멀리서 지켜본다', '', () => '군대를 움직이지 않았다.'),
    ],
    ai: st => { if (FACTIONS.some(f => f.side === 'free' && alive(st, f.id) && f.id !== st.player)) { st.ring.diversion = true; return '서쪽의 군대가 검은 문 앞에 모였다는 소식이다.'; } return null; },
  },
  'mount-doom': {
    title: '운명의 산', art: 'ev-mount-doom', city: 'barad-dur', trigger: true, officers: ['frodo', 'sam'],
    player: () => true,
    text: st => side(st) === 'free'
      ? '불의 산 깊은 곳에서 반지가 녹아내렸다. 바랏두르의 탑이 무너지고, 나즈굴이 불길 속에 사라졌다. 오랜 그림자가 걷힌다.'
      : '땅이 울리고 동쪽 하늘이 찢어졌다. 바랏두르가 무너진다. 주인의 힘이 사라졌다. 이제 무엇을 섬길 것인가?',
    choices: st => [ok('연대기에 새긴다', side(st) === 'free' ? '자유 진영의 성 민심 +15' : '어둠 진영이 흔들린다', () => '제3시대가 저물어 간다.')],
  },
  'ring-seized': {
    title: '반지가 어둠의 손에', art: 'ev-ring-temptation', trigger: true,
    player: () => true,
    text: st => st.ring.holder === st.player
      ? `우리 손에 절대반지가 들어왔다. 작고 차가운 금붙이가 손바닥 위에서 무겁게 빛난다.`
      : `반지가 ${factionById[st.ring.holder]?.name || '어둠'}의 손에 떨어졌다는 소식이 바람을 타고 왔다. 세상이 숨을 죽인다.`,
    choices: st => holderChoices(st),
  },
  'ring-found': {
    title: '되찾은 반지', art: 'ev-ring-temptation', trigger: true,
    player: () => true,
    text: () => '함락된 성의 가장 깊은 방에서 작은 금반지를 찾아냈다. 손에 쥐는 순간 속삭임이 들려온다.',
    choices: st => holderChoices(st),
  },
  'ring-temptation': {
    title: '반지의 유혹', art: 'ev-ring-temptation', trigger: true,
    player: () => true,
    text: st => `${nm(rulerOf(st, st.player))}의 꿈에 매일 밤 불타는 눈이 나타난다. 반지는 더 많은 힘을 약속한다. 성벽도, 군대도, 왕관도 모두 그대의 것이 되리라고.`,
    choices: st => [
      ok('유혹을 물리친다', '타락 −30 · 모든 성의 민심 −5', st => { st.ring.corrupt = Math.max(0, st.ring.corrupt - 30); st.ring.tempted60 = false; morale(st, st.player, -5); return '군주는 이를 악물고 반지를 상자에 넣었다.'; }),
      ok('힘을 받아들인다', '타락 +20 · 반지의 힘이 커진다', st => { st.ring.corrupt = Math.min(100, st.ring.corrupt + 20); return '군주의 눈빛이 차갑게 빛났다.'; }),
      ...(side(st) === 'free' ? [ok('운명의 산으로 보낸다', '반지를 내려놓는다 · 원정이 로리엔에서 다시 시작된다', st => { sendToDestroy(st); return '반지를 지닐 자들을 몰래 동쪽으로 떠나보냈다.'; })] : []),
    ],
  },

  awaken: {
    title: (st, d) => `각성 — ${AWAKEN[d.who].name}`, art: (st, d) => 'aw-' + AWAKEN[d.who].key, trigger: true,
    officers: (st, d) => [d.who],
    player: () => true,
    text: (st, d) => `${j(nm(d.who), '이/가')} 오랜 시련 끝에 새로운 모습으로 일어섰다. 능력이 크게 오르고 전투 기술이 바뀐다. (${AWAKEN[d.who].cond})`,
    choices: (st, d) => [ok('맞이한다', '카드 그림과 기술이 바뀐다', (st, rnd, d) => `${AWAKEN[d.who].name}의 이름이 온 땅에 퍼졌다.`)],
  },

  // ---------------------------------------------------------------- 원작 사건
  orthanc: {
    title: '오르상크의 배신', art: 'ev-orthanc', city: 'orthanc', officers: ['saruman', 'gandalf'],
    when: st => mk(st) >= at(3018, 7) && alive(st, 'isengard') && rulerOf(st, 'isengard') === 'saruman' && live(st, 'gandalf')?.status === 'free',
    player: st => st.player === 'isengard',
    text: () => '회색의 간달프가 오르상크의 문을 두드렸다. 흰색의 사루만은 웃으며 그를 맞았으나, 이제 그 웃음 뒤에는 다른 것이 있다. 동맹을 청할 것인가, 가둘 것인가?',
    choices: st => [
      ok('탑 꼭대기에 가둔다', '간달프를 포로로 잡는다 · 자유 진영 관계 −10 · 두 달 뒤 달아날 수 있다', st => imprisonGandalf(st, 'isengard')),
      ok('그냥 돌려보낸다', '자유 진영 관계 +5', st => { for (const f of FACTIONS) if (f.side === 'free') bump(st, 'isengard', f.id, 5); return '간달프는 의심을 품은 채 떠났다.'; }),
    ],
    ai: st => { imprisonGandalf(st, 'isengard'); return '사루만이 간달프를 오르상크 꼭대기에 가두었다는 소문이 돈다.'; },
  },
  theoden: {
    title: '왕의 해방', art: 'ev-theoden', city: 'edoras', officers: ['theoden', 'gandalf'],
    when: st => mk(st) >= at(3018, 12) && alive(st, 'rohan') && rulerOf(st, 'rohan') === 'theoden' && usable(st, 'theoden'),
    player: st => st.player === 'rohan',
    text: () => '메두셀드의 황금 궁전에서 늙은 왕은 고개를 숙인 채 앉아 있다. 그리마의 속삭임이 오래도록 왕의 귀를 막았다. 누군가 문을 열고 빛을 들여야 한다.',
    choices: st => {
      const g = live(st, 'gandalf'), can = g && ['free', 'serving', 'injured'].includes(g.status) && side(st, g.faction || 'rohan') === 'free';
      return [
        ok('간달프를 맞아 왕을 일깨운다', '세오덴 모든 능력 +6 · 로한 민심 +10 · 아이센가드와 적대', st => { boost(st, 'theoden', 6); morale(st, 'rohan', 10); declareWar(st, 'rohan', 'isengard'); return '왕이 지팡이를 짚고 일어섰다. "마크의 기사들이여, 말을 타라!"'; }, !!can),
        ok('에오메르의 말을 듣는다', '세오덴 모든 능력 +3', st => { boost(st, 'theoden', 3); return '조카의 거친 충언이 왕의 눈을 조금 뜨게 했다.'; }),
        ok('그대로 둔다', '', () => '궁전에는 여전히 그림자가 드리워 있다.'),
      ];
    },
    ai: st => { boost(st, 'theoden', 5); morale(st, 'rohan', 8); return '로한의 세오덴 왕이 오랜 잠에서 깨어났다고 한다.'; },
  },
  'helms-deep': {
    title: '헬름협곡 전투', art: 'ev-helms-deep', city: 'helms-deep',
    when: st => mk(st) >= at(3019, 2) && alive(st, 'rohan') && alive(st, 'isengard') && owns(st, 'helms-deep', 'rohan') && level(st, 'rohan', 'isengard') === 'hostile',
    player: st => st.player === 'rohan' || st.player === 'isengard',
    text: st => st.player === 'isengard'
      ? '아이센가드의 용광로가 밤낮으로 불을 뿜는다. 만 명의 우루크하이가 출정을 기다린다. 로한의 마지막 요새, 헬름협곡이 저 너머에 있다.'
      : '아이센가드에서 만 명의 우루크하이가 나섰다는 소식이다. 백성들은 헬름협곡의 깊은 골짜기로 피란을 떠난다. 성벽에서 버틸 것인가?',
    choices: st => st.player === 'isengard'
      ? [ok('우루크하이 만 명을 일으킨다', '금 −800 · 가장 강한 장수 병력 +3000', st => { F(st).gold -= 800; const b = best(st, 'isengard')[0]; if (b) addTroops(st, b, 3000); return '검은 손의 군대가 행진을 시작했다.'; }, F(st).gold >= 800),
        ok('때를 기다린다', '', () => '용광로의 불을 조금 낮추었다.')]
      : [ok('헬름협곡에서 버틴다', '헬름협곡 성벽 +1단계 · 그곳 장수 병력 +800', st => { wallUp(st, 'helms-deep', 1); for (const [id, o] of Object.entries(st.officers)) if (o.faction === 'rohan' && o.city === 'helms-deep' && o.status === 'serving') addTroops(st, id, 800); return '피란민과 병사들이 성벽 위로 올랐다. 비가 내리기 시작한다.'; }),
        ok('검산오름으로 물러난다', '헬름협곡 민심 −10 · 에도라스 민심 +10', st => { morale(st, 'rohan', -10, ['helms-deep']); morale(st, 'rohan', 10, ['edoras', 'dunharrow']); return '백성들을 산속 깊은 곳으로 옮겼다.'; })],
    ai: st => { const b = best(st, 'isengard')[0]; if (b) addTroops(st, b, 2000); return '아이센가드의 우루크하이가 헬름협곡으로 몰려간다.'; },
  },
  ents: {
    title: '엔트의 행진', art: 'ev-ents', city: 'orthanc', officers: ['treebeard'],
    when: st => (st.events.fired['helms-deep'] || mk(st) >= at(3019, 4)) && alive(st, 'isengard') && owns(st, 'orthanc', 'isengard') && live(st, 'treebeard') && !['dead', 'captive'].includes(live(st, 'treebeard').status) && side(st, live(st, 'treebeard').faction || 'rohan') === 'free',
    player: st => st.player === 'isengard' || live(st, 'treebeard').faction === st.player,
    text: st => st.player === 'isengard'
      ? '팡고른 숲이 움직인다. 분노한 나무들이 아이센가드의 둑을 무너뜨리고 있다! 탑 밑의 용광로에 물이 쏟아져 들어온다.'
      : '나무수염이 엔트 모임에서 돌아왔다. "흠, 서두르지 말게... 하지만 이번만은 서둘러야겠군." 숲의 목자들이 아이센가드로 향한다.',
    choices: st => st.player === 'isengard'
      ? [ok('용광로의 불로 숲을 막는다', '금 −800 · 오르상크 병력 −15% · 성벽 한 단계 무너짐', st => { F(st).gold -= 800; scaleTroops(st, 'isengard', ['orthanc'], 0.85); wallUp(st, 'orthanc', -1); return '불길이 숲 가장자리를 태웠다. 엔트들은 분노했지만 둑은 버텼다.'; }, F(st).gold >= 800),
        ok('탑에 틀어박힌다', '오르상크 병력 −40% · 성벽 무너짐', st => { entsStrike(st, 0.6); return '사루만은 오르상크 꼭대기에서 물에 잠긴 마당을 내려다보았다.'; }),
        ok('엔트와 맞서 싸운다', '오르상크 병력 −55% · 장수들 경험', st => { entsStrike(st, 0.45); for (const id of best(st, 'isengard', 3)) gainExp(st, id, 30); return '불과 도끼로 맞섰으나 나무들은 쓰러지지 않았다.'; })]
      : [ok('나무수염을 보낸다', '오르상크 병력 −50% · 성벽 무너짐 · 아이센가드와 적대', st => { entsStrike(st, 0.5); declareWar(st, st.player, 'isengard'); gainExp(st, 'treebeard', 60); return '엔트들이 둑을 허물고 아이센가드를 물에 잠기게 했다.'; }),
        ok('말린다', '', () => '나무수염은 "흐음" 하고 숲으로 돌아갔다.')],
    ai: st => { entsStrike(st, 0.6); return '엔트들이 아이센가드를 덮쳐 둑을 무너뜨렸다고 한다.'; },
  },
  beacons: {
    title: '봉화', art: 'ev-beacons', city: 'minas-tirith',
    when: st => mk(st) >= at(3019, 1) && alive(st, 'gondor') && alive(st, 'rohan') && owns(st, 'minas-tirith', 'gondor') && level(st, 'gondor', 'mordor') === 'hostile' && (!owns(st, 'osgiliath', 'gondor') || mk(st) >= at(3019, 3)),
    player: st => st.player === 'gondor' || st.player === 'rohan',
    text: st => st.player === 'rohan'
      ? '흰 산맥의 봉우리마다 불길이 솟는다. 아몬 딘, 에일레나크, 나르돌... 곤도르가 도움을 청한다.'
      : '모르도르의 그림자가 오스길리아스를 넘었다. 봉화를 올려 로한에 도움을 청할 것인가? 섭정은 자존심을 꺾어야 한다.',
    choices: st => st.player === 'rohan'
      ? [ok('곤도르의 부름에 답한다', '금 −400, 식량 −1500 · 곤도르 관계 +20 · 곤도르에 병력 +2500', st => { F(st).gold -= 400; F(st).food -= 1500; bump(st, 'rohan', 'gondor', 20); const g = best(st, 'gondor')[0]; if (g) addTroops(st, g, 2500); return '"곤도르가 부른다!" 로한의 기사들이 동쪽으로 말을 몰았다.'; }, F(st).gold >= 400 && F(st).food >= 1500),
        ok('로한은 로한을 지킨다', '곤도르 관계 −20', st => { bump(st, 'rohan', 'gondor', -20); return '봉화는 응답 없이 꺼져 갔다.'; })]
      : [ok('봉화를 올린다', '로한 관계 +15 · 로한이 동맹이면 병력 +2500', st => { bump(st, 'gondor', 'rohan', 15); if (link(st, 'gondor', 'rohan')?.ally) { const g = best(st, 'gondor')[0]; if (g) addTroops(st, g, 2500); return '봉화가 서쪽으로 이어지고, 며칠 뒤 로한의 기사들이 왔다.'; } return '봉화가 올랐으나 로한은 아직 움직이지 않는다.'; }),
        ok('섭정의 자존심을 지킨다', '', () => '봉화대는 어둠 속에 잠겨 있다.')],
    ai: st => { if (link(st, 'gondor', 'rohan')?.ally) { const g = best(st, 'gondor')[0]; if (g) addTroops(st, g, 2000); } return '흰 산맥에 봉화가 올랐다. 로한이 곤도르로 향한다.'; },
  },
  osgiliath: {
    title: '오스길리아스 함락', art: 'ev-osgiliath', city: 'osgiliath',
    when: st => alive(st, 'gondor') && st.cities.osgiliath.owner && side(st, st.cities.osgiliath.owner) === 'shadow',
    player: st => st.player === 'gondor' || st.player === st.cities.osgiliath.owner,
    text: st => st.player === 'gondor'
      ? '대하 위의 옛 도읍이 무너졌다. 검은 군대가 다리를 건너고, 남은 병사들은 미나스 티리스로 물러난다.'
      : '오스길리아스의 다리가 우리 손에 들어왔다. 백색의 도시까지는 이제 펠렌노르 평원뿐이다.',
    choices: st => st.player === 'gondor'
      ? [ok('되찾으라 명한다', '곤도르 민심 −5 · 미나스 티리스 장수들 경험', st => { morale(st, 'gondor', -5); for (const id of best(st, 'gondor', 2)) gainExp(st, id, 25); return '섭정은 성을 되찾으라 명했다. 많은 이가 돌아오지 못할 것이다.'; }),
        ok('물러나 성을 지킨다', '미나스 티리스 성벽 +1단계', st => { wallUp(st, 'minas-tirith', 1); return '백색의 도시가 성문을 굳게 닫았다.'; })]
      : [ok('승리를 외친다', '우리 민심 +5', st => { morale(st, st.player, 5); return '진영에 북소리가 울렸다.'; })],
    ai: st => { morale(st, 'gondor', -5); return '오스길리아스가 함락되었다. 곤도르의 민심이 흉흉하다.'; },
  },
  dead: {
    title: '사자의 길', art: 'ev-dead', city: 'dunharrow', officers: ['aragorn'],
    when: st => mk(st) >= at(3019, 2) && live(st, 'aragorn')?.status === 'serving' && side(st, live(st, 'aragorn').faction) === 'free',
    player: st => live(st, 'aragorn').faction === st.player,
    text: () => '검산오름 너머 산 밑에 죽은 자들의 길이 있다. 맹세를 어긴 자들이 이실두르의 후계자를 기다린다. 산 자는 그 길을 지나지 못한다고들 한다.',
    choices: () => [
      ok('사자의 길로 들어선다', '아라고른 병력 +3000 · 15% 부상 · 뒤에 해적선 사건', (st, rnd) => { addTroops(st, 'aragorn', 3000); st.flags.deadOath = true; if (rnd() < 0.15) { const o = live(st, 'aragorn'); o.status = 'injured'; o.injured = 2; return '망자의 군대가 따랐으나, 아라고른도 상처를 입었다.'; } return '"맹세를 지켜라!" 창백한 군대가 그 뒤를 따랐다.'; }),
      ok('산 자의 길로 간다', '', () => '아라고른은 말머리를 돌렸다.'),
    ],
    ai: st => { addTroops(st, 'aragorn', 2500); st.flags.deadOath = true; return '아라고른이 사자의 길을 지나 망자의 군대를 이끌고 나왔다는 소문이다.'; },
  },
  corsairs: {
    title: '해적선', art: 'ev-corsairs', city: 'pelargir',
    when: st => st.flags.deadOath && alive(st, 'harad') && (owns(st, 'pelargir', 'harad') || owns(st, 'umbar', 'harad')),
    player: st => st.player === 'harad' || st.player === 'gondor',
    text: st => st.player === 'harad'
      ? '푸르스름한 안개가 강을 타고 올라왔다. 그 안에서 죽은 자들의 함성이 들린다. 움바르의 배들이 불타고 있다!'
      : '펠라르기르에서 소식이 왔다. 망자의 군대가 움바르의 해적선을 덮쳤다고 한다.',
    choices: st => st.player === 'harad'
      ? [ok('배를 버리고 물러난다', '펠라르기르·움바르 병력 −40%', st => { scaleTroops(st, 'harad', ['pelargir', 'umbar'], 0.6); return '해적들은 배를 버리고 남쪽으로 달아났다.'; }),
        ok('끝까지 싸운다', '병력 −60% · 장수들 경험', st => { scaleTroops(st, 'harad', ['pelargir', 'umbar'], 0.4); for (const id of best(st, 'harad', 2)) gainExp(st, id, 30); return '죽은 자와 싸울 수는 없었다.'; })]
      : [ok('기뻐한다', '곤도르 민심 +8', st => { scaleTroops(st, 'harad', ['pelargir', 'umbar'], 0.55); morale(st, 'gondor', 8); return '남쪽의 위협이 사라졌다.'; })],
    ai: st => { scaleTroops(st, 'harad', ['pelargir', 'umbar'], 0.55); return '망자의 군대가 움바르의 해적선을 불태웠다고 한다.'; },
  },
  pelennor: {
    title: '펠렌노르 평원', art: 'ev-pelennor', city: 'minas-tirith', officers: ['theoden', 'eomer'],
    when: st => mk(st) >= at(3019, 3) && alive(st, 'rohan') && alive(st, 'mordor') && owns(st, 'minas-tirith', 'gondor') && (owns(st, 'osgiliath', 'mordor') || owns(st, 'minas-morgul', 'mordor')) && ['ally', 'friend'].includes(level(st, 'rohan', 'gondor')),
    player: st => st.player === 'rohan' || st.player === 'gondor',
    text: st => st.player === 'rohan'
      ? '새벽, 백색의 도시가 불길에 싸여 있다. 로한의 기사들이 언덕 위에 줄지어 섰다. 왕이 칼을 높이 든다. "일어나라, 세오덴의 기사들이여!"'
      : '포위된 도시 위로 해가 떠오를 때, 북쪽에서 뿔나팔 소리가 들려왔다. 로한이 왔다!',
    choices: st => st.player === 'rohan'
      ? [ok('펠렌노르로 달려간다', '모르도르 동쪽 성 병력 −35% · 곤도르 관계 +25 · 기병 장수들 경험 · 세오덴 위험', (st, rnd) => {
          scaleTroops(st, 'mordor', ['osgiliath', 'minas-morgul'], 0.65); bump(st, 'rohan', 'gondor', 25);
          for (const id of best(st, 'rohan', 3)) gainExp(st, id, 40);
          if (usable(st, 'theoden') && rnd() < 0.25) { const o = live(st, 'theoden'); o.status = 'injured'; o.injured = 3; return '적을 쓸어냈으나 세오덴 왕이 쓰러진 말 아래 깔렸다.'; }
          return '로한의 돌격이 모르도르의 대군을 강물 쪽으로 밀어냈다.';
        }),
        ok('로한을 지킨다', '곤도르 관계 −15', st => { bump(st, 'rohan', 'gondor', -15); return '기사들은 끝내 언덕을 넘지 않았다.'; })]
      : [ok('맞서 나가 함께 싸운다', '모르도르 동쪽 성 병력 −35% · 장수들 경험', st => { scaleTroops(st, 'mordor', ['osgiliath', 'minas-morgul'], 0.65); for (const id of best(st, 'gondor', 2)) gainExp(st, id, 35); bump(st, 'gondor', 'rohan', 10); return '성문이 열리고 곤도르의 기사들도 쏟아져 나왔다.'; })],
    ai: st => { scaleTroops(st, 'mordor', ['osgiliath', 'minas-morgul'], 0.7); return '로한의 기사들이 펠렌노르 평원에서 모르도르의 대군을 무찔렀다.'; },
  },
  havens: {
    title: '회색항구의 출항', art: 'ev-havens', city: 'grey-havens',
    when: st => st.flags.ringDestroyed && mk(st) >= at(st.flags.ringDestroyed.y, st.flags.ringDestroyed.m) + 6,
    player: st => ['rivendell', 'lorien', 'mirkwood'].includes(st.player),
    text: () => '반지가 사라지자 요정의 반지들도 힘을 잃었다. 서쪽 바다 너머에서 부르는 소리가 들린다. 흰 배가 회색항구에서 기다린다.',
    choices: () => [
      ok('서쪽으로 떠날 채비를 한다', '엔딩에 영향 · 금 +500', st => { st.flags.sailWest = st.player; F(st).gold += 500; return '요정들이 하나둘 짐을 꾸리기 시작했다.'; }),
      ok('가운데땅에 남는다', '모든 성 민심 +10', st => { morale(st, st.player, 10); return '아직은 이 땅을 떠날 때가 아니다.'; }),
    ],
    ai: () => '요정들이 회색항구에서 서쪽으로 떠나기 시작했다고 한다.',
  },
  'mouth-envoy': {
    title: '사우론의 입', art: null, city: 'morannon', officers: ['mouth'],
    when: st => mk(st) >= at(3018, 10) && alive(st, 'mordor') && st.player !== 'mordor' && side(st) === 'free' && level(st, st.player, 'mordor') === 'hostile' && usable(st, 'mouth'),
    player: () => true,
    text: () => '검은 말을 탄 사절이 찾아왔다. 입가에 비웃음을 띤 그가 말한다. "바랏두르의 주인께서 너희에게 자비를 베푸신다. 무릎을 꿇고 공물을 바쳐라."',
    choices: st => [
      ok('사절을 쫓아낸다', '모르도르 관계 −10 · 자유 진영 관계 +5', st => { bump(st, st.player, 'mordor', -10); for (const f of FACTIONS) if (f.side === 'free' && f.id !== st.player) bump(st, st.player, f.id, 5); return '"돌아가 네 주인에게 전하라. 우리는 무릎 꿇지 않는다고."'; }),
      ok('공물을 바친다', '금 −600 · 모르도르와 6달 휴전 · 자유 진영 관계 −10', st => { F(st).gold -= 600; const L = link(st, st.player, 'mordor'); L.truce = 6; L.v = Math.max(L.v, -25); for (const f of FACTIONS) if (f.side === 'free' && f.id !== st.player) bump(st, st.player, f.id, -10); return '금궤가 검은 문으로 실려 갔다. 동맹들이 등을 돌린다.'; }, F(st).gold >= 600),
    ],
  },
  gollum: {
    title: '그림자 속의 손', art: null, city: 'lothlorien', officers: ['gollum'],
    when: st => ['moria', 'lorien'].includes(st.ring.stage) && live(st, 'gollum')?.status === 'free' && side(st) === 'free' && cityOf(st, st.player).length,
    player: () => true,
    text: () => '원정대를 몰래 따라오는 그림자가 있다는 보고다. 축축한 목소리로 "내 보물..."이라고 중얼거린다고 한다.',
    choices: st => [
      ok('붙잡아 가둔다', '골룸을 포로로 잡는다', st => { capture(st, 'gollum', st.player, cityOf(st, st.player)[0]); return '물고기 냄새 나는 작은 자를 붙잡았다.'; }),
      ok('그냥 둔다', '그에게도 맡은 몫이 있을지 모른다', st => { st.flags.gollumFollows = true; return '"동정이 그의 손을 멈추게 했다."'; }),
    ],
  },

  // ---------------------------------------------------------------- 위기
  rebellion: {
    title: '위기: 민란', art: 'ev-rebellion', repeat: 12,
    pick: st => cityOf(st, st.player).filter(c => st.cities[c].morale < 25).sort((a, b) => st.cities[a].morale - st.cities[b].morale)[0],
    player: () => true,
    text: (st, d) => `${cityById[d.city].name}에서 백성들이 횃불과 쇠스랑을 들고 일어났다. 굶주림과 무거운 세금에 지친 이들이 영주의 성문을 두드린다.`,
    choices: (st, d) => [
      ok('군대로 누른다', '태수 병력 −500 · 민심 +20', (st, rnd, d) => { const g = st.cities[d.city].governor; if (g) addTroops(st, g, -500); st.cities[d.city].morale += 20; return '피가 흘렀고, 성은 조용해졌다.'; }),
      ok('요구를 들어준다', '금 −400 · 민심 +25', (st, rnd, d) => { F(st).gold -= 400; st.cities[d.city].morale += 25; return '세금을 줄이고 곡식을 나누었다.'; }, F(st).gold >= 400),
      ok('내버려 둔다', '절반의 확률로 성이 떨어져 나간다', (st, rnd, d) => {
        if (rnd() < 0.5 && cityOf(st, st.player).length > 1) {
          const cs = st.cities[d.city];
          for (const [id, o] of Object.entries(st.officers)) if (o.city === d.city && o.faction === st.player) { const n = cityOf(st, st.player).find(c => c !== d.city && neighbors(d.city).includes(c)) || cityOf(st, st.player).find(c => c !== d.city); o.city = n; }
          Object.assign(cs, { owner: null, governor: null, general: null, advisor: null, policy: null, morale: 50, levy: 0 });
          return `${j(cityById[d.city].name, '이/가')} 떨어져 나가 스스로 문을 닫았다.`;
        }
        return '민란은 저절로 사그라졌다.';
      }),
    ],
  },
  'fell-winter': {
    title: '위기: 혹한', art: 'ev-fell-winter', repeat: 10,
    when: (st, rnd) => (st.date.m === 12 || st.date.m === 1) && rnd() < 0.3,
    player: () => true,
    text: () => '모진 겨울이 왔다. 강이 얼어붙고, 숲 가장자리에 늑대들이 어슬렁거린다. 창고의 곡식이 하루가 다르게 줄어든다.',
    choices: st => [
      ok('창고를 연다', '식량 −25% · 모든 성 민심 +8', st => { F(st).food = Math.round(F(st).food * 0.75); morale(st, st.player, 8); return '창고 문을 열어 백성을 먹였다.'; }),
      ok('배급을 줄인다', '식량 −10% · 모든 성 민심 −10', st => { F(st).food = Math.round(F(st).food * 0.9); morale(st, st.player, -10); return '배고픈 겨울이 길게 이어졌다.'; }),
    ],
    ai: st => { for (const f of FACTIONS) if (f.id !== st.player && alive(st, f.id)) st.factions[f.id].food = Math.round(st.factions[f.id].food * 0.8); return '혹독한 겨울이 가운데땅을 덮쳤다.'; },
  },
  coalition: {
    title: '위기: 연합군', art: 'ev-coalition',
    when: st => cityOf(st, st.player).length >= 12,
    player: () => true,
    text: st => `${factionById[st.player].name}의 세력이 너무 커졌다. ${side(st) === 'free' ? '어둠' : '자유'} 진영의 나라들이 오랜 다툼을 접고 하나의 깃발 아래 모였다.`,
    choices: st => [
      ok('맞서 싸운다', '반대 진영 세력끼리 동맹 · 우리와의 관계 −20', st => { coalition(st); return '평원 저편에 수많은 깃발이 나부낀다.'; }),
      ok('사신을 보내 달랜다', '금 −1500 · 연합은 맺어지지만 관계 −5만', st => { F(st).gold -= 1500; coalition(st, 15); return '금과 말로 연합의 칼끝을 조금 무디게 했다.'; }, F(st).gold >= 1500),
    ],
  },

  // ---------------------------------------------------------------- 작은 사건
  festival: {
    title: '가을 축제', art: null, repeat: 12,
    pick: st => st.date.m === 9 ? cityOf(st, st.player).filter(c => st.cities[c].morale >= 55)[0] : null,
    player: () => true,
    text: (st, d) => `${cityById[d.city].name}의 들판에서 수확이 끝났다. 백성들이 축제를 열자고 청한다.`,
    choices: st => [
      ok('축제를 연다', '금 −200 · 이 성 민심 +12', (st, rnd, d) => { F(st).gold -= 200; st.cities[d.city].morale = Math.min(100, st.cities[d.city].morale + 12); return '밤새 노래와 불빛이 이어졌다.'; }, F(st).gold >= 200),
      ok('검소하게 넘긴다', '', () => '올해는 조용히 지나갔다.'),
    ],
  },
  plague: {
    title: '역병', art: null, repeat: 18,
    pick: (st, rnd) => rnd() < 0.03 ? cityOf(st, st.player)[(rnd() * cityOf(st, st.player).length) | 0] : null,
    player: () => true,
    text: (st, d) => `${cityById[d.city].name}에 열병이 돈다. 병사들 사이에서도 앓는 이가 늘어난다.`,
    choices: st => [
      ok('치유사를 부른다', '금 −300 · 이 성 병력 −5%', (st, rnd, d) => { F(st).gold -= 300; scaleTroops(st, st.player, [d.city], 0.95); return '치유사들이 밤낮으로 약초를 달였다.'; }, F(st).gold >= 300),
      ok('성문을 닫는다', '이 성 병력 −12% · 민심 −10', (st, rnd, d) => { scaleTroops(st, st.player, [d.city], 0.88); st.cities[d.city].morale -= 10; return '병은 성 안에서 저절로 잦아들었다.'; }),
    ],
  },
  'orc-raid': {
    title: '약탈대', art: null, repeat: 8,
    pick: (st, rnd) => rnd() < 0.06 ? cityOf(st, st.player).find(c => neighbors(c).some(n => st.cities[n].owner && st.cities[n].owner !== st.player && level(st, st.player, st.cities[n].owner) === 'hostile')) : null,
    player: () => true,
    text: (st, d) => `${cityById[d.city].name} 근처 마을에 약탈대가 들이닥쳐 곡식 창고를 털어 갔다.`,
    choices: () => [
      ok('추격한다', '태수 경험 · 절반의 확률로 식량을 되찾는다', (st, rnd, d) => { const g = st.cities[d.city].governor; if (g) gainExp(st, g, 20); if (rnd() < 0.5) return '약탈대를 따라잡아 곡식을 되찾았다.'; F(st).food = Math.max(0, F(st).food - 400); return '놈들은 이미 사라진 뒤였다 (식량 −400).'; }),
      ok('성을 굳게 지킨다', '식량 −400', st => { F(st).food = Math.max(0, F(st).food - 400); return '잃은 것은 잃은 것이다.'; }),
    ],
  },
  caravan: {
    title: '떠돌이 상단', art: null, repeat: 10,
    pick: (st, rnd) => rnd() < 0.04 ? cityOf(st, st.player)[0] : null,
    player: () => true,
    text: (st, d) => `${cityById[d.city].name}에 먼 길을 온 상단이 머문다. 곡식을 싣고 왔다며 값을 부른다.`,
    choices: st => [
      ok('곡식을 산다', '금 −400 · 식량 +1500', st => { F(st).gold -= 400; F(st).food += 1500; return '수레 가득 곡식을 들였다.'; }, F(st).gold >= 400),
      ok('통행세만 받는다', '금 +250', st => { F(st).gold += 250; return '상단은 통행세를 내고 길을 떠났다.'; }),
    ],
  },
  ranger: {
    title: '떠돌이 순찰자', art: null, repeat: 14,
    pick: (st, rnd) => rnd() < 0.05 && Object.keys(st.officers).some(id => st.officers[id].status === 'free' && st.officers[id].hidden && side(st, 'gondor') === side(st)) ? cityOf(st, st.player)[0] : null,
    player: () => true,
    text: (st, d) => `${cityById[d.city].name}의 여관에 낡은 망토를 두른 나그네가 머문다. 먼 곳의 인재들에 대해 들려줄 것이 있다고 한다.`,
    choices: () => [
      ok('술 한 잔을 산다', '금 −100 · 숨은 재야 인재 한 명이 드러난다', (st, rnd) => {
        F(st).gold -= 100;
        const hid = Object.keys(st.officers).filter(id => st.officers[id].status === 'free' && st.officers[id].hidden);
        if (!hid.length) return '나그네는 이미 아는 이야기만 늘어놓았다.';
        const t = hid[(rnd() * hid.length) | 0]; st.officers[t].hidden = false;
        return `${cityById[st.officers[t].city].name}에 ${j(nm(t), '이/가')} 머문다는 이야기를 들었다.`;
      }, true),
      ok('경계한다', '', () => '나그네는 새벽에 사라졌다.'),
    ],
  },
};

// 도움 함수 ---------------------------------------------------------------
function gandalfFalls(st) {
  const g = live(st, 'gandalf');
  if (!g || g.status === 'dead') return '간달프는 이미 이 세상에 없다.';
  if (st.ring.fellowship.includes('gandalf')) st.ring.fellowship = st.ring.fellowship.filter(x => x !== 'gandalf');
  if (g.faction) { g.status = 'injured'; g.injured = 4; } else { g.hidden = true; }
  g.returnAt = mk(st) + 4; g.white = true;
  return '간달프가 불의 악귀와 함께 깊은 어둠 속으로 떨어졌다.';
}
function imprisonGandalf(st, by) {
  const g = live(st, 'gandalf');
  if (!g || g.status !== 'free') return '간달프는 오지 않았다.';
  capture(st, 'gandalf', by, 'orthanc');
  g.escapeAt = mk(st) + 2;
  for (const f of FACTIONS) if (f.side === 'free') bump(st, by, f.id, -10);
  return '간달프를 오르상크 꼭대기에 가두었다.';
}
function entsStrike(st, k) {
  scaleTroops(st, 'isengard', ['orthanc'], k);
  wallUp(st, 'orthanc', -3);
  st.cities.orthanc.morale = Math.max(0, st.cities.orthanc.morale - 20);
}
function coalition(st, soften = 0) {
  const other = FACTIONS.filter(f => f.side !== side(st) && alive(st, f.id));
  for (const a of other) for (const b of other) if (a.id < b.id) { const L = link(st, a.id, b.id); if (L) { L.ally = true; L.v = Math.max(L.v, 60); } }
  for (const a of other) bump(st, st.player, a.id, -20 + soften);
  st.flags.coalition = true;
}
function holderChoices(st) {
  const R = st.ring;
  if (R.holder !== st.player) {
    return side(st) === 'free'
      ? [ok('되찾을 군대를 일으킨다', `${j(factionById[R.holder]?.name || '', '과/와')} 전쟁 · 반지가 있는 성(${cityById[ringCity(st)]?.name || '?'})을 빼앗으면 되찾는다`, st => { if (R.holder) declareWar(st, st.player, R.holder); return '반지를 되찾을 때까지 칼을 거두지 않으리라.'; }),
        ok('절망하지 않는다', '모든 성 민심 −5', st => { morale(st, st.player, -5); return '그림자가 짙어진다.'; })]
      : R.holder === 'mordor' || !R.holder ? [ok('주인의 뜻을 받든다', '', () => '반지가 주인에게 돌아갔다.')]
      : [ok('반지를 빼앗으러 간다', `${j(factionById[R.holder].name, '과/와')} 전쟁 · 반지가 있는 성(${cityById[ringCity(st)]?.name || '?'})을 빼앗으면 우리 것이 된다`, st => { declareWar(st, st.player, R.holder); return '반지를 가로챈 자에게 칼끝을 돌렸다.'; }),
        ok('지켜본다', '', () => '반지의 주인이 정해졌다. 아직은.')];
  }
  if (side(st) === 'free') return [
    ok('운명의 산으로 보낸다', '반지를 파괴하러 원정을 다시 떠난다(로리엔부터)', st => { sendToDestroy(st); return '반지를 지닐 자들을 몰래 동쪽으로 떠나보냈다.'; }),
    ok('반지의 힘을 쓴다', '전투 보정 +15% · 매달 타락이 쌓인다', () => '군주가 반지를 손가락에 끼웠다.'),
  ];
  const mine = [ok('내가 갖는다', '전투 보정 +15% · 모르도르와 전쟁 · 매달 타락이 쌓인다', st => { if (alive(st, 'mordor') && st.player !== 'mordor') declareWar(st, st.player, 'mordor'); return '반지는 이제 우리의 것이다.'; })];
  if (st.player !== 'mordor' && alive(st, 'mordor')) mine.push(ok('어둠의 군주에게 바친다', '모르도르 관계 +40 · 모르도르와 동맹', st => { R.holder = 'mordor'; R.corrupt = 0; const L = link(st, st.player, 'mordor'); L.v = Math.min(100, L.v + 40); L.ally = true; return '반지가 바랏두르로 보내졌다. 주인이 기뻐한다.'; }));
  return mine;
}

Object.assign(EVENTS, STORIES, GROWTH, REALM_EVENTS);

// 엔진 --------------------------------------------------------------------
export function initEvents() { return { fired: {}, seen: [] }; }

// 이번 달 사건을 고른다. triggered: 반지 단계 등에서 일어난 사건 id
// 플레이어 사건은 st.pending 에 쌓이고, 아닌 것은 바로 일어나 세상 소식이 된다
export function checkEvents(st, triggered = [], rnd = Math.random) {
  const world = [];
  const E = st.events, now = mk(st);
  // 돌아오는 이들
  for (const [id, o] of Object.entries(st.officers)) {
    if (o.returnAt && now >= o.returnAt) {
      o.returnAt = null;
      if (o.status === 'free') o.hidden = false;
      if (o.white) { boost(st, id, 6); o.white = false; o.awakened = true; world.push(`${j(nm(id), '이/가')} 백색으로 돌아왔다!`); }
    }
    if (o.escapeAt && now >= o.escapeAt) {
      o.escapeAt = null;
      if (o.status === 'captive') { Object.assign(o, { status: 'free', faction: null, heldBy: null, hidden: false, city: 'rivendell' }); world.push(`큰 독수리가 ${j(nm(id), '을/를')} 탑 꼭대기에서 구해 냈다.`); }
    }
  }
  const fire = (id, d = {}) => {
    const ev = EVENTS[id];
    if (!ev) return;
    E.fired[id] = now;
    if (ev.always) { const t = ev.always(st, rnd); if (t) world.push(t); }
    if (ev.player(st, d)) { (st.pending ||= []).push({ id, ...d }); }
    else if (ev.ai) { const t = ev.ai(st, rnd); if (t) world.push(t); }
  };
  for (const id of triggered) fire(id);
  // 예약된 이야기의 다음 장
  if (E.queue?.length) {
    const due = E.queue.filter(q => now >= q.at);
    E.queue = E.queue.filter(q => now < q.at);
    for (const q of due) if (!EVENTS[q.id]?.player || EVENTS[q.id].player(st, q.d)) fire(q.id, q.d);
  }
  let playerCount = (st.pending || []).filter(p => !['talent', 'promote', 'meet', 'awaken'].includes(p.id)).length;
  for (const [id, ev] of Object.entries(EVENTS)) {
    if (ev.trigger) continue;
    const last = E.fired[id];
    if (last != null && (!ev.repeat || now - last < ev.repeat)) continue;
    if (ev.pickData) {
      if (playerCount >= 2) continue;
      const d = ev.pickData(st, rnd);
      if (!d) continue;
      fire(id, d); playerCount++;
      continue;
    }
    if (ev.pick) {
      const c = ev.pick(st, rnd);
      if (!c || playerCount >= 2) continue;
      fire(id, { city: c }); playerCount++;
      continue;
    }
    if (!ev.when(st, rnd)) continue;
    if (ev.player(st) && playerCount >= 2) continue; // 한 달에 둘까지
    fire(id);
    if (ev.player(st)) playerCount++;
  }
  return world;
}

// 플레이어가 고른 선택지를 실행한다
export function resolveEvent(st, i, choice, rnd = Math.random) {
  const p = st.pending?.[i];
  if (!p) return null;
  const ev = EVENTS[p.id];
  const ch = ev.choices(st, p)[choice];
  if (!ch || ch.ok === false) return null;
  st.pending.splice(i, 1);
  const text = ch.run(st, rnd, p) || '';
  if (!st.events.seen.includes(p.id)) st.events.seen.push(p.id);
  (st.chronicle ||= []).push({ date: { ...st.date }, id: p.id, title: val(ev.title, st, p), choice: ch.label, text });
  return text;
}

const val = (x, st, p) => (typeof x === 'function' ? x(st, p) : x);
export const eventView = (st, p) => {
  const ev = EVENTS[p.id];
  return { id: p.id, title: val(ev.title, st, p), art: val(ev.art, st, p), city: p.city || val(ev.city, st, p), officers: (val(ev.officers, st, p) || []).filter(id => st.officers[id]), text: ev.text(st, p), choices: ev.choices(st, p) };
};
