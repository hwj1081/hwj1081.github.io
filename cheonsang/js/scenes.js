// 한 장 장면 (v0.25): 장 이야기·길 위 사건·갈림길 굴에 크게 거는 가로 그림.
import { AB } from './env.js';
// assets/scenes/<이름>.webp 가 있으면 그 그림을, 없으면 수묵풍 임시 그림(SVG)을 그린다.
// 그림 넣기: python3 tools/add_art.py <파일> scene_<이름>  (ART.md 「장면」 표). 목록은 art-list.js의 SCENE_ARTS.
import { SCENE_ARTS } from './art-list.js';

const HAS = new Set(SCENE_ARTS || []);

// mood: 임시 그림의 하늘빛 (dawn 새벽, day 낮, dusk 노을, night 밤, sea 바다, storm 폭풍, cave 굴, fire 불)
// mark: 임시 그림에 흐리게 찍는 글자. ko: 무엇을 그리는지(사람용). en: 그림 프롬프트(공통 문구 앞에 붙임)
export const SCENES = {
  ch1: { mood: 'dawn', mark: '一', ko: '1장 봇짐 하나 — 새벽 한양 성문 앞, 봇짐을 멘 젊은 상인과 늙은 행수', en: 'dawn at the gate of a walled Joseon city, a young peddler with a large back bundle and an old merchant mentor with a pipe, mist, first light' },
  ch2: { mood: 'day', mark: '二', ko: '2장 길 위의 칼 — 산길에서 칼을 뽑는 상단 호위, 수레와 짐말', en: 'mountain road, merchant caravan with ox carts, guards drawing swords as bandits appear among pine trees' },
  ch3: { mood: 'dusk', mark: '三', ko: '3장 산의 주인 — 노을 진 바위산 꼭대기, 거대한 요괴 그림자와 사냥꾼', en: 'sunset over a rocky mountain peak, a hunter with a bow looking up at the huge shadow of a mountain spirit beast' },
  ch4: { mood: 'day', mark: '四', ko: '4장 객주의 깃발 — 붐비는 포구 객주 앞, 상단 깃발이 오르는 장면', en: 'busy riverside inn and warehouse of a merchant guild, banners being raised, porters carrying goods, officials watching' },
  ch5: { mood: 'dawn', mark: '五', ko: '5장 내 땅, 내 집 — 새로 지은 상단 본거지, 창고와 마당, 일꾼들', en: 'newly built merchant compound with tiled roofs, courtyard full of crates, workers and guards, morning light' },
  ch6: { mood: 'fire', mark: '六', ko: '6장 칼바람 — 불타는 성벽 앞, 깃발 든 장수와 용병들', en: 'burning fortress walls at night, a general with a war banner leading mercenaries, smoke and arrows in the sky' },
  ch7: { mood: 'sea', mark: '七', ko: '7장 바다 너머 — 큰 무역선이 남쪽 바다로 나아가는 장면, 멀리 섬과 탑', en: 'a large trading junk ship sailing into a southern sea, distant tropical islands and a stone pagoda, seabirds' },
  ch8: { mood: 'dusk', mark: '八', ko: '8장 천상 — 높은 누각에서 노을 진 천하를 내려다보는 상단주', en: 'a merchant lord standing on a high pavilion overlooking a vast land of rivers and cities at golden sunset, grand and quiet' },
  road_bandit:  { mood: 'dusk', mark: '賊', ko: '길 위 — 길을 막아선 산적들', en: 'bandits blocking a narrow mountain pass, one demanding a toll, a merchant cart stopped' },
  road_beast:   { mood: 'day', mark: '獸', ko: '길 위 — 수풀에서 뛰쳐나오는 범과 멧돼지', en: 'a tiger and wild boars bursting out of tall grass beside a forest road' },
  road_yokai:   { mood: 'night', mark: '妖', ko: '길 위 — 밤 숲의 도깨비불', en: 'night forest with floating blue will-o-wisps and the faint shapes of goblins between trees' },
  road_shrine:  { mood: 'dawn', mark: '廟', ko: '길 위 — 고갯마루 산신각과 탁발승', en: 'small mountain shrine at a pass with incense smoke, a wandering monk resting beside it' },
  road_trade:   { mood: 'day', mark: '商', ko: '길 위 — 장날의 고을 장터, 행상과 손님', en: 'lively village market day, peddlers with stalls, travelers bargaining, ox carts' },
  road_trouble: { mood: 'storm', mark: '難', ko: '길 위 — 불어난 강과 진흙에 빠진 수레', en: 'a swollen river after rain, a cart wheel stuck in mud, travelers pushing in the drizzle' },
  road_wounded: { mood: 'dusk', mark: '人', ko: '길 위 — 길가에 쓰러진 나그네', en: 'a wounded traveler lying by the roadside under a lone tree, a merchant kneeling to help' },
  sea_pirate:   { mood: 'sea', mark: '海', ko: '바다 — 해적선이 다가오는 장면', en: 'pirate ships with ragged sails closing in on a merchant junk, grappling hooks, choppy sea' },
  sea_ghost:    { mood: 'night', mark: '靈', ko: '바다 — 안개 속 유령선', en: 'a ghostly wrecked ship drifting in moonlit fog, pale spirits on its deck' },
  sea_calm:     { mood: 'sea', mark: '洋', ko: '바다 — 고래 떼와 떠다니는 상자', en: 'calm open sea with a pod of whales surfacing near a trading ship, a floating crate in the waves' },
  sea_storm:    { mood: 'storm', mark: '嵐', ko: '바다 — 계절풍과 암초', en: 'a monsoon storm at sea, huge waves and dark rocks, a ship struggling with torn sails' },
  dg_thief:  { mood: 'cave', mark: '賊', ko: '갈림길 굴 — 산적 소굴(버려진 광산 속 산채)', en: 'inside an abandoned mine turned bandit hideout, torches, stolen goods, branching tunnels' },
  dg_pirate: { mood: 'cave', mark: '海', ko: '갈림길 굴 — 해적 동굴(바닷물 드나드는 동굴)', en: 'a sea cave with tide water, a hidden pirate dock and treasure chests, branching passages' },
  dg_beast:  { mood: 'cave', mark: '獸', ko: '갈림길 굴 — 맹수 굴(뼈가 흩어진 짐승 굴)', en: 'a dark beast den in a mountain cave, scattered bones, glowing eyes of a great tiger deep inside' },
  dg_yokai:  { mood: 'cave', mark: '妖', ko: '갈림길 굴 — 요괴 굴(도깨비불이 새어 나오는 굴)', en: 'a cave mouth leaking blue spirit fires, fox spirits and goblins in the shadows, eerie lanterns' },
};
// 길 위 사건 → 장면
export const ROAD_SCENE = {
  tollgate: 'road_bandit', deserters: 'road_bandit', grave: 'road_bandit',
  shortcut: 'road_beast', bearden: 'road_beast', yokai: 'road_yokai',
  shrine: 'road_shrine', monk: 'road_shrine',
  peddler: 'road_trade', convoy: 'road_trade', marketday: 'road_trade', informant: 'road_trade', posthorse: 'road_trade',
  wheel: 'road_trouble', flood: 'road_trouble', wounded: 'road_wounded',
  pirates: 'sea_pirate', ghostship: 'sea_ghost', whale: 'sea_calm', crate: 'sea_calm', seamarket: 'sea_calm', castaway: 'sea_calm',
  monsoon: 'sea_storm', reef: 'sea_storm',
};
export const SCENE_PROMPT_TAIL = 'textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, 16th century East Asia, cinematic wide scene, atmospheric depth, game event illustration, no text, no border, horizontal 16:9';

