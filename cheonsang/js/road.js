// 길 위의 사건: 이동 중 드물게 일어나는 선택형 사건 (DOM 없음)
// rollRoad(s)가 사건을 고르고, 화면이 선택지를 보여 준 뒤 choose(s, ev, i)로 결과를 얻는다.
// 결과: { text, fight?: 적 목록, title?, after?(s, win) → 글 }
import { GOODS, CITIES, toOldLv } from './data.js';
import { partyUnits, unitStats, avgLevel, cargoCount, cartCap, log, regionFoes } from './engine.js';

export const ROAD_CHANCE = 0.15;   // 사건이 없던 날 하루마다 이 확률, 한 번 길에 한 번까지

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

export function rollRoad(s) {
  const t = s.player.travel;
  if (!t || t.ev || t.left <= 0 || Math.random() >= ROAD_CHANCE) return null;
  const pool = (t.sea ? SEA : LAND).filter(e => !e.ok || e.ok(s));
  const ev = pick(pool);
  t.ev = ev.id;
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
