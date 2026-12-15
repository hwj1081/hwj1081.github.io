// 길 위의 사건: 이동 중 드물게 일어나는 선택형 사건 (DOM 없음)
// rollRoad(s)가 사건을 고르고, 화면이 선택지를 보여 준 뒤 choose(s, ev, i)로 결과를 얻는다.
// 결과: { text, fight?: 적 목록, title?, after?(s, win) → 글 }
import { GOODS, CITIES, toOldLv } from './data.js';
import { partyUnits, unitStats, avgLevel, cargoCount, cartCap, log, regionFoes, buyRumor, unitName } from './engine.js';

export const ROAD_CHANCE = 0.2;    // 사건이 없던 날 하루마다 이 확률. 한 길에 한 번, 닷새 넘는 길은 두 번까지 (v0.21)

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const lvl = s => Math.max(1, toOldLv(avgLevel(s)));   // 보상은 옛 눈금 기준
const big = s => Math.min(5, s.party.length + 1);
const room = s => Math.max(0, cartCap(s) - cargoCount(s));
const addCargo = (s, g, q, cost) => {
  const it = s.player.cargo[g] || (s.player.cargo[g] = { q: 0, cost: 0 });
  it.cost = Math.round((it.cost * it.q + cost * q) / (it.q + q)); it.q += q;
};
const healAll = (s, frac) => { for (const u of partyUnits(s)) { const m = unitStats(s, u).hp; u.hp = Math.min(m, u.hp + Math.round(m * frac)); } };
const merit = (s, n) => { const f = CITIES[s.player.travel?.to || s.player.city].owner; s.player.merit[f] = (s.player.merit[f] || 0) + n; return f; };
const toll = s => Math.max(200, Math.round(s.player.gold * 0.06 / 10) * 10);
const won = n => `${Math.round(n).toLocaleString()}냥`;

