// 기술: 전투 기술(전투에서 발동)과 내정 기술(지금 적용).
// 내정 효과 키: gov 태수일 때 금 배율, devCost 개발비 배율, recruit 징병량 배율, train 훈련 배율, patrol 순찰 배율,
//   search 탐색 확률 가산, persuade 등용·설득 확률 가산, morale 태수일 때 민심 목표 가산
export const SKILLS = {
  // 전투
  charge: { name: '돌격', kind: 'battle', desc: '기병의 첫 돌격이 큰 피해를 준다.' },
  volley: { name: '일제사격', kind: 'battle', desc: '화살비로 적 전열 전체에 피해를 준다.' },
  shieldwall: { name: '방패벽', kind: 'battle', desc: '받는 피해를 크게 줄인다.' },
  ambush: { name: '매복', kind: 'battle', desc: '숲·산에서 첫 라운드에 기습한다.' },
  valor: { name: '용맹', kind: 'battle', desc: '무용이 높을수록 일기토와 정면 대결에 강하다.' },
  command: { name: '지휘', kind: 'battle', desc: '같은 편 카드 모두의 공격이 오른다.' },
  terror: { name: '공포', kind: 'battle', desc: '적의 사기를 꺾는다.' },
  sorcery: { name: '마술', kind: 'battle', desc: '지력으로 적 카드 하나를 강하게 친다.' },
  light: { name: '빛의 권능', kind: 'battle', desc: '어둠의 적에게 큰 피해를 주고 아군 사기를 올린다.' },
  unyielding: { name: '불굴', kind: 'battle', desc: '병력이 줄수록 더 강해진다.' },
  sniper: { name: '명궁', kind: 'battle', desc: '적 장수를 노려 부상시킬 확률이 높다.' },
  siegecraft: { name: '공성술', kind: 'battle', desc: '성벽 보정을 무시한다.' },
  beast: { name: '거수', kind: 'battle', desc: '거대한 짐승이나 거인이 적진을 짓밟는다.' },
  stealth: { name: '은신', kind: 'battle', desc: '공격받을 확률이 낮다.' },
  rally: { name: '재집결', kind: 'battle', desc: '라운드마다 병력을 조금 되찾는다.' },
  // 내정
  steward: { name: '치세', kind: 'domestic', fx: { gov: 0.15 }, desc: '태수일 때 금 수입 +15%.' },
  builder: { name: '축성', kind: 'domestic', fx: { devCost: 0.75 }, desc: '개발 비용 −25%.' },
  levy: { name: '모병', kind: 'domestic', fx: { recruit: 1.3 }, desc: '징병량 +30%.' },
  drill: { name: '조련', kind: 'domestic', fx: { train: 1.5 }, desc: '훈련 효과 +50%.' },
  benevolent: { name: '인덕', kind: 'domestic', fx: { patrol: 1.5, morale: 6 }, desc: '순찰 +50%, 태수일 때 민심이 더 오른다.' },
  lore: { name: '박식', kind: 'domestic', fx: { search: 0.15 }, desc: '탐색 확률 +15%p.' },
  eloquence: { name: '언변', kind: 'domestic', fx: { persuade: 0.2 }, desc: '등용·설득 확률 +20%p.' },
  trade: { name: '상재', kind: 'domestic', fx: { gov: 0.25 }, desc: '태수일 때 금 수입 +25%.' },
  foresight: { name: '예지', kind: 'domestic', fx: { search: 0.1, morale: 4 }, desc: '먼 일을 내다본다. 탐색 +10%p, 민심 +.' },
  dread: { name: '공포 통치', kind: 'domestic', fx: { recruit: 1.4, patrol: 0.6 }, desc: '징병 +40%, 순찰 효과 −40%.' },
  guile: { name: '간계', kind: 'domestic', fx: { persuade: 0.15, search: 0.05 }, desc: '속삭임으로 사람을 흔든다. 설득 +15%p.' },
};

