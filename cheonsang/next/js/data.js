// 게임 데이터. 밸런스 조정은 이 파일에서 한다.
import { AB } from './env.js';

import { EX_UNITS } from './explore-data.js';
export const START_YEAR = 1588;

export const FACTIONS = {
  joseon: { name: '조선', color: '#3f6fb5', basePower: 90 },
  ming:   { name: '명',   color: '#b8452f', basePower: 120 },
  japan:  { name: '일본', color: '#6b4a9b', basePower: 105 },
  jurchen:{ name: '여진', color: '#4f7d4a', basePower: 75 },
  ryukyu: { name: '류큐', color: '#2f8f8f', basePower: 30, neutral: true },
  luzon:  { name: '루손', color: '#a07a2a', basePower: 30, neutral: true },
  daiviet:{ name: '대월', color: '#d07a3c', basePower: 40, neutral: true },
  siam:   { name: '시암', color: '#b0346a', basePower: 45, neutral: true },
  portugal:{ name: '포르투갈', color: '#8a93a3', basePower: 25, neutral: true },
  banten: { name: '반텐', color: '#9b7b5a', basePower: 30, neutral: true },
};

export const RANKS = {
  joseon: ['평민', '참봉', '주부', '당상관', '판서'],
  ming:   ['평민', '9품 관원', '6품 주사', '3품 참정', '대학사'],
  japan:  ['평민', '조두', '무사 대장', '가로', '부교'],
  jurchen:['평민', '니루 장', '잘란 장', '구사 장', '버일러'],
  ryukyu: ['평민', '사토누시', '친운', '우에카타', '삼사관'],
  luzon:  ['평민', '통역', '상관 서기', '상관장', '총독 고문'],
  daiviet:['평민', '통사', '현승', '시랑', '상서'],
  siam:   ['평민', '쿤', '루앙', '프라', '짜오프라야'],
  portugal:['평민', '통역', '상관 서기', '카피탕 대리', '카피탕 모르'],
  banten: ['평민', '항무 서기', '샤반다르', '파티', '술탄 고문'],
};
export const RANK_MERIT = [0, 150, 450, 1100, 2300];   // 2026-12-16 출전 6명 Lv60·7명 Lv100·8명 Lv140 무렵 (오행진 봇의 그 레벨 공적). 그 전: 1000·2500·5500
// (옛)    // 2026-12-15 최고 관직이 Lv200까지 안 닿던 것: 1500·3500·7500 → 1000·2500·5500 (사냥 공적 레벨÷20과 함께)
// (앞선 메모) 2026-12-15: 1단계 500→200 (4장 「관직 1단계」에서 한 달 넘게 멈추던 것). 평소 사냥 공적 +1과 함께   // 새 시대: 1년 속도에 맞춰 지난 판(v0.32)의 2.5배
export const RANK_MERIT_V1 = [0, 100, 300, 700, 1500];   // v0.31까지의 문턱 (옛 저장의 관직 지키기용)
// 난이도 (v0.32): 적 능력치 배수, 전투·의뢰·견문 돈 보상 배수, 세금 기본
export const DIFF = { foe: 1.18, gold: 0.85, tax: 0.06, taxHostile: 0.16 };
// 관직 3단계부터는 그 나라 편으로 전쟁에 한 번 이상 나서야 하고, 최고 관직은 그 나라 편에서 공성전·수성전을 이겨야 오른다
export const RANK_REQ = { 2: { key: 'event', text: '이 나라 도시의 사건 하나 해결 (견문)' }, 3: { key: 'war', text: '이 나라 편으로 전쟁에 한 번 참전' }, 4: { key: 'siege', text: '이 나라 편에서 공성전·수성전 승리' } };
export const OLD_RANK_MERIT = [0, 30, 90, 200, 400];   // 옛 저장: 이미 오른 관직은 그대로 둔다

// 지도 좌표 (viewBox -130 0 510 960). 남쪽으로 대월·시암·반텐까지
// 지도 그림(assets/map.webp, 1020×1734, tools/make_map.cjs)의 좌표 ÷ 2. 조선·명·일본을 크게, 남방을 아래에 줄여 붙인 게임 지도 (v0.27)
export const MAP_BOX = { x: 0, y: 0, w: 510, h: 867, img: AB + 'map.webp' };
// 지도 위 나라 이름 (v0.27): [글자, x, y, 크기, 세로, 바다 위]
export const MAP_LABELS = [
  ['朝鮮', 366, 214, 26, 1], ['大明', 70, 250, 42, 1], ['日本', 482, 436, 26, 1, 1], ['建州女直', 392, 58, 15],
  ['琉球', 352, 538, 12, 0, 1], ['呂宋', 352, 660, 12, 0, 1], ['大越', 76, 640, 12, 1], ['暹羅', 18, 690, 12, 1], ['萬丹', 232, 840, 12], ['南洋', 196, 700, 18, 0, 1],
];
export const CITIES = {
  hanyang:  { name: '한양',     hanja: '漢陽', owner: 'joseon', x: 325, y: 288, hue: 200 },
  busanpo:  { name: '부산포',   hanja: '釜山浦', owner: 'joseon', x: 388, y: 368, hue: 20 },
  pyongyang:{ name: '평양',     hanja: '平壤', owner: 'joseon', x: 305, y: 228, hue: 215, lab: 'w' },
  uiju:     { name: '의주',     hanja: '義州', owner: 'joseon', x: 300, y: 178, hue: 190 },
  beijing:  { name: '북경',     hanja: '北京', owner: 'ming',   x: 150, y: 130, hue: 0 },
  nanjing:  { name: '남경',     hanja: '南京', owner: 'ming',   x: 172, y: 330, hue: 40 },
  hangzhou: { name: '항주',     hanja: '杭州', owner: 'ming',   x: 208, y: 392, hue: 120 },
  guangzhou:{ name: '광주',     hanja: '廣州', owner: 'ming',   x: 128, y: 570, hue: 10, lab: 'w' },
  nagasaki: { name: '나가사키', hanja: '長崎', owner: 'japan',  x: 380, y: 448, hue: 190 },
  osaka:    { name: '오사카',   hanja: '大坂', owner: 'japan',  x: 452, y: 382, hue: 340 },
  kyoto:    { name: '교토',     hanja: '京都', owner: 'japan',  x: 466, y: 350, hue: 30, lab: 'w' },
  edo:      { name: '에도',     hanja: '江戶', owner: 'japan',  x: 496, y: 318, hue: 160, lab: 'w' },
  geonju:   { name: '건주',     hanja: '建州', owner: 'jurchen', x: 300, y: 95, hue: 100 },
  naha:     { name: '나하',     hanja: '那覇', owner: 'ryukyu', x: 317, y: 507, hue: 170 },
  luzon:    { name: '마닐라',   hanja: '呂宋', owner: 'luzon',  x: 305, y: 688, hue: 50 },
  macau:    { name: '마카오',   hanja: '澳門', owner: 'portugal', x: 98, y: 594, hue: 220 },
  hoian:    { name: '호이안',   hanja: '會安', owner: 'daiviet', x: 100, y: 688, hue: 45 },
  ayutthaya:{ name: '아유타야', hanja: '大城', owner: 'siam',   x: 40, y: 742, hue: 35 },
  banten:   { name: '반텐',     hanja: '萬丹', owner: 'banten', x: 125, y: 826, hue: 80 },
};

// [a, b, 일수, 뱃길 여부]
// [도시, 도시, 날 수, 뱃길, 지도에서 휘어 지나갈 점(선택)]
export const ROUTES = [
  // 조선 (육로)
  ['hanyang', 'busanpo', 4, false],
  ['pyongyang', 'hanyang', 3, false],
  ['pyongyang', 'uiju', 3, false],
  ['uiju', 'geonju', 4, false],
  ['pyongyang', 'geonju', 5, false],
  // 조선 ↔ 명 (요동 육로, 서해 뱃길)
  ['uiju', 'beijing', 7, false],
  ['hanyang', 'beijing', 7, true, [258, 214]],
  ['hanyang', 'nanjing', 6, true],
  ['geonju', 'beijing', 7, false],
  // 명 (운하·해안 육로)
  ['nanjing', 'beijing', 7, false],
  ['nanjing', 'hangzhou', 3, false],
  ['hangzhou', 'guangzhou', 9, false],
  ['guangzhou', 'macau', 2, false],
  ['guangzhou', 'hoian', 8, false, [62, 622]],
  // 대한해협 · 일본
  ['busanpo', 'nagasaki', 3, true],
  ['busanpo', 'osaka', 4, true, [424, 398]],
  ['osaka', 'nagasaki', 4, true, [428, 410]],
  ['nagasaki', 'kyoto', 5, false],
  ['osaka', 'kyoto', 1, false],
  ['kyoto', 'edo', 4, false],
  ['osaka', 'edo', 4, true, [492, 382]],
  ['edo', 'naha', 6, true, [460, 452]],   // 류큐 사절이 에도로 오가던 바닷길
  ['edo', 'luzon', 9, true, [450, 540]],  // 마닐라 갤리언이 우라가에 들르던 바닷길
  // 동중국해 · 류큐
  ['hangzhou', 'nagasaki', 5, true],
  ['nagasaki', 'naha', 4, true],
  ['hangzhou', 'naha', 5, true],
  // 남쪽 바다
  ['naha', 'luzon', 5, true],
  ['macau', 'hangzhou', 6, true, [210, 500]],
  ['macau', 'naha', 6, true, [240, 522]],
  ['macau', 'luzon', 4, true],
  ['macau', 'hoian', 4, true],
  ['hoian', 'ayutthaya', 7, false],
  ['hoian', 'banten', 8, true],
  ['ayutthaya', 'banten', 8, true],
  ['banten', 'luzon', 9, true, [318, 785]],
];
export const FERRY_FEE = 40;
export const CART = [60, 90, 130, 180, 250];
export const CART_COST = [2000, 6000, 15000, 40000];

export const GOODS = {
  rice:      { name: '쌀',     icon: '米', base: 14 },
  salt:      { name: '소금',   icon: '鹽', base: 22 },
  ginseng:   { name: '인삼',   icon: '蔘', base: 300 },
  silk:      { name: '비단',   icon: '絹', base: 220 },
  tea:       { name: '차',     icon: '茶', base: 90 },
  porcelain: { name: '도자기', icon: '瓷', base: 160 },
  paper:     { name: '종이',   icon: '紙', base: 40 },
  silver:    { name: '은',     icon: '銀', base: 380 },
  sword:     { name: '도검',   icon: '刀', base: 250 },
  gunpowder: { name: '화약',   icon: '藥', base: 170 },
  spice:     { name: '향신료', icon: '椒', base: 230 },
  herbs:     { name: '약재',   icon: '草', base: 70 },
  fur:       { name: '모피',   icon: '皮', base: 210 },
  sugar:     { name: '흑당',   icon: '糖', base: 85 },
  agarwood:  { name: '침향',   icon: '沈', base: 280 },
  ivory:     { name: '상아',   icon: '象', base: 320 },
  sappan:    { name: '소목',   icon: '蘇', base: 70 },
  glass:     { name: '유리그릇', icon: '璃', base: 260 },
  pepper:    { name: '후추',   icon: '胡', base: 120 },
};

// 도시별 가격 배율. 1보다 작으면 특산품(싸게 삼), 크면 귀한 물건.
export const PRICE_MULT = {
  hanyang:  { rice: 1.0, salt: 1.2, ginseng: 0.6, silk: 1.5, tea: 1.4, porcelain: 0.85, paper: 0.6, silver: 1.4, sword: 1.4, gunpowder: 1.4, spice: 1.8, herbs: 0.9, fur: 1.4, sugar: 1.6, agarwood: 1.9, ivory: 1.9, sappan: 1.7, glass: 1.9, pepper: 1.8 },
  busanpo:  { rice: 1.1, salt: 0.7, ginseng: 0.7, silk: 1.6, tea: 1.4, porcelain: 1.1, paper: 0.8, silver: 1.3, sword: 1.3, gunpowder: 1.5, spice: 1.7, herbs: 0.8, fur: 1.5, sugar: 1.5, agarwood: 1.8, ivory: 1.9, sappan: 1.6, glass: 1.8, pepper: 1.7 },
  beijing:  { rice: 1.2, salt: 1.0, ginseng: 1.5, silk: 0.8, tea: 0.9, porcelain: 0.9, paper: 1.3, silver: 1.7, sword: 1.4, gunpowder: 0.8, spice: 1.4, herbs: 0.85, fur: 1.3, sugar: 1.4, agarwood: 1.5, ivory: 1.4, sappan: 1.4, glass: 1.7, pepper: 1.5 },
  hangzhou: { rice: 0.8, salt: 0.8, ginseng: 1.7, silk: 0.6, tea: 0.6, porcelain: 0.65, paper: 1.1, silver: 1.7, sword: 1.5, gunpowder: 1.1, spice: 1.0, herbs: 1.0, fur: 1.8, sugar: 1.0, agarwood: 1.3, ivory: 1.3, sappan: 1.2, glass: 1.6, pepper: 1.2 },
  nagasaki: { rice: 1.1, salt: 1.1, ginseng: 1.9, silk: 1.8, tea: 1.3, porcelain: 1.7, paper: 1.3, silver: 0.6, sword: 0.85, gunpowder: 0.9, spice: 0.65, herbs: 1.4, fur: 1.7, sugar: 1.2, agarwood: 1.4, ivory: 1.5, sappan: 1.3, glass: 1.2, pepper: 1.0 },
  kyoto:    { rice: 1.0, salt: 1.2, ginseng: 1.8, silk: 1.7, tea: 1.0, porcelain: 1.6, paper: 1.0, silver: 0.75, sword: 0.6, gunpowder: 1.2, spice: 1.3, herbs: 1.5, fur: 1.6, sugar: 1.5, agarwood: 1.8, ivory: 1.7, sappan: 1.5, glass: 1.6, pepper: 1.5 },
  geonju:   { rice: 1.4, salt: 1.6, ginseng: 0.55, silk: 1.9, tea: 1.7, porcelain: 1.8, paper: 1.6, silver: 1.5, sword: 1.6, gunpowder: 1.8, spice: 2.0, herbs: 0.8, fur: 0.5, sugar: 1.9, agarwood: 2.0, ivory: 2.0, sappan: 1.9, glass: 2.0, pepper: 2.0 },
  naha:     { rice: 1.2, salt: 0.9, ginseng: 1.8, silk: 1.3, tea: 1.2, porcelain: 1.3, paper: 1.4, silver: 1.2, sword: 1.5, gunpowder: 1.4, spice: 0.9, herbs: 1.1, fur: 1.9, sugar: 0.5, agarwood: 1.2, ivory: 1.3, sappan: 1.1, glass: 1.5, pepper: 1.1 },
  luzon:    { rice: 0.9, salt: 1.1, ginseng: 2.1, silk: 1.9, tea: 1.6, porcelain: 1.9, paper: 1.6, silver: 0.5, sword: 1.7, gunpowder: 1.0, spice: 0.55, herbs: 1.2, fur: 2.0, sugar: 0.8, agarwood: 1.2, ivory: 1.2, sappan: 1.1, glass: 1.0, pepper: 0.9 },
  pyongyang: { rice: 0.9, salt: 1.3, ginseng: 0.65, silk: 1.5, tea: 1.5, porcelain: 1.0, paper: 0.7, silver: 1.4, sword: 1.3, gunpowder: 1.5, spice: 1.9, herbs: 0.8, fur: 0.9, sugar: 1.7, agarwood: 2.0, ivory: 2.0, sappan: 1.8, glass: 2.0, pepper: 1.9 },
  uiju: { rice: 1.2, salt: 1.4, ginseng: 0.6, silk: 1.2, tea: 1.3, porcelain: 1.2, paper: 0.9, silver: 1.2, sword: 1.5, gunpowder: 1.6, spice: 1.9, herbs: 0.9, fur: 0.6, sugar: 1.8, agarwood: 1.9, ivory: 1.9, sappan: 1.9, glass: 2.0, pepper: 1.9 },
  nanjing: { rice: 0.85, salt: 0.9, ginseng: 1.6, silk: 0.65, tea: 0.8, porcelain: 0.7, paper: 0.7, silver: 1.6, sword: 1.3, gunpowder: 0.9, spice: 1.2, herbs: 0.9, fur: 1.6, sugar: 1.1, agarwood: 1.4, ivory: 1.3, sappan: 1.3, glass: 1.7, pepper: 1.3 },
  guangzhou: { rice: 0.9, salt: 0.8, ginseng: 1.8, silk: 0.8, tea: 0.75, porcelain: 0.75, paper: 1.0, silver: 1.8, sword: 1.5, gunpowder: 1.2, spice: 0.9, herbs: 1.0, fur: 2.0, sugar: 0.6, agarwood: 1.0, ivory: 1.1, sappan: 1.0, glass: 1.3, pepper: 0.95 },
  macau: { rice: 1.3, salt: 1.1, ginseng: 1.9, silk: 0.9, tea: 0.9, porcelain: 0.9, paper: 1.3, silver: 0.8, sword: 1.4, gunpowder: 0.8, spice: 0.8, herbs: 1.3, fur: 2.0, sugar: 1.0, agarwood: 1.1, ivory: 1.0, sappan: 1.1, glass: 0.55, pepper: 0.8 },
  osaka: { rice: 0.85, salt: 1.0, ginseng: 1.8, silk: 1.6, tea: 1.1, porcelain: 1.5, paper: 0.9, silver: 0.8, sword: 0.75, gunpowder: 1.0, spice: 1.3, herbs: 1.4, fur: 1.6, sugar: 1.4, agarwood: 1.7, ivory: 1.8, sappan: 1.6, glass: 1.8, pepper: 1.5 },
  edo: { rice: 0.8, salt: 1.3, ginseng: 2.0, silk: 1.8, tea: 1.2, porcelain: 1.7, paper: 1.1, silver: 0.9, sword: 0.8, gunpowder: 1.3, spice: 1.6, herbs: 1.5, fur: 1.1, sugar: 1.7, agarwood: 2.0, ivory: 2.0, sappan: 1.9, glass: 2.0, pepper: 1.8 },
  hoian: { rice: 0.8, salt: 0.9, ginseng: 2.0, silk: 0.9, tea: 1.1, porcelain: 1.3, paper: 1.4, silver: 1.4, sword: 1.6, gunpowder: 1.5, spice: 0.8, herbs: 0.9, fur: 2.0, sugar: 0.6, agarwood: 0.45, ivory: 0.9, sappan: 0.8, glass: 1.6, pepper: 0.9 },
  ayutthaya: { rice: 0.6, salt: 1.0, ginseng: 2.1, silk: 1.5, tea: 1.5, porcelain: 1.4, paper: 1.6, silver: 1.3, sword: 1.6, gunpowder: 1.6, spice: 0.8, herbs: 0.9, fur: 0.8, sugar: 0.8, agarwood: 0.8, ivory: 0.45, sappan: 0.45, glass: 1.7, pepper: 1.0 },
  banten: { rice: 1.0, salt: 1.2, ginseng: 2.2, silk: 1.7, tea: 1.6, porcelain: 1.5, paper: 1.7, silver: 1.5, sword: 1.7, gunpowder: 1.5, spice: 0.5, herbs: 1.0, fur: 2.2, sugar: 0.8, agarwood: 0.9, ivory: 1.1, sappan: 1.0, glass: 1.5, pepper: 0.4 },
};

// 전쟁 특수: 교전국 도시에서 오르는 물건
export const WAR_BOOM = { gunpowder: 2.2, sword: 1.8, rice: 1.5, herbs: 1.6 };
// 2026-12-16 전쟁으로 도시 주인은 바뀌지 않는다. 이긴 나라는 싸운 도시에서 days일 동안 그 나라 관직이 있는 상인의 세금을 tax만큼 깎아 준다(교역 특혜·조공).
// 이긴 편 참전자: 포상(돈·공적) + 승전 상자(이번 전쟁 공적 box 이상이면 그 상자) + 그 도시 세금 없음 days일(전쟁 공신)
export const WAR_SPOIL = { days: 60, tax: 0.025, box: [[150, 3], [50, 2], [0, 1]] };

// 병종 상성: inf(보병) > cav(기병) > rng(원거리) > inf, mag(술법)은 중립
export const CLASS = {
  inf: { name: '보병', beats: 'cav' },
  cav: { name: '기병', beats: 'rng' },
  rng: { name: '원거리', beats: 'inf' },
  mag: { name: '술법', beats: null },
};

