// 의뢰(배달·서찰·토벌·납품)와 역사 연표 소식, 영웅 사연.
// 역사는 배경으로만 쓴다: 연표 소식은 시세와 나라 사이 관계에만 영향을 주고, 전쟁을 강제로 일으키지 않는다.
import { CITIES, GOODS, HUNTS, MATS, PRICE_MULT, DIFF, v1Lv, RANK_MERIT } from './data.js';
import { DAILY, BATTLE_HOOKS, log, dateOf, unitById, openBox, cartCap, tradePK } from './engine.js';
import { itemName } from './items.js';
import { path } from './economy.js';

export const QUEST_MAX = 3;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + ((c >= 0 && c % 28) ? a : b); };

const CLIENTS = ['포목점 주인', '약방 영감', '객주 행수', '관아 아전', '절의 스님', '선주', '과부 댁', '서원 유생', '역관', '대장장이'];

export function ensureQuests(s) {
  s.quests ??= { board: {}, boardDay: {}, active: [], done: 0, nextId: 1 };
  s.history ??= {};
  return s.quests;
}

// ---------- 의뢰판 ----------
// 주인공 레벨 (없으면 일행 최고 레벨)
export function heroLv(s) {
  const h = s.units.find(u => u.tid?.startsWith('hero_'));
  return h ? h.lv : Math.max(1, ...s.units.map(u => u.lv));
}
// 레벨에 맞는 사냥터: 적 레벨이 주인공 −12 ~ +3 사이, 가까운 곳을 더 자주. 없으면 감당할 수 있는 가장 센 곳
function pickHunt(s, from, lv) {
  const all = Object.keys(HUNTS);
  const ok = all.filter(h => HUNTS[h].lv0 <= lv + 3 && HUNTS[h].lv0 >= lv - 12 && (HUNTS[h].city === from || path(from, HUNTS[h].city)));
  if (ok.length) {
    const w = ok.map(h => 1 / (1 + (HUNTS[h].city === from ? 0 : path(from, HUNTS[h].city).days) / 4));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ok.length; i++) { r -= w[i]; if (r <= 0) return ok[i]; }
    return ok[ok.length - 1];
  }
  const low = all.filter(h => HUNTS[h].lv0 <= lv + 3).sort((a, b) => HUNTS[b].lv0 - HUNTS[a].lv0);
  return low[0] || all.sort((a, b) => HUNTS[a].lv0 - HUNTS[b].lv0)[0];
}
// 의뢰를 끝내러 가야 할 도시
export function questTarget(q) {
  return q.kind === 'hunt' ? HUNTS[q.hunt]?.city : q.kind === 'supply' ? q.from : q.to;
}
function makeOffer(s, from) {
  const Q = s.quests, id = Q.nextId++;
  const kinds = ['deliver', 'deliver', 'letter', 'supply'];
  if (Object.values(HUNTS).length) kinds.push('hunt', 'hunt');
  const kind = pick(kinds);
  // v0.32.1: 주인공 레벨에 맞춘 의뢰 — 낮을수록 가까운 곳, 토벌은 감당할 만한 사냥터
  const lv = v1Lv(heroLv(s)), far = lv < 10 ? 6 : lv < 20 ? 10 : lv < 35 ? 16 : 99;
  const reach = Object.keys(CITIES).filter(c => c !== from && path(from, c));
  let others = reach.filter(c => path(from, c).days <= far);
  if (others.length < 2) others = [...reach].sort((a, b) => path(from, a).days - path(from, b).days).slice(0, 3);
  const client = pick(CLIENTS);
  if (kind === 'deliver') {
    const to = pick(others), p = path(from, to);
    const goods = Object.keys(GOODS).filter(g => PRICE_MULT[to][g] >= 1);
    const g = pick(goods), pk = tradePK(s);
    // 대량 주문 (2026-12-14): 주인공 Lv15부터 배달의 절반은 수레 30~60%를 채우는 큰 주문. 그 도시 한 개 값의 1.4배(세금·값 내림 없음)
    if (heroLv(s) >= 15 && Math.random() < 0.5) {
      const q = Math.max(20, Math.round(cartCap(s) * (0.3 + Math.random() * 0.3)));
      return { id, kind, bulk: true, from, to, g, q, client: pick(['객주 행수', '선주', '관아 아전', '포목점 주인']), days: p.days * 2 + 10,
        reward: Math.round(GOODS[g].base * PRICE_MULT[to][g] * pk * q * 1.4 + 200 * p.days * pk), merit: ri(6, 10),
        title: `대량 주문: ${GOODS[g].name} ${q}개를 ${CITIES[to].name}로`, desc: `${CITIES[to].name}의 큰 상점이 ${GOODS[g].name} ${q}개를 한꺼번에 주문했다. 물건은 직접 마련해야 한다. 도착하면 세금 없이 시세보다 후하게 쳐 준다.` };
    }
    const q = ri(4, 12);
    return { id, kind, from, to, g, q, client, days: p.days * 2 + 8,
      reward: Math.round((GOODS[g].base * q * 1.15 + 70 * p.days) * pk), merit: ri(3, 6),
      title: `${GOODS[g].name} ${q}개를 ${CITIES[to].name}로`, desc: `${CITIES[to].name}에 있는 친척에게 ${GOODS[g].name} ${q}개를 보내 달라는 ${client}의 부탁. 물건은 직접 마련해야 한다. 도착하면 저절로 건넨다.` };
  }
  if (kind === 'letter') {
    const to = pick(others), p = path(from, to);
    return { id, kind, from, to, client, days: p.days + 6, reward: 120 * p.days + 300, merit: ri(2, 4),
      title: `${CITIES[to].name}에 서찰 전하기`, desc: `${client}의 서찰을 ${CITIES[to].name}까지 전한다. 도착하면 끝난다.` };
  }
  if (kind === 'supply') {
    const m = 'iron', n = ri(5, 12);
    return { id, kind, from, to: from, m, n, client, days: 40, reward: Math.round(MATS[m].price * n * 2.2), merit: ri(3, 5),
      title: `${MATS[m].name} ${n}개 납품`, desc: `${client}에게 ${MATS[m].name} ${n}개를 가져다준다. 대장간에서 사거나 사냥에서 모은다. 이 도시 주점에서 건넨다.` };
  }
  const h = pickHunt(s, from, lv), H = HUNTS[h], n = lv < 10 ? 2 : ri(2, 3);
  return { id, kind: 'hunt', from, to: H.city, hunt: h, n, prog: 0, client, days: 45, reward: 300 + H.lv0 * 90 * n, merit: ri(4, 8), mats: { iron: H.lv0 >= 10 ? 3 : 2 },
    title: `${H.name} ${H.den ? '도적' : '요괴·짐승'} ${n}번 토벌`, desc: `${H.name}(${CITIES[H.city].name} 근처)에서 사냥을 ${n}번 이기면 된다. 끝내면 바로 보상을 받는다.` };
}

