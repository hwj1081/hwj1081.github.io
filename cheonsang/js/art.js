// 그림. assets/에 그림 파일이 있으면 쓰고, 없으면 임시 SVG를 그린다.
import { AB } from './env.js';
// 그림을 넣는 법: python3 tools/add_art.py <그림 파일> <이름> (ART.md 참고). 목록은 art-list.js에 자동으로 적힌다.
import { CITIES, FACTIONS, LEGEND_FORM, UNITS, ENEMIES } from './data.js';
import { PORTRAITS, CITY_ARTS } from './art-list.js';

const HAS_PT = new Set(PORTRAITS), HAS_CITY = new Set(CITY_ARTS);

const NATION_HUE = { joseon: 215, ming: 8, japan: 270, jurchen: 30, ryukyu: 175, luzon: 95, daiviet: 25, siam: 330, portugal: 210, banten: 60, yokai: 330, hero: 42, thief: 25, pirate: 195, beast: 95 };
const CLS_HAT = {
  inf: 'M-17 -14 L17 -14 L12 -24 L-12 -24Z',
  rng: 'M-24 -14 L24 -14 L13 -20 L13 -30 L-13 -30 L-13 -20Z',
  cav: 'M-15 -12 Q0 -38 15 -12Z',
  mag: 'M-13 -14 L0 -40 L13 -14Z',
};

// 초상화 HTML. key는 그림 파일 이름, info = {nation, cls, mark}
export function portrait(key, info, cls = '') {
  // 견문 장수처럼 그림이 아직 없으면 빌린 그림(artAlt)을 쓴다. 그림 파일이 들어오면 저절로 바뀐다
  const alt = (UNITS[key] || ENEMIES[key])?.artAlt;   // 들판 우두머리(fb_)는 바탕 적 그림을 빌린다
  if (!HAS_PT.has(key) && HAS_PT.has(alt)) key = alt;
  if (HAS_PT.has(key)) return `<div class="pt ${cls}" style="background-image:url(${AB}portraits/${key}.webp)"></div>`;
  return `<div class="pt ${cls}">${placeholder(info)}</div>`;
}

function placeholder({ nation = 'hero', cls = 'inf', mark = '?' }) {
  const h = NATION_HUE[nation] ?? 40;
  return `<svg viewBox="-50 -75 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="pg${h}" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="hsl(${h} 35% 30%)"/><stop offset="1" stop-color="hsl(${h} 40% 10%)"/></radialGradient></defs>
    <rect x="-50" y="-75" width="100" height="150" fill="url(#pg${h})"/>
    <text x="0" y="22" text-anchor="middle" font-size="86" fill="hsl(${h} 30% 45%)" opacity=".35" font-family="ZenA, Hahmlet, serif">${mark}</text>
    <path d="M-38 75 Q-36 20 0 14 Q36 20 38 75Z" fill="hsl(${h} 45% 22%)" stroke="hsl(${h} 40% 45%)" stroke-width="1"/>
    <circle cx="0" cy="-4" r="15" fill="#e9d3b3"/>
    <path d="${CLS_HAT[cls] || CLS_HAT.inf}" fill="#1a1410" transform="translate(0,4)"/>
  </svg>`;
}

// tier: 전직 단계(0 일반, 1 정예, 2 영웅). <이름>_elite, <이름>_hero 그림이 있으면 그것을 쓰고, 없으면 한 단계 아래 그림
export function unitArtKey(s, tid, tier = 0) {
  if (tid.startsWith('hero_')) {   // 주인공: 성별×직업. 단계 그림(_elite/_hero/_legend)이 있으면 전직할 때 모습이 바뀐다
    const b = `hero_${s.player.gender}_${tid.slice(5)}`;
    for (let t = Math.min(tier, 4); t >= 1; t--) { const k = b + ['', '_elite', '_hero', '_legend', '_myth'][t]; if (HAS_PT.has(k)) return k; }
    return b;
  }
  if (tier >= 4 && HAS_PT.has(tid + '_myth')) return tid + '_myth';
  if (tier >= 4 && HAS_PT.has(tid + '_awake')) return tid + '_awake';   // 떠돌이·견문 장수·전설 요괴 각성 그림   // 새 시대 신화 그림 (요청서 MYTH_ART.md)
  if (tier >= 3 && HAS_PT.has(tid + '_legend')) return tid + '_legend';
  if (tier >= 3 && HAS_PT.has(LEGEND_FORM[tid]?.art)) return LEGEND_FORM[tid].art;   // 이순신 등 이미 있는 인물 그림
  if (tier >= 2 && HAS_PT.has(tid + '_hero')) return tid + '_hero';
  if (tier >= 1 && HAS_PT.has(tid + '_elite')) return tid + '_elite';
  return tid;
}
export const hasTierArt = (tid, tier, gender) => HAS_PT.has((tid.startsWith('hero_') ? `hero_${gender || 'm'}_${tid.slice(5)}` : tid) + ['', '_elite', '_hero', '_legend'][tier]) || (tier === 3 && !tid.startsWith('hero_') && HAS_PT.has(LEGEND_FORM[tid]?.art));