// ---------- 역할 (v0.13): 상성 대신 부대 안에서 맡는 일 ----------
export const ROLES = {
  grd: { name: '방패', icon: '盾', front: true, desc: '적의 공격을 끌어온다(앞줄에서 노림 받기 쉬움). 막기 능력치만큼 공격을 막아 피해를 절반으로' },
  asl: { name: '돌격', icon: '突', front: true, desc: '앞줄에서 세게 친다. 관통 능력치만큼 적 방어를 무시한다. 뒷줄에 서면 힘이 빠진다' },
  sht: { name: '사격', icon: '射', front: false, desc: '뒷줄에서 쏜다. 치명 확률과 치명피해가 높다. 앞줄이 버티는 동안 근접 적에게 잘 맞지 않는다' },
  tac: { name: '책사', icon: '策', front: false, desc: '때린 적을 6초 동안 약하게 만든다 (약화력만큼 방어 −, 그 절반만큼 공격 −)' },
  med: { name: '의원', icon: '醫', front: false, desc: '차례마다 가장 다친 아군을 치료한다 (공격력 × 치유력). 다친 이가 없으면 공격. 뒷줄에 둬야 제대로 치료하고(앞줄이면 절반), 의원이 여럿이면 각자 치료가 줄어든다' },
};
export const ROLE_ORDER = ['grd', 'asl', 'sht', 'tac', 'med'];
// 고를 수 있는 필살기 (v0.24): [Lv15에 열림, Lv40에 열림]. 본래 필살기는 늘 고를 수 있다
export const ROLE_SKILLS = { grd: ['shieldbash', 'fortress'], asl: ['whirlcut', 'breach'], sht: ['aimshot', 'arrowrain'], tac: ['rallycry', 'focusfire'], med: ['mend', 'bless'] };
export const SKILL_SLOT_LV = [15, 40];
// 필살기의 쓰임새 (고를 때 보여 줌)
export const SKILL_USE = { single: '센 적 하나', multi: '여럿을 고루', all: '무리 전체', heal: '버티기', guard: '버티기' };
// 병종에 role이 없으면: 회복 필살기 → 의원, 방어 필살기 → 방패, 그 밖엔 무기 갈래로 (보병·기병 돌격, 원거리 사격, 술법 책사)
const CLS_ROLE = { inf: 'asl', cav: 'asl', rng: 'sht', mag: 'tac' };
// 2026-12-16 적에게도 방패(곰·악어·들코끼리·강시)와 의원(여우 요괴·마지문·피 폽)을 둔다: 적 편성에 앞줄·뒷줄이 생기게
export function roleOf(D) {
  if (!D) return 'asl';
  if (D.role) return D.role;
  const k = SKILLS[D.skill]?.kind;
  return k === 'heal' ? 'med' : k === 'guard' ? 'grd' : CLS_ROLE[D.cls] || 'asl';
}
// 부대 편성 효과: 출전 파티의 역할 수로 켜진다
export const FORMATIONS = [   // 2026-12-15 진형마다 단점(bad)을 붙임. 겹쳐 켜지면 장점·단점 모두 더한다
  { id: 'wall',   name: '철벽진', need: { grd: 2 }, desc: '아군 전체 방어 +15%', bad: '아군 빠르기 −5%' },
  { id: 'charge', name: '돌격진', need: { asl: 3 }, desc: '돌격 공격 +15%, 빠르기 +10%', bad: '돌격 방어 −10%' },
  { id: 'fire',   name: '화력진', need: { sht: 3 }, desc: '사격 공격 +15%', bad: '아군 전체 방어 −5%' },
  { id: 'plot',   name: '연환계', need: { tac: 2 }, desc: '책사의 약화가 더 깊고(약화력 +10%) 길다(9초)', bad: '아군 공격 −5%' },
  { id: 'cure',   name: '의술',   need: { med: 2 }, desc: '치료량 +30%', bad: '아군 공격 −5%' },
  { id: 'five',   name: '오행진', need: { grd: 1, asl: 1, sht: 1, tac: 1, med: 1 }, desc: '다섯 역할이 다 있으면 아군 전체 공격·방어 +10%', bad: '' },
];

// 역할 목록(['grd','asl',...])으로 켜지는 편성 효과
export function formationsOf(roles) {
  const n = {}; for (const r of roles) n[r] = (n[r] || 0) + 1;
  return FORMATIONS.filter(F => Object.entries(F.need).every(([r, k]) => (n[r] || 0) >= k));
}

// 스킬: kind = all(전체 공격) / multi(무작위 n회) / single(강타) / heal(전체 회복) / guard(아군 방어 상승) / rally(아군 공격 상승)
export const SKILLS = {
  volley:   { name: '연사',       kind: 'multi', n: 3, power: 1.0 },
  vajra:    { name: '금강진',     kind: 'guard', power: 0.4, heal: 0.15 },
  charge:   { name: '장창 돌격',   kind: 'single', power: 2.4 },
  wall:     { name: '방패벽',     kind: 'guard', power: 0.55 },
  talisman: { name: '부적 치유',   kind: 'heal', power: 0.35 },
  salvo:    { name: '일제사격',   kind: 'single', power: 2.8 },
  iai:      { name: '거합',       kind: 'single', power: 3.0 },
  horsebow: { name: '기사',       kind: 'multi', n: 4, power: 0.9 },
  crane:    { name: '학익진',     kind: 'all', power: 1.7, rally: 0.3 },
  redrobe:  { name: '홍의 돌격',   kind: 'multi', n: 4, power: 1.75 },
  mandarin: { name: '원앙진',     kind: 'all', power: 1.4, guard: 0.4 },
  foxfire:  { name: '여우불',     kind: 'all', power: 1.9 },
  club:     { name: '도깨비방망이', kind: 'single', power: 3.6 },
  gale:     { name: '천구풍',     kind: 'all', power: 1.6 },
  slash:    { name: '일섬',       kind: 'single', power: 2.6 },
  arrow3:   { name: '삼연시',     kind: 'multi', n: 3, power: 1.2 },
  thunder:  { name: '뇌전부',     kind: 'all', power: 1.4 },
  claw:     { name: '할퀴기',     kind: 'single', power: 2.0 },
  howl:     { name: '포효',       kind: 'all', power: 1.1 },
  cleave:   { name: '회전 도끼',   kind: 'all', power: 1.1 },
  staff:    { name: '봉술 연타',   kind: 'multi', n: 5, power: 0.75 },
  musket:   { name: '일제 장전',   kind: 'single', power: 3.2 },
  roar:     { name: '산군의 포효', kind: 'all', power: 1.7, rally: 0.2 },
  cloudcut: { name: '백운검',     kind: 'multi', n: 3, power: 1.7 },
  starfall: { name: '칠성부',     kind: 'all', power: 1.2, rally: 0.25 },
  kensei:   { name: '무명검',     kind: 'single', power: 3.8 },
  falcon:   { name: '해동청',     kind: 'multi', n: 4, power: 1.35 },
  tidal:    { name: '노도 연타',   kind: 'multi', n: 6, power: 0.9 },
  culverin: { name: '남만 대포',   kind: 'all', power: 1.45 },
  // 새 일반 병종 필살기
  lancer:     { name: '돌격 창',     kind: 'single', power: 2.6 },
  hwacha:     { name: '화차',       kind: 'all', power: 1.0 },
  ironhorse:  { name: '철기 돌파',   kind: 'multi', n: 3, power: 1.15 },
  cannon:     { name: '불랑기포',   kind: 'all', power: 1.05 },
  yari:       { name: '창 찌르기',   kind: 'multi', n: 2, power: 1.4 },
  smoke:      { name: '연막 표창',   kind: 'multi', n: 4, power: 0.95 },
  scheme:     { name: '방략 지휘',   kind: 'all', power: 0.85, rally: 0.1 },
  ruse:       { name: '반간계',     kind: 'multi', n: 3, power: 1.05 },
  takeba:     { name: '죽속 방벽',   kind: 'guard', power: 0.5 },
  hora:       { name: '법라 기도',   kind: 'heal', power: 0.33 },
  ironwall:   { name: '철갑 밀기',   kind: 'all', power: 0.8, guard: 0.3 },
  utaki:      { name: '우타키 축원', kind: 'heal', power: 0.3, rally: 0.1 },
  anito:      { name: '아니토 저주', kind: 'all', power: 0.9 },
  horsecharge:{ name: '기마 돌격',   kind: 'single', power: 2.7 },
  kampilan:   { name: '캄필란',     kind: 'single', power: 2.8 },
  pike:       { name: '장창진',     kind: 'multi', n: 2, power: 1.3, guard: 0.35 },   // 2026-12-15: 조선 앞줄이 막는 힘이 약해 0.15→0.35
  ambush:     { name: '매복 기습',   kind: 'multi', n: 3, power: 1.1 },
  boarding:   { name: '도선 돌격',   kind: 'single', power: 2.5 },
  // v0.36 새 병종 필살기 (기본·각성·전설)
  dvchain:    { name: '쇠사슬 배진', kind: 'guard', power: 0.5 },
  namduoc:    { name: '남약 처방',   kind: 'heal', power: 0.32 },
  krabi:      { name: '쌍검 연무',   kind: 'multi', n: 2, power: 1.45 },
  horoscope:  { name: '길일 점지',   kind: 'all', power: 0.85, rally: 0.1 },
  musket_volley: { name: '일제 사격',   kind: 'all', power: 1.0 },   // 포르투갈 머스킷총병 (2026-12-15 조선 궁수 「연사」와 이름이 겹쳐 덮어쓰던 것)
  vigil:      { name: '철야 기도',   kind: 'heal', power: 0.3, rally: 0.1 },
  sumpit:     { name: '독침 연사',   kind: 'multi', n: 4, power: 0.95 },
  guna:       { name: '구나 주술',   kind: 'all', power: 0.9 },
  a_dvchain:  { name: '철쇄 강진',   kind: 'guard', power: 0.65 },
  a_namduoc:  { name: '백초 비방',   kind: 'heal', power: 0.44, rally: 0.1 },
  a_krabi:    { name: '크라비 난무', kind: 'multi', n: 3, power: 1.6 },
  a_horoscope:{ name: '천궁 도해',   kind: 'all', power: 1.15, rally: 0.15 },
  a_musket_volley: { name: '삼열 사격',   kind: 'all', power: 1.35 },
  a_vigil:    { name: '성당의 종',   kind: 'heal', power: 0.42, rally: 0.15 },
  a_sumpit:   { name: '밀림 독무',   kind: 'multi', n: 5, power: 1.2 },
  a_guna:     { name: '흑주 강신',   kind: 'all', power: 1.2 },
  l_macdang:  { name: '어부의 왕도', kind: 'all', power: 1.3, guard: 0.4 },
  l_tuetinh:  { name: '남약 신방',   kind: 'heal', power: 0.62, rally: 0.2 },
  l_suriyothai:{ name: '왕비의 코끼리', kind: 'single', power: 5.0 },
  l_horathibodi:{ name: '왕실 역법', kind: 'all', power: 1.55, rally: 0.25 },
  l_albuquerque:{ name: '말라카 포격', kind: 'all', power: 1.7 },
  l_xavier:   { name: '동방의 순례', kind: 'heal', power: 0.6, rally: 0.2 },
  l_yusuf:    { name: '파자자란 원정', kind: 'multi', n: 6, power: 1.45 },
  l_tirtayasa:{ name: '술탄의 저주', kind: 'all', power: 1.6, rally: 0.2 },
  // 역할마다 고를 수 있는 필살기 (v0.24): 본래 필살기 + 둘. Lv15·Lv40에 하나씩 열린다
  shieldbash: { name: '방패 치기',   kind: 'single', power: 1.8, guard: 0.3 },
  fortress:   { name: '철옹성',     kind: 'guard', power: 0.6, heal: 0.1 },
  whirlcut:   { name: '회오리 베기', kind: 'all', power: 1.0 },
  breach:     { name: '일점 돌파',   kind: 'single', power: 3.0 },
  aimshot:    { name: '저격',       kind: 'single', power: 3.0 },
  arrowrain:  { name: '화살비',     kind: 'all', power: 1.0 },
  rallycry:   { name: '사기 진작',   kind: 'all', power: 0.5, rally: 0.3 },
  focusfire:  { name: '집중 공략',   kind: 'multi', n: 3, power: 1.25 },
  mend:       { name: '응급 처치',   kind: 'heal', power: 0.45 },
  bless:      { name: '축원',       kind: 'heal', power: 0.22, rally: 0.2 },
  // 적 필살기
  torch:      { name: '화공',       kind: 'all', power: 0.8 },
  bolt:       { name: '독화살',     kind: 'single', power: 2.0 },
  cut:        { name: '베기',       kind: 'single', power: 2.0 },
  snipe:      { name: '저격',       kind: 'single', power: 2.4 },
  shoot2:     { name: '말 위 활',   kind: 'multi', n: 2, power: 1.1 },
  plunder:    { name: '약탈 강타',   kind: 'single', power: 2.4 },
  hook:       { name: '갈고리',     kind: 'multi', n: 2, power: 1.0 },
  maul:       { name: '앞발 후리기', kind: 'single', power: 2.4 },
  gore:       { name: '들이받기',   kind: 'single', power: 2.2 },
  coil:       { name: '휘감기',     kind: 'single', power: 2.0 },
  pester:     { name: '떼 할퀴기',   kind: 'multi', n: 3, power: 0.7 },
  sumo:       { name: '물씨름',     kind: 'single', power: 2.0 },
  bonk:       { name: '혹 방망이',   kind: 'single', power: 2.0 },
  wail:       { name: '곡소리',     kind: 'all', power: 0.9 },
  hop:        { name: '강시 도약',   kind: 'single', power: 2.2 },
  foxlight:   { name: '여우 불씨',   kind: 'multi', n: 3, power: 0.9 },
  bigclub:    { name: '쇠방망이',   kind: 'single', power: 2.8 },
  peck:       { name: '쪼아대기',   kind: 'multi', n: 2, power: 1.1 },
  hex:        { name: '저주',       kind: 'all', power: 0.8 },
  leech:      { name: '피 빨기',     kind: 'single', power: 2.0 },
  den_fire:   { name: '산채 불화살', kind: 'all', power: 1.3 },
  whirl:      { name: '물살 회오리', kind: 'all', power: 1.4 },
  raid:       { name: '마적 기습',   kind: 'multi', n: 4, power: 1.1 },
  // 새 요괴 보스 (봉인 해제하면 용병으로도 쓴다)
  corpse:     { name: '시독 안개',   kind: 'all', power: 1.5, heal: 0.1 },
  flood:      { name: '수만금산',   kind: 'all', power: 2.0 },
  tsunami:    { name: '해일',       kind: 'all', power: 1.8 },
  kijifire:   { name: '키지무나 불', kind: 'multi', n: 6, power: 1.0 },
  bloodfeast: { name: '피의 연회',   kind: 'single', power: 4.0 },
  // 영웅 각성 필살기 (일반 용병이 3단계에 이르면 바뀜)
  a_volley:   { name: '천궁 연사',   kind: 'multi', n: 4, power: 1.35 },
  a_vajra:    { name: '호국 금강진', kind: 'guard', power: 0.55, heal: 0.25 },
  a_charge:   { name: '용조 돌격',   kind: 'single', power: 3.3 },
  a_wall:     { name: '철벽진',     kind: 'guard', power: 0.7, heal: 0.1 },
  a_talisman: { name: '천사 부적',   kind: 'heal', power: 0.5 },
  a_salvo:    { name: '삼단 사격',   kind: 'multi', n: 3, power: 1.6 },
  a_iai:      { name: '일도양단',   kind: 'single', power: 4.0 },
  a_cleave:   { name: '대회전 도끼', kind: 'all', power: 1.45 },
  a_staff:    { name: '선풍 봉',     kind: 'multi', n: 7, power: 0.85 },
  a_musket:   { name: '정밀 사격',   kind: 'single', power: 4.2 },
  a_horsebow: { name: '질풍 기사',   kind: 'multi', n: 5, power: 1.15 },
  a_lancer:   { name: '철기 돌격',   kind: 'single', power: 3.4 },
  a_hwacha:   { name: '신기전 화차', kind: 'all', power: 1.35 },
  a_ironhorse:{ name: '철기 종횡',   kind: 'multi', n: 4, power: 1.4 },
  a_cannon:   { name: '대장군포',   kind: 'all', power: 1.4 },
  a_yari:     { name: '창 삼단',     kind: 'multi', n: 3, power: 1.6 },
  a_smoke:    { name: '그림자 습격', kind: 'multi', n: 5, power: 1.2 },
  a_horsecharge:{ name: '붉은 기마대', kind: 'single', power: 3.6 },
  a_kampilan: { name: '쌍날 캄필란', kind: 'multi', n: 2, power: 2.2 },
  a_pike:     { name: '수성 장창진', kind: 'all', power: 1.2, guard: 0.45 },
  a_ambush:   { name: '홍의 기습',   kind: 'multi', n: 4, power: 1.35 },
  a_boarding: { name: '판옥 돌격',   kind: 'single', power: 3.4 },
  a_scheme:   { name: '군기 방략',   kind: 'all', power: 1.15, rally: 0.15 },
  a_ruse:     { name: '연환 반간',   kind: 'multi', n: 4, power: 1.3 },
  a_takeba:   { name: '죽속 성벽',   kind: 'guard', power: 0.6, heal: 0.1 },
  a_hora:     { name: '봉우리 법라', kind: 'heal', power: 0.45 },
  a_ironwall: { name: '철갑 장벽',   kind: 'all', power: 1.05, guard: 0.35 },
  a_utaki:    { name: '성소의 노래', kind: 'heal', power: 0.42, rally: 0.15 },
  a_anito:    { name: '조상의 분노', kind: 'all', power: 1.2 },
  // 전설 전직 필살기 (역사 인물)
  l_haengju:  { name: '행주 화살비', kind: 'all', power: 1.7, rally: 0.2 },
  l_samyeong: { name: '승군 호법',   kind: 'guard', power: 0.6, heal: 0.35 },
  l_pyongyang:{ name: '평양 돌파',   kind: 'multi', n: 4, power: 1.75 },
  l_deng:     { name: '수군 방진',   kind: 'all', power: 1.25, guard: 0.4 },
  l_bencao:   { name: '본초 비방',   kind: 'heal', power: 0.7 },
  l_saika:    { name: '사이카 철포대', kind: 'multi', n: 5, power: 1.5 },
  l_niten:    { name: '이천일류',   kind: 'multi', n: 2, power: 3.0 },
  l_eidu:     { name: '파진 도끼',   kind: 'all', power: 1.8 },
  l_jana:     { name: '충절의 봉',   kind: 'multi', n: 8, power: 0.95 },
  l_sulayman: { name: '마닐라 포성', kind: 'all', power: 1.7 },
  l_banner:   { name: '팔기 돌격',   kind: 'all', power: 1.6, rally: 0.3 },
  l_jeong:    { name: '상주 돌파',   kind: 'multi', n: 4, power: 1.8 },
  l_jinju:    { name: '진주성 화포', kind: 'all', power: 1.65, guard: 0.3 },
  l_liu:      { name: '유대도',     kind: 'multi', n: 3, power: 2.1 },
  l_chen:     { name: '노량 포격',   kind: 'all', power: 1.75 },
  l_honda:    { name: '잠자리 베기', kind: 'multi', n: 4, power: 1.7 },
  l_hattori:  { name: '이가의 그림자', kind: 'multi', n: 6, power: 1.25 },
  l_sanada:   { name: '사나다 붉은 갑주', kind: 'all', power: 1.6, rally: 0.25 },
  l_lapulapu: { name: '막탄의 칼날', kind: 'single', power: 5.0 },
  h_slash2:   { name: '천검 일섬',   kind: 'single', power: 3.6 },
  h_slash3:   { name: '검신 난무',   kind: 'multi', n: 3, power: 2.3 },
  h_arrow2:   { name: '연환시',     kind: 'multi', n: 4, power: 1.4 },
  h_arrow3:   { name: '궁신 천시',   kind: 'multi', n: 6, power: 1.5 },
  h_thunder2: { name: '오뢰부',     kind: 'all', power: 1.7 },
  h_thunder3: { name: '구천 뇌정',   kind: 'all', power: 2.0, rally: 0.2 },
  l_nguyen:   { name: '광남 개척',   kind: 'all', power: 1.6, rally: 0.25 },
  l_naresuan: { name: '코끼리 결투', kind: 'single', power: 5.2 },
  l_pinto:    { name: '동방 편력',   kind: 'multi', n: 5, power: 1.5 },
  l_hasanuddin:{ name: '반텐 성전',  kind: 'all', power: 1.5, guard: 0.3 },
  l_ryu:      { name: '징비 방략',   kind: 'all', power: 1.5, guard: 0.25 },
  l_xu:       { name: '홍이포 방략', kind: 'all', power: 1.7 },
  l_torii:    { name: '후시미 사수', kind: 'guard', power: 0.65, heal: 0.25 },
  l_dosan:    { name: '계적집 처방', kind: 'heal', power: 0.65 },
  l_fiongdon: { name: '철갑 방벽',   kind: 'all', power: 1.3, guard: 0.4 },
  l_noro:     { name: '세화 우타키 기원', kind: 'heal', power: 0.6, rally: 0.2 },
  l_lakandula:{ name: '톤도의 맹약', kind: 'all', power: 1.5, rally: 0.25 },
  // 새 나라 일반·영웅 필살기
  dvbow:      { name: '연노',       kind: 'multi', n: 3, power: 1.0 },
  trample:    { name: '코끼리 짓밟기', kind: 'all', power: 0.9 },
  halberd:    { name: '미늘창 휘두르기', kind: 'multi', n: 2, power: 1.4 },
  bpike:      { name: '창진 돌파',   kind: 'single', power: 2.5 },
  a_dvbow:    { name: '천노 연사',   kind: 'multi', n: 4, power: 1.35 },
  a_trample:  { name: '전상 돌격',   kind: 'all', power: 1.25 },
  a_halberd:  { name: '테르시오',   kind: 'multi', n: 3, power: 1.6 },
  a_bpike:    { name: '친위 창진',   kind: 'single', power: 3.4 },
  // 새 적·고레벨 보스
  drown:      { name: '물귀신 손',   kind: 'single', power: 2.2 },
  broadside:  { name: '현측 포격',   kind: 'all', power: 1.5 },
  ironmaw:    { name: '쇠 삼키기',   kind: 'single', power: 3.6 },
  ninehead:   { name: '아홉 부리',   kind: 'multi', n: 9, power: 0.75 },
  web:        { name: '거미줄 덫',   kind: 'all', power: 1.6 },
  whirlpool:  { name: '소용돌이',   kind: 'all', power: 1.9 },
  nagafire:   { name: '나가의 불',   kind: 'all', power: 1.8, heal: 0.08 },
  eightheads: { name: '여덟 머리',   kind: 'multi', n: 8, power: 1.0 },
  inferno:    { name: '업화',       kind: 'all', power: 2.1 },
  // 대요괴
  dragonstorm:{ name: '천지 뇌우',   kind: 'all', power: 2.0, heal: 0.05 },
  cloudwing:  { name: '운우의 날개', kind: 'multi', n: 4, power: 1.9 },
  giantstep:  { name: '산 밟기',     kind: 'all', power: 2.3 },
  goldwing:   { name: '금시조 돌풍', kind: 'multi', n: 5, power: 1.6 },
};

