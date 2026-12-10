// 여러 판에 걸친 기록 (ta-meta): 도감, 갤러리, 업적, 조언자 안내. DOM을 쓰지 않는다.
import { factionById } from '../data/factions.js';
import { TREASURES, AWAKEN, FALL } from '../data/items.js';

const KEY = 'ta-meta';
const blank = () => ({ officers: [], events: [], items: [], endings: [], ach: [], tips: [], tipsOff: false, runs: 0, wins: 0 });
let M = null;
export function meta(store = globalThis.localStorage) {
  if (M) return M;
  try { M = Object.assign(blank(), JSON.parse(store?.getItem(KEY)) || {}); } catch { M = blank(); }
  return M;
}
export function saveMeta(store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify(meta())); } catch { /* 저장 실패 */ } }
const add = (list, v) => { if (v && !list.includes(v)) { list.push(v); return true; } return false; };

// 업적 20개. check(st, m) 가 참이면 얻는다
export const ACHIEVEMENTS = [
  { id: 'first-win', name: '첫 승리', desc: '전투에서 처음으로 이긴다.', check: st => (st.stats?.wins || 0) >= 1 },
  { id: 'ten-wins', name: '백전노장', desc: '전투에서 열 번 이긴다.', check: st => (st.stats?.wins || 0) >= 10 },
  { id: 'cities-10', name: '열 개의 성', desc: '성 10곳을 다스린다.', check: st => owned(st) >= 10 },
  { id: 'cities-18', name: '대국', desc: '성 18곳을 다스린다.', check: st => owned(st) >= 18 },
  { id: 'recruit-5', name: '인재를 모으는 자', desc: '등용이나 설득으로 다섯 명을 맞아들인다.', check: st => (st.stats?.joined || 0) >= 5 },
  { id: 'legend', name: '전설과 함께', desc: '전설 등급 장수 셋을 거느린다.', check: (st, m, D) => Object.entries(st.officers).filter(([id, o]) => o.faction === st.player && D.officerById[id]?.rank === 'L').length >= 3 },
  { id: 'level-10', name: '정점', desc: '장수 한 명을 레벨 10으로 키운다.', check: st => Object.values(st.officers).some(o => o.faction === st.player && o.level >= 10) },
  { id: 'awaken', name: '각성', desc: '장수 한 명이 각성한다.', check: st => Object.values(st.officers).some(o => o.faction === st.player && o.aw) },
  { id: 'awaken-all', name: '아홉의 빛', desc: '여러 판에 걸쳐 각성 9종을 모두 본다.', check: (st, m) => Object.values(AWAKEN).every(a => m.events.includes('aw:' + a.key)) },
  { id: 'treasure-3', name: '보물 사냥꾼', desc: '보물 셋을 함께 가진다.', check: st => treasures(st) >= 3 },
  { id: 'treasure-all', name: '모든 보물', desc: '여러 판에 걸쳐 보물 15종을 모두 손에 넣는다.', check: (st, m) => Object.keys(TREASURES).every(k => m.items.includes(k)) },
  { id: 'alliance', name: '굳은 맹약', desc: '동맹 셋을 맺는다.', check: st => Object.entries(st.dip || {}).filter(([k, L]) => L.ally && k.split('|').includes(st.player)).length >= 3 },
  { id: 'marriage', name: '혼례', desc: '혼인으로 다른 왕가와 맺어진다.', check: st => Object.values(st.officers).some(o => o.faction === st.player && o.spouse) },
  { id: 'ring-destroyed', name: '운명의 산', desc: '반지가 파괴되는 것을 본다.', check: st => st.ring?.stage === 'destroyed' },
  { id: 'ring-held', name: '내 보물', desc: '절대반지를 손에 넣는다.', check: st => st.ring?.holder === st.player },
  { id: 'heir', name: '왕조', desc: '군주가 바뀌어도 나라가 이어진다.', check: st => (st.chronicle || []).some(c => c.title === '새 군주' && !c.world) },
  { id: 'lord-start', name: '이름 없는 자', desc: '신생 영주로 시작한다.', check: st => st.player === 'lord' },
  { id: 'win-any', name: '연대기의 끝', desc: '아무 승리 엔딩에 이른다.', check: (st, m) => m.wins > 0 },
  { id: 'win-hard', name: '어려운 길', desc: '어려움 난이도에서 승리 엔딩에 이른다.', check: st => st.difficulty === 'hard' && (st.endings || []).some(e => ['free-ring', 'free-war', 'shadow-ring', 'shadow-war', 'conqueror', 'lord-king'].includes(e)) },
  { id: 'endings-5', name: '여러 갈래의 이야기', desc: '여러 판에 걸쳐 엔딩 다섯을 본다.', check: (st, m) => m.endings.length >= 5 },
];
const owned = st => Object.values(st.cities).filter(c => c.owner === st.player).length;
const treasures = st => {
  const inv = st.factions[st.player]?.inv || [];
  const eq = Object.values(st.officers).filter(o => o.faction === st.player).flatMap(o => Object.values(o.eq || {}));
  return new Set([...inv, ...eq].filter(k => TREASURES[String(k).replace(/\+\d$/, '')])).size;
};

// 한 달이 끝날 때 기록을 모은다. 새로 얻은 업적 목록을 돌려준다
export function recordMeta(st, D) {
  const m = meta();
  for (const [id, o] of Object.entries(st.officers)) {
    if (id.startsWith('lord')) continue;
    if (o.faction === st.player || (o.status === 'captive' && o.heldBy === st.player) || (o.status === 'free' && !o.hidden)) add(m.officers, id);
  }
  for (const id of st.events?.seen || []) add(m.events, id);
  for (const [id, o] of Object.entries(st.officers)) if (o.faction === st.player && o.aw && AWAKEN[id]) add(m.events, 'aw:' + AWAKEN[id].key);
  for (const [id, o] of Object.entries(st.officers)) if (o.fall && FALL[id]) add(m.events, 'fall:' + FALL[id].key);
  const inv = st.factions[st.player]?.inv || [];
  for (const k of inv) if (TREASURES[String(k).replace(/\+\d$/, '')]) add(m.items, String(k).replace(/\+\d$/, ''));
  for (const o of Object.values(st.officers)) if (o.faction === st.player) for (const k of Object.values(o.eq || {})) if (TREASURES[String(k).replace(/\+\d$/, '')]) add(m.items, String(k).replace(/\+\d$/, ''));
  for (const e of st.endings || []) if (add(m.endings, e) && !['darkness', 'shadow-broken', 'fallen'].includes(e)) m.wins++;
  const got = [];
  for (const a of ACHIEVEMENTS) if (!m.ach.includes(a.id)) { try { if (a.check(st, m, D)) { m.ach.push(a.id); got.push(a); } } catch { /* 옛 저장 */ } }
  saveMeta();
  return got;
}
export const sideName = f => factionById[f]?.side;
