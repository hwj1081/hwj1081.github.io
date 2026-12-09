// 절대반지: 숨은 원정, 탈취, 유혹, 파괴. DOM을 쓰지 않는다.
import { factionById, FACTIONS } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { cityById, neighbors as neighborsOf } from '../data/cities.js';
import { rulerOf, capture } from './officers.js';
import { bump, link } from './diplomacy.js';
import { j } from '../josa.js';
import { fall } from './items.js';
import { FALL } from '../data/items.js';
import { chron } from './chronicle.js';

// 원정 길: 단계마다 머무는 곳, 걸리는 달, 기본 위험
export const STAGES = [
  { k: 'shire', name: '샤이어', city: 'hobbiton', months: 2, risk: 0.012 },
  { k: 'bree', name: '브리', city: 'bree', months: 2, risk: 0.016 },
  { k: 'rivendell', name: '깊은골', city: 'rivendell', months: 4, risk: 0 },
  { k: 'moria', name: '모리아', city: null, months: 3, risk: 0.016 },
  { k: 'lorien', name: '로슬로리엔', city: 'lothlorien', months: 3, risk: 0 },
  { k: 'breaking', name: '라우로스', city: 'henneth-annun', months: 3, risk: 0.025 },
  { k: 'cirith', name: '키리스 웅골', city: 'cirith-ungol', months: 4, risk: 0.028 },
  { k: 'doom', name: '운명의 산', city: 'barad-dur', months: 3, risk: 0.032 },
];
export const stageOf = k => STAGES.find(s => s.k === k);
export const START = { y: 3018, m: 9 }; // 프로도가 샤이어를 떠난다
const mk = d => d.y * 12 + d.m;

export function initRing() {
  return { stage: 'waiting', progress: 0, holder: null, corrupt: 0, fellowship: [], support: 0, hunt: null, log: [] };
}

const isShadow = f => factionById[f]?.side === 'shadow';
const alive = (st, f) => f && st.factions[f]?.alive;

// 이번 달 위험: 길목을 누가 쥐었는가, 원정대, 지원, 수색, 모르도르를 향한 견제
export function danger(st) {
  const R = st.ring, S = stageOf(R.stage);
  if (!S) return 0;
  let d = S.risk;
  const owner = S.city && st.cities[S.city]?.owner;
  if (owner && isShadow(owner)) d *= 1.5;
  else if (owner && !isShadow(owner)) d *= 0.8;
  d *= Math.pow(0.85, R.fellowship.length);
  if (R.support) d *= 0.6;
  if (R.hunt) d *= 1.8;
  if (R.diversion) d *= 0.4;            // 검은 문 앞의 견제
  if (!alive(st, 'mordor') && !alive(st, 'isengard')) d *= 0.2;
  return Math.min(0.6, d);
}

// 반지를 빼앗는다면 누가?
function seizer(st) {
  const R = st.ring, S = stageOf(R.stage);
  if (R.hunt && alive(st, R.hunt)) return R.hunt;
  const owner = S?.city && st.cities[S.city]?.owner;
  if (owner && isShadow(owner)) return owner;
  if (R.stage === 'breaking' && alive(st, 'isengard')) return 'isengard';
  if (alive(st, 'mordor')) return 'mordor';
  return FACTIONS.find(f => f.side === 'shadow' && alive(st, f.id))?.id || null;
}

// 반지가 있는 곳 (쥔 세력의 군주가 있는 성)
export function ringCity(st) {
  const R = st.ring;
  if (!R.holder) return stageOf(R.stage)?.city || null;
  const r = rulerOf(st, R.holder);
  return (r && st.officers[r]?.city) || Object.keys(st.cities).find(c => st.cities[c].owner === R.holder) || null;
}