const LAND = [
  {
    id: 'peddler', title: '떠돌이 행상',
    text: s => { const g = s._roadGood; return `등짐을 진 행상이 말을 건다. "${GOODS[g].name}, 싸게 넘기리다. 개당 ${won(s._roadPrice)}!"`; },
    prep: s => { const g = pick(Object.keys(GOODS).filter(x => GOODS[x].base >= 60)); s._roadGood = g; s._roadPrice = Math.max(1, Math.round(GOODS[g].base * 0.7)); },
    choices: [
      { label: s => `10개 산다 (${won(s._roadPrice * 10)})`, ok: s => room(s) >= 10 && s.player.gold >= s._roadPrice * 10,
        run: s => { s.player.gold -= s._roadPrice * 10; addCargo(s, s._roadGood, 10, s._roadPrice); return { text: `${GOODS[s._roadGood].name} 10개를 싸게 샀다.` }; } },
      { label: () => '지나친다', run: () => ({ text: '행상은 아쉬운 얼굴로 다음 마을로 갔다.' }) },
    ],
  },
  {
    id: 'wounded', title: '다친 나그네',
    text: () => '길가에 다리를 다친 나그네가 쓰러져 있다. 관아에 급한 소식을 전하러 가던 길이라 한다.',
    choices: [
      { label: () => '약값을 대고 돌본다 (200냥)', ok: s => s.player.gold >= 200,
        run: s => { s.player.gold -= 200; const f = merit(s, 15); return { text: `나그네가 고마워하며 관아에 내 이름을 전하겠다고 했다. (공적 +15)` }; } },
      { label: () => '갈 길이 바쁘다', run: () => ({ text: '뒤를 돌아보지 않고 길을 재촉했다.' }) },
    ],
  },
  {
    id: 'wheel', title: '부러진 바퀴',
    text: () => '돌부리에 걸려 수레바퀴 살이 부러졌다.',
    choices: [
      { label: () => '근처 마을 목수를 부른다 (300냥)', ok: s => s.player.gold >= 300,
        run: s => { s.player.gold -= 300; return { text: '목수가 금세 바퀴를 고쳐 주었다.' }; } },
      { label: () => '직접 고친다 (하루 늦어짐)', run: s => { s.player.travel.left++; return { text: '하루 꼬박 걸려 바퀴를 고쳤다.' }; } },
    ],
  },
  {
    id: 'tollgate', title: '도적의 통행세',
    text: s => `산길 어귀에 목책이 서 있다. 도적 두목이 외친다. "지나가려면 ${won(toll(s))} 내놔라!"`,
    choices: [
      { label: s => `통행세를 낸다 (${won(toll(s))})`, ok: s => s.player.gold >= toll(s),
        run: s => { const t = toll(s); s.player.gold -= t; return { text: `${won(t)}을 내고 무사히 지나갔다.` }; } },
      { label: () => '싸워서 뚫는다',
        run: s => ({ text: '칼을 뽑았다!', title: '도적 소굴', fight: regionFoes(s, 'thief', big(s), 1),
          after: (s, win) => { if (!win) return '목책을 넘지 못하고 물러났다.'; const g = 600 + lvl(s) * 60; s.player.gold += g; return `소굴에 숨겨 둔 ${won(g)}도 챙겼다.`; } }) },
    ],
  },
  {
    id: 'shortcut', title: '갈림길',
    text: () => '나무꾼이 알려 준 산길로 가면 하루를 줄일 수 있다. 다만 짐승이 자주 나온다고 한다.',
    ok: s => s.player.travel.left >= 2,
    choices: [
      { label: () => '산길로 간다 (하루 단축)',
        run: s => { s.player.travel.left--; if (Math.random() < 0.45) return { text: '수풀에서 짐승들이 뛰쳐나왔다!', title: '산길의 짐승', fight: regionFoes(s, 'beast', ri(2, 3), 0) }; return { text: '산길을 무사히 넘어 하루를 벌었다.' }; } },
      { label: () => '큰길로 간다', run: () => ({ text: '안전한 큰길을 따라갔다.' }) },
    ],
  },
  {
    id: 'shrine', title: '산신각',
    text: () => '고갯마루에 작은 산신각이 있다. 향이 아직 타고 있다.',
    choices: [
      { label: () => '제물을 올린다 (100냥)', ok: s => s.player.gold >= 100,
        run: s => { s.player.gold -= 100; healAll(s, 1); return { text: '마음이 맑아지고 일행의 몸이 가뿐해졌다. (일행 체력 회복)' }; } },
      { label: () => '절만 하고 지나간다', run: s => { healAll(s, 0.2); return { text: '잠시 쉬어 숨을 돌렸다.' }; } },
    ],
  },
  {
    id: 'yokai', title: '도깨비불',
    text: () => '밤길에 푸른 불이 떠다닌다. 잡귀들이 모인 곳에는 영석이 떨어져 있곤 하다.',
    choices: [
      { label: () => '쫓아가 본다',
        run: s => ({ text: '불빛을 따라가자 요괴들이 나타났다!', title: '요괴 소굴', fight: regionFoes(s, 'yokai', ri(2, 3), 0),
          after: (s, win) => { if (!win) return ''; s.player.mats.spirit = (s.player.mats.spirit || 0) + 1; return '요괴가 흩어진 자리에서 영석 1개를 주웠다.'; } }) },
      { label: () => '모른 척한다', run: () => ({ text: '불빛을 등지고 걸음을 서둘렀다.' }) },
    ],
  },
  {
    id: 'grave', title: '도굴꾼',
    text: () => '옛 무덤가에서 삽 소리가 난다. 도굴꾼들이 부장품을 자루에 담고 있다.',
    choices: [
      { label: () => '쫓아낸다',
        run: s => ({ text: '"보았으니 살려 둘 수 없지!" 도굴꾼들이 연장을 들었다.', title: '도굴꾼', fight: regionFoes(s, 'thief', Math.min(4, s.party.length + 1), 0),
          after: (s, win) => { if (!win) return ''; merit(s, 15); const g = 400 + lvl(s) * 50; s.player.gold += g; return `되찾은 부장품을 관아에 넘기고 사례금 ${won(g)}을 받았다. (공적 +15)`; } }) },
      { label: () => '못 본 척한다', run: () => ({ text: '괜한 일에 끼어들지 않기로 했다.' }) },
    ],
  },
  {
    id: 'bearden', title: '짐승 굴',
    text: () => '바위 굴 앞에 커다란 짐승 발자국이 어지럽다. 굴 안쪽에 누군가 숨겨 둔 보따리가 보인다.',
    choices: [
      { label: () => '굴로 들어간다',
        run: s => ({ text: '굴의 주인이 으르렁거리며 일어섰다!', title: '짐승 굴', fight: regionFoes(s, 'beast', ri(2, 3), 1),
          after: (s, win) => { if (!win) return ''; s.player.mats.iron = (s.player.mats.iron || 0) + 2; const g = 300 + lvl(s) * 40; s.player.gold += g; return `보따리에서 ${won(g)}을 찾고, 쇠가죽 2장도 얻었다.`; } }) },
      { label: () => '돌아간다', run: () => ({ text: '발자국을 피해 멀찍이 돌아갔다.' }) },
    ],
  },
];

