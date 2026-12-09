// 도시 33곳. x,y는 지도 그림 art/map.webp(1536×1024) 위 좌표. 그림 속 지형에 맞춰 두었다.
// pop 인구 등급 1~5, def 방어 1~5, terrain: plains forest mountain river marsh ash desert
const C = (id, name, owner, x, y, pop, def, terrain, desc) => ({ id, name, owner, x, y, pop, def, terrain, desc });

export const CITIES = [
  C('minas-tirith', '미나스 티리스', 'gondor', 870, 635, 5, 5, 'mountain', '일곱 층으로 쌓은 백색의 도시. 곤도르의 수도.'),
  C('osgiliath', '오스길리아스', 'gondor', 915, 665, 2, 3, 'river', '안두인 강을 가로지르는 옛 수도의 폐허. 동쪽을 막는 첫 관문.'),
  C('dol-amroth', '돌 암로스', 'gondor', 430, 900, 4, 4, 'plains', '바다를 굽어보는 백조의 기사들의 성.'),
  C('pelargir', '펠라르기르', 'gondor', 860, 790, 4, 3, 'river', '안두인 하구의 큰 항구. 곤도르 해군의 본거지.'),
  C('henneth-annun', '헨네스 안눈', 'gondor', 985, 525, 1, 4, 'forest', '이실리엔 폭포 뒤에 숨은 순찰대의 은신처.'),
  C('edoras', '에도라스', 'rohan', 620, 495, 4, 3, 'plains', '황금 궁전 메두셀드가 서 있는 로한의 수도.'),
  C('helms-deep', '헬름협곡', 'rohan', 470, 535, 2, 5, 'mountain', '나팔산성과 깊은 협곡. 로한 최후의 요새.'),
  C('aldburg', '알드부르그', 'rohan', 790, 480, 3, 2, 'plains', '동부 마크의 중심. 에오메르의 영지.'),
  C('dunharrow', '검산오름', 'rohan', 660, 560, 1, 4, 'mountain', '백색산맥 높은 곳의 피난처. 사자의 길 입구가 가깝다.'),
  C('rivendell', '깊은골', 'rivendell', 430, 235, 3, 4, 'forest', '엘론드의 집. 폭포 소리 가득한 숨은 골짜기.'),
  C('fornost', '포르노스트 폐허', 'rivendell', 300, 125, 1, 2, 'plains', '아르노르 옛 왕도의 폐허. 북부 순찰자들이 모인다.'),
  C('lothlorien', '로슬로리엔', 'lorien', 540, 395, 3, 5, 'forest', '말로른 나무의 황금 숲. 갈라드리엘의 땅.'),
  C('woodland-realm', '어둠숲 왕궁', 'mirkwood', 1060, 170, 3, 4, 'forest', '숲 속 언덕을 파고 들어간 엘프 왕의 동굴 궁전.'),
  C('rhosgobel', '로스고벨', 'mirkwood', 840, 290, 1, 2, 'forest', '어둠숲 서쪽 가장자리. 갈색의 마법사가 사는 곳.'),
  C('erebor', '에레보르', 'erebor', 1000, 80, 4, 5, 'mountain', '외로운 산. 난쟁이 왕국의 보고.'),
  C('iron-hills', '철산', 'erebor', 1380, 100, 3, 4, 'mountain', '철이 나는 동쪽 언덕. 다인 일족의 본향.'),
  C('dale', '데일', 'dale', 1085, 125, 4, 3, 'river', '외로운 산 아래 다시 일어선 사람들의 도시.'),
  C('esgaroth', '에스가로스', 'dale', 1300, 240, 3, 2, 'river', '긴 호수 위에 세운 호수마을.'),
  C('carrock', '카르록', 'dale', 770, 190, 1, 3, 'river', '안두인 강 한가운데 큰 바위. 베오른 일족의 땅.'),
  C('barad-dur', '바랏두르', 'mordor', 1395, 430, 5, 5, 'ash', '어둠의 탑. 사우론의 옥좌.'),
  C('minas-morgul', '미나스 모르굴', 'mordor', 1040, 645, 3, 5, 'mountain', '마술의 탑. 나즈굴의 왕이 머문다.'),
  C('morannon', '검은 문', 'mordor', 1080, 365, 2, 5, 'ash', '모르도르로 드는 거대한 철문.'),
  C('dol-guldur', '돌 굴두르', 'mordor', 975, 305, 2, 4, 'forest', '어둠숲 남쪽 언덕의 마법사의 요새.'),
  C('cirith-ungol', '키리스 웅골', 'mordor', 1115, 600, 1, 4, 'mountain', '그림자산맥의 고갯길과 탑.'),
  C('orthanc', '오르상크', 'isengard', 390, 470, 3, 5, 'plains', '아이센가드의 검은 탑. 사루만의 거처.'),
  C('dunland', '듄랜드 고원', 'isengard', 240, 500, 2, 2, 'mountain', '안개산맥 남서쪽의 거친 고원 부족들.'),
  C('umbar', '움바르', 'harad', 600, 975, 4, 4, 'desert', '검은 돛 해적들의 항구 요새.'),
  C('near-harad', '근하라드', 'harad', 1010, 890, 4, 3, 'desert', '남쪽 사막의 오아시스 왕도.'),
  C('rhun', '룬 진영', 'rhun', 1470, 370, 4, 2, 'plains', '룬 내해 곁의 거대한 부족 진영.'),
  C('khand', '칸드', 'rhun', 1360, 800, 3, 3, 'desert', '모르도르 남동쪽 붉은 황무지의 요새.'),
  C('bree', '브리', null, 330, 300, 2, 1, 'plains', '큰길이 만나는 사람과 호빗의 마을. 달려가는 조랑말 여관이 있다.'),
  C('hobbiton', '호빗골', null, 230, 215, 2, 1, 'plains', '샤이어의 조용한 마을. 둥근 문의 굴집들.'),
  C('grey-havens', '회색항구', null, 85, 255, 2, 3, 'river', '서쪽 바다로 떠나는 엘프들의 항구.'),
];