export const cityArtUrl = id => HAS_CITY.has(id) ? `${AB}cities/${id}.webp` : null;

// 도시 배경
export function cityArt(id) {
  if (HAS_CITY.has(id)) return `<div class="city-art" style="background-image:url(${AB}cities/${id}.webp)"></div>`;
  const h = CITIES[id]?.hue ?? 30;
  const ALIAS = { pyongyang: 'hanyang', uiju: 'hanyang', nanjing: 'beijing', guangzhou: 'hangzhou', osaka: 'kyoto', edo: 'kyoto', macau: 'luzon', hoian: 'naha', banten: 'luzon' };
  const bld = {
    hanyang: 'M40 150 h70 v-12 h-6 l-8 -10 h-42 l-8 10 h-6z M60 128 l15 -10 l15 10z',
    busanpo: 'M250 158 q22 -18 44 0z M268 140 v18 M268 142 l14 8 h-14z',
    beijing: 'M30 152 h90 v-20 h-8 l-6 -12 h-62 l-6 12 h-8z M52 120 l23 -14 l23 14z',
    hangzhou: 'M240 150 v-34 l6 -6 v-8 l6 -6 l6 6 v8 l6 6 v34z M150 158 q40 -16 80 0',
    nagasaki: 'M230 158 l10 -14 h50 l10 14z M262 144 v-36 M262 110 l20 14 h-20z M248 120 l14 10 h-14z',
    kyoto: 'M250 152 v-46 l10 -8 l10 8 v46z M244 120 h32 M244 136 h32 M246 106 h28',
    geonju: 'M30 156 v-26 h4 v26 M40 156 v-30 h4 v30 M50 156 v-26 h4 v26 M70 156 q16 -26 32 0z M110 156 q12 -20 24 0z',
    naha: 'M230 154 h80 v-14 l-8 -8 h-64 l-8 8z M240 132 h60 l-6 -10 h-48z M150 160 q30 -12 60 0',
    luzon: 'M250 160 l8 -16 h40 l8 16z M276 144 v-40 M276 106 l22 16 h-22z M60 158 v-30 l-14 -8 M60 128 l14 -10 M60 128 l-4 -14 M100 158 l12 -14 h20 l12 14z',
    ayutthaya: 'M240 156 h60 l-6 -10 h-48z M262 146 v-30 l8 -26 l8 26 v30z M150 158 l6 -20 l6 20z M180 158 l6 -26 l6 26z',
  }[ALIAS[id] || id] || '';
  return `<div class="city-art"><svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${h} 55% 68%)"/><stop offset=".65" stop-color="hsl(${h + 20} 35% 35%)"/><stop offset="1" stop-color="#1a130d"/></linearGradient></defs>
    <rect width="360" height="200" fill="url(#sky-${id})"/>
    <circle cx="290" cy="58" r="22" fill="#f6dfb0" opacity=".75"/>
    <path d="M0 122 L50 78 L95 112 L160 64 L225 118 L290 84 L360 112 V200 H0Z" fill="hsl(${h} 18% 22%)" opacity=".85"/>
    <path d="M0 150 Q90 138 180 150 T360 147 V200 H0Z" fill="hsl(${h + 180} 22% 18%)"/>
    <path d="${bld}" fill="#120d09" stroke="#120d09" stroke-width="2"/>
  </svg></div>`;
}

export const factionColor = f => FACTIONS[f]?.color || '#888';

// 2026-12-15 필살기 띠에 얼굴이 오도록: 그림마다 얼굴 가운데 높이(위에서 비율). 없으면 사람 기본 0.18, 주인공 0.11
const FACE_Y = {
  banaspati: .42, banaspati_awake: .38, boar: .40, bulgasari: .30, bulgasari_awake: .30, croc: .42, dokkaebi_awake: .30,
  fb_galsup: .32, fb_geumjeong: .35, fb_mangrove: .32, fb_leifeng: .30, fb_swamp: .30, fb_sumida: .27, fox_spirit: .55,
  japan_spear: .27, japan_spear_elite: .27, japan_spear_hero: .28, leopard: .25, luzon_babaylan_legend: .27, luzon_babaylan_myth: .26,
  manananggal: .28, mazimun: .30, sangun: .25, sangun_awake: .25, siam_elephant: .32, siam_elephant_elite: .32, siam_elephant_hero: .33,
  siam_hora: .26, siam_hora_elite: .26, siam_hora_hero: .26, siam_hora_legend: .30, siam_hora_myth: .28, siam_krabi_legend: .30, siam_krabi_myth: .30,
  tsuchigumo: .30, tsuchigumo_awake: .30, wisp: .45, wolf: .25, tiger: .35, spiderling: .45, monkey: .30, python: .30,
  japan_yamabushi_legend: .30, japan_yamabushi_myth: .28, ming_strategist_legend: .30, ming_strategist_myth: .30,
};
export function faceY(key) {
  if (FACE_Y[key] != null) return FACE_Y[key];
  if (key.startsWith('hero_')) return .11;
  return .18;
}
