// 이스터에그 (v0.30). 설명서·바뀐 곳 안내에는 자세히 적지 않는다 — 찾는 재미
// 저장: s.player.egg = { trades, reg, lose, loseSum, quits, cat, catPet, fest, imjin, isle, cart }
import { dateOf, partyUnits, unitStats, unlock, log } from './engine.js';
import { GOODS, CITIES } from './data.js';

export function egg(s) {
  const e = s.player.egg ??= {};
  e.trades ??= {}; e.reg ??= {}; e.fest ??= {};
  return e;
}
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
const note = (s, t) => { s.eggNote = s.eggNote ? s.eggNote + ' · ' + t : t; };

// 2. 상단 이름 비밀어
export function nameEgg(s) {
  const n = (s.player.name || '').trim();
  if (n === '천상') { s.player.gold += 1; return '이름부터 욕심이 크다. (시작 돈 +1냥)'; }
  if (n === '봇짐') { egg(s).cart = 1; return '봇짐 하나가 더 든든하다. (수레 짐칸 +1)'; }
  return null;
}

// 3. 지도의 빈 바다를 길게 누르면 「이름 없는 섬」
export const ISLE = { x: 420, y: 620 };
export function seeIsle(s) {
  const e = egg(s), first = !e.isle;
  if (first) { e.isle = s.day || 1; unlock(s, 'egg_isle'); }
  return first;
}

// 4. 설·추석 (게임 속 날짜)
export function festival(s) {
  const { y, m, d } = dateOf(s.day);
  if (m === 1 && d === 1) return { key: `${y}-1`, name: '설날' };
  if (m === 8 && d === 15) return { key: `${y}-8`, name: '추석' };
  return null;
}
export function tteok(s) {
  const f = festival(s), e = egg(s);
  if (!f || e.fest[f.key]) return null;
  e.fest[f.key] = 1;
  for (const u of partyUnits(s)) { const mx = unitStats(s, u).hp; u.hp = Math.min(mx, u.hp + Math.round(mx * 0.25)); }
  return `${f.name} 떡 한 접시를 나눠 먹었다. 일행이 기운을 차렸다.`;
}

// 5. 실제 시간 새벽 3시: 잠 못 드는 거간꾼
const NIGHT = [
  '내가 말이오, 쌀값이 오를지 내릴지 정확히 아오. 둘 중 하나요.',
  '부산포 갈매기가 요즘 인삼을 물고 다닌다는구려. 못 봤다고? 나도 못 봤소.',
  '항주 서호의 잉어가 글을 읽는다더이다. 시험은 늘 떨어진다고.',
  '어젯밤 꿈에 엽전이 쏟아졌소. 깨 보니 빚 문서였소.',
  '이 시간에 깨어 있는 사람은 둘이오. 나, 그리고 장부 안 맞는 상인.',
  '교토 텐구가 장기를 두는데 자꾸 무른다는구려.',
  '소문 하나 공짜로 주리다: 아침은 반드시 온다오.',
];
export const nightOwl = (s, now = new Date()) => now.getHours() === 3 ? NIGHT[(s.day + now.getDate()) % NIGHT.length] : null;

// 6. 1592년 4월 부산포: 한 번만 보는 장면
export function imjinOpen(s) {
  const { y, m } = dateOf(s.day);
  return s.player.city === 'busanpo' && !s.player.travel && y === 1592 && m === 4 && !egg(s).imjin;
}
export function imjinDone(s, help) {
  const e = egg(s); if (e.imjin) return null;
  e.imjin = s.day || 1;
  if (help) { s.player.merit.joseon = (s.player.merit.joseon || 0) + 20; return '포구 사람들을 뒷산으로 이끌었다. 동래부가 이 일을 잊지 않겠다고 했다. (조선 공적 +20)'; }
  s.player.gold += 500; return '짐을 서둘러 꾸려 배에 실었다. 남은 물건을 헐값에 사 두었다가 되팔았다. (+500냥)';
}

// 7. 한 물건을 100번 사고팔면 단골
export function traded(s, g) {
  const e = egg(s);
  e.trades[g] = (e.trades[g] || 0) + 1;
  if (e.trades[g] >= 100 && !e.reg[g]) {
    e.reg[g] = s.day || 1;
    unlock(s, 'egg_regular');
    note(s, `"또 자네인가." 시장 상인이 알아본다. ${jo(GOODS[g].name, '을', '를')} 1% 싸게 판다.`);
    log(s, `[단골] ${GOODS[g].name} 상인들이 얼굴을 기억한다. 살 때 1% 싸게.`);
  }
}

