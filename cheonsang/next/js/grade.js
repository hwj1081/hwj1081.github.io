// 상단 등급 (v0.20): 계정 전체의 성장. 재산·업적·용병·도감·탑·보스·관직을 합친 「상단 명성」으로 오른다.
// 저장에는 받은 등급(s.player.gradeGot)만 둔다. 명성은 늘 지금 상태에서 다시 센다.
import { assets, topRank, openBox } from './engine.js';
import { toOldLv, HUNTS } from './data.js';
import { floorLv } from './late.js';

export const GRADES = [
  // 새 시대: 레벨 200·탑 200층으로 명성이 더 쌓이므로 객주부터 문턱을 1.3배로
  { name: '봇짐장수', at: 0 }, { name: '보부상', at: 60 }, { name: '행상단', at: 150 }, { name: '객주', at: 780 },
  { name: '여각', at: 1430 }, { name: '도가', at: 2470 }, { name: '대행수', at: 3900 }, { name: '상단 대방', at: 6000 },
  { name: '천하 상단', at: 8850 }, { name: '천상', at: 12350 },
];
// 명성의 몫: 어디서 얼마나 왔는지 보여 줄 수 있게 나눠서 센다
export function fameParts(s) {
  const P = s.player, top = Math.max(1, ...s.units.map(u => u.lv));
  const cx = Object.values(s.codex || {}).reduce((t, m) => t + m + 1, 0) + Object.keys(s.collection || {}).length;
  return [
    ['재산', Math.floor(Math.sqrt(Math.max(0, assets(s)) / 100))],
    ['업적', Object.keys(P.ach || {}).length * 20],
    ['용병 레벨', Math.round(toOldLv(top) * 3)],
    ['도감', cx * 2],
    ['다녀간 도시', Object.keys(P.visited || {}).length * 5],
    ['보스', Object.keys(HUNTS).filter(h => s.hunts?.[h]?.beaten).reduce((t, h) => t + (HUNTS[h].field ? 4 : 12), 0)],
    ['시련의 탑', floorLv(s.tower?.best || 0) * 2],   // 2026-12-17 층 대신 그 층 레벨 (층 다시 배치 전과 같은 명성)
    ['관직', topRank(s) * 40],
    ['견문', (s.explore ? Object.keys(s.explore.seen || {}).length * 2 + Object.keys(s.explore.hid || {}).length * 6 + Object.keys(s.explore.nat || {}).length * 10 : 0)],
  ];
}
export const fame = s => fameParts(s).reduce((t, [, v]) => t + v, 0);
export function gradeOf(s) {
  const f = fame(s);
  let g = 0; while (g + 1 < GRADES.length && f >= GRADES[g + 1].at) g++;
  g = Math.max(g, s.player.gradeGot || 0);   // v0.32에 문턱이 높아져도 이미 받은 등급은 내려가지 않는다
  const nx = GRADES[g + 1];
  return { g, name: GRADES[g].name, fame: f, next: nx ? nx.at : null, nextName: nx?.name || null, pct: nx ? Math.max(0, Math.min(1, (f - GRADES[g].at) / (nx.at - GRADES[g].at))) : 1 };
}
// 새로 오른 등급마다 상자 하나 (1~3 나무, 4~6 쇠, 7~ 금). 처음 불러올 때는 지금 등급까지 조용히 맞춘다
export function gradeRewards(s) {
  const G = gradeOf(s), P = s.player;
  if (P.gradeGot == null) { P.gradeGot = G.g; return []; }
  const got = [];
  while (P.gradeGot < G.g) {
    P.gradeGot++;
    const out = {}, box = P.gradeGot >= 7 ? 3 : P.gradeGot >= 4 ? 2 : 1;
    openBox(s, box, out, { ilv: Math.max(...s.units.map(u => u.lv)), src: '상단 등급' });
    got.push({ g: P.gradeGot, name: GRADES[P.gradeGot].name, items: out.items || [] });
  }
  return got;
}