// rarity: 1 일반, 2 정예(전직), 3 영웅, 4 전설
// 2026-12-15 조선 궁수·화포수 체력·방어 보강: 조선 주점만 원거리 병종이 둘이라 초반(Lv12~30) 승률이 명·일본보다 10~30%p 낮던 것
export const UNITS = {
  joseon_archer: { name: '조선 궁수', nation: 'joseon', cls: 'rng', rarity: 1, hp: 110, atk: 15, def: 7,  spd: 10, skill: 'volley', mark: '弓', wage: 30 },
  joseon_monk:   { name: '조선 승병', nation: 'joseon', cls: 'inf', role: 'med', rarity: 1, hp: 125, atk: 11, def: 8,  spd: 9,  skill: 'vajra',  mark: '僧', wage: 30 },
  ming_spearman: { name: '명 창병',   nation: 'ming',   cls: 'inf', rarity: 1, hp: 115, atk: 13, def: 7,  spd: 9,  skill: 'charge', mark: '槍', wage: 30 },
  ming_shield:   { name: '명 등패수', nation: 'ming',   cls: 'inf', rarity: 1, hp: 145, atk: 9,  def: 11, spd: 8,  skill: 'wall',   mark: '盾', wage: 30 },
  ming_taoist:   { name: '명 도사',   nation: 'ming',   cls: 'mag', rarity: 1, hp: 75,  atk: 13, def: 3,  spd: 10, skill: 'talisman', mark: '道', wage: 35 },
  japan_gunner:  { name: '일본 철포병', nation: 'japan', cls: 'rng', rarity: 1, hp: 75, atk: 18, def: 3,  spd: 7,  skill: 'salvo',  mark: '銃', wage: 35 },
  japan_samurai: { name: '일본 무사', nation: 'japan',  cls: 'inf', rarity: 1, hp: 110, atk: 16, def: 6,  spd: 10, skill: 'iai',    mark: '劍', wage: 35 },
  jurchen_axe:   { name: '여진 도끼병', nation: 'jurchen', cls: 'inf', rarity: 1, hp: 130, atk: 15, def: 6, spd: 9, skill: 'cleave', mark: '斧', wage: 35 },
  ryukyu_staff:  { name: '류큐 봉술가', nation: 'ryukyu', cls: 'inf', rarity: 1, hp: 100, atk: 13, def: 7, spd: 12, skill: 'staff', mark: '棒', wage: 30 },
  namman_gunner: { name: '남만 화승총병', nation: 'luzon', cls: 'rng', rarity: 1, hp: 85, atk: 19, def: 5, spd: 7, skill: 'musket', mark: '南', wage: 45 },
  joseon_infantry:{ name: '조선 보병', nation: 'joseon', cls: 'inf', role: 'grd', rarity: 1, hp: 120, atk: 12, def: 8, spd: 9, skill: 'pike', mark: '兵', wage: 30 },
  joseon_militia:{ name: '조선 의병', nation: 'joseon', cls: 'cav', rarity: 1, hp: 105, atk: 14, def: 5, spd: 12, skill: 'ambush', mark: '義', wage: 30 },
  ming_marine:   { name: '명 수군 창병', nation: 'ming', cls: 'inf', role: 'grd', rarity: 1, hp: 125, atk: 12, def: 8, spd: 9, skill: 'boarding', mark: '水', wage: 30 },
  joseon_cavalry:{ name: '조선 기병', nation: 'joseon', cls: 'cav', rarity: 1, hp: 110, atk: 14, def: 6, spd: 12, skill: 'lancer', mark: '馬', wage: 35 },
  joseon_cannon: { name: '조선 화포수', nation: 'joseon', cls: 'rng', rarity: 1, hp: 110, atk: 15, def: 7, spd: 9, skill: 'hwacha', mark: '火', wage: 35 },
  ming_cavalry:  { name: '명 철기',   nation: 'ming',   cls: 'cav', rarity: 1, hp: 120, atk: 14, def: 7, spd: 11, skill: 'ironhorse', mark: '鐵', wage: 35 },
  ming_navy:     { name: '명 수군 포수', nation: 'ming', cls: 'rng', rarity: 1, hp: 85, atk: 15, def: 5, spd: 8, skill: 'cannon', mark: '船', wage: 35 },
  japan_spear:   { name: '일본 창병', nation: 'japan',  cls: 'inf', rarity: 1, hp: 115, atk: 14, def: 7, spd: 10, skill: 'yari', mark: '鑓', wage: 30 },
  japan_ninja:   { name: '일본 닌자', nation: 'japan',  cls: 'mag', rarity: 1, hp: 70, atk: 15, def: 3, spd: 14, skill: 'smoke', mark: '忍', wage: 40 },
  japan_cavalry: { name: '일본 기마무사', nation: 'japan', cls: 'cav', rarity: 1, hp: 110, atk: 15, def: 6, spd: 12, skill: 'horsecharge', mark: '騎', wage: 40 },
  daiviet_crossbow:{ name: '대월 쇠뇌수', nation: 'daiviet', cls: 'rng', rarity: 1, hp: 90, atk: 17, def: 5, spd: 10, skill: 'dvbow', mark: '弩', wage: 35 },
  siam_elephant: { name: '시암 코끼리병', nation: 'siam', cls: 'cav', role: 'grd', rarity: 1, hp: 150, atk: 15, def: 9, spd: 7, skill: 'trample', mark: '象', wage: 45 },
  portugal_halberd:{ name: '포르투갈 미늘창병', nation: 'portugal', cls: 'inf', role: 'grd', rarity: 1, hp: 115, atk: 15, def: 8, spd: 9, skill: 'halberd', mark: '戟', wage: 40 },
  banten_pikeman:{ name: '반텐 창병', nation: 'banten', cls: 'inf', rarity: 1, hp: 105, atk: 15, def: 6, spd: 11, skill: 'bpike', mark: '槍', wage: 32 },
  luzon_kris:    { name: '루손 칼잡이', nation: 'luzon', cls: 'inf', rarity: 1, hp: 105, atk: 16, def: 5, spd: 11, skill: 'kampilan', mark: '刃', wage: 35 },
  jurchen_rider: { name: '여진 기마궁수', nation: 'jurchen', cls: 'cav', role: 'sht', rarity: 1, hp: 105, atk: 15, def: 5, spd: 13, skill: 'horsebow', mark: '騎', wage: 40 },
  // v0.13 역할 보강: 책사·의원·방패
  joseon_strategist:{ name: '조선 참모', nation: 'joseon', cls: 'mag', role: 'tac', rarity: 1, hp: 85, atk: 13, def: 4, spd: 11, skill: 'scheme', mark: '策', wage: 35 },
  ming_strategist:{ name: '명 모사', nation: 'ming', cls: 'mag', role: 'tac', rarity: 1, hp: 80, atk: 14, def: 4, spd: 11, skill: 'ruse', mark: '謀', wage: 35 },
  japan_shield:  { name: '일본 죽속병', nation: 'japan', cls: 'inf', role: 'grd', rarity: 1, hp: 140, atk: 10, def: 10, spd: 8, skill: 'takeba', mark: '竹', wage: 30 },
  japan_yamabushi:{ name: '일본 야마부시', nation: 'japan', cls: 'mag', role: 'med', rarity: 1, hp: 100, atk: 11, def: 5, spd: 10, skill: 'hora', mark: '山', wage: 35 },
  jurchen_ironclad:{ name: '여진 철갑기병', nation: 'jurchen', cls: 'cav', role: 'grd', rarity: 1, hp: 150, atk: 12, def: 10, spd: 9, skill: 'ironwall', mark: '甲', wage: 45 },
  ryukyu_noro:   { name: '류큐 노로', nation: 'ryukyu', cls: 'mag', role: 'med', rarity: 1, hp: 90, atk: 11, def: 4, spd: 11, skill: 'utaki', mark: '祝', wage: 35 },
  luzon_babaylan:{ name: '루손 바바이란', nation: 'luzon', cls: 'mag', role: 'tac', rarity: 1, hp: 85, atk: 14, def: 4, spd: 10, skill: 'anito', mark: '巫', wage: 35 },
  // v0.36 나라별 병종 보강: 대월·시암·포르투갈·반텐에 둘씩
  daiviet_marine:{ name: '대월 수군', nation: 'daiviet', cls: 'inf', role: 'grd', rarity: 1, hp: 135, atk: 11, def: 9, spd: 9, skill: 'dvchain', mark: '舟', wage: 32 },
  daiviet_herbal:{ name: '대월 약사', nation: 'daiviet', cls: 'mag', role: 'med', rarity: 1, hp: 90, atk: 11, def: 4, spd: 11, skill: 'namduoc', mark: '藥', wage: 35 },
  siam_krabi:    { name: '시암 쌍검사', nation: 'siam', cls: 'inf', role: 'asl', rarity: 1, hp: 105, atk: 16, def: 5, spd: 12, skill: 'krabi', mark: '劍', wage: 35 },
  siam_hora:     { name: '시암 점성가', nation: 'siam', cls: 'mag', role: 'tac', rarity: 1, hp: 80, atk: 14, def: 4, spd: 11, skill: 'horoscope', mark: '星', wage: 35 },
  portugal_musket:{ name: '포르투갈 머스킷총병', nation: 'portugal', cls: 'rng', role: 'sht', rarity: 1, hp: 85, atk: 19, def: 5, spd: 7, skill: 'musket_volley', mark: '銃', wage: 45 },
  portugal_friar:{ name: '포르투갈 수도사', nation: 'portugal', cls: 'mag', role: 'med', rarity: 1, hp: 95, atk: 10, def: 5, spd: 10, skill: 'vigil', mark: '祈', wage: 35 },
  banten_sumpit: { name: '반텐 취관수', nation: 'banten', cls: 'rng', role: 'sht', rarity: 1, hp: 80, atk: 16, def: 4, spd: 12, skill: 'sumpit', mark: '吹', wage: 33 },
  banten_dukun:  { name: '반텐 두쿤', nation: 'banten', cls: 'mag', role: 'tac', rarity: 1, hp: 85, atk: 14, def: 4, spd: 10, skill: 'guna', mark: '呪', wage: 35 },

  // 떠돌이 장수: 지어낸 인물. 어느 주점에나 드물게 나타난다 (관직 필요 없음)
  baekun:     { name: '백운 검객', nation: 'joseon',  cls: 'inf', rarity: 3, hp: 185, atk: 25, def: 11, spd: 12, skill: 'cloudcut', mark: '雲', wage: 120, price: 5000 },
  lan_xu:     { name: '남허 도인', nation: 'ming',    cls: 'mag', rarity: 3, hp: 150, atk: 25, def: 7,  spd: 12, skill: 'starfall', mark: '星', wage: 120, price: 5000 },
  mumyo:      { name: '무명 검호', nation: 'japan',   cls: 'inf', rarity: 3, hp: 170, atk: 28, def: 9,  spd: 12, skill: 'kensei',   mark: '無', wage: 125, price: 5200 },
  haedong:    { name: '해동청 기수', nation: 'jurchen', cls: 'cav', role: 'sht', rarity: 3, hp: 175, atk: 26, def: 9, spd: 15, skill: 'falcon',   mark: '鷹', wage: 125, price: 5200 },
  nodo:       { name: '노도 봉술사', nation: 'ryukyu', cls: 'inf', role: 'grd', rarity: 3, hp: 180, atk: 23, def: 11, spd: 14, skill: 'tidal',   mark: '濤', wage: 115, price: 4800 },
  forte:      { name: '포르테 포수장', nation: 'luzon', cls: 'rng', rarity: 3, hp: 160, atk: 27, def: 8, spd: 9,  skill: 'culverin', mark: '砲', wage: 130, price: 5500 },

  gumiho:   { name: '구미호',     nation: 'yokai', cls: 'mag', rarity: 4, hp: 200, atk: 30, def: 8,  spd: 14, skill: 'foxfire', mark: '狐', wage: 180, summon: 'fox_spirit' },
  dokkaebi: { name: '도깨비 대장', nation: 'yokai', cls: 'inf', rarity: 4, hp: 260, atk: 28, def: 12, spd: 10, skill: 'club',    mark: '鬼', wage: 180, summon: 'imp' },
  sangun:   { name: '산군',       nation: 'yokai', cls: 'cav', rarity: 4, hp: 240, atk: 31, def: 10, spd: 13, skill: 'roar',    mark: '虎', wage: 180, summon: 'tiger' },
  tengu:    { name: '텐구',       nation: 'yokai', cls: 'cav', rarity: 4, hp: 220, atk: 29, def: 9,  spd: 16, skill: 'gale',    mark: '天', wage: 180, summon: 'crow_tengu' },
  gangsi:   { name: '강시왕',     nation: 'yokai', cls: 'inf', role: 'grd', rarity: 4, hp: 280, atk: 27, def: 14, spd: 8,  skill: 'corpse',  mark: '屍', wage: 180, summon: 'jiangshi' },
  baeksa:   { name: '백사',       nation: 'yokai', cls: 'mag', rarity: 4, hp: 210, atk: 32, def: 8,  spd: 13, skill: 'flood',   mark: '蛇', wage: 190, summon: 'python' },
  umibozu:  { name: '우미보즈',   nation: 'yokai', cls: 'inf', role: 'grd', rarity: 4, hp: 300, atk: 29, def: 12, spd: 9,  skill: 'tsunami', mark: '海', wage: 190, summon: 'funayurei' },
  kijimuna: { name: '키지무나',   nation: 'yokai', cls: 'cav', rarity: 4, hp: 200, atk: 30, def: 8,  spd: 17, skill: 'kijifire', mark: '樹', wage: 190, summon: 'mazimun' },
  bulgasari:{ name: '불가사리',   nation: 'yokai', cls: 'inf', role: 'grd', rarity: 4, hp: 320, atk: 28, def: 16, spd: 7,  skill: 'ironmaw',  mark: '鐵', wage: 200 },
  jiutou:   { name: '구두조',     nation: 'yokai', cls: 'mag', rarity: 4, hp: 220, atk: 34, def: 8,  spd: 15, skill: 'ninehead', mark: '九', wage: 210, summon: 'fox_spirit' },
  tsuchigumo:{ name: '쓰치구모',  nation: 'yokai', cls: 'cav', rarity: 4, hp: 260, atk: 32, def: 11, spd: 13, skill: 'web',      mark: '蛛', wage: 210, summon: 'spiderling' },
  thuongluong:{ name: '투엉루엉', nation: 'yokai', cls: 'mag', rarity: 4, hp: 280, atk: 33, def: 10, spd: 12, skill: 'whirlpool', mark: '蛟', wage: 220, summon: 'ma_da' },
  naga:     { name: '나가 왕',    nation: 'yokai', cls: 'inf', rarity: 4, hp: 300, atk: 33, def: 13, spd: 11, skill: 'nagafire', mark: '龍', wage: 220, summon: 'cobra' },
  orochi:   { name: '야마타노오로치', nation: 'yokai', cls: 'inf', rarity: 4, hp: 340, atk: 35, def: 14, spd: 10, skill: 'eightheads', mark: '八', wage: 240, summon: 'python' },
  banaspati:{ name: '바나스파티', nation: 'yokai', cls: 'mag', rarity: 4, hp: 260, atk: 37, def: 9,  spd: 15, skill: 'inferno',  mark: '炎', wage: 250, summon: 'wisp' },
  aswang:   { name: '아스왕',     nation: 'yokai', cls: 'cav', rarity: 4, hp: 240, atk: 33, def: 10, spd: 14, skill: 'bloodfeast', mark: '血', wage: 200, summon: 'manananggal' },

  hero_sword:   { name: '주인공', nation: 'hero', cls: 'inf', rarity: 0, hp: 130, atk: 15, def: 7, spd: 11, skill: 'slash',   mark: '主', wage: 0 },
  hero_bow:     { name: '주인공', nation: 'hero', cls: 'rng', rarity: 0, hp: 100, atk: 16, def: 5, spd: 11, skill: 'arrow3',  mark: '主', wage: 0 },
  hero_taoist:  { name: '주인공', nation: 'hero', cls: 'mag', rarity: 0, hp: 95,  atk: 15, def: 4, spd: 11, skill: 'thunder', mark: '主', wage: 0 },
};

