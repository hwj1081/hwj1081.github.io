// 지도 그림(map.png)이 오기 전에 쓰는 임시 지도. SVG로 그려 한 번 래스터화한다(1536×1024).
const svg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">
<defs>
  <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="7"/>
    <feDisplacementMap in="SourceGraphic" scale="38"/>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="paint" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9 0.25" numOctaves="2" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.04  0 0 0 0.5 0"/>
  </filter>
  <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <radialGradient id="doom" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7a2a"/><stop offset="1" stop-color="#ff3a10" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1536" height="1024" fill="#2f4656"/>
<g filter="url(#rough)">
  <path fill="#8c7a52" d="M110 40 L1536 0 L1536 1024 L1040 1024 L960 960 L860 960 L760 930 L640 880 L560 900 L470 860 L380 820 L300 700 L250 560 L180 470 L150 400 L80 360 L120 320 L90 230 L130 130 Z"/>
  <path fill="#9b8a5c" d="M150 250 L520 200 L640 260 L600 440 L420 520 L250 470 Z"/>
  <path fill="#6f8a45" d="M200 290 L360 280 L380 380 L230 400 Z"/>
  <path fill="#b39a55" d="M700 610 L1000 600 L1040 700 L900 730 L700 720 Z"/>
  <path fill="#c7a46a" d="M820 940 L1536 900 L1536 1024 L880 1024 Z"/>
  <path fill="#3f4a2c" d="M880 120 L1090 110 L1080 330 L1050 500 L930 520 L880 400 L860 260 Z"/>
  <path fill="#b8963a" d="M730 470 L800 470 L810 535 L740 540 Z"/>
  <path fill="#4f5d36" d="M660 600 L720 590 L730 650 L670 660 Z"/>
  <path fill="#2a2220" d="M1150 640 L1490 630 L1500 910 L1150 900 Z"/>
  <path fill="#5a4a3a" d="M1300 60 L1460 80 L1450 200 L1320 190 Z"/>
</g>
<g filter="url(#rough)" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path stroke="#5d5448" stroke-width="46" d="M690 70 L700 200 L670 320 L690 430 L660 540 L640 610"/>
  <path stroke="#d9d2c4" stroke-width="12" stroke-opacity=".5" d="M690 70 L700 200 L670 320 L690 430 L660 540 L640 610"/>
  <path stroke="#5d5448" stroke-width="40" d="M660 760 L760 750 L860 790 L960 780 L1010 800"/>
  <path stroke="#d9d2c4" stroke-width="10" stroke-opacity=".5" d="M660 760 L760 750 L860 790 L960 780 L1010 800"/>
  <path stroke="#57504a" stroke-width="36" d="M720 70 L880 60 L1060 70"/>
  <path stroke="#3a2c28" stroke-width="40" d="M1150 640 L1320 625 L1490 640"/>
  <path stroke="#3a2c28" stroke-width="40" d="M1150 640 L1145 780 L1170 900 L1450 905"/>
  <path stroke="#4a6f86" stroke-width="12" d="M800 110 L815 260 L850 400 L900 560 L1000 650 L1075 720 L1085 800 L1060 890 L1010 970"/>
  <path stroke="#4a6f86" stroke-width="8" d="M380 250 L400 330 L420 420 L450 500"/>
  <path stroke="#4a6f86" stroke-width="7" d="M1190 150 L1200 290"/>
</g>
<ellipse cx="1440" cy="360" rx="80" ry="60" fill="#38546a" filter="url(#rough)"/>
<ellipse cx="1205" cy="245" rx="14" ry="45" fill="#3d5b70" filter="url(#rough)"/>
<circle cx="1165" cy="118" r="34" fill="#6b5d4c" filter="url(#rough)"/>
<circle cx="1270" cy="760" r="70" fill="url(#doom)" opacity=".7"/>
<path d="M1245 790 L1270 735 L1295 790 Z" fill="#1a0f0c"/>
<rect width="1536" height="1024" filter="url(#paint)"/>
<rect width="1536" height="1024" fill="url(#vig)"/>
</svg>`;

let url = null;
export function mapPlaceholder() {
  if (url) return Promise.resolve(url);
  return new Promise(res => {
    const img = new Image();
    const blob = URL.createObjectURL(new Blob([svg()], { type: 'image/svg+xml' }));
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 1536; c.height = 1024;
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(blob);
      try { url = c.toDataURL('image/jpeg', 0.85); } catch { url = blob; }
      res(url);
    };
    img.onerror = () => { url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg()); res(url); };
    img.src = blob;
  });
}
