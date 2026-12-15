// 장(章) 이야기 (v0.23): 봇짐장수에서 천상까지 여덟 장. 새 시대: 장마다 주인공 레벨 문턱(8·20·30·40·80·120·160)을 더해 1년에 맞춘다.
// 장마다 목표 3~4개(장사·싸움·사람). 다 이루면 「장 마치기」로 큰 보상을 받고, 다음 장이 짧은 대화로 열린다.
// 저장: s.story = { ch: 지금 장(0부터), at: 이 장이 열릴 때 센 수, done: 마친 장 수, seen: 여는 대화를 본 장 }
// 「몇 번 하기」 목표는 장이 열린 뒤부터 센다. 옛 저장은 처음 불러올 때 지금 상태로 이룬 장까지 조용히 넘긴다.
import * as E from './engine.js';
import { UNITS, HUNTS, RANKS, PRICE_MULT, CITIES, RANK_MERIT, RANK_REQ, FACTIONS } from './data.js';
import * as X from './explore.js';
import * as GR from './grade.js';
import * as Q from './quest.js';
import { route } from './economy.js';

const won = n => `${Math.round(n).toLocaleString()}냥`;
const GOAL = { assets: 300000, legends: 2 };   // extra.js의 천상의 길과 같은 값
// 센 일: buy·profit·arrive·hire·win은 engine이 s.storyEv에 센다. 의뢰는 s.quests.done
const evNow = (s, k) => k === 'quest' ? (s.quests?.done || 0) : (s.storyEv?.[k] || 0);
const ev = (s, k) => evNow(s, k) - (s.story.at[k] || 0);
const EVS = ['buy', 'profit', 'arrive', 'hire', 'win', 'quest'];
const snap = s => Object.fromEntries(EVS.map(k => [k, evNow(s, k)]));
const visited = s => Object.keys(s.player.visited || {}).length;
const bosses = s => Object.keys(HUNTS).filter(h => s.hunts?.[h]?.beaten).length;
const topRank = s => Math.max(0, ...Object.keys(RANKS).map(f => E.rankOf(s, f)));
// 전설 이상 용병: 전설까지 전직한 병종·신화·전설 요괴 (주인공 제외). 요괴가 매우 드물어져 요괴만 세면 이야기가 운에 막힌다
const legends = s => s.units.filter(u => !E.isHero(u) && (u.legend || u.mythic || UNITS[u.tid]?.rarity >= 4)).length;