export const RARITY = ['주인공', '일반', '정예', '영웅', '전설', '신화'];
// 2026-12-16 전직 힘은 네 번(정예·영웅·전설·신화) 모두 ×1.35: 갈수록 작아져(1.35·1.3·1.25·1.2) 후반 전직이 체감되지 않던 것
export const PROMOTE = { level: 40, cost: 1500, mult: 1.35 };
// 3단계 전직: 정예 → 영웅. 능력치가 한 번 더 오르고(정예 위에 ×1.35), 필살기가 강해지며 영웅(★★★)이 된다
export const ASCEND = { level: 80, cost: 6000, mats: { spirit: 2 }, mult: 1.35, wage: 3 };
// 4단계 전직: 영웅 → 전설(★★★★). 그 나라·병종에 맞는 역사 인물이 된다
export const LEGEND = { level: 120, cost: 20000, mats: { spirit: 5 }, mult: 1.35, wage: 4 };
// 5단계 신화 (새 시대): 전설까지 전직한 일반 병종·주인공만 (떠돌이·견문 장수·전설 요괴는 각성까지). Lv160에 「신화 시련」(자기 그림자)을 이기면
// 용린·돈으로 신화가 된다. 능력치 ×1.35, 필살기 위력 ×1.25. 병종마다 한 명
export const MYTH = { level: 160, cost: 80000, mats: { dragon: 5 }, mult: 1.35, skill: 1.25, wage: 5 };
// 신화 시련 그림자 세기 병종별 보정 (2026-12-15). 오행진 전설 일행 봇이 첫 도전에 반쯤 이기게 맞춤.
// 방어형·검신 그림자는 끝내 못 이기고 회복형은 늘 첫 판에 이기던 것을 고르게 함. 올리는 쪽은 최대 1.5배.
// 세기 조금 차이에 승률이 크게 갈려(1.0→47%, 1.04→7%) 일행이 약한 쪽도 이길 수 있게 모두 0.9를 곱함
export const MYTH_SHADOW = { banten_dukun: 1.19, banten_pikeman: 0.85, banten_sumpit: 1.09, daiviet_crossbow: 1.04, daiviet_herbal: 1.35, daiviet_marine: 0.71, hero_bow: 0.94, hero_sword: 0.85, hero_taoist: 1.04, japan_cavalry: 0.85, japan_gunner: 1.35, japan_ninja: 1.27, japan_samurai: 0.99, japan_shield: 0.81, japan_spear: 0.92, japan_yamabushi: 1.35, joseon_archer: 0.86, joseon_cannon: 0.85, joseon_cavalry: 0.95, joseon_infantry: 0.82, joseon_militia: 1.03, joseon_monk: 1.22, joseon_strategist: 1.12, jurchen_axe: 0.87, jurchen_ironclad: 0.66, jurchen_rider: 0.95, luzon_babaylan: 1.17, luzon_kris: 1.08, ming_cavalry: 0.91, ming_marine: 0.76, ming_navy: 1.16, ming_shield: 0.77, ming_spearman: 0.96, ming_strategist: 1.22, ming_taoist: 1.35, namman_gunner: 1.13, portugal_friar: 1.35, portugal_halberd: 0.84, portugal_musket: 1.13, ryukyu_noro: 1.35, ryukyu_staff: 0.94, siam_elephant: 0.8, siam_hora: 1.16, siam_krabi: 1.06 };
export const LEGEND_FORM = {
  joseon_archer: { name: '이순신',         skill: 'crane',      art: 'yi_sunsin', tale: '"바다를 지키는 일에 장사꾼의 배도 다르지 않소." 활 한 자루로 시작한 그대의 궁수가 마침내 바다의 장수가 되었다. 학이 날개를 펴듯 적을 감싸 친다.' },
  joseon_infantry:{ name: '권율',          skill: 'l_haengju',  tale: '행주산성에서 몇 배의 적을 막아 낸 도원수. 장창을 든 보병이 마침내 그 이름을 잇는다. "산성은 높지 않다. 지키는 마음이 높을 뿐이다."' },
  joseon_militia:{ name: '곽재우',         skill: 'redrobe',    tale: '"나는 붉은 옷을 입고 앞장선다. 적이 나를 보고 겁먹게." 의령의 선비가 일으킨 의병의 깃발이 다시 오른다.' },
  ming_marine:   { name: '등자룡',         skill: 'l_deng',     tale: '일흔이 넘어서도 바다에 나선 명의 노장. 마지막까지 배를 지킨 그 뜻을 이었다.' },
  joseon_monk:   { name: '사명대사',       skill: 'l_samyeong', tale: '승병을 이끌고 나라를 지킨 큰스님. 염주와 지팡이를 든 채 적진에 담판을 지으러 가던 그 담대함이 깃들었다.' },
  ming_spearman: { name: '이여송',         skill: 'l_pyongyang', tale: '명의 원군을 이끌고 평양성을 되찾은 제독. 장창 끝에 기병의 기세가 실린다.' },
  ming_shield:   { name: '척계광',         skill: 'mandarin',   tale: '"군기는 장사에도 통하는 법이다." 등패와 장창을 엮은 원앙진으로 왜구를 몰아낸 명의 장수. 방패 든 병사가 마침내 그 진법을 완성했다.' },
  ming_taoist:   { name: '이시진',         skill: 'l_bencao',   tale: '평생 산과 들의 약초를 모아 본초강목을 지은 의원. 그의 처방 한 첩이면 쓰러진 이도 다시 일어선다.' },
  japan_gunner:  { name: '사이카 마고이치', skill: 'l_saika',    tale: '철포 용병단 사이카슈를 이끈 사수. 줄지어 불을 뿜는 철포대의 맨 앞에 선다.' },
  japan_samurai: { name: '미야모토 무사시', skill: 'l_niten',    tale: '두 자루 칼을 쓰는 떠돌이 검객. 평생 진 적이 없다는 그의 검이 상단을 지킨다.' },
  jurchen_axe:   { name: '에이두',         skill: 'l_eidu',     tale: '누르하치와 함께 여진을 하나로 묶은 맹장. 큰 도끼로 적진의 한가운데를 가른다.' },
  ryukyu_staff:  { name: '자나 우에카타',   skill: 'l_jana',     tale: '류큐 왕국의 충신. 나라가 흔들릴 때에도 끝까지 뜻을 굽히지 않았다는 그 기개가 봉 끝에 서린다.' },
  namman_gunner: { name: '라자 술레이만',   skill: 'l_sulayman', tale: '마닐라를 다스리며 바다 건너 온 함대에 맞선 왕. 그의 포성이 만(灣)을 울린다.' },
  joseon_cavalry:{ name: '정기룡',         skill: 'l_jeong',    tale: '단기로 적진에 뛰어들어 포로가 된 장수를 구해 냈다는 조선의 기병장. 말발굽 소리만 들려도 적이 길을 비켰다고 한다.' },
  joseon_cannon: { name: '김시민',         skill: 'l_jinju',    tale: '진주성에서 몇 배의 적을 화포와 성벽으로 막아 낸 목사. "성을 지키는 것은 돌이 아니라 사람이다."' },
  ming_cavalry:  { name: '유정',           skill: 'l_liu',      tale: '무거운 큰 칼을 가볍게 휘둘러 유대도라 불린 명의 장수. 조선의 전장에도 여러 번 나섰다.' },
  ming_navy:     { name: '진린',           skill: 'l_chen',     tale: '명 수군을 이끌고 조선 수군과 함께 마지막 바다 싸움에 나선 제독. 그의 포격이 바다를 가른다.' },
  japan_spear:   { name: '혼다 다다카쓰',   skill: 'l_honda',    tale: '평생 크고 작은 싸움에서 한 번도 다치지 않았다는 창의 명인. 날아가던 잠자리가 창날에 닿아 갈라졌다는 그 창을 든다.' },
  japan_ninja:   { name: '핫토리 한조',     skill: 'l_hattori',  tale: '이가 사람들을 이끈 무사. 위험한 산길에서 주군을 무사히 빼낸 그 길 찾기 솜씨가 상단의 길도 지킨다.' },
  japan_cavalry: { name: '사나다 유키무라', skill: 'l_sanada',   tale: '붉은 갑주의 기마대를 이끈 무장. 마지막 싸움에서 보여 준 돌격은 두고두고 이야기가 되었다.' },
  hero_sword:    { name: '검신',   skill: 'h_slash3',   tale: '장사꾼의 칼이 천하에 이름을 떨쳤다. 이제 그 검을 막을 자가 없다.' },
  hero_bow:      { name: '궁신',   skill: 'h_arrow3',   tale: '상단을 지키던 활이 하늘의 별까지 맞힌다는 소문이 바다 건너까지 퍼졌다.' },
  hero_taoist:   { name: '선인',   skill: 'h_thunder3', tale: '저잣거리의 도사가 마침내 하늘의 이치를 깨쳤다. 부적 한 장에 천둥이 따른다.' },
  daiviet_crossbow:{ name: '응우옌 호앙',   skill: 'l_nguyen',   tale: '남쪽 땅 투안호아와 광남을 맡아 호이안을 큰 항구로 키운 군주. 그가 연 길로 온 바다의 상선이 모여들었다.' },
  siam_elephant: { name: '나레쑤언',       skill: 'l_naresuan', tale: '아유타야를 다시 일으킨 왕. 코끼리 등 위에서 적장과 맞붙은 결투가 전설로 남았다.' },
  portugal_halberd:{ name: '페르낭 멘데스 핀투', skill: 'l_pinto', tale: '동방의 바다를 스무 해 넘게 떠돌며 상인·병사·사절로 살았던 사내. 그의 편력기는 믿기 어려울 만큼 기이했다.' },
  banten_pikeman:{ name: '하사누딘',       skill: 'l_hasanuddin', tale: '반텐 술탄국을 세운 왕. 후추 무역으로 항구를 일으키고 바다 건너 상인들을 불러 모았다.' },
  luzon_kris:    { name: '라푸라푸',       skill: 'l_lapulapu', tale: '막탄 섬의 우두머리. 바다 건너 온 함대에 맞서 섬을 지켜 낸 그 칼날이 다시 빛난다.' },
  joseon_strategist:{ name: '류성룡',      skill: 'l_ryu',      tale: '전란을 겪고 「징비록」을 남긴 재상. "지난 일을 징계하여 뒷날의 근심을 막는다." 장부를 꼼꼼히 적던 그대의 참모가 마침내 나라의 방략을 세운다.' },
  ming_strategist:{ name: '서광계',        skill: 'l_xu',       tale: '서양의 수학과 화포를 들여와 나라를 지키려 한 학자. 계산이 정확한 모사는 전장에서도 틀리지 않는다.' },
  japan_shield:  { name: '도리이 모토타다', skill: 'l_torii',    tale: '후시미성에서 열 배가 넘는 적을 막다 쓰러진 노장. 대나무 방패 뒤에서 끝까지 물러서지 않은 그 뜻을 잇는다.' },
  japan_yamabushi:{ name: '마나세 도산',   skill: 'l_dosan',    tale: '전국 시대 최고의 의원. 장수든 농부든 똑같이 맥을 짚던 손이 이제 상단의 사람들을 살린다.' },
  jurchen_ironclad:{ name: '피옹돈',       skill: 'l_fiongdon', tale: '건주 여진을 일으킨 다섯 대신 가운데 하나. 철갑을 두른 기병들의 맨 앞에서 동료를 막아섰다.' },
  ryukyu_noro:   { name: '기코에오오기미', skill: 'l_noro',     tale: '류큐 왕국의 모든 노로를 거느린 최고 신녀. 세화 우타키의 바람이 다친 이를 일으키고 겁먹은 이를 북돋운다.' },
  luzon_babaylan:{ name: '라칸둘라',       skill: 'l_lakandula',tale: '톤도의 왕. 바다 건너 온 이들과 칼 대신 말로 맞서며 섬 사람들의 몫을 지켜 냈다.' },
  daiviet_marine:{ name: '막당중',         skill: 'l_macdang',  tale: '고기잡이배에서 자라 씨름과 무예로 이름을 떨치고, 끝내 새 왕조를 연 무장. 강과 바다의 싸움을 누구보다 잘 알았다.' },
  daiviet_herbal:{ name: '뚜에띤',         skill: 'l_tuetinh',  tale: '"남쪽 약은 남쪽 사람을 고친다"며 대월 땅의 약초로 의서를 엮은 스님 의원. 그의 처방은 수백 년 이어졌다.' },
  siam_krabi:    { name: '쑤리요타이',     skill: 'l_suriyothai', tale: '남장을 하고 코끼리에 올라 왕을 지키다 쓰러진 아유타야의 왕비. 그 용기는 시암 사람들의 노래가 되었다.' },
  siam_hora:     { name: '프라 호라티보디', skill: 'l_horathibodi', tale: '아유타야 궁정의 점성가이자 학자. 별의 움직임으로 길일을 고르고, 아이들이 글을 배우는 첫 책을 지었다.' },
  portugal_musket:{ name: '아폰수 드 알부케르크', skill: 'l_albuquerque', tale: '고아와 말라카를 차지해 동방 바닷길의 문을 연 포르투갈 제독. 그의 함대가 오면 항구의 주인이 바뀌었다.' },
  portugal_friar:{ name: '프란시스코 하비에르', skill: 'l_xavier', tale: '인도에서 말루쿠, 일본까지 바닷길을 건넌 수도사. 가는 곳마다 병자를 돌보고 낯선 말을 배웠다.' },
  banten_sumpit: { name: '마울라나 유숩',   skill: 'l_yusuf',    tale: '반텐의 두 번째 술탄. 내륙의 옛 왕국 파자자란을 무너뜨리고 후추 항구를 넓혔다.' },
  banten_dukun:  { name: '술탄 아궁 티르타야사', skill: 'l_tirtayasa', tale: '바다 건너 온 상관(商館)에 끝까지 맞선 반텐의 술탄. 운하를 파고 들판을 일구어 나라를 살찌웠다.' },
  jurchen_rider: { name: '누르하치',       skill: 'l_banner',   tale: '흩어진 여진 부족을 모아 팔기를 세운 칸. 그가 깃발을 들면 기병이 바람처럼 내달린다.' },
};
// 전설 시험 전투: 영웅 Lv80이 되면 열림. foes: [적 id, 레벨 더하기]. 이기면 전설 전직(돈·영석)이 가능해진다
// 적 id가 용병(UNITS)이면 그 병종 병사로, 아니면 ENEMIES의 적으로 나온다. 시험에 나서는 용병은 출전 중이어야 한다
export const TRIALS = {
  joseon_archer:  { title: '바다의 시험',     desc: '왜구 선단이 남해 뱃길을 막았다. 적선을 물리쳐라.', foes: [['japan_samurai', 3], ['japan_gunner', 2], ['japan_gunner', 2], ['ronin', 3], ['ronin', 3]], mult: 1.35 },
  joseon_infantry:{ title: '행주산성 수비',   desc: '몇 배의 적이 산성을 에워쌌다. 끝까지 버텨라.', foes: [['japan_samurai', 2], ['japan_spear', 2], ['japan_gunner', 2], ['japan_cavalry', 2], ['japan_spear', 2]], mult: 1.27 },
  joseon_monk:    { title: '승군의 맹세',     desc: '절을 노리는 잡귀와 산짐승, 낭인을 몰아내라.', foes: [['ghost', 4], ['ghost', 4], ['tiger', 4], ['ronin', 4], ['ronin', 4]], mult: 2.22 },
  joseon_militia: { title: '의령 매복',       desc: '강나루에서 적의 보급대를 기습하라.', foes: [['japan_spear', 2], ['japan_spear', 2], ['japan_gunner', 2], ['ronin', 3], ['bandit_horse', 4]], mult: 1.38 },
  joseon_cavalry: { title: '상주 구출',       desc: '사로잡힌 장수를 구하러 단기로 적진에 뛰어들어라.', foes: [['japan_cavalry', 3], ['japan_cavalry', 3], ['japan_spear', 2], ['japan_spear', 2]], mult: 1.28 },
  joseon_cannon:  { title: '진주성',         desc: '성벽에 달라붙는 적을 화포로 막아라.', foes: [['japan_gunner', 2], ['japan_gunner', 2], ['japan_samurai', 2], ['japan_samurai', 2], ['japan_cavalry', 2]], mult: 1.2 },
  ming_spearman:  { title: '평양성 탈환',     desc: '성을 지키는 적을 몰아내고 성문을 열어라.', foes: [['japan_gunner', 2], ['japan_gunner', 2], ['japan_samurai', 3], ['japan_samurai', 3]], mult: 1.43 },
  ming_shield:    { title: '왜구 소탕',       desc: '해안을 어지럽히는 왜구를 원앙진으로 쓸어 내라.', foes: [['ronin', 4], ['ronin', 4], ['ronin', 4], ['japan_samurai', 3]], mult: 2 },
  ming_taoist:    { title: '역병의 산',       desc: '약초가 나는 산에 요괴가 들끓는다. 일행을 지키며 이겨라.', foes: [['ghost', 4], ['ghost', 4], ['kappa', 4], ['kappa', 4], ['ghost', 4]], mult: 2.13 },
  ming_cavalry:   { title: '대도의 시험',     desc: '북방 기병과 정면으로 맞서라.', foes: [['jurchen_rider', 3], ['jurchen_rider', 3], ['jurchen_axe', 3], ['jurchen_axe', 3]], mult: 1.22 },
  ming_navy:      { title: '왜구 선단',       desc: '바다 위에서 적선과 포격전을 벌여라.', foes: [['japan_gunner', 3], ['japan_gunner', 3], ['ronin', 3], ['ronin', 3]], mult: 1.53 },
  ming_marine:    { title: '노량의 밤',       desc: '불타는 바다 한가운데서 적선에 올라타라.', foes: [['japan_gunner', 3], ['japan_gunner', 3], ['japan_samurai', 3], ['ronin', 3], ['ronin', 3]], mult: 1.3 },
  japan_gunner:   { title: '철포 시합',       desc: '이름난 사수들과 솜씨를 겨뤄라.', foes: [['japan_gunner', 4], ['japan_gunner', 4], ['japan_gunner', 4], ['namman_gunner', 4]], mult: 1.59 },
  japan_samurai:  { title: '결투',           desc: '이름 높은 낭인 검객이 결투를 청했다.', foes: [['ronin', 9], ['ronin', 4]], mult: 2.1 },
  japan_spear:    { title: '백전의 창',       desc: '수많은 싸움터를 지나 상처 없이 돌아와라.', foes: [['japan_cavalry', 3], ['japan_cavalry', 3], ['japan_samurai', 3], ['japan_samurai', 3]], mult: 1.25 },
  japan_ninja:    { title: '이가 넘기',       desc: '산적이 지키는 험한 산길로 주군을 빼내라.', foes: [['bandit', 5], ['bandit', 5], ['bandit_bow', 5], ['bandit_bow', 5], ['ronin', 4]], mult: 2 },
  japan_cavalry:  { title: '붉은 돌격',       desc: '창병의 벽을 기마대로 뚫어라.', foes: [['japan_spear', 3], ['japan_spear', 3], ['japan_spear', 3], ['japan_gunner', 2], ['japan_gunner', 2]], mult: 1.25 },
  jurchen_axe:    { title: '부족 통일',       desc: '맞서는 부족의 용사들을 꺾어라.', foes: [['jurchen_rider', 3], ['jurchen_rider', 3], ['jurchen_axe', 3], ['tiger', 5]], mult: 1.2 },
  jurchen_rider:  { title: '팔기의 깃발',     desc: '흩어진 부족과 명의 철기를 함께 상대하라.', foes: [['jurchen_axe', 3], ['jurchen_axe', 3], ['jurchen_rider', 3], ['ming_cavalry', 3]], mult: 1.25 },
  ryukyu_staff:   { title: '슈리성의 밤',     desc: '성에 밀려든 무사들을 막아라.', foes: [['japan_samurai', 3], ['japan_samurai', 3], ['japan_gunner', 2], ['japan_gunner', 2]], mult: 1.47 },
  namman_gunner:  { title: '마닐라만',       desc: '바다 건너 온 총병들에게 맞서 만을 지켜라.', foes: [['namman_gunner', 3], ['namman_gunner', 3], ['namman_gunner', 3], ['bandit_horse', 4]], mult: 1.5 },
  daiviet_crossbow:{ title: '광남의 바다',  desc: '해안 마을을 노리는 해적선을 쇠뇌로 막아라.', foes: [['wako', 4], ['wako', 4], ['wako_gun', 4], ['pirate_chief', 3]], mult: 1.5 },
  siam_elephant:  { title: '코끼리 결투',    desc: '적의 전투 코끼리 부대와 정면으로 맞붙어라.', foes: [['siam_elephant', 4], ['siam_elephant', 4], ['japan_gunner', 3], ['japan_gunner', 3]], mult: 1.31 },
  portugal_halberd:{ title: '상관 수비',    desc: '마카오 상관에 밀려든 해적을 물리쳐라.', foes: [['water_bandit', 5], ['water_bandit', 5], ['wako_gun', 4], ['pirate_chief', 3]], mult: 1.57 },
  banten_pikeman: { title: '후추 항구',      desc: '항구를 노리는 바다 건너 총병들을 막아라.', foes: [['namman_gunner', 3], ['namman_gunner', 3], ['portugal_halberd', 3], ['portugal_halberd', 3]], mult: 1.27 },
  luzon_kris:     { title: '막탄 해변',       desc: '해변에 오른 총병들을 칼 한 자루로 막아라.', foes: [['namman_gunner', 3], ['namman_gunner', 3], ['namman_gunner', 3], ['luzon_kris', 3]], mult: 1.47 },
  joseon_strategist:{ title: '징비의 밤',     desc: '무너진 길목에서 흩어진 군사를 다시 모아 적의 선봉을 막아라.', foes: [['japan_samurai', 2], ['japan_spear', 2], ['japan_gunner', 2], ['japan_cavalry', 2]], mult: 1.4 },
  ming_strategist:{ title: '영원성 포진',   desc: '성벽 위에 화포를 늘어놓고 몰려오는 철기를 막아라.', foes: [['jurchen_rider', 2], ['jurchen_rider', 2], ['jurchen_axe', 2], ['jurchen_ironclad', 2]], mult: 1 },
  japan_shield:  { title: '후시미 사수',   desc: '성문 하나를 맡아 끝까지 버텨라.', foes: [['japan_samurai', 3], ['japan_spear', 3], ['japan_gunner', 3], ['japan_gunner', 3], ['ronin', 4]], mult: 1.75 },
  japan_yamabushi:{ title: '역병 마을',    desc: '역병이 돈 마을을 노리는 잡귀와 도적을 물리쳐라.', foes: [['ghost', 4], ['ghost', 4], ['bandit', 4], ['bandit_bow', 4], ['tengu', 1]], mult: 1.48 },
  jurchen_ironclad:{ title: '사르후 벌판',  desc: '몰려오는 대군의 화살비를 뚫고 아군을 지켜라.', foes: [['ming_cavalry', 2], ['ming_navy', 2], ['ming_spearman', 2], ['joseon_archer', 2], ['joseon_cannon', 2]], mult: 1.43 },
  ryukyu_noro:   { title: '우타키의 밤',   desc: '성소를 더럽히려는 바다 요괴를 몰아내라.', foes: [['water_bandit', 3], ['water_bandit', 3], ['greenwood', 3], ['ghost', 4]], mult: 3.08 },
  luzon_babaylan:{ title: '톤도의 회담',   desc: '회담장을 습격한 무리를 물리치고 맹약을 지켜라.', foes: [['namman_gunner', 3], ['portugal_halberd', 3], ['portugal_halberd', 3], ['luzon_kris', 3]], mult: 1.2 },
  daiviet_marine: { title: '홍강 수전',      desc: '강 어귀를 막고 밀려드는 해적선을 버텨라.', foes: [['wako', 4], ['wako', 4], ['water_bandit', 4], ['pirate_chief', 3]], mult: 1.5 },
  daiviet_herbal: { title: '역병 마을',      desc: '역병 도는 마을을 노리는 잡귀를 물리치고 약을 나눠라.', foes: [['ghost', 4], ['ghost', 4], ['greenwood', 3], ['greenwood', 3]], mult: 1.5 },
  siam_krabi:     { title: '왕비의 길',      desc: '왕을 노리는 적장의 호위들을 쌍검으로 끊어라.', foes: [['siam_elephant', 4], ['japan_samurai', 3], ['japan_samurai', 3]], mult: 1.4 },
  siam_hora:      { title: '일식의 밤',      desc: '하늘이 어두워진 밤, 궁을 덮친 요괴를 쫓아내라.', foes: [['ghost', 4], ['ghost', 4], ['ghost', 4], ['greenwood', 3]], mult: 1.5 },
  portugal_musket:{ title: '말라카 해협',    desc: '해협을 막아선 해적 함대와 포격전을 벌여라.', foes: [['wako_gun', 4], ['wako_gun', 4], ['water_bandit', 4], ['pirate_chief', 3]], mult: 1.5 },
  portugal_friar: { title: '병든 항구',      desc: '역병과 약탈이 겹친 항구에서 사람들을 지켜라.', foes: [['water_bandit', 4], ['water_bandit', 4], ['ghost', 4], ['pirate_chief', 3]], mult: 1.45 },
  banten_sumpit:  { title: '밀림의 원정',    desc: '밀림 속 매복을 뚫고 옛 왕국의 성문에 닿아라.', foes: [['luzon_kris', 3], ['luzon_kris', 3], ['greenwood', 4], ['greenwood', 4]], mult: 1.4 },
  banten_dukun:   { title: '상관의 그림자',  desc: '항구를 노리는 바다 건너 총병들을 주술로 흩어라.', foes: [['namman_gunner', 3], ['namman_gunner', 3], ['portugal_halberd', 3], ['portugal_halberd', 3]], mult: 1.3 },
};
export const ASCEND_FORM = {
  joseon_archer: { name: '신궁',         skill: 'a_volley' },
  joseon_monk:   { name: '호국 대사',     skill: 'a_vajra' },
  ming_spearman: { name: '철창 장군',     skill: 'a_charge' },
  ming_shield:   { name: '철벽 장군',     skill: 'a_wall' },
  ming_taoist:   { name: '천사',         skill: 'a_talisman' },
  japan_gunner:  { name: '철포 대장',     skill: 'a_salvo' },
  japan_samurai: { name: '검성',         skill: 'a_iai' },
  jurchen_axe:   { name: '도끼 장군',     skill: 'a_cleave' },
  ryukyu_staff:  { name: '봉술 종사',     skill: 'a_staff' },
  namman_gunner: { name: '남만 포병대장', skill: 'a_musket' },
  jurchen_rider: { name: '바투르',       skill: 'a_horsebow' },
  joseon_cavalry:{ name: '철기 장군',     skill: 'a_lancer' },
  joseon_infantry:{ name: '수성 장군',    skill: 'a_pike' },
  joseon_militia:{ name: '홍의 의병장',   skill: 'a_ambush' },
  ming_marine:   { name: '수군 노장',     skill: 'a_boarding' },
  joseon_cannon: { name: '화차 대장',     skill: 'a_hwacha' },
  ming_cavalry:  { name: '철기 총병',     skill: 'a_ironhorse' },
  ming_navy:     { name: '수군 유격',     skill: 'a_cannon' },
  japan_spear:   { name: '창의 달인',     skill: 'a_yari' },
  japan_ninja:   { name: '그림자 두령',   skill: 'a_smoke' },
  japan_cavalry: { name: '붉은 기마대장', skill: 'a_horsecharge' },
  luzon_kris:    { name: '섬의 용사',     skill: 'a_kampilan' },
  joseon_strategist:{ name: '체찰 막료',   skill: 'a_scheme' },
  ming_strategist:{ name: '신산 군사',     skill: 'a_ruse' },
  japan_shield:  { name: '죽속 대장',     skill: 'a_takeba' },
  japan_yamabushi:{ name: '대선달',       skill: 'a_hora' },
  jurchen_ironclad:{ name: '철갑 바야라',  skill: 'a_ironwall' },
  ryukyu_noro:   { name: '큰 노로',       skill: 'a_utaki' },
  luzon_babaylan:{ name: '큰 바바이란',   skill: 'a_anito' },
  daiviet_marine: { name: '수군 도독',     skill: 'a_dvchain' },
  daiviet_herbal: { name: '어의',          skill: 'a_namduoc' },
  siam_krabi:     { name: '쌍검 사범',     skill: 'a_krabi' },
  siam_hora:      { name: '궁정 점성관',   skill: 'a_horoscope' },
  portugal_musket:{ name: '총병 대장',     skill: 'a_musket_volley' },
  portugal_friar: { name: '수도원장',      skill: 'a_vigil' },
  banten_sumpit:  { name: '밀림의 사냥꾼', skill: 'a_sumpit' },
  banten_dukun:   { name: '큰 두쿤',       skill: 'a_guna' },
  daiviet_crossbow:{ name: '대월 노수장',  skill: 'a_dvbow' },
  hero_sword:    { name: '검호',         skill: 'h_slash2' },
  hero_bow:      { name: '궁호',         skill: 'h_arrow2' },
  hero_taoist:   { name: '진인',         skill: 'h_thunder2' },
  siam_elephant: { name: '전상 대장',     skill: 'a_trample' },
  portugal_halberd:{ name: '카피탕 호위장', skill: 'a_halberd' },
  banten_pikeman:{ name: '술탄 친위대장', skill: 'a_bpike' },
};
export const HIRE_PRICE = { 1: 400 };
// 새 시대: 전설 요괴는 매우 드물다. 해봉에 큰돈과 영석(요괴에게서만 나옴)이 든다
export const UNSEAL_COST = 50000;
export const UNSEAL_SPIRIT = 20;
export const MAX_LEVEL = 200;
// 레벨 눈금: 힘의 크기는 옛 눈금(옛 레벨)으로 재서 능력치·적 세기·돈 공식은 그대로 두고, 화면에 보이는 레벨만 새 눈금이다. [옛, 새]
// 새 시대: 전직 40·80·120, 신화 160, 최고 200. 옛 눈금 100 위(100~140)는 극지 사냥터 몫이다
export const LV_KNOTS = [[1, 1], [15, 40], [35, 80], [60, 120], [100, 160], [140, 200]];
export function toNewLv(o, raw = false) {
  const K = LV_KNOTS;
  for (let i = 1; i < K.length; i++) if (o <= K[i][0]) { const v = K[i - 1][1] + (o - K[i - 1][0]) * (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]); return raw ? v : Math.round(v); }
  return K[K.length - 1][1];
}
export function toOldLv(n) {
  const K = LV_KNOTS;
  if (n <= 1) return 1;
  for (let i = 1; i < K.length; i++) if (n <= K[i][1]) return K[i - 1][0] + (n - K[i - 1][1]) * (K[i][0] - K[i - 1][0]) / (K[i][1] - K[i - 1][1]);
  return K[K.length - 1][0];
}
// 지난 판(최고 120)의 화면 레벨 ↔ 새 화면 레벨. 지난 판 레벨로 맞춰 둔 수치(보상·난이도 보정)를 그대로 쓰려고 둔다
const V1_KNOTS = [[1, 1], [15, 30], [35, 60], [60, 90], [100, 120], [140, 150]];
const knot = (K, x, a, b) => { if (x <= K[0][a]) return K[0][b]; for (let i = 1; i < K.length; i++) if (x <= K[i][a]) return K[i - 1][b] + (x - K[i - 1][a]) * (K[i][b] - K[i - 1][b]) / (K[i][a] - K[i - 1][a]); return K[K.length - 1][b]; };
export const v1Lv = n => knot(V1_KNOTS, toOldLv(n), 0, 1);           // 새 레벨 → 지난 판 레벨
export const fromV1 = v => Math.round(toNewLv(knot(V1_KNOTS, v, 1, 0), true));   // 지난 판 레벨 → 새 레벨
// 레벨 lv에서 옛 눈금으로 d만큼 위·아래 (적 레벨 가감용. 위쪽 눈금이 촘촘해도 세기 차이가 일정하다)
export const shiftLv = (lv, d) => Math.max(1, Math.round(toNewLv(Math.max(1, toOldLv(lv) + d), true) * 10) / 10);   // 적 레벨은 소수 첫째 자리까지 (세기를 정확히 맞춤)
// 레벨에 따른 능력치 배율: 옛 눈금 30까지는 k씩, 그 뒤로는 3/4씩 (후반 완만)
export const growth = (lv, k) => { const o = toOldLv(lv); return 1 + k * (Math.min(o, 30) - 1) + k * 0.75 * Math.max(0, o - 30); };
// 적의 전직 따라잡기: 아군이 전직(15·35·60)할 때마다 세지는 만큼, 적도 레벨에 따라 서서히 세진다.
// 전직 직후엔 아군이 크게 앞서고(약 1.4배), 다음 전직 직전엔 거의 따라잡힌다(약 1.1배). 최고 레벨(옛 눈금 100)에서 약 1.1배
// 2026-12-16 전직 힘을 모두 ×1.35로 올린 만큼(옛 1.3·1.25·1.2) 사냥 밖의 전투(탑·시험·협동·전쟁·원정·대요괴)도 따라 올림: 옛 값 × 1.038(영웅 뒤)·1.121(전설 뒤)·1.261(신화 뒤).
// 사냥은 이것 대신 HARD.hunt·boss 곡선 하나만 쓴다 (engine tierFix). 옛: [[14, 1], [34, 1.3], [59, 1.75], [99, 2.2], [140, 2.75]]
export const FOE_TIER = [[14, 1], [34, 1.3], [59, 1.82], [99, 2.47], [140, 3.47]];
export function foeTier(lv) {
  const T = FOE_TIER; lv = toOldLv(lv);
  if (lv <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (lv <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + (lv - a) * (y - x) / (b - a); }
  return T[T.length - 1][1];
}
// 교역 규모 (2026-12-14): 상단이 클수록(주인공 레벨) 물건값과 시장 규모가 함께 커진다. 교역이 주 수입(사냥의 1.5배쯤)이 되도록.
// price: 모든 물건값 배율 (사고파는 값·이문이 함께 커짐) · depth: 시장 깊이 — 한 개를 사고팔 때 재고가 1/depth만 움직여 큰 수레·배로 많이 거래해도 값이 덜 무너진다
export const TRADE_SCALE = {
  price: [[1, 1], [40, 1.2], [100, 1.4], [200, 1.6]],
  depth: [[1, 1], [40, 1.5], [120, 2], [200, 2.5]],
  hunt: [[1, 1], [20, 1], [60, 0.5], [200, 0.45]],    // 사냥(전투) 돈 보상 배율: 교역이 주 수입이 되도록 Lv20 이후 줄인다 (경험치·재료는 그대로)
  tower: [[1, 1], [40, 0.5]],     // 시련의 탑 전투 돈 (사냥 배율에 더 곱함) — 2026-12-15 장비 밸런스: 탑 돈이 후반 수입 대부분이라 줄임
  bounty: [[1, 1], [40, 1], [120, 0.6]],    // 들판 우두머리·산채 두령 현상금 배율
  heal: [[1, 1], [100, 1], [160, 0.5], [200, 0.4]],   // 치료비 배율 (2026-12-15: Lv160 이후 치료비가 지출의 절반을 넘어 낮춤)
  towerGift: 4000,     // 탑 10층마다 첫 돌파 돈 (×층/10)
};
export const tradeScale = (k, lv) => knot(TRADE_SCALE[k], lv, 0, 1);
// 사냥 적 세기 (2026-12-16 다시 설계): 사냥·사냥터 보스는 이 곡선 하나로 정한다 (사냥터 레벨 기준, 그 사이는 고르게).
// 적 능력치 = 종류 기본값 × 레벨 성장 × 이 배율 × DIFF.foe. 「전직 따라잡기」(FOE_TIER)는 사냥에서는 빼고 다른 전투에만 쓴다.
// 곡선은 매끄럽게 오르고(전직 레벨에서 튀지 않음), 톱니는 아군 쪽 계단(전직 ×1.35 네 번, 출전 6명 Lv60·7명 Lv100·8명 Lv140)이 만든다.
// 맞춘 기준: 오행진 봇 28판(보통 장비·강화), 사냥 3단계 승률 전직 직전 55~60% · 직후 75~90%, 보스는 조금 낮게. Lv25 아래는 1배(처음 30분)
export const HARD = {
  hunt: [[25, 1], [40, 2.7], [60, 3.4], [80, 5.5], [100, 8.55], [120, 10.1], [140, 12.9], [160, 14.8], [180, 17.3], [200, 21.4]],
  boss: [[25, 1], [40, 1.94], [60, 2.45], [80, 3.74], [100, 5.47], [120, 6.06], [140, 7.48], [160, 8.88], [180, 10.03], [200, 11.98]],   // 사냥 곡선의 0.56~0.72배 (보스·부하 셋이 크게 세서)
  tower: [[40, 1], [60, 1.25], [80, 1.5], [120, 1.64], [160, 1.56], [200, 1.43]],   // 2026-12-16 따라잡기를 올린 만큼 나눠 탑 세기는 그대로 (옛 120 1.7·200 1.8)
  trial: 1.7,   // 2026-12-16 1.8→1.7: 사냥이 어려워져 장비가 덜 쌓인 채 시험을 봐 첫 도전 승률이 100→90%로 내려간 것. 전설 시험 (모의전 여유 3~5배 → 1.7~2.8배)
  myth: 1.3,    // 신화 보스 (여유 1.75~2.6배 → 1.3~2배)
};
export const hardAt = (k, lv) => knot(HARD[k], lv, 0, 1);
// 주인공 전직 (전설 시험 없음). 정예 이름은 PROMOTE_NAME, 영웅·전설은 ASCEND_FORM·LEGEND_FORM에 함께 둔다
export const PROMOTE_NAME = { hero_sword: '검사', hero_bow: '명궁', hero_taoist: '도인' };
export const HERO_BASE_NAME = { hero_sword: '검객', hero_bow: '궁사', hero_taoist: '도사' };
// 떠돌이 장수(★3)·전설 요괴(★4) 각성: Lv120에 한 번
export const AWAKEN = { level: 120, cost: 15000, mats: { spirit: 4 }, mult: { 3: 1.35, 4: 1.3 } };   // 2026-12-16 전직 힘을 네 번 모두 ×1.35로 고르게 하며 각성도 함께 올림
// 옛 저장(레벨 상한 30)의 레벨을 새 기준으로: 정예 10→15, 영웅 20→35, 전설 25→60, 30→70
export const LEVEL_REMAP = [[1, 1], [10, 15], [20, 35], [25, 60], [30, 70]];

// 도시 주점에 나오는 병종 (도시 주인 나라 기준)
export const TAVERN_POOL = {
  joseon: ['joseon_infantry', 'joseon_archer', 'joseon_monk', 'joseon_militia', 'joseon_cavalry', 'joseon_cannon', 'jurchen_rider', 'joseon_strategist'],
  ming:   ['ming_spearman', 'ming_shield', 'ming_taoist', 'ming_cavalry', 'ming_navy', 'ming_marine', 'jurchen_rider', 'ming_strategist'],
  japan:  ['japan_gunner', 'japan_samurai', 'japan_spear', 'japan_ninja', 'japan_cavalry', 'japan_shield', 'japan_yamabushi'],
  jurchen:['jurchen_rider', 'jurchen_axe', 'jurchen_ironclad'],
  ryukyu: ['ryukyu_staff', 'ryukyu_staff', 'japan_samurai', 'ming_taoist', 'ming_navy', 'ryukyu_noro'],
  luzon:  ['namman_gunner', 'luzon_kris', 'luzon_kris', 'ming_spearman', 'luzon_babaylan'],
  daiviet:['daiviet_crossbow', 'daiviet_marine', 'daiviet_herbal'],
  siam:   ['siam_elephant', 'siam_krabi', 'siam_hora'],
  portugal:['portugal_halberd', 'portugal_musket', 'portugal_friar'],
  banten: ['banten_pikeman', 'banten_sumpit', 'banten_dukun'],
};
// 영웅이 나타나는 도시와 조건(그 나라 관직 1 이상)
// 이름 있는 영웅은 이제 주점에서 고용하지 않고, 일반 병종이 전설로 전직해야 만난다
export const HERO_SPAWN = {};
// 옛 저장에서 고용했던 영웅 → 그 인물이 된 일반 병종 (불러올 때 전설 단계로 바꿈)
export const MIGRATE_HEROES = { yi_sunsin: 'joseon_archer', gwak_jaeu: 'joseon_militia', qi_jiguang: 'ming_shield' };
// 떠돌이 장수: 주점이 새로 바뀔 때마다 이 확률로 한 명이 섞여 온다. 그 나라 도시라면 그 나라 장수가 더 잘 온다
// 견문 장수 (v0.29): 도시 사건을 마치면 합류
for (const [k, v] of Object.entries(EX_UNITS)) UNITS[k] = v;
export const EX_TIDS = Object.keys(EX_UNITS);
export const WANDERERS = ['baekun', 'lan_xu', 'mumyo', 'haedong', 'nodo', 'forte'];
// 새 시대: 아주 드물게 (주점이 바뀔 때 1.5%), 일행 최고 레벨 40 이상부터, 몸값은 열 배
export const WANDER_CHANCE = 0.015;   // 2026-12-15 요청: 1% → 1.5%
export const WANDER_MIN_LV = 40;   // 2026-12-15 요청: 80 → 40
export const WANDER_PRICE_X = 10;
// 새 시대: 떠돌이 장수·견문 장수는 얻기 어려운 만큼 기본 체력·공격·방어 +10%
export const RARE_BOOST = 1.1;
// 견문 장수는 바탕이 조금 낮아 떠돌이 장수와 비슷해지도록 EX_BOOST를 더 얹는다
export const EX_BOOST = 1.06;
for (const t of [...WANDERERS, ...EX_TIDS]) for (const k of ['hp', 'atk', 'def']) UNITS[t][k] = Math.round(UNITS[t][k] * RARE_BOOST * (EX_TIDS.includes(t) ? EX_BOOST : 1));

// 적. fam: thief 도적 / pirate 해적 / beast 짐승 / yokai 요괴
// ab(특수 능력): flee 도주(체력이 적으면 달아남), poison 독(맞으면 잠시 체력이 깎임), regen 재생(차례마다 회복),
//   evade 회피(보통 공격을 20% 피함), split 분열(쓰러지면 split의 적이 나옴), summon(체력 절반에 부하를 부름)
// chief: 두목(무리에 가끔 섞여 나옴, 보상 두 배). boss + bounty: 산채 두령(현상금)
export const ENEMIES = {
  // 도적
  bandit:        { name: '산적',       fam: 'thief', cls: 'inf', hp: 70,  atk: 11, def: 4, spd: 9,  mark: '賊', drop: 'iron', ab: ['flee'] },
  bandit_bow:    { name: '산적 궁수',   fam: 'thief', cls: 'rng', hp: 55,  atk: 12, def: 2, spd: 9,  mark: '弓', drop: 'iron', ab: ['flee'] },
  bandit_horse:  { name: '마적',       fam: 'thief', cls: 'cav', hp: 75,  atk: 12, def: 4, spd: 12, mark: '馬', drop: 'iron', ab: ['flee'] },
  hwajeok:       { name: '화적',       fam: 'thief', cls: 'inf', hp: 80,  atk: 13, def: 4, spd: 9,  mark: '火', skill: 'torch', drop: 'iron', ab: ['flee'] },
  greenwood:     { name: '녹림 도적',   fam: 'thief', cls: 'inf', hp: 75,  atk: 12, def: 5, spd: 10, mark: '林', skill: 'yari', drop: 'iron', ab: ['flee'] },
  greenwood_bow: { name: '녹림 노수',   fam: 'thief', cls: 'rng', hp: 55,  atk: 14, def: 2, spd: 8,  mark: '弩', skill: 'bolt', drop: 'iron', ab: ['poison'] },
  nobushi:       { name: '노부시',     fam: 'thief', cls: 'inf', hp: 85,  atk: 14, def: 5, spd: 10, mark: '野', skill: 'cut', drop: 'iron', ab: ['flee'] },
  nobushi_gun:   { name: '노부시 철포', fam: 'thief', cls: 'rng', hp: 55,  atk: 16, def: 2, spd: 7,  mark: '砲', skill: 'snipe', drop: 'iron' },
  mazeok_archer: { name: '마적 궁기병', fam: 'thief', cls: 'cav', hp: 70,  atk: 13, def: 3, spd: 13, mark: '騎', skill: 'shoot2', drop: 'iron' },
  ronin:         { name: '낭인',       fam: 'thief', cls: 'inf', hp: 90,  atk: 16, def: 5, spd: 10, mark: '浪', skill: 'slash', drop: 'iron' },
  bandit_chief:  { name: '산적 두목',   fam: 'thief', cls: 'inf', hp: 140, atk: 18, def: 7, spd: 10, mark: '頭', skill: 'plunder', drop: 'iron', chief: true, ab: ['summon'], summon: 'bandit' },
  // 해적
  wako:          { name: '왜구',       fam: 'pirate', cls: 'inf', hp: 85, atk: 14, def: 4, spd: 10, mark: '寇', skill: 'cut', drop: 'iron' },
  wako_gun:      { name: '왜구 철포수', fam: 'pirate', cls: 'rng', hp: 60, atk: 16, def: 2, spd: 7,  mark: '銃', skill: 'snipe', drop: 'iron' },
  water_bandit:  { name: '수적',       fam: 'pirate', cls: 'inf', hp: 75, atk: 13, def: 3, spd: 11, mark: '水', skill: 'hook', drop: 'iron', ab: ['flee'] },
  renegade:      { name: '탈영 용병',   fam: 'pirate', cls: 'rng', hp: 70, atk: 17, def: 3, spd: 8, mark: '逃', skill: 'snipe', drop: 'iron', ab: ['flee'] },
  pirate_chief:  { name: '해적 선장',   fam: 'pirate', cls: 'inf', hp: 150, atk: 19, def: 7, spd: 10, mark: '船', skill: 'plunder', drop: 'iron', chief: true, ab: ['summon'], summon: 'wako' },
  // 짐승
  wolf:          { name: '늑대',       fam: 'beast', cls: 'cav', hp: 55,  atk: 11, def: 2, spd: 13, mark: '狼', drop: 'iron' },
  tiger:         { name: '호랑이',     fam: 'beast', cls: 'cav', hp: 120, atk: 17, def: 5, spd: 11, mark: '虎', skill: 'claw', drop: 'iron' },
  bear:          { name: '곰', role: 'grd',         fam: 'beast', cls: 'inf', hp: 150, atk: 16, def: 7, spd: 7,  mark: '熊', skill: 'maul', drop: 'iron', ab: ['regen'] },
  boar:          { name: '멧돼지',     fam: 'beast', cls: 'cav', hp: 95,  atk: 14, def: 6, spd: 10, mark: '猪', skill: 'gore', drop: 'iron' },
  python:        { name: '구렁이',     fam: 'beast', cls: 'mag', hp: 90,  atk: 14, def: 4, spd: 9,  mark: '蛇', skill: 'coil', drop: 'iron' },
  habu:          { name: '하부 독사',   fam: 'beast', cls: 'rng', hp: 50,  atk: 14, def: 2, spd: 14, mark: '毒', drop: 'iron', ab: ['poison'] },
  croc:          { name: '악어', role: 'grd',       fam: 'beast', cls: 'inf', hp: 130, atk: 17, def: 8, spd: 7,  mark: '鰐', skill: 'maul', drop: 'iron' },
  wild_elephant: { name: '들코끼리', role: 'grd',   fam: 'beast', cls: 'inf', hp: 220, atk: 20, def: 9, spd: 6,  mark: '象', skill: 'trample', drop: 'iron' },
  cobra:         { name: '코브라',     fam: 'beast', cls: 'rng', hp: 55,  atk: 16, def: 2, spd: 14, mark: '蝮', drop: 'iron', ab: ['poison'] },
  leopard:       { name: '표범',       fam: 'beast', cls: 'cav', hp: 85,  atk: 17, def: 3, spd: 15, mark: '豹', skill: 'claw', drop: 'iron', ab: ['evade'] },
  monkey:        { name: '원숭이 떼',   fam: 'beast', cls: 'cav', hp: 50,  atk: 10, def: 2, spd: 15, mark: '猿', skill: 'pester', drop: 'iron', ab: ['evade'] },
  // 요괴
  ghost:         { name: '잡귀',       fam: 'yokai', cls: 'mag', hp: 60,  atk: 13, def: 2, spd: 10, mark: '鬼', drop: 'spirit' },
  imp:           { name: '꼬마 도깨비', fam: 'yokai', cls: 'inf', hp: 75,  atk: 13, def: 5, spd: 11, mark: '角', skill: 'bonk', drop: 'spirit' },
  maiden:        { name: '처녀귀신',   fam: 'yokai', cls: 'mag', hp: 70,  atk: 15, def: 2, spd: 10, mark: '怨', skill: 'wail', drop: 'spirit' },
  jiangshi:      { name: '강시', role: 'grd',       fam: 'yokai', cls: 'inf', hp: 105, atk: 14, def: 7, spd: 6,  mark: '屍', skill: 'hop', drop: 'spirit', ab: ['poison'] },
  fox_spirit:    { name: '여우 요괴', role: 'med',   fam: 'yokai', cls: 'mag', hp: 52,  atk: 12, def: 3, spd: 13, mark: '狐', skill: 'foxlight', drop: 'spirit', ab: ['evade'] },
  kappa:         { name: '갓파',       fam: 'yokai', cls: 'inf', hp: 85,  atk: 13, def: 6, spd: 9,  mark: '河', skill: 'sumo', drop: 'iron', ab: ['regen'] },
  oni:           { name: '오니',       fam: 'yokai', cls: 'inf', hp: 140, atk: 19, def: 7, spd: 8,  mark: '鬼', skill: 'bigclub', drop: 'iron', ab: ['regen'] },
  crow_tengu:    { name: '까마귀 텐구', fam: 'yokai', cls: 'cav', hp: 75,  atk: 14, def: 3, spd: 15, mark: '烏', skill: 'peck', drop: 'spirit', ab: ['evade'] },
  funayurei:     { name: '후나유레이', fam: 'yokai', cls: 'mag', hp: 65,  atk: 14, def: 2, spd: 10, mark: '舟', skill: 'wail', drop: 'spirit' },
  mazimun:       { name: '마지문', role: 'med',     fam: 'yokai', cls: 'mag', hp: 52,  atk: 11, def: 3, spd: 11, mark: '魔', skill: 'hex', drop: 'spirit', ab: ['evade'] },
  tikbalang:     { name: '틱발랑',     fam: 'yokai', cls: 'cav', hp: 110, atk: 17, def: 5, spd: 13, mark: '蹄', skill: 'gore', drop: 'spirit' },
  manananggal:   { name: '마나낭갈',   fam: 'yokai', cls: 'mag', hp: 80,  atk: 17, def: 3, spd: 13, mark: '翼', skill: 'leech', drop: 'spirit', ab: ['split'], split: 'mana_upper' },
  ma_da:         { name: '마다(물귀신)', fam: 'yokai', cls: 'mag', hp: 75,  atk: 16, def: 2, spd: 10, mark: '溺', skill: 'drown', drop: 'spirit' },
  phi_pop:       { name: '피 폽', role: 'med',       fam: 'yokai', cls: 'mag', hp: 60,  atk: 14, def: 3, spd: 11, mark: '魄', skill: 'leech', drop: 'spirit', ab: ['regen'] },
  kuntilanak:    { name: '쿤틸라낙',   fam: 'yokai', cls: 'mag', hp: 80,  atk: 18, def: 3, spd: 12, mark: '哭', skill: 'wail', drop: 'spirit', ab: ['evade'] },
  wisp:          { name: '도깨비 불덩이', fam: 'yokai', cls: 'mag', hp: 45, atk: 15, def: 1, spd: 14, mark: '燐', drop: 'spirit', ab: ['evade'] },
  spiderling:    { name: '새끼 거미',   fam: 'yokai', cls: 'cav', hp: 50,  atk: 13, def: 2, spd: 14, mark: '蛛', drop: 'iron', ab: ['poison'] },
  mana_upper:    { name: '마나낭갈 상체', fam: 'yokai', cls: 'mag', hp: 40, atk: 15, def: 1, spd: 16, mark: '翼', drop: 'spirit' },
  // 산채 두령 (지어낸 인물, 쓰러뜨리면 현상금)
  den_yalu:      { name: '압록 철기 두령', fam: 'thief', cls: 'cav', hp: 680, atk: 27, def: 12, spd: 13, mark: '鴨', skill: 'raid', drop: 'iron', boss: true, bounty: 8000, ab: ['summon'], summon: 'mazeok_archer' },
  den_nanhai:    { name: '남해 해적왕', fam: 'pirate', cls: 'inf', hp: 720, atk: 28, def: 12, spd: 11, mark: '帆', skill: 'whirl', drop: 'iron', boss: true, bounty: 12000, ab: ['summon'], summon: 'wako' },
  // 대요괴(옛 신화 보스): 요괴 깊은 골 보스를 여럿 쓰러뜨리면 나타난다 (late.js의 MYTHIC)
  heukryong:     { name: '천지 흑룡',   fam: 'yokai', cls: 'mag', hp: 760, atk: 29, def: 15, spd: 11, mark: '龍', skill: 'dragonstorm', drop: 'spirit', boss: true, mythic: true, ab: ['regen', 'summon'], summon: 'wisp' },
  eungryong:     { name: '응룡',       fam: 'yokai', cls: 'cav', hp: 1000, atk: 39, def: 15, spd: 13, mark: '應', skill: 'cloudwing', drop: 'spirit', boss: true, mythic: true, ab: ['evade'] },
  daidara:       { name: '다이다라봇치', fam: 'yokai', cls: 'inf', hp: 1050, atk: 30, def: 18, spd: 7, mark: '巨', skill: 'giantstep', drop: 'spirit', boss: true, mythic: true, ab: ['regen'] },
  garuda:        { name: '가루다',     fam: 'yokai', cls: 'rng', hp: 740, atk: 33, def: 13, spd: 15, mark: '鵬', skill: 'goldwing', drop: 'spirit', boss: true, mythic: true, ab: ['evade', 'summon'], summon: 'cobra' },
  den_macau:     { name: '흑선 밀수왕', fam: 'pirate', cls: 'rng', hp: 700, atk: 30, def: 10, spd: 10, mark: '黑', skill: 'broadside', drop: 'iron', boss: true, bounty: 18000, ab: ['summon'], summon: 'renegade' },
  den_jiri:      { name: '흑호 두령',   fam: 'thief', cls: 'inf', hp: 600, atk: 22, def: 11, spd: 10, mark: '黑', skill: 'den_fire', drop: 'iron', boss: true, bounty: 2500, ab: ['summon'], summon: 'hwajeok' },
  den_taihu:     { name: '태호 수적왕', fam: 'pirate', cls: 'inf', hp: 620, atk: 23, def: 10, spd: 11, mark: '湖', skill: 'whirl', drop: 'iron', boss: true, bounty: 3500, ab: ['summon'], summon: 'water_bandit' },
  den_mazeok:    { name: '장백 마적왕', fam: 'thief', cls: 'cav', hp: 640, atk: 25, def: 10, spd: 13, mark: '狼', skill: 'raid', drop: 'iron', boss: true, bounty: 5000, ab: ['summon'], summon: 'mazeok_archer' },
};
export const FOE_FAMS = { thief: '도적', pirate: '해적', beast: '짐승', yokai: '요괴' };
export const AB_NAMES = { flee: '도주', poison: '독', regen: '재생', evade: '회피', split: '분열', summon: '부하 부르기' };

// 지역마다 나오는 적. 이동 중 습격과 길 사건에 쓴다 (도착하는 도시의 나라 기준, 뱃길은 sea)
export const REGION_FOES = {
  joseon:  { thief: ['hwajeok', 'bandit', 'bandit_bow', 'bandit_horse'], beast: ['wolf', 'tiger', 'boar', 'bear'], yokai: ['ghost', 'imp', 'maiden'], chief: 'bandit_chief' },
  ming:    { thief: ['greenwood', 'greenwood_bow', 'bandit_horse'], beast: ['wolf', 'tiger', 'python'], yokai: ['jiangshi', 'fox_spirit', 'ghost'], chief: 'bandit_chief' },
  japan:   { thief: ['nobushi', 'nobushi_gun', 'ronin'], beast: ['wolf', 'boar', 'monkey', 'bear'], yokai: ['kappa', 'oni', 'crow_tengu'], chief: 'bandit_chief' },
  jurchen: { thief: ['bandit_horse', 'mazeok_archer', 'bandit'], beast: ['wolf', 'tiger', 'bear'], yokai: ['ghost', 'fox_spirit'], chief: 'bandit_chief' },
  ryukyu:  { thief: ['wako', 'water_bandit', 'wako_gun'], beast: ['habu', 'boar'], yokai: ['mazimun', 'funayurei'], chief: 'pirate_chief' },
  luzon:   { thief: ['wako', 'wako_gun', 'water_bandit'], beast: ['croc', 'monkey', 'python'], yokai: ['manananggal', 'tikbalang'], chief: 'pirate_chief' },
  daiviet: { thief: ['water_bandit', 'wako', 'renegade'], beast: ['croc', 'python', 'leopard'], yokai: ['ma_da', 'fox_spirit'], chief: 'pirate_chief' },
  siam:    { thief: ['renegade', 'water_bandit', 'bandit_bow'], beast: ['wild_elephant', 'cobra', 'leopard'], yokai: ['phi_pop', 'ghost'], chief: 'bandit_chief' },
  portugal:{ thief: ['renegade', 'wako', 'water_bandit'], beast: ['python', 'monkey'], yokai: ['funayurei', 'ghost'], chief: 'pirate_chief' },
  banten:  { thief: ['wako', 'renegade', 'water_bandit'], beast: ['leopard', 'cobra', 'croc'], yokai: ['kuntilanak', 'wisp'], chief: 'pirate_chief' },
  sea:     { thief: ['wako', 'wako_gun', 'water_bandit'], beast: ['wako'], yokai: ['funayurei', 'funayurei', 'ghost'], chief: 'pirate_chief' },
};
export const CHIEF_CHANCE = 0.3;   // 넷 이상 무리에 두목이 섞여 나올 확률

// 사냥터. mult/bmult(선택): 일반 적·보스 세기 배율. den: 도적 산채(두령은 봉인석 대신 현상금·공적). chief: 셋째 판부터 섞여 나오는 두목
export const HUNTS = {
  bukhansan: { name: '북한산',     city: 'hanyang',  lv: 1,  foes: ['wolf', 'bandit', 'ghost', 'imp'],             boss: 'dokkaebi', bossLv: 13 },
  jirisan:   { name: '지리산 산채', city: 'busanpo',  lv: 6,  foes: ['hwajeok', 'bandit', 'bandit_bow'],          boss: 'den_jiri', bossLv: 19, den: true, chief: 'bandit_chief' },
  geumjeong: { name: '금정산',     city: 'busanpo',  lv: 9,  foes: ['tiger', 'ghost', 'boar', 'maiden'],           boss: 'gumiho',   bossLv: 23 },
  xishan:    { name: '서산 고묘',   city: 'beijing',  lv: 12,  foes: ['jiangshi', 'ghost', 'fox_spirit'],           boss: 'gangsi',   bossLv: 26 },
  taihu:     { name: '태호 수채',   city: 'hangzhou', lv: 15, foes: ['water_bandit', 'greenwood', 'greenwood_bow'], boss: 'den_taihu', bossLv: 31, den: true, chief: 'pirate_chief' },
  kurama:    { name: '구라마산',   city: 'kyoto',    lv: 17, foes: ['ronin', 'kappa', 'crow_tengu', 'oni'],        boss: 'tengu',    bossLv: 33 },
  goto:      { name: '고토 해적섬', city: 'nagasaki', lv: 19, foes: ['wako', 'wako_gun', 'funayurei'],             boss: 'umibozu',  bossLv: 40, chief: 'pirate_chief' },
  baekdu:    { name: '백두산',     city: 'geonju',   lv: 23, foes: ['tiger', 'wolf', 'bear', 'ghost'],             boss: 'sangun',   bossLv: 50 },
  yanbaru:   { name: '얀바루 숲',   city: 'naha',     lv: 25, foes: ['habu', 'mazimun', 'boar'],                   boss: 'kijimuna', bossLv: 55 },
  changbai:  { name: '장백 마적 소굴', city: 'geonju', lv: 27, foes: ['bandit_horse', 'mazeok_archer', 'bandit'],   boss: 'den_mazeok', bossLv: 60, den: true, chief: 'bandit_chief' },
  leifeng:   { name: '뇌봉탑',     city: 'hangzhou', lv: 31, foes: ['fox_spirit', 'python', 'maiden'],             boss: 'baeksa',   bossLv: 64 },
  myohyang:  { name: '묘향산',     city: 'pyongyang', lv: 40, foes: ['tiger', 'bear', 'imp', 'maiden'],           boss: 'bulgasari', bossLv: 66 },
  yalu:      { name: '압록강 산채', city: 'uiju',     lv: 44, foes: ['bandit_horse', 'mazeok_archer', 'renegade'], boss: 'den_yalu', bossLv: 70, den: true, chief: 'bandit_chief' },
  zhongshan: { name: '종산 고릉',   city: 'nanjing',  lv: 50, foes: ['jiangshi', 'fox_spirit', 'maiden'],          boss: 'jiutou',   bossLv: 74 },
  nanhai:    { name: '남해 해적 소굴', city: 'guangzhou', lv: 55, foes: ['wako', 'wako_gun', 'water_bandit', 'renegade'], boss: 'den_nanhai', bossLv: 78, den: true, chief: 'pirate_chief' },
  katsuragi: { name: '가쓰라기산', city: 'osaka',    lv: 60, foes: ['oni', 'crow_tengu', 'spiderling'],           boss: 'tsuchigumo', bossLv: 82 },
  marble:    { name: '오행산',     city: 'hoian',    lv: 65, foes: ['ma_da', 'python', 'leopard'],                boss: 'thuongluong', bossLv: 86 },
  wat:       { name: '밀림 폐사원', city: 'ayutthaya', lv: 70, foes: ['phi_pop', 'wild_elephant', 'cobra'],       boss: 'naga',     bossLv: 87 },
  blackship: { name: '흑선 밀수항', city: 'macau',    lv: 75, foes: ['renegade', 'wako_gun', 'water_bandit'],      boss: 'den_macau', bossLv: 93, den: true, chief: 'pirate_chief' },
  fuji:      { name: '후지산',     city: 'edo',      lv: 80, foes: ['oni', 'crow_tengu', 'kappa', 'spiderling'],  boss: 'orochi',   bossLv: 96 },
  krakatau:  { name: '불의 섬',     city: 'banten',   lv: 86, foes: ['wisp', 'kuntilanak', 'leopard', 'cobra'],    boss: 'banaspati', bossLv: 100 },
  jungle:    { name: '루손 밀림',   city: 'luzon',    lv: 35, foes: ['croc', 'tikbalang', 'manananggal', 'monkey'], boss: 'aswang',   bossLv: 70 },
};
// v0.34 들판 사냥터: 도시마다 초급(1~10)·중급(11~25)·상급(26~48)·고급(49~) 네 단계가 모두 있도록 채운다.
// [id, 도시, 이름, 옛 레벨, 주 무리(thief/beast/yokai), 우두머리 이름, 글자, 우두머리 바탕 적]
// 우두머리는 바탕 적을 크게 키운 것(fb). 잡으면 현상금·공적. 적 도감 수에는 세지 않는다.
const FIELD_HUNTS = [
  ['gwanak', 'hanyang', '관악산 범골', 16, 'beast', '외눈 범', '虎', 'tiger'],
  ['acha', 'hanyang', '아차산 옛 산성', 34, 'thief', '아차산 화적왕', '火', 'hwajeok'],
  ['samgak', 'hanyang', '삼각산 귀곡', 55, 'yokai', '삼각산 산귀', '鬼', 'ghost'],
  ['nakdong', 'busanpo', '낙동강 갈대밭', 18, 'thief', '갈대밭 수적 대장', '葦', 'bandit'],
  ['yeongdo', 'busanpo', '영도 해식굴', 36, 'yokai', '영도 물귀신', '水', 'maiden'],
  ['gadeok', 'busanpo', '가덕도 해적 요새', 58, 'thief', '가덕 해적 대장', '加', 'bandit_bow'],
  ['moran', 'pyongyang', '모란봉 솔숲', 4, 'beast', '모란봉 늙은 늑대', '狼', 'wolf'],
  ['daeseong', 'pyongyang', '대성산 옛 성', 20, 'thief', '대성산 화적 두목', '城', 'hwajeok'],
  ['guwol', 'pyongyang', '구월산 깊은 골', 62, 'yokai', '구월산 산 그림자', '月', 'imp'],
  ['galsup', 'uiju', '압록 강변 갈숲', 5, 'beast', '갈숲 멧돼지왕', '猪', 'boar'],
  ['tonggun', 'uiju', '통군정 뒷산', 21, 'beast', '통군정 흑곰', '熊', 'bear'],
  ['bongsu', 'uiju', '국경 폐봉수대', 64, 'yokai', '봉수대 원귀', '烽', 'ghost'],
  ['lugou', 'beijing', '노구교 들판', 3, 'beast', '들개 무리 우두머리', '犬', 'wolf'],
  ['badaling', 'beijing', '팔달령 장성', 38, 'thief', '장성 마적 두목', '長', 'bandit_horse'],
  ['mingling', 'beijing', '명 십삼릉', 60, 'yokai', '능묘 강시왕', '陵', 'jiangshi'],
  ['xuanwu', 'nanjing', '현무호 둑', 4, 'thief', '현무호 좀도둑 대장', '湖', 'greenwood'],
  ['yuhua', 'nanjing', '우화대', 17, 'yokai', '우화대 여우 아씨', '狐', 'fox_spirit'],
  ['qixia', 'nanjing', '서하산 절벽', 33, 'beast', '서하산 큰 구렁이', '蛇', 'python'],
  ['xihu', 'hangzhou', '서호 물안개 둑', 3, 'yokai', '서호 물안개 귀신', '霧', 'ghost'],
  ['tianmu', 'hangzhou', '천목산 운해', 66, 'beast', '천목산 백호', '白', 'tiger'],
  ['zhujiang', 'guangzhou', '주강 부두', 5, 'thief', '부두 깡패 두목', '埠', 'greenwood'],
  ['baiyun', 'guangzhou', '백운산', 19, 'beast', '백운산 구렁이', '蛇', 'python'],
  ['luofu', 'guangzhou', '나부산 도관', 40, 'yokai', '나부산 요사한 여우', '道', 'fox_spirit'],
  ['dejima', 'nagasaki', '데지마 뒷골목', 4, 'thief', '뒷골목 낭인', '浪', 'ronin'],
  ['unzen', 'nagasaki', '운젠 지옥 온천', 37, 'yokai', '운젠 지옥 오니', '湯', 'oni'],
  ['shimabara', 'nagasaki', '시마바라 폐성', 56, 'thief', '폐성 철포 대장', '砲', 'nobushi_gun'],
  ['yodo', 'osaka', '요도강 둑', 4, 'yokai', '요도강 갓파 대장', '河', 'kappa'],
  ['ikoma', 'osaka', '이코마산', 18, 'beast', '이코마 원숭이왕', '猿', 'monkey'],
  ['kii', 'osaka', '기이 산길', 35, 'thief', '기이 노부시 대장', '紀', 'nobushi'],
  ['kamo', 'kyoto', '가모강 둔치', 3, 'beast', '가모강 들개 대장', '犬', 'wolf'],
  ['oe', 'kyoto', '오에산 귀신굴', 42, 'yokai', '오에산 오니 장수', '鬼', 'oni'],
  ['hiei', 'kyoto', '히에이산 승병 요새', 58, 'thief', '히에이 승병 대장', '僧', 'ronin'],
  ['sumida', 'edo', '스미다강 갈밭', 5, 'beast', '갈밭 멧돼지', '猪', 'boar'],
  ['takao', 'edo', '다카오산', 22, 'yokai', '다카오 까마귀 덴구', '烏', 'crow_tengu'],
  ['hakone', 'edo', '하코네 고개', 40, 'thief', '하코네 관문 도적', '關', 'nobushi_gun'],
  ['pasture', 'geonju', '건주 목초지', 6, 'beast', '목초지 늑대왕', '狼', 'wolf'],
  ['heuksu', 'geonju', '흑수 얼음벌판', 63, 'beast', '얼음벌판 큰곰', '冰', 'bear'],
  ['coral', 'naha', '나하 산호 해변', 4, 'beast', '해변 큰 하부', '蛇', 'habu'],
  ['zakimi', 'naha', '자키미 옛 성터', 36, 'yokai', '성터 마지문', '魔', 'mazimun'],
  ['kerama', 'naha', '게라마 해적섬', 57, 'thief', '게라마 해적 두목', '帆', 'wako_gun'],
  ['pasig', 'luzon', '파시그 강변', 5, 'beast', '강변 원숭이 대장', '猿', 'monkey'],
  ['mangrove', 'luzon', '마닐라만 맹그로브', 20, 'beast', '맹그로브 늙은 악어', '鰐', 'croc'],
  ['mayon', 'luzon', '마욘 화산', 68, 'yokai', '화산 틱발랑', '馬', 'tikbalang'],
  ['hillgrave', 'macau', '마카오 언덕 묘지', 4, 'yokai', '언덕 묘지 귀신', '墓', 'ghost'],
  ['taipa', 'macau', '타이파 섬', 18, 'beast', '타이파 구렁이', '蛇', 'python'],
  ['smuggler', 'macau', '주강 어귀 밀수선', 38, 'thief', '밀수선 선장', '船', 'renegade'],
  ['thubon', 'hoian', '투본강 나루', 5, 'thief', '나루 수적 대장', '渡', 'water_bandit'],
  ['chamtower', 'hoian', '참족 옛 탑', 21, 'yokai', '옛 탑의 마다', '塔', 'ma_da'],
  ['haivan', 'hoian', '하이반 고개', 39, 'beast', '하이반 표범', '豹', 'leopard'],
  ['paddy', 'ayutthaya', '짜오프라야 논둑', 4, 'beast', '논둑 큰 코브라', '蛇', 'cobra'],
  ['lopburi', 'ayutthaya', '롭부리 옛 사원', 19, 'yokai', '롭부리 피 폽', '廟', 'phi_pop'],
  ['khaoyai', 'ayutthaya', '카오야이 밀림', 41, 'beast', '밀림 코끼리 왕', '象', 'wild_elephant'],
  ['swamp', 'banten', '반텐 해안 습지', 5, 'beast', '습지 악어', '鰐', 'croc'],
  ['sunda', 'banten', '순다 해협 암초', 22, 'thief', '해협 해적 대장', '峽', 'wako'],
  ['ujungkulon', 'banten', '우중쿨론 밀림', 45, 'beast', '우중쿨론 표범', '豹', 'leopard'],
];
for (const [id, city, name, lv, fam, bname, mark, base] of FIELD_HUNTS) {
  const R = REGION_FOES[CITIES[city].owner], B = ENEMIES[base];
  const other = fam === 'yokai' ? 'beast' : fam === 'beast' ? 'thief' : 'beast';
  const foes = [...new Set([...R[fam].slice(0, 3), R[other][0]])];
  const bossLv = Math.min(95, lv + 12), fb = 'fb_' + id;
  ENEMIES[fb] = { ...B, name: bname, mark, hp: Math.round(B.hp * 4.5), atk: Math.round(B.atk * 1.3), def: Math.round(B.def * 1.5),
    boss: true, fb: true, chief: false, artAlt: base, bounty: Math.max(800, Math.round(bossLv * 100 / 100) * 100), ab: [...new Set([...(B.ab || []), 'summon'])], summon: base };
  HUNTS[id] = { name, city, lv, foes, boss: fb, bossLv, field: true, chief: lv >= 26 ? R.chief : undefined };
}
// 새 시대: 전설 요괴(봉인석으로 거느리는 ★4)는 높은 곳으로 옮긴다. 원래 사냥터는 그 레벨에 그대로 두고 보스만 들판 우두머리(fb)로 바꾸고,
// 요괴는 같은 산의 「깊은 골」(새 Lv100~190, 예전 순서 그대로)에서 나온다. 잡아도 봉인석은 낮은 확률로만 나온다 (engine SEAL_CHANCE)
{
  const Y = Object.keys(HUNTS).filter(h => !HUNTS[h].den && !HUNTS[h].field && UNITS[HUNTS[h].boss]?.rarity === 4).sort((a, b) => HUNTS[a].lv - HUNTS[b].lv);
  Y.forEach((h, i) => {
    const H = HUNTS[h], nl = 100 + Math.round(i * 90 / Math.max(1, Y.length - 1));
    HUNTS[h + '_deep'] = { ...H, name: H.name.replace(/ .*$/, '') + ' 깊은 골', lv: Math.round(toOldLv(nl)), bossLv: Math.round(toOldLv(Math.min(MAX_LEVEL, nl + 10))), yokai: true };
    const base = H.foes.find(f => ENEMIES[f] && !ENEMIES[f].boss) || H.foes[0], B = ENEMIES[base], fb = 'fb_' + h, bossLv = Math.min(95, H.lv + 12);
    ENEMIES[fb] = { ...B, name: `${H.name.replace(/ .*$/, '')} ${B.name} 두목`, hp: Math.round(B.hp * 4.5), atk: Math.round(B.atk * 1.3), def: Math.round(B.def * 1.5),
      boss: true, fb: true, chief: false, artAlt: base, bounty: Math.max(800, bossLv * 100), ab: [...new Set([...(B.ab || []), 'summon'])], summon: base };
    Object.assign(H, { boss: fb, bossLv, field: true });
  });
}
// 새 시대 극지 사냥터: 높은 사냥터가 모자란 다섯 도시에 하나씩 (새 Lv150~195). 그 고장 적을 크게 키운 우두머리
const POLAR_HUNTS = [
  ['pearlriver', 'guangzhou', '주강 어귀 폭풍 바다', 150, 'thief', '폭풍 바다 해적왕', '颶', 'wako_gun'],
  ['yalu_ice', 'uiju', '압록강 얼음 협곡', 160, 'beast', '얼음 협곡 백곰', '氷', 'bear'],
  ['abyss', 'naha', '류큐 해구', 172, 'yokai', '해구의 선유령 제독', '淵', 'funayurei'],
  ['typhoon', 'macau', '태풍의 눈 무인도', 184, 'thief', '무인도 반역 함장', '颱', 'renegade'],
  ['cheonji', 'geonju', '백두산 천지 얼음굴', 195, 'beast', '천지 얼음 산군', '雪', 'tiger'],
];
for (const [id, city, name, nl, fam, bname, mark, base] of POLAR_HUNTS) {
  const R = REGION_FOES[CITIES[city].owner], B = ENEMIES[base];
  const other = fam === 'yokai' ? 'beast' : fam === 'beast' ? 'thief' : 'beast';
  const foes = [...new Set([...R[fam].slice(0, 3), R[other][0]])];
  const lv = Math.round(toOldLv(nl)), bossLv = Math.round(toOldLv(Math.min(MAX_LEVEL, nl + 5))), fb = 'fb_' + id;
  ENEMIES[fb] = { ...B, name: bname, mark, hp: Math.round(B.hp * 5.5), atk: Math.round(B.atk * 1.45), def: Math.round(B.def * 1.6),
    boss: true, fb: true, chief: false, artAlt: base, bounty: Math.round(bossLv * 150 / 100) * 100, ab: [...new Set([...(B.ab || []), 'summon'])], summon: base };
  HUNTS[id] = { name, city, lv, foes, boss: fb, bossLv, field: true, polar: true, chief: R.chief };
}
// 2026-12-16 주강 어귀(Lv150)는 해적 무리라 같은 레벨 요괴·짐승 사냥터보다 훨씬 쉬워 Lv150대 봇이 거의 다 여기로 몰려 93% 이기던 것 (1.3은 7%로 지나침)
HUNTS.pearlriver.mult = 1.15;
HUNTS.abyss.mult = 0.85;   // 류큐 해구(Lv172) 요괴 무리는 같은 레벨 사냥터보다 훨씬 어려워 3단계 34%
// 사냥터 레벨은 옛 눈금으로 적어 두고 새 눈금으로 바꿔 쓴다 (lv0: 옛 눈금, 보상 계산용)
for (const H of Object.values(HUNTS)) { H.lv0 = H.lv; H.lv = toNewLv(H.lv); H.bossLv = toNewLv(H.bossLv); }
export const HUNT_STAGES = 3;

export const JOBS = {
  sword:  { name: '검객', desc: '튼튼한 근접 보병. 필살기 일섬' },
  bow:    { name: '궁사', desc: '후방 원거리. 필살기 삼연시' },
  taoist: { name: '도사', desc: '술법으로 적 전체 공격. 필살기 뇌전부' },
};

// 상인 특기 (v0.28): 6종. 효과는 상단 등급(0~9)에 따라 lo→hi로 자란다. perkValue(k, g)가 지금 수치
export const PERKS = {
  haggle:  { name: '흥정',   icon: '商', lo: 3,  hi: 6,  text: v => `시장에서 살 때 ${v}% 싸게, 팔 때 ${v}% 비싸게 (위탁 판매·납품 포함)` },
  swift:   { name: '발 빠름', icon: '足', lo: 15, hi: 30, text: v => `모든 길(육로·뱃길) 이동 일수 ${v}% 단축 — 2일 넘는 길은 적어도 하루 준다` },
  ears:    { name: '소문통', icon: '耳', lo: 1,  hi: 3,  text: v => `주점 소문이 도시마다 하루 한 번 공짜. 도시에 닿으면 ${['', '이웃 도시', '두 칸 안 도시', '모든 도시'][v]}의 시세를 알게 된다` },
  martial: { name: '무예',   icon: '武', lo: 4,  hi: 10, text: v => `일행 전원 체력·공격·방어 ${v}% 상승 (주인공은 ${v * 2}%)` },
  porter:  { name: '짐꾼',   icon: '荷', lo: 10, hi: 25, text: v => `수레 짐칸 ${v}% 늘어남 (배 짐칸 포함)` },
  charm:   { name: '인망',   icon: '仁', lo: 15, hi: 30, text: v => `용병 고용비와 월급 ${v}% 싸게` },
};
export const perkValue = (k, g = 0) => { const P = PERKS[k]; if (!P) return 0; g = Math.max(0, Math.min(9, g || 0)); return k === 'ears' ? 1 + Math.floor(g / 4) : Math.round(P.lo + (P.hi - P.lo) * g / 9); };
export const perkText = (k, g = 0) => PERKS[k] ? PERKS[k].text(perkValue(k, g)) : '';
// 등급에 비례하는 고정 비용 (v0.28)
export const costScale = g => 1 + Math.max(0, Math.min(9, g || 0));       // 소문·뱃삯·특기 바꾸기: 1~10배
export const PERK_CHANGE = 5000;

export const START_CITY = { joseon: 'hanyang', ming: 'beijing', japan: 'kyoto' };

export const RIVALS = [
  { id: 'baekun', name: '백운상단', nation: 'joseon', style: 'careful', gold: 6000, city: 'hanyang',
    lines: ['장사는 서두르면 망하는 법이지요.', '이번 철에는 인삼이 좋겠더군요.', '먼 길엔 늘 호위를 데리고 다니시오.'] },
  { id: 'geumryong', name: '금룡호', nation: 'ming', style: 'hoard', gold: 9000, city: 'hangzhou',
    lines: ['물건은 많이 쥔 자가 값을 정하는 법!', '비단 시세는 내 손안에 있소.', '하하, 오늘도 창고가 꽉 찼구려.'] },
  { id: 'minatoya', name: '미나토야', nation: 'japan', style: 'opportunist', gold: 7000, city: 'nagasaki',
    lines: ['전쟁이 나면 화약값이 하늘로 솟지요.', '남만 상인들이 향신료를 잔뜩 풀었더군요.', '난세야말로 상인의 대목입니다.'] },
];

const j = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + ((c >= 0 && c % 28) ? a : b); };
export const MARKET_EVENTS = [
  { kind: 'shortage', text: (c, g) => `${c}에 ${j(g, '이', '가')} 귀해졌다`, mult: 2.4 },
  { kind: 'glut',     text: (c, g) => `${c}에 ${j(g, '이', '가')} 넘쳐난다`, mult: 0.5 },
  { kind: 'festival', text: (c, g) => `${c}에 큰 잔치가 열려 ${g} 수요가 늘었다`, mult: 1.9 },
];
export const DISASTER = { text: c => `${c}에 가뭄이 들어 쌀값이 치솟는다`, goods: { rice: 2.6, herbs: 1.6 } };

