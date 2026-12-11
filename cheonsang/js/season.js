// 계절·날씨 (v0.33): 게임 날짜로 계절이 돌고, 도시마다 날씨가 정해진다 (같은 날·같은 도시면 늘 같은 날씨).
// 효과는 가볍게: 시세 ±10~20%, 길 하루 지체 확률 10~15%, 전투 ±8~10%.
// 엔진을 가져오지 않는다 (엔진·전투가 이 파일을 가져다 쓴다)
import { CITIES } from './data.js';

const monthOf = day => Math.floor(((60 + day) % 360 + 360) % 360 / 30) + 1;
const dayOfMonth = day => ((60 + day) % 30 + 30) % 30 + 1;
export const SEASONS = {
  spring: { name: '봄', hanja: '春', months: [3, 4, 5] },
  summer: { name: '여름', hanja: '夏', months: [6, 7, 8] },
  autumn: { name: '가을', hanja: '秋', months: [9, 10, 11] },
  winter: { name: '겨울', hanja: '冬', months: [12, 1, 2] },
};
export function seasonOf(day) {
  const m = monthOf(day);
  return Object.keys(SEASONS).find(k => SEASONS[k].months.includes(m));
}
// 지역: 북쪽(겨울이 길고 눈), 남쪽 바다(겨울이 따뜻하고 여름 태풍), 그 사이
export function regionOf(c) {
  const y = CITIES[c]?.y ?? 300;
  return y < 240 ? 'north' : y >= 500 ? 'south' : 'mid';
}

// ---------- 계절 시세 ----------
// 물건 값 배수. 남쪽 도시는 계절 차이가 절반만 (모피는 남쪽에서 계절을 타지 않는다)
const SEASON_PRICE = {
  spring: { rice: 1.1, tea: 0.88, silk: 1.12, herbs: 1.1 },          // 보릿고개, 햇차, 혼례철 비단
  summer: { salt: 1.12, herbs: 1.15, sugar: 1.1, fur: 0.85, ginseng: 1.08 },   // 젓갈·염장, 여름 병, 털옷은 헐값
  autumn: { rice: 0.85, ginseng: 0.9, paper: 1.1, sword: 1.06 },     // 추수, 인삼 캐는 철, 과거·장부, 전쟁 준비
  winter: { fur: 1.2, rice: 1.12, tea: 1.08, gunpowder: 1.06, silk: 0.94 },
};
export function seasonPrice(day, c, g) {
  const m = SEASON_PRICE[seasonOf(day)]?.[g];
  if (!m) return 1;
  if (regionOf(c) === 'south') return g === 'fur' ? 1 : 1 + (m - 1) * 0.5;
  return m;
}
// 계절에 비싸지는/싸지는 물건 (안내용)
export function seasonGoods(day) {
  const T = SEASON_PRICE[seasonOf(day)];
  return { up: Object.keys(T).filter(g => T[g] > 1), down: Object.keys(T).filter(g => T[g] < 1) };
}

// ---------- 날씨 ----------
export const WEATHER = {
  clear: { name: '맑음', icon: '☀' },
  rain: { name: '비', icon: '☂' },
  snow: { name: '눈', icon: '❄' },
  fog: { name: '안개', icon: '≋' },
  storm: { name: '태풍', icon: '颱' },
};
const INLAND = ['beijing', 'geonju', 'kyoto', 'nanjing', 'uiju', 'pyongyang', 'ayutthaya'];
// 계절·지역별 확률 [맑음, 비, 눈, 안개, 태풍]
function odds(day, c) {
  const s = seasonOf(day), r = regionOf(c), m = monthOf(day), coast = !INLAND.includes(c);
  if (s === 'winter') return r === 'north' ? [50, 0, 35, 15, 0] : r === 'mid' ? [65, 10, 15, 10, 0] : [80, 20, 0, 0, 0];
  if (s === 'spring') return r === 'north' ? [70, 15, 5, 10, 0] : [65, 20, 0, 15, 0];
  if (s === 'summer') {
    const jangma = m === 6 || m === 7, typhoon = (m === 7 || m === 8) && r !== 'north' && coast;
    return [jangma ? 45 : 60, jangma ? 45 : 30, 0, 0, typhoon ? 10 : 0];
  }
  return [75, 15, r === 'north' && m === 11 ? 5 : 0, 10, 0];   // 가을
}
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const cityNo = c => Object.keys(CITIES).indexOf(c) + 1;
export function weatherOf(day, c) {
  if (!CITIES[c]) return 'clear';
  const o = odds(day, c), t = o.reduce((a, b) => a + b, 0);
  let r = hash(day, cityNo(c)) * t;
  const K = ['clear', 'rain', 'snow', 'fog', 'storm'];
  for (let i = 0; i < K.length; i++) { r -= o[i]; if (r < 0) return K[i]; }
  return 'clear';
}
export const weatherName = (day, c) => WEATHER[weatherOf(day, c)].name;

