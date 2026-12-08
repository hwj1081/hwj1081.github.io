// 세력 정의. side: free(자유민족) / shadow(어둠의 세력)
// upkeep: 병력 군량 소모 배율 (오크 계열은 낮음)
export const FACTIONS = {
  gondor:    { name: '곤도르', side: 'free', color: '#3b5b92', emblem: '🏰', leader: '데네소르 2세', race: '인간', capital: 'minastirith', gold: 3000, food: 30000, upkeep: 1, ai: 'defensive',
               desc: '서쪽의 마지막 보루. 어둠과 맞닿은 최전선을 지킨다.', difficulty: 3 },
  rohan:     { name: '로한', side: 'free', color: '#3f7a3a', emblem: '🐎', leader: '세오덴', race: '인간', capital: 'edoras', gold: 1500, food: 15000, upkeep: 1, ai: 'aggressive',
               desc: '기마 민족의 나라. 아이센가드의 위협에 시달린다.', difficulty: 3 },
  rivendell: { name: '리븐델', side: 'free', color: '#6a8fbf', emblem: '✨', leader: '엘론드', race: '요정', capital: 'rivendell', gold: 1500, food: 8000, upkeep: 1, ai: 'defensive',
               desc: '숨겨진 골짜기. 소수지만 지혜와 정예를 갖췄다.', difficulty: 4 },
  lorien:    { name: '로슬로리엔', side: 'free', color: '#c9a227', emblem: '🌳', leader: '갈라드리엘', race: '요정', capital: 'lorien', gold: 1000, food: 6000, upkeep: 1, ai: 'defensive',
               desc: '황금숲. 돌 굴두르와 마주한 요정의 땅.', difficulty: 4 },
  mirkwood:  { name: '어둠숲 요정', side: 'free', color: '#2e6b4f', emblem: '🏹', leader: '스란두일', race: '요정', capital: 'thranduil', gold: 1200, food: 8000, upkeep: 1, ai: 'defensive',
               desc: '숲의 궁전을 지키는 은둔의 요정 왕국.', difficulty: 3 },
  erebor:    { name: '에레보르·너른골', side: 'free', color: '#8a5a2b', emblem: '⛏️', leader: '다인 2세', race: '드워프', capital: 'erebor', gold: 4000, food: 12000, upkeep: 1, ai: 'defensive',
               desc: '외로운 산의 드워프와 너른골의 인간 연합.', difficulty: 2 },
  shire:     { name: '샤이어', side: 'free', color: '#8fb04a', emblem: '🍺', leader: '팔라딘 툭 2세', race: '호빗', capital: 'hobbiton', gold: 500, food: 10000, upkeep: 1, ai: 'defensive',
               desc: '평화로운 호빗의 땅. 가장 약하지만 반지가 이곳에 있다.', difficulty: 5 },
  mordor:    { name: '모르도르', side: 'shadow', color: '#7a1010', emblem: '👁️', leader: '사우론', race: '마이아', capital: 'baraddur', gold: 5000, food: 40000, upkeep: 0.5, ai: 'aggressive',
               desc: '어둠의 군주의 땅. 압도적인 병력을 보유했다.', difficulty: 1 },
  isengard:  { name: '아이센가드', side: 'shadow', color: '#4a4a4a', emblem: '✋', leader: '사루만', race: '마이아', capital: 'isengard', gold: 2500, food: 12000, upkeep: 0.6, ai: 'aggressive',
               desc: '배신한 마법사의 요새. 우루크하이를 양산한다.', difficulty: 2 },
  dolguldur: { name: '돌 굴두르', side: 'shadow', color: '#4b3060', emblem: '🕸️', leader: '카물', race: '나즈굴', capital: 'dolguldur', gold: 1000, food: 8000, upkeep: 0.5, ai: 'aggressive',
               desc: '어둠숲 남쪽의 요새. 로리엔을 노린다.', difficulty: 3 },
  harad:     { name: '하라드', side: 'shadow', color: '#b5651d', emblem: '🐘', leader: '하라드의 군주', race: '인간', capital: 'nearharad', gold: 3000, food: 20000, upkeep: 1, ai: 'opportunist',
               desc: '남방의 왕국과 움바르의 해적. 무마킬을 부린다.', difficulty: 2 },
  rhun:      { name: '룬', side: 'shadow', color: '#8b6b2e', emblem: '⚔️', leader: '동부인의 왕', race: '인간', capital: 'rhun', gold: 2500, food: 18000, upkeep: 1, ai: 'opportunist',
               desc: '동쪽의 인간들. 너른골과 에레보르를 노린다.', difficulty: 2 },
};

export const NEUTRAL = { name: '중립', color: '#a09276', emblem: '🏳️' };

export function factionInfo(id) {
  return FACTIONS[id] || NEUTRAL;
}