export const ACHIEVEMENTS = [
  { id: 'first_profit', name: '첫 이문',       desc: '이익을 남기고 물건 팔기', title: '초짜 상인' },
  { id: 'big_profit',   name: '대박',         desc: '한 번 거래로 3,000냥 이상 이익', title: '대박 상인' },
  { id: 'rich10k',      name: '만냥 부자',     desc: '자산 10,000냥 달성', title: '만냥 객주' },
  { id: 'rich50k',      name: '오만냥 거부',   desc: '자산 50,000냥 달성', title: '거부' },
  { id: 'hire5',        name: '용병단',       desc: '용병 5명 보유', title: '용병대장' },
  { id: 'promote',      name: '정예 육성',     desc: '용병 한 명을 정예로 전직', title: '조련사' },
  { id: 'ascend',       name: '영웅의 탄생',   desc: '정예 용병을 영웅으로 전직', title: '영웅 조련사' },
  { id: 'legendary',    name: '역사에 이름을', desc: '영웅 용병을 전설로 전직', title: '사관(史官)' },
  { id: 'codex_leg5',   name: '열전(列傳)',   desc: '도감에 전설 인물 5명 올리기', title: '열전 편찬자' },
  { id: 'codex_full',   name: '천하 인물지',   desc: '일반 병종 도감을 전설 단계까지 모두 채우기', title: '천하의 사관' },
  { id: 'bond',         name: '인연',         desc: '역사 인연 조합으로 출전', title: '인연을 잇는 자' },
  { id: 'hero',         name: '영웅과 함께',   desc: '영웅 용병 영입', title: '영웅의 벗' },
  { id: 'beast20',      name: '견문록',       desc: '적 도감에 20종 올리기', title: '박물가' },
  { id: 'beast_all',    name: '천하 요괴록',   desc: '적 도감을 모두 채우기', title: '백귀를 아는 자' },
  { id: 'den3',         name: '산채 소탕',     desc: '모든 산채의 두령을 토벌', title: '포도대장' },
  { id: 'legend',       name: '봉인 해제',     desc: '전설 요괴 용병 획득', title: '요괴 사냥꾼' },
  { id: 'war',          name: '참전',         desc: '전쟁에서 전공 세우기', title: '의병' },
  { id: 'rank2',        name: '벼슬길',       desc: '관직 2단계 달성', title: '나리' },
  { id: 'shop',         name: '첫 점포',       desc: '도시에 점포 열기', title: '객주' },
  { id: 'smith',        name: '명품 장비',     desc: '명품 장비 만들기', title: '장인의 벗' },
  { id: 'plus10',       name: '극한 강화',     desc: '장비를 +10까지 강화', title: '쇠를 다루는 자' },
  { id: 'frontier',     name: '팔방 유람',     desc: '모든 도시를 가 보기', title: '천하 행상' },
  { id: 'ex_sight10',   name: '구경꾼',       desc: '명소 10곳 둘러보기', title: '유람객' },
  { id: 'ex_sight_all', name: '천하 견문',     desc: '모든 도시의 명소를 둘러보기', title: '천하 견문가' },
  { id: 'ex_hidden5',   name: '숨은 길',       desc: '숨은 장소 5곳 탐사하기', title: '탐험가' },
  { id: 'ex_event10',   name: '해결사',       desc: '도시 사건 10개 해결하기', title: '해결사' },
  { id: 'ex_nat',       name: '나라를 알다',   desc: '한 나라의 명소를 모두 둘러보기', title: '견문 상인' },
  // 숨은 업적 (이스터에그): 얻기 전에는 ??? 로 보인다
  { id: 'egg_isle',     name: '안개 속의 섬', desc: '지도에 없는 섬을 보다', title: '뱃사람의 헛것', hidden: true },
  { id: 'egg_regular',  name: '또 자네인가',  desc: '한 물건을 백 번 사고팔기', title: '단골', hidden: true },
  { id: 'egg_cat',      name: '길고양이',     desc: '고양이가 따라오다', title: '고양이 집사', hidden: true },
  { id: 'egg_moon',     name: '보름달 노래',   desc: '보름 바다에서 노래를 듣다', title: '달빛 손님', hidden: true },
  { id: 'egg_broke',    name: '국밥 한 그릇', desc: '빈털터리로 하루를 넘기다', title: '무일푼', hidden: true },
  { id: 'egg_potato',   name: '흙덩이 거래',   desc: '수상한 상인에게 감자를 사다', title: '감자 상인', hidden: true },
  { id: 'ssireum',      name: '천하장사',     desc: '단오 씨름판에서 이기기', title: '천하장사' },
  { id: 'monopoly',     name: '깃발',         desc: '도시 투자 1위로 도시 깃발 꽂기', title: '도고' },
  { id: 'tower30',      name: '탑의 주인',     desc: '시련의 탑 30층 오르기', title: '등천객' },
  { id: 'tower50',      name: '구름 위',       desc: '시련의 탑 50층 오르기', title: '운상객' },
  { id: 'tower100',     name: '백 층의 바람',   desc: '시련의 탑 100층 오르기', title: '백층 장사' },
  { id: 'tower150',     name: '별에 닿은 손',   desc: '시련의 탑 150층 오르기', title: '적성객' },
  { id: 'tower200',     name: '하늘 꼭대기',   desc: '시련의 탑 200층 오르기', title: '천정 상인' },
  { id: 'daily7',       name: '한 주 개근',     desc: '출석 도장 7일 이어 찍기', title: '개근 상인' },
  { id: 'weekly',       name: '원정대',       desc: '이번 주 원정에서 한 단계를 함께 깨기', title: '원정대' },
  { id: 'mythic',       name: '대요괴를 베다', desc: '대요괴 하나 쓰러뜨리기', title: '요괴 사냥꾼' },
  { id: 'mythic_all',   name: '사방 신수',     desc: '대요괴 넷 모두 쓰러뜨리기', title: '천하무쌍' },
  { id: 'myth_unit',    name: '신화가 되다',   desc: '용병 하나를 신화로 올리기', title: '신화의 주인' },
  { id: 'myth_gear',    name: '신의 물건',     desc: '신화 장비 얻기', title: '신물 지기' },
  { id: 'first_myth_unit', name: '천하 최초 · 신화', desc: '천하에서 가장 먼저 용병을 신화로 올리기', title: '천하 최초 신화' },
  { id: 'first_myth_gear', name: '천하 최초 · 신물', desc: '천하에서 가장 먼저 신화 장비 얻기', title: '천하 최초 신물' },
  { id: 'legend_set',   name: '전설의 무장',   desc: '전설 무기·갑옷·장신구를 한 용병에게', title: '신병 주인' },
  { id: 'base',         name: '본거지',       desc: '상단 본거지 짓기', title: '대방' },
  { id: 'fleet',        name: '보물선',       desc: '가장 큰 무역선 띄우기', title: '해상왕' },
  { id: 'investor',     name: '큰손',         desc: '도시 투자 합계 30만 냥', title: '전주' },
  { id: 'bigwar',       name: '대회전',       desc: '큰 전투 세 판을 모두 이기기', title: '대장군' },
  { id: 'general',      name: '출정 건의',     desc: '내 건의로 전쟁 일으키기', title: '책사' },
  { id: 'top1',         name: '천하제일 상단', desc: '천상의 길 세 가지를 모두 이루기', title: '천상(天商)' },
];

