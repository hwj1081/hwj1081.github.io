import { FACTIONS } from '../data/factions.js';
import { REGIONS, ADJ } from '../data/regions.js';
import { OFFICERS } from '../data/officers.js';
import { factionOfficers } from './officers.js';
import { relation, set as setRel } from './diplomacy.js';
import { ringActive, addHunt, BEARER } from './ring.js';

// ─── 역사의 순간 ───────────────────────────────────────────────
// 원작의 사건들. 조건이 맞으면 한 번씩만 일어난다. 결과 줄은 모든 플레이어에게 보인다.

const after = (s, y, m) => s.year * 12 + s.month >= y * 12 + m;
const owns = (s, rid, fid) => s.regions[rid].owner === fid && s.factions[fid]?.alive;
const sideOf = fid => FACTIONS[fid]?.side;
const serving = (s, id) => s.officers[id]?.status === 'serving';

// 이번 턴 사건이 일어난 거점 (지도 효과용)
let touched = [];
export const eventRegions = () => touched;

function reinforce(s, rid, n, train) {
  touched.push(rid);
  const r = s.regions[rid];
  r.train = Math.round((r.train * r.troops + train * n) / (r.troops + n));
  r.troops += n;
}

// 원정대에서 운반자 외 한 명을 잃는다
function loseMember(s, rid, verb) {
  const R = s.ring, others = R.members.filter(id => id !== BEARER);
  if (!others.length) return null;
  const id = others[Math.floor(Math.random() * others.length)];
  R.members = R.members.filter(m => m !== id);
  const o = s.officers[id], owner = s.regions[rid].owner;
  if (sideOf(owner) === 'shadow') Object.assign(o, { status: 'captive', origin: o.faction, faction: owner, region: rid });
  else {
    const home = Object.keys(s.regions).find(r => s.regions[r].owner === o.faction);
    Object.assign(o, home ? { status: 'serving', region: home } : { status: 'free', faction: null, region: rid });
  }
  return `${OFFICERS[id].name}이(가) ${verb}`;
}