// 장수별 기술 [전투, 내정]
export const OFFICER_SKILLS = {
  denethor: ['command', 'steward'], boromir: ['valor', 'levy'], faramir: ['ambush', 'benevolent'], imrahil: ['charge', 'steward'],
  beregond: ['shieldwall', null], hirluin: ['shieldwall', 'levy'], angbor: ['unyielding', null],
  theoden: ['charge', 'benevolent'], eomer: ['charge', 'drill'], eowyn: ['valor', 'benevolent'], theodred: ['charge', null],
  erkenbrand: ['shieldwall', 'builder'], gamling: ['rally', null], grimbold: ['charge', null], elfhelm: ['command', 'drill'],
  elrond: ['light', 'foresight'], glorfindel: ['light', null], elladan: ['charge', 'lore'], erestor: ['volley', 'lore'], halbarad: ['stealth', 'lore'],
  galadriel: ['light', 'foresight'], celeborn: ['volley', 'steward'], haldir: ['sniper', null], rumil: ['stealth', null],
  thranduil: ['volley', 'steward'], legolas: ['sniper', 'eloquence'], feren: ['ambush', null],
  dain: ['shieldwall', 'builder'], gimli: ['valor', 'builder'], gloin: ['unyielding', 'trade'], dwalin: ['valor', 'drill'], thorin3: ['shieldwall', 'builder'],
  brand: ['volley', 'trade'], bard2: ['sniper', null], grimbeorn: ['beast', null], 'lake-master': [null, 'trade'],
  sauron: ['terror', 'dread'], 'witch-king': ['terror', 'dread'], khamul: ['terror', 'guile'], mouth: ['terror', 'eloquence'],
  gothmog: ['command', 'levy'], gorbag: ['rally', 'levy'], shagrat: ['valor', 'levy'], grishnakh: ['stealth', null],
  saruman: ['sorcery', 'guile'], grima: [null, 'guile'], ugluk: ['unyielding', 'drill'], mauhur: ['ambush', null], broga: ['charge', 'levy'], sharku: ['charge', null],
  surad: ['beast', 'steward'], ankar: ['siegecraft', 'trade'], tark: ['beast', 'drill'], kuzam: ['sorcery', 'eloquence'], zamira: ['volley', null],
  borgast: ['charge', 'levy'], ulfang: ['valor', null], karden: ['charge', 'drill'], iret: ['sorcery', 'lore'], osto: ['charge', null],
  gandalf: ['light', 'lore'], aragorn: ['command', 'benevolent'], frodo: ['stealth', 'eloquence'], sam: ['unyielding', 'benevolent'],
  merry: ['stealth', null], pippin: ['stealth', 'eloquence'], radagast: ['beast', 'lore'], treebeard: ['beast', 'builder'],
  beorn: ['beast', null], gollum: ['stealth', 'guile'],
  arwen: ['light', 'benevolent'], mablung: ['ambush', null], forlong: ['valor', 'levy'], hama: ['shieldwall', null], orophin: ['sniper', null],
  bofur: ['unyielding', 'trade'], shelob: ['beast', 'dread'], lugdush: ['unyielding', null], hasharin: ['charge', null],
  cirdan: ['light', 'foresight'], bilbo: ['stealth', 'lore'], gwaihir: ['beast', 'foresight'], ghan: ['ambush', 'lore'], 'king-dead': ['terror', null],
};