// 첫 장사 길잡이: 지금 도시 특산품 중 이웃 도시에서 값 차이가 가장 큰 것과 그 도시 (첫 장사에서 손해 보지 않게)
export function firstTrade(s) {
  const c = s.player.city, M = PRICE_MULT[c] || {}; let best = null;
  const nb = E.neighbors(c), dmin = Math.min(...nb.map(n => n.days)), near = nb.filter(n => n.days <= dmin + 1);   // 첫 길은 가까운 이웃만
  for (const g in M) if (M[g] < 0.9) for (const n of near) { const r = (PRICE_MULT[n.to]?.[g] || 0) / M[g] - n.days * 0.01; if (!best || r > best.r) best = { g, to: n.to, r }; }
  return best;
}
// 의뢰 목표: 맡은 의뢰가 있으면 그 카드의 할 일(건네기·물건 사기·길 안내·사냥터)을, 없으면 「맡기」를 짚는다 (맡은 뒤 짚을 곳이 없어 막히던 것)
// 처음 맡을 의뢰는 돈이 들지 않는 서찰·토벌을 먼저 짚는다 (배달은 물건 값이 모자라 막히기 쉽다)
const questSel = s => {
  if (s.quests?.active?.length) return ['[data-act=q-hand]', '.needbox button', '[data-act=q-guide]', '[data-act=q-hunt]'].map(x => `.quest ${x}:not([disabled])`).join(', ');
  let offers = []; try { offers = Q.board(s, s.player.city); } catch (e) {}
  const here = s.player.city, far = o => { const t = Q.questTarget(o); return !t || t === here ? 0 : (route(here, t)?.days ?? 99); };
  const easy = offers.filter(o => o.kind === 'letter' || o.kind === 'hunt').map(o => ({ o, d: far(o) })).sort((a, b) => a.d - b.d);
  const near = easy.filter(x => x.d <= Math.max(6, easy[0]?.d ?? 0));   // 가까운 것만 (멀리 바다 건너 보내지 않게)
  return near.length ? near.map(x => `[data-act=q-take][data-id="${x.o.id}"]`).join(', ') : '[data-act=q-take]';
};
// 아직 안 가 본 이웃 도시를 짚는다 (가 본 곳만 오가며 「도시 N곳」이 멈추던 것). 이웃을 다 가 봤으면 이웃 모두
const newAdj = s => { const v = s.player.visited || {}, nb = E.neighbors(s.player.city).map(n => n.to).filter(c => !v[c]); return nb.length ? nb.map(c => `g.city.adj[data-c="${c}"]`).join(', ') : 'g.city.adj'; };
// 돈 모으기 목표: 실은 짐이 있으면 「모두 팔기」, 없으면 아는 시세로 가장 남는 물건을 짚는다 (짐이 없으면 짚을 곳이 없어 막히던 것)
function tradeSel(s) {
  if (E.cargoCount(s) > 0) return '[data-act=sell-all]';
  const c = s.player.city; let best = null;
  for (const g in PRICE_MULT[c] || {}) { const p = E.priceAt(s, c, g); if (!p) continue;
    for (const x in s.memory || {}) { if (x === c) continue; const q = s.memory[x]?.prices?.[g]; if (q && (!best || q / p > best.r)) best = { g, r: q / p }; } }
  return best && best.r > 1.15 ? `.good[data-g="${best.g}"]` : `.good:has(.tag.sp)`;
}
// 목표: t 할 일, ic 그림 글자, n 채울 수, v(s) 지금 수, cnt 「장이 열린 뒤 센 수」인지, go [탭, 작은 탭, 빛낼 곳]
const G = (ic, t, n, v, go, cnt, sub) => ({ ic, t, n, v, go, cnt: !!cnt, sub });
const assetsG = n => G('財', `자산 ${won(n)} 모으기`, n, s => E.assets(s), ['market', 'market', tradeSel]);
const visitG = n => G('路', `도시 ${n}곳 다녀오기`, n, visited, ['map', 'map', newAdj]);
// 사냥 목표: 일행 레벨에 맞는 사냥터를 짚는다 (도시의 첫 사냥터가 산채처럼 버거우면 계속 지던 것). 맞는 곳이 다른 도시면 그 도시를
// 갈 수 있는 길의 날수 (전쟁으로 봉쇄된 뱃길 등 막힌 길은 돌아가고, 못 가면 99). 막힌 항구 건너 사냥터를 계속 짚던 것 (2026-12-15 봇)
export function reach(s, x) {
  const c = s.player.city; if (x === c) return 0;
  const blocked = (a, b) => { const n = E.neighbors(a).find(y => y.to === b); return !!n && !!E.HOOK.route?.(s, { ...n, from: a, fee: 0 })?.blocked; };
  return route(c, x, blocked)?.days ?? 99;
}
export function fitHunt(s, f) {
  const lv0 = Math.max(1, ...E.partyUnits(s).map(u => u.lv)), fit = cap => Object.entries(HUNTS).filter(([, H]) => (!H.yokai && !H.polar || H.lv >= 100) && H.lv <= cap);   // Lv100부터는 깊은 골·극지도 (Lv146 위로는 이것뿐이라 후반이 늘 쉬운 곳만 짚던 것)
  // 연달아 지면(E.HUNT_EASE) 당분간 낮은 사냥터를 짚는다
  const ease = s.player.huntEase > 0 && fit(lv0 - E.HUNT_EASE.drop).length, lv = ease ? lv0 - E.HUNT_EASE.drop - 2 : lv0, ok = fit(lv + 2);
  if (!ok.length) return null;
  const top = Math.max(...ok.map(([, H]) => H.lv)), band = ok.filter(([, H]) => H.lv >= Math.min(top, lv) - 6);   // 너무 쉬운 곳은 빼고
  const M = new Map(), days = x => M.has(x) ? M.get(x) : (M.set(x, reach(s, x)), M.get(x)), band2 = band.filter(([, H]) => days(H.city) < 99);
  if (band2.length) band.splice(0, band.length, ...band2);
  // f: 관직 공적을 쌓을 나라 — 그 나라 땅의 맞는 사냥터가 있으면 거기로 (공적이 여러 나라로 흩어져 관직 2단계에서 100일 넘게 멈추던 것, 2026-12-15 봇)
  const own = f ? band.filter(([, H]) => s.cities[H.city]?.owner === f) : [];
  if (own.length) band.splice(0, band.length, ...own);
  const pick = band.map(e => [e, e[1].lv - days(e[1].city) * 1.5]).sort((a, b) => b[1] - a[1])[0][0];   // 가까운 곳을 더 친다 (먼 도시로 보내지 않게)
  return { h: pick[0], city: pick[1].city };
}
export function huntSel(s, nat) {
  const f = fitHunt(s, nat); if (!f) return '[data-act=hunt]';
  return f.city === s.player.city ? `[data-act=hunt][data-h="${f.h}"]` : `g.city[data-c="${f.city}"]`;
}
// 보스 목표: 아직 못 잡은 보스 가운데 가장 약한 곳 (가까울수록 더 친다).
// 일행 레벨에 맞는 사냥터의 보스는 30레벨쯤 위라, 그곳만 짚으면 3장 「보스 1마리」에서 Lv50 넘게 멈추던 것 (2026-12-15 봇)
export function bossHunt(s) {
  const M = new Map(), days = x => M.has(x) ? M.get(x) : (M.set(x, reach(s, x)), M.get(x));
  const L = Object.entries(HUNTS).filter(([h, H]) => !H.yokai && !H.polar && !s.hunts?.[h]?.beaten && days(H.city) < 99)
    .map(([h, H]) => ({ h, city: H.city, sc: H.bossLv + days(H.city) * 1.5 })).sort((a, b) => a.sc - b.sc);
  return L[0] || null;
}
function bossSel(s) {
  const f = bossHunt(s) || fitHunt(s); if (!f) return '[data-act=hunt]';
  return f.city === s.player.city ? `[data-act=boss][data-h="${f.h}"]:not([disabled]), [data-act=hunt][data-h="${f.h}"]` : `g.city[data-c="${f.city}"]`;
}
// 관직 목표의 「가기」: 관직·공적이 가장 높은 나라를 기준으로 지금 모자란 것을 짚는다 (늘 관아 「전투 임무」만 짚어 전쟁이 없으면 할 일이 없던 것)
// 공적이 모자라면 사냥, 견문 사건이 필요하면 그 나라 도시의 견문, 참전·공성이 필요하면 관아
export const rankNation = s => Object.keys(RANKS).map(f => ({ f, r: E.rankOf(s, f), m: s.player.merit[f] || 0 })).sort((a, b) => b.r - a.r || b.m - a.m)[0]?.f;
// 관직 목표 밑에 붙는 자세한 줄: 어느 나라 공적이 얼마 모자라고, 조건(사건·참전·공성)을 했는지, 공적을 버는 길 (2026-12-15)
export function rankSub(s) {
  const f = rankNation(s); if (!f) return '';
  const r = E.rankOf(s, f), need = RANK_MERIT[r + 1], q = RANK_REQ[r + 1], m = s.player.merit[f] || 0;
  if (need == null) return '';
  const parts = [`${FACTIONS[f]?.name || f} 공적 ${m.toLocaleString()}/${need.toLocaleString()}`];
  if (q) parts.push(`${q.text} ${E.hasMark(s, f, q.key) ? '✓' : '— 아직'}`);
  if (m < need) parts.push('공적: 그 나라 사냥터 승리 +1~10(높은 사냥터일수록), 산채 두령 +25, 우두머리 +10, 의뢰 +2~10');
  return parts.join(' · ');
}
export function rankGo(s) {
  const f = rankNation(s);
  if (!f) return ['office', 'office', '[data-act=mission]'];
  const r = E.rankOf(s, f), q = RANK_REQ[r + 1];
  if ((s.player.merit[f] || 0) < (RANK_MERIT[r + 1] ?? Infinity) || !q || E.hasMark(s, f, q.key)) return ['map', 'map', huntSel(s, f)];
  if (q.key === 'event') {
    const cs = Object.keys(CITIES).filter(c => CITIES[c].owner === f && X.EVENTS[c] && !X.eventState(s, c)?.done);
    const here = s.player.city;
    if (cs.includes(here)) return ['market', 'explore', '[data-act=ex-step]:not([disabled]), [data-act=ex-sight]:not([disabled])'];
    const to = cs.map(c => [c, reach(s, c)]).sort((a, b) => a[1] - b[1])[0]?.[0];
    if (to) return ['map', 'map', `g.city[data-c="${to}"]`];
  }
  // 참전·공성: 지금 도시 나라가 전쟁 중이면 관아로, 아니면 전쟁 중인 나라의 가까운 도시로 (중립국은 어느 전쟁이든 된다)
  const ok = w => w && !w.over && (FACTIONS[f]?.neutral || w.att === f || w.def === f);
  if (!ok(E.warOf(s, CITIES[s.player.city].owner) && s.wars.find(w => ok(w) && (w.att === CITIES[s.player.city].owner || w.def === CITIES[s.player.city].owner)))) {
    const sides = new Set(s.wars.filter(ok).flatMap(w => FACTIONS[f]?.neutral ? [w.att, w.def] : [f]));
    const to = Object.keys(CITIES).filter(c => sides.has(s.cities[c].owner)).map(c => [c, reach(s, c)]).filter(x => x[1] < 99).sort((a, b) => a[1] - b[1])[0]?.[0];
    if (to) return ['map', 'map', `g.city[data-c="${to}"]`];
  }
  return ['office', 'office', q.key === 'siege' ? '[data-act=siege]:not([disabled]), [data-act=mission], [data-act=join]' : '[data-act=join], [data-act=mission]'];
}
const heroLvG = n => G('級', `주인공 Lv${n}`, n, s => s.units.find(E.isHero)?.lv || 1, ['map', 'map', huntSel]);   // 새 시대: 장마다 레벨 문턱 (마지막 장은 신화 무렵)
const bossG = n => G('鬼', `사냥터 보스 ${n}마리 잡기`, n, bosses, ['map', 'map', bossSel]);