export const EVENTS = [
  {
    id: 'nazgul_ride', title: '아홉 기사의 출정',
    when: s => after(s, 3018, 9) && ringActive(s) && s.factions.mordor.alive,
    effect: s => {
      for (const rid of ADJ[s.ring.region]) addHunt(s, rid, false); // 뒤쫓지만 아직 정확한 위치는 모른다
      return ['검은 옷의 기수들이 바랏두르를 떠나 서쪽으로 달려갑니다. 반지를 찾는 눈길이 원정대 근처를 훑습니다.'];
    },
  },
  {
    id: 'gandalf_escape', title: '오르상크 탈출',
    when: s => after(s, 3018, 9) && s.officers.gandalf.status === 'captive',
    effect: s => {
      const rid = owns(s, 'rivendell', 'rivendell') ? 'rivendell' : s.officers.gandalf.region;
      Object.assign(s.officers.gandalf, { status: 'free', faction: null, origin: null, region: rid });
      return [`큰독수리 과이히르가 오르상크 꼭대기에서 간달프를 구해냈습니다. 간달프가 ${REGIONS[rid].name}에 재야로 나타났습니다.`];
    },
  },
  {
    id: 'council_elrond', title: '엘론드의 회의',
    when: s => after(s, 3018, 10) && owns(s, 'rivendell', 'rivendell'),
    effect: s => {
      s.shadow = Math.max(0, s.shadow - 3);
      for (const [fid, f] of Object.entries(s.factions)) {
        if (!f.alive || sideOf(fid) !== 'free') continue;
        for (const id of factionOfficers(s, fid)) s.officers[id].loyalty = Math.min(100, s.officers[id].loyalty + 5);
      }
      return ['깊은골에 자유민족의 대표들이 모였습니다. 반지를 운명의 산에 던지기로 뜻을 모읍니다. (그림자 -3, 자유민족 장수 충성 +5)'];
    },
  },
  {
    id: 'balrog', title: '크하잣둠의 다리',
    when: s => ringActive(s) && s.ring.region === 'moria',
    effect: s => {
      if (s.ring.members.includes('gandalf')) {
        s.ring.members = s.ring.members.filter(m => m !== 'gandalf');
        s.officers.gandalf.status = 'away';
        s.gandalfFell = s.turn;
        return ['모리아의 깊은 곳에서 두린의 재앙이 깨어났습니다. 간달프가 발로그와 함께 심연으로 떨어졌습니다!'];
      }
      const l = loseMember(s, 'moria', '모리아의 어둠 속에서 원정대와 헤어졌습니다');
      return ['모리아의 깊은 곳에서 두린의 재앙이 깨어났습니다. 원정대가 간신히 다리를 건넜습니다.', ...(l ? [l] : [])];
    },
  },
  {
    id: 'white_rider', title: '백색의 기사',
    when: s => s.officers.gandalf.status === 'away' && s.turn >= (s.gandalfFell || 0) + 3,
    effect: s => {
      const o = s.officers.gandalf, fid = o.faction;
      s.shadow = Math.max(0, s.shadow - 5);
      if (fid && s.factions[fid]?.alive) {
        const home = owns(s, 'fangorn', fid) ? 'fangorn' : Object.keys(s.regions).find(r => s.regions[r].owner === fid);
        Object.assign(o, { status: 'serving', region: home, loyalty: 100 });
        return [`간달프가 백색의 간달프로 돌아와 ${REGIONS[home].name}에 나타났습니다! (그림자 -5)`];
      }
      Object.assign(o, { status: 'free', faction: null, region: 'fangorn' });
      return ['간달프가 백색의 간달프로 돌아와 팡고른 숲에 나타났습니다! (그림자 -5)'];
    },
  },
  {
    id: 'saruman_army', title: '아이센가드의 군세',
    when: s => after(s, 3019, 2) && owns(s, 'isengard', 'isengard'),
    effect: s => {
      reinforce(s, 'isengard', 6000, 70);
      return ['사루만의 용광로에서 우루크하이 대군이 쏟아져 나옵니다. (아이센가드 +6,000)'];
    },
  },
  {
    id: 'erkenbrand', title: '웨스트폴드의 기병',
    when: s => after(s, 3019, 3) && owns(s, 'helmsdeep', 'rohan'),
    effect: s => {
      reinforce(s, 'helmsdeep', 3000, 60);
      return ['에르켄브란드가 웨스트폴드의 기병을 모아 헬름 협곡으로 달려옵니다. (헬름 협곡 +3,000)'];
    },
  },
  {
    id: 'ent_march', title: '엔트의 진군',
    when: s => after(s, 3019, 3) && owns(s, 'isengard', 'isengard') &&
      ((serving(s, 'treebeard') && sideOf(s.officers.treebeard.faction) === 'free') || sideOf(s.regions.fangorn.owner) === 'free'),
    effect: s => {
      const r = s.regions.isengard;
      r.wall = 0; r.troops = Math.floor(r.troops / 2); touched.push('isengard');
      return ['팡고른의 엔트들이 아이센가드로 진군했습니다! 둑이 무너지고 성벽이 물에 잠깁니다. (아이센가드 성벽 0, 병력 절반)'];
    },
  },
  {
    id: 'pelennor', title: '모르굴의 대군',
    when: s => after(s, 3019, 3) && owns(s, 'minasmorgul', 'mordor'),
    effect: s => {
      reinforce(s, 'minasmorgul', 8000, 60);
      return ['미나스 모르굴의 문이 열리고 마술사왕의 대군이 쏟아져 나옵니다. (미나스 모르굴 +8,000)'];
    },
  },
  {
    id: 'beacons', title: '봉화가 타오르다',
    when: s => after(s, 3019, 2) && owns(s, 'minastirith', 'gondor') && s.factions.rohan.alive &&
      ADJ.minastirith.reduce((t, n) => t + (sideOf(s.regions[n].owner) === 'shadow' ? s.regions[n].troops : 0), 0) > s.regions.minastirith.troops * 0.8,
    effect: s => {
      const out = ['미나스 티리스의 봉화가 타오릅니다! 곤도르가 로한에 도움을 청합니다.'];
      if (relation(s, 'gondor', 'rohan') !== 'war') { setRel(s, 'gondor', 'rohan', 'alliance'); out.push('곤도르와 로한이 동맹을 맺었습니다.'); }
      if (owns(s, 'aldburg', 'rohan')) { reinforce(s, 'aldburg', 3000, 60); out.push('로히림이 알드부르그에 모였습니다. (알드부르그 +3,000)'); }
      return out;
    },
  },
  {
    id: 'paths_of_dead', title: '사자의 길',
    when: s => serving(s, 'aragorn') && s.officers.aragorn.region === 'erech' && sideOf(s.officers.aragorn.faction) === 'free' &&
      s.regions.erech.owner === s.officers.aragorn.faction,
    effect: s => {
      reinforce(s, 'erech', 6000, 100);
      const out = ['아라고른이 사자의 길을 지나 맹세를 어긴 자들을 불러냈습니다! (에레크 +6,000, 훈련 최고)'];
      if (sideOf(s.regions.umbar.owner) === 'shadow') {
        s.regions.umbar.troops = Math.floor(s.regions.umbar.troops / 2); touched.push('umbar');
        out.push('사자의 군대가 움바르의 해적선을 덮쳤습니다. (움바르 병력 절반)');
      }
      return out;
    },
  },
  {
    id: 'dale_battle', title: '너른골 전투',
    when: s => after(s, 3019, 3) && owns(s, 'rhun', 'rhun'),
    effect: s => {
      reinforce(s, 'rhun', 4000, 50);
      return ['동부인의 대군이 너른골을 향해 집결합니다. (룬 +4,000)'];
    },
  },
  {
    id: 'dolguldur_attack', title: '어둠숲의 그늘',
    when: s => after(s, 3019, 3) && owns(s, 'dolguldur', 'dolguldur'),
    effect: s => {
      reinforce(s, 'dolguldur', 4000, 50);
      return ['돌 굴두르에서 군대가 일어나 로리엔과 어둠숲을 노립니다. (돌 굴두르 +4,000)'];
    },
  },
  {
    id: 'grey_company', title: '회색 부대',
    when: s => after(s, 3019, 2) && serving(s, 'aragorn') && sideOf(s.officers.aragorn.faction) === 'free',
    effect: s => {
      const rid = s.officers.aragorn.region;
      reinforce(s, rid, 1500, 85);
      return [`할바라드가 이끄는 북부 순찰자들이 남쪽으로 내려와 아라고른과 합류했습니다. (${REGIONS[rid].name} +1,500)`];
    },
  },
  {
    id: 'muster_rohan', title: '로한의 소집',
    when: s => after(s, 3019, 3) && owns(s, 'edoras', 'rohan'),
    effect: s => {
      reinforce(s, 'edoras', 4000, 60);
      return ['세오덴 왕이 로한의 모든 기수를 검산오름으로 불러 모았습니다. (에도라스 +4,000)'];
    },
  },
  {
    id: 'swan_knights', title: '돌 암로스의 백조 기사단',
    when: s => after(s, 3019, 3) && owns(s, 'dolamroth', 'gondor'),
    effect: s => {
      reinforce(s, 'dolamroth', 2500, 75);
      return ['임라힐 대공의 백조 기사단이 출정 준비를 마쳤습니다. (돌 암로스 +2,500)'];
    },
  },
  {
    id: 'woodland_war', title: '어둠숲 아래의 전투',
    when: s => after(s, 3019, 3) && owns(s, 'thranduil', 'mirkwood'),
    effect: s => {
      reinforce(s, 'thranduil', 2000, 70);
      return ['스란두일의 요정들이 숲 아래에서 어둠의 군대를 맞아 싸울 채비를 합니다. (스란두일의 궁 +2,000)'];
    },
  },
  {
    id: 'shelob', title: '쉴로브의 굴',
    when: s => ringActive(s) && s.ring.region === 'minasmorgul',
    effect: s => {
      s.ring.lastSeen = { rid: 'minasmorgul', turn: s.turn };
      const l = loseMember(s, 'minasmorgul', '키리스 웅골의 어둠 속에서 쓰러졌습니다');
      return ['키리스 웅골의 굴에서 거대한 거미 쉴로브가 원정대를 덮쳤습니다! 오크들이 소란을 알아챕니다.', ...(l ? [l] : [])];
    },
  },
];

// 매 턴 끝에 호출. 일어난 사건의 줄을 돌려준다.
export function runEvents(s) {
  s.events = s.events || [];
  touched = [];
  const lines = [];
  for (const e of EVENTS) {
    if (s.events.includes(e.id) || !e.when(s)) continue;
    s.events.push(e.id);
    lines.push(`📖 【${e.title}】`, ...e.effect(s));
  }
  return lines;
}
