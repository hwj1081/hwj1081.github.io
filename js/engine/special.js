import { ADJ, REGIONS } from '../data/regions.js';
import { FACTIONS } from '../data/factions.js';
import { OFFICERS } from '../data/officers.js';
import { hostile } from './diplomacy.js';
import { ringActive } from './ring.js';

// ─── 세력 고유 명령 ────────────────────────────────────────────
// 세력마다 하나. 명령 키는 'special'이고, 쓰고 나면 cool개월 동안 그 세력 전체가 다시 쓸 수 없다.
// check(s, rid) → 막는 이유 | null,  run(s, rid) → 보고 줄,  ai(s, rid, thr) → AI가 쓸지

const cap = v => Math.max(0, Math.min(100, v));
const adjHostile = (s, rid, fid) => ADJ[rid].filter(n => s.regions[n].owner !== fid && s.regions[n].owner !== 'neutral' && hostile(s, fid, s.regions[n].owner));
const merge = (r, n, train) => { r.train = Math.round((r.train * r.troops + train * n) / (r.troops + n)); r.troops += n; };

// 병력 소집형: 금을 내고 훈련된 병사를 바로 얻는다
const muster = (n, train, extra) => ({
  check: (s, rid) => s.regions[rid].loyalty < 40 ? '민심이 40 이상이어야 합니다' : null,
  run: (s, rid) => { merge(s.regions[rid], n, train); extra?.(s, rid); return `병력 +${n.toLocaleString()} (훈련 ${train})`; },
  // 어둠의 세력은 전쟁을 준비하며 더 자주 소집한다
  ai: (s, rid, thr) => thr > s.regions[rid].troops * (FACTIONS[s.regions[rid].owner].side === 'shadow' ? 0.2 : 0.5)
    || (FACTIONS[s.regions[rid].owner].side === 'shadow' && thr > 0 && Math.random() < 0.3),
});

