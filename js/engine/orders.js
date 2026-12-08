import { REGIONS, ADJ } from '../data/regions.js';
import { FACTIONS } from '../data/factions.js';
import { resolveBattle } from './battle.js';

// 거점마다 한 달에 명령 하나. 비용과 병력은 명령할 때 차감하고, 효과는 턴 종료 때 적용한다.
export const COMMANDS = {
  agri:    { name: '농업 개발', icon: '🌾', gold: 200, desc: '농업 +4~7' },
  comm:    { name: '상업 개발', icon: '💰', gold: 200, desc: '상업 +4~7' },
  wall:    { name: '성벽 보수', icon: '🧱', gold: 300, desc: '성벽 +5~8' },
  relief:  { name: '시혜',     icon: '🍞', food: 2000, desc: '민심 +6~10' },
  train:   { name: '훈련',     icon: '🛡️', gold: 100, desc: '훈련도 +8~12' },
  recruit: { name: '징병',     icon: '🪖', dialog: true, desc: '병사 1명당 금 0.3' },
  move:    { name: '이동',     icon: '🚶', dialog: true, desc: '인접한 아군 거점으로' },
  attack:  { name: '출진',     icon: '⚔️', dialog: true, desc: '인접한 다른 세력 거점 공격' },
};
export const RECRUIT_COST = 0.3;
export const RECRUIT_MAX = 5000;
const NEW_TROOP_TRAIN = 20;

export function recruitMax(s, rid) {
  const r = s.regions[rid], f = s.factions[r.owner];
  return Math.max(0, Math.min(RECRUIT_MAX, Math.floor(f.gold / RECRUIT_COST / 100) * 100, r.loyalty * 100));
}

export function targets(s, rid, type) {
  const owner = s.regions[rid].owner;
  return ADJ[rid].filter(t => type === 'move' ? s.regions[t].owner === owner : s.regions[t].owner !== owner);
}

// 명령 가능 여부: 불가능하면 이유 문자열을 돌려준다.
export function blockReason(s, rid, type) {
  const r = s.regions[rid], f = s.factions[r.owner], c = COMMANDS[type];
  if (s.orders[rid]) return '이번 달 명령이 이미 있습니다';
  if (c.gold && f.gold < c.gold) return '금이 부족합니다';
  if (c.food && f.food < c.food) return '군량이 부족합니다';
  if ((type === 'agri' && r.agri >= 100) || (type === 'comm' && r.comm >= 100) ||
      (type === 'wall' && r.wall >= 100) || (type === 'relief' && r.loyalty >= 100) ||
      (type === 'train' && r.train >= 100)) return '이미 최대치입니다';
  if (type === 'train' && r.troops === 0) return '병력이 없습니다';
  if (type === 'recruit' && recruitMax(s, rid) < 100) return '금 또는 민심이 부족합니다';
  if ((type === 'move' || type === 'attack') && r.troops < 100) return '병력이 부족합니다';
  if ((type === 'move' || type === 'attack') && !targets(s, rid, type).length) return '대상 거점이 없습니다';
  return null;
}

export function issue(s, rid, type, target = null, amount = 0) {
  if (blockReason(s, rid, type)) return false;
  const r = s.regions[rid], f = s.factions[r.owner], c = COMMANDS[type];
  if (c.gold) f.gold -= c.gold;
  if (c.food) f.food -= c.food;
  if (type === 'recruit') f.gold -= Math.ceil(amount * RECRUIT_COST);
  if (type === 'move' || type === 'attack') {
    amount = Math.min(amount, r.troops);
    r.troops -= amount;
  }
  s.orders[rid] = { type, target, amount, train: r.train };
  return true;
}

export function cancel(s, rid) {
  const o = s.orders[rid];
  if (!o) return;
  const r = s.regions[rid], f = s.factions[r.owner], c = COMMANDS[o.type];
  if (c.gold) f.gold += c.gold;
  if (c.food) f.food += c.food;
  if (o.type === 'recruit') f.gold += Math.ceil(o.amount * RECRUIT_COST);
  if (o.type === 'move' || o.type === 'attack') r.troops += o.amount;
  delete s.orders[rid];
}

