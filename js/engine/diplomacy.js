import { FACTIONS } from '../data/factions.js';
import { ADJ, REGIONS } from '../data/regions.js';
import { OFFICERS } from '../data/officers.js';
import { factionOfficers, best, stat, debate } from './officers.js';
import { factionTotals } from './state.js';

// 세력 간 관계. 기본값: 같은 진영은 평화, 다른 진영은 전쟁. 중립 거점은 항상 공격 가능.
// s.relations['a|b'] = { state: war|peace|truce|alliance, until, aidReady }
export const REL = {
  war:      { name: '전쟁', icon: '⚔️' },
  peace:    { name: '평화', icon: '🕊️' },
  truce:    { name: '휴전', icon: '🤝' },
  alliance: { name: '동맹', icon: '🛡️' },
};
export const DIPLO_COST = 200;   // 사절 비용
const TRUCE_TURNS = 12;
const AID_COOLDOWN = 6;

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function relation(s, a, b) {
  if (a === b) return 'self';
  if (a === 'neutral' || b === 'neutral') return 'war';
  return s.relations[key(a, b)]?.state || (FACTIONS[a].side === FACTIONS[b].side ? 'peace' : 'war');
}
export const hostile = (s, a, b) => relation(s, a, b) === 'war';
export const canAttack = (s, a, b) => a !== b && !['truce', 'alliance'].includes(relation(s, a, b));

export function set(s, a, b, state, extra = {}) {
  s.relations[key(a, b)] = { ...(s.relations[key(a, b)] || {}), state, ...extra };
}

export function declareWar(s, a, b) { set(s, a, b, 'war', { until: null }); }

export function relInfo(s, a, b) { return s.relations[key(a, b)] || {}; }

// 사절로 나서는 장수: 플레이어 세력에서 매력이 가장 높은 장수
export function envoy(s, fid) { return best(factionOfficers(s, fid), 'cha'); }

const power = (s, f) => Math.max(1, factionTotals(s, f).troops);

// 제안 성공률 (UI에 미리 보여준다)
export function chance(s, me, them, action) {
  const rel = relation(s, me, them);
  const who = envoy(s, me);
  const cha = who ? (stat(who, 'cha') - 50) / 200 + (OFFICERS[who].skills.includes('설득') ? 0.1 : 0) : -0.1;
  const ratio = power(s, me) / power(s, them);
  const sameSide = FACTIONS[me].side === FACTIONS[them].side;
  let p = 0;
  if (action === 'alliance') {
    if (rel !== 'peace' || !sameSide) return 0;
    p = 0.35 + cha + Math.min(0.25, (ratio - 1) * 0.15);
  } else if (action === 'truce') {
    if (rel !== 'war') return 0;
    p = 0.15 + cha + Math.max(-0.1, Math.min(0.4, (ratio - 1) * 0.3));
    if (them === 'mordor') p *= 0.3; // 사우론은 좀처럼 협상하지 않는다
  } else if (action === 'aid') {
    if (rel !== 'alliance' || (relInfo(s, me, them).aidReady || 0) > s.turn || !aidSource(s, me, them)) return 0;
    p = 0.6 + cha;
  } else if (action === 'war') {
    return rel === 'war' ? 0 : 1;
  }
  return Math.max(0.05, Math.min(0.9, p));
}

// 원군을 보낼 동맹 거점과 받을 내 거점 (병력이 가장 많은 접경 거점)
export function aidSource(s, me, ally) {
  let bestPair = null;
  for (const [rid, r] of Object.entries(s.regions)) {
    if (r.owner !== ally || r.troops < 3000) continue;
    const to = ADJ[rid].find(t => s.regions[t].owner === me);
    if (to && (!bestPair || r.troops > s.regions[bestPair.from].troops)) bestPair = { from: rid, to };
  }
  return bestPair;
}

export const canAct = s => (s.diploTurn || 0) < s.turn;

// 외교 실행. 한 달에 한 번. 결과 메시지를 돌려준다.
export function propose(s, me, them, action) {
  const name = FACTIONS[them].name;
  if (!canAct(s)) return { ok: false, msg: '이번 달에는 이미 사절을 보냈습니다.' };
  if (action === 'war') {
    const was = relation(s, me, them);
    set(s, me, them, 'war', { until: null });
    s.diploTurn = s.turn;
    if (was === 'truce' || was === 'alliance') {
      // 맹약을 깨면 장수들의 신뢰가 떨어진다
      for (const id of factionOfficers(s, me)) if (!OFFICERS[id].fixed) s.officers[id].loyalty = Math.max(0, s.officers[id].loyalty - 5);
      return { ok: true, msg: `${name}과(와)의 맹약을 깨고 선전포고했습니다. 장수들의 충성이 떨어졌습니다.` };
    }
    return { ok: true, msg: `${name}에 선전포고했습니다.` };
  }
  const p = chance(s, me, them, action);
  if (p <= 0) return { ok: false, msg: '지금은 제안할 수 없습니다.' };
  if (s.factions[me].gold < DIPLO_COST) return { ok: false, msg: '사절 비용이 부족합니다.' };
  s.factions[me].gold -= DIPLO_COST;
  s.diploTurn = s.turn;
  // 설전: 사절과 상대 군주가 지력으로 맞선다
  const who = envoy(s, me), lord = s.factions[them].leader;
  const db = debate(who, s.officers[lord]?.status === 'serving' ? lord : null);
  const talk = who ? ` 🗣️ 설전 ${db.win ? '우세' : '열세'}: ${OFFICERS[who].name}${lord ? ` vs ${OFFICERS[lord].name}` : ''}` : '';
  const success = Math.random() < Math.max(0.02, Math.min(0.95, p + (who ? db.bonus : 0)));
  if (!success) return { ok: true, msg: `${name}이(가) 제안을 거절했습니다.${talk}` };
  const ok = r => ({ ...r, msg: r.msg + talk });
  if (action === 'alliance') { set(s, me, them, 'alliance'); return ok({ ok: true, msg: `${name}과(와) 동맹을 맺었습니다!` }); }
  if (action === 'truce') { set(s, me, them, 'truce', { until: s.turn + TRUCE_TURNS }); return ok({ ok: true, msg: `${name}과(와) ${TRUCE_TURNS}개월 휴전했습니다.` }); }
  if (action === 'aid') {
    const { from, to } = aidSource(s, me, them);
    const src = s.regions[from], dst = s.regions[to];
    const amt = Math.min(5000, Math.floor(src.troops * 0.25 / 100) * 100);
    src.troops -= amt;
    dst.train = Math.round((dst.train * dst.troops + src.train * amt) / (dst.troops + amt));
    dst.troops += amt;
    set(s, me, them, 'alliance', { aidReady: s.turn + AID_COOLDOWN });
    return ok({ ok: true, msg: `${name}이(가) ${REGIONS[from].name}에서 ${REGIONS[to].name}(으)로 원군 ${amt.toLocaleString()}명을 보냈습니다!` });
  }
  return { ok: false, msg: '' };
}

// 휴전 만료 처리 (매 턴)
export function tickRelations(s) {
  const lines = [];
  for (const [k, r] of Object.entries(s.relations)) {
    if (r.state === 'truce' && r.until <= s.turn + 1) { // 턴 번호가 올라가기 직전에 처리되므로 +1
      r.state = 'war';
      const [a, b] = k.split('|');
      if (a === s.player || b === s.player) lines.push(`⏳ ${FACTIONS[a === s.player ? b : a].name}과(와)의 휴전이 끝났습니다.`);
    }
  }
  return lines;
}
