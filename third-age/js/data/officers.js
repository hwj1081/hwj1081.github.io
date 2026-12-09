// 장수 84명 (M13에 14명 더함). s = [무용, 통솔, 지력, 정치, 매력]
// rank: L 전설, H 영웅, E 정예, N 보통 / unit: inf 보병, cav 기병, arc 궁병, sie 공성, spc 특수
// race: man elf dwarf hobbit maia orc wraith ent beast / faction null = 재야(방랑자)
const O = (id, name, title, faction, city, race, rank, unit, s) => ({ id, name, title, faction, city, race, rank, unit, s });

export const OFFICERS = [
  // 곤도르
  O('denethor', '데네소르', '곤도르의 섭정', 'gondor', 'minas-tirith', 'man', 'H', 'inf', [55, 78, 88, 86, 58]),
  O('boromir', '보로미르', '백색 탑의 대장', 'gondor', 'osgiliath', 'man', 'H', 'inf', [92, 85, 60, 55, 82]),
  O('faramir', '파라미르', '이실리엔의 순찰대장', 'gondor', 'henneth-annun', 'man', 'H', 'arc', [80, 86, 86, 78, 88]),
  O('imrahil', '임라힐', '돌 암로스의 대공', 'gondor', 'dol-amroth', 'man', 'H', 'cav', [86, 88, 78, 80, 85]),
  O('beregond', '베레곤드', '성채의 근위병', 'gondor', 'minas-tirith', 'man', 'E', 'inf', [75, 64, 50, 40, 66]),
  O('hirluin', '힐루인', '푸른 언덕의 영주', 'gondor', 'pelargir', 'man', 'E', 'inf', [70, 70, 52, 56, 66]),
  O('angbor', '앙보르', '라마돈의 영주', 'gondor', 'pelargir', 'man', 'E', 'inf', [78, 72, 55, 60, 62]),
  // 로한
  O('theoden', '세오덴', '마크의 왕', 'rohan', 'edoras', 'man', 'H', 'cav', [78, 84, 66, 70, 86]),
  O('eomer', '에오메르', '마크의 제3원수', 'rohan', 'aldburg', 'man', 'H', 'cav', [90, 86, 60, 55, 80]),
  O('eowyn', '에오윈', '로한의 공주', 'rohan', 'edoras', 'man', 'H', 'cav', [82, 70, 68, 72, 86]),
  O('theodred', '세오드레드', '로한의 왕자', 'rohan', 'helms-deep', 'man', 'E', 'cav', [84, 80, 60, 62, 78]),
  O('erkenbrand', '에르켄브란드', '서부 마크의 영주', 'rohan', 'helms-deep', 'man', 'E', 'inf', [76, 82, 62, 65, 70]),
  O('gamling', '감링', '나팔산성의 노장', 'rohan', 'dunharrow', 'man', 'E', 'inf', [68, 72, 56, 50, 60]),
  O('grimbold', '그림볼드', '서부 마크의 기병장', 'rohan', 'aldburg', 'man', 'E', 'cav', [80, 74, 45, 45, 58]),
  O('elfhelm', '엘프헬름', '마크의 원수', 'rohan', 'edoras', 'man', 'E', 'cav', [74, 78, 58, 55, 62]),
  // 깊은골
  O('elrond', '엘론드', '깊은골의 주인', 'rivendell', 'rivendell', 'elf', 'L', 'arc', [88, 90, 98, 92, 95]),
  O('glorfindel', '글로르핀델', '황금꽃 가문의 영주', 'rivendell', 'rivendell', 'elf', 'L', 'cav', [97, 88, 85, 60, 90]),
  O('elladan', '엘라단과 엘로히르', '엘론드의 쌍둥이 아들', 'rivendell', 'fornost', 'elf', 'H', 'cav', [88, 80, 75, 50, 72]),
  O('erestor', '에레스토르', '엘론드의 고문', 'rivendell', 'rivendell', 'elf', 'E', 'arc', [52, 60, 90, 85, 70]),
  O('halbarad', '할바라드', '북부 순찰자', 'rivendell', 'fornost', 'man', 'E', 'arc', [82, 80, 65, 55, 70]),
  // 로슬로리엔
  O('galadriel', '갈라드리엘', '황금 숲의 귀부인', 'lorien', 'lothlorien', 'elf', 'L', 'spc', [70, 85, 99, 95, 99]),
  O('celeborn', '켈레보른', '로리엔의 영주', 'lorien', 'lothlorien', 'elf', 'H', 'arc', [80, 86, 88, 85, 80]),
  O('haldir', '할디르', '국경 수비대장', 'lorien', 'lothlorien', 'elf', 'E', 'arc', [85, 78, 70, 50, 66]),
  O('rumil', '루밀', '숲의 파수꾼', 'lorien', 'lothlorien', 'elf', 'N', 'arc', [72, 62, 60, 45, 55]),
  // 어둠숲 왕국
  O('thranduil', '스란두일', '숲엘프의 왕', 'mirkwood', 'woodland-realm', 'elf', 'H', 'arc', [86, 85, 82, 78, 70]),
  O('legolas', '레골라스', '스란두일의 아들', 'mirkwood', 'woodland-realm', 'elf', 'H', 'arc', [94, 70, 75, 50, 82]),
  O('feren', '페렌', '숲 경비대장', 'mirkwood', 'rhosgobel', 'elf', 'E', 'inf', [78, 72, 58, 45, 55]),
  // 에레보르
  O('dain', '다인 2세', '산 아래의 왕', 'erebor', 'erebor', 'dwarf', 'H', 'inf', [90, 86, 72, 75, 78]),
  O('gimli', '김리', '글로인의 아들', 'erebor', 'erebor', 'dwarf', 'H', 'inf', [93, 70, 60, 45, 72]),
  O('gloin', '글로인', '외로운 산의 원로', 'erebor', 'iron-hills', 'dwarf', 'E', 'inf', [70, 65, 68, 80, 66]),
  O('dwalin', '드왈린', '소린의 동료', 'erebor', 'iron-hills', 'dwarf', 'E', 'inf', [86, 74, 55, 40, 55]),
  O('thorin3', '소린 3세', '다인의 후계자', 'erebor', 'erebor', 'dwarf', 'E', 'inf', [78, 72, 62, 60, 68]),
  // 데일
  O('brand', '브란드', '데일의 왕', 'dale', 'dale', 'man', 'H', 'arc', [70, 78, 70, 80, 76]),
  O('bard2', '바르드 2세', '데일의 왕자', 'dale', 'dale', 'man', 'E', 'arc', [76, 68, 62, 58, 70]),
  O('grimbeorn', '그림베오른', '베오른 일족의 족장', 'dale', 'carrock', 'man', 'E', 'spc', [88, 70, 55, 50, 62]),
  O('lake-master', '알레드', '호수마을의 시장', 'dale', 'esgaroth', 'man', 'N', 'inf', [35, 40, 76, 88, 56]),
  // 모르도르
  O('sauron', '사우론', '암흑의 군주', 'mordor', 'barad-dur', 'maia', 'L', 'spc', [99, 99, 99, 90, 40]),
  O('witch-king', '마술사왕', '나즈굴의 우두머리', 'mordor', 'minas-morgul', 'wraith', 'L', 'spc', [96, 95, 88, 50, 30]),
  O('khamul', '카물', '동부인 나즈굴', 'mordor', 'dol-guldur', 'wraith', 'H', 'spc', [88, 85, 80, 45, 25]),
  O('mouth', '사우론의 입', '바랏두르의 전령', 'mordor', 'morannon', 'man', 'H', 'cav', [60, 70, 88, 75, 55]),
  O('gothmog', '고스모그', '모르굴의 부관', 'mordor', 'minas-morgul', 'orc', 'H', 'inf', [82, 85, 60, 40, 30]),
  O('gorbag', '고르바그', '모르굴 수비대장', 'mordor', 'cirith-ungol', 'orc', 'E', 'inf', [70, 62, 45, 30, 25]),
  O('shagrat', '샤그랏', '키리스 웅골의 탑장', 'mordor', 'cirith-ungol', 'orc', 'E', 'inf', [78, 65, 40, 30, 25]),
  O('grishnakh', '그리슈나크', '모르도르의 추적자', 'mordor', 'morannon', 'orc', 'E', 'inf', [68, 55, 62, 30, 20]),
  // 아이센가드
  O('saruman', '사루만', '백색회의의 수장', 'isengard', 'orthanc', 'maia', 'L', 'spc', [75, 88, 99, 92, 95]),
  O('grima', '그리마', '뱀혓바닥', 'isengard', 'orthanc', 'man', 'E', 'inf', [25, 30, 85, 76, 60]),
  O('ugluk', '우글루크', '우루크하이 대장', 'isengard', 'orthanc', 'orc', 'H', 'inf', [86, 78, 50, 30, 30]),
  O('mauhur', '마우후르', '습격대장', 'isengard', 'dunland', 'orc', 'E', 'inf', [76, 68, 45, 25, 25]),
  O('broga', '브로가', '듄랜드 족장', 'isengard', 'dunland', 'man', 'E', 'inf', [80, 72, 50, 48, 60]),
  O('sharku', '샤르쿠', '늑대기수 대장', 'isengard', 'dunland', 'orc', 'E', 'cav', [74, 70, 55, 30, 25]),
  // 하라드·움바르
  O('surad', '수라드', '하라드의 왕', 'harad', 'near-harad', 'man', 'H', 'spc', [80, 84, 70, 78, 72]),
  O('ankar', '안카르', '움바르의 선장', 'harad', 'umbar', 'man', 'H', 'inf', [82, 78, 70, 62, 60]),
  O('tark', '타르크', '무마크 조련사', 'harad', 'near-harad', 'man', 'E', 'spc', [84, 72, 40, 35, 45]),
  O('kuzam', '쿠잠', '뱀의 사제', 'harad', 'near-harad', 'man', 'E', 'inf', [45, 55, 88, 70, 66]),
  O('zamira', '자미라', '하라드 궁수장', 'harad', 'umbar', 'man', 'E', 'arc', [78, 70, 62, 50, 64]),
  // 룬
  O('borgast', '보르가스트', '룬의 대족장', 'rhun', 'rhun', 'man', 'H', 'cav', [86, 86, 70, 72, 70]),
  O('ulfang', '울판', '도끼전사', 'rhun', 'rhun', 'man', 'E', 'inf', [90, 70, 40, 35, 40]),
  O('karden', '카르덴', '전차군 장수', 'rhun', 'khand', 'man', 'E', 'cav', [76, 82, 60, 55, 55]),
  O('iret', '이레트', '발코스의 무당', 'rhun', 'rhun', 'man', 'E', 'arc', [40, 50, 86, 65, 70]),
  O('osto', '오스토', '칸드의 기병', 'rhun', 'khand', 'man', 'E', 'cav', [84, 74, 50, 40, 50]),
  // 방랑자(재야)
  O('gandalf', '간달프', '회색의 순례자', null, 'hobbiton', 'maia', 'L', 'spc', [90, 90, 99, 85, 95]),
  O('aragorn', '아라고른', '이실두르의 후계자', null, 'bree', 'man', 'L', 'arc', [94, 92, 85, 82, 92]),
  O('frodo', '프로도', '반지의 사자', null, 'hobbiton', 'hobbit', 'H', 'inf', [40, 35, 75, 55, 80]),
  O('sam', '샘', '충실한 정원사', null, 'hobbiton', 'hobbit', 'E', 'inf', [55, 40, 55, 50, 76]),
  O('merry', '메리', '노릇골의 젊은이', null, 'hobbiton', 'hobbit', 'N', 'inf', [55, 48, 65, 50, 70]),
  O('pippin', '피핀', '툭 집안의 젊은이', null, 'hobbiton', 'hobbit', 'N', 'inf', [50, 40, 55, 40, 72]),
  O('radagast', '라다가스트', '갈색의 마법사', null, 'rhosgobel', 'maia', 'H', 'spc', [45, 55, 88, 50, 80]),
  O('treebeard', '나무수염', '엔트의 우두머리', null, 'helms-deep', 'ent', 'L', 'spc', [95, 80, 85, 60, 70]),
  O('beorn', '베오른', '곰으로 변하는 자', null, 'carrock', 'man', 'L', 'spc', [96, 75, 60, 55, 60]),
  O('gollum', '골룸', '반지에 사로잡힌 자', null, 'woodland-realm', 'hobbit', 'N', 'inf', [55, 20, 60, 10, 5]),
  // M13에 더한 장수
  O('arwen', '아르웬', '저녁별', 'rivendell', 'rivendell', 'elf', 'H', 'cav', [62, 64, 82, 70, 96]),
  O('mablung', '마블룽', '이실리엔의 순찰자', 'gondor', 'henneth-annun', 'man', 'E', 'arc', [76, 68, 60, 45, 58]),
  O('forlong', '포를롱', '로사르나크의 영주', 'gondor', 'minas-tirith', 'man', 'E', 'inf', [80, 70, 45, 55, 72]),
  O('hama', '하마', '왕궁 문지기', 'rohan', 'edoras', 'man', 'E', 'inf', [74, 66, 55, 50, 62]),
  O('orophin', '오로핀', '할디르의 아우', 'lorien', 'lothlorien', 'elf', 'E', 'arc', [72, 60, 66, 50, 60]),
  O('bofur', '보푸르', '광부이자 장난꾼', 'erebor', 'iron-hills', 'dwarf', 'E', 'inf', [70, 55, 55, 62, 76]),
  O('shelob', '쉴롭', '어둠의 거미', 'mordor', 'cirith-ungol', 'beast', 'L', 'spc', [97, 40, 72, 10, 5]),
  O('lugdush', '루그두시', '우루크하이 백인대장', 'isengard', 'orthanc', 'orc', 'E', 'inf', [76, 60, 40, 30, 30]),
  O('hasharin', '하샤린', '검은 뱀 기병대장', 'harad', 'near-harad', 'man', 'E', 'cav', [80, 74, 50, 45, 58]),
  O('cirdan', '키르단', '배 만드는 이', null, 'grey-havens', 'elf', 'L', 'spc', [70, 80, 94, 82, 90]),
  O('bilbo', '빌보', '늙은 반지 운반자', null, 'rivendell', 'hobbit', 'E', 'inf', [38, 32, 82, 62, 80]),
  O('gwaihir', '과이히르', '바람의 왕', null, 'carrock', 'beast', 'L', 'spc', [90, 78, 75, 50, 82]),
  O('ghan', '간부리간', '드루아단의 우두머리', null, 'dunharrow', 'man', 'E', 'inf', [58, 62, 80, 50, 60]),
  O('king-dead', '망자의 왕', '검산오름의 맹세 깨뜨린 자', null, 'dunharrow', 'wraith', 'L', 'spc', [90, 90, 60, 20, 30]),
];

export const officerById = Object.fromEntries(OFFICERS.map(o => [o.id, o]));

export const STAT_NAMES = ['무용', '통솔', '지력', '정치', '매력'];
export const RANKS = { L: { name: '전설', gems: 4 }, H: { name: '영웅', gems: 3 }, E: { name: '정예', gems: 2 }, N: { name: '보통', gems: 1 } };
export const UNITS = { inf: '보병', cav: '기병', arc: '궁병', sie: '공성', spc: '특수' };
export const RACES = { man: '인간', elf: '엘프', dwarf: '난쟁이', hobbit: '호빗', maia: '마이아', orc: '오크', wraith: '망령', ent: '엔트', beast: '짐승' };
export const START_TROOPS = { L: 3000, H: 2500, E: 2000, N: 1200 };
