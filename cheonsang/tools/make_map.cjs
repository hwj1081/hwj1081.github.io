// 천상 지도 그리기 (v0.27): 조선·명·일본을 크게, 남방을 아래에 줄여 붙인 게임 지도.
// 좌표계는 510×867 (data.js MAP_BOX와 같음). 도시 좌표는 data.js CITIES.
// 쓰는 법:  node tools/make_map.cjs           → assets/map.png(1020×1734) + tools/map_guide.png
//           python3 tools/add_art.py assets/map.png map   → assets/map.webp
// 그림 생성기로 새 지도를 그릴 때는 tools/map_guide.png를 참고 그림으로 넣는다 (ART.md 「지도」).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const W = 510, H = 867;

// ---------- 땅 (시계 방향 점, 매끈하게 이어 그림) ----------
const LAND = {
  main: [[0, 0, 1], [510, 0, 1], [510, 70, 1], [488, 84], [466, 98], [444, 118], [424, 140], [410, 160], [402, 185], [405, 215], [411, 250], [414, 285], [410, 318], [405, 348], [397, 370], [382, 381], [362, 382], [346, 378], [331, 385], [316, 376],
    [309, 356], [317, 332], [305, 315], [311, 292], [299, 276], [294, 255], [289, 235], [285, 214], [283, 196], [280, 186], [268, 180], [257, 186], [246, 203], [238, 196], [226, 178], [206, 166], [190, 171], [180, 186], [182, 206], [196, 222],
    [216, 225], [240, 225], [262, 232], [255, 245], [234, 253], [214, 263], [209, 286], [214, 310], [221, 330], [225, 346], [218, 360], [205, 371], [216, 386], [220, 410], [210, 440], [196, 470], [181, 500], [161, 530], [142, 556], [127, 579],
    [112, 590], [94, 598], [84, 610], [70, 612], [58, 620], [72, 640], [86, 660], [98, 680], [106, 705], [101, 735], [86, 760], [70, 780], [55, 776], [46, 764], [34, 772], [30, 792], [38, 812], [52, 826], [62, 836], [52, 842], [36, 832],
    [22, 812], [14, 790], [0, 785, 1]],
  hainan: [[78, 618], [94, 616], [99, 630], [88, 641], [76, 636]],
  taiwan: [[250, 544], [261, 539], [268, 556], [263, 590], [253, 594], [246, 568]],
  kyushu: [[376, 425], [394, 417], [412, 424], [421, 444], [416, 467], [401, 479], [385, 471], [374, 455], [370, 438]],
  shikoku: [[428, 405], [452, 399], [468, 407], [457, 421], [435, 421]],
  honshu: [[412, 400], [424, 388], [439, 381], [451, 385], [459, 396], [471, 389], [484, 371], [494, 352], [500, 334], [505, 318], [510, 300, 1], [510, 214, 1], [495, 214], [485, 238], [471, 268], [460, 298], [448, 323], [435, 345], [421, 364], [411, 384]],
  okinawa: [[314, 503], [326, 497], [330, 507], [318, 515]],
  amami: [[352, 486], [360, 482], [362, 489], [354, 492]],
  tane: [[384, 485], [390, 481], [393, 488], [386, 491]],
  miyako: [[288, 528], [295, 525], [297, 531], [290, 533]],
  luzon: [[291, 640], [309, 631], [324, 648], [328, 676], [344, 698], [336, 716], [318, 706], [302, 694], [293, 668]],
  visayas1: [[338, 728], [354, 724], [362, 740], [350, 748], [339, 741]],
  visayas2: [[366, 752], [384, 748], [392, 770], [378, 782], [364, 770]],
  borneo: [[200, 745], [226, 728], [254, 730], [284, 752], [292, 788], [266, 806], [222, 802], [192, 780]],
  sumatra: [[0, 832, 1], [36, 842], [74, 852], [100, 867, 1], [0, 867, 1]],
  java: [[108, 816], [150, 810], [196, 813], [252, 820], [318, 828], [330, 842], [292, 851], [226, 852], [160, 849], [112, 845]],
};
// 나라 땅 (땅으로 잘라 칠함)
// 섬은 통째로 한 나라
const PIECE = { kyushu: 'japan', shikoku: 'japan', honshu: 'japan', okinawa: 'ryukyu', amami: 'ryukyu', tane: 'japan', miyako: 'ryukyu', luzon: 'luzon', visayas1: 'luzon', visayas2: 'luzon', java: 'banten', hainan: 'ming' };
const REGION = {
  jurchen: [[[205, 0], [510, 0], [510, 120], [424, 142], [365, 146], [330, 150], [300, 162], [270, 150], [240, 130], [215, 95]]],
  joseon: [[[282, 190], [300, 162], [330, 150], [365, 146], [424, 142], [450, 160], [450, 400], [300, 400], [262, 260]]],
  ming: [[[0, 0], [205, 0], [215, 95], [240, 130], [270, 150], [300, 162], [282, 190], [262, 260], [240, 420], [160, 600], [62, 617], [40, 612], [0, 600]]],
  daiviet: [[[40, 612], [62, 617], [130, 640], [130, 790], [64, 790], [56, 700], [30, 640]]],
  siam: [[[0, 600], [40, 612], [30, 640], [56, 700], [64, 790], [70, 830], [0, 820]]],
};
const RCOL = { joseon: '#3f6fb5', ming: '#b8452f', japan: '#6b4a9b', jurchen: '#4f7d4a', ryukyu: '#2f8f8f', luzon: '#a07a2a', daiviet: '#d07a3c', siam: '#b0346a', banten: '#9b7b5a' };
// 나라 사이 경계 (땅 안쪽만)
const BORDERS = [
  [[215, 0], [215, 95], [240, 130], [270, 150], [300, 162], [330, 150], [365, 146], [424, 142]],   // 여진 ↔ 명·조선
  [[280, 188], [300, 162]],                                                                          // 압록강 어귀
  [[40, 612], [62, 617]], [[40, 612], [30, 640], [56, 700], [64, 790]],                             // 명·대월·시암
];
const RIVERS = [
  [[30, 175], [70, 168], [95, 200], [120, 185], [150, 200], [175, 210], [196, 222]],                // 황하
  [[10, 355], [50, 340], [90, 352], [130, 330], [172, 332], [200, 338], [222, 342]],                // 장강
  [[280, 186], [305, 172], [330, 160], [362, 152]],                                                  // 압록강
  [[362, 152], [395, 150], [420, 146]],                                                              // 두만강
  [[300, 284], [318, 288], [338, 282], [355, 268]],                                                  // 한강
  [[343, 372], [352, 345], [365, 320]],                                                              // 낙동강
  [[20, 655], [40, 690], [55, 730], [62, 770]],                                                      // 메콩
  [[60, 560], [95, 566], [122, 578]],                                                                // 주강
];
const WALL = [[40, 118], [75, 112], [105, 104], [135, 102], [160, 96], [190, 104], [214, 112], [232, 138]];   // 만리장성
// 산줄기: 이 선을 따라 봉우리를 흩는다 [선, 봉우리 수, 크기]
const RANGES = [
  [[[380, 160], [392, 200], [398, 240], [396, 280], [388, 320], [370, 350]], 14, 1.1],   // 백두대간
  [[[320, 70], [380, 60], [440, 70], [470, 40]], 10, 1.1], [[[250, 40], [300, 30], [350, 20]], 7, 1],   // 만주
  [[[20, 230], [50, 260], [40, 300], [70, 420], [50, 480], [90, 520]], 18, 1.2],         // 명 서쪽
  [[[130, 230], [150, 270], [120, 290]], 5, .9], [[[150, 440], [175, 470], [150, 500]], 6, .9],
  [[[475, 240], [478, 280], [470, 320], [455, 345]], 9, .8], [[[395, 440], [402, 460]], 3, .7],   // 일본
  [[[60, 650], [72, 680], [80, 720]], 6, .8], [[[15, 680], [20, 720]], 3, .8],          // 안남 산맥
  [[[256, 560], [258, 580]], 2, .6], [[[305, 650], [315, 670]], 3, .6], [[[230, 750], [255, 770]], 4, .8],
];

