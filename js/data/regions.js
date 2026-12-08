// 거점 데이터. 지도 좌표계: 1000 x 820
// [id, 이름, x, y, 지형, 초기 소유, 병력, 농업, 상업, 성벽]
// 지형: plain 평야 / mountain 산 / forest 숲 / fortress 요새 / marsh 늪
const ROWS = [
  ['mithlond',    '회색항구',       60, 220, 'plain',    'rivendell', 2000, 40, 60, 50],
  ['hobbiton',    '호빗골',        150, 225, 'plain',    'shire',      500, 70, 40, 10],
  ['buckland',    '노릇골',        200, 250, 'forest',   'shire',      400, 50, 30, 20],
  ['bree',        '브리',          255, 228, 'plain',    'neutral',    300, 40, 50, 20],
  ['fornost',     '포르노스트',     235, 140, 'plain',    'neutral',      0, 10,  5, 30],
  ['weathertop',  '아몬 술',        325, 225, 'mountain', 'neutral',      0,  5,  5, 20],
  ['rivendell',   '리븐델',        420, 210, 'forest',   'rivendell', 3000, 50, 40, 80],
  ['eregion',     '에레기온',       380, 300, 'plain',    'neutral',      0, 20, 10, 10],
  ['tharbad',     '사르바드',       270, 390, 'marsh',    'neutral',    200, 20, 30, 10],
  ['moria',       '모리아',        425, 330, 'mountain', 'neutral',   6000,  0, 10, 70],
  ['dunland',     '던랜드',        320, 450, 'plain',    'isengard',  3000, 30, 20, 20],
  ['isengard',    '아이센가드',     370, 470, 'fortress', 'isengard', 10000, 30, 40, 90],
  ['fangorn',     '팡고른 숲',      425, 430, 'forest',   'neutral',   1000,  0,  0, 50],
  ['helmsdeep',   '헬름 협곡',      395, 525, 'fortress', 'rohan',     2000, 20, 20, 95],
  ['edoras',      '에도라스',       450, 520, 'plain',    'rohan',     5000, 60, 50, 50],
  ['aldburg',     '알드부르그',     515, 535, 'plain',    'rohan',     2000, 60, 30, 30],
  ['eastemnet',   '이스템넷',       530, 455, 'plain',    'rohan',     2500, 50, 20, 10],
  ['lorien',      '로슬로리엔',     485, 330, 'forest',   'lorien',    3500, 40, 30, 85],
  ['carrock',     '베오른의 땅',    510, 190, 'plain',    'neutral',    800, 50, 20, 20],
  ['rhosgobel',   '로스고벨',       560, 250, 'forest',   'neutral',      0, 20, 10, 10],
  ['thranduil',   '스란두일의 궁',  620, 140, 'forest',   'mirkwood',  4000, 40, 40, 80],
  ['dolguldur',   '돌 굴두르',      575, 330, 'fortress', 'dolguldur', 8000, 10, 10, 85],
  ['esgaroth',    '호수마을',       715, 190, 'plain',    'erebor',    1500, 40, 70, 30],
  ['dale',        '너른골',         690, 145, 'plain',    'erebor',    3000, 60, 60, 50],
  ['erebor',      '에레보르',       725,  95, 'mountain', 'erebor',    5000, 20, 90, 95],
  ['ironhills',   '철산',          850, 100, 'mountain', 'erebor',    4000, 20, 70, 70],
  ['rhun',        '룬',            860, 290, 'plain',    'rhun',      9000, 50, 40, 40],
  ['brownlands',  '갈색 평원',      640, 400, 'plain',    'neutral',      0, 10,  5, 10],
  ['blackgate',   '검은 문',        700, 470, 'fortress', 'mordor',   15000, 10, 10,100],
  ['cairandros',  '카이르 안드로스', 620, 505, 'fortress', 'gondor',    1500, 20, 20, 60],
  ['osgiliath',   '오스길리아스',    648, 556, 'plain',    'gondor',    3000, 30, 40, 40],
  ['minastirith', '미나스 티리스',   590, 580, 'fortress', 'gondor',   12000, 50, 70,100],
  ['minasmorgul', '미나스 모르굴',   712, 590, 'fortress', 'mordor',   12000, 10, 10, 90],
  ['ithilien',    '이실리엔',       665, 630, 'forest',   'gondor',    1000, 40, 20, 30],
  ['baraddur',    '바랏두르',       810, 520, 'fortress', 'mordor',   20000, 10, 30,100],
  ['mountdoom',   '운명의 산',      760, 565, 'mountain', 'mordor',    3000,  0,  0, 30],
  ['nurn',        '누른',          830, 640, 'plain',    'mordor',    6000, 90, 20, 20],
  ['lossarnach',  '로사르나크',     580, 630, 'plain',    'gondor',    2500, 70, 40, 30],
  ['pelargir',    '펠라르기르',     615, 690, 'plain',    'gondor',    3500, 60, 70, 60],
  ['linhir',      '린히르',         525, 690, 'plain',    'gondor',    1500, 60, 40, 30],
  ['dolamroth',   '돌 암로스',      450, 680, 'fortress', 'gondor',    4000, 50, 60, 80],
  ['erech',       '에레크',         470, 605, 'mountain', 'gondor',     500, 20, 10, 20],
  ['nearharad',   '근하라드',       665, 755, 'plain',    'harad',     8000, 40, 40, 30],
  ['farharad',    '원하라드',       810, 780, 'plain',    'harad',    10000, 50, 30, 20],
  ['umbar',       '움바르',         480, 795, 'fortress', 'harad',     7000, 30, 70, 80],
  ['khand',       '칸드',          920, 610, 'plain',    'rhun',      6000, 40, 30, 30],
];

