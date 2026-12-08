import { REGIONS, ADJ } from '../data/regions.js';
import { FACTIONS } from '../data/factions.js';
import { OFFICERS } from '../data/officers.js';
import { resolveBattle } from './battle.js';
import { relation, canAttack, declareWar } from './diplomacy.js';
import { addHunt, morale, onCapture, noteAttack } from './ring.js';
import { officersAt, battleMods, domesticMult, hireTargets, hireChance, join, onRegionFall, best, stat, duel, debate } from './officers.js';
import { kill } from './lifecycle.js';
import { SPECIAL, specialBlock, paySpecial, runSpecial } from './special.js';

// 거점마다 한 달에 명령 하나. 비용, 병력, 동행 장수는 명령할 때 빼두고 취소하면 돌려받는다.
// 효과는 턴 종료 때 적용하며, 담당 장수의 능력치가 효과를 좌우한다.
export const COMMANDS = {
  agri:    { name: '농업 개발', icon: '🌾', gold: 200, stat: 'int', desc: '농업 증가 (지력)' },
  comm:    { name: '상업 개발', icon: '💰', gold: 200, stat: 'int', desc: '상업 증가 (지력)' },
  wall:    { name: '성벽 보수', icon: '🧱', gold: 300, stat: 'lead', desc: '성벽 증가 (통솔)' },
  relief:  { name: '시혜',     icon: '🍞', food: 2000, stat: 'cha', desc: '민심 증가 (매력)' },
  train:   { name: '훈련',     icon: '🛡️', gold: 100, stat: 'lead', desc: '훈련도 증가 (통솔)' },
  recruit: { name: '징병',     icon: '🪖', dialog: true, desc: '병사 1명당 금 0.3' },
  search:  { name: '탐색',     icon: '🔍', gold: 50, officer: true, stat: 'int', desc: '숨은 인재와 재물 찾기 (지력)' },
  hire:    { name: '등용',     icon: '🤝', dialog: true, officer: true, desc: '재야 장수·포로 등용 (매력)' },
  reward:  { name: '포상',     icon: '🎁', gold: 300, officer: true, desc: '이 거점 장수 충성 +8~12' },
  hunt:    { name: '반지 수색', icon: '👁️', gold: 100, officer: true, side: 'shadow', desc: '주변 2걸음 안의 원정대 발각률 증가 (나즈굴이면 2배)' },
  move:    { name: '이동',     icon: '🚶', dialog: true, desc: '인접한 아군 거점으로' },
  attack:  { name: '출진',     icon: '⚔️', dialog: true, desc: '인접한 다른 세력 거점 공격' },
  special: { name: '고유 명령', icon: '⭐', desc: '세력마다 다른 특별 명령 (special.js)' },
};
export const RECRUIT_COST = 0.3;
export const RECRUIT_MAX = 5000;
export const MAX_ESCORT = 3;  // 출진 동행 장수 상한
const NEW_TROOP_TRAIN = 20;

export function recruitMax(s, rid) {
  const r = s.regions[rid], f = s.factions[r.owner];
  return Math.max(0, Math.min(RECRUIT_MAX, Math.floor(f.gold / RECRUIT_COST / 100) * 100, r.loyalty * 100));
}

export function targets(s, rid, type) {
  const owner = s.regions[rid].owner;
  return ADJ[rid].filter(t => type === 'move' ? s.regions[t].owner === owner : canAttack(s, owner, s.regions[t].owner));
}