// ---------- 장비 ----------
export const MATS = {
  iron:   { name: '쇠가죽', icon: '鐵', price: 50 },   // v0.19: 철·가죽을 하나로
  spirit: { name: '영석', icon: '靈', price: 0 },   // 사서 구할 수 없음: 요괴에게서만
  star:   { name: '천외운철', icon: '隕', price: 0, note: '시련의 탑·원정 본진·대요괴' },   // 전설 장비 재료
  dragon: { name: '용린', icon: '鱗', price: 0, note: '대요괴·시련의 탑 150층 위·이번 주 원정' },   // 새 시대: 신화 전직·신화 장비 강화
};
// 등급별 제작: 돈 + 재료. 무기는 공격, 방어구는 방어와 체력을 % 올린다.
export const EQUIP = {
  tiers: [null,
    { name: '철제', cost: 300,  mats: { iron: 3 } },
    { name: '강철', cost: 1200, mats: { iron: 9 } },
    { name: '명품', cost: 4000, mats: { iron: 10, spirit: 3 } },
    { name: '전설', cost: 16000, mats: { iron: 10, spirit: 6, star: 3 } },   // 2026-12-14 30000→16000: Lv120 돈 벽(6명 한 벌 사냥 1,400판) 완화, 아래 등급의 약 4배
  ],
  set: { atk: 0.08, sp: 0.15 },   // 전설 무기+갑옷: 공격·방어 +8%, 전설 장신구까지: 필살 게이지 +15%
  weapon: { tier: 0.12, plus: 0.04 },          // 공격 +%
  armor:  { tier: 0.12, plus: 0.03, hp: 0.08 }, // 방어 +%, 체력 +%
  helm:   { def: 0.05, hp: 0.05, plus: 0.015 },  // 투구(v0.18): 방어·체력 +%
  maxPlus: 10,
  enhanceCost: (tier, plus) => 350 * tier * (plus + 1),   // 2026-12-15 150→350: 강화가 너무 싸 후반이 거의 지지 않던 것
  enhanceMat: { 1: 'iron', 2: 'iron', 3: 'spirit', 4: 'spirit' },
};
export const WEAPON_NAME = { inf: '칼', cav: '창', rng: '활', mag: '부채' };