export function board(s, c) {
  const Q = ensureQuests(s);
  if (!Q.board[c] || s.day - (Q.boardDay[c] ?? -99) >= 10) {
    Q.board[c] = Array.from({ length: 3 }, () => { const q = makeOffer(s, c); q.reward = Math.round(q.reward * DIFF.gold / 10) * 10; return q; });
    Q.boardDay[c] = s.day;
  }
  // 예전 의뢰판에 남은, 지금 레벨로는 너무 센 토벌은 새 의뢰로 바꾼다
  const lv = heroLv(s);
  Q.board[c] = Q.board[c].map(o => o.kind === 'hunt' && HUNTS[o.hunt] && HUNTS[o.hunt].lv0 > lv + 8 ? (() => { const q = makeOffer(s, c); q.reward = Math.round(q.reward * DIFF.gold / 10) * 10; return q; })() : o);
  return Q.board[c];
}

export function accept(s, id) {
  const Q = ensureQuests(s), c = s.player.city;
  if (Q.active.length >= QUEST_MAX) return `의뢰는 ${QUEST_MAX}개까지 맡을 수 있습니다`;
  const i = (Q.board[c] || []).findIndex(o => o.id === id);
  if (i < 0) return '이미 사라진 의뢰입니다';
  const o = Q.board[c].splice(i, 1)[0];
  o.deadline = s.day + o.days; o.faction = s.cities[c].owner;
  Q.active.push(o);
  const t = questTarget(o);
  if (t && t !== c) s.player.dest = t;   // 맡자마자 목적지까지 길 안내
  return null;
}

export function abandon(s, id) {
  const Q = ensureQuests(s);
  Q.active = Q.active.filter(q => q.id !== id);
}

function reward(s, q, notes) {
  s.player.gold += q.reward;
  s.player.merit[q.faction] = (s.player.merit[q.faction] || 0) + q.merit;
  if (q.mats) for (const [m, n] of Object.entries(q.mats)) s.player.mats[m] = (s.player.mats[m] || 0) + n;
  s.quests.done++;
  s.quests.active = s.quests.active.filter(x => x.id !== q.id);
  const text = `의뢰 완료: ${q.title} · ${q.reward.toLocaleString()}냥, 공적 +${q.merit}`;
  log(s, text); notes.push(text);
  if (Math.random() < 0.25) {   // 의뢰인이 덤으로 나무 상자 (v0.18)
    const o = {}; const it = openBox(s, 1, o, { src: '의뢰 덤' });
    notes.push(`의뢰인이 나무 상자를 덤으로 주었다: ${itemName(it)}${o.items?.[0]?.how === 'bag' ? '' : ' (분해됨)'}`);
  }
}

