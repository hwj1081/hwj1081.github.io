import { OFFICERS, registerOfficer } from '../data/officers.js';
import { FACTIONS } from '../data/factions.js';
import { REGIONS } from '../data/regions.js';
import { factionOfficers } from './officers.js';

// ─── 수명과 세대교체 ───────────────────────────────────────────
// 매년 1월: 나이 든 장수가 세상을 떠나고, 후계자가 등장하며, 장수가 모자란 세력에 무명 장수가 나타난다.

export function age(s, id) {
  const d = OFFICERS[id];
  return d.born > 0 ? s.year - d.born : null;
}

// 1년 안에 사망할 확률
function deathChance(s, id) {
  const d = OFFICERS[id];
  if (!d.life) return 0;
  const a = s.year - d.born;
  if (a >= d.life) return 0.5;
  if (a >= d.life * 0.85) return 0.12;
  return 0.01;
}

// 군주 계승: 통솔+매력이 가장 높은 장수가 뒤를 잇는다
export function succeed(s, fid) {
  const cands = factionOfficers(s, fid);
  if (!cands.length) { s.factions[fid].leader = null; return null; }
  const heir = cands.sort((a, b) => (OFFICERS[b].lead + OFFICERS[b].cha) - (OFFICERS[a].lead + OFFICERS[a].cha))[0];
  s.factions[fid].leader = heir;
  for (const id of cands) if (!OFFICERS[id].fixed) s.officers[id].loyalty = Math.max(0, s.officers[id].loyalty - 5);
  return heir;
}

export function kill(s, id, lines, cause) {
  const o = s.officers[id], fid = o.faction;
  const wasLeader = fid && s.factions[fid]?.leader === id;
  o.status = 'dead';
  if (s.ring.members.includes(id)) s.ring.members = s.ring.members.filter(m => m !== id);
  const mine = fid === s.player;
  if (mine || OFFICERS[id].leader || wasLeader) lines.push(`🕯️ ${OFFICERS[id].name}이(가) ${cause}`);
  if (wasLeader && s.factions[fid].alive) {
    const h = succeed(s, fid);
    if (h) lines.push(`👑 ${OFFICERS[h].name}이(가) ${FACTIONS[fid].name}의 새 군주가 되었습니다`);
  }
}

// 무명 장수 이름 (종족·진영별)
const NAMES = {
  free_인간: ['할라스', '데르보른', '이아를로스', '마블론', '벨레그', '아드라힐', '헤루모르', '앙갈라드', '디오르', '켈렌'],
  free_요정: ['에레디르', '갈도르', '린디르', '살가란트', '아르미나스', '엘레몰'],
  free_드워프: ['보르', '프라르', '로니', '날라', '스트로르', '고르'],
  free_호빗: ['톨만', '윌콤', '홉슨', '로리', '머로', '파울루스'],
  shadow_오크: ['구르브', '샤크', '라그두프', '무즈가시', '루그붓', '야그롯'],
  shadow_우루크하이: ['그롬', '루즈', '샤그롯', '우프타크'],
  shadow_인간: ['하루크', '발라크', '자이르', '움리크', '카스타르', '모르둔'],
};
const RACE_OF = {
  gondor: '인간', rohan: '인간', rivendell: '요정', lorien: '요정', mirkwood: '요정', erebor: '드워프', shire: '호빗',
  mordor: '오크', isengard: '우루크하이', dolguldur: '오크', harad: '인간', rhun: '인간',
};
const TITLE = { gondor: '기사', rohan: '기사', rivendell: '요정 군주', lorien: '갈라드림', mirkwood: '숲 요정',
  erebor: '전사', shire: '셰리프', mordor: '대장', isengard: '대장', dolguldur: '대장', harad: '족장', rhun: '족장' };