// 명령 가능 여부: 불가능하면 이유 문자열을 돌려준다.
export function blockReason(s, rid, type) {
  const r = s.regions[rid], f = s.factions[r.owner], c = COMMANDS[type];
  const here = officersAt(s, rid, 'serving', r.owner);
  if (s.orders[rid]) return '이번 달 명령이 이미 있습니다';
  if (type === 'special') return specialBlock(s, rid);
  if (c.side && FACTIONS[r.owner].side !== c.side) return '어둠의 세력만 쓸 수 있습니다';
  if (c.officer && !here.length) return '장수가 없습니다';
  if (c.gold && f.gold < c.gold) return '금이 부족합니다';
  if (c.food && f.food < c.food) return '군량이 부족합니다';
  if ((type === 'agri' && r.agri >= 100) || (type === 'comm' && r.comm >= 100) ||
      (type === 'wall' && r.wall >= 100) || (type === 'relief' && r.loyalty >= 100) ||
      (type === 'train' && r.train >= 100)) return '이미 최대치입니다';
  if (type === 'train' && r.troops === 0) return '병력이 없습니다';
  if (type === 'recruit' && recruitMax(s, rid) < 100) return '금 또는 민심이 부족합니다';
  if (type === 'hire' && !hireTargets(s, rid, r.owner).length) return '등용할 인재가 없습니다';
  if (type === 'move' && r.troops < 100 && !here.length) return '보낼 병력이나 장수가 없습니다';
  if (type === 'attack' && r.troops < 100) return '병력이 부족합니다';
  if ((type === 'move' || type === 'attack') && !targets(s, rid, type).length) return '대상 거점이 없습니다';
  return null;
}

// officers: 이동·출진에 동행할 장수 id 목록. 등용은 target에 장수 id.
export function issue(s, rid, type, target = null, amount = 0, officers = []) {
  if (blockReason(s, rid, type)) return false;
  const r = s.regions[rid], f = s.factions[r.owner], c = COMMANDS[type];
  if (c.gold) f.gold -= c.gold;
  if (c.food) f.food -= c.food;
  if (type === 'recruit') f.gold -= Math.ceil(amount * RECRUIT_COST);
  if (type === 'special') paySpecial(s, rid);
  if (type === 'move' || type === 'attack') {
    amount = Math.min(amount, r.troops);
    r.troops -= amount;
    officers = officers.filter(id => s.officers[id].region === rid && s.officers[id].status === 'serving').slice(0, type === 'attack' ? MAX_ESCORT : 99);
    for (const id of officers) s.officers[id].status = 'army';
  } else officers = [];
  s.orders[rid] = { type, faction: r.owner, target, amount, train: r.train, officers };
  return true;
}

export function cancel(s, rid) {
  const o = s.orders[rid];
  if (!o) return;
  const r = s.regions[rid], f = s.factions[r.owner], c = COMMANDS[o.type];
  if (c.gold) f.gold += c.gold;
  if (c.food) f.food += c.food;
  if (o.type === 'recruit') f.gold += Math.ceil(o.amount * RECRUIT_COST);
  if (o.type === 'special') paySpecial(s, rid, -1);
  if (o.type === 'move' || o.type === 'attack') r.troops += o.amount;
  for (const id of o.officers || []) s.officers[id].status = 'serving';
  delete s.orders[rid];
}

const grow = (v, base, mult = 1, max = 100) =>
  Math.min(max, v + Math.max(1, Math.round((base + Math.random() * 3) * mult * (1 - v / 150))));
const merge = (r, amt, train) => {
  if (amt <= 0) return;
  r.train = Math.round((r.train * r.troops + train * amt) / (r.troops + amt));
  r.troops += amt;
};
const fmt = n => n.toLocaleString();
const name = id => REGIONS[id].name;
const oname = id => OFFICERS[id].name;
const place = (s, ids, rid) => { for (const id of ids) Object.assign(s.officers[id], { region: rid, status: 'serving' }); };

const ambushed = (s, r, m) => { if (r.ambush === s.turn) m.skills = new Set([...m.skills, '궁술', '숲']); return m; };

// 거점을 빼앗긴 쪽의 남은 병력은 인접한 자기 거점으로 후퇴한다. 갈 곳이 없으면 흩어진다.
function retreat(s, from, owner, amt, train) {
  const to = ADJ[from].find(t => s.regions[t].owner === owner);
  if (to) merge(s.regions[to], amt, train);
  return to;
}