// 8. 숨은 장소에서 다섯 번 물러나면 길고양이
export function quitOnce(s) {
  const e = egg(s);
  e.quits = (e.quits || 0) + 1;
  if (e.quits >= 5 && !e.cat) { e.cat = s.day || 1; unlock(s, 'egg_cat'); return '돌아오는 길에 길고양이 한 마리가 졸졸 따라왔다. 일행 화면에 앉아 있다.'; }
  return null;
}
export function petCat(s) {
  const e = egg(s); if (!e.cat) return null;
  if (e.catPet === s.day) return '고양이가 눈을 가늘게 뜨고 존다. 오늘은 이미 1냥을 물어 왔다.';
  e.catPet = s.day; s.player.gold += 1;
  return '고양이가 그르릉거리더니 어디선가 1냥을 물어 왔다.';
}

// 9. 윷에서 열 번 내리 지면 노름꾼이 본전 일부를 돌려준다
export function gambled(s, win, bet) {
  const e = egg(s);
  if (win) { e.lose = 0; e.loseSum = 0; return 0; }
  e.lose = (e.lose || 0) + 1; e.loseSum = (e.loseSum || 0) + bet;
  if (e.lose < 10) return 0;
  const back = Math.round(e.loseSum * 0.3);
  s.player.gold += back; e.lose = 0; e.loseSum = 0;
  unlock(s, 'egg_sucker');
  return back;
}

// 11. 떠돌이 장수와 견문 장수가 한 일행이면 전투 시작에 한마디씩
const BANTER = [
  ['mumyo', 'ex_japan', '무명 검호', '이름도 없는 칼이 제법 무겁군.', '구라마 검술 사범', '이름은 없어도 버릇은 있네. 왼발이 늦어.'],
  ['baekun', 'ex_joseon', '백운 검객', '교련관 나리, 오늘은 구령 없이 갑니다.', '무예청 교련관', '구령은 내 칼이 하지. 뒤처지지 마라.'],
  ['lan_xu', 'ex_portugal', '남허 도인', '오늘 밤 북두칠성이 흉하오.', '예수회 천문가', '제 망원경으로는 그냥 구름이던데요.'],
  ['haedong', 'ex_jurchen', '해동청 기수', '매가 먼저 볼 거요.', '백두산 포수', '매가 보면 나는 이미 쏜 뒤지.'],
  ['nodo', 'ex_ryukyu', '노도 봉술사', '노래 한 곡 부탁하오. 박자 맞춰 치게.', '삼선 악사', '빠른 곡으로 하지요. 따라오세요.'],
  ['forte', 'ex_luzon', '포르테 포수장', '대포는 내가, 길은 자네가.', '갈레온 항해사', '바람이 좋소. 포탄도 멀리 가겠군.'],
  ['ex_siam', 'ex_banten', '아유타야 권사', '칼은 너무 빠르오. 주먹이 정직하지.', '크리스 장인', '그 주먹, 내 칼날만큼 굽어 있군.'],
  ['ex_ming', 'ex_daiviet', '금의위 밀정', '등불은 끄시오. 그림자가 길어진다.', '등불 무녀', '그림자도 길을 잃지 않게 하려고 켠 겁니다.'],
];
export function banter(tids) {
  const has = new Set(tids);
  const list = BANTER.filter(([a, b]) => has.has(a) && has.has(b));
  if (!list.length) return null;
  const [, , an, al, bn, bl] = list[Math.floor(Math.random() * list.length)];
  return [[an, al], [bn, bl]];
}
export const cityName = c => CITIES[c]?.name || c;

