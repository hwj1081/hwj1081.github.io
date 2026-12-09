// 건물. 도시마다 6~8칸(인구), 종류마다 한 칸, 1~3단계. order 질서
// 효과(단계당): gold 월 금, food 월 식량, harvest 9월 수확, morale 월 민심, recruit 징병량, cap 병력 상한, train 훈련, search 탐색 확률, def 방어, heal 부상 회복
export const BUILDINGS = {
  farm: { name: '농지', cost: [300, 600, 1050], fx: { food: 30, harvest: 450 }, desc: '매달 식량, 9월 수확이 늘어난다.' },
  market: { name: '시장', cost: [300, 600, 1050], fx: { gold: 60 }, desc: '매달 금 수입이 늘어난다.' },
  barracks: { name: '병영', cost: [375, 675, 1125], fx: { recruit: 150, cap: 500 }, desc: '징병량과 장수의 병력 상한이 늘어난다.' },
  wall: { name: '성벽', cost: [450, 825, 1350], fx: { def: 1 }, desc: '성을 지킬 때 받는 피해가 줄고 수비대가 늘어난다.' },
  smithy: { name: '대장간', cost: [375, 675, 1125], fx: { train: 4 }, desc: '훈련 효율이 오르고, 장비를 만든다(M7).' },
  library: { name: '서고', cost: [300, 600, 1050], fx: { search: 0.08 }, desc: '탐색과 설득이 쉬워진다.' },
  inn: { name: '여관', cost: [250, 500, 900], fx: { search: 0.05, gold: 25 }, desc: '나그네가 모인다. 탐색이 쉬워지고 금이 조금 들어오며, 떠돌이 손님이 자주 찾아온다.' },
  temple: { name: '사당', cost: [300, 600, 1050], fx: { morale: 1, order: 6 }, desc: '민심과 질서가 오른다.' },
  granary: { name: '곳간', cost: [300, 600, 1050], fx: { food: 20, harvest: 250 }, desc: '식량과 9월 수확이 늘어난다.' },
  harbor: { name: '항구', cost: [400, 750, 1250], fx: { gold: 30 }, desc: '물가의 성에만. 금이 들어오고 교역 수입이 단계마다 15% 는다.' },
  special: { name: '특수 건물', cost: [450, 900, 1500], fx: {}, desc: '세력마다 다르다.' },
};
export const BUILD_ORDER = ['farm', 'market', 'barracks', 'wall', 'smithy', 'library', 'inn', 'temple', 'granary', 'harbor', 'special'];

// 세력 특수 건물 (단계당 효과)
export const SPECIAL = {
  gondor: { name: '봉화대', fx: { morale: 2, def: 1 }, desc: '민심과 방어가 오른다.' },
  rohan: { name: '마구간', fx: { train: 6 }, desc: '기병 훈련이 빨라진다.' },
  rivendell: { name: '치유의 집', fx: { morale: 3, heal: 1 }, desc: '민심이 오르고 이 성에 있는 장수의 부상이 두 배로 빨리 낫는다.' },
  lorien: { name: '치유의 집', fx: { morale: 3, heal: 1 }, desc: '민심이 오르고 이 성에 있는 장수의 부상이 두 배로 빨리 낫는다.' },
  mirkwood: { name: '치유의 집', fx: { morale: 3, heal: 1 }, desc: '민심이 오르고 이 성에 있는 장수의 부상이 두 배로 빨리 낫는다.' },
  erebor: { name: '심층 광산', fx: { gold: 80 }, desc: '금 수입이 크게 늘어난다.' },
  dale: { name: '교역소', fx: { gold: 60, food: 20 }, desc: '금과 식량 수입이 늘어난다.' },
  mordor: { name: '오크 사육장', fx: { recruit: 250 }, desc: '징병량이 크게 늘어난다.' },
  isengard: { name: '용광로', fx: { train: 6, gold: 20 }, desc: '훈련이 빨라지고 금이 조금 들어온다.' },
  harad: { name: '무마크 우리', fx: { recruit: 120, train: 3 }, desc: '징병과 훈련이 나아진다.' },
  rhun: { name: '전차 공방', fx: { train: 6 }, desc: '전차 기병 훈련이 빨라진다.' },
};

export function buildingInfo(type, owner) {
  const b = BUILDINGS[type];
  if (type !== 'special') return b;
  const s = SPECIAL[owner];
  return s ? { ...b, name: s.name, fx: s.fx, desc: s.desc } : null;
}