function domestic(s, rid, o, lines, rumors = []) {
  const r = s.regions[rid], owner = r.owner, mine = owner === s.player;
  const c = COMMANDS[o.type];
  const d = c.stat ? domesticMult(s, rid, c.stat, o.type === 'wall' ? '축성' : null) : { mult: 1 };
  switch (o.type) {
    case 'agri': r.agri = grow(r.agri, 4, d.mult); break;
    case 'comm': r.comm = grow(r.comm, 4, d.mult); break;
    case 'wall': r.wall = grow(r.wall, 5, d.mult); break;
    case 'relief': r.loyalty = grow(r.loyalty, 6, d.mult); break;
    case 'train': r.train = grow(r.train, 8, d.mult); break;
    case 'recruit': {
      const who = best(officersAt(s, rid), 'cha');
      merge(r, o.amount, NEW_TROOP_TRAIN);
      r.loyalty = Math.max(0, r.loyalty - Math.ceil(o.amount / (who && stat(who, 'cha') >= 70 ? 1000 : 500)));
      break;
    }
    case 'reward':
      for (const id of officersAt(s, rid, 'serving', owner)) {
        s.officers[id].loyalty = Math.min(100, s.officers[id].loyalty + 8 + Math.floor(Math.random() * 5));
      }
      if (mine) lines.push(`🎁 ${name(rid)}의 장수들에게 포상을 내렸습니다`);
      break;
    case 'special': {
      if (owner !== o.faction) break;
      const l = runSpecial(s, rid);
      if (!l) break;
      if (mine) lines.push(l);
      else if (FACTIONS[owner].side !== FACTIONS[s.player].side && rumors.length < 3) rumors.push(`📯 ${FACTIONS[owner].name}의 ${l.replace(/^\S+ /, '')}`);
      break;
    }
    case 'hunt':
      addHunt(s, rid, officersAt(s, rid, 'serving', owner).some(id => OFFICERS[id].race === '나즈굴'));
      break;
    case 'search': {
      if (!d.who) break;
      const hidden = officersAt(s, rid, 'hidden');
      const p = 0.3 + stat(d.who, 'int') / 200 + (OFFICERS[d.who].skills.includes('은신') ? 0.2 : 0);
      if (hidden.length && Math.random() < p) {
        const id = hidden[Math.floor(Math.random() * hidden.length)];
        s.officers[id].status = 'free';
        if (mine) lines.push(`🔍 ${name(rid)}에서 ${oname(d.who)}이(가) 재야의 인재 ${oname(id)}을(를) 찾았습니다!`);
      } else {
        const g = 50 + Math.floor(Math.random() * 200 * d.mult);
        s.factions[owner].gold += g;
        if (mine) lines.push(`🔍 ${name(rid)} 탐색: 인재는 없었지만 금 ${g}을(를) 얻었습니다`);
      }
      break;
    }
    case 'hire': {
      const t = o.target, st = s.officers[t];
      if (!st || st.region !== rid || !(st.status === 'free' || (st.status === 'captive' && st.faction === owner))) break;
      const base = hireChance(s, rid, t);
      // 설전: 등용하는 장수와 대상이 지력으로 겨룬다
      const who = best(officersAt(s, rid), 'cha');
      const db = debate(who, t);
      const p = base > 0 ? Math.max(0, Math.min(0.95, base + db.bonus)) : 0;
      const talk = who && base > 0 ? ` 🗣️ 설전 ${db.win ? '우세' : '열세'}` : '';
      if (Math.random() < p) {
        join(s, t, owner, rid);
        if (mine) lines.push(`🤝 ${oname(t)}이(가) 우리 세력에 합류했습니다!${talk}`);
      } else {
        if (st.status === 'free') st.loyalty = Math.max(0, st.loyalty - 5); // 거절당할수록 마음이 굳는다
        if (mine) lines.push(`🤝 ${oname(t)}이(가) 등용을 거절했습니다 (성공률 ${Math.round(p * 100)}%)${talk}`);
      }
      break;
    }
  }
}