// 장신구(노리개·부적): 세 번째 칸. 능력치 대신 전투 효과를 준다.
// base는 +0일 때, plus는 강화 1단계마다 더해지는 값. 전설 장신구는 보스에게서만 얻는다.
export const CHARM_STATS = {
  crit:  { name: '치명타',   fmt: v => `치명타 확률 ${Math.round(v * 100)}%` },
  spd:   { name: '속도',     fmt: v => `속도 +${Math.round(v * 100)}%` },
  sp:    { name: '기세',     fmt: v => `필살 게이지 +${Math.round(v * 100)}%` },
  drain: { name: '흡혈',     fmt: v => `준 피해의 ${Math.round(v * 100)}% 회복` },
  ward:  { name: '막기',     fmt: v => `받는 피해 −${Math.round(v * 100)}%` },
  exp:   { name: '깨달음',   fmt: v => `경험치 +${Math.round(v * 100)}%` },
};
export const CHARMS = {
  claw:    { name: '범발톱 노리개', icon: '爪', base: { crit: 0.12 },  plus: { crit: 0.02 } },
  wind:    { name: '바람깃 부적',   icon: '風', base: { spd: 0.10 },   plus: { spd: 0.02 } },
  dragon:  { name: '청룡 구슬',     icon: '珠', base: { sp: 0.20 },    plus: { sp: 0.04 } },
  leech:   { name: '흡혈 비녀',     icon: '簪', base: { drain: 0.08 }, plus: { drain: 0.012 } },
  turtle:  { name: '거북 등갑패',   icon: '龜', base: { ward: 0.08 },  plus: { ward: 0.012 } },
  scholar: { name: '문창성 부적',   icon: '文', base: { exp: 0.20 },   plus: { exp: 0.04 } },
  // 전설 (보스를 이기면 35% 확률, 하나씩만)
  dk_bell:   { name: '도깨비 방울', icon: '鈴', legend: 'dokkaebi', base: { sp: 0.30, crit: 0.08 },   plus: { sp: 0.04, crit: 0.01 } },
  fox_bead:  { name: '여우 구슬',   icon: '狐', legend: 'gumiho',   base: { drain: 0.12, spd: 0.08 }, plus: { drain: 0.012, spd: 0.015 } },
  tiger_fang:{ name: '산군 송곳니', icon: '牙', legend: 'sangun',   base: { crit: 0.18, ward: 0.06 }, plus: { crit: 0.015, ward: 0.01 } },
  tengu_fan: { name: '텐구 깃부채', icon: '扇', legend: 'tengu',    base: { spd: 0.18, sp: 0.15 },    plus: { spd: 0.02, sp: 0.03 } },
  jiang_tal: { name: '강시 부적',   icon: '符', legend: 'gangsi',   base: { ward: 0.10, drain: 0.05 }, plus: { ward: 0.01, drain: 0.008 } },
  white_pearl:{ name: '백사 여의주', icon: '珠', legend: 'baeksa',   base: { sp: 0.25, exp: 0.15 },    plus: { sp: 0.03, exp: 0.02 } },
  sea_conch: { name: '해령 소라',   icon: '螺', legend: 'umibozu',  base: { ward: 0.08, sp: 0.20 },   plus: { ward: 0.01, sp: 0.03 } },
  kiji_ember:{ name: '키지무나 불씨', icon: '炎', legend: 'kijimuna', base: { spd: 0.15, crit: 0.10 }, plus: { spd: 0.02, crit: 0.01 } },
  bulga_iron:{ name: '불가사리 쇳조각', icon: '鐵', legend: 'bulgasari', base: { ward: 0.12, drain: 0.04 }, plus: { ward: 0.012, drain: 0.006 } },
  nine_feather:{ name: '구두조 깃',  icon: '羽', legend: 'jiutou',   base: { sp: 0.25, spd: 0.10 },   plus: { sp: 0.03, spd: 0.015 } },
  spider_knot:{ name: '거미줄 매듭', icon: '網', legend: 'tsuchigumo', base: { ward: 0.08, crit: 0.12 }, plus: { ward: 0.01, crit: 0.012 } },
  jiao_scale:{ name: '교룡 비늘',   icon: '鱗', legend: 'thuongluong', base: { drain: 0.10, ward: 0.08 }, plus: { drain: 0.012, ward: 0.01 } },
  naga_gem:  { name: '나가 보주',   icon: '寶', legend: 'naga',     base: { sp: 0.20, drain: 0.10 },  plus: { sp: 0.03, drain: 0.012 } },
  orochi_fang:{ name: '오로치 독니', icon: '牙', legend: 'orochi',   base: { crit: 0.20, drain: 0.06 }, plus: { crit: 0.015, drain: 0.008 } },
  hell_core: { name: '업화의 핵',   icon: '炎', legend: 'banaspati', base: { crit: 0.15, sp: 0.20 },  plus: { crit: 0.015, sp: 0.03 } },
  aswang_claw:{ name: '아스왕 손톱', icon: '爪', legend: 'aswang',   base: { drain: 0.15, crit: 0.08 }, plus: { drain: 0.015, crit: 0.01 } },
  // 대요괴의 장신구 (대요괴를 처음 이기면 반드시)
  dragon_pearl:{ name: '흑룡 여의주', icon: '龍', legend: 'heukryong', base: { sp: 0.35, ward: 0.10 }, plus: { sp: 0.04, ward: 0.012 } },
  cloud_plume: { name: '응룡 깃',     icon: '雲', legend: 'eungryong', base: { spd: 0.22, crit: 0.12 }, plus: { spd: 0.02, crit: 0.012 } },
  giant_stone: { name: '거인의 조약돌', icon: '岩', legend: 'daidara', base: { ward: 0.16, drain: 0.06 }, plus: { ward: 0.012, drain: 0.008 } },
  garuda_quill:{ name: '금시조 깃촉', icon: '鵬', legend: 'garuda',   base: { crit: 0.22, sp: 0.20 }, plus: { crit: 0.015, sp: 0.03 } },
};
export const CHARM_CRAFT = { cost: 800, mats: { iron: 2, spirit: 1 } };
export const CHARM_MAX = 5;
export const charmEnhance = (legend, plus) => ({ cost: 300 * (plus + 1) * (legend ? 2 : 1), mat: legend ? 'spirit' : 'iron' });
export const CRIT_MULT = 1.6;
export const BAG_MAX = 60;
export const LEGEND_CHARM_DROP = 0.35;

