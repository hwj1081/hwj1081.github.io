// 이야기: 세력마다 세 장으로 이어지는 이야기와 장수 사이의 인연·앙숙 사건.
// 장은 "예약"으로 이어진다: 앞 장의 선택이 몇 달 뒤 다음 장을 부르고, 고른 길(path)에 따라 글과 선택지가 달라진다.
// DOM을 쓰지 않는다. 사건 모양은 events.js와 같다.
import { officerById } from '../data/officers.js';
import { cityById } from '../data/cities.js';
import { factionById, FACTIONS } from '../data/factions.js';
import { BONDS } from '../data/skills.js';
import { gainExp, rulerOf, isRuler } from './officers.js';
import { bump, declareWar, link, level } from './diplomacy.js';
import { j } from '../josa.js';

const mk = st => st.date.y * 12 + st.date.m;
const at = (y, m) => y * 12 + m;
const F = st => st.factions[st.player];
const live = (st, id) => st.officers[id];
const usable = (st, id) => { const o = live(st, id); return !!o && (o.status === 'serving' || o.status === 'injured'); };
const ours = (st, id) => usable(st, id) && live(st, id).faction === st.player;
const nm = id => officerById[id]?.name || (id === 'lord' ? '영주' : id);
const owns = (st, c, f = st.player) => st.cities[c]?.owner === f;
const myCities = st => Object.keys(st.cities).filter(c => st.cities[c].owner === st.player);
const boost = (st, id, n) => { const o = live(st, id); if (o) o.s = o.s.map(v => Math.min(100, v + n)); };
const stat = (st, id, i, n) => { const o = live(st, id); if (o) o.s[i] = Math.max(1, Math.min(100, o.s[i] + n)); };
const troops = (st, id, n) => { const o = live(st, id); if (o) o.troops = Math.max(0, Math.round(o.troops + n)); };
const loyal = (st, id, n) => { const o = live(st, id); if (o) o.loyalty = Math.max(0, Math.min(100, (o.loyalty || 0) + n)); };
const morale = (st, n, only) => { for (const c of only || myCities(st)) if (st.cities[c]?.owner === st.player) st.cities[c].morale = Math.max(0, Math.min(100, st.cities[c].morale + n)); };
const allOurs = st => Object.keys(st.officers).filter(id => st.officers[id].faction === st.player && st.officers[id].status === 'serving');
const strongest = st => allOurs(st).sort((a, b) => st.officers[b].troops - st.officers[a].troops)[0];
const scaleAll = (st, k) => { for (const id of allOurs(st)) st.officers[id].troops = Math.round(st.officers[id].troops * k); };
const wallUp = (st, c, n) => {
  const cs = st.cities[c]; if (!cs) return;
  const w = cs.buildings.find(b => b?.type === 'wall');
  if (w) w.lv = Math.max(1, Math.min(3, w.lv + n));
  else if (n > 0) { const i = cs.buildings.indexOf(null); if (i >= 0) cs.buildings[i] = { type: 'wall', lv: Math.min(3, n) }; }
};
const ok = (label, hint, run, okv = true) => ({ label, hint, run, ok: okv });
const gold = (st, n) => { F(st).gold += n; };
// 쓸 수 있는 장수 가운데 먼저 있는 사람
const first = (st, ...ids) => ids.find(id => ours(st, id)) || null;

// 예약 -----------------------------------------------------------------
export function later(st, id, months, d = {}) { (st.events.queue ||= []).push({ id, at: mk(st) + months, d }); }
const story = (st, fid = st.player) => ((st.story ||= {})[fid] ||= { ch: 0, path: null });
// 한 장을 마치고 다음 장을 몇 달 뒤로 예약한다
function step(st, fid, path, next, months) {
  const s = story(st, fid);
  s.ch++; if (path) s.path = path;
  if (next) later(st, next, months);
}

// 세력 이야기 ------------------------------------------------------------
// arc(fid, 제목, [장1, 장2, 장3]). 장1은 when으로 시작하고, 장2·3은 예약으로만 온다.
const ARCS = {};
function arc(fid, name, chapters, start = at(3018, 5)) {
  chapters.forEach((c, i) => {
    const id = `story-${fid}-${i + 1}`;
    const next = i < chapters.length - 1 ? `story-${fid}-${i + 2}` : null;
    ARCS[id] = {
      title: st => `${name} ${['Ⅰ', 'Ⅱ', 'Ⅲ'][i]} — ${typeof c.title === 'function' ? c.title(story(st, fid).path) : c.title}`,
      city: st => (typeof c.city === 'function' ? c.city(st, story(st, fid).path) : c.city), officers: c.officers ? (st => c.officers.filter(o => st.officers[o])) : undefined, story: fid,
      trigger: i > 0,
      when: i === 0 ? (st => st.player === fid && mk(st) >= start + (c.delay || 0) && !(st.story?.[fid]?.ch)) : undefined,
      player: st => st.player === fid,
      ai: () => null,
      text: st => c.text(st, story(st, fid).path),
      choices: st => c.choices(st, story(st, fid).path).map(ch => ({ ...ch, run: (st, rnd, d) => { const t = ch.run(st, rnd, d); step(st, fid, ch.path, next, chapters[i + 1]?.gap || 4); return t + (next ? '' : '\n\n— 이야기 하나가 끝났다.'); } })),
    };
  });
}

