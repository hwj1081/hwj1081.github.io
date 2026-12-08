import { FACTIONS } from '../data/factions.js';
import { executeOrders, COMMANDS } from './orders.js';
import { monthlyLoyalty } from './officers.js';
import { runAI, delegateOrders } from './ai.js';
import { DIFFICULTY, snapshot } from './state.js';
import { tickRelations } from './diplomacy.js';
import { processRing, shadowTick, checkVictory } from './ring.js';
import { yearly } from './lifecycle.js';
import { runEvents, eventRegions } from './events.js';

export const HARVEST_MONTH = 9;
const GOLD_PER_COMM = 3;      // 상업 1당 월 금 수입
const FOOD_PER_AGRI = 150;    // 농업 1당 가을 수확량
const FOOD_PER_TROOP = 0.1;   // 병사 1명당 월 군량 소모
const STARVE_LOSS = 0.05;     // 군량 부족 시 병력 이탈 비율

// 한 달을 진행한다. 상태를 직접 변경하고 플레이어용 보고서를 돌려준다.
export function endTurn(s) {
  const del = delegateOrders(s);
  const delLine = Object.keys(del).length
    ? `🤖 위임 거점 ${Object.values(del).reduce((a, b) => a + b, 0)}곳: ${Object.entries(del).map(([k, n]) => `${COMMANDS[k].name} ${n}`).join(', ')}` : null;
  runAI(s);
  const owners0 = Object.fromEntries(Object.entries(s.regions).map(([k, r]) => [k, r.owner]));
  const battles = [];
  const orderLines = [...executeOrders(s, battles), ...processRing(s)];
  const harvest = s.month === HARVEST_MONTH;
  const inc = {};
  for (const id of Object.keys(FACTIONS)) inc[id] = { gold: 0, food: 0, upkeep: 0 };

  for (const r of Object.values(s.regions)) {
    const i = inc[r.owner];
    if (!i) continue; // 중립
    const eff = r.loyalty / 100 * (r.owner === s.player ? DIFFICULTY[s.difficulty || 'normal'].income : 1);
    i.gold += Math.round(r.comm * GOLD_PER_COMM * eff);
    if (harvest) i.food += Math.round(r.agri * FOOD_PER_AGRI * eff);
    i.upkeep += r.troops * FOOD_PER_TROOP * FACTIONS[r.owner].upkeep;
  }

  const starving = [];
  for (const [id, f] of Object.entries(s.factions)) {
    if (!f.alive) continue;
    const i = inc[id];
    i.upkeep = Math.round(i.upkeep);
    f.gold += i.gold;
    f.food += i.food - i.upkeep;
    if (f.food < 0) {
      f.food = 0;
      starving.push(id);
      for (const r of Object.values(s.regions)) {
        if (r.owner === id) r.troops = Math.floor(r.troops * (1 - STARVE_LOSS));
      }
    }
  }

  const me = inc[s.player];
  const title = `${s.year}년 ${s.month}월 보고`;
  const loyaltyLines = [...monthlyLoyalty(s), ...tickRelations(s), ...shadowTick(s)];
  const lines = [...(delLine ? [delLine] : []), ...orderLines, ...loyaltyLines, `💰 금 수입 +${me.gold.toLocaleString()}`];
  if (harvest) lines.push(`🌾 가을 수확 +${me.food.toLocaleString()}`);
  lines.push(`🍖 군량 소모 -${me.upkeep.toLocaleString()}`);
  if (starving.includes(s.player)) lines.push('⚠️ 군량이 바닥나 병사들이 흩어지고 있습니다!');
  for (const id of starving) {
    if (id !== s.player) lines.push(`📜 ${FACTIONS[id].name}의 군량이 바닥났다는 소문이 들립니다.`);
  }

  s.month++;
  if (s.month > 12) { s.month = 1; s.year++; }
  s.turn++;
  if (s.month === HARVEST_MONTH) lines.push('🍂 이번 달 말에 가을 수확이 있습니다.');
  // 새해: 노환, 후계자, 무명 장수 / 역사의 순간
  const yl = yearly(s);
  if (yl.length) lines.push(`🎆 ${s.year}년 새해`, ...yl);
  lines.unshift(...runEvents(s));

  (s.history ||= []).push(snapshot(s));
  const ended = checkVictory(s);
  if (ended) lines.push(`${ended.winner === 'free' ? '🌅' : '🌑'} ${ended.reason}`);

  s.log.unshift({ title, lines });
  s.log.length = Math.min(s.log.length, 30);
  // 주인이 바뀐 거점 (지도 효과용)
  const changes = Object.entries(s.regions).filter(([k, r]) => r.owner !== owners0[k]).map(([k, r]) => ({ rid: k, from: owners0[k], to: r.owner }));
  for (const rid of eventRegions()) if (!changes.some(c => c.rid === rid)) changes.push({ rid, event: true });
  return { title, lines, ended, battles, changes };
}