export const CHAPTERS = [
  { no: '一', title: '봇짐 하나', who: '허 행수',
    intro: ['봇짐 하나에 3천 냥이라. 나도 그렇게 시작했다네.', '싼 데서 사서 비싼 데서 파는 것, 장사는 그게 다야.', '내가 하나씩 짚어 주지. 「지금 할 일」의 「가기」를 누르게.'],
    goals: [
      G('買', '이 고장 특산품 사기', 1, s => ev(s, 'buy'), ['market', 'market', s => { const t = firstTrade(s); return t ? `.good[data-g="${t.g}"]` : '.good:has(.tag.sp)'; }], 1),
      G('路', '이웃 도시로 떠나기', 1, s => Math.max(0, visited(s) - 1), ['map', 'map', s => { const t = firstTrade(s); return t && (s.player.cargo?.[t.g]?.q || 0) > 0 ? `g.city.adj[data-c="${t.to}"]` : newAdj(s); }]),   // 출발 도시는 세지 않는다. 산 특산품을 가장 비싸게 받는 이웃을 짚는다
      G('賣', '이문 남기고 팔기', 1, s => ev(s, 'profit'), ['market', 'market', '[data-act=sell-all]'], 1),
      G('人', '주점에서 용병 고용하기', 1, s => ev(s, 'hire'), ['market', 'tavern', '[data-act=hire]'], 1),
    ],
    reward: { gold: 1000, box: 1 }, opens: '',
    outro: ['좋아, 이제 장사꾼 꼴이 나는군.', '길에는 도적과 요괴가 있다네. 다음은 칼을 쓸 줄 알아야 해.'] },
  { no: '二', title: '길 위의 칼', who: '허 행수',
    intro: ['장삿길은 곧 싸움길이지.', '사냥터에서 일행을 단련하고, 주점 의뢰로 이름을 알리게.'],
    goals: [
      heroLvG(8),
      G('戰', '사냥터에서 3번 이기기', 3, s => ev(s, 'win'), ['map', 'map', huntSel], 1),
      G('文', '주점 의뢰 1건 마치기', 1, s => ev(s, 'quest'), ['market', 'tavern', questSel], 1),
      visitG(4), assetsG(8000),
    ],
    reward: { gold: 2000, box: 1 }, opens: '',
    outro: ['칼끝이 제법 매서워졌군.', '산마다 주인이 있다네. 이제 그놈들을 잡을 차례야.'] },
  { no: '三', title: '산의 주인', who: '사냥꾼 막손',
    intro: ['허 행수가 보낸 상인이오? 저 산 꼭대기엔 진짜 주인이 산다오.', '사냥터를 끝까지 깨면 보스가 나오지. 일행을 셋은 채워 가시오.'],
    goals: [
      heroLvG(20),
      bossG(1),
      G('團', '일행 3명 꾸리기', 3, s => s.party.length, ['party', 'units', '[data-act=autoparty]']),
      G('文', '의뢰 3건 마치기', 3, s => ev(s, 'quest'), ['market', 'tavern', questSel], 1),
      assetsG(15000),
    ],
    reward: { gold: 3000, box: 2 }, opens: '',
    outro: ['허허, 보스를 잡다니! 소문이 장터마다 퍼지겠소.', '이름이 나면 관청에서도 찾는 법이지.'] },
  { no: '四', title: '객주의 깃발', who: '허 행수',
    intro: ['관청이 자네 이름을 알기 시작했어.', '나라 일을 도우면 관직을 주고, 관직이 있으면 세금이 깎이지.', '용병도 더 모으게. 상단은 사람이 재산이야.'],
    goals: [
      heroLvG(30),
      G('官', '어느 나라든 관직 1단계', 1, topRank, rankGo, false, rankSub),
      G('人', '용병 6명 거느리기', 6, s => s.units.length, ['market', 'tavern', '[data-act=hire]']),
      visitG(8), assetsG(30000),
    ],
    reward: { gold: 5000, box: 2 }, opens: '',
    outro: ['이제 어엿한 객주로군.', '떠돌기만 해서는 큰 상단이 못 되네. 뿌리를 내리게.'] },
  { no: '五', title: '내 땅, 내 집', who: '허 행수',
    intro: ['본거지를 세우면 객사·상회·훈련장을 올릴 수 있지.', '도시에 돈을 넣으면, 자네가 쉬는 동안에도 돈이 돈다네.'],
    goals: [
      heroLvG(40),
      G('家', '본거지 세우기', 1, s => s.base ? 1 : 0, ['market', 'house', '[data-act=base-build]']),
      G('投', '도시 투자', 1, s => Object.keys(s.invest || {}).length, ['market', 'house', '[data-act=invest]']),
      bossG(3),
      G('名', `상단 등급 「${GR.GRADES[3].name}」`, 3, s => GR.gradeOf(s).g, ['office', 'fame', '.card.grade']),
    ],
    reward: { gold: 10000, box: 2 }, opens: '',
    outro: ['집이 생기니 사람이 모이는군.', '헌데 요즘 국경이 시끄럽네. 전쟁은 장사꾼에게 위기이자 기회지.'] },
  { no: '六', title: '칼바람', who: '도원수 권 대감',
    intro: ['그대가 소문난 상단주인가. 나라에 일이 났소.', '무기와 화약을 실어 오고, 용병을 이끌고 싸움에 나서 주시오.', '공을 세우면 높은 관직으로 갚으리다.'],
    goals: [
      heroLvG(80),
      G('戈', '전쟁에 참전하기', 1, s => s.player.ach?.war ? 1 : 0, ['office', 'office', '[data-act=join]']),
      G('官', '관직 2단계 (견문 사건 해결 필요)', 2, topRank, rankGo, false, rankSub),
      visitG(12), assetsG(100000),
    ],
    reward: { gold: 20000, box: 3 }, opens: '대회전, 작전 회의',
    outro: ['그대 덕에 성을 지켰소. 이 은혜 잊지 않으리다.', '(허 행수) 이제 바다 건너까지 이름을 떨칠 때로군.'] },
  { no: '七', title: '바다 너머', who: '허 행수',
    intro: ['남쪽 바다엔 처음 보는 요괴와 보물이 가득하다네.', '용병을 전설로 키우고, 시련의 탑을 오르게. 천하가 자네를 볼 걸세.'],
    goals: [
      heroLvG(120),
      bossG(8),
      G('塔', '시련의 탑 100층', 100, s => s.tower?.best || 0, ['map', 'challenge', '[data-act=tower]']),
      G('龍', '전설 이상 용병 1명', 1, legends, ['party', 'units']),
      assetsG(200000),
    ],
    reward: { gold: 40000, box: 3 }, opens: '대요괴, 천상의 길',
    outro: ['자네 깃발이 남만까지 휘날리는군.', '이제 마지막이야. 천하가 자네를 「천상」이라 부르게 하게.'] },
  { no: '八', title: '천상(天商)', who: '허 행수',
    intro: ['돈, 관직, 그리고 전설.', '세 가지를 모두 쥐면 사람들은 자네를 천상이라 부를 걸세.'],
    goals: [
      heroLvG(160),
      assetsG(GOAL.assets),
      G('官', '어느 나라든 최고 관직', 4, topRank, rankGo, false, rankSub),
      G('龍', `전설 이상 용병 ${GOAL.legends}명`, GOAL.legends, legends, ['party', 'units']),
    ],
    reward: { gold: 100000, box: 3 }, opens: '',
    outro: ['봇짐 하나로 시작해 천하를 쥐었구먼.', '이제 이야기는 끝이지만, 장사는 끝이 없지. 마음 가는 대로 하게.'] },
];

