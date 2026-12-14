// 갈림길 굴 (v0.24): 열 층짜리 굴. 층마다 문 두세 개 중 하나를 골라 내려간다.
// 戰 싸움 · 精 정예(세고 보상 두 배) · 寶 보물(가끔 매복) · 休 쉼터(체력 회복). 5층은 두목, 10층은 굴의 주인.
// 체력은 층을 넘어 이어진다. 지면 거기서 끝(돈은 잃지 않음). 하루에 한 번 들어가고, 나오면 하루가 지난다.
// 굴은 주마다 바뀐다: 도적·해적·짐승·요괴 — 그 무리의 약점 역할(자동 편성 「약점」)을 데려가면 쉽다.
import * as E from './engine.js';
import { ENEMIES, UNITS, shiftLv, toNewLv, MAX_LEVEL, v1Lv, fromV1 } from './data.js';

export const DUNGEON = { unlock: fromV1(20), floors: 10, chief: 5 };
export const THEMES = {
  thief:  { name: '산적 소굴', hanja: '賊窟', boss: 'den_mazeok', chief: 'bandit_chief', tale: '버려진 광산 깊은 곳에 산적들이 진을 쳤다.' },
  pirate: { name: '해적 동굴', hanja: '海窟', boss: 'den_nanhai', chief: 'pirate_chief', tale: '바닷물이 드나드는 동굴에 해적들이 보물을 숨겼다.' },
  beast:  { name: '맹수 굴',   hanja: '獸窟', boss: 'sangun', chief: 'tiger', tale: '산짐승이 사람을 피하지 않는다. 굴 끝에 산군이 산다.' },
  yokai:  { name: '요괴 굴',   hanja: '妖窟', boss: 'gumiho', chief: 'oni', tale: '밤마다 도깨비불이 새어 나오는 굴. 끝에서 여우가 웃는다.' },
};
const ORDER = ['yokai', 'thief', 'beast', 'pirate'];
const FIT = { yokai: 1.0, thief: 1.25, beast: 0.97, pirate: 1.2 };
const BOSS_FIT = { yokai: 0.85, thief: 0.85, beast: 0.75, pirate: 0.78 };
export const DOORS = {
  fight: { ic: '戰', name: '싸움', desc: '보통 적 무리' },
  elite: { ic: '精', name: '정예', desc: '센 적 · 보상 두 배' },
  chest: { ic: '寶', name: '보물', desc: '돈 상자 · 가끔 매복' },
  rest:  { ic: '休', name: '쉼터', desc: '일행 체력 35% 회복' },
  chief: { ic: '頭', name: '두목', desc: '두목과 졸개 · 쇠 상자' },
  boss:  { ic: '主', name: '굴의 주인', desc: '굴의 주인 · 금 상자' },
};