// 지금 할 수 있는 의뢰를 마친다. 끝낸 의뢰 문구 목록을 돌려준다.
export function autoComplete(s) {
  const Q = ensureQuests(s), notes = [], c = s.player.city;
  if (s.player.travel) return notes;
  for (const q of [...Q.active]) {
    if (q.kind === 'letter' && c === q.to) reward(s, q, notes);
    if (q.kind === 'deliver' && c === q.to && (s.player.cargo[q.g]?.q || 0) >= q.q) {
      const it = s.player.cargo[q.g]; it.q -= q.q; if (it.q <= 0) delete s.player.cargo[q.g];
      reward(s, q, notes);
    }
  }
  return notes;
}

export function canHandIn(s, q) { return q.kind === 'supply' && s.player.city === q.from && (s.player.mats[q.m] || 0) >= q.n; }
export function handIn(s, id) {
  const q = ensureQuests(s).active.find(x => x.id === id);
  if (!q || !canHandIn(s, q)) return '아직 건넬 수 없습니다';
  s.player.mats[q.m] -= q.n;
  const notes = []; reward(s, q, notes);
  return null;
}

export function progressText(s, q) {
  const left = Math.max(0, q.deadline - s.day);
  const st = q.kind === 'hunt' ? `${q.prog}/${q.n}번` : q.kind === 'supply' ? `${s.player.mats[q.m] || 0}/${q.n}개 보유` : q.kind === 'deliver' ? `${s.player.cargo[q.g]?.q || 0}/${q.q}개 실음` : `${CITIES[q.to].name}로`;
  return `${st} · ${left}일 남음`;
}

// 사냥에서 이기면 토벌 의뢰가 나아간다
BATTLE_HOOKS.push((s, ctx, won, out) => {
  if (!won || (ctx.kind !== 'hunt' && ctx.kind !== 'boss')) return;
  for (const q of [...ensureQuests(s).active]) {
    if (q.kind !== 'hunt' || q.hunt !== ctx.hunt) continue;
    q.prog++;
    if (q.prog >= q.n) { const notes = []; reward(s, q, notes); (out.notes ??= []).push(...notes); }
    else (out.notes ??= []).push(`토벌 의뢰 ${q.prog}/${q.n}`);
  }
});

// 기한 지난 의뢰 정리
DAILY.push(s => {
  const Q = ensureQuests(s);
  for (const q of Q.active.filter(x => s.day > x.deadline)) {
    log(s, `의뢰 실패: ${q.title}. 기한을 넘겼다.`);
    { const m = s.player.merit[q.faction] || 0, keep = RANK_MERIT.filter(x => x <= m).pop() || 0; s.player.merit[q.faction] = Math.max(keep, m - 2); }   // 기한을 넘겨도 오른 관직은 내려가지 않게
  }
  Q.active = Q.active.filter(x => s.day <= x.deadline);
});

// ---------- 역사 연표 소식 ----------
// at: [년, 월]. 시세 변화(ev)와 나라 사이 관계 변화(rel)만 준다.
export const HISTORY = [
  { id: 'ito1588', at: [1588, 7], text: '일본에서 칼사냥령이 내려졌다. 농민들이 내놓은 칼이 쏟아져 나온다', ev: { kyoto: { sword: 0.55 }, nagasaki: { sword: 0.6 } } },
  { id: 'jeong1589', at: [1589, 10], text: '조선에서 정여립의 난이 일어났다는 소식. 한양 관아가 어수선하다', ev: { hanyang: { paper: 1.5 } } },
  { id: 'odawara1590', at: [1590, 7], text: '일본의 오다와라성이 함락되어 히데요시가 천하를 손에 넣었다. 교토에 축하 잔치가 이어진다', ev: { kyoto: { silk: 1.6, porcelain: 1.5, tea: 1.4 } }, rel: [['joseon', 'japan', -8], ['ming', 'japan', -5]] },
  { id: 'envoy1590', at: [1590, 3], text: '조선 통신사가 일본으로 떠났다. 바다 건너의 속셈을 살피러 간다고 한다', rel: [['joseon', 'japan', 4]] },
  { id: 'envoy1591', at: [1591, 3], text: '통신사가 돌아왔으나 "왜가 쳐들어온다", "아니다"로 의견이 갈렸다는 소문', rel: [['joseon', 'japan', -12]] },
  { id: 'arms1591', at: [1591, 9], text: '일본 각지에서 화약과 쌀을 사들이고 배를 짓는다는 소문', ev: { nagasaki: { gunpowder: 1.8, rice: 1.4 }, kyoto: { gunpowder: 1.6 } }, rel: [['joseon', 'japan', -10]] },
  { id: 'wanli1596', at: [1596, 6], text: '명나라 조정이 광산세를 걷기 시작했다. 은이 귀해진다', ev: { beijing: { silver: 1.6 }, hangzhou: { silver: 1.5 } } },
  { id: 'nurhaci1599', at: [1599, 2], text: '건주의 누르하치가 여진 문자를 만들게 했다는 소식. 여진의 기세가 오른다', ev: { geonju: { fur: 0.7, paper: 1.6 } }, rel: [['jurchen', 'ming', -10]] },
  { id: 'seki1600', at: [1600, 9], text: '일본 세키가하라에서 동군과 서군이 맞붙었다. 칼과 화약 값이 출렁인다', ev: { kyoto: { sword: 1.7, gunpowder: 1.8 } } },
  { id: 'ricci1601', at: [1601, 1], text: '서양 신부 마테오 리치가 북경에 들어왔다. 자명종과 지도에 사람들이 몰린다', ev: { beijing: { spice: 1.4, silver: 1.2 } } },
  { id: 'manila1603', at: [1603, 10], text: '마닐라에서 화인 상인들과 에스파냐 사이에 큰 충돌이 있었다는 소식', ev: { luzon: { silk: 1.8, porcelain: 1.7 } } },
];
const dayOf = ([y, m]) => { const t = (y - dateOf(0).y) * 360 + (m - 1) * 30; return t - 60; };