export function ensure(s) {
  if (s.story) return s.story;
  s.story = { ch: 0, at: snap(s), done: 0, seen: -1 };
  // 옛 저장: 지금 상태로 이미 이룬 장은 조용히 넘긴다 (센 수 목표는 이룬 것으로 본다, 보상 없음)
  if (s.day > 1) {
    while (s.story.ch < CHAPTERS.length - 1 && CHAPTERS[s.story.ch].goals.every(g => g.cnt || g.v(s) >= g.n)) s.story.ch++;
    s.story.done = s.story.ch;
    s.story.seen = s.story.ch - 1;   // 지금 장의 여는 대화는 보여 준다
  }
  return s.story;
}

// 새 시대 · 기능 차례 열기: 마친 장 수(done)에 따라 연다. 핵심은 첫 주 안에 다 열린다
// (1장 마침 ≈ 첫날, 2장 Lv8 ≈ 1~2일, 3장 Lv20 ≈ 6일)
export const UNLOCK = { smith: 1, train: 1, challenge: 2, house: 2, order: 2, together: 3 };
export const UNLOCK_NAME = {
  smith: '대장간 — 장비 만들기·강화', train: '훈련소 — 대기 용병 맡기기',
  challenge: '도전 — 시련의 탑·전설 시험', house: '상관 — 본거지·도시 투자·도시 깃발', order: '구매 의뢰',
  together: '함께 — 이번 주 원정·함께 싸우기·대전',
};
export const isOpen = (s, k) => (ensure(s).done || 0) >= (UNLOCK[k] || 0);
export const openedAt = done => Object.keys(UNLOCK).filter(k => UNLOCK[k] === done);
// 잠긴 기능: 몇 장을 마쳐야 열리는지
export const lockText = k => `이야기 ${UNLOCK[k]}장 「${CHAPTERS[UNLOCK[k] - 1]?.title || ''}」까지 마치면 열린다`;

export function chapter(s) {
  const st = ensure(s);
  if (st.ch >= CHAPTERS.length) return null;
  const C = CHAPTERS[st.ch];
  const goals = C.goals.map(g => { const v = Math.max(0, g.v(s)), done = v >= g.n; return { ...g, go: typeof g.go === 'function' ? (done ? ['office', 'office', ''] : g.go(s)) : g.go, now: Math.min(v, g.n), done }; });
  return { i: st.ch, C, goals, ready: goals.every(g => g.done), left: goals.filter(g => !g.done).length };
}

// 장 마치기: 보상을 주고 다음 장을 연다
export function finish(s) {
  const ch = chapter(s);
  if (!ch?.ready) return null;
  const R = ch.C.reward, out = {};
  s.player.gold += R.gold;
  if (R.box) E.openBox(s, R.box, out, { src: `${ch.C.no}장 보상` });
  s.story.ch++; s.story.done = s.story.ch;
  s.story.at = snap(s);
  E.log(s, `[이야기] ${ch.C.no}장 「${ch.C.title}」을 마쳤다. 보상 ${won(R.gold)}.`);
  return { C: ch.C, gold: R.gold, items: out.items || [] };
}
