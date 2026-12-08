// 장수 데이터.
// [id, 이름, 소속, 위치, 통솔, 무력, 지력, 매력, 특기, 종족, 출생(TA), 충성, 플래그]
// 소속: 세력 id / '-free' 재야(자유민족 성향) / '?free' 숨은 재야 / '-shadow' 재야(어둠 성향)
// 플래그: L 충성 고정 / any 진영 무관 등용 가능 / leader 세력 군주 / secret:세력 배신 시 합류할 세력
//         life:N 수명(종족 기본값 대신) / appear:년 그 해에 등장하는 후계자 / heir:id 부모 장수
const ROWS = [
  // 곤도르
  ['denethor',  '데네소르 2세', 'gondor', 'minastirith', 80, 60, 90, 60, '통치', '인간', 2930, 100, 'L leader life:95'],
  ['boromir',   '보로미르',     'gondor', 'osgiliath',   85, 90, 60, 80, '용맹', '인간', 2978, 95, 'life:120'],
  ['faramir',   '파라미르',     'gondor', 'ithilien',    85, 75, 85, 85, '궁술,은신', '인간', 2983, 95, 'life:120'],
  ['imrahil',   '임라힐',       'gondor', 'dolamroth',   85, 80, 75, 80, '기마', '인간', 2955, 90, 'life:120'],
  ['beregond',  '베레곤드',     'gondor', 'minastirith', 55, 70, 45, 55, '', '인간', 2980, 85, ''],
  ['forlong',   '포를롱',       'gondor', 'lossarnach',  60, 70, 35, 55, '용맹', '인간', 2950, 85, ''],
  ['angbor',    '앙보르',       'gondor', 'pelargir',    65, 70, 50, 60, '', '인간', 2960, 80, ''],
  ['hirluin',   '히를루인',     'gondor', 'linhir',      50, 60, 40, 50, '궁술', '인간', 2970, 80, ''],
  ['mablung',   '마브룽',       'gondor', 'ithilien',    55, 55, 60, 50, '은신', '인간', 2975, 85, ''],
  ['ingold',    '잉골드',       'gondor', 'cairandros',  50, 55, 45, 45, '축성', '인간', 2972, 80, ''],
  // 로한
  ['theoden',   '세오덴',       'rohan', 'edoras',      80, 75, 65, 85, '기마', '인간', 2948, 100, 'L leader'],
  ['eomer',     '에오메르',     'rohan', 'eastemnet',   88, 88, 60, 75, '기마,용맹', '인간', 2991, 90, ''],
  ['eowyn',     '에오윈',       'rohan', 'edoras',      60, 80, 65, 80, '용맹', '인간', 2995, 90, ''],
  ['theodred',  '세오드레드',   'rohan', 'helmsdeep',   75, 78, 55, 70, '기마', '인간', 2978, 95, ''],
  ['erkenbrand','에르켄브란드', 'rohan', 'helmsdeep',   75, 70, 55, 65, '축성', '인간', 2960, 90, ''],
  ['gamling',   '감링',         'rohan', 'helmsdeep',   50, 60, 45, 50, '', '인간', 2955, 85, ''],
  ['elfhelm',   '엘프헬름',     'rohan', 'aldburg',     65, 68, 45, 55, '기마', '인간', 2965, 85, ''],
  ['grimbold',  '그림볼드',     'rohan', 'aldburg',     60, 65, 40, 50, '기마', '인간', 2968, 85, ''],
  ['hama',      '하마',         'rohan', 'edoras',      45, 65, 40, 50, '', '인간', 2970, 85, ''],
  ['grima',     '그리마',       'rohan', 'edoras',      20, 15, 80, 40, '설득', '인간', 2975, 15, 'any secret:isengard'],
  // 리븐델
  ['elrond',    '엘론드',       'rivendell', 'rivendell', 85, 80, 95, 90, '마법,치유', '요정', -4500, 100, 'L leader'],
  ['glorfindel','글로르핀델',   'rivendell', 'rivendell', 90, 95, 80, 80, '마법,용맹', '요정', -9000, 100, 'L'],
  ['elladan',   '엘라단',       'rivendell', 'rivendell', 70, 80, 65, 65, '궁술,기마', '요정', 130, 95, ''],
  ['elrohir',   '엘로히르',     'rivendell', 'rivendell', 70, 80, 65, 65, '궁술,기마', '요정', 130, 95, ''],
  ['arwen',     '아르웬',       'rivendell', 'rivendell', 40, 45, 80, 95, '치유', '요정', 241, 95, ''],
  ['erestor',   '에레스토르',   'rivendell', 'rivendell', 50, 50, 80, 60, '통치', '요정', -1000, 95, ''],
  ['cirdan',    '키르단',       'rivendell', 'mithlond',  80, 70, 90, 80, '통치', '요정', -9000, 100, 'L'],
  // 로슬로리엔
  ['galadriel', '갈라드리엘',   'lorien', 'lorien', 85, 70, 100, 95, '마법,통치', '요정', -9000, 100, 'L leader'],
  ['celeborn',  '켈레보른',     'lorien', 'lorien', 85, 80, 85, 80, '숲', '요정', -9000, 100, 'L'],
  ['haldir',    '할디르',       'lorien', 'lorien', 65, 78, 60, 60, '궁술,숲', '요정', 1000, 95, ''],
  ['rumil',     '루밀',         'lorien', 'lorien', 50, 70, 55, 50, '궁술,숲', '요정', 1100, 95, ''],
  // 어둠숲 요정
  ['thranduil', '스란두일',     'mirkwood', 'thranduil', 85, 85, 80, 70, '숲,통치', '요정', -3000, 100, 'L leader'],
  ['legolas',   '레골라스',     'mirkwood', 'thranduil', 75, 92, 70, 75, '궁술,숲', '요정', 87, 95, ''],
  ['galion',    '갈리온',       'mirkwood', 'thranduil', 40, 55, 50, 55, '숲', '요정', 1500, 90, ''],
  // 에레보르·너른골
  ['dain',      '다인 2세',     'erebor', 'erebor',    85, 88, 65, 75, '산악,용맹', '드워프', 2767, 100, 'L leader life:252'],
  ['gimli',     '김리',         'erebor', 'erebor',    70, 90, 55, 60, '산악,용맹', '드워프', 2879, 95, ''],
  ['gloin',     '글로인',       'erebor', 'erebor',    60, 70, 60, 60, '산악', '드워프', 2783, 95, ''],
  ['brand',     '브랜드',       'erebor', 'dale',      70, 65, 60, 75, '궁술', '인간', 2940, 95, ''],
  ['bard2',     '바르드 2세',   'erebor', 'esgaroth',  65, 70, 55, 65, '궁술', '인간', 2977, 90, ''],
  ['thorin3',   '소린 3세',     'erebor', 'ironhills', 70, 75, 50, 55, '산악', '드워프', 2866, 95, ''],
  ['dwalin',    '드왈린',       'erebor', 'ironhills', 60, 80, 45, 50, '용맹', '드워프', 2772, 95, 'life:340'],
  // 샤이어
  ['paladin',   '팔라딘 툭 2세', 'shire', 'hobbiton', 55, 45, 55, 65, '통치', '호빗', 2933, 100, 'L leader'],
  ['frodo',     '프로도',       'shire', 'hobbiton', 30, 30, 70, 85, '은신', '호빗', 2968, 100, 'L'],
  ['sam',       '샘와이즈',     'shire', 'hobbiton', 25, 45, 45, 70, '은신', '호빗', 2980, 100, 'L'],
  ['merry',     '메리',         'shire', 'buckland', 40, 45, 60, 65, '은신', '호빗', 2982, 95, ''],
  ['pippin',    '피핀',         'shire', 'hobbiton', 30, 40, 45, 70, '은신', '호빗', 2990, 95, ''],
  // 모르도르
  ['sauron',    '사우론',       'mordor', 'baraddur',    100, 90, 100, 80, '마법,공포,통치', '마이아', -9999, 100, 'L leader'],
  ['witchking', '앙마르의 마술사왕', 'mordor', 'minasmorgul', 95, 95, 85, 40, '마법,공포', '나즈굴', 1000, 100, 'L'],
  ['nazgul3',   '세 번째 나즈굴', 'mordor', 'baraddur',   75, 80, 60, 20, '공포', '나즈굴', 1000, 100, 'L'],
  ['nazgul4',   '네 번째 나즈굴', 'mordor', 'blackgate',  75, 80, 60, 20, '공포', '나즈굴', 1000, 100, 'L'],
  ['mouth',     '사우론의 입',  'mordor', 'blackgate',   55, 50, 85, 50, '설득', '인간', 2900, 100, 'L'],
  ['gothmog',   '고스모그',     'mordor', 'minasmorgul', 80, 80, 60, 30, '', '오크', 2900, 90, ''],
  ['shagrat',   '샤그라트',     'mordor', 'mountdoom',   50, 70, 30, 20, '', '오크', 2950, 70, ''],
  ['gorbag',    '고르바그',     'mordor', 'minasmorgul', 45, 68, 30, 20, '', '오크', 2950, 60, ''],
  ['grishnakh', '그리쉬나크',   'mordor', 'nurn',        40, 60, 45, 20, '은신', '오크', 2960, 65, ''],
  // 아이센가드
  ['saruman',   '사루만',       'isengard', 'isengard', 85, 70, 95, 95, '마법,설득,통치', '마이아', -9999, 100, 'L leader'],
  ['ugluk',     '우글룩',       'isengard', 'isengard', 60, 78, 35, 20, '용맹', '우루크하이', 2990, 85, ''],
  ['mauhur',    '마우후르',     'isengard', 'isengard', 50, 70, 30, 20, '', '우루크하이', 2995, 80, ''],
  ['dunchief',  '던랜드 족장',  'isengard', 'dunland',  60, 65, 45, 55, '', '인간', 2970, 60, 'any'],
  // 돌 굴두르
  ['khamul',    '동부인 카물',  'dolguldur', 'dolguldur', 85, 85, 75, 30, '마법,공포', '나즈굴', 1000, 100, 'L leader'],
  ['nazgul5',   '다섯 번째 나즈굴', 'dolguldur', 'dolguldur', 70, 78, 60, 20, '공포', '나즈굴', 1000, 100, 'L'],
  // 하라드
  ['serpent',   '검은 뱀의 족장', 'harad', 'nearharad', 75, 75, 60, 60, '기마', '인간', 2970, 100, 'leader'],
  ['corsair',   '움바르 해적 선장', 'harad', 'umbar',   70, 70, 60, 55, '', '인간', 2975, 75, 'any'],
  ['mumak',     '무마킬 조련사', 'harad', 'farharad',   65, 80, 45, 40, '용맹', '인간', 2980, 80, ''],
  // 룬
  ['rhunking',  '동부인의 왕',  'rhun', 'rhun',  75, 75, 60, 60, '기마', '인간', 2965, 100, 'leader'],
  ['easterling','동부인 장군',  'rhun', 'rhun',  65, 70, 50, 45, '', '인간', 2975, 80, 'any'],
  ['variag',    '바리아그 족장', 'rhun', 'khand', 70, 75, 50, 45, '기마', '인간', 2972, 75, 'any'],
  // 재야 (자유민족 성향)
  ['aragorn',   '아라고른', '-free', 'bree', 95, 95, 85, 90, '용맹,치유', '인간', 2931, 90, 'life:210'],
  ['gandalf',   '간달프',       '-free', 'isengard', 95, 85, 100, 95, '마법,설득,치유', '마이아', -9999, 100, 'captive:isengard'],
  ['halbarad',  '할바라드',     '?free', 'fornost',   65, 75, 55, 55, '은신', '인간', 2960, 90, 'life:150'],
  ['radagast',  '라다가스트',   '-free', 'rhosgobel', 60, 50, 85, 70, '마법,숲', '마이아', -9999, 90, ''],
  ['beorn',     '베오른',       '-free', 'carrock',   75, 95, 55, 60, '용맹', '인간', 2900, 85, ''],
  ['treebeard', '나무수염',     '-free', 'fangorn',   90, 95, 75, 70, '용맹,숲', '엔트', -9000, 90, ''],
  ['quickbeam', '날쌘나무',     '?free', 'fangorn',   60, 85, 50, 50, '숲', '엔트', -5000, 85, ''],
  ['bilbo',     '빌보 배긴스',  '?free', 'rivendell', 30, 30, 75, 70, '은신', '호빗', 2890, 95, 'life:135'],
  ['butterbur', '버터버',       '-free', 'bree',      20, 20, 30, 60, '통치', '인간', 2960, 80, ''],
  ['ghan',      '간부리간',     '?free', 'aldburg',   50, 60, 70, 50, '숲,은신', '드루에다인', 2970, 85, ''],
  ['fatty',     '프레데가르 볼거', '?free', 'buckland', 20, 20, 40, 50, '', '호빗', 2980, 80, ''],
  // 후계자 (등장 연도에 부모의 세력으로 나타난다)
  ['elphir',    '엘피르',       'gondor', 'dolamroth', 70, 72, 65, 70, '기마', '인간', 2987, 90, 'appear:3024 heir:imrahil life:110'],
  ['elfwine',   '엘프위네',     'rohan',  'edoras',    72, 78, 60, 75, '기마', '인간', 3020, 90, 'appear:3036 heir:eomer'],
  ['elboron',   '엘보론',       'gondor', 'ithilien',  70, 70, 75, 75, '궁술', '인간', 3022, 90, 'appear:3038 heir:faramir life:120'],
  ['eldarion',  '엘다리온',     '-free',  'minastirith', 88, 85, 85, 90, '용맹,치유', '인간', 3032, 95, 'appear:3048 heir:aragorn life:200'],
  ['elanor',    '엘라노르',     'shire',  'hobbiton',  30, 25, 65, 90, '통치', '호빗', 3020, 95, 'appear:3036 heir:sam'],
  ['durin',     '두린 7세',     'erebor', 'erebor',    80, 85, 70, 80, '산악,통치', '드워프', 3000, 95, 'appear:3040 heir:thorin3'],
  // 재야 (어둠 성향)
  ['moriaorc',  '모리아의 오크 대장', '-shadow', 'moria', 55, 70, 30, 15, '산악', '오크', 2980, 50, 'any'],
  ['billferny', '빌 고사리꾼',  '?free', 'bree',      15, 30, 40, 20, '', '인간', 2975, 30, 'any secret:isengard'],
];