// ---------- 그리기 도우미 ----------
const smooth = (pts, closed = true) => {   // Catmull-Rom → 베지어
  const n = pts.length, P = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p1 = P(i), p2 = P(i + 1), p0 = p1[2] ? p1 : P(i - 1), p3 = p2[2] ? p2 : P(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d + (closed ? ' Z' : '');
};
const poly = pts => 'M' + pts.map(p => p.join(' ')).join(' L') + ' Z';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const along = (line, t) => {   // 선 위의 점 (0~1)
  const segs = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])), tot = segs.reduce((a, b) => a + b, 0);
  let d = t * tot;
  for (let i = 0; i < segs.length; i++) { if (d <= segs[i]) { const k = d / segs[i]; return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k]; } d -= segs[i]; }
  return line[line.length - 1];
};
function peaks() {
  let out = '';
  for (const [line, n, sz] of RANGES) for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) {
      const [x0, y0] = along(line, (i + j * .5 + rnd() * .5) / n), x = x0 + (rnd() - .5) * 16, y = y0 + (rnd() - .5) * 12, s = sz * (3.5 + rnd() * 3), h = s * (1 + rnd() * .7);
      out += `<path d="M${x - s} ${y} C${x - s * .6} ${y - h * .3} ${x - s * .3} ${y - h} ${x} ${y - h} C${x + s * .25} ${y - h * .8} ${x + s * .5} ${y - h * .25} ${x + s * 1.1} ${y} Z" fill="#7d6646" fill-opacity="${.18 + rnd() * .14}"/>
        <path d="M${x - s} ${y} C${x - s * .6} ${y - h * .3} ${x - s * .3} ${y - h} ${x} ${y - h} C${x + s * .25} ${y - h * .8} ${x + s * .5} ${y - h * .25} ${x + s * 1.1} ${y}" fill="none" stroke="#2e1f10" stroke-width="${.6 + rnd() * .5}" stroke-opacity=".55" stroke-linecap="round"/>`;
    }
  }
  return out;
}
function waves() {
  let out = '';
  for (let y = 14; y < H; y += 17) for (let x = (y / 17 % 2) * 14; x < W; x += 28) {
    const jx = x + (rnd() - .5) * 8, jy = y + (rnd() - .5) * 5;
    out += `<path d="M${jx} ${jy} q4 -4 8 0 q4 4 8 0" />`;
  }
  return `<g fill="none" stroke="#cfe3ea" stroke-width=".55" opacity=".16">${out}</g>`;
}
function compass(cx, cy, r) {
  const pts = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 4 === 0 ? r : i % 2 === 0 ? r * .55 : r * .3; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return `<g opacity=".8"><circle cx="${cx}" cy="${cy}" r="${r * .72}" fill="none" stroke="#e6d3a3" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="${r * .78}" fill="none" stroke="#e6d3a3" stroke-width=".4"/>
    <path d="${poly(pts)}" fill="#e6d3a3" fill-opacity=".55" stroke="#2a1a0c" stroke-width=".6"/><text x="${cx}" y="${cy - r - 4}" text-anchor="middle" font-size="12" fill="#e6d3a3">北</text></g>`;
}