// ---------- 점포 ----------
export const SHOP = {
  price: { hanyang: 7000, busanpo: 5000, beijing: 8000, hangzhou: 7000, nagasaki: 6000, kyoto: 7000, geonju: 4000, naha: 4500, luzon: 5000,
    pyongyang: 5000, uiju: 4000, nanjing: 7500, guangzhou: 7000, macau: 6500, osaka: 7000, edo: 6000, hoian: 5000, ayutthaya: 5500, banten: 5000 },
  upgrade: [null, 6000, 15000, 50000, 120000],      // 2~5단계로 올리는 값 (4·5단계: 2026-12-15 후반 사업)
  rent: [0, 250, 600, 1200, 4000, 9000],         // 매달 기본 수입
  store: [0, 100, 200, 400, 700, 1000],         // 창고 칸
  consign: [0, 4, 8, 14, 24, 36],            // 하루 위탁 판매 수량
};
export const MONOPOLY = { rank: 3, cost: 12000, discount: 0.9 };

// 전투 특성: 일반 용병은 Lv40에 깨우치고, 영웅·전설은 처음부터 가진다
export const TRAITS = {
  counter: { name: '반격', desc: '맞으면 25% 확률로 되받아친다' },
  charge:  { name: '선봉', desc: '전투가 시작되면 먼저 움직이고 첫 공격이 1.5배' },
  double:  { name: '연사', desc: '20% 확률로 한 번 더 공격한다' },
  focus:   { name: '기공', desc: '필살 게이지가 1.5배 빨리 찬다' },
};
export const CLASS_TRAIT = { inf: 'counter', cav: 'charge', rng: 'double', mag: 'focus' };
export const ROLE_TRAIT = { grd: 'counter', asl: 'charge', sht: 'double', tac: 'focus', med: 'focus' };
export const TRAIT_LEVEL = 40;
// 진형: 근접(보병·기병)은 앞줄, 원거리·도사는 뒷줄이 기본. 뒷줄 근접병은 공격이 약해진다
export const ROW = { backMelee: 0.6, frontBias: 0.95,
  // 2026-12-16 의원 손보기 (모든 의원 병종 공통): 앞줄 의원은 치료 ×0.5 (승병을 앞에 세우는 편이 기본 배치보다 훨씬 세던 것),
  // 의원이 여럿이면 한 명 늘 때마다 각자 치료가 줄어든다 (2명 각자 ×0.57, 3명 ×0.4 — 5명 일행에서 의원 둘이 오행진의 두세 배 이기던 것.
  // 봇: 0.25로는 노로·명 도사 둘이 여전히 73·65% 대 36·28%, 0.75에서 오행진과 비슷)
  frontHeal: 0.5, healStack: 0.75 };   // 2026-12-15 0.85→0.95, 도발도 앞줄 방패만

// ---------- 인연 ----------
// 같은 나라 용병이 출전 파티에 n명 이상이면 공격·방어 보너스 (주인공은 고른 나라로 셈)
export const NATION_BOND = [{ n: 3, pct: 0.05 }, { n: 5, pct: 0.10 }];
// 역사 인연: need의 병종들이 모두 전설 단계로 함께 출전하면 아군 전체에 효과
export const BONDS = [
  { id: 'fortress', name: '조선 수성',     need: ['joseon_infantry', 'joseon_cannon'], eff: { ward: 0.10 }, desc: '받는 피해 −10%', note: '권율과 김시민, 산성과 성곽을 지킨 두 장수' },
  { id: 'allied',   name: '조명 연합 수군', need: ['joseon_archer', 'ming_navy'],      eff: { sp: 0.20 },   desc: '필살 게이지 +20%', note: '이순신과 진린, 마지막 바다를 함께한 두 제독' },
  { id: 'noryang',  name: '노량의 노장',   need: ['joseon_archer', 'ming_marine'],    eff: { atk: 0.10 },  desc: '공격 +10%', note: '이순신과 등자룡, 같은 바다에서 스러진 두 장수' },
  { id: 'righteous',name: '의병과 승군',   need: ['joseon_militia', 'joseon_monk'],   eff: { atk: 0.10 },  desc: '공격 +10%', note: '곽재우와 사명대사, 나라를 지키러 일어선 선비와 스님' },
  { id: 'relief',   name: '명의 원군',     need: ['ming_spearman', 'ming_cavalry'],   eff: { crit: 0.08 }, desc: '치명타 +8%', note: '이여송과 유정, 조선에 온 명의 장수들' },
  { id: 'wokou',    name: '왜구 토벌',     need: ['ming_shield', 'ming_marine'],      eff: { ward: 0.08 }, desc: '받는 피해 −8%', note: '척계광과 등자룡, 해안의 왜구와 싸운 장수들' },
  { id: 'warlords', name: '전국의 맹장',   need: ['japan_spear', 'japan_cavalry'],    eff: { spd: 0.10 },  desc: '속도 +10%', note: '혼다 다다카쓰와 사나다 유키무라, 이름난 두 무장' },
  { id: 'banners',  name: '팔기의 시작',   need: ['jurchen_rider', 'jurchen_axe'],    eff: { atk: 0.10 },  desc: '공격 +10%', note: '누르하치와 에이두, 여진을 하나로 묶은 칸과 맹장' },
  { id: 'southsea', name: '남해 교역로',   need: ['portugal_halberd', 'banten_pikeman'], eff: { crit: 0.08 }, desc: '치명타 +8%', note: '핀투와 하사누딘, 후추 바닷길에서 만난 떠돌이와 왕' },
  { id: 'islands',  name: '섬의 왕들',     need: ['namman_gunner', 'luzon_kris'],     eff: { drain: 0.06 }, desc: '흡혈 +6%', note: '라자 술레이만과 라푸라푸, 바다 건너 함대에 맞선 섬의 우두머리들' },
  { id: 'jingbi',   name: '징비와 의병',   need: ['joseon_strategist', 'joseon_militia'], eff: { sp: 0.15 }, desc: '필살 게이지 +15%', note: '류성룡과 곽재우, 조정과 들판에서 전란을 버틴 두 사람' },
  { id: 'founders', name: '건주의 기둥',   need: ['jurchen_rider', 'jurchen_ironclad'], eff: { ward: 0.08 }, desc: '받는 피해 −8%', note: '누르하치와 피옹돈, 팔기를 세운 칸과 대신' },
  { id: 'manila',   name: '마닐라 만의 왕들', need: ['namman_gunner', 'luzon_babaylan'], eff: { atk: 0.08 }, desc: '공격 +8%', note: '라자 술레이만과 라칸둘라, 마닐라 만을 함께 다스린 두 왕' },
];

// 규칙 검사: 일반 병종은 모두 영웅·전설(역사 인물) 전직 모습을 가져야 하고, 떠돌이 장수는 지어낸 인물이어야 한다
for (const t in UNITS) if (UNITS[t].rarity === 1 && (!ASCEND_FORM[t] || !LEGEND_FORM[t] || !TRIALS[t])) console.warn(`[천상] ${t}: 영웅·전설 전직 모습 또는 전설 시험이 없음`);