const SKY = {
  dawn: ['#e9cfa4', '#9b8a74', '#2a2018'], day: ['#d8cca8', '#8f8a6e', '#24201a'], dusk: ['#e3a46a', '#7a4a36', '#1e1410'],
  night: ['#3a4660', '#1d2433', '#0d0f15'], sea: ['#bcc9c0', '#5f7a78', '#14201f'], storm: ['#7d8288', '#3c4046', '#121416'],
  cave: ['#4a3a2a', '#24190f', '#0d0906'], fire: ['#e0703a', '#6e2a18', '#1a0c08'],
};
// 수묵풍 임시 그림: 하늘빛 + 먼 산 + 가까운 산 + 흐린 큰 글자
function inkSvg(k, S) {
  const [a, b, c] = SKY[S.mood] || SKY.day, cave = S.mood === 'cave', sea = /sea|storm/.test(S.mood) && k.startsWith('sea');
  const far = cave ? 'M0 0 H360 V60 Q300 90 250 70 Q200 40 150 80 Q90 110 40 70 Q20 55 0 70Z' : 'M0 120 L40 86 L80 104 L130 62 L180 100 L230 72 L280 98 L320 80 L360 96 V200 H0Z';
  const near = sea ? 'M0 150 Q45 140 90 150 T180 150 T270 150 T360 150 V200 H0Z' : cave ? 'M0 200 V140 Q60 120 110 150 Q170 180 230 145 Q300 115 360 140 V200Z' : 'M0 160 Q70 130 140 158 Q210 182 270 150 Q320 128 360 150 V200 H0Z';
  return `<svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sk-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
    <rect width="360" height="200" fill="url(#sk-${k})"/>
    ${S.mood === 'night' || S.mood === 'sea' ? '<circle cx="290" cy="46" r="16" fill="#f4e6c4" opacity=".7"/>' : S.mood === 'dusk' || S.mood === 'fire' ? '<circle cx="80" cy="70" r="26" fill="#f6c27a" opacity=".55"/>' : ''}
    <text x="180" y="150" text-anchor="middle" font-size="150" font-family="ZenA, Hahmlet, serif" fill="${c}" opacity=".28">${S.mark}</text>
    <path d="${far}" fill="${c}" opacity=".45"/>
    <path d="${near}" fill="${c}" opacity=".9"/>
  </svg>`;
}

export const hasScene = k => HAS.has(k);
// 장면 그림 HTML. title이 있으면 그림 아래쪽에 크게 얹는다. fallbackUrl: 장면 그림이 없을 때 쓸 그림(도시 배경 등)
export function sceneArt(k, { title, sub, fallbackUrl } = {}) {
  const S = SCENES[k] || { mood: 'day', mark: '' };
  const bg = HAS.has(k) ? `<div class="scimg" style="background-image:url(${AB}scenes/${k}.webp)"></div>`
    : fallbackUrl ? `<div class="scimg fb" style="background-image:url(${fallbackUrl})"></div>` : `<div class="scimg">${inkSvg(k, S)}</div>`;
  return `<div class="scart">${bg}${title ? `<div class="sccap">${sub ? `<small>${sub}</small>` : ''}<b>${title}</b></div>` : ''}</div>`;
}