// v0.21 새 사건: 길을 줄이는 선택, 길 위의 장사, 소식
LAND.push(
  {
    id: 'convoy', title: '큰 상단 행렬',
    text: () => '노새 수십 마리를 끄는 큰 상단이 같은 길을 간다. 길잡이가 "삯을 내면 지름길로 함께 가자"고 한다.',
    ok: s => s.player.travel.left >= 2,
    choices: [
      { label: () => '삯을 내고 따라간다 (150냥, 하루 단축)', ok: s => s.player.gold >= 150,
        run: s => { s.player.gold -= 150; s.player.travel.left--; return { text: '길잡이를 따라 샛길로 빠져 하루를 벌었다. 덩치 큰 행렬이라 도적도 얼씬 못 했다.' }; } },
      { label: () => '우리 걸음대로 간다', run: () => ({ text: '행렬은 먼지를 일으키며 앞서 나갔다.' }) },
    ],
  },
  {
    id: 'posthorse', title: '역참',
    text: s => `역참에 빠른 말이 남아 있다. 역졸이 웃돈을 주면 짐째 실어 나르겠다고 한다. (${won(postFee(s))})`,
    ok: s => s.player.travel.left >= 3,
    choices: [
      { label: s => `말을 빌린다 (${won(postFee(s))}, 이틀 단축)`, ok: s => s.player.gold >= postFee(s),
        run: s => { s.player.gold -= postFee(s); s.player.travel.left -= 2; return { text: '역마를 갈아타며 내달려 이틀을 줄였다.' }; } },
      { label: () => '그냥 걷는다', run: () => ({ text: '역참 우물에서 물만 한 바가지 얻어 마셨다.' }) },
    ],
  },
  {
    id: 'marketday', title: '고을 장날',
    text: s => { const g = s._roadGood; return `지나는 고을에 장이 섰다. 장꾼이 수레의 ${GOODS[g].name}을 보고 "개당 ${won(s._roadPrice)}에 사겠소" 한다.`; },
    ok: s => Object.keys(s.player.cargo).some(g => s.player.cargo[g].q > 0),
    prep: s => { const gs = Object.keys(s.player.cargo).filter(g => s.player.cargo[g].q > 0); const g = gs.reduce((a, b) => GOODS[b].base > GOODS[a].base ? b : a); s._roadGood = g;
      s._roadPrice = Math.round(Math.max(GOODS[g].base * 1.15, s.player.cargo[g].cost * 1.12)); },
    choices: [
      { label: s => `${Math.min(10, s.player.cargo[s._roadGood].q)}개 판다 (${won(s._roadPrice * Math.min(10, s.player.cargo[s._roadGood].q))})`,
        run: s => { const it = s.player.cargo[s._roadGood], q = Math.min(10, it.q); it.q -= q; if (!it.q) delete s.player.cargo[s._roadGood]; s.player.gold += s._roadPrice * q;
          return { text: `장꾼에게 ${q}개를 넘기고 ${won(s._roadPrice * q)}을 받았다.` }; } },
      { label: () => '도착해서 판다', run: () => ({ text: '장 구경만 하고 지나갔다.' }) },
    ],
  },
  {
    id: 'informant', title: '객주 소식꾼',
    text: () => '주막 마루에 앉은 소식꾼이 귓속말을 건넨다. "요즘 장삿길에 큰 소문이 있는데, 술 한 상만 내시구려."',
    choices: [
      { label: () => '술상을 낸다 (80냥)', ok: s => s.player.gold >= 80,
        run: s => { s.player.gold -= 80; const r = buyRumor(s, true); return { text: `소식꾼: "${r.text}"` }; } },
      { label: () => '됐소', run: () => ({ text: '소식꾼은 다른 손님을 찾아 자리를 옮겼다.' }) },
    ],
  },
  {
    id: 'flood', title: '불어난 강',
    text: () => '밤새 비가 와 강물이 불었다. 사공이 "웃돈을 주면 지금 건네 드리리다, 짐이 젖을 수는 있소" 한다.',
    choices: [
      { label: () => '물이 빠질 때까지 기다린다 (하루 늦어짐)', run: s => { s.player.travel.left++; return { text: '하루를 강가에서 쉬었다. 일행이 푹 쉬었다.' + (healAll(s, 0.3), '') }; } },
      { label: () => '웃돈을 주고 건넌다 (120냥)', ok: s => s.player.gold >= 120,
        run: s => { s.player.gold -= 120; const gs = Object.keys(s.player.cargo).filter(g => s.player.cargo[g].q > 0);
          if (gs.length && Math.random() < 0.35) { const g = pick(gs), it = s.player.cargo[g], q = Math.max(1, Math.round(it.q * 0.15)); it.q -= q; if (!it.q) delete s.player.cargo[g]; return { text: `건너다 배가 기우뚱해 ${GOODS[g].name} ${q}개가 떠내려갔다.` }; }
          return { text: '사공이 솜씨 좋게 물살을 타 무사히 건넜다.' }; } },
    ],
  },
  {
    id: 'deserters', title: '탈영병',
    text: () => '굶주린 탈영병 몇이 길을 막고 "먹을 것만 주면 해치지 않겠다"고 한다.',
    choices: [
      { label: () => '양식을 나눠 준다 (200냥)', ok: s => s.player.gold >= 200,
        run: s => { s.player.gold -= 200; merit(s, 10); return { text: '탈영병들은 고개를 숙이고 고향으로 돌아가겠다고 했다. 소문이 관아에 닿았다. (공적 +10)' }; } },
      { label: () => '물리친다',
        run: s => ({ text: '"그럼 가진 걸 다 내놓아라!"', title: '탈영병', fight: regionFoes(s, 'thief', Math.min(4, s.party.length), 0, undefined, ['renegade']),
          after: (s, win) => win ? (s.player.mats.iron = (s.player.mats.iron || 0) + 2, '버리고 간 갑옷에서 쇠가죽 2장을 벗겨 냈다.') : '' }) },
    ],
  },
  {
    id: 'monk', title: '탁발승',
    text: () => '고갯길에서 탁발승이 목탁을 두드린다. "시주하시면 길이 편안하리다."',
    choices: [
      { label: () => '시주한다 (50냥)', ok: s => s.player.gold >= 50,
        run: s => { s.player.gold -= 50; healAll(s, 0.5); const u = partyUnits(s)[0]; return { text: `스님이 ${u ? unitName(s, u) : '일행'}의 어깨를 두드리며 염불을 외웠다. 몸이 한결 가볍다. (일행 체력 회복)` }; } },
      { label: () => '합장만 한다', run: () => ({ text: '스님은 웃으며 길을 비켜 주었다.' }) },
    ],
  },
);
const postFee = s => Math.max(200, Math.round(avgLevel(s) * 12 / 10) * 10 + 150);