function spawnGeneric(s, fid, rid) {
  const race = RACE_OF[fid], side = FACTIONS[fid].side;
  const pool = NAMES[`${side}_${race}`] || NAMES.shadow_인간;
  s.genSeq = (s.genSeq || 0) + 1;
  const id = `gen${s.genSeq}`;
  const r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const skills = ['', '', '용맹', '궁술', '기마', '축성', '은신', '통치'];
  const sk = skills[r(0, skills.length - 1)];
  const def = {
    id, name: `${pool[r(0, pool.length - 1)]} (${TITLE[fid]})`, faction: fid, region: rid,
    lead: r(40, 72), war: r(40, 75), int: r(30, 65), cha: r(30, 65), race, born: s.year - r(20, 40), loyalty: r(65, 85),
    skills: sk ? [sk] : [], fixed: false, any: false, leader: false, secret: null, captor: null,
    life: race === '요정' ? 0 : ({ 인간: 75, 호빗: 100, 드워프: 260, 오크: 60, 우루크하이: 40 })[race], appear: 0, heir: null,
  };
  registerOfficer(def);
  s.customOfficers.push(def);
  s.officers[id] = { faction: fid, region: rid, status: 'serving', loyalty: def.loyalty, side, origin: null };
  return id;
}

// 저장 데이터를 불러올 때 무명 장수를 다시 등록한다
export function restoreCustom(s) {
  for (const d of s.customOfficers || []) registerOfficer(d);
}

export function yearly(s) {
  const lines = [];
  if (s.month !== 1) return lines;
  // 1) 노환
  for (const [id, o] of Object.entries(s.officers)) {
    if (['dead', 'unborn'].includes(o.status)) continue;
    if (Math.random() < deathChance(s, id)) kill(s, id, lines, `${age(s, id)}세로 세상을 떠났습니다`);
  }
  // 2) 후계자 등장
  for (const [id, o] of Object.entries(s.officers)) {
    const d = OFFICERS[id];
    if (o.status !== 'unborn' || s.year < d.appear) continue;
    const parent = d.heir && s.officers[d.heir];
    const fid = parent && parent.faction && s.factions[parent.faction]?.alive && ['serving', 'quest'].includes(parent.status) ? parent.faction
      : FACTIONS[d.faction] && s.factions[d.faction]?.alive ? d.faction : null;
    const home = fid ? (s.regions[d.region].owner === fid ? d.region : Object.keys(s.regions).find(r => s.regions[r].owner === fid)) : d.region;
    if (fid) Object.assign(o, { faction: fid, region: home, status: 'serving', side: FACTIONS[fid].side });
    else Object.assign(o, { faction: null, region: home, status: 'free' });
    if (fid === s.player || !fid) lines.push(`👶 ${d.name}이(가) 장성하여 ${fid ? '우리 세력에 합류했습니다' : `${REGIONS[home].name}에 재야로 나타났습니다`}`);
  }
  // 3) 장수가 모자란 세력에 무명 장수 (거점 2곳당 1명 기준)
  for (const [fid, f] of Object.entries(s.factions)) {
    if (!f.alive) continue;
    const regs = Object.keys(s.regions).filter(r => s.regions[r].owner === fid);
    const have = factionOfficers(s, fid).length;
    const need = Math.ceil(regs.length / 2) - have;
    for (let i = 0; i < Math.min(2, need); i++) {
      const empty = regs.find(r => !factionOfficers(s, fid).some(id => s.officers[id].region === r)) || regs[0];
      const id = spawnGeneric(s, fid, empty);
      if (fid === s.player) lines.push(`🙋 ${OFFICERS[id].name}이(가) ${REGIONS[empty].name}에서 우리 세력에 들어왔습니다`);
    }
    if (!f.leader || s.officers[f.leader]?.status !== 'serving' || s.officers[f.leader].faction !== fid) {
      const h = succeed(s, fid);
      if (h && fid === s.player) lines.push(`👑 ${OFFICERS[h].name}이(가) 새 군주가 되었습니다`);
    }
  }
  return lines;
}