// 턴 종료 시 모든 명령을 실행하고, 플레이어와 관련된 보고 줄을 돌려준다.
// battles: 플레이어가 관련된 전투 기록을 담을 배열 (전투 연출용, 저장하지 않는다)
export function executeOrders(s, battles = []) {
  const lines = [], rumors = [];
  const entries = Object.entries(s.orders);

  // 1) 내정, 징병, 훈련, 인사
  for (const [rid, o] of entries) if (o.type !== 'move' && o.type !== 'attack') domestic(s, rid, o, lines, rumors);
  // 2) 이동
  for (const [rid, o] of entries) {
    if (o.type !== 'move') continue;
    const to = s.regions[o.target].owner === o.faction ? o.target : rid;
    merge(s.regions[to], o.amount, o.train);
    place(s, o.officers, to);
  }
  // 3) 출진 (순서를 섞어 공정하게)
  const attacks = entries.filter(([, o]) => o.type === 'attack').sort(() => Math.random() - 0.5);
  for (const [rid, o] of attacks) {
    const src = s.regions[rid], dst = s.regions[o.target];
    const attacker = o.faction;
    const defender = dst.owner;
    const involved = attacker === s.player || defender === s.player;
    const atkMods = battleMods(o.officers);
    const defIds = officersAt(s, o.target, 'serving', defender);
    const defMods = battleMods(defIds);
    if (dst.ambush === s.turn) defMods.skills = new Set([...defMods.skills, '궁술', '숲']); // 숲의 매복
    const chief = atkMods.chief ? ` [${oname(atkMods.chief)}]` : '';
    const head = `⚔️ ${name(rid)} → ${name(o.target)}${chief}`;
    if (defender === attacker) { merge(dst, o.amount, o.train); place(s, o.officers, o.target); continue; }
    if (!canAttack(s, attacker, defender)) {
      // 그 사이 휴전·동맹이 맺어졌으면 출진을 취소하고 돌아온다
      const home = src.owner === attacker ? rid : retreat(s, rid, attacker, 0, 0);
      if (home) { merge(s.regions[home], o.amount, o.train); place(s, o.officers, home); }
      continue;
    }
    if (relation(s, attacker, defender) === 'peace') {
      declareWar(s, attacker, defender);
      if (involved) lines.push(`📣 ${FACTIONS[attacker].name}이(가) ${FACTIONS[defender].name}에 선전포고!`);
    }
    noteAttack(s, attacker, defender);
    // 일기토: 양쪽 장수가 맞서면 벌어질 수 있다
    let atkMorale = morale(s, attacker), defMorale = morale(s, defender), duelLine = '';
    const du = duel(o.officers, defIds);
    if (du) {
      atkMorale *= du.atkWon ? 1.15 : 0.9; defMorale *= du.atkWon ? 0.9 : 1.15;
      duelLine = `🗡️ 일기토! ${oname(du.a)} vs ${oname(du.d)} → ${oname(du.winner)} 승리 (${du.score})`;
      const extra = [];
      if (du.killed) {
        kill(s, du.loser, extra, '일기토에서 전사했습니다');
        o.officers = o.officers.filter(id => id !== du.loser);
        duelLine += ` · ${oname(du.loser)} 전사`;
      }
      if (involved) lines.push(duelLine, ...extra.filter(l => !l.startsWith('🕯️')));
      else if (du.killed && rumors.length < 8) rumors.push(`📯 ${oname(du.loser)}이(가) 일기토에서 ${oname(du.winner)}에게 쓰러졌다고 합니다`);
    }
    const def0 = dst.troops, wall0 = dst.wall;
    const defChief = battleMods(officersAt(s, o.target, 'serving', defender)).chief;
    const res = resolveBattle({ atk: o.amount, atkTrain: o.train, def: dst.troops, defTrain: dst.train,
                                terrain: REGIONS[o.target].terrain, wall: dst.wall,
                                atkMods: battleMods(o.officers), defMods: ambushed(s, dst, battleMods(officersAt(s, o.target, 'serving', defender))),
                                atkMorale, defMorale });
    dst.wall = res.wall;
    if (involved) battles.push({ from: rid, to: o.target, attacker, defender, atk0: o.amount, def0, wall0, wall: res.wall,
      atkChief: battleMods(o.officers).chief, defChief, rounds: res.rounds, win: res.win, duel: du || null, mine: attacker === s.player });
    const loss = `(공격 -${fmt(res.atkLoss)} / 방어 -${fmt(res.defLoss)})`;
    const ploy = res.ploys.length ? ` 🔥계략 ${res.ploys.filter(p => p === 'atk').length}:${res.ploys.filter(p => p === 'def').length}` : '';
    if (res.win) {
      const fled = defender !== 'neutral' ? (res.def > 0 || defIds.length ? retreat(s, o.target, defender, res.def, dst.train) : null) : null;
      const caught = defender !== 'neutral' ? onRegionFall(s, o.target, defender, attacker, fled) : [];
      onCapture(s, attacker, defender, o.target);
      dst.owner = attacker;
      dst.troops = 0; dst.train = 0;
      merge(dst, res.atk, o.train);
      place(s, o.officers, o.target);
      dst.loyalty = 30;
      if (involved) {
        lines.push(`${head}: ${attacker === s.player ? '승리! 점령했습니다' : '함락당했습니다'} ${loss}${ploy}` +
          (fled && res.def > 0 ? ` · 패잔병 ${fmt(res.def)}명이 ${name(fled)}(으)로 후퇴` : ''));
        lines.push(...caught);
      } else if (rumors.length < 8) {
        rumors.push(`📯 ${FACTIONS[attacker].name}이(가) ${defender === 'neutral' ? '' : FACTIONS[defender].name + '의 '}${name(o.target)}을(를) 점령`);
      }
    } else {
      dst.troops = res.def;
      const home = src.owner === attacker ? rid : ADJ[rid].find(t => s.regions[t].owner === attacker);
      if (home) merge(s.regions[home], res.atk, o.train);
      // 전멸했거나 돌아갈 곳이 없으면 장수가 포로가 될 수 있다
      for (const id of o.officers) {
        const lost = !home || (res.atk === 0 && Math.random() < 0.5 && !OFFICERS[id].skills.includes('은신'));
        if (lost && defender !== 'neutral') {
          Object.assign(s.officers[id], { origin: attacker, faction: defender, region: o.target, status: 'captive' });
          if (involved) lines.push(`⛓️ ${oname(id)}이(가) ${FACTIONS[defender].name}의 포로가 됨`);
        } else if (home) place(s, [id], home);
        else Object.assign(s.officers[id], { faction: null, status: 'free', region: rid });
      }
      if (involved) lines.push(`${head}: ${attacker === s.player ? '공략 실패, 퇴각' : '방어 성공'} ${loss}${ploy}`);
    }
  }
  s.orders = {};

  // 4) 멸망 판정. 남은 장수는 재야로 흩어진다.
  const alive = new Set(Object.values(s.regions).map(r => r.owner));
  for (const [id, f] of Object.entries(s.factions)) {
    if (f.alive && !alive.has(id)) {
      f.alive = false;
      for (const o of Object.values(s.officers)) {
        if (o.faction === id && o.status === 'serving') Object.assign(o, { faction: null, status: 'free' });
        if (o.faction === id && o.status === 'captive') Object.assign(o, { faction: null, status: 'free', origin: null });
      }
      lines.push(`💀 ${FACTIONS[id].name}이(가) 멸망했습니다!`);
    }
  }
  return [...lines, ...rumors];
}

export function orderLabel(o) {
  const c = COMMANDS[o.type];
  const who = o.officers?.length ? ` · ${o.officers.map(oname).join(', ')}` : '';
  if (o.type === 'move' || o.type === 'attack') return `${c.icon} ${c.name} → ${name(o.target)} (${fmt(o.amount)})${who}`;
  if (o.type === 'recruit') return `${c.icon} ${c.name} ${fmt(o.amount)}명`;
  if (o.type === 'hire') return `${c.icon} ${c.name}: ${oname(o.target)}`;
  if (o.type === 'special' && SPECIAL[o.faction]) return `${SPECIAL[o.faction].icon} ${SPECIAL[o.faction].name}`;
  return `${c.icon} ${c.name}`;
}