// 종족별 기본 수명 (0 = 불멸)
export const RACE_LIFE = { 인간: 75, 호빗: 100, 드워프: 260, 오크: 60, 우루크하이: 40, 드루에다인: 70 };

export const OFFICERS = {};
for (const [id, name, fac, region, lead, war, int, cha, skills, race, born, loyalty, flags] of ROWS) {
  const fl = flags.split(' ').filter(Boolean);
  const kv = k => fl.find(f => f.startsWith(k + ':'))?.split(':')[1] || null;
  OFFICERS[id] = {
    id, name, faction: fac, region, lead, war, int, cha, race, born, loyalty,
    skills: skills ? skills.split(',') : [],
    fixed: fl.includes('L'), any: fl.includes('any'), leader: fl.includes('leader'),
    secret: kv('secret'), captor: kv('captive'),
    life: +kv('life') || RACE_LIFE[race] || 0, appear: +kv('appear') || 0, heir: kv('heir'),
  };
}

// 대(代)를 잇는 장수를 실행 중에 추가한다 (무명 장수, lifecycle.js)
export function registerOfficer(o) { OFFICERS[o.id] = o; }

export const SKILLS = {
  통치: '내정 효과 +30%',
  마법: '전투 중 계략 성공률 증가',
  궁술: '첫 라운드 피해 +25%',
  기마: '평야 전투 피해 +15%',
  축성: '성벽 보수 2배, 방어 시 성벽 효과 증가',
  치유: '아군 피해 -15%',
  공포: '적 부대 품질 -10%',
  용맹: '무력 +10으로 계산',
  은신: '포로가 되지 않고 탈출, 탐색 성공률 증가',
  숲: '숲 전투 피해 +15%',
  산악: '산 전투 피해 +15%',
  설득: '등용 성공률 +20%',
};

export const RACE_ICON = { 인간: '🧔', 요정: '🧝', 드워프: '⛏️', 호빗: '🧑‍🌾', 마이아: '🧙', 나즈굴: '👻', 오크: '👹', 우루크하이: '👹', 엔트: '🌳', 드루에다인: '🗿' };
