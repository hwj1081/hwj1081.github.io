// 자동 전투 계산. 3라운드 동안 피해를 주고받은 뒤 결과를 판정한다.
const TERRAIN_DEF = { plain: 1, forest: 1.15, marsh: 1.15, mountain: 1.25, fortress: 1.3 };
const TERRAIN_SKILL = { plain: '기마', forest: '숲', mountain: '산악' };
const ROUNDS = 3;
const DMG = 0.15;          // 라운드당 기본 피해 비율
const ROUT_RATIO = 2.5;    // 전력비가 이 이상이면 방어군 궤주
const WALL_DMG = 2;        // 공격군 1000명당 라운드별 성벽 피해
const NONE = { lead: 40, war: 40, int: 40, skills: new Set() };

export function defenseMult(terrain, wall, mods = NONE) {
  return TERRAIN_DEF[terrain] * (1 + wall / 100 * (mods.skills.has('축성') ? 0.8 : 0.6));
}

// 부대 품질: 훈련도 + 지휘관 통솔. 적에게 공포 특기가 있으면 감소.
const quality = (train, m, foe) => (0.5 + train / 100 + (m.lead - 50) / 250) * (foe.skills.has('공포') ? 0.9 : 1);
// 공격력 배율: 무력 + 지형 특기
const power = (m, terrain) => (1 + (m.war - 50) / 300) * (m.skills.has(TERRAIN_SKILL[terrain]) ? 1.15 : 1);
const rnd = () => 0.85 + Math.random() * 0.3;
// 계략 성공률: 지력 차이 + 마법
const ploy = (m, foe) => Math.max(0, (m.int - foe.int) / 200 + (m.skills.has('마법') ? 0.15 : 0));

// 입력: { atk, atkTrain, def, defTrain, terrain, wall, atkMods, defMods, atkMorale, defMorale }
// 출력: { win, atk, def, wall, atkLoss, defLoss, ploys, rounds: [{ a, d, pa, pd }] } (rounds는 전투 연출용)
export function resolveBattle(b) {
  let a = b.atk, d = b.def, wall = b.wall;
  const mA = b.atkMods || NONE, mD = b.defMods || NONE;
  // 사기 보정 (사우론의 그림자)
  const qA = quality(b.atkTrain, mA, mD) * (b.atkMorale || 1), qD = quality(b.defTrain, mD, mA) * (b.defMorale || 1);
  const pA = power(mA, b.terrain), pD = power(mD, b.terrain);
  const ploys = [], rounds = [];
  for (let r = 0; r < ROUNDS && a > 0 && d > 0; r++) {
    const mult = defenseMult(b.terrain, wall, mD);
    let dLoss = a * qA * pA * DMG * rnd() / mult;
    let aLoss = d * qD * pD * DMG * rnd();
    if (r === 0 && mA.skills.has('궁술')) dLoss *= 1.25;
    if (r === 0 && mD.skills.has('궁술')) aLoss *= 1.25;
    const pa = Math.random() < ploy(mA, mD), pd = Math.random() < ploy(mD, mA);
    if (pa) { dLoss *= 1.5; ploys.push('atk'); }
    if (pd) { aLoss *= 1.5; ploys.push('def'); }
    if (mA.skills.has('치유')) aLoss *= 0.85;
    if (mD.skills.has('치유')) dLoss *= 0.85;
    d = Math.max(0, d - Math.round(dLoss));
    a = Math.max(0, a - Math.round(aLoss));
    wall = Math.max(0, Math.round(wall - a / 1000 * WALL_DMG));
    rounds.push({ a, d, pa, pd });
  }
  let win;
  if (d <= 0) win = true;
  else if (a <= 0) win = false;
  else win = (a * qA * pA) / (d * qD * pD * defenseMult(b.terrain, wall, mD)) >= ROUT_RATIO;
  return { win, atk: a, def: d, wall, atkLoss: b.atk - a, defLoss: b.def - d, ploys, rounds };
}

// 승률 추정 (출진 화면 표시용)
export function estimateWin(b, n = 200) {
  let w = 0;
  for (let i = 0; i < n; i++) if (resolveBattle(b).win) w++;
  return w / n;
}