function svg(guide) {
  seed = 7;
  const landD = Object.values(LAND).map(p => smooth(p)).join(' ');
  if (guide) {   // 참고 그림: 평평한 색, 도시 점과 이름
    const D = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8');
    const cities = [...D.matchAll(/(\w+):\s*\{ name: '([^']+)',\s*hanja: '([^']+)', owner: '(\w+)',\s*x: (\d+),\s*y: (\d+)/g)].map(m => ({ id: m[1], name: m[2], hanja: m[3], owner: m[4], x: +m[5], y: +m[6] }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#9fc3d3"/>
      <defs><clipPath id="land"><path d="${landD}"/></clipPath></defs><path d="${landD}" fill="#efe3c4" stroke="#333" stroke-width="1"/>
      <defs><clipPath id="ml"><path d="${smooth(LAND.main)}"/></clipPath></defs>
      <g opacity=".3"><g clip-path="url(#ml)">${Object.entries(REGION).map(([k, ps]) => ps.map(p => `<path d="${poly(p)}" fill="${RCOL[k]}"/>`).join('')).join('')}</g>${Object.entries(PIECE).map(([k, o]) => `<path d="${smooth(LAND[k])}" fill="${RCOL[o]}"/>`).join('')}</g>
      ${cities.map(c => `<circle cx="${c.x}" cy="${c.y}" r="5" fill="#c00"/><text x="${c.x + 7}" y="${c.y + 4}" font-size="10" font-family="sans-serif">${c.id}</text>`).join('')}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}" font-family="'Noto Serif CJK KR','Noto Serif CJK SC',serif">
  <defs>
    <linearGradient id="sea" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#2d5361"/><stop offset=".55" stop-color="#244656"/><stop offset="1" stop-color="#1b3644"/></linearGradient>
    <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
    <linearGradient id="landg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9c79c"/><stop offset="1" stop-color="#cdb98a"/></linearGradient>
    <linearGradient id="mtn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d7752"/><stop offset=".55" stop-color="#b59e72"/><stop offset="1" stop-color="#7a6444"/></linearGradient>
    <filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .26  0 0 0 0 .15  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="blot" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .17  0 0 0 0 .08  0 0 0 .9 -.35"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="seanoise" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".02 .05" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .9  0 0 0 0 .95  0 0 0 .22 -.04"/></filter>
    <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="2.2"/></filter>
    <clipPath id="land"><path d="${landD}"/></clipPath>
    <clipPath id="mainland"><path d="${smooth(LAND.main)}"/></clipPath>
    <filter id="tint"><feGaussianBlur stdDeviation="1.6"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sea)"/>
  <rect width="${W}" height="${H}" filter="url(#seanoise)"/>
  ${waves()}
  <g filter="url(#rough)">
    <path d="${landD}" fill="none" stroke="#9cc4cf" stroke-width="14" opacity=".12"/>
    <path d="${landD}" fill="none" stroke="#b9d6dc" stroke-width="6" opacity=".22"/>
    <path d="${landD}" fill="url(#landg)"/>
  </g>
  <g clip-path="url(#land)">
    <rect width="${W}" height="${H}" fill="#fff" filter="url(#paper)" opacity=".9"/>
    <rect width="${W}" height="${H}" fill="#fff" filter="url(#blot)" opacity=".5"/>
    <g filter="url(#tint)" opacity=".2"><g clip-path="url(#mainland)">${Object.entries(REGION).map(([k, ps]) => ps.map(p => `<path d="${poly(p)}" fill="${RCOL[k]}"/>`).join('')).join('')}</g>
      ${Object.entries(PIECE).map(([k, o]) => `<path d="${smooth(LAND[k])}" fill="${RCOL[o]}"/>`).join('')}</g>
    <path d="${landD}" fill="none" stroke="#5a3d20" stroke-width="9" opacity=".18" filter="url(#soft)"/>
    ${BORDERS.map(b => `<path d="${smooth(b, false)}" fill="none" stroke="#5b2a14" stroke-width="1.3" stroke-dasharray="4 2.5" opacity=".6"/>`).join('')}
    ${RIVERS.map(r => `<path d="${smooth(r, false)}" fill="none" stroke="#3f6d7c" stroke-width="1.5" opacity=".75" stroke-linecap="round"/>`).join('')}
    <path d="${smooth(WALL, false)}" fill="none" stroke="#5b3a1c" stroke-width="2.2" stroke-dasharray="2 1.2" opacity=".75"/>
    ${peaks()}
  </g>
  <path d="${landD}" fill="none" stroke="#2a1a0c" stroke-width="1.2" opacity=".85" filter="url(#rough)"/>
  ${compass(452, 712, 30)}
  <g transform="translate(398 800)"><rect width="100" height="46" rx="3" fill="#2a1d10" fill-opacity=".72" stroke="#c9a35b" stroke-width="1"/><rect x="3" y="3" width="94" height="40" rx="2" fill="none" stroke="#c9a35b" stroke-width=".5"/>
    <text x="50" y="22" text-anchor="middle" font-size="15" fill="#e6c98a" letter-spacing="2">天商輿地圖</text><text x="50" y="37" text-anchor="middle" font-size="8" fill="#c9b48a" letter-spacing="1">萬曆年間 東洋諸國</text></g>
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" fill="none" stroke="#c9a35b" stroke-width="1.6" opacity=".8"/>
  <rect x="7" y="7" width="${W - 14}" height="${H - 14}" fill="none" stroke="#c9a35b" stroke-width=".6" opacity=".7"/>
</svg>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W * 2, height: H * 2 } });
  for (const [guide, out] of [[false, 'assets/map.png'], [true, 'tools/map_guide.png']]) {
    await p.setContent(`<body style="margin:0;background:#000">${svg(guide)}</body>`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(ROOT, out), clip: { x: 0, y: 0, width: W * 2, height: H * 2 } });
    console.log('wrote', out);
  }
  await b.close();
})();