export const REGIONS = Object.fromEntries(ROWS.map(([id, name, x, y, terrain, owner, troops, agri, comm, wall]) =>
  [id, { id, name, x, y, terrain, owner, troops, agri, comm, wall }]));

// 거점 연결 (양방향)
const LINK_ROWS = `
mithlond-hobbiton hobbiton-buckland hobbiton-fornost buckland-bree bree-fornost bree-weathertop bree-tharbad
weathertop-rivendell weathertop-fornost rivendell-eregion rivendell-carrock eregion-moria eregion-tharbad
tharbad-dunland dunland-isengard isengard-helmsdeep isengard-fangorn helmsdeep-edoras edoras-aldburg
edoras-fangorn edoras-erech aldburg-eastemnet eastemnet-fangorn eastemnet-cairandros aldburg-minastirith
moria-lorien lorien-fangorn lorien-dolguldur lorien-eastemnet carrock-rhosgobel rhosgobel-dolguldur
rhosgobel-thranduil carrock-thranduil thranduil-esgaroth esgaroth-dale dale-erebor erebor-ironhills
esgaroth-rhun ironhills-rhun dolguldur-brownlands brownlands-blackgate rhun-brownlands eastemnet-brownlands
blackgate-baraddur blackgate-ithilien ithilien-osgiliath ithilien-minasmorgul minasmorgul-osgiliath
minasmorgul-mountdoom mountdoom-baraddur baraddur-nurn nurn-khand khand-rhun khand-nearharad
ithilien-nearharad nearharad-farharad nearharad-umbar umbar-farharad umbar-pelargir
minastirith-osgiliath minastirith-cairandros minastirith-lossarnach lossarnach-pelargir pelargir-linhir
linhir-dolamroth linhir-erech erech-dolamroth`;

export const LINKS = LINK_ROWS.trim().split(/\s+/).map(s => s.split('-'));

export const ADJ = {};
for (const [a, b] of LINKS) {
  (ADJ[a] ||= []).push(b);
  (ADJ[b] ||= []).push(a);
}

export const TERRAIN = {
  plain:    { name: '평야', icon: '' },
  mountain: { name: '산',   icon: '⛰' },
  forest:   { name: '숲',   icon: '🌲' },
  fortress: { name: '요새', icon: '🏰' },
  marsh:    { name: '늪',   icon: '〰' },
};