const SEA = [
  {
    id: 'crate', title: '떠다니는 상자',
    text: () => '파도 사이로 나무 상자 하나가 떠다닌다. 난파선에서 흘러나온 듯하다.',
    choices: [
      { label: () => '건져 올린다',
        run: s => {
          if (Math.random() < 0.35) { const g = 300 + ri(0, 10) * 60; s.player.gold += g; return { text: `상자 안에 엽전 꾸러미가 있었다. ${won(g)}!` }; }
          const g = pick(Object.keys(GOODS)), q = Math.min(room(s), ri(4, 10));
          if (!q) return { text: '물건이 들어 있었지만 실을 자리가 없어 도로 띄워 보냈다.' };
          addCargo(s, g, q, 0); return { text: `상자 안에 ${GOODS[g].name} ${q}개가 멀쩡히 들어 있었다.` };
        } },
      { label: () => '그냥 둔다', run: () => ({ text: '상자는 물결을 따라 멀어졌다.' }) },
    ],
  },
  {
    id: 'pirates', title: '해적선',
    text: s => `검은 돛을 단 배가 다가온다. 해적들이 갈고리를 흔들며 ${won(toll(s))}을 요구한다.`,
    choices: [
      { label: s => `돈을 던져 준다 (${won(toll(s))})`, ok: s => s.player.gold >= toll(s),
        run: s => { const t = toll(s); s.player.gold -= t; return { text: '해적선이 돛을 돌려 사라졌다.' }; } },
      { label: () => '맞서 싸운다',
        run: s => ({ text: '해적들이 배에 뛰어올랐다!', title: '해적 습격', fight: regionFoes(s, 'thief', big(s), 1, true),
          after: (s, win) => { if (!win) return ''; const f = merit(s, 20); const g = 800 + lvl(s) * 80; s.player.gold += g; return `해적을 물리쳐 ${won(g)}을 얻고 이름이 났다. (공적 +20)`; } }) },
    ],
  },
  {
    id: 'whale', title: '고래 떼',
    text: () => '배 옆으로 고래 떼가 물을 뿜으며 지나간다. 사공이 순풍이 불 징조라며 웃는다.',
    choices: [
      { label: () => '돛을 활짝 편다', run: s => { if (s.player.travel.left >= 2) { s.player.travel.left--; return { text: '바람을 타고 하루 일찍 닿게 되었다.' }; } return { text: '배가 바람을 타고 시원하게 나아갔다.' }; } },
    ],
  },
  {
    id: 'ghostship', title: '유령선',
    text: () => '안개 속에서 돛이 찢어진 배가 소리 없이 다가온다. 갑판에서 희미한 곡소리가 들린다.',
    choices: [
      { label: () => '올라가 본다',
        run: s => ({ text: '물에 젖은 망령들이 갑판에서 일어섰다!', title: '유령선', fight: regionFoes(s, 'yokai', Math.min(4, s.party.length + 1), 1, true),
          after: (s, win) => { if (!win) return ''; s.player.mats.spirit = (s.player.mats.spirit || 0) + 2; const g = 500 + lvl(s) * 60; s.player.gold += g; return `망령이 흩어진 선실에서 ${won(g)}과 영석 2개를 찾았다.`; } }) },
      { label: () => '멀리 돌아간다 (하루 늦어짐)', run: s => { s.player.travel.left++; return { text: '배를 크게 돌려 안개를 피했다.' }; } },
    ],
  },
  {
    id: 'castaway', title: '표류자',
    text: () => '부서진 널빤지에 매달린 사람들이 손을 흔든다.',
    choices: [
      { label: () => '배를 돌려 구한다 (하루 늦어짐)',
        run: s => { s.player.travel.left++; merit(s, 25); return { text: '표류자들은 관아의 수군이었다. 도착하면 관청에 공을 알리겠다고 한다. (공적 +25)' }; } },
      { label: () => '갈 길을 간다', run: () => ({ text: '눈을 질끈 감고 키를 잡았다.' }) },
    ],
  },
];

