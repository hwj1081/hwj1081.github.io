// 장비와 보물, 각성과 타락.
// 장비 칸: w 무기, a 방어구, t 보물.
// s: 능력치 보정 [무용, 통솔, 지력, 정치, 매력], out: 주는 피해 배율, in: 받는 피해 배율
// 특수: vsShadow 어둠 진영에 주는 피해 배율, morale 전투 시작 사기 가산, dodge 피할 확률, fear 적 사기 깎기(라운드마다), heal 부상 회복 가산
export const SLOTS = { w: '무기', a: '방어구', t: '보물' };

// 대장간에서 만드는 장비 (그림 없음). tier = 필요한 대장간 단계
export const CRAFT = {
  w1: { name: '쇠 검', slot: 'w', tier: 1, cost: 250, s: [3, 0, 0, 0, 0], out: 1.03, desc: '단단히 벼린 보통의 칼.' },
  w2: { name: '강철 장검', slot: 'w', tier: 2, cost: 600, s: [6, 0, 0, 0, 0], out: 1.06, desc: '숙련된 대장장이의 칼. 날이 오래 간다.' },
  w3: { name: '명검', slot: 'w', tier: 3, cost: 1300, s: [10, 2, 0, 0, 0], out: 1.1, desc: '이름난 장인이 오래 두드린 칼.' },
  a1: { name: '가죽 갑옷', slot: 'a', tier: 1, cost: 250, s: [0, 2, 0, 0, 0], in: 0.96, desc: '가볍고 질긴 갑옷.' },
  a2: { name: '사슬 갑옷', slot: 'a', tier: 2, cost: 600, s: [0, 4, 0, 0, 0], in: 0.92, desc: '고리를 엮은 갑옷. 화살을 막는다.' },
  a3: { name: '판금 갑옷', slot: 'a', tier: 3, cost: 1300, s: [2, 6, 0, 0, 0], in: 0.87, desc: '온몸을 덮는 무거운 갑옷.' },
};

// 보물 16종 (그림 it-*). at: 처음 지닌 장수 또는 세력 창고({ f: 세력 }), 또는 어느 성에 숨어 있음({ c: 성 })
export const TREASURES = {
  anduril: { name: '안두릴', slot: 'w', s: [12, 8, 0, 0, 10], out: 1.15, vsShadow: 1.1, morale: 8, at: { f: 'rivendell' },
    desc: '다시 벼린 서쪽의 불꽃. 이실두르의 후계자가 들면 사람들이 따른다.' },
  glamdring: { name: '글람드링', slot: 'w', s: [9, 0, 3, 0, 0], out: 1.1, vsShadow: 1.15, at: { o: 'gandalf' }, desc: '곤돌린의 옛 칼. 오크들은 "때리는 자"라 부른다.' },
  sting: { name: '스팅', slot: 'w', s: [6, 0, 2, 0, 0], out: 1.05, vsShadow: 1.15, at: { o: 'frodo' }, desc: '오크가 가까이 오면 푸르게 빛나는 작은 칼.' },
  mithril: { name: '미스릴 갑옷', slot: 'a', s: [0, 3, 0, 0, 0], in: 0.8, dodge: 0.05, at: { o: 'frodo' }, desc: '천처럼 가볍고 어떤 창도 뚫지 못하는 은빛 갑옷.' },
  phial: { name: '갈라드리엘의 별유리', slot: 't', s: [0, 0, 6, 0, 6], vsShadow: 1.2, morale: 6, at: { f: 'lorien' }, desc: '에아렌딜의 별빛을 담은 유리병. 어둠 속에서 빛난다.' },
  'elven-cloak': { name: '엘프 망토', slot: 'a', s: [0, 0, 2, 0, 0], in: 0.95, dodge: 0.12, at: { f: 'lorien' }, desc: '주위의 빛깔을 닮아 몸을 숨겨 준다.' },
  'horn-gondor': { name: '곤도르의 뿔나팔', slot: 't', s: [0, 6, 0, 0, 4], morale: 12, at: { o: 'boromir' }, desc: '불면 곤도르 땅 어디서나 들린다는 큰 뿔나팔.' },
  herugrim: { name: '헤루그림', slot: 'w', s: [8, 4, 0, 0, 0], out: 1.08, at: { o: 'theoden' }, desc: '마크 왕의 칼. 금 손잡이에 초록 칼집.' },
  palantir: { name: '팔란티르', slot: 't', s: [0, 0, 10, 4, -4], at: { o: 'saruman' }, desc: '먼 곳을 보는 돌. 더 큰 눈이 이쪽을 볼 수도 있다.' },
  'galadhrim-bow': { name: '갈라드림의 활', slot: 'w', s: [7, 0, 2, 0, 0], out: 1.1, at: { f: 'lorien' }, desc: '로리엔의 긴 활. 화살이 바람을 거스른다.' },
  'morgul-blade': { name: '모르굴 단검', slot: 'w', s: [6, 0, 0, 0, -6], out: 1.08, fear: 4, at: { o: 'witch-king' }, desc: '베인 자를 망령으로 만든다는 창백한 칼.' },
  'black-mace': { name: '검은 철퇴', slot: 'w', s: [10, 3, 0, 0, -3], out: 1.12, fear: 3, at: { o: 'gothmog' }, desc: '불씨가 남은 거대한 쇠 철퇴.' },
  evenstar: { name: '저녁별 목걸이', slot: 't', s: [0, 0, 3, 3, 10], heal: 1, at: { f: 'rivendell' }, desc: '요정 공주가 품었던 흰 별. 지닌 이의 상처가 빨리 아문다.' },
  'dwarf-axe': { name: '난쟁이 전투도끼', slot: 'w', s: [8, 2, 0, 0, 0], out: 1.1, at: { o: 'gimli' }, desc: '기하무늬가 새겨진 양날 도끼.' },
  'rohan-shield': { name: '로한의 방패', slot: 'a', s: [0, 4, 0, 0, 2], in: 0.88, at: { o: 'eomer' }, desc: '흰 말이 그려진 초록 방패.' },
  // 절대반지는 장비가 아니다. 반지 창의 그림으로만 쓴다(it-ring)
};