// 한 달 진행. 일어난 일을 { mine, world, events } 로 돌려준다 (events: 일으킬 사건 id)
export function monthlyRing(st, rnd = Math.random) {
  const R = st.ring, out = { mine: [], world: [], events: [] };
  const say = t => { (isPlayerInvolved(st) ? out.mine : out.world).push(t); };
  if (R.stage === 'destroyed') return out;
  if (R.stage === 'waiting') {
    if (mk(st.date) >= mk(START)) { R.stage = 'shire'; R.progress = 0; out.events.push('shire-riders'); questOfficers(st, true); }
    return out;
  }
  if (R.stage === 'held') {
    // 쥔 세력: 유혹이 쌓인다
    if (!alive(st, R.holder)) { R.holder = null; R.stage = 'lost'; return out; }
    const sauron = R.holder === 'mordor' && rulerOf(st, 'mordor') === 'sauron';
    if (!sauron) {
      R.corrupt = Math.min(100, R.corrupt + (factionById[R.holder].side === 'free' ? 5 : 4));
      if (R.holder === st.player && (R.corrupt >= 60 && !R.tempted60)) { R.tempted60 = true; out.events.push('ring-temptation'); }
      if (R.corrupt >= 100 && !R.fallen) { R.fallen = true; out.world.push(...corruptRuler(st, R.holder)); }
    }
    return out;
  }
  if (R.stage === 'lost') return out;
  // 원정 중
  const S = stageOf(R.stage);
  const d = danger(st);
  if (rnd() < d) {
    const f = seizer(st);
    if (f) { out.world.push(...seize(st, f)); out.events.push('ring-seized'); R.hunt = null; R.support = 0; R.diversion = false; return out; }
  }
  R.progress += 100 / S.months * (R.support ? 1.3 : 1) * (0.85 + rnd() * 0.3);
  R.support = 0; R.hunt = null; R.diversion = false;
  if (R.progress >= 100) {
    const i = STAGES.indexOf(S);
    if (i === STAGES.length - 1) { out.world.push(...destroy(st)); out.events.push('mount-doom'); return out; }
    R.stage = STAGES[i + 1].k; R.progress = 0;
    const ev = { rivendell: 'council', moria: 'balrog', breaking: 'breaking', cirith: 'cirith-ungol', doom: 'black-gate' }[R.stage];
    if (ev) out.events.push(ev);
    // 라우로스: 보로미르가 반지를 탐낸다
    if (R.stage === 'breaking' && R.fellowship.includes('boromir') && rnd() < 0.5) {
      R.fellowship = R.fellowship.filter(x => x !== 'boromir');
      const b = st.officers.boromir;
      Object.assign(b, b.faction ? { status: 'serving' } : { status: 'free', hidden: false });
      out.world.push(fall(st, 'boromir') || '', '보로미르가 반지를 빼앗으려다 원정대를 떠났다.');
      R.progress = -30; // 원정대가 흩어져 길이 늦어진다
    }
    if (factionById[st.player].side === 'free') out.mine.push(`반지 원정대가 ${stageOf(R.stage).name}에 이르렀다는 소식이 들려온다.`);
    else out.mine.push(`첩자들이 수군거린다. 반지를 지닌 자들이 ${stageOf(R.stage).name} 쪽으로 움직였다고.`);
  }
  return out;
}

const isPlayerInvolved = st => st.ring.holder === st.player;

// 원정대(프로도·샘)는 원정 동안 등용할 수 없다
function questOfficers(st, on) {
  for (const id of ['frodo', 'sam']) {
    const o = st.officers[id];
    if (!o || o.status === 'dead') continue;
    if (on && o.status === 'free') Object.assign(o, { status: 'quest', hidden: true });
    if (!on && o.status === 'quest') Object.assign(o, { status: 'free', hidden: false, city: 'hobbiton' });
  }
}