arc('gondor', '섭정의 그림자', [
  { title: '백색 탑의 밤', city: 'minas-tirith', officers: ['denethor', 'faramir'],
    text: () => '백색 탑 꼭대기 방에 밤마다 불이 켜진다. 섭정이 홀로 무언가를 들여다본다는 소문이 성채에 돈다. 그 뒤로 데네소르의 눈은 날카로워졌으나, 얼굴은 하루가 다르게 잿빛이 되어 간다.',
    choices: st => [
      ok('섭정을 말린다', '미나스 티리스 민심 +5 · 섭정의 마음이 조금 풀린다', st => { morale(st, 5, ['minas-tirith']); return '대장들이 섭정에게 잠을 청했다. 섭정은 노했으나, 그날 밤 탑의 불은 꺼졌다.'; }),
      ok('그 지혜를 빌린다', '금 +500 · 적의 움직임을 미리 안다 · 섭정의 마음이 어두워진다', st => { gold(st, 500); stat(st, 'denethor', 4, -3); return '섭정은 적의 보급로를 정확히 짚었다. 그러나 그는 점점 아무도 믿지 않게 되었다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'dark' : 'light' })) },
  { title: p => p === 'dark' ? '버려진 아들' : '돌아온 아들', city: 'osgiliath', officers: ['denethor', 'faramir'],
    text: (st, p) => p === 'dark'
      ? '섭정이 파라미르에게 오스길리아스를 다시 빼앗으라 명했다. 성은 이미 적의 손에 있고, 강 건너에는 수천의 오르크가 기다린다. "네 형이었다면 해냈을 것이다."'
      : '이실리엔의 순찰대가 돌아왔다. 파라미르는 남쪽 길에서 본 것을 아버지에게 낱낱이 고했다. 섭정은 처음으로 둘째 아들의 말을 끝까지 들었다.',
    choices: (st, p) => p === 'dark' ? [
      ok('명을 따른다', '파라미르 병력 +1500 · 경험 · 다칠 수 있다', (st, rnd) => { troops(st, 'faramir', 1500); gainExp(st, 'faramir', 50); if (rnd() < 0.4 && usable(st, 'faramir')) { live(st, 'faramir').status = 'injured'; return '파라미르는 강을 건넜고, 화살에 맞아 실려 돌아왔다.'; } return '파라미르는 강을 건너 적의 진을 흩어 놓고 돌아왔다. 아버지는 아무 말도 하지 않았다.'; }),
      ok('대장들이 명을 거스른다', '민심 −5 · 파라미르 충성 +15', st => { morale(st, -5); loyal(st, 'faramir', 15); return '임라힐 대공이 나서서 출정을 막았다. 섭정의 분노가 성채를 울렸다.'; }),
    ] : [
      ok('이실리엔 순찰대를 늘린다', '금 −300 · 파라미르 통솔 +4, 병력 +1000', st => { gold(st, -300); stat(st, 'faramir', 1, 4); troops(st, 'faramir', 1000); return '초록 망토의 순찰자들이 늘어났다. 이실리엔의 숲이 곤도르의 눈이 되었다.'; }, F(st).gold >= 300),
      ok('부자를 함께 성채에 둔다', '두 사람 매력 +3', st => { stat(st, 'denethor', 4, 3); stat(st, 'faramir', 4, 3); return '탑 아래 정원에서 부자가 오래 이야기를 나누었다.'; }),
    ] },
  { title: p => p === 'dark' ? '장작더미' : '탑의 빛', city: 'minas-tirith', officers: ['denethor', 'faramir'], gap: 5,
    text: (st, p) => p === 'dark'
      ? '섭정이 라스 디넨의 무덤 거리로 내려가 장작을 쌓게 했다. "서쪽의 희망은 없다. 차라리 불 속에서 끝나리라." 하인들이 떨며 기름을 붓는다.'
      : '오래 꺼져 있던 백색 탑의 꼭대기에 다시 등불이 걸렸다. 섭정은 탑의 돌 하나를 쓸며 말했다. "왕이 돌아올 때까지, 이 도시는 서 있을 것이다."',
    choices: (st, p) => p === 'dark' ? [
      ok('섭정을 끌어낸다', '금 −500 · 데네소르 모든 능력 −3 · 목숨을 건진다', st => { gold(st, -500); boost(st, 'denethor', -3); return '베레곤드가 칼을 뽑아 하인들을 막았다. 섭정은 살았으나 다시는 탑에 오르지 않았다.'; }, F(st).gold >= 500),
      ok('파라미르에게 섭정의 짐을 맡긴다', '파라미르가 곤도르를 이끈다 (곤도르 군주일 때) · 민심 +8', st => { if (ours(st, 'faramir') && rulerOf(st, 'gondor') === 'denethor') { st.factions.gondor.ruler = 'faramir'; morale(st, 8); return '데네소르는 물러나 탑에 숨었다. 파라미르가 섭정의 지팡이를 받았다.'; } morale(st, 4); return '섭정은 물러났고, 대장들이 도시를 함께 다스리기로 했다.'; }),
    ] : [
      ok('탑의 빛을 온 땅에 알린다', '모든 성 민심 +10', st => { morale(st, 10); return '봉화대마다 흰 깃발이 올랐다. 곤도르는 아직 무너지지 않았다.'; }),
      ok('성벽을 다시 쌓는다', '미나스 티리스 성벽 +1 · 섭정 정치 +4', st => { wallUp(st, 'minas-tirith', 1); stat(st, 'denethor', 3, 4); return '일곱 겹 성벽의 금 간 돌을 모두 갈아 끼웠다.'; }),
    ] },
]);

arc('rohan', '마크의 맹세', [
  { title: '궁정의 뱀', city: 'edoras', officers: ['theoden', 'eomer'],
    text: () => '메두셀드의 하인들 사이로 낯선 얼굴이 드나든다. 서쪽에서 오는 상인이라 하나, 그들은 늘 그리마의 방 앞에서 걸음을 멈춘다. 에오메르는 칼자루에서 손을 떼지 않는다.',
    choices: st => [
      ok('에오메르에게 뒤를 캐게 한다', '금 −200 · 에오메르 경험', st => { gold(st, -200); gainExp(st, 'eomer', 40); return '에오메르의 기사들이 밤마다 상인들의 뒤를 밟았다.'; }, true),
      ok('왕의 평온을 깨지 않는다', '에도라스 민심 +5', st => { morale(st, 5, ['edoras']); return '궁정은 조용했다. 너무 조용했다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'quiet' : 'hunt' })) },
  { title: p => p === 'hunt' ? '붙잡힌 첩자' : '불타는 서부 마크', city: (st, p) => p === 'hunt' ? 'edoras' : 'helms-deep', officers: ['eomer', 'erkenbrand'],
    text: (st, p) => p === 'hunt'
      ? '에오메르가 상인 하나를 끌고 왔다. 그의 짐 속에서 하얀 손이 찍힌 편지가 나왔다. 아이센가드는 로한의 말과 길을 모두 알고 있었다.'
      : '아이센 여울 너머의 마을들이 불탔다. 듄랜드 사람들과 우루크하이가 함께 왔다고 한다. 피란민이 헬름협곡으로 밀려든다.',
    choices: (st, p) => p === 'hunt' ? [
      ok('첩자를 본보기로 삼는다', '로한 민심 +8 · 아이센가드와 적대', st => { morale(st, 8); if (st.factions.isengard?.alive) declareWar(st, 'rohan', 'isengard'); return '첩자의 목이 에도라스 성문에 걸렸다. 마크의 분노가 서쪽을 향한다.'; }),
      ok('거짓 소식을 들려 돌려보낸다', '금 +400 · 아이센가드의 눈을 속인다', st => { gold(st, 400); bump(st, 'rohan', 'isengard', 10); return '첩자는 엉뚱한 소식을 안고 오르상크로 돌아갔다.'; }),
    ] : [
      ok('기사들을 보내 쫓는다', '가장 강한 장수 병력 −500 · 경험 · 헬름협곡 민심 +5', st => { const b = strongest(st); if (b) { troops(st, b, -500); gainExp(st, b, 50); } morale(st, 5, ['helms-deep']); return '기사들이 불타는 마을 사이로 적을 쫓아 아이센 강까지 몰아냈다.'; }),
      ok('피란민을 거둔다', '식량 −800 · 모든 성 민심 +6', st => { F(st).food -= 800; morale(st, 6); return '헬름협곡의 동굴마다 피란민의 불이 켜졌다.'; }, F(st).food >= 800),
    ] },
  { title: '방패의 처녀', city: 'edoras', officers: ['eowyn', 'theoden'], gap: 5,
    text: (st, p) => `에오윈이 갑옷을 입고 왕 앞에 섰다. "저도 마크의 피를 이었습니다. 언제까지 우리에 갇혀 있어야 합니까?" ${p === 'hunt' ? '첩자를 잡은 뒤로 궁정의 공기는 맑아졌으나' : '서부 마크의 불길을 본 뒤로'} 그녀의 눈에는 다른 빛이 있다.`,
    choices: () => [
      ok('그녀에게 말을 내준다', '에오윈 모든 능력 +5, 병력 +1000', st => { boost(st, 'eowyn', 5); troops(st, 'eowyn', 1000); return '하얀 말을 탄 방패의 처녀가 기사들 사이에 섰다. 누구도 그녀를 막지 못했다.'; }),
      ok('에도라스를 맡긴다', '에오윈 정치 +6 · 에도라스 민심 +10', st => { stat(st, 'eowyn', 3, 6); morale(st, 10, ['edoras']); return '왕이 떠난 동안 백성을 지키는 일이 그녀에게 맡겨졌다. 그녀는 고개를 숙였으나 입술을 깨물었다.'; }),
    ] },
]);

arc('rivendell', '마지막 안식처', [
  { title: '북부의 순찰자', city: 'rivendell', officers: ['elrond', 'halbarad'],
    text: () => '회색 망토의 순찰자들이 깊은골에 모였다. 할바라드가 말한다. "북쪽 길마다 그림자가 늘고 있습니다. 두네다인을 모으면 서른은 넘을 겁니다. 적지만, 그들 하나하나가 백 명 몫을 합니다."',
    choices: () => [
      ok('두네다인을 모은다', '금 −300 · 할바라드 병력 +1200', st => { gold(st, -300); troops(st, 'halbarad', 1200); return '별 모양 브로치를 단 순찰자들이 하나둘 계곡으로 들어왔다.'; }, true),
      ok('여울을 지키게 한다', '깊은골 성벽 +1', st => { wallUp(st, 'rivendell', 1); return '브루이넨 여울에 순찰자들이 자리를 잡았다. 강물이 그들의 편이다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'ford' : 'rangers' })) },
  { title: '쌍둥이의 사냥', city: 'rivendell', officers: ['elladan', 'glorfindel'],
    text: (st, p) => `엘론드의 쌍둥이 아들이 안개산맥에서 돌아왔다. 어머니를 해친 오르크들에 대한 오랜 원한이 그들을 다시 산으로 부른다.${p === 'rangers' ? ' 두네다인이 함께 가겠다고 나섰다.' : ''}`,
    choices: (st, p) => [
      ok('사냥을 허락한다', `엘라단과 엘로히르 경험 · 병력 +${p === 'rangers' ? 1000 : 600}`, st => { gainExp(st, 'elladan', 60); troops(st, 'elladan', p === 'rangers' ? 1000 : 600); return '산길의 오르크 굴 셋이 하룻밤에 비었다.'; }),
      ok('글로르핀델과 함께 계곡을 지키게 한다', '두 장수 통솔 +3', st => { stat(st, 'elladan', 1, 3); stat(st, 'glorfindel', 1, 3); return '황금꽃 가문의 영주가 쌍둥이에게 오래된 전쟁의 이야기를 들려주었다.'; }),
    ] },
  { title: '바다의 부름', city: 'rivendell', officers: ['elrond', 'erestor'], gap: 6,
    text: () => '갈매기 우는 소리를 들은 요정들이 있다. 바다 너머 서녘으로 떠나고 싶다는 이들이 회색항구로 가는 길을 묻는다. 엘론드는 오래 침묵했다.',
    choices: () => [
      ok('떠나는 이들을 축복한다', '병력 −15% · 모든 장수 충성 +10 · 민심 +10', st => { scaleAll(st, 0.85); for (const id of allOurs(st)) loyal(st, id, 10); morale(st, 10); return '떠나는 이들의 노래가 계곡을 채웠다. 남은 이들은 더 단단해졌다.'; }),
      ok('남아 달라고 청한다', '병력은 그대로 · 엘론드 매력 −3 · 민심 −5', st => { stat(st, 'elrond', 4, -3); morale(st, -5); return '그들은 남았다. 그러나 노래는 슬퍼졌다.'; }),
    ] },
]);

arc('lorien', '거울과 반지', [
  { title: '귀부인의 거울', city: 'lothlorien', officers: ['galadriel', 'celeborn'],
    text: () => '은빛 대야에 물이 채워졌다. 갈라드리엘이 거울 위로 몸을 숙인다. 거울은 있었던 일과 있는 일, 그리고 있을지도 모를 일을 보여 준다. 보는 이가 그것을 감당할 수 있다면.',
    choices: () => [
      ok('먼 앞날을 본다', '갈라드리엘 지력 +3 · 반지 원정을 돕는다', st => { stat(st, 'galadriel', 2, 3); if (st.ring) st.ring.support = 1; return '거울 속에서 불타는 눈과 작은 발자국 하나를 보았다. 귀부인은 무엇을 해야 할지 알았다.'; }),
      ok('거울을 덮는다', '켈레보른 통솔 +3 · 로슬로리엔 성벽 +1', st => { stat(st, 'celeborn', 1, 3); wallUp(st, 'lothlorien', 1); return '"보지 않는 편이 나은 것도 있소." 켈레보른이 숲의 경계를 높였다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'veil' : 'sight' })) },
  { title: '돌 굴두르의 그늘', city: 'lothlorien', officers: ['haldir', 'rumil'],
    text: (st, p) => `강 건너 돌 굴두르의 언덕에서 검은 연기가 오른다. 국경 수비대장 할디르가 화살을 세며 말한다. "밤마다 놈들이 강가까지 옵니다."${p === 'sight' ? ' 거울은 이 날을 미리 보여 주었다.' : ''}`,
    choices: (st, p) => [
      ok('먼저 강을 건넌다', `할디르 병력 +${p === 'sight' ? 1500 : 1000} · 모르도르와 적대`, st => { troops(st, 'haldir', p === 'sight' ? 1500 : 1000); gainExp(st, 'haldir', 40); if (st.factions.mordor?.alive) declareWar(st, 'lorien', 'mordor'); return '회색 망토의 궁수들이 안개를 타고 강을 건넜다.'; }),
      ok('숲의 장막을 두른다', '로슬로리엔 민심 +8 · 성벽 +1', st => { morale(st, 8); wallUp(st, 'lothlorien', 1); return '숲은 더 깊이 잠들었고, 길 잃은 오르크들은 다시 나오지 못했다.'; }),
    ] },
  { title: '시험', city: 'lothlorien', officers: ['galadriel'], gap: 5,
    text: () => '갈라드리엘의 손가락에서 흰 돌 반지 넨야가 빛난다. 그녀는 생각한다. 만일 하나의 반지가 내 손에 온다면, 나는 어둠의 군주가 아니라 아름답고 무서운 여왕이 되리라. 바다처럼 거세고 땅의 뿌리보다 강한.',
    choices: () => [
      ok('시험을 이겨 낸다', '갈라드리엘 모든 능력 +4 · 자유 진영 관계 +10', st => { boost(st, 'galadriel', 4); for (const f of FACTIONS) if (f.side === 'free' && f.id !== 'lorien') bump(st, 'lorien', f.id, 10); return '"나는 시험을 이겼다. 나는 작아질 것이고, 서녘으로 가서 갈라드리엘로 남으리라."'; }),
      ok('황금 숲을 지키는 데 힘을 쓴다', '모든 장수 병력 +15% · 금 +300', st => { scaleAll(st, 1.15); gold(st, 300); return '넨야의 힘이 숲을 감쌌다. 말로른 나무의 잎이 금빛으로 짙어졌다.'; }),
    ] },
]);

arc('mirkwood', '숲엘프의 길', [
  { title: '거미의 길', city: 'woodland-realm', officers: ['thranduil', 'legolas', 'feren'],
    text: () => '숲길이 거미줄로 막혔다. 상인들은 데일로 가는 길을 잃었고, 숲 남쪽에서는 거대한 거미들이 왕의 궁전 근처까지 올라온다.',
    choices: st => [
      ok(`${j(nm(first(st, 'legolas', 'feren') || 'feren'), '을/를')} 보내 길을 연다`, '그 장수 경험 · 금 +200 (상인이 돌아온다)', st => { const w = first(st, 'legolas', 'feren'); if (w) gainExp(st, w, 50); gold(st, 200); return '불화살이 거미줄을 태웠다. 상인들의 수레가 다시 숲을 지난다.'; }),
      ok('숲길을 닫는다', '민심 +5 · 금 −100', st => { morale(st, 5); gold(st, -100); return '왕은 숲의 문을 닫았다. 숲엘프들은 자기들끼리 노래했다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'closed' : 'open' })) },
  { title: '달아난 포로', city: 'woodland-realm', officers: ['thranduil'],
    text: () => '왕의 지하 감옥에 갇혀 있던 비참한 생물, 골룸이 나무 위에서 바람을 쐬던 틈에 달아났다. 지키던 이들은 오르크의 습격을 받았다고 한다. 누군가 그를 노렸다.',
    choices: (st, p) => [
      ok('추적대를 보낸다', '금 −200 · 반지 원정을 돕는다', st => { gold(st, -200); if (st.ring) st.ring.support = 1; return '추적대는 골룸을 잡지 못했으나, 그를 노린 오르크들의 길을 알아냈다.'; }, F(st).gold >= 200),
      ok(p === 'closed' ? '숲 안을 더 단단히 지킨다' : '숲길을 지키는 데 힘을 쓴다', '수도 성벽 +1', st => { wallUp(st, 'woodland-realm', 1); return '감옥의 문과 숲의 문을 모두 다시 걸었다.'; }),
    ] },
  { title: '별빛 잔치', city: 'woodland-realm', officers: ['thranduil', 'legolas'], gap: 5,
    text: (st, p) => `가을밤 숲속 빈터에 등불이 걸리고 잔치가 열렸다. ${p === 'open' ? '다시 열린 길을 따라 데일과 외로운 산의 사신들도 왔다.' : '닫힌 숲 안에서 엘프들만의 노래가 이어졌다.'} 스란두일 왕이 잔을 들었다.`,
    choices: (st, p) => [
      ok('데일·에레보르와 맹약한다', '데일·에레보르 관계 +20', st => { for (const f of ['dale', 'erebor']) if (st.factions[f]?.alive) bump(st, 'mirkwood', f, 20); return '오랜 앙금을 잔에 띄워 마셨다. 북쪽의 세 왕국이 손을 잡았다.'; }),
      ok('숲은 홀로 선다', '모든 장수 충성 +10 · 병력 +10%', st => { for (const id of allOurs(st)) loyal(st, id, 10); scaleAll(st, 1.1); return '숲의 노래가 새벽까지 이어졌다. 엘프들은 왕을 위해 활을 손질했다.'; }),
    ] },
]);

arc('erebor', '외로운 산의 왕관', [
  { title: '검은 사신', city: 'erebor', officers: ['dain', 'gloin'],
    text: () => '검은 말을 탄 사신이 산의 문 앞에 왔다. "주인께서 작은 반지 하나를 찾으신다. 빌보라는 호빗이 있던 곳을 알려 주면, 옛 난쟁이 반지 셋과 모리아를 돌려주리라." 그의 웃음은 차가웠다.',
    choices: st => [
      ok('단호히 거절한다', '모르도르 관계 −20 · 민심 +10', st => { bump(st, 'erebor', 'mordor', -20); morale(st, 10); return '"산 아래의 왕은 대답할 것이 없다." 사신은 침을 뱉고 돌아갔다.'; }),
      ok('생각해 보겠다며 시간을 끈다', '금 +500 (사신의 선물) · 모르도르 관계 +10', st => { gold(st, 500); bump(st, 'erebor', 'mordor', 10); return '사신은 금 자루를 두고 갔다. 다인 왕은 그것을 보며 오래 앉아 있었다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'delay' : 'refuse' })) },
  { title: '모리아의 소식', city: 'erebor', officers: ['gloin', 'dwalin'],
    text: () => '모리아로 떠난 발린의 소식이 몇 해째 없다. 젊은 난쟁이들이 크하잣둠의 미스릴 이야기를 하며 술잔을 부딪친다. 원정대를 보낼 것인가?',
    choices: st => [
      ok('원정대를 보낸다', '금 −400 · 성공하면 미스릴(금 +1500), 실패하면 장수가 다친다', (st, rnd) => { gold(st, -400); const w = first(st, 'dwalin', 'gloin', 'gimli'); if (rnd() < 0.55) { gold(st, 1500); if (w) gainExp(st, w, 60); return '원정대가 모리아의 동문에서 미스릴 덩이를 실어 왔다! 그러나 그들은 발린의 무덤도 보았다.'; } if (w && live(st, w).status === 'serving') live(st, w).status = 'injured'; return `깊은 곳에서 북소리가 울렸다. 원정대는 겨우 빠져나왔고 ${w ? j(nm(w), '이/가') + ' 다쳤다' : '여럿이 다쳤다'}.`; }, F(st).gold >= 400),
      ok('산을 지킨다', '에레보르 성벽 +1', st => { wallUp(st, 'erebor', 1); return '"죽은 자의 산보다 산 자의 산이 먼저다." 다인 왕이 말했다.'; }),
    ] },
  { title: '산 아래의 왕', city: 'erebor', officers: ['dain', 'thorin3'], gap: 5,
    text: (st, p) => `${p === 'delay' ? '사신의 금이 결국 아무것도 사지 못했다. ' : ''}동쪽에서 대군이 온다는 소식이다. 데일의 브란드 왕이 사람을 보냈다. "산과 도시가 함께 서지 않으면 둘 다 무너질 것이오."`,
    choices: () => [
      ok('데일과 함께 싸운다', '데일 관계 +25 · 다인 매력 +3', st => { if (st.factions.dale?.alive) { bump(st, 'erebor', 'dale', 25); const L = link(st, 'erebor', 'dale'); if (L && L.v >= 60) L.ally = true; } stat(st, 'dain', 4, 3); return '산의 문이 열리고 난쟁이 도끼 부대가 데일의 성벽으로 내려갔다.'; }),
      ok('산의 문을 닫는다', '에레보르 장수 병력 +2000 (가장 강한 장수) · 민심 −5', st => { const b = strongest(st); if (b) troops(st, b, 2000); morale(st, -5); return '돌문이 내려왔다. 산속 대장간마다 도끼를 벼리는 소리가 밤새 울렸다.'; }),
    ] },
]);

arc('dale', '호수와 활', [
  { title: '장날', city: 'dale', officers: ['brand', 'lake-master'],
    text: () => '데일의 장터에 동쪽과 서쪽, 산과 숲의 상인들이 모였다. 장터 관리가 묻는다. "올해 세금은 어찌하시겠습니까?"',
    choices: () => [
      ok('세금을 낮춘다', '금 −300 · 모든 성 민심 +12', st => { gold(st, -300); morale(st, 12); return '장터의 노래가 강을 따라 흘렀다. 사람들이 데일로 모여들었다.'; }, true),
      ok('세금을 올린다', '금 +600 · 민심 −8', st => { gold(st, 600); morale(st, -8); return '금고는 찼으나 장터의 웃음은 줄었다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'rich' : 'loved' })) },
  { title: '동쪽의 척후', city: 'dale', officers: ['bard2', 'brand'],
    text: () => '달리는 강 너머로 동부인의 척후가 보였다. 바르드 왕자가 활을 고르며 말한다. "놈들이 우리 성벽의 높이를 세고 있습니다."',
    choices: (st, p) => [
      ok('먼저 친다', '바르드 2세 경험 · 병력 +800', st => { gainExp(st, 'bard2', 50); troops(st, 'bard2', 800); return '왕자의 궁수들이 강가의 척후를 흩어 놓았다.'; }),
      ok('사신을 보낸다', `룬 관계 +20${p === 'rich' ? ' · 금 −200 (선물)' : ''}`, st => { if (p === 'rich') gold(st, -200); if (st.factions.rhun?.alive) bump(st, 'dale', 'rhun', 20); return '사신이 동쪽 천막으로 떠났다. 대족장은 선물을 받고 웃었다.'; }),
    ] },
  { title: '검은 화살', city: 'dale', officers: ['bard2'], gap: 5,
    text: () => '브란드 왕이 오래된 상자를 열었다. 용을 쓰러뜨린 바르드의 검은 화살과 같은 쇠로 만든 화살 하나가 들어 있다. "이것을 누구에게 물려줄 것인가."',
    choices: () => [
      ok('왕자에게 물려준다', '바르드 2세 무용 +6', st => { stat(st, 'bard2', 0, 6); return '왕자는 화살을 등에 메고 다시는 빗나가지 않았다고 한다.'; }),
      ok('성벽 위에 거대한 활을 세운다', '데일 성벽 +2', st => { wallUp(st, 'dale', 2); return '성벽마다 거대한 쇠뇌가 섰다. 날아오는 것은 무엇이든 떨어뜨리리라.'; }),
    ] },
]);

arc('mordor', '눈의 뜻', [
  { title: '아홉 기사', city: 'barad-dur', officers: ['witch-king', 'khamul'],
    text: () => '탑의 눈이 서쪽을 본다. 아홉 반지악령이 미나스 모르굴의 문 앞에 말을 세웠다. 주인의 물건을 찾으러 보낼 것인가, 다가올 전쟁에 쓸 것인가.',
    choices: () => [
      ok('반지를 찾으러 서쪽으로 보낸다', '반지를 노릴 기회가 커진다 · 카물 경험', st => { if (st.ring) st.ring.hunt = st.player; gainExp(st, 'khamul', 50); return '검은 말 아홉이 어둠 속으로 사라졌다. 샤이어라는 이름이 탑에 전해졌다.'; }),
      ok('군대를 이끌게 한다', '모든 장수 병력 +10%', st => { scaleAll(st, 1.1); return '반지악령의 울음이 오르크들을 채찍질했다. 군세가 불어난다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'war' : 'hunt' })) },
  { title: '입의 사절', city: 'morannon', officers: ['mouth'],
    text: () => '사우론의 입이 검은 문을 나선다. 그는 웃으며 말한다. "주인의 말씀은 늘 둘이다. 하나는 꿀이고 하나는 쇠다. 어느 쪽을 가져갈까?"',
    choices: () => [
      ok('남쪽과 동쪽에 꿀을', '하라드·룬 관계 +20', st => { for (const f of ['harad', 'rhun']) if (st.factions[f]?.alive) bump(st, 'mordor', f, 20); return '남쪽의 왕과 동쪽의 대족장에게 금과 약속이 갔다.'; }),
      ok('서쪽에 쇠를', '자유 진영 모든 성 민심 −5 (공포) · 사우론의 입 경험', st => { for (const [c, cs] of Object.entries(st.cities)) if (cs.owner && factionById[cs.owner]?.side === 'free') cs.morale = Math.max(0, cs.morale - 5); gainExp(st, 'mouth', 50); return '사절이 지나간 곳마다 사람들이 문을 걸어 잠갔다.'; }),
    ] },
  { title: p => p === 'hunt' ? '불의 눈' : '검은 문이 열린다', city: 'barad-dur', officers: ['sauron'], gap: 5,
    text: (st, p) => p === 'hunt'
      ? '탑 꼭대기의 눈이 쉬지 않고 돈다. 반지는 가까이 있다. 그 존재가 느껴진다. 주인이 명한다. "모든 눈을 열어라."'
      : '검은 문의 쇠문짝이 천둥 같은 소리를 내며 열렸다. 끝없는 군세가 고르고로스의 들판을 메운다. 주인이 명한다. "서쪽으로."',
    choices: (st, p) => p === 'hunt' ? [
      ok('모든 눈을 반지에', '반지를 노릴 기회가 커진다 · 금 −300', st => { gold(st, -300); if (st.ring) st.ring.hunt = st.player; return '첩자와 까마귀와 나즈굴이 모두 반지를 쫓는다.'; }, F(st).gold >= 300),
      ok('눈을 거두고 전쟁을', '모든 장수 병력 +10%', st => { scaleAll(st, 1.1); return '주인은 반지를 기다리지 않기로 했다. 전쟁이 반지를 가져오리라.'; }),
    ] : [
      ok('총공세', '모든 장수 병력 +15% · 금 −800', st => { gold(st, -800); scaleAll(st, 1.15); return '고르고로스가 텅 비었다. 그림자가 서쪽으로 흘러간다.'; }, F(st).gold >= 800),
      ok('군세를 모아 기다린다', '금 +600 · 민심 +5', st => { gold(st, 600); morale(st, 5); return '주인은 서두르지 않는다. 시간은 그의 편이다.'; }),
    ] },
]);

arc('isengard', '하얀 손', [
  { title: '구덩이의 불', city: 'orthanc', officers: ['saruman', 'ugluk'],
    text: () => '아이센가드의 나무들이 모두 베어졌다. 땅 밑 구덩이에서 새로운 종족이 태어난다. 햇빛을 두려워하지 않는 오르크, 우루크하이. 사루만이 묻는다. 더 빨리, 더 많이?',
    choices: st => [
      ok('우루크하이를 더 기른다', '식량 −1500 · 우글루크 병력 +2000', st => { F(st).food -= 1500; troops(st, first(st, 'ugluk', 'mauhur', 'saruman'), 2000); return '용광로의 불이 밤하늘을 붉게 물들였다.'; }, F(st).food >= 1500),
      ok('듄랜드 사람들을 꾄다', '말로만 · 브로가 병력 +1000', st => { troops(st, first(st, 'broga', 'ugluk'), 1000); return '사루만의 목소리가 언덕의 사람들에게 옛 원한을 일깨웠다. 금은 한 푼도 들지 않았다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'voice' : 'pits' })) },
  { title: '오르상크의 돌', city: 'orthanc', officers: ['saruman'],
    text: () => '탑 꼭대기 방의 검은 돌, 팔란티르가 빛난다. 저편에서 불타는 눈이 사루만을 본다. 사루만은 그 눈을 마주 보며 생각한다. 섬기는 척할 것인가, 스스로 주인이 될 것인가.',
    choices: () => [
      ok('섬기는 척한다', '모르도르 관계 +25', st => { if (st.factions.mordor?.alive) bump(st, 'isengard', 'mordor', 25); return '"주인의 뜻대로." 사루만은 머리를 숙였다. 그의 손가락은 떨리고 있었다.'; }),
      ok('스스로 반지를 노린다', '반지를 노릴 기회가 커진다 · 모르도르 관계 −20', st => { if (st.ring) st.ring.hunt = st.player; if (st.factions.mordor?.alive) bump(st, 'isengard', 'mordor', -20); return '하얀 손의 첩자들이 샤이어로 향했다. 탑의 눈은 아직 그것을 모른다.'; }),
    ] },
  { title: '뱀혓바닥의 속셈', city: 'orthanc', officers: ['grima', 'saruman'], gap: 5,
    text: (st, p) => `그리마가 주인의 발치에서 속삭인다. ${p === 'voice' ? '"언덕 사람들은 저를 더 믿습니다, 주인님. 저에게 그들을 맡기시지요."' : '"우루크하이들이 저를 비웃습니다, 주인님. 저에게도 칼을 주시지요."'} 그의 눈은 주인의 지팡이에 머물러 있다.`,
    choices: () => [
      ok('그를 믿는다', '그리마 지력 +5, 정치 +5', st => { stat(st, 'grima', 2, 5); stat(st, 'grima', 3, 5); return '그리마는 고개를 조아렸다. 그의 입가에 엷은 웃음이 걸렸다.'; }),
      ok('그를 시험한다', '그리마 충성이 오르거나 크게 떨어진다', (st, rnd) => { if (rnd() < 0.5) { loyal(st, 'grima', 25); return '그리마는 시험을 견뎠다. 적어도 지금은.'; } loyal(st, 'grima', -30); return '그리마는 시험에 들었다. 사루만의 지팡이가 그를 바닥에 내동댕이쳤다. 그 눈에 원한이 남았다.'; }),
    ] },
]);

arc('harad', '남쪽의 왕관', [
  { title: '무마크', city: 'near-harad', officers: ['surad', 'tark'],
    text: () => '남쪽 밀림에서 거대한 무마크 떼가 올라왔다. 등에 탑을 지고 싸우는 짐승, 길들이면 어떤 성문도 막지 못한다. 조련사 타르크가 왕의 허락을 기다린다.',
    choices: () => [
      ok('무마크를 길들인다', '금 −300 · 타르크 병력 +1500', st => { gold(st, -300); troops(st, first(st, 'tark', 'surad'), 1500); return '땅이 울렸다. 무마크의 등에 붉은 깃발이 꽂혔다.'; }, true),
      ok('상아를 판다', '금 +700', st => { gold(st, 700); return '움바르의 배들이 상아를 싣고 북쪽 항구로 떠났다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'trade' : 'beasts' })) },
  { title: '움바르의 함대', city: 'umbar', officers: ['ankar'],
    text: () => '움바르의 선장 안카르가 검은 돛 쉰 척을 모았다. "곤도르의 해안은 비어 있습니다. 펠라르기르까지 한 달이면 닿지요."',
    choices: (st, p) => [
      ok('해안을 습격한다', `금 +${p === 'trade' ? 1000 : 800} · 곤도르 관계 −20`, st => { gold(st, p === 'trade' ? 1000 : 800); if (st.factions.gondor?.alive) bump(st, 'harad', 'gondor', -20); return '검은 돛이 레벤닌의 해안을 휩쓸었다. 약탈품이 움바르로 실려 왔다.'; }),
      ok('배를 아낀다', '안카르 정치 +3 · 움바르 성벽 +1', st => { stat(st, 'ankar', 3, 3); wallUp(st, 'umbar', 1); return '함대는 항구에 남아 다가올 큰 싸움을 기다렸다.'; }),
    ] },
  { title: '뱀의 예언', city: 'near-harad', officers: ['kuzam', 'surad'], gap: 5,
    text: () => '뱀의 사제 쿠잠이 신전의 불 앞에서 외친다. "검은 땅의 주인이 우리에게 북쪽의 모든 땅을 약속하셨다!" 백성들이 환호한다. 그러나 왕의 얼굴은 어둡다. 사제의 목소리가 왕의 목소리보다 커지고 있다.',
    choices: () => [
      ok('예언을 따른다', '모든 성 민심 +10 · 모르도르 관계 +15', st => { morale(st, 10); if (st.factions.mordor?.alive) bump(st, 'harad', 'mordor', 15); return '하라드의 온 땅이 북쪽을 향해 노래했다.'; }),
      ok('왕권을 세운다', '수라드 매력 +5 · 쿠잠 충성 −15', st => { stat(st, 'surad', 4, 5); loyal(st, 'kuzam', -15); return '왕이 신전의 불을 꺼 버렸다. 사제는 고개를 숙였으나 그 눈빛은 차가웠다.'; }),
    ] },
]);

arc('rhun', '동쪽 바람', [
  { title: '족장 회의', city: 'rhun', officers: ['borgast', 'ulfang'],
    text: () => '룬 바다의 기슭에 천막 백 개가 섰다. 족장들이 대족장 보르가스트 앞에 모였다. 서쪽을 칠 것인가, 말을 먼저 모을 것인가.',
    choices: st => [
      ok('울판을 앞세운다', '울판 경험 · 병력 +1000', st => { const w = first(st, 'ulfang', 'borgast'); gainExp(st, w, 40); troops(st, w, 1000); return '도끼전사가 앞에 섰다. 족장들이 칼을 두드렸다.'; }),
      ok('말을 먼저 모은다', '금 −300 · 카르덴·오스토 병력 +800', st => { gold(st, -300); for (const id of ['karden', 'osto']) if (ours(st, id)) troops(st, id, 800); return '평원의 말들이 모였다. 전차 바퀴를 새로 깎았다.'; }, F(st).gold >= 300),
    ].map((c, i) => ({ ...c, path: i ? 'horses' : 'axes' })) },
  { title: '발코스 부족', city: 'rhun', officers: ['iret'],
    text: () => '동쪽 끝에서 발코스 부족이 몰려왔다. 거칠고 굶주린 그들은 룬의 목초지를 원한다. 무당 이레트가 말한다. "저들을 품으면 칼이 늘고, 내치면 등이 편하다."',
    choices: () => [
      ok('부족을 받아들인다', '대족장 병력 +2000 · 민심 −5', st => { troops(st, first(st, 'borgast', 'ulfang'), 2000); morale(st, -5); return '발코스의 전사들이 깃발 아래 들어왔다. 목초지에는 다툼이 잦아졌다.'; }),
      ok('쫓아낸다', '민심 +8 · 장수 경험', st => { morale(st, 8); const w = strongest(st); if (w) gainExp(st, w, 30); return '룬의 기병이 발코스를 초원 너머로 몰아냈다.'; }),
    ] },
  { title: '전차의 왕', city: 'rhun', officers: ['borgast'], gap: 5,
    text: (st, p) => `${p === 'horses' ? '전차 천 대가 줄지어 섰다.' : '도끼전사들이 대족장의 천막을 둘러쌌다.'} 족장들이 보르가스트에게 왕의 이름을 바친다. "족장이 아니라 왕으로 서십시오."`,
    choices: () => [
      ok('왕을 칭한다', '보르가스트 모든 능력 +4 · 민심 +5', st => { boost(st, 'borgast', 4); morale(st, 5); return '"전차의 왕"이라는 이름이 초원에 울렸다.'; }),
      ok('남쪽 왕과 손잡는다', '하라드 관계 +25', st => { if (st.factions.harad?.alive) { bump(st, 'rhun', 'harad', 25); const L = link(st, 'rhun', 'harad'); if (L && L.v >= 60) L.ally = true; } return '동쪽과 남쪽이 피로 맹세했다.'; }),
    ] },
]);

arc('lord', '이름 없는 왕의 길', [
  { title: '첫 맹세', city: st => st.lord?.city, officers: ['lord'],
    text: st => `${st.lord?.city ? cityById[st.lord.city]?.name : '영지'}의 광장에 사람들이 모였다. 새 영주에게 맹세하러 온 농부와 사냥꾼, 대장장이들이다. 그들은 묻는다. 어떤 주인이 될 것인가.`,
    choices: () => [
      ok('정의로 다스린다', '영지 민심 +10 · 영주 매력 +3', st => { morale(st, 10); stat(st, 'lord', 4, 3); return '영주는 맹세를 받고 똑같이 맹세했다. "그대들을 지키겠다."'; }),
      ok('힘으로 다스린다', '영주 병력 +1000 · 민심 −5', st => { troops(st, 'lord', 1000); morale(st, -5); return '영주는 칼을 들어 보였다. 젊은이들이 앞다투어 창을 잡았다.'; }),
    ].map((c, i) => ({ ...c, path: i ? 'might' : 'justice' })) },
  { title: '떠돌이 칼', city: st => st.lord?.city,
    text: (st, p) => `낡은 망토의 나그네가 영지에 들어왔다. ${p === 'justice' ? '영주가 공정하다는 소문을 듣고 왔다고 한다.' : '영주의 군대가 강하다는 소문을 듣고 왔다고 한다.'} 그는 칼을 내려놓고 영주를 본다.`,
    choices: () => [
      ok('그를 맞아들인다', '재야 장수 한 사람이 우리 편이 된다 (없으면 금 +500)', st => {
        const skip = new Set(['frodo', 'sam', 'gollum', 'gandalf', 'aragorn', 'treebeard']);
        const cand = Object.keys(st.officers).filter(id => st.officers[id].status === 'free' && !skip.has(id) && !(st.ring?.fellowship || []).includes(id));
        if (!cand.length) { gold(st, 500); return '나그네는 금 자루를 남기고 떠났다. "언젠가 다시 오겠소."'; }
        const id = cand[Math.floor(Math.random() * cand.length)], o = st.officers[id];
        Object.assign(o, { status: 'serving', faction: st.player, city: st.lord?.city || o.city, hidden: false, loyalty: 75, troops: Math.max(o.troops, 1000) });
        return `나그네는 ${j(nm(id), '이었/였')}다! 그가 영주에게 무릎을 꿇었다.`;
      }),
      ok('경계하며 돌려보낸다', '금 +300 (통행세)', st => { gold(st, 300); return '나그네는 말없이 통행세를 내고 떠났다.'; }),
    ] },
  { title: '영주의 깃발', city: st => st.lord?.city, officers: ['lord'], gap: 6,
    text: st => `영지가 커졌다. 대장장이들이 ${st.lord?.name || '영주'}의 문장을 새긴 깃발을 들고 왔다. 이웃 나라들이 묻는다. 그대는 누구인가.`,
    choices: () => [
      ok('왕을 칭한다', '영주 모든 능력 +3 · 민심 +5 · 모든 세력 관계 −5', st => { boost(st, 'lord', 3); morale(st, 5); for (const f of FACTIONS) if (st.factions[f.id]?.alive) bump(st, st.player, f.id, -5); return '새 왕국의 깃발이 올랐다. 이름 없는 왕이 이름을 얻었다.'; }),
      ok('겸손히 영주로 남는다', '모든 세력 관계 +10', st => { for (const f of FACTIONS) if (st.factions[f.id]?.alive) bump(st, st.player, f.id, 10); return '"나는 이 땅의 영주일 뿐이오." 이웃들은 안심했다.'; }),
    ] },
], at(3018, 4));

// 인연 ---------------------------------------------------------------
// 인연 사건: 두 사람이 모두 우리 세력에서 일할 때 가끔 일어난다. 인연 2단계가 되면 같은 전투에서 +20%
export const bondKey = (a, b) => [a, b].sort().join('|');
export const bondLv = (st, a, b) => st.bonds?.[bondKey(a, b)] || 1;
const TALES = {
  'denethor|boromir': '섭정이 맏아들의 어깨를 잡았다. "곤도르의 칼은 너다." 보로미르는 아버지의 눈에서 처음으로 두려움을 보았다.',
  'theoden|eomer': '왕과 조카가 말을 나란히 하고 들판을 달렸다. "네 아버지도 이렇게 달렸지." 왕이 웃었다.',
  'eomer|eowyn': '오누이가 어머니의 무덤 앞에 섰다. "오라버니가 어디로 가든 나도 간다." 에오윈의 목소리는 떨리지 않았다.',
  'theoden|theodred': '왕자가 아버지의 칼을 닦아 바쳤다. 늙은 왕은 아들의 손을 오래 잡고 있었다.',
  'erkenbrand|gamling': '두 노장이 나팔산성의 성벽을 돌며 돌 하나하나를 손으로 짚었다. "이 벽은 아직 한 번도 무너진 적이 없지."',
  'elrond|elladan': '아버지가 쌍둥이에게 어머니의 노래를 들려주었다. 오랜만에 두 아들이 칼을 내려놓았다.',
  'elrond|glorfindel': '두 요정 영주가 별빛 아래서 옛 전쟁을 이야기했다. 그들이 기억하는 세상은 지금보다 훨씬 밝았다.',
  'galadriel|celeborn': '황금 숲의 부부가 말로른 나무 위 높은 집에서 함께 저무는 해를 보았다. 천 년도 그들에게는 짧았다.',
  'haldir|rumil': '형제 파수꾼이 국경의 나무 위에서 밤새 번갈아 망을 보았다. 둘 사이에는 말이 필요 없었다.',
  'thranduil|legolas': '왕이 왕자에게 별빛으로 만든 활을 내주었다. "숲 밖의 세상을 보고 오너라. 그리고 돌아오너라."',
  'dain|thorin3': '다인 왕이 젊은 후계자를 대장간으로 데려갔다. "왕은 망치를 들 줄 알아야 한다."',
  'gimli|gloin': '글로인이 아들에게 외로운 산을 되찾던 날의 이야기를 또 했다. 김리는 열 번째 듣는 이야기에도 귀를 기울였다.',
  'brand|bard2': '데일의 왕과 왕자가 성벽 위에서 함께 활을 쏘았다. 왕자의 화살이 아버지의 화살을 쪼갰다.',
  'grimbeorn|beorn': '곰 일족의 아버지와 아들이 숲가의 꿀통을 함께 돌보았다. 벌들이 그들을 알아보았다.',
  'aragorn|halbarad': '두 순찰자가 모닥불 곁에서 북쪽 왕국의 옛 노래를 불렀다. "언젠가 저 노래가 다시 궁정에서 불리겠지."',
  'aragorn|gandalf': '마법사와 순찰자가 파이프 연기를 나누었다. 둘은 육십 년을 함께 걸었다.',
  'frodo|sam': '샘이 감자를 삶으며 말했다. "나리, 샤이어로 돌아가면 정원부터 손봐야겠어요." 프로도가 웃었다.',
  'merry|pippin': '두 호빗이 장수들의 술창고를 털다가 들켰다. 벌로 하루 종일 짐을 날랐지만 둘은 내내 웃었다.',
  'gandalf|radagast': '두 마법사가 새들의 소식을 나누었다. 라다가스트의 모자에서 작은 새 한 마리가 날아올랐다.',
  'saruman|grima': '사루만이 그리마에게 낮은 목소리로 일렀다. 그리마는 고개를 끄덕이며 손을 비볐다.',
  'sauron|witch-king': '탑의 그림자 속에서 주인과 반지악령의 우두머리가 말없이 서로를 마주했다. 그것으로 충분했다.',
  'witch-king|gothmog': '마술사왕이 부관에게 미나스 모르굴의 군세를 맡겼다. 고스모그는 무릎을 꿇었다.',
  'gorbag|shagrat': '고르바그와 샤그랏이 또 싸웠다. 이번에는 갑옷 한 벌 때문이었다. 그래도 적 앞에서는 등을 맞댔다.',
  'surad|tark': '왕이 조련사와 함께 무마크의 등에 올랐다. 하라드의 들판이 발아래 펼쳐졌다.',
  'borgast|ulfang': '대족장과 도끼전사가 피를 섞어 맹세했다. "네 도끼가 부러지면 내 칼을 쓰라."',
  'boromir|faramir': '형제가 오스길리아스의 무너진 다리 위에서 해 뜨는 것을 보았다. "언제나 네 곁에 있겠다, 아우야."',
  'faramir|eowyn': '치유의 집 정원에서 두 사람이 동쪽 하늘을 보았다. 바람이 바뀌고 있었다.',
  'elrond|arwen': '엘론드가 딸의 머리를 쓰다듬었다. "네가 고른 길이 어떤 끝에 닿든, 아비는 너를 막지 않으마." 아르웬은 대답 대신 아버지의 손을 잡았다.',
  'aragorn|arwen': '저녁별이 순찰자의 손에 작은 보석을 쥐여 주었다. "이것이 그대를 지켜 주기를." 아라고른은 그것을 가슴에 품었다.',
  'faramir|mablung': '헨네스 안눈의 폭포 뒤에서 대장과 부관이 지도를 펼쳤다. 마블룽은 대장의 눈짓 하나로 모든 것을 알아들었다.',
  'theoden|hama': '문지기 대장이 왕의 칼을 받들어 바쳤다. "이 문이 열려 있는 한, 저는 이 자리에 있겠습니다."',
  'haldir|orophin': '세 형제 가운데 둘이 같은 나무 위에서 밤을 지켰다. 오로핀이 휘파람을 불자 숲 저편에서 루밀의 대답이 들렸다.',
  'frodo|bilbo': '빌보가 붉은 책을 펼쳐 보였다. "끝은 네가 써야 할 것 같구나." 프로도는 빈 장을 오래 바라보았다.',
  'gimli|bofur': '두 난쟁이가 술잔을 부딪치며 옛 노래를 불렀다. 보푸르의 모자가 박자에 맞춰 흔들렸다.',
  'gandalf|gwaihir': '바람의 왕이 마법사 곁에 내려앉았다. "또 나를 부를 일이 생기겠지, 회색의 친구여." 간달프가 웃었다.',
  'aragorn|king-dead': '어둠 속에서 창백한 왕이 고개를 숙였다. "이실두르의 후계자여, 맹세를 갚을 날을 기다리겠다."',
  'imrahil|forlong': '돌암로스의 대공과 로스아르나크의 영주가 같은 잔을 나누었다. 포를롱의 웃음소리가 회랑을 울렸다.',
  'surad|hasharin': '왕이 젊은 기병대장에게 금으로 장식한 창을 내렸다. "남쪽 모래 위에서 네 이름을 들려 다오."',
  'ugluk|lugdush': '우글루크가 루그두시의 어깨를 쳤다. "백색 손의 이름으로, 오늘도 먼저 가는 놈이 이긴다."',
  'legolas|gimli': '요정과 난쟁이가 누가 오르크를 더 많이 쓰러뜨리는지 내기를 했다. 결과는 늘 한 마리 차이였다.',
};
// 앙숙: 함께 두면 다툰다
const RIVALS = [
  { a: 'denethor', b: 'faramir', name: '아버지와 둘째', text: '섭정이 대장들 앞에서 파라미르를 꾸짖었다. "네가 형 대신 죽었어야 했다." 성채가 얼어붙었다.' },
  { a: 'gorbag', b: 'shagrat', name: '앙숙', text: '고르바그와 샤그랏의 부하들이 미스릴 갑옷 한 벌을 두고 칼부림을 벌였다. 탑 안에 시체가 쌓인다.' },
  { a: 'saruman', b: 'grima', name: '주인과 뱀', text: '그리마가 주인의 등 뒤에서 이를 갈았다. 사루만의 꾸짖음이 탑을 울린 날이었다.' },
  { a: 'kuzam', b: 'surad', name: '왕좌와 신전', text: '쿠잠의 신전에 왕보다 많은 사람이 모인다. 수라드 왕은 사제의 이름을 들을 때마다 잔을 내려놓는다.' },
];
const pairsReady = (st, list) => list.filter(b => ours(st, b.a) && ours(st, b.b));

export const STORIES = {
  ...ARCS,
  bond: {
    title: (st, d) => `인연 — ${d.name}`, repeat: 3,
    officers: (st, d) => [d.a, d.b],
    pickData: (st, rnd) => {
      if (rnd() > 0.45) return null;
      const all = BONDS.filter(b => !(st.bonds || {})[bondKey(b.a, b.b)]);
      const c = pairsReady(st, all);
      if (!c.length) return null;
      const b = c[Math.floor(rnd() * c.length)];
      return { a: b.a, b: b.b, name: b.name };
    },
    player: () => true,
    text: (st, d) => TALES[`${d.a}|${d.b}`] || TALES[`${d.b}|${d.a}`] || `${j(nm(d.a), '과/와')} ${nm(d.b)} 사이에 깊은 정이 쌓였다.`,
    choices: (st, d) => [
      ok('한 부대로 묶는다', '인연 2단계: 같은 전투에서 서로 +20% (전에는 +10%) · 두 사람 경험', (st, rnd, d) => { (st.bonds ||= {})[bondKey(d.a, d.b)] = 2; gainExp(st, d.a, 30); gainExp(st, d.b, 30); return `${j(nm(d.a), '과/와')} ${nm(d.b)}의 인연이 깊어졌다. 이제 함께 싸우면 누구도 그들을 떼어 놓지 못한다.`; }),
      ok('잔치를 열어 준다', '금 −200 · 두 사람 충성 +15 · 그곳 민심 +5', (st, rnd, d) => { (st.bonds ||= {})[bondKey(d.a, d.b)] = 1.5; gold(st, -200); loyal(st, d.a, 15); loyal(st, d.b, 15); morale(st, 5, [live(st, d.a).city]); return '밤늦도록 노래와 웃음이 이어졌다.'; }, F(st).gold >= 200),
    ],
  },
  rivalry: {
    title: (st, d) => `앙숙 — ${d.name}`, repeat: 6,
    officers: (st, d) => [d.a, d.b],
    pickData: (st, rnd) => {
      if (rnd() > 0.3) return null;
      const c = pairsReady(st, RIVALS).filter(r => live(st, r.a).city === live(st, r.b).city && !(st.bonds || {})['x' + bondKey(r.a, r.b)]);
      if (!c.length) return null;
      const r = c[Math.floor(rnd() * c.length)];
      return { a: r.a, b: r.b, name: r.name };
    },
    player: () => true,
    text: (st, d) => RIVALS.find(r => r.a === d.a && r.b === d.b)?.text || '두 사람 사이가 험악하다.',
    choices: (st, d) => [
      ok('둘을 화해시킨다', '금 −300 · 앞으로 다투지 않는다 · 두 사람 충성 +10', (st, rnd, d) => { gold(st, -300); (st.bonds ||= {})['x' + bondKey(d.a, d.b)] = 1; loyal(st, d.a, 10); loyal(st, d.b, 10); return '억지로 잡은 손이었지만, 둘은 더는 칼을 뽑지 않았다.'; }, F(st).gold >= 300),
      ok(`${j(nm(d.b), '을/를')} 다른 성으로 보낸다`, `${nm(d.b)}${isRuler(st, d.b) ? '(군주는 옮길 수 없다)' : ''} 가장 가까운 우리 성으로 옮긴다`, (st, rnd, d) => { const o = live(st, d.b); const to = myCities(st).find(c => c !== o.city); if (to && !isRuler(st, d.b)) { o.city = to; return `${j(nm(d.b), '은/는')} ${cityById[to].name}로 떠났다. 성 안이 조용해졌다.`; } return '보낼 곳이 없었다. 둘은 서로 눈을 피하며 지냈다.'; }),
      ok('내버려 둔다', `${nm(d.a)}·${nm(d.b)} 충성 −10`, (st, rnd, d) => { loyal(st, d.a, -10); loyal(st, d.b, -10); return '다툼은 계속되었다. 부하들까지 편을 갈랐다.'; }),
    ],
  },
};

// 세력 이야기의 진행 (연대기 화면용)
export function storyProgress(st, fid = st.player) {
  const s = st.story?.[fid];
  const total = Object.keys(ARCS).filter(k => ARCS[k].story === fid).length;
  return { ch: s?.ch || 0, total, path: s?.path || null };
}
void level; void owns;