// 강화: 만든 장비만, 'w2+1'처럼 뒤에 +n (최대 +3). 무기는 피해 +4%·무용 +2, 방어구는 받는 피해 −4%·통솔 +2
export const baseKey = k => String(k || '').replace(/\+\d$/, '');
export const plusOf = k => +(/\+(\d)$/.exec(k || '')?.[1] || 0);
export const MAX_PLUS = 3;
export function itemDef(k) {
  if (TREASURES[k]) return TREASURES[k];
  const b = CRAFT[baseKey(k)] || null, n = plusOf(k);
  if (!b || !n) return b;
  const s = b.s.map((v, i) => v + (b.slot === 'w' ? (i === 0 ? 2 * n : 0) : b.slot === 'a' ? (i === 1 ? 2 * n : 0) : n));
  return { ...b, name: `${b.name} +${n}`, s, out: b.slot === 'w' ? (b.out || 1) + 0.04 * n : b.out, in: b.slot === 'a' ? (b.in || 1) - 0.04 * n : b.in, plus: n };
}
export const isTreasure = k => !!TREASURES[k];
export const enhanceCost = k => { const b = CRAFT[baseKey(k)]; return b ? Math.round(b.cost * (0.6 + 0.4 * plusOf(k))) : 0; };

// 각성 9종: 조건(엔진에서 확인), 능력치 상승, 바뀌는 전투 기술, 그림(aw-*)
export const AWAKEN = {
  gandalf: { key: 'gandalf-white', name: '백색의 간달프', s: [0, 0, 0, 0, 0], skill: 'light', cond: '모리아에서 떨어진 뒤 돌아온다.' },
  aragorn: { key: 'aragorn-king', name: '엘레사르 왕', s: [5, 8, 2, 6, 10], skill: 'command', cond: '안두릴을 들고 레벨 4 이상, 우리 세력이 미나스 티리스를 쥔다.' },
  eomer: { key: 'eomer-king', name: '마크의 왕 에오메르', s: [4, 6, 0, 4, 6], skill: 'charge', cond: '레벨 4 이상, 군주가 되거나 세오덴이 쓰러진다.' },
  faramir: { key: 'faramir-prince', name: '이실리엔의 영주', s: [2, 4, 4, 8, 8], skill: 'ambush', cond: '레벨 4 이상, 반지가 파괴된다.' },
  eowyn: { key: 'eowyn-shieldmaiden', name: '방패의 처녀', s: [10, 4, 0, 0, 4], skill: 'valor', cond: '나즈굴이 있는 적과 싸워 이기거나, 레벨 7에 이른다.' },
  gimli: { key: 'gimli-glittering', name: '빛나는 동굴의 영주', s: [5, 5, 0, 5, 3], skill: 'shieldwall', cond: '레벨 5 이상, 우리 세력이 헬름협곡을 쥔다.' },
  legolas: { key: 'legolas-ithilien', name: '이실리엔의 요정 영주', s: [5, 3, 3, 3, 5], skill: 'sniper', cond: '레벨 5 이상, 반지가 파괴되거나 헨네스 안눈을 쥔다.' },
  sam: { key: 'sam-bearer', name: '반지 운반자 샘', s: [10, 6, 4, 0, 6], skill: 'unyielding', cond: '반지 원정이 키리스 웅골에 이른다.' },
  merry: { key: 'merry-knight', name: '마크의 기사 메리', s: [8, 4, 0, 0, 4], skill: 'valor', cond: '로한을 섬기며 레벨 4 이상.' },
};
// 타락 3종: 반지 때문에 무너진다 (그림 fall-*)
export const FALL = {
  saruman: { key: 'saruman', name: '반지의 군주 사루만', s: [8, 8, 0, 0, -15], skill: 'terror' },
  galadriel: { key: 'galadriel', name: '어둠의 여왕', s: [12, 10, 0, 0, -10], skill: 'terror' },
  boromir: { key: 'boromir', name: '탐욕에 사로잡힌 보로미르', s: [6, 0, -4, 0, -12], skill: 'unyielding' },
};