// 반지를 빼앗김
export function seize(st, f) {
  const R = st.ring, where = stageOf(R.stage)?.name || '';
  R.stage = 'held'; R.holder = f; R.corrupt = 0; R.fallen = false; R.tempted60 = false;
  // 반지 운반자는 사로잡힌다
  const cap = ringCity(st);
  for (const id of ['frodo', 'sam']) if (st.officers[id]?.status === 'quest' && cap) capture(st, id, f, cap);
  returnFellowship(st);
  const out = [`${where}에서 반지가 ${factionById[f].name}의 손에 떨어졌다!`];
  chron(st, null, '반지 탈취', out[0]);
  if (f === 'mordor' && rulerOf(st, 'mordor') === 'sauron') out.push('어둠의 군주가 반지를 되찾았다. 동쪽 하늘이 핏빛으로 물든다.');
  if (f !== 'mordor' && alive(st, 'mordor')) { const L = link(st, f, 'mordor'); if (L) { L.ally = false; L.v = Math.min(L.v, -70); } out.push(`${j(factionById[f].name, '이/가')} 반지를 쥐자 모르도르와의 사이가 끊어졌다.`); }
  return out;
}

// 원정을 다시 떠난다 (자유 세력이 반지를 되찾았을 때)
export function sendToDestroy(st, from = 'lorien') {
  const R = st.ring;
  Object.assign(R, { stage: from, progress: 0, holder: null, corrupt: 0, fallen: false, tempted60: false, fellowship: [] });
  for (const id of ['frodo', 'sam']) {
    const o = st.officers[id];
    if (o && o.status !== 'dead' && (o.status === 'captive' || o.status === 'free')) Object.assign(o, { status: 'quest', faction: null, heldBy: null, hidden: true });
  }
}

// 반지가 쥔 세력을 바꾼다 (반지가 있는 성이 함락되면)
export function transfer(st, to) {
  const R = st.ring, from = R.holder;
  R.holder = to; R.corrupt = Math.max(0, R.corrupt - 30); R.fallen = false; R.tempted60 = false;
  const out = [`${j(factionById[to].name, '이/가')} ${factionById[from].name}에게서 반지를 빼앗았다!`];
  if (to !== st.player && factionById[to].side === 'free') { sendToDestroy(st); out.push(`${j(factionById[to].name, '은/는')} 반지를 운명의 산으로 보내기로 했다.`); }
  return out;
}

function returnFellowship(st) {
  const R = st.ring;
  for (const id of R.fellowship) {
    const o = st.officers[id];
    if (o?.status === 'quest') Object.assign(o, o.faction ? { status: 'serving' } : { status: 'free', hidden: false });
  }
  R.fellowship = [];
}

// 원정대에 장수를 보탠다 (깊은골 회의)
export function joinFellowship(st, id) {
  const o = st.officers[id];
  if (!o || !['serving', 'free'].includes(o.status)) return null;
  const cs = st.cities[o.city];
  if (cs) for (const k of ['governor', 'general', 'advisor']) if (cs[k] === id) cs[k] = null;
  delete st.orders[id];
  o.status = 'quest';
  st.ring.fellowship.push(id);
  return `${j(officerById[id].name, '이/가')} 반지 원정대에 함께했다.`;
}

// 운명의 산: 반지 파괴
export function destroy(st) {
  const R = st.ring, out = ['반지가 운명의 산 불길 속에 사라졌다! 바랏두르가 무너져 내린다.'];
  R.stage = 'destroyed'; R.holder = null;
  for (const [id, o] of Object.entries(st.officers)) {
    const race = officerById[id].race;
    if (id === 'sauron' || race === 'wraith') {
      if (o.status !== 'dead') { const cs = st.cities[o.city]; if (cs) for (const k of ['governor', 'general', 'advisor']) if (cs[k] === id) cs[k] = null; Object.assign(o, { status: 'dead', troops: 0 }); }
    } else if (o.faction === 'mordor') o.troops = Math.round(o.troops * 0.5);
  }
  if (st.factions.mordor.alive && (st.factions.mordor.ruler === 'sauron' || st.officers[st.factions.mordor.ruler]?.status === 'dead')) {
    const next = Object.keys(st.officers).filter(id => st.officers[id].faction === 'mordor' && ['serving', 'injured'].includes(st.officers[id].status))
      .sort((a, b) => st.officers[b].s[4] - st.officers[a].s[4])[0];
    st.factions.mordor.ruler = next || null;
    if (next) out.push(`${j(officerById[next].name, '이/가')} 무너진 모르도르의 잔당을 이끈다.`);
  }
  for (const f of ['harad', 'rhun']) { const L = link(st, 'mordor', f); if (L) { L.ally = false; L.v = Math.min(L.v, 0); } }
  for (const c of Object.values(st.cities)) if (c.owner && factionById[c.owner].side === 'free') c.morale = Math.min(100, c.morale + 15);
  // 원정대가 돌아온다
  returnFellowship(st);
  for (const id of ['frodo', 'sam']) { const o = st.officers[id]; if (o?.status === 'quest') Object.assign(o, { status: 'free', hidden: false, city: 'hobbiton', level: o.level + 2 }); }
  (st.flags ||= {}).ringDestroyed = { ...st.date };
  chron(st, null, '반지 파괴', '운명의 산에서 절대반지가 파괴되었다.');
  return out;
}