// 길 (양방향)
export const ROADS = [
  ['grey-havens', 'hobbiton'], ['hobbiton', 'bree'], ['bree', 'fornost'], ['bree', 'rivendell'], ['fornost', 'rivendell'],
  ['rivendell', 'carrock'], ['rivendell', 'lothlorien'], ['bree', 'dunland'],
  ['carrock', 'rhosgobel'], ['carrock', 'woodland-realm'], ['rhosgobel', 'dol-guldur'], ['rhosgobel', 'lothlorien'],
  ['woodland-realm', 'esgaroth'], ['woodland-realm', 'dale'], ['esgaroth', 'dale'], ['dale', 'erebor'], ['erebor', 'iron-hills'],
  ['esgaroth', 'rhun'], ['iron-hills', 'rhun'], ['dol-guldur', 'lothlorien'], ['dol-guldur', 'morannon'], ['dol-guldur', 'esgaroth'],
  ['lothlorien', 'aldburg'], ['lothlorien', 'edoras'],
  ['dunland', 'orthanc'], ['orthanc', 'helms-deep'], ['orthanc', 'edoras'], ['helms-deep', 'edoras'], ['edoras', 'dunharrow'],
  ['edoras', 'aldburg'], ['aldburg', 'minas-tirith'], ['dunharrow', 'dol-amroth'], ['aldburg', 'morannon'],
  ['minas-tirith', 'osgiliath'], ['minas-tirith', 'pelargir'], ['dol-amroth', 'pelargir'], ['osgiliath', 'henneth-annun'],
  ['osgiliath', 'minas-morgul'], ['henneth-annun', 'morannon'], ['minas-morgul', 'cirith-ungol'], ['cirith-ungol', 'barad-dur'],
  ['morannon', 'barad-dur'], ['barad-dur', 'rhun'], ['barad-dur', 'khand'], ['rhun', 'morannon'],
  ['pelargir', 'umbar'], ['pelargir', 'near-harad'], ['umbar', 'near-harad'], ['near-harad', 'khand'], ['near-harad', 'minas-morgul'],
];

export const cityById = Object.fromEntries(CITIES.map(c => [c.id, c]));
export const neighbors = id => ROADS.filter(r => r.includes(id)).map(r => r[0] === id ? r[1] : r[0]);

export const TERRAIN = {
  plains: '평원', forest: '숲', mountain: '산악', river: '강', marsh: '늪', ash: '화산 황무지', desert: '사막',
};