// ---------- 길 ----------
// 육로: 비 10%, 눈 15% 확률로 하루 지체. 뱃길: 태풍 날은 풍랑 확률 +15%p, 안개 날은 도적 습격 +30%
export function roadDelay(day, c, sea) {
  const w = weatherOf(day, c);
  if (sea) return 0;
  return w === 'snow' ? 0.15 : w === 'rain' ? 0.1 : 0;
}
export const stormExtra = (day, c) => weatherOf(day, c) === 'storm' ? 0.15 : 0;
export const ambushMult = (day, c) => weatherOf(day, c) === 'fog' ? 1.3 : 1;

// ---------- 전투 ----------
// 비: 사격(화승총·활) 공격 −10%. 눈: 모두 속도 −8%. 안개: 사격 공격 −5%, 돌격 공격 +5%(기습)
export function battleWeather(day, c) {
  const w = weatherOf(day, c);
  if (w === 'rain' || w === 'storm') return { w, text: '비에 화약이 젖는다 · 사격 공격 −10%', mod: f => { if (f.role === 'sht') f.atk = Math.round(f.atk * 0.9); } };
  if (w === 'snow') return { w, text: '눈길에 발이 무겁다 · 모두 속도 −8%', mod: f => { f.spd = Math.round(f.spd * 0.92 * 10) / 10; } };
  if (w === 'fog') return { w, text: '안개 속 기습 · 돌격 +5%, 사격 −5%', mod: f => { if (f.role === 'asl') f.atk = Math.round(f.atk * 1.05); if (f.role === 'sht') f.atk = Math.round(f.atk * 0.95); } };
  return null;
}

// ---------- 제철 사냥감 ----------
// 계절마다 자주 나오는 적. 사냥터 무리에 섞이면 그 싸움의 돈이 +25%
export const SEASON_FOES = {
  spring: { eids: ['fox_spirit', 'ghost'], text: '봄밤 여우와 잡귀가 들끓는다' },
  summer: { eids: ['kappa', 'ma_da', 'python'], text: '장마철 물귀신과 구렁이가 나온다' },
  autumn: { eids: ['boar', 'bear'], text: '살찐 멧돼지와 곰이 내려온다' },
  winter: { eids: ['wolf', 'tiger'], text: '굶주린 늑대와 호랑이가 마을로 내려온다' },
};
export const isSeasonFoe = (day, eid) => SEASON_FOES[seasonOf(day)].eids.includes(eid);

// ---------- 절기 행사 ----------
// 하루뿐인 행사. 주점에 카드가 뜬다 (한 해에 한 번씩)
export function seasonFest(day) {
  const m = monthOf(day), d = dayOfMonth(day), y = 1588 + Math.floor((60 + day) / 360);
  if (m === 3 && d === 3) return { key: `${y}-33`, id: 'hwajeon', name: '삼짇날 화전놀이', text: '진달래 꽃잎을 얹은 화전을 부쳐 먹는다. 일행의 체력이 30% 오른다.' };
  if (m === 5 && d === 5) return { key: `${y}-55`, id: 'ssireum', name: '단오 씨름판', text: '모래판에 장사들이 모였다. 300냥을 내고 나가 볼까? 주인공 레벨이 높을수록 잘 이긴다.' };
  if (m === 7 && d === 7) return { key: `${y}-77`, id: 'chilseok', name: '칠석', text: '견우와 직녀가 만나는 밤. 소문 한 번이 공짜다.' };
  if (m === 11 && d === 22) return { key: `${y}-1122`, id: 'dongji', name: '동지 팥죽', text: '팥죽을 쑤어 액운을 쫓는다. 열흘 동안 길에서 도적·맹수를 덜 만난다.' };
  return null;
}