// 반지에 사로잡힌 군주
export function corruptRuler(st, fid) {
  const r = rulerOf(st, fid);
  if (!r) return [];
  const o = st.officers[r];
  o.corrupted = true;
  const fl = FALL[r] ? fall(st, r) : null; // 사루만·갈라드리엘은 타락 카드로 바뀐다
  if (!fl) { o.s[0] = Math.min(100, o.s[0] + 10); o.s[1] = Math.min(100, o.s[1] + 10); o.s[4] = Math.max(1, o.s[4] - 20); }
  for (const f of FACTIONS) if (f.id !== fid && f.side === 'free') bump(st, fid, f.id, -40);
  for (const x of Object.values(st.officers)) if (x.faction === fid && x.status === 'serving') x.loyalty = Math.max(0, x.loyalty - 15);
  (st.flags ||= {}).corrupted = fid;
  return [`${j(officerById[r].name, '이/가')} 반지에 마음을 빼앗겼다. 그 눈빛이 더 이상 예전 같지 않다.`];
}

// 플레이어 행동: 자유 진영은 지원, 어둠 진영은 수색 (한 달 한 번, 금 500)
export const RING_COST = 500;
export function canSupport(st) {
  const R = st.ring;
  return factionById[st.player].side === 'free' && stageOf(R.stage) && !R.support && st.factions[st.player].gold >= RING_COST;
}
export function support(st) {
  if (!canSupport(st)) return null;
  st.factions[st.player].gold -= RING_COST; st.ring.support = 1;
  return '원정대에 몰래 보급과 길잡이를 보냈다. 이번 달 위험이 줄고 걸음이 빨라진다.';
}
export function canHunt(st) {
  const R = st.ring, S = stageOf(R.stage);
  if (factionById[st.player].side !== 'shadow' || !S || R.hunt || st.factions[st.player].gold < RING_COST) return false;
  if (!S.city) return true;
  const mine = c => st.cities[c]?.owner === st.player;
  return mine(S.city) || Object.keys(st.cities).some(c => mine(c) && neighborsOf(c).includes(S.city));
}
export function hunt(st) {
  if (!canHunt(st)) return null;
  st.factions[st.player].gold -= RING_COST; st.ring.hunt = st.player;
  return '수색대를 풀었다. 반지를 지닌 자의 냄새를 쫓는다.';
}

// 반지를 쥔 세력의 전투 보정
export const ringPower = (st, fid) => {
  const R = st.ring;
  if (!R || R.holder !== fid) return 1;
  return fid === 'mordor' && rulerOf(st, 'mordor') === 'sauron' ? 1.3 : 1.15 + R.corrupt / 500;
};

export const ringStatusText = st => {
  const R = st.ring;
  if (R.stage === 'waiting') return '반지는 아직 샤이어 어딘가에 잠들어 있다.';
  if (R.stage === 'destroyed') return '반지는 파괴되었다.';
  if (R.stage === 'held') return `반지는 ${factionById[R.holder].name}의 손에 있다. (${cityById[ringCity(st)]?.name || ''})`;
  if (R.stage === 'lost') return '반지의 행방이 묘연하다.';
  return `반지 원정대가 ${stageOf(R.stage).name}에 있다.`;
};