export const SPECIAL = {
  gondor: { name: '봉화', icon: '🔥', gold: 500, cool: 8, desc: '모든 내 거점 민심 +5, 훈련 +5',
    run: (s) => {
      for (const r of Object.values(s.regions)) if (r.owner === 'gondor') { r.loyalty = cap(r.loyalty + 5); r.train = cap(r.train + 5); }
      return '봉화가 산마루를 따라 타오릅니다. 곤도르 전역의 민심과 훈련 +5';
    },
    ai: (s, rid, thr) => thr > 0 && Math.random() < 0.2 },
  rohan: { name: '로히림 소집', icon: '🐎', gold: 600, cool: 4, desc: '이 거점에 기병 2,000 (훈련 60)', ...muster(2000, 60) },
  rivendell: { name: '요정의 치유', icon: '✨', gold: 300, cool: 4, desc: '이 거점 훈련 +10, 민심 +10',
    run: (s, rid) => { const r = s.regions[rid]; r.train = cap(r.train + 10); r.loyalty = cap(r.loyalty + 10); return '훈련 +10, 민심 +10'; },
    ai: (s, rid, thr) => thr > 0 && s.regions[rid].troops >= 1000 && s.regions[rid].train < 75 },
  lorien: { name: '갈라드리엘의 거울', icon: '🪞', gold: 300, cool: 4, desc: '이번 달 원정대 발각률 절반',
    check: s => ringActive(s) ? null : '반지 원정이 끝났습니다',
    run: s => { s.ring.mirror = s.turn; return '거울이 원정대의 길을 비추고 그림자를 흐립니다 (이번 달 발각률 절반)'; },
    ai: () => Math.random() < 0.3 },
  mirkwood: { name: '숲의 매복', icon: '🏹', gold: 300, cool: 4, desc: '이번 달 이 거점을 지킬 때 궁술·숲 효과',
    run: (s, rid) => { s.regions[rid].ambush = s.turn; return '요정 궁수들이 나무 위에 숨었습니다 (이번 달 방어 시 궁술·숲)'; },
    ai: (s, rid, thr) => thr > s.regions[rid].troops * 0.9 },
  erebor: { name: '미스릴 채굴', icon: '⛏️', gold: 0, cool: 6, desc: '산악 거점에서 금 +150 + 상업×3',
    check: (s, rid) => REGIONS[rid].terrain === 'mountain' ? null : '산악 거점에서만 할 수 있습니다',
    run: (s, rid) => { const g = 150 + s.regions[rid].comm * 3; s.factions.erebor.gold += g; return `금 +${g.toLocaleString()}`; },
    ai: () => true },
  shire: { name: '잔치', icon: '🍺', food: 1500, cool: 3, desc: '이 거점 민심 +15, 이곳 장수 충성 +5',
    run: (s, rid) => {
      const r = s.regions[rid]; r.loyalty = cap(r.loyalty + 15);
      for (const [id, o] of Object.entries(s.officers)) if (o.region === rid && o.status === 'serving' && o.faction === r.owner && !OFFICERS[id].fixed) o.loyalty = cap(o.loyalty + 5);
      return '생일 잔치가 열렸습니다. 민심 +15, 장수 충성 +5';
    },
    ai: (s, rid) => s.regions[rid].loyalty < 60 },
  mordor: { name: '어둠의 군세', icon: '👁️', gold: 500, cool: 3, desc: '오크 2,500 (훈련 45)', ...muster(2500, 45) },
  isengard: { name: '용광로', icon: '⚒️', gold: 400, cool: 3, desc: '우루크하이 1,500 (훈련 55), 이 거점 농업 −5',
    ...muster(1500, 55, (s, rid) => { s.regions[rid].agri = Math.max(0, s.regions[rid].agri - 5); }) },
  dolguldur: { name: '어둠의 주술', icon: '🕸️', gold: 300, cool: 3, desc: '이웃한 적 거점 민심 −10, 병력 −8%',
    check: (s, rid) => adjHostile(s, rid, s.regions[rid].owner).length ? null : '이웃한 적 거점이 없습니다',
    run: (s, rid) => {
      const ts = adjHostile(s, rid, s.regions[rid].owner);
      for (const t of ts) { const r = s.regions[t]; r.loyalty = cap(r.loyalty - 10); r.troops = Math.floor(r.troops * 0.92); }
      return `어둠이 ${ts.map(t => REGIONS[t].name).join(', ')}에 드리웁니다 (민심 −10, 병력 −8%)`;
    },
    ai: () => Math.random() < 0.7 },
  harad: { name: '무마킬', icon: '🐘', gold: 700, cool: 4, desc: '무마킬 부대 800 (훈련 85)', ...muster(800, 85) },
  rhun: { name: '전차 동원', icon: '🛞', gold: 500, cool: 3, desc: '전차병 1,500 (훈련 50)', ...muster(1500, 50) },
};

export const specialOf = fid => SPECIAL[fid] || null;
export const specialReady = (s, fid) => (s.special?.[fid] || 0) <= s.turn;
export const specialWait = (s, fid) => Math.max(0, (s.special?.[fid] || 0) - s.turn);

export function specialBlock(s, rid) {
  const fid = s.regions[rid].owner, sp = SPECIAL[fid], f = s.factions[fid];
  if (!sp) return '고유 명령이 없습니다';
  if (!specialReady(s, fid)) return `${specialWait(s, fid)}개월 뒤에 다시 쓸 수 있습니다`;
  if (sp.gold && f.gold < sp.gold) return '금이 부족합니다';
  if (sp.food && f.food < sp.food) return '군량이 부족합니다';
  return sp.check?.(s, rid) || null;
}

// 명령할 때 비용과 재사용 대기를 걸고, 취소하면 되돌린다
export function paySpecial(s, rid, sign = 1) {
  const fid = s.regions[rid].owner, sp = SPECIAL[fid], f = s.factions[fid];
  f.gold -= sign * (sp.gold || 0);
  f.food -= sign * (sp.food || 0);
  (s.special ||= {})[fid] = sign > 0 ? s.turn + sp.cool : s.turn;
}

export function runSpecial(s, rid) {
  const sp = SPECIAL[s.regions[rid].owner];
  return sp ? `${sp.icon} ${REGIONS[rid].name} ${sp.name}: ${sp.run(s, rid)}` : null;
}

export const FACTION_SPECIAL_NAME = fid => SPECIAL[fid] ? `${SPECIAL[fid].icon} ${SPECIAL[fid].name}` : '';