SEA.push(
  {
    id: 'monsoon', title: '계절풍',
    text: () => '등 뒤에서 센 바람이 분다. 사공들이 노를 더 저으면 하루를 벌 수 있다며 품삯을 청한다.',
    ok: s => s.player.travel.left >= 2,
    choices: [
      { label: () => '품삯을 준다 (180냥, 하루 단축)', ok: s => s.player.gold >= 180, run: s => { s.player.gold -= 180; s.player.travel.left--; return { text: '사공들이 신나게 노를 저어 하루 일찍 닿게 되었다.' }; } },
      { label: () => '바람에 맡긴다', run: () => ({ text: '돛만으로도 배는 순조롭게 나아갔다.' }) },
    ],
  },
  {
    id: 'seamarket', title: '바다 위 장터',
    text: s => `작은 배들이 모여 물건을 사고판다. ${GOODS[s._roadGood].name}을 개당 ${won(s._roadPrice)}에 판다는 배가 있다.`,
    prep: s => { const g = pick(Object.keys(GOODS).filter(x => GOODS[x].base >= 40)); s._roadGood = g; s._roadPrice = Math.max(1, Math.round(GOODS[g].base * 0.75)); },
    choices: [
      { label: s => `10개 산다 (${won(s._roadPrice * 10)})`, ok: s => room(s) >= 10 && s.player.gold >= s._roadPrice * 10,
        run: s => { s.player.gold -= s._roadPrice * 10; addCargo(s, s._roadGood, 10, s._roadPrice); return { text: `${GOODS[s._roadGood].name} 10개를 실었다.` }; } },
      { label: () => '지나간다', run: () => ({ text: '장터 배들이 뒤로 멀어졌다.' }) },
    ],
  },
  {
    id: 'reef', title: '암초 지대',
    text: () => '물길이 좁아지고 바위가 이빨처럼 솟아 있다. 바깥으로 돌면 하루가 더 걸린다.',
    choices: [
      { label: () => '바깥으로 돈다 (하루 늦어짐)', run: s => { s.player.travel.left++; return { text: '돌아가는 길이었지만 배는 무사했다.' }; } },
      { label: () => '사이로 빠져나간다',
        run: s => { if (Math.random() < 0.3) { const l = Math.min(s.player.gold, Math.round(s.player.gold * 0.04 / 10) * 10 + 100); s.player.gold -= l; return { text: `배 밑이 긁혀 수리비로 ${won(l)}이 들었다.` }; } return { text: '사공의 솜씨로 바위 사이를 미끄러지듯 빠져나갔다.' }; } },
    ],
  },
);

export function rollRoad(s) {
  const t = s.player.travel;
  const cap = t?.total >= 5 ? 2 : 1, n = t?.evs || (t?.ev ? 1 : 0);
  if (!t || n >= cap || t.left <= 0 || Math.random() >= ROAD_CHANCE) return null;
  const seen = t.seen || [];
  const pool = (t.sea ? SEA : LAND).filter(e => !seen.includes(e.id) && (!e.ok || e.ok(s)));
  if (!pool.length) return null;
  const ev = pick(pool);
  t.ev = ev.id; t.evs = n + 1; t.seen = [...seen, ev.id];
  ev.prep?.(s);
  return ev;
}

export const eventById = id => [...LAND, ...SEA].find(e => e.id === id);

export function view(s, ev) {
  return { title: ev.title, text: ev.text(s), choices: ev.choices.map((c, i) => ({ i, label: c.label(s), ok: !c.ok || c.ok(s) })) };
}

export function choose(s, ev, i) {
  const c = ev.choices[i];
  if (!c || (c.ok && !c.ok(s))) return { text: '그렇게 할 수 없다.' };
  const r = c.run(s);
  delete s._roadGood; delete s._roadPrice;
  if (r.text) log(s, `[${ev.title}] ${r.text}`);
  return r;
}