const grow = (v, base, max = 100) => Math.min(max, v + Math.max(1, Math.round((base + Math.random() * 3) * (1 - v / 150))));
const merge = (r, amt, train) => {
  if (amt <= 0) return;
  r.train = Math.round((r.train * r.troops + train * amt) / (r.troops + amt));
  r.troops += amt;
};
const fmt = n => n.toLocaleString();
const name = id => REGIONS[id].name;

// 거점을 빼앗긴 쪽의 남은 병력은 인접한 자기 거점으로 후퇴한다. 갈 곳이 없으면 흩어진다.
function retreat(s, from, owner, amt, train) {
  const to = ADJ[from].find(t => s.regions[t].owner === owner);
  if (to) merge(s.regions[to], amt, train);
  return to;
}

// 턴 종료 시 모든 명령을 실행하고, 플레이어와 관련된 보고 줄을 돌려준다.
export function executeOrders(s) {
  const lines = [];
  const entries = Object.entries(s.orders);

  // 1) 내정, 징병, 훈련
  for (const [rid, o] of entries) {
    const r = s.regions[rid];
    switch (o.type) {
      case 'agri': r.agri = grow(r.agri, 4); break;
      case 'comm': r.comm = grow(r.comm, 4); break;
      case 'wall': r.wall = grow(r.wall, 5); break;
      case 'relief': r.loyalty = grow(r.loyalty, 6); break;
      case 'train': r.train = grow(r.train, 8); break;
      case 'recruit':
        merge(r, o.amount, NEW_TROOP_TRAIN);
        r.loyalty = Math.max(0, r.loyalty - Math.ceil(o.amount / 500));
        break;
    }
  }
  // 2) 이동
  for (const [rid, o] of entries) {
    if (o.type !== 'move') continue;
    const src = s.regions[rid], dst = s.regions[o.target];
    if (dst.owner === src.owner) merge(dst, o.amount, o.train);
    else merge(src, o.amount, o.train);
  }
  // 3) 출진 (순서를 섞어 공정하게)
  const attacks = entries.filter(([, o]) => o.type === 'attack').sort(() => Math.random() - 0.5);
  for (const [rid, o] of attacks) {
    const src = s.regions[rid], dst = s.regions[o.target];
    const attacker = src.owner, defender = dst.owner;
    const involved = attacker === s.player || defender === s.player;
    const head = `⚔️ ${name(rid)} → ${name(o.target)}`;
    if (defender === attacker) { merge(dst, o.amount, o.train); continue; } // 이미 점령됨: 합류
    const res = resolveBattle({ atk: o.amount, atkTrain: o.train, def: dst.troops, defTrain: dst.train,
                                terrain: REGIONS[o.target].terrain, wall: dst.wall });
    dst.wall = res.wall;
    const loss = `(공격 -${fmt(res.atkLoss)} / 방어 -${fmt(res.defLoss)})`;
    if (res.win) {
      const fled = res.def > 0 && defender !== 'neutral' ? retreat(s, o.target, defender, res.def, dst.train) : null;
      dst.owner = attacker;
      dst.troops = 0; dst.train = 0;
      merge(dst, res.atk, o.train);
      dst.loyalty = 30;
      if (involved) lines.push(`${head}: ${attacker === s.player ? '승리! 점령했습니다' : '함락당했습니다'} ${loss}` +
        (fled ? ` · 패잔병 ${fmt(res.def)}명이 ${name(fled)}(으)로 후퇴` : ''));
    } else {
      dst.troops = res.def;
      if (src.owner === attacker) merge(src, res.atk, o.train);
      else retreat(s, rid, attacker, res.atk, o.train);
      if (involved) lines.push(`${head}: ${attacker === s.player ? '공략 실패, 퇴각' : '방어 성공'} ${loss}`);
    }
  }
  s.orders = {};

  // 4) 멸망 판정
  const alive = new Set(Object.values(s.regions).map(r => r.owner));
  for (const [id, f] of Object.entries(s.factions)) {
    if (f.alive && !alive.has(id)) {
      f.alive = false;
      lines.push(`💀 ${FACTIONS[id].name}이(가) 멸망했습니다!`);
    }
  }
  return lines;
}

export function orderLabel(o) {
  const c = COMMANDS[o.type];
  if (o.type === 'move' || o.type === 'attack') return `${c.icon} ${c.name} → ${name(o.target)} (${fmt(o.amount)})`;
  if (o.type === 'recruit') return `${c.icon} ${c.name} ${fmt(o.amount)}명`;
  return `${c.icon} ${c.name}`;
}
