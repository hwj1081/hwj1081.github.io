// 신생 영주: 플레이어가 만든 세력과 군주. 판마다 st.lord 에 담기고, 불러올 때 세력·장수 표에 끼워 넣는다.
import { FACTIONS, factionById } from './factions.js';
import { OFFICERS, officerById } from './officers.js';
import { OFFICER_SKILLS } from './skills.js';

export const LORD_CITIES = ['bree', 'hobbiton', 'grey-havens'];
export const LORD_RACES = {
  man: { name: '인간', mod: [0, 0, 0, 0, 0], unit: 'cav', desc: '고르게 자란다. 기병을 이끈다.' },
  hobbit: { name: '호빗', mod: [-10, -4, 4, 2, 10], unit: 'arc', desc: '작지만 사람을 끈다. 궁병을 이끈다.' },
  dwarf: { name: '난쟁이', mod: [8, 4, 0, 0, -8], unit: 'inf', desc: '굳세고 고집스럽다. 보병을 이끈다.' },
};
export const LORD_PATHS = {
  warrior: { name: '전사', skills: ['valor', 'levy'], desc: '용맹 · 모병' },
  captain: { name: '지휘관', skills: ['command', 'drill'], desc: '지휘 · 조련' },
  ruler: { name: '통치자', skills: ['rally', 'steward'], desc: '재집결 · 치세' },
};
export const LORD_ROUTES = {
  free: { name: '자유 진영에 가담', side: 'free', desc: '서쪽의 나라들과 손잡고 그림자에 맞선다.' },
  shadow: { name: '어둠에 충성 서약', side: 'shadow', desc: '바랏두르에 무릎 꿇고 그 힘을 빌린다.' },
  indep: { name: '독자 노선', side: 'indep', desc: '누구의 편도 아니다. 모두가 적이지만, 끝까지 살아남으면 새 왕국을 세운다.' },
};
export const LORD_COLORS = [['#5a3a1a', '#f0d27a'], ['#1f4a4a', '#e8e0c8'], ['#4a1f3a', '#e6c9a8'], ['#2a2a2a', '#c9a227'], ['#6b2a1a', '#f2e8d0']];
// 따르는 가신 둘 (종족마다)
export const RETAINERS = {
  man: [['엘드레드', '영주의 오른팔', 'cav', [72, 66, 50, 52, 58]], ['고드윈', '늙은 집사', 'inf', [48, 55, 68, 74, 62]]],
  hobbit: [['반고 툭', '모험을 좋아하는 사촌', 'arc', [58, 52, 60, 50, 66]], ['올로 브랜디벅', '강가의 살림꾼', 'inf', [42, 48, 64, 76, 70]]],
  dwarf: [['브로르', '도끼잡이', 'inf', [76, 64, 44, 46, 50]], ['닐리', '광산의 감독관', 'inf', [52, 58, 62, 72, 48]]],
};
export const LORD_POINTS = 60, LORD_BASE = 50, LORD_MAX = 88;

// 고른 것으로 st.lord 를 만든다
export function makeLord({ name, title, race, path, route, city, color, s }) {
  const R = LORD_RACES[race];
  return {
    name: name || '이름 없는 영주', title: title || `${cityName(city)}의 영주`, race, path, route, city, color,
    s: s.map((v, i) => Math.max(20, Math.min(100, v + R.mod[i]))),
  };
}
const CN = { bree: '브리', hobbiton: '호빗골', 'grey-havens': '회색항구' };
const cityName = c => CN[c] || c;

// 세력·장수 표에 끼워 넣거나 뺀다
export function registerLord(lord) {
  unregisterLord();
  if (!lord) return;
  const [c1, c2] = lord.color || LORD_COLORS[0];
  const side = LORD_ROUTES[lord.route]?.side || 'indep';
  const f = { id: 'lord', name: `${lord.name}의 영지`, side, color: c1, color2: c2, ruler: 'lord', capital: lord.city, stars: 3,
    trait: LORD_ROUTES[lord.route]?.name || '', desc: '이름 없는 곳에서 일어선 새 세력.', custom: true };
  FACTIONS.push(f); factionById.lord = f;
  const o = { id: 'lord', name: lord.name, title: lord.title, faction: 'lord', city: lord.city, race: lord.race, rank: 'H', unit: LORD_RACES[lord.race]?.unit || 'inf', s: [...lord.s], custom: true };
  OFFICERS.push(o); officerById.lord = o;
  OFFICER_SKILLS.lord = [...(LORD_PATHS[lord.path]?.skills || [null, null])];
  (RETAINERS[lord.race] || RETAINERS.man).forEach(([name, title, unit, s], i) => {
    const id = 'lord-r' + (i + 1);
    const r = { id, name, title, faction: 'lord', city: lord.city, race: lord.race, rank: 'E', unit, s, custom: true };
    OFFICERS.push(r); officerById[id] = r;
    OFFICER_SKILLS[id] = i ? [null, 'steward'] : ['charge', null];
  });
}
export function unregisterLord() {
  const i = FACTIONS.findIndex(f => f.id === 'lord'); if (i >= 0) FACTIONS.splice(i, 1);
  delete factionById.lord;
  for (const id of ['lord', 'lord-r1', 'lord-r2']) {
    const k = OFFICERS.findIndex(o => o.id === id); if (k >= 0) OFFICERS.splice(k, 1);
    delete officerById[id]; delete OFFICER_SKILLS[id];
  }
}