const weekOf = s => Math.floor(s.day / 7);
// 층마다 같은 문이 나오도록 (주차·층) 씨앗
const rng = (a, b) => { let x = ((a * 73856093) ^ (b * 19349663) ^ 0x9e3779b9) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

export function ensure(s) {
  const wk = weekOf(s);
  if (!s.dungeon || s.dungeon.week !== wk) s.dungeon = { week: wk, theme: ORDER[wk % ORDER.length], best: 0, cleared: false, lastDay: s.dungeon?.lastDay ?? -1, run: null, runs: s.dungeon?.runs || 0 };
  return s.dungeon;
}
export const heroLv = s => s.units.find(E.isHero)?.lv || 1;
export const isOpen = s => heroLv(s) >= DUNGEON.unlock;
export const theme = s => THEMES[ensure(s).theme];

// 층의 문들
export function doorsAt(s, floor) {
  const D = ensure(s);
  if (floor === DUNGEON.chief) return ['chief'];
  if (floor === DUNGEON.floors) return ['boss'];
  const R = rng(D.week + 7, floor), rest = ['elite', 'chest', 'rest'];
  const two = [];
  if (floor === 4 || floor === 9) two.push('rest');
  while (two.length < 2) { const k = rest[Math.floor(R() * rest.length)]; if (!two.includes(k)) two.push(k); }
  return ['fight', ...two];
}

// 적: 굴에 들어갈 때 정한 레벨(run.lv) 기준
const POOL = fam => Object.keys(ENEMIES).filter(k => ENEMIES[k].fam === fam && !ENEMIES[k].boss && !ENEMIES[k].chief && !ENEMIES[k].bounty);
export function foesFor(s, floor, kind) {
  const D = ensure(s), T = THEMES[D.theme], lv = D.run.lv, R = rng(D.week * 31 + floor, kind.length);
  const pool = POOL(D.theme), pk = () => pool[Math.floor(R() * pool.length)];
  // 세기: 층마다 조금씩 · 굴마다 맞춤(FIT) · 높은 레벨 보정(siege.js와 같은 식)
  const adj = Math.max(0.6, Math.min(1.05, 1 - 0.005 * (v1Lv(lv) - 30)));
  const m = (1 + 0.035 * floor) * (FIT[D.theme] || 1) * adj, L = d => Math.min(MAX_LEVEL + 5, shiftLv(lv, d));
  if (kind === 'boss') return [{ eid: T.boss, boss: true, lv: L(3), mult: BOSS_FIT[D.theme] * (FIT[D.theme] || 1) * adj * (UNITS[T.boss] ? 1 : Math.max(0.7, 1 - 0.005 * Math.max(0, lv - 40))) }, { eid: pk(), lv: L(1), mult: m }, { eid: pk(), lv: L(1), mult: m }];
  if (kind === 'chief') return [{ eid: T.chief, lv: L(2), mult: m * 1.25, hpm: 1.6 }, { eid: pk(), lv: L(0), mult: m }, { eid: pk(), lv: L(0), mult: m }];
  if (kind === 'elite') return [{ eid: pk(), lv: L(2), mult: m * 1.25 }, { eid: pk(), lv: L(2), mult: m * 1.25 }, { eid: pk(), lv: L(2), mult: m * 1.25 }];
  const n = floor >= 6 ? 4 : 3;
  return Array.from({ length: n }, () => ({ eid: pk(), lv: L(floor >= 6 ? 1 : 0), mult: m }));
}

export function canEnter(s) {
  const D = ensure(s);
  if (!isOpen(s)) return `주인공이 Lv${DUNGEON.unlock} 이상이어야 들어갈 수 있습니다`;
  if (D.run) return null;   // 하던 길 이어 가기
  if (D.lastDay === s.day) return '오늘은 이미 굴에 다녀왔다. 내일 다시';
  return null;
}
export function enter(s) {
  const D = ensure(s), err = canEnter(s); if (err) return err;
  if (!D.run) { D.run = { floor: 1, lv: Math.max(1, Math.round(E.avgLevel(s))), path: [], got: 0 }; D.lastDay = s.day; D.runs++; }
  return null;
}
export const partyHpPct = s => { const P = E.partyUnits(s); return P.reduce((t, u) => t + u.hp, 0) / Math.max(1, P.reduce((t, u) => t + E.unitStats(s, u).hp, 0)); };

// 싸움 없는 문: 보물·쉼터. 매복이면 'ambush'를 돌려준다 (부른 쪽이 싸움을 연다)
export function openDoor(s, kind) {
  const D = ensure(s), run = D.run, f = run.floor, lv = run.lv;
  if (kind === 'rest') {
    for (const u of E.partyUnits(s)) { const mx = E.unitStats(s, u).hp; u.hp = Math.min(mx, u.hp + Math.round(mx * 0.35)); }
    return { text: '샘물가에서 쉬었다. 일행 체력이 35% 돌아왔다.' };
  }
  if (kind === 'chest') {
    const R = rng(D.week * 13 + f, 3);
    if (R() < 0.3) return { ambush: true, text: '상자를 여는 순간 숨어 있던 무리가 덮쳤다!' };
    const g = Math.round(lv * 80 * (1 + f * 0.1)), out = {};
    s.player.gold += g; run.got += g;
    let txt = `상자에서 ${g.toLocaleString()}냥을 찾았다.`;
    if (R() < 0.3) { E.openBox(s, 1, out, { src: '굴의 보물 상자' }); txt += ' 장비도 하나 들어 있었다.'; }
    return { text: txt, items: out.items || [] };
  }
  return null;
}

// 한 층을 이기면 (BATTLE_HOOKS)
export function afterFight(s, ctx, win, out) {
  const D = ensure(s), run = D.run; if (!run) return;
  const notes = (out.notes ??= []);
  if (!win) { notes.push(`${run.floor}층에서 밀려났다. 굴 밖으로 나왔다. (이번 주 최고 ${D.best}층)`); end(s); return; }
  const f = run.floor, lv = run.lv, k = ctx.door, mul = k === 'elite' ? 2 : k === 'chief' ? 2.5 : k === 'boss' ? 4 : k === 'ambush' ? 1.5 : 1;
  const g = Math.round(lv * 40 * mul * (1 + f * 0.1));
  s.player.gold += g; out.gold += g; run.got += g;
  const mats = out.mats ??= {};
  const addM = (m, n) => { s.player.mats[m] = (s.player.mats[m] || 0) + n; mats[m] = (mats[m] || 0) + n; };
  if (k === 'elite') addM('spirit', 1);
  if (k === 'chief') { addM('spirit', 2); E.openBox(s, 2, out, { ilv: lv, src: '두목의 궤짝' }); }
  if (k === 'boss') {
    addM('spirit', 3); addM('star', 1); E.openBox(s, 3, out, { ilv: lv, src: '굴의 주인의 보물' });
    if (!D.cleared) { const b = lv * 600; s.player.gold += b; out.gold += b; run.got += b; notes.push(`이번 주 처음으로 굴 끝까지 갔다! 첫 정복 보상 ${b.toLocaleString()}냥.`); }
    D.cleared = true;
  }
  notes.push(`${f}층 돌파 · 굴 보상 ${g.toLocaleString()}냥`);
  D.best = Math.max(D.best, f);
  run.floor++;
  if (run.floor > DUNGEON.floors) { notes.push(`굴을 끝까지 정복했다. 이번에 모두 ${run.got.toLocaleString()}냥.`); end(s); }
}
export function end(s) { const D = ensure(s); if (!D.run) return; D.run = null; E.tick(s); }
E.BATTLE_HOOKS.push((s, ctx, win, out) => { if (ctx.kind === 'dungeon') afterFight(s, ctx, win, out); });
