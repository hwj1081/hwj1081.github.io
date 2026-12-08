// 자동 전투 계산. 3라운드 동안 피해를 주고받은 뒤 결과를 판정한다.
const TERRAIN_DEF = { plain: 1, forest: 1.15, marsh: 1.15, mountain: 1.25, fortress: 1.3 };
const ROUNDS = 3;
const DMG = 0.15;          // 라운드당 기본 피해 비율
const ROUT_RATIO = 2.5;    // 전력비가 이 이상이면 방어군 궤주
const WALL_DMG = 2;        // 공격군 1000명당 라운드별 성벽 피해

export function defenseMult(terrain, wall) {
  return TERRAIN_DEF[terrain] * (1 + wall / 100 * 0.6);
}

const quality = train => 0.5 + train / 100;
const rnd = () => 0.85 + Math.random() * 0.3;

// 입력: { atk, atkTrain, def, defTrain, terrain, wall }
// 출력: { win, atk, def, wall, atkLoss, defLoss }
export function resolveBattle(b) {
  let a = b.atk, d = b.def, wall = b.wall;
  const qA = quality(b.atkTrain), qD = quality(b.defTrain);
  for (let r = 0; r < ROUNDS && a > 0 && d > 0; r++) {
    const mult = defenseMult(b.terrain, wall);
    const dLoss = Math.round(a * qA * DMG * rnd() / mult);
    const aLoss = Math.round(d * qD * DMG * rnd());
    d = Math.max(0, d - dLoss);
    a = Math.max(0, a - aLoss);
    wall = Math.max(0, Math.round(wall - a / 1000 * WALL_DMG));
  }
  let win;
  if (d <= 0) win = true;
  else if (a <= 0) win = false;
  else win = (a * qA) / (d * qD * defenseMult(b.terrain, wall)) >= ROUT_RATIO;
  return { win, atk: a, def: d, wall, atkLoss: b.atk - a, defLoss: b.def - d };
}

// 승률 추정 (출진 화면 표시용)
export function estimateWin(b, n = 200) {
  let w = 0;
  for (let i = 0; i < n; i++) if (resolveBattle(b).win) w++;
  return w / n;
}