DAILY.push(s => {
  ensureQuests(s);
  for (const h of HISTORY) {
    if (s.history[h.id] || s.day < dayOf(h.at)) continue;
    s.history[h.id] = s.day;
    log(s, `[연표] ${h.text}.`);
    for (const [c, goods] of Object.entries(h.ev || {})) s.events.push({ city: c, goods, start: s.day, end: s.day + 30, text: h.text, known: true });
    for (const [a, b, d] of h.rel || []) { const k = [a, b].sort().join('-'); s.relations[k] = (s.relations[k] ?? 0) + d; }
  }
});

// 이미 지나간 연표는 새 게임에서 조용히 넘긴다 (시작일 이전 사건)
export function skipPast(s) {
  ensureQuests(s);
  for (const h of HISTORY) if (dayOf(h.at) < 0) s.history[h.id] ??= -1;
}

// ---------- 영웅 사연 ----------
export const HERO_TALES = {
  baekun: '"구름은 머무는 데가 없지요." 산사에서 검을 익힌 떠돌이 검객이 술값 대신 칼을 빌려주겠다고 한다. 한 번 휘두르면 흰 구름이 갈라지듯 적이 흩어진다.',
  lan_xu: '"별자리를 보니 그대 상단에 재물운이 들었소." 강남을 떠돌던 도인이 부적 꾸러미를 메고 따라나섰다. 그가 칠성을 부르면 일행의 기운이 솟는다.',
  mumyo: '"이름은 버렸소. 남은 건 칼뿐이오." 주군을 잃은 검호가 조용히 술잔을 비운다. 말수는 적지만 그의 한 칼은 누구보다 깊다.',
  haedong: '어깨에 매를 얹은 여진 기수가 웃는다. "매가 먼저 길을 보고, 나는 그 뒤를 달린다." 초원 끝까지 내달려도 지치지 않는다.',
  nodo: '"바다에서 배운 봉술이라 파도처럼 끊이지 않지." 류큐의 봉술사가 노를 깎아 만든 봉을 빙글 돌린다.',
  forte: '남만 배에서 내린 포수장이 서툰 말로 인사한다. "대포, 무겁다. 하지만 맞으면, 다 끝." 그가 쏘는 대포 한 방에 적진이 흔들린다.',
};
export const LEGEND_TALES = {
  dokkaebi: '방망이를 둘러멘 도깨비 대장이 껄껄 웃는다. "씨름에 졌으니 약속은 지키지. 금 나와라 뚝딱은 못 해도, 네 앞길의 잡귀는 내가 쫓아 주마."',
  gumiho: '구미호가 꼬리를 접고 고개를 숙인다. "천 년을 채우지 못했으니, 남은 날은 그대 곁에서 사람의 셈법이나 배워 볼까요."',
  tengu: '텐구가 깃털 부채를 접는다. "산을 내려가는 것도 수행이겠지. 바람 길은 내가 읽어 주겠다."',
  sangun: '백두산의 산군이 낮게 으르렁거리다 등을 내민다. 짐승들은 그를 산의 임금이라 부른다. 이제 그 임금이 상단의 깃발을 따른다.',
};
export function taleFor(tid) { return HERO_TALES[tid] || LEGEND_TALES[tid] || null; }
export const unitTale = (s, uid) => { const u = unitById(s, uid); return u ? taleFor(u.tid) : null; };
export { josa };