// ================= v0.31 이스터에그 10종 더 =================
const hash = (...a) => { let h = 2166136261; for (const ch of a.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

// 1. 시장 목록 맨 아래에 가끔 떨어진 1냥
export const coinHere = s => !s.player.travel && egg(s).coinDay !== s.day && hash('coin', s.day, s.player.city) < 0.2;
export function pickCoin(s) { if (!coinHere(s)) return null; egg(s).coinDay = s.day; s.player.gold += 1; return '땅에 떨어진 엽전 한 닢을 주웠다. (+1냥)'; }

// 2. 보름(15일) 바닷길에서 노래만 하고 가는 요괴
export function moonSinger(s, sea) {
  const { y, m, d } = dateOf(s.day), e = egg(s), key = `${y}-${m}`;
  if (!sea || d !== 15 || e.moon === key || Math.random() > 0.35) return null;
  e.moon = key; unlock(s, 'egg_moon');
  return '달빛이 물 위에 길을 낸다. 뱃전에 머리칼 긴 무언가가 걸터앉아 낮게 노래한다. 아무도 다치지 않았다. 노래가 끝나자 물보라만 남았다.';
}

// 3. 같은 도시에 100번 도착하면 성문지기가 알아본다 (그 도시 세금 −0.5%p)
export function arrived(s, c) {
  const e = egg(s); e.arr ??= {}; e.gate ??= {};
  e.arr[c] = (e.arr[c] || 0) + 1;
  if (e.arr[c] >= 100 && !e.gate[c]) { e.gate[c] = s.day || 1; note(s, `${CITIES[c].name} 성문지기: "또 오셨소, ${s.player.name} 나리." 이 도시 세금이 영구히 0.5%p 내려간다.`); }
}

// 4. 돈 0냥으로 하루를 넘기면 주모의 국밥 (30일에 한 번)
export function broke(s) {
  const e = egg(s);
  if (s.player.gold > 0 || s.player.travel || (e.broke && s.day - e.broke < 30)) return;
  e.broke = s.day || 1;
  for (const u of partyUnits(s)) { const mx = unitStats(s, u).hp; u.hp = Math.min(mx, u.hp + Math.round(mx * 0.2)); }
  unlock(s, 'egg_broke');
  note(s, '주모가 말없이 국밥 한 그릇을 내려놓는다. "돈은 됐소. 다음에 잘되면 갚으시오." 일행이 기운을 차렸다.');
}

// 5. 순위표의 내 이름을 10번 누르면 용병들이 별명을 붙여 준다
const NICK = ['엽전 귀신', '장부 도깨비', '흥정의 신', '짐 많은 사람', '길치 대장', '국밥 단골', '반값 사냥꾼', '밤샘 상인', '돈 냄새 개코', '구두쇠 나리', '큰손', '소문 수집가', '수레 바퀴', '잠꾸러기 행수', '배고픈 대방'];
export function nicknames(s, names) {
  return names.map((n, i) => [n, NICK[Math.floor(hash('nick', s.player.name, n, i) * NICK.length)]]);
}

// 6. 아주 드물게 주점에 시간을 잘못 찾아온 상인 (감자)
export const potatoHere = s => !s.player.travel && hash('potato', s.day, s.player.city) < 0.04;
export function buyPotato(s) {
  if (s.player.gold < 100) return { err: '돈이 모자랍니다' };
  const e = egg(s); s.player.gold -= 100; e.potato = (e.potato || 0) + 1;
  if (e.potato === 1) unlock(s, 'egg_potato');
  return { text: e.potato === 1 ? '「감자」라는 흙덩이를 샀다. 상인은 "몇십 년 뒤에 고마워할 거요"라며 사라졌다.' : `감자를 또 샀다. (가진 감자 ${e.potato}개 — 아무 데도 쓸 데가 없다)` };
}

// 7. 7일 넘게 안 들어왔다가 돌아오면 일행이 반긴다
export const ABSENT = 7 * 24 * 3600 * 1000;
export const longAway = (s, now = Date.now()) => s.savedAt && now - s.savedAt > ABSENT;

// 8. 윷에서 모가 세 번 내리 나오면 윷의 신
export function yutRoll(s, result) {
  const e = egg(s);
  e.mo = result === 'mo' ? (e.mo || 0) + 1 : 0;
  if (e.mo >= 3) { e.mo = 0; unlock(s, 'egg_yutgod'); return true; }
  return false;
}

// 9. 같은 소문을 연달아 사면 주모가 돈을 돌려준다 (화면에서 처리)

// 10. 휴대폰을 세게 흔들면 가끔 수레에서 짐 하나가 떨어진다
export function shakeDrop(s) {
  const keys = Object.keys(s.player.cargo).filter(g => s.player.cargo[g].q > 0);
  if (!keys.length || s.player.travel || Math.random() > 0.3) return null;
  const g = keys[Math.floor(Math.random() * keys.length)], it = s.player.cargo[g];
  it.q -= 1; if (it.here) it.here.q = Math.max(0, Math.min(it.here.q, it.q));
  if (it.q <= 0) delete s.player.cargo[g];
  return `수레가 덜컹! ${jo(GOODS[g].name, '이', '가')} 하나 굴러떨어졌다.`;
}