// 인연: 같은 도시에 있으면 충성 목표 +5, 함께 출전하면 서로 피해 +10%
export const BONDS = [
  { a: 'legolas', b: 'gimli', name: '뜻밖의 우정' },
  { a: 'elrond', b: 'arwen', name: '아버지와 딸' },
  { a: 'aragorn', b: 'arwen', name: '저녁별의 약속' },
  { a: 'faramir', b: 'mablung', name: '이실리엔 순찰대' },
  { a: 'theoden', b: 'hama', name: '왕과 문지기' },
  { a: 'haldir', b: 'orophin', name: '형제 파수꾼' },
  { a: 'frodo', b: 'bilbo', name: '삼촌과 조카' },
  { a: 'gimli', b: 'bofur', name: '산의 친구' },
  { a: 'gandalf', b: 'gwaihir', name: '바람의 빚' },
  { a: 'aragorn', b: 'king-dead', name: '맹세의 주인' },
  { a: 'imrahil', b: 'forlong', name: '남쪽 영주들' },
  { a: 'surad', b: 'hasharin', name: '왕과 검은 뱀' },
  { a: 'ugluk', b: 'lugdush', name: '하얀 손의 대장들' },
  { a: 'boromir', b: 'faramir', name: '데네소르의 아들들' },
  { a: 'denethor', b: 'boromir', name: '섭정과 맏아들' },
  { a: 'theoden', b: 'eomer', name: '왕과 조카' },
  { a: 'eomer', b: 'eowyn', name: '오누이' },
  { a: 'theoden', b: 'theodred', name: '왕과 왕자' },
  { a: 'erkenbrand', b: 'gamling', name: '나팔산성의 수비대' },
  { a: 'elrond', b: 'elladan', name: '아버지와 쌍둥이' },
  { a: 'elrond', b: 'glorfindel', name: '깊은골의 주인과 영주' },
  { a: 'galadriel', b: 'celeborn', name: '황금 숲의 부부' },
  { a: 'haldir', b: 'rumil', name: '형제 파수꾼' },
  { a: 'thranduil', b: 'legolas', name: '왕과 왕자' },
  { a: 'dain', b: 'thorin3', name: '왕과 후계자' },
  { a: 'gimli', b: 'gloin', name: '아버지와 아들' },
  { a: 'brand', b: 'bard2', name: '데일의 부자' },
  { a: 'grimbeorn', b: 'beorn', name: '곰 일족' },
  { a: 'aragorn', b: 'halbarad', name: '북부 순찰자' },
  { a: 'aragorn', b: 'gandalf', name: '오랜 벗' },
  { a: 'frodo', b: 'sam', name: '주인과 정원사' },
  { a: 'merry', b: 'pippin', name: '말썽꾼 사촌' },
  { a: 'gandalf', b: 'radagast', name: '이스타리' },
  { a: 'saruman', b: 'grima', name: '주인과 뱀혓바닥' },
  { a: 'sauron', b: 'witch-king', name: '주인과 반지악령' },
  { a: 'witch-king', b: 'gothmog', name: '모르굴의 군세' },
  { a: 'gorbag', b: 'shagrat', name: '앙숙' },
  { a: 'surad', b: 'tark', name: '왕과 조련사' },
  { a: 'borgast', b: 'ulfang', name: '족장과 도끼' },
  { a: 'boromir', b: 'faramir', name: '형제' },
  { a: 'faramir', b: 'eowyn', name: '치유의 집' },
  { a: 'legolas', b: 'gimli', name: '뜻밖의 우정' },
];

export const bondsOf = id => BONDS.filter(b => b.a === id || b.b === id).map(b => ({ ...b, other: b.a === id ? b.b : b.a }));
export const skillsOf = id => (OFFICER_SKILLS[id] || []).filter(Boolean).map(k => ({ id: k, ...SKILLS[k] }));
export const domesticFx = id => {
  const k = (OFFICER_SKILLS[id] || [])[1];
  return (k && SKILLS[k].fx) || {};
};

// 장수의 진영 성향: 등용·충성에 쓴다. free 자유, shadow 어둠, any 어디든
export const ALLEGIANCE = {
  gandalf: 'free', aragorn: 'free', frodo: 'free', sam: 'free', merry: 'free', pippin: 'free',
  radagast: 'free', treebeard: 'free', beorn: 'free', gollum: 'any',
  cirdan: 'free', bilbo: 'free', gwaihir: 'free', ghan: 'free', 'king-dead': 'any',
};
