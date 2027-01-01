// 화면과 조작
import {
  FACTIONS, CITIES, ROUTES, GOODS, PRICE_MULT, WAR_BOOM, MONOPOLY, UNITS, SKILLS, CLASS, RARITY, PROMOTE, UNSEAL_COST, UNSEAL_SPIRIT,
  HUNTS, HUNT_STAGES, JOBS, PERKS, RIVALS, ACHIEVEMENTS, RANK_MERIT, RANK_REQ, DIFF, ASCEND, ASCEND_FORM, LEGEND, LEGEND_FORM, TRIALS, MATS, BONDS, NATION_BOND, WANDERERS, EX_TIDS,
  ENEMIES, FOE_FAMS, AB_NAMES, MAP_BOX, MAP_LABELS, perkText, perkValue, MYTH,
} from './data.js';
import * as E from './engine.js';
import { portrait, cityArt, unitArtKey, factionColor, hasTierArt } from './art.js';
import { runBattle, BV_HOOK, itemsHtml } from './battleview.js';
import * as GR from './grade.js';
import { sfx, jackpot, isMuted, setMuted, coinShower, bigText, levelUpFx, rankUpFx, achFx, rainAmb } from './fx.js';
import { $, esc, won, toast, modal, openSheet, closeSheet, backPress, whenFree, hanjaFont, askQty } from './kit.js';
import { watchLeave, connectCloud } from './storage.js';
import * as XT from './extra.js';
import * as LV from './lateview.js';
import * as XP from './exploreview.js';
import * as EG from './egg.js';
import * as QU from './quest.js';
import * as SEA from './season.js';
import * as XV from './visual.js';
import * as RD from './road.js';
import { cityArtUrl } from './art.js';
import { traitOf, defaultRow, previewFoe } from './battle.js';
import { ROLE_STAT, STAT_FMT, SUB_NAME, weaponName } from './gear.js';
import * as SM from './smith.js';
import { itemIcon, gradeName } from './itemart.js';
import * as ON from './online.js';
import { TEST, ERA } from './env.js';
import * as ST from './story.js';
import { sceneArt, ROAD_SCENE } from './scenes.js';
import { SKILL_USE, TRAITS, ROLE_TRAIT, ROLES, ROLE_ORDER, roleOf, formationsOf, FORMATIONS, TRAIT_LEVEL, AWAKEN, v1Lv, MAX_LEVEL, shiftLv, PROMOTE_NAME, HERO_BASE_NAME } from './data.js';
import { play as music, bgmOn, setBgm } from './music.js';
import { estateValue } from './late.js';
import { gradeOf } from './items.js';
import { itemName } from './items.js';
import { GRADES } from './items.js';
import { toOldLv } from './data.js';
import { BOX } from './items.js';
import { taleFor } from './quest.js';
// ── gainfx.js를 합침 (아티팩트 파일 수 줄이기, 2026-12-31) ──
const GF = (() => {
// v0.37 장수 획득 연출: 먹 카드가 떨어져 뒤집히며 장수가 나타난다. 등급이 높을수록 크게.
// 엔진의 addUnit이 E.GAINED에 쌓으면, 화면을 그린 뒤 하나씩 보여 준다 (전투 중이면 끝난 뒤에).

const ROLE_LINE = {
  grd: ['내 방패 뒤로 오시오. 아무도 지나가지 못하오.', '상단의 짐은 내가 지키겠소.'],
  asl: ['앞장서겠소. 길은 내가 뚫지.', '칼이 녹슬던 참이었소. 잘 만났소.'],
  sht: ['백 걸음 밖이라도 놓치지 않소.', '멀리서 지켜보겠소. 화살은 넉넉하오.'],
  med: ['다치면 내게 오시오. 살려 보내리다.', '약상자는 늘 채워 두겠소.'],
  tac: ['싸움은 머리로 이기는 법이오.', '내 꾀를 빌려 드리지. 값은 나중에.'],
};
const RCLS = ['hero', 'c1', 'c2', 'c3', 'c4'];
const pick = a => a[Math.floor(Math.random() * a.length)];

let busy = false;
function pump(getS, onDone) {
  if (busy || !E.GAINED.length) return;
  busy = true;
  const next = async () => {
    // 전투 화면이 떠 있으면 끝날 때까지 기다린다
    if (!$('#battle')?.hidden) { setTimeout(next, 400); return; }
    const S = getS(), uid = E.GAINED.shift();
    const u = S?.units.find(x => x.uid === uid);
    if (u) await show(S, u, onDone);
    if (E.GAINED.length) setTimeout(next, 150); else busy = false;
  };
  setTimeout(next, 250);
}

function show(S, u, onDone) {
  return new Promise(res => {
    const T = UNITS[u.tid] || {}, r = Math.max(1, Math.min(4, T.rarity || 1)), role = roleOf(T);
    const name = E.unitName(S, u), nat = FACTIONS[T.nation]?.name || '';
    const q = (taleFor(u.tid) || '').match(/["“]([^"”]{4,40})["”]/);   // 사연 첫머리의 말을 대사로
    const line = T.line || q?.[1] || (T.hero || r >= 4 ? `${name}, 오늘부터 그대의 상단과 함께하겠소.` : pick(ROLE_LINE[role] || ROLE_LINE.asl));
    const inParty = S.party.includes(u.uid), room = S.party.length < E.partyCap(S);
    const w = document.createElement('div');
    w.className = `gainfx r${r}`;
    w.innerHTML = `<div class="gf-rays"></div>
      <div class="gf-card"><div class="gf-in">
        <div class="gf-back"><b>得</b></div>
        <div class="gf-front">${portrait(unitArtKey(S, u.tid, E.artTier(u)), T)}
          <div class="gf-tag">${esc(RARITY[r] || '')}${'★'.repeat(r)}</div></div>
      </div></div>
      <div class="gf-info">
        <div class="gf-head">새 장수 합류</div>
        <div class="gf-name">${esc(name)} <small>Lv${Math.round(u.lv)}</small></div>
        <div class="gf-sub">${ROLES[role] ? `<span class="gf-role">${esc(ROLES[role].icon)} ${esc(ROLES[role].name)}</span>` : ''}${nat ? `<span>${esc(nat)}</span>` : ''}</div>
        <div class="gf-line">「${esc(line)}」</div>
        <div class="gf-btns">${inParty ? '<span class="gf-ok">출전 파티에 들어갔다</span>'
          : room ? '<button class="pri" data-gf="party">출전 파티에 넣기</button>' : `<span class="dim2">출전 파티가 가득 찼다 (일행 탭에서 바꾸기)</span>`}</div>
        <div class="gf-tap">화면을 누르면 닫힌다</div>
      </div>`;
    document.body.appendChild(w);
    // 소리와 등급별 효과
    try { sfx.gong(); } catch (e) { /* */ }
    setTimeout(() => { w.classList.add('gf-on'); try { r >= 3 ? sfx.levelup() : sfx.win(); } catch (e) { /* */ }
      if (r >= 3) { w.classList.add('gf-shake'); coinShower(r >= 4 ? 40 : 22); } }, r >= 3 ? 900 : 550);
    const close = () => { w.classList.add('gf-out'); setTimeout(() => { w.remove(); res(); }, 260); };
    let ready = false; setTimeout(() => { ready = true; }, r >= 3 ? 1300 : 800);   // 뒤집히기 전 실수로 닫히지 않게
    w.addEventListener('click', ev => {
      const b = ev.target.closest('[data-gf=party]');
      if (b) {
        ev.stopPropagation();
        if (!S.party.includes(u.uid) && S.party.length < E.partyCap(S)) { S.party.push(u.uid); E.fixRows(S); E.save(S); onDone?.(); }
        b.outerHTML = '<span class="gf-ok">출전 파티에 들어갔다</span>';
        return;
      }
      if (ready) close();
    });
  });
}
return { pump };
})();
// ── daily.js를 합침 (아티팩트 파일 수 줄이기, 2026-12-31) ──
const DLY = (() => {
// 출석 도장: 실제 날짜로 하루 한 번. 7일을 한 바퀴로 보상이 커진다. 새 시대: 하루를 걸러도 처음으로 돌아가지 않고 멈췄던 자리에서 이어 간다.
// 돈은 주인공 레벨에 맞춰 커진다 (초반에도 후반에도 '하루 장사 반나절' 정도).

const today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);   // 한국 날짜 (00:00에 바뀜)
const dayNum = d => Math.floor(new Date(d + 'T00:00:00').getTime() / 86400000);
const DAILY = [
  { k: 1 }, { k: 1, spirit: 1 }, { k: 1.5 }, { k: 1.5, spirit: 2, box: 1 }, { k: 2 }, { k: 2, spirit: 2 }, { k: 3, spirit: 3, star: 1, box: 2 },
];
const heroLv = s => s.units.find(E.isHero)?.lv || 1, heroOld = s => toOldLv(heroLv(s));
const DRAGON_LV = 160;
const dailyGold = (s, i) => Math.round((500 + heroOld(s) * 60) * DAILY[i].k / 10) * 10;
function dailyState(s) {
  const D = s.daily || { last: '', streak: 0 };
  const t = today();
  if (D.last === t) return { done: true, i: (D.streak - 1) % 7, streak: D.streak };
  const streak = D.last ? D.streak + 1 : 1;   // 거른 날은 그냥 쉬어 가고, 다음 칸에서 이어 간다
  return { done: false, i: (streak - 1) % 7, streak };
}
// 받기. 받았으면 보상 글, 이미 받았으면 null
function claimDaily(s) {
  const st = dailyState(s);
  if (st.done) return null;
  const R = DAILY[st.i], g = dailyGold(s, st.i);
  s.player.gold += g;
  if (R.spirit) s.player.mats.spirit = (s.player.mats.spirit || 0) + R.spirit;
  if (R.star) s.player.mats.star = (s.player.mats.star || 0) + R.star;
  const dragon = st.i === 6 && heroLv(s) >= DRAGON_LV ? 1 : 0;   // 신화 무렵부터 7일째에 용린 하나
  if (dragon) s.player.mats.dragon = (s.player.mats.dragon || 0) + 1;
  const out = {};
  if (R.box) E.openBox(s, R.box, out, { src: `출석 ${BOX[R.box].name}` });
  s.daily = { last: today(), streak: st.streak };
  if (st.streak >= 7) E.unlock?.(s, 'daily7');
  return { streak: st.streak, i: st.i, items: out.items, text: `${won(g)}${R.spirit ? ` · 영석 ${R.spirit}` : ''}${R.star ? ` · 천외운철 ${R.star}` : ''}${dragon ? ' · 용린 1' : ''}` };
}
function dailyHtml(s, got) {
  const st = dailyState(s);
  const cells = DAILY.map((R, i) => {
    const on = i === st.i, past = i < st.i || (st.done && i === st.i);
    return `<div class="dd ${on ? 'on' : ''} ${past ? 'got' : ''}"><b>${i + 1}일</b><span>${won(dailyGold(s, i))}</span>${R.spirit ? `<span>영석 ${R.spirit}</span>` : ''}${R.star ? `<span>천외운철 ${R.star}</span>` : ''}${R.box ? `<span>${BOX[R.box].name}</span>` : ''}${past ? '<i>✓</i>' : ''}</div>`;
  }).join('');
  return `<h3>출석 도장 · 모두 ${st.streak}일</h3>
    ${got ? `<p>오늘 보상: <b class="gold">${got.text}</b></p>${itemsHtml(got.items)}` : ''}
    <div class="dgrid">${cells}</div>
    <p class="dim2">하루에 한 번(실제 날짜), 이어서 들어오면 보상이 커진다. 하루를 걸러도 처음으로 돌아가지 않고 다음 칸에서 이어 간다. 4일째엔 나무 상자, 7일째엔 천외운철과 쇠 상자${heroLv(s) >= DRAGON_LV ? ', 용린 하나' : ` (주인공 Lv${DRAGON_LV}부터 용린 하나 더)`}.</p>`;
}
return { DAILY, DRAGON_LV, dailyGold, dailyState, claimDaily, dailyHtml };
})();
const { claimDaily, dailyHtml } = DLY;
// ── retro.js를 합침 (아티팩트 파일 수 줄이기, 2026-12-31) ──
const RT = (() => {
// 한 주 회고 (새 시대): 월요일 00:00(한국)이 지나고 처음 들어오면 지난주를 한 장으로 돌아본다.
// 저장: s.wk = 이번 주 시작 때 센 값 { k, a 자산, lv 주인공 레벨, w 이긴 수, best 가장 좋은 장비 }, s.retro = 보여 줄 지난주 회고

const KST = 9 * 3600e3, DAY = 86400e3;
const weekKeyOf = (t = Date.now()) => 'w' + Math.floor((Math.floor((t + KST) / DAY) + 3) / 7);   // online.js weekKey와 같은 눈금
const heroLv = s => Math.round(s.units.find(E.isHero)?.lv || 1);
const wins = s => s.storyEv?.win || 0;
const snap = (s, k) => ({ k, a: Math.round(E.assets(s)), v: estateValue(s), lv: heroLv(s), w: wins(s), best: null });

// 화면을 열 때마다 부른다. 주가 바뀌었으면 회고를 만들고 새 주를 센다
function weekTick(s, now = Date.now()) {
  const k = weekKeyOf(now);
  if (!s.wk) { s.wk = snap(s, k); return false; }
  if (s.wk.k === k) return false;
  const W = s.wk;
  s.retro = { k: W.k, gain: Math.round(E.assets(s)) - W.a, lv0: W.lv, lv1: heroLv(s), wins: wins(s) - W.w, best: W.best, shown: false };
  s.wkPrev = { k: W.k, gain: s.retro.gain };
  s.wk = snap(s, k);
  return true;
}
// 장비를 얻을 때 (가방에 들어올 때) 이번 주 가장 좋은 것을 기억한다
E.HOOK.loot = (s, it) => {
  if (!s.wk || !it) return;
  const g = gradeOf(it);
  if (!s.wk.best || g > s.wk.best.g) s.wk.best = { g, name: itemName(it) || '장비' };
};
const pending = s => s.retro && !s.retro.shown ? s.retro : null;

// 내 성과 부분 (온라인 부분은 online.js의 retroOnline이 덧붙인다)
function retroMine(R) {
  const lv = R.lv1 > R.lv0 ? `Lv${R.lv0} → <b>Lv${R.lv1}</b> (+${R.lv1 - R.lv0})` : `Lv${R.lv1} (그대로)`;
  const best = R.best ? `<span style="color:${GRADES[R.best.g]?.color || '#fff'}">${esc(R.best.name)}</span> <span class="dim2">${GRADES[R.best.g]?.name || ''}</span>` : '<span class="dim2">없음</span>';
  return `<div class="rt-sec"><div class="rt-h">내 성과</div>
    <div class="rt-grid"><div><small>번 돈(재산)</small><b class="${R.gain >= 0 ? 'gold' : 'warn'}">${R.gain >= 0 ? '+' : '−'}${won(Math.abs(R.gain))}</b></div>
    <div><small>주인공</small><b>${lv}</b></div><div><small>이긴 싸움</small><b>${R.wins.toLocaleString()}번</b></div><div><small>가장 좋은 장비</small><b>${best}</b></div></div></div>`;
}
return { weekKeyOf, weekTick, pending, retroMine };
})();
const ro = w => { w = String(w); const c = w.charCodeAt(w.length - 1) - 0xac00, f = c >= 0 ? c % 28 : 0; return w + (f && f !== 8 ? '으로' : '로'); };

let S = E.load();
let tab = 'market';
let draft = null;
let lastRumor = null;
let lastTab = null, lastTabK = null;
let traveling = false;
let titleTaps = 0, titleTapAt = 0, nameTaps = 0, nameTapAt = 0;
const app = $('#app');
XT.init({ getS: () => S, render: () => render(), goTab: t => goTab(t), giftItem: id => ON.giftItem(id) });
LV.init({ getS: () => S, render: () => render(), runBattle, setTab: t => goTab(t), commit: () => commit(), openUnit: uid => openUnit(uid) });
XP.init({ getS: () => S, render: () => render(), runBattle, commit: () => commit(), showNews: l => showNews(l), setTab: (t, sb) => setTab(t, sb) });

const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + ((c >= 0 && c % 28) ? a : b); };
const SUPPLY_MERIT = { once: 30, war: 300 };
const fTag = f => `<span class="ftag" style="background:${factionColor(f)}">${esc(FACTIONS[f]?.name || f)}</span>`;
const stars = r => `<span class="stars">${'★'.repeat(Math.max(1, r))}</span>`;
const commit = () => { E.save(S); flushNotes(); if (S?.eggNote) { const t = S.eggNote; S.eggNote = null; E.save(S); setTimeout(() => toast(t, 5000), 900); } };

function flushNotes() {
  if (!S) return;
  const got = (S.pendingAch || []).map(id => ACHIEVEMENTS.find(x => x.id === id)).filter(Boolean);
  // 여러 개를 한꺼번에 얻으면 알림 하나로 묶는다 (화면을 가리지 않게)
  if (got.length) achFx(got.length === 1 ? got[0].name : `업적 ${got.length}개`, got.length === 1 ? `칭호 「${got[0].title}」` : got.map(a => a.name).join(' · '));
  // 같은 내용을 아래 알림으로 또 띄우면 겹쳐 보여서 띠 하나로만 알린다 (v0.35.1)
  S.pendingAch = [];
}
function showNews(list) {
  const jp = list.find(n => n.text.startsWith('[대박 기회]'));
  if (jp) { sfx.bigcoin(); bigText('대박 기회!', jp.text.replace('[대박 기회] ', '').split(' — ')[0]); }
  list.filter(n => !n.text.startsWith('[업적]')).slice(0, 3).forEach(n => toast(n.text, 4200));
}

// ---------------- 타이틀 ----------------
// 이어하기·새 게임 전에: 구글 로그인이 안 되어 있으면 로그인 화면부터 (v0.34.1)
async function loginGate() {
  if (await ON.ensureSignedIn()) return true;
  if (navigator.onLine === false && S) { toast('인터넷이 끊겨 있어 이 기기 기록으로 잠시 이어 한다. 연결되면 로그인하자.', 4000); return true; }   // 오프라인: 로그인할 수 없으니 이 기기 기록만
  const v = await modal(`<div class="logingate"><h3>天商 · 구글 로그인</h3>
    <p>천상은 <b>구글 계정으로 로그인해야</b> 할 수 있다.</p>
    <ul><li>기록이 <b>클라우드에 저장</b>되어 휴대폰·컴퓨터 어디서든 이어서 한다</li><li>동료와 대화·선물·함께 사냥, 시즌 순위에 오른다</li><li>기기를 잃어버려도 기록이 남는다</li></ul>
    <p class="dim2">카카오톡 같은 앱 안에서 열었다면 「구글로 로그인」을 누르면 브라우저로 옮겨 간다.</p></div>`,
    [{ label: '구글로 로그인', cls: 'pri', value: 'login' }, { label: '나중에', value: false }]);
  if (v !== 'login') return false;
  await ON.login();
  return ON.signedIn();
}
// 홈 화면에 바로가기 (앱처럼 설치). 안드로이드 크롬은 설치 창을 바로 띄우고, 아이폰·앱 안 브라우저는 방법을 알려 준다
let installEv = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
window.addEventListener('appinstalled', () => { installEv = null; toast('홈 화면에 천상을 추가했다.'); });
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const homeBtn = () => isInstalled() ? '' : '<button data-act="a2hs">📲 홈 화면에 바로가기 추가</button>';
async function addHome() {
  if (installEv) { const ev = installEv; installEv = null; ev.prompt(); await ev.userChoice.catch(() => null); return; }
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  const body = framed ? '<p>지금은 다른 페이지 안에서 열려 있어 바로 추가할 수 없다. 게임 주소를 브라우저에서 직접 연 뒤 다시 눌러 주세요.</p>'
    : inApp ? '<p>카카오톡·네이버 같은 앱 안의 브라우저에서는 추가할 수 없다. 메뉴(⋮ 또는 ⋯)에서 <b>「다른 브라우저로 열기」</b>를 누른 뒤 다시 해 주세요.</p>'
    : ios ? '<p><b>사파리</b> 아래쪽 <b>공유 버튼(□↑)</b> → <b>「홈 화면에 추가」</b> → 오른쪽 위 <b>「추가」</b></p><p class="dim2">아이폰·아이패드는 사파리에서만 추가할 수 있다.</p>'
    : '<p>브라우저 오른쪽 위 메뉴(⋮) → <b>「홈 화면에 추가」</b> 또는 <b>「앱 설치」</b></p><p class="dim2">삼성 인터넷: 아래 메뉴(≡) → 「현재 페이지 추가」 → 「홈 화면」</p>';
  await modal(`<h3>홈 화면에 바로가기 추가</h3>${body}<p class="dim2">추가하면 앱처럼 전체 화면으로 열리고, 한 번 누르면 바로 천상이 시작된다.</p>`);
}
function renderTitle() {
  music('title'); XV.setWeather(sessionStorage.getItem('cheonsang.coinrain') ? 'coin' : 'petal'); XV.resetMoney();
  app.innerHTML = `<section class="title">
    ${cityArt('hangzhou')}
    <h1 data-act="egg-title">天商<small>천상 · 16세기 상단 RPG${TEST ? ' · <b style="color:#e8b04a">새 시대 시험판</b>' : ''}</small></h1>
    <p>조선·명·일본이 맞서는 난세. 장사로 큰돈을 벌고, 영웅과 요괴를 거느려라.</p>
    <div class="btns">
      ${S ? recCard(S) + `<button class="pri" data-act="continue">이어하기</button>` : ''}
      <button class="${S ? '' : 'pri'}" data-act="new">새 게임</button>
      <button data-act="import">백업 코드로 불러오기</button>
      ${homeBtn()}
      ${ON.signedIn() ? `<span class="dim2"><b class="ok-t">●</b> ${esc(ON.accountName())} 계정으로 로그인됨</span>` : '<button data-act="on-login">구글 로그인</button><span class="dim2">이어하기·새 게임은 구글 로그인 뒤에 할 수 있다.</span>'}
    </div>
  </section>`;
  eraNotice();
}

// 새 시대 안내 (지난 시대 기록이 있고, 이번 시대 기록이 없을 때 한 번): 개국 공신 · 내 지난 기록 · 바뀐 점 세 줄 → 새 게임
const ERA_SEEN = 'cheonsang.eraSeen';
function eraNotice(force) {
  const L = E.legacy();
  if (S || !L || (!force && localStorage.getItem(ERA_SEEN) === String(ERA)) || $('#modal-wrap:not([hidden])')) return;
  localStorage.setItem(ERA_SEEN, String(ERA));
  const F = ON.founders?.() || [];
  setTimeout(() => modal(`<div class="eranote"><div class="en-h">新時代</div><h3>새 시대가 열렸다</h3>
    <p>천하의 모든 상단이 같은 출발선에 섰다. 지난 시대의 기록은 이름으로만 남는다.</p>
    ${F.length ? `<div class="rt-sec"><div class="rt-h">개국 공신</div>${F.map(f => `<div>🏅 <b>${esc(f.name)}</b> 상단</div>`).join('')}<div class="dim2">지난 시대를 이끈 세 상단. 칭호와 금빛 문장으로 기억된다.</div></div>` : ''}
    <div class="rt-sec"><div class="rt-h">내 지난 기록</div><div><b>${esc(L.name)}</b> 상단 · 최고 Lv${L.lv} · ${won(L.gold)} · 용병 ${L.units}명</div></div>
    <div class="rt-sec"><div class="rt-h">무엇이 바뀌었나</div>
      <div>· 레벨 200까지, 신화 용병·신화 장비 (1년짜리 여정)</div>
      <div>· 동료와 함께하는 「이번 주 원정」, 공유 시세·도시 깃발·구매 의뢰</div>
      <div>· 처음엔 3명으로, 이야기를 따라 기능이 하나씩 열린다</div></div></div>`,
    [{ label: '새 상단 만들기', cls: 'pri', value: true }]).then(v => { if (v && !S) $('[data-act=new]')?.click(); }), 500);
}

// 이 기기에 있는 기록이 누구 것인지 한눈에: 문장·상단 이름·주인 계정·마지막 저장
function recCard(s) {
  const st = ON.cloudState(s);
  const own = st === 'off' ? (s.ownerName ? `주인 ${esc(s.ownerName)} 계정 · 로그인하면 이어서 저장` : '로그인하지 않은 기록')
    : st === 'other' ? `<b class="warn-t">⚠ 다른 계정(${esc(s.ownerName || '알 수 없음')})의 기록 — 지금 계정(${esc(ON.accountName())})으로는 저장되지 않음</b>`
    : `<b class="ok-t">●</b> ${esc(ON.accountName())} 계정의 기록`;
  return `<div class="card reccard"><div class="row" style="gap:10px;align-items:center">${ON.crestHtml(ON.crestOf(s), true, s.owner)}<div class="sp" style="text-align:left"><b class="serif" style="font-size:18px">${esc(s.player.name)} 상단</b>${ON.seasonBadge() ? ` <span class="tag">${esc(ON.seasonBadge())}</span>` : ''}
    <div class="dim2">${FACTIONS[s.player.nation]?.name || ''} · ${E.dateText(s.day)} · ${won(s.player.gold)} · 용병 ${s.units.length}명</div>
    <div class="dim2">${own}</div><div class="dim2">마지막 저장 ${s.savedAt ? new Date(s.savedAt).toLocaleString() : '-'}</div></div></div></div>`;
}

// ---------------- 주인공 만들기 ----------------
function renderCreate() {
  const d = draft;
  const opt = (key, val, title, sub = '') => `<button class="opt ${d[key] === val ? 'on' : ''}" data-act="draft" data-k="${key}" data-v="${val}"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
  const startCity = { joseon: '한양', ming: '북경', japan: '교토' };
  app.innerHTML = `<section class="create">
    <h2>상단주 만들기</h2>
    <h3>이름</h3>
    <input id="nm" maxlength="8" value="${esc(d.name)}" placeholder="이름 (8자까지)" autocomplete="off">
    <h3>출신 나라</h3>
    <div class="opts">${Object.keys(startCity).map(f => opt('nation', f, FACTIONS[f].name, `${startCity[f]}에서 시작`)).join('')}</div>
    <h3>성별</h3>
    <div class="opts">${opt('gender', 'm', '남')}${opt('gender', 'f', '여')}</div>
    <h3>직업</h3>
    <div class="opts">${Object.entries(JOBS).map(([k, j]) => opt('job', k, j.name, j.desc)).join('')}</div>
    <h3>상인 특기 <small class="dim2">상단 등급이 오를수록 강해진다 · 나중에 관아에서 바꿀 수 있다</small></h3>
    <div class="opts perkopts">${Object.entries(PERKS).map(([k, p]) => opt('perk', k, `${p.icon} ${p.name}`, perkText(k, 0))).join('')}</div>
    <div class="preview">
      ${portrait(`hero_${d.gender}_${d.job}`, { nation: 'hero', cls: UNITS['hero_' + d.job].cls, mark: '主' })}
      <div class="sp"><b class="serif" style="font-size:20px">${esc(d.name || '이름 없음')}</b><div class="muted">${FACTIONS[d.nation].name} 출신 ${JOBS[d.job].name}<br>특기: ${PERKS[d.perk].name}</div></div>
    </div>
    <div class="two" style="margin-top:18px"><button data-act="title">뒤로</button><button class="pri" data-act="start">상단 열기</button></div>
  </section>`;
  $('#nm').oninput = e => { d.name = e.target.value.trim(); };
}

// 머리줄의 내 상단 표시: 문장 + 이름 + 클라우드 상태. 누르면 동료 탭으로
// 계절·날씨 칩 (v0.33): 누르면 계절 시세와 내일 날씨
// 맨 위 띠: 관리자 기간 이벤트(v0.33)와 공지가 5초마다 번갈아 보인다. 공지는 한 줄로 줄이고 누르면 전체
const BAND_MS = 5000;
const bandIdx = n => Math.floor(Date.now() / BAND_MS) % n;
function evBanner() {
  const items = [], e = ON.liveEvent?.(), nt = ON.noticeText?.();
  if (e) {
    // 이름에 이미 들어 있는 배율은 다시 적지 않는다 (이름을 비우면 「전투 돈 1.5배 · …」가 이름이 된다). 길면 두 줄로
    const K = ON.EVENT_KINDS, on = Object.keys(K).filter(k => e[k] > 1 && !String(e.name || '').includes(K[k][0])).map(k => `${K[k][0]} ×${e[k]}`).join(' · ');
    items.push(`<div class="evbanner band-i ev">宴 <b>${esc(e.name)}</b>${on ? ` · ${on}` : ''} <span class="dim2 evend">${ON.endLabel(e.until).replace(/\s*\d+:\d+$/, '')}까지</span></div>`);   // 날짜만 (끝나는 시각은 그날 자정 직전이라 적지 않는다)
  }
  if (nt) items.push(`<div class="evbanner band-i notice" data-act="notice" role="button">告 <b>공지</b> · ${esc(nt.replace(/\s+/g, ' '))}</div>`);
  if (!items.length) return '';
  const k = bandIdx(items.length);
  return `<div class="band" data-n="${items.length}">${items.map((x, i) => i === k ? x : x.replace('band-i', 'band-i off')).join('')}</div>`;
}
setInterval(() => {
  const b = document.querySelector('.band'); if (!b) return;
  const its = b.querySelectorAll('.band-i'); if (its.length < 2) return;
  const k = bandIdx(its.length); its.forEach((x, i) => { const on = i === k; if (on && x.classList.contains('off')) { x.classList.remove('off'); x.classList.add('swap'); setTimeout(() => x.classList.remove('swap'), 400); } else if (!on) x.classList.add('off'); });   // 나타나는 효과는 번갈아 바뀔 때만
}, 500);
// 도시 이름 줄의 작은 아이콘: 家 내 본거지 (누르면 상관 본거지 칸)
// 머리줄 깃발 칩: 깃발 주인 상단 이름 (누르면 순위)
function flagChip(c) {
  if (!ST.isOpen(S, 'house') && !Object.keys(S.invest || {}).length) return '';
  const f = ON.flagOf(c), nm = f?.name || '';
  return `<span class="fchip${f?.mine ? ' mine' : f ? '' : ' none'}" data-act="flag-info" data-c="${c}" title="도시 깃발">⚑ ${f ? (f.mine ? '내 깃발' : esc(nm.length > 6 ? nm.slice(0, 6) + '…' : nm)) : '없음'}</span>`;
}
function weatherChip(c) {
  const w = SEA.WEATHER[SEA.weatherOf(S.day, c)];
  const dt = E.dateText(S.day), m = dt.match(/(\d+)년 (\d+)월 (\d+)일/);
  // 2026-12-16 상단 한 줄로: 날짜와 날씨를 한 칩에 (날씨 아이콘 크기는 그대로)
  return `<span class="wchip w-${SEA.weatherOf(S.day, c)}" data-act="weather" title="${esc(dt)} · 계절·날씨">${m ? `${m[1]}.${m[2]}.${m[3]}` : esc(dt)} <i class="wi">${w.icon}</i> ${w.name}</span>`;
}
function openWeather() {
  const c = S.player.city, sk = SEA.seasonOf(S.day), se = SEA.SEASONS[sk], wk = SEA.weatherOf(S.day, c);
  const sg = SEA.seasonGoods(S.day), gn = l => l.map(g => GOODS[g].name).join(', ') || '없음';
  const bw = SEA.battleWeather(S.day, c), fest = SEA.seasonFest(S.day);
  const eff = { rain: '육로 하루 지체 10%', snow: '육로 하루 지체 15%', fog: '길에서 도적·맹수 습격 +30%', storm: '뱃길 풍랑 +15%p', clear: '길이 순조롭다' }[wk];
  const near = [c, ...E.neighbors(c).map(n => n.to)].filter((x, i, a) => a.indexOf(x) === i);
  const row = x => { const t = SEA.WEATHER[SEA.weatherOf(S.day, x)], n = SEA.WEATHER[SEA.weatherOf(S.day + 1, x)]; return `<span>${esc(CITIES[x].name)}</span><span>${t.icon} ${t.name}</span><span class="dim2">내일 ${n.icon} ${n.name}</span>`; };
  const sf = SEA.SEASON_FOES[sk];
  openSheet(`<h3>${se.hanja} ${se.name} · ${esc(CITIES[c].name)} ${SEA.WEATHER[wk].icon} ${SEA.WEATHER[wk].name}</h3>
    <p class="muted">${eff}${bw ? ` · 전투: ${esc(bw.text)}` : ''}</p>
    <div class="sec" style="margin:10px 0 4px">${se.name} 시세</div>
    <p>비싸지는 물건: <b class="up">${gn(sg.up)}</b><br>싸지는 물건: <b class="dn">${gn(sg.down)}</b><br><span class="dim2">남쪽 바다 도시는 계절 차이가 절반이다.</span></p>
    <div class="sec" style="margin:10px 0 4px">제철 사냥감</div><p>${esc(sf.text)}. 사냥터 무리에 섞이면 그 싸움의 돈 +25%.</p>
    ${fest ? `<p class="gold">오늘은 「${esc(fest.name)}」 — 주점에 가 보자.</p>` : ''}
    <div class="sec" style="margin:10px 0 4px">이웃 도시 날씨</div><div class="mem wmem">${near.map(row).join('')}</div>`);
}
function idChip() {
  const st = ON.cloudState(S), ic = { ok: '●', off: '', other: '!', err: '!' }[st];
  const tip = { ok: `${ON.accountName()} 계정에 저장 중`, off: '로그인하지 않음', other: '다른 계정의 기록 — 저장되지 않음', err: '클라우드 올리기 실패' }[st];
  return `<span class="idchip ${st}" data-act="go-friends" title="${esc(tip)}">${ON.crestHtml(ON.crestOf(S))}<b>${esc(S.player.name)}</b>${ic ? `<i>${ic}</i>` : ''}</span>`;
}

// 일행이 모두 크게 다쳤나 (사냥 전 경고·「가기」 길 안내)
const partyTired = () => { const P = E.partyUnits(S); return P.reduce((t, u) => t + Math.max(0, u.hp), 0) < P.reduce((t, u) => t + E.unitStats(S, u).hp, 0) * 0.5; };   // 일행 체력 합이 절반 아래 (모두 30% 아래일 때만 막던 것: 반쯤 다친 채 싸워 자주 졌다)
function goHeal(msg) { setTab('party', 'heal'); render(); guideHl('[data-act=heal][data-i="0"]:not([disabled])', true) || guideHl('[data-act=heal]:not([disabled])', true); if (msg) toast(msg); }   // 여관(값 1/4)을 먼저 짚는다: 초반에 의원비로 돈이 바닥나지 않게
// 따라 하기: 할 곳을 반짝이고(접혀 있으면 펼치고), scroll이면 그 자리로 굴려 준다
function guideHl(sel, scroll, quiet) {
  let all = []; try { all = [...document.querySelectorAll('.main ' + sel)].slice(0, 6); } catch (e) { return; }   // 이웃 도시처럼 여러 곳이면 모두 반짝인다
  const el = all[0];
  if (!el) { if (scroll && !quiet) toast('허 행수: "지금 이 화면엔 할 곳이 없네. 조건을 먼저 채워 보게."'); return false; }
  for (const x of all) { const fold = x.closest('details.fold'); if (fold && !fold.open) fold.open = true; x.classList.add('guide-hl'); }
  if (scroll) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast('반짝이는 곳을 눌러 보게.'); }
  return true;
}
// 알림 종: 할 일 + 받을 선물 + 최근 소식을 한곳에
function bellButton() {
  const n = LV.todoItems().filter(x => !bellSeen().has(bellKey(x))).length + (ON.giftCount() ? 1 : 0) + ON.claimables().length;   // 알림 창에서 이미 본 할 일은 세지 않는다
  return `<button class="todo-btn bell ${n ? 'on' : ''}" data-act="bell" aria-label="알림"><svg class="bellic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a1.6 1.6 0 0 1 1.6 1.6v.5A6 6 0 0 1 18 11v3.6l1.7 2.3a.7.7 0 0 1-.6 1.1H4.9a.7.7 0 0 1-.6-1.1L6 14.6V11a6 6 0 0 1 4.4-5.9v-.5A1.6 1.6 0 0 1 12 3Zm-2.3 16h4.6a2.3 2.3 0 0 1-4.6 0Z" fill="currentColor"/></svg>${n ? ` <b>${n}</b>` : ''}</button>`;
}
// 알림 종 숫자: 본 할 일은 기억해 두고 새 할 일만 센다 (남은 날짜 같은 숫자는 바뀌어도 같은 일로 본다)
const bellKey = x => x.k + ':' + x.t.replace(/\d+/g, '#');
const bellSeen = () => { try { return new Set(JSON.parse(localStorage.getItem('cheonsang.bellSeen') || '[]')); } catch (e) { return new Set(); } };
function markBellSeen() {
  try { localStorage.setItem('cheonsang.bellSeen', JSON.stringify(LV.todoItems().map(bellKey).slice(0, 80))); } catch (e) { /* */ }
  const b = $('.mwrap .bell'); if (b) b.outerHTML = bellButton();
}
function openBell() {
  markBellSeen();
  const g = ON.giftCount();
  openSheet(`<h3>알림</h3>${g ? `<button class="ti gift" data-act="go-friends"><b>선물</b><span>받을 선물 ${g}개 — 동료 탭</span></button>` : ''}
    ${ON.onlineTodos().map(x => `<button class="ti ${x.hot ? 'gift' : 'ot'}" data-act="go-together"><b>${esc(x.k)}</b><span>${esc(x.t)}</span></button>`).join('')}
    ${LV.todoHtml()}
    <div class="sec" style="margin:14px 0 4px">최근 소식</div><div class="news">${S.news.slice(0, 12).map(n => `<div><small>${E.dateText(n.day)}</small>${esc(n.text)}</div>`).join('') || '<div class="dim2">아직 없다.</div>'}</div>`);
}

// 도시 배경음: 조선·명·일본·북방(여진)·남방(류큐·남양·포르투갈)
const cityMusic = f => 'city_' + ({ joseon: 'joseon', ming: 'ming', japan: 'japan', jurchen: 'north' }[f] || 'south');

// ---------------- 게임 화면 ----------------
function render() {
  if (!S) return renderTitle();
  GF.pump(() => S, () => render());   // 새로 얻은 장수가 있으면 획득 연출 (v0.37)
  if (S.player.travel) return renderTravel();
  music(cityMusic(S.cities[S.player.city].owner));
  for (const n of QU.autoComplete(S)) { sfx.bigcoin(); toast(n, 4200); }
  const c = S.player.city, C = S.cities[c], CI = CITIES[c];
  const prevScroll = $('.main')?.dataset.tab === tab + sub ? $('.main').scrollTop : 0;
  E.tutorialTick(S);
  const war = E.warOf(S, C.owner);
  app.innerHTML = `
    <header class="hero">${cityArt(c)}${EG.festival(S) ? '<div class="lanterns" aria-hidden="true">' + '<i></i>'.repeat(7) + '</div>' : ''}
      <div class="ov"><div class="hrow"><div class="cname">${esc(CI.hanja)}<small>${esc(CI.name)}</small> ${fTag(C.owner)} <span class="rk">${esc(E.rankName(S, C.owner))}</span></div>${war ? '<span class="tag war hwar">전쟁 중</span>' : ''}
        <div class="mwrap">${bellButton()}<div class="money num">${won(S.player.gold)}</div></div></div>
        <div class="stl">${idChip()}${S.base?.city === c ? '<span class="fchip mine" data-act="base-go" title="내 본거지">본거지</span>' : ''}${weatherChip(c)}${flagChip(c)}${tab === 'market' || E.cargoCount(S) >= E.cartCap(S) || E.cargoCount(S) > E.landCap(S) ? cartChip() : ''}${ON.seasonBadge() ? `<span class="tag" data-act="go-friends" style="cursor:pointer">${esc(ON.seasonBadge())}</span>` : ''}${payChip()}</div></div>
    </header>
    ${evBanner()}<div class="main" data-tab="${tab}${sub}">${subBar()}${SUB_LOCK[sub] && !ST.isOpen(S, SUB_LOCK[sub]) ? lockedHtml(SUB_LOCK[sub]) : TABS[tab].subs[sub][1]()}</div>
    <nav class="nav">${Object.entries(TABS).filter(([k]) => tabShown(k)).map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-act="tab" data-t="${k}"><i>${t.icon}</i><span>${t.name}</span>${tabDot(k) ? '<em class="dot"></em>' : ''}</button>`).join('')}</nav>`;
  foldSections($('.main')); foldHints($('.main'));
  $('.main').scrollTop = prevScroll;
  // 1~2장은 지금 목표의 자리를 늘 살짝 빛낸다 (따라 하기)
  const sg = ST.chapter(S); const g0 = sg && sg.i < 2 && !sg.ready && sg.goals.find(g => !g.done);
  if (g0 && tab === g0.go[0] && sub === g0.go[1] && !(tab === 'market' && sub === 'market' && g0.go[2] === '[data-act=sell-all]' && !$('.main [data-act=sell-all]'))) guideHl(typeof g0.go[2] === 'function' ? g0.go[2](S) : g0.go[2], false);
  if (lastTab !== tab + sub) {   // 탭을 옮기면 옮긴 쪽에서 미끄러져 들어온다 (v0.32)
    const ord = (t, sb) => Object.keys(TABS).indexOf(t) * 10 + Object.keys(TABS[t].subs).indexOf(sb);
    const dir = lastTabK ? (ord(tab, sub) > ord(...lastTabK) ? 'from-r' : 'from-l') : '';
    const m = $('.main'); m.classList.add('enter'); if (dir) m.classList.add(dir);
    setTimeout(() => $('.main')?.classList.remove('enter', 'from-r', 'from-l'), 600); lastTab = tab + sub; lastTabK = [tab, sub];
  }
  { const u = cityArtUrl(c); document.body.style.setProperty('--cityart', u ? `url("${new URL(u, location.href).href}")` : 'none'); }   // 큰 화면: 양옆에 도시 그림 (v0.25)
  { const wk = SEA.weatherOf(S.day, c); XV.setWeather(XV.seasonWeather(SEA.seasonOf(S.day), wk, c)); const h = $('.hero'); if (h) h.classList.add('se-' + SEA.seasonOf(S.day), 'wx-' + wk); rainAmb(wk === 'storm' ? 2 : wk === 'rain' ? 1 : 0); } XV.keepDrift(); XV.money($('.money'), S.player.gold);
  commit();
  XT.checkEnding();
  // 업데이트 뒤 처음 켤 때 한 번: 바뀐 곳 안내 (새로 시작한 상단은 건너뛴다)
  // 같은 내용은 한 번만: 내용 지문을 이 기기와 저장(다른 기기에도 따라감)에 남긴다
  if (CHANGES && !S.player.travel && !$('#modal-wrap:not([hidden])') && !chgSeen()) {
    try { localStorage.setItem('cheonsang.seenVer', CHANGES.v); localStorage.setItem('cheonsang.seenChg', CHG_KEY); } catch (e) { /* */ }
    S.player.seenChg = CHG_KEY; E.save(S);
    if (S.day > 1) { setTimeout(() => modal(CHANGES.html).then(() => render()), 300); return; }   // 출석·포상은 닫은 뒤에
  }
  // 장(章) 이야기: 새 장이 열리면 짧은 대화
  const sst = ST.ensure(S);
  if (!S.player.travel && !$('#modal-wrap:not([hidden])') && sst.seen < sst.ch && sst.ch < ST.CHAPTERS.length) {
    sst.seen = sst.ch; E.save(S);
    const C = ST.CHAPTERS[sst.ch];
    setTimeout(() => { if ($('#modal-wrap:not([hidden])')) { sst.seen = sst.ch - 1; return; }   // 다른 창이 먼저 떴으면 다음 화면에서
      modal(sceneHtml(C, C.intro, true), [{ label: '시작하기', cls: 'pri', value: true }]).then(() => render()); }, 300); return;
  }
  // 한 주 회고: 월요일 00:00(한국) 뒤 첫 화면에서 한 번 (출석보다 먼저)
  RT.weekTick(S);
  const rp = RT.pending(S);
  if (rp && !S.player.travel && !$('#modal-wrap:not([hidden])')) {
    rp.shown = true; E.save(S);
    setTimeout(async () => { let on = ''; try { on = await ON.retroOnline(S, rp); } catch (e) { /* 혼자 할 때는 내 성과만 */ } E.save(S);
      modal(`<div class="retro"><h3>지난 한 주 돌아보기</h3>${RT.retroMine(rp)}${on}</div>`, [{ label: '이번 주도 힘내기', cls: 'pri', value: true }]).then(() => render()); }, 300);
    return;
  }
  // 출석 도장: 하루 첫 화면에서 한 번
  if (!S.player.travel && !$('#modal-wrap:not([hidden])')) { const got = claimDaily(S); if (got) { E.save(S); if (got.items?.length || got.streak === 1 || got.i === 6) whenFree(() => modal(dailyHtml(S, got))); else toast(`출석 ${got.streak}일째 · ${got.text}`, 3500); } }   // 접속 때 창이 줄줄이 뜨지 않게: 상자·첫날·7일째만 창, 나머지는 알림 한 줄
  if (!S.player.travel && !$('#modal-wrap:not([hidden])')) {   // 관직 승진 포상 (v0.18)
    const rr = E.rankRewards(S);
    const gr = rr.length ? [] : GR.gradeRewards(S);   // 상단 등급이 오르면 큰 연출 (v0.20)
    if (gr.length) { E.save(S); const top = gr[gr.length - 1], G = GR.gradeOf(S); whenFree(() => { levelUpFx('상단 등급 상승', `「${top.name}」`); coinShower(28); ON.news(`상단 등급 「${top.name}」에 올랐다.`);
      whenFree(() => modal(`<h3>상단 등급 「${esc(top.name)}」</h3><p>${esc(S.player.name)} 상단의 이름이 한층 널리 퍼졌다. 포상으로 상자를 받았다.</p>${PERKS[S.player.perk] ? `<p>특기 「${esc(PERKS[S.player.perk].name)}」: ${esc(perkText(S.player.perk, S.player.gradeGot))}</p>` : ''}${gr.map(x => itemsHtml(x.items)).join('')}
        ${G.next ? `<p class="dim2">다음 등급 「${esc(G.nextName)}」까지 명성 ${G.next - G.fame}. 재산·업적·용병 레벨·도감·보스·탑·관직이 모두 명성이 된다.</p>` : ''}`)); }); }
    if (rr.length) { E.save(S); whenFree(() => { rankUpFx(rr[rr.length - 1].rank); coinShower(20); }); whenFree(() => modal(`<h3>관청 포상</h3>${rr.map(x => `<p>${esc(FACTIONS[x.f]?.name || x.f)} 관직 「${esc(x.rank)}」에 올랐다. 포상으로 상자를 받았다.</p>${itemsHtml(x.items)}`).join('')}<p class="dim2">일행 › 장비의 가방에서 볼 수 있다.</p>`)); }
  }
}

const seenVer = () => { try { return localStorage.getItem('cheonsang.seenVer'); } catch (e) { return null; } };
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const chgSeen = () => seenVer() === CHANGES.v || lsGet('cheonsang.seenChg') === CHG_KEY || S.player.seenChg === CHG_KEY;
// 업데이트 안내 창: 새 시대는 「새 시대 안내」가 대신하므로 비워 둔다. 다음 업데이트 때 { v, html } 로 채운다
const CHANGES = null;
const CHANGES_OLD = { v: '0.36', html: `<h3>바뀐 곳 (v0.36)</h3>
  <p><b>주점은 그 나라 용병만</b> — 도시를 다스리는 나라의 병종만 고용할 수 있다. 떠돌이 장수도 그 나라 사람만 들른다.</p>
  <p><b>새 병종 8</b> — 대월 수군·약사, 시암 쌍검사·점성가, 포르투갈 머스킷총병·수도사, 반텐 취관수·두쿤. 각성과 전설(막당중, 쑤리요타이, 알부케르크, 하비에르 등)까지 있다.</p>
  <p><b>전투 화면</b> — 그림이 크고 얼굴이 보이게, 타격감·필살기 붓 띠·우두머리 연출. 적과 내 편이 화면을 반씩, 내 편은 앞줄·뒷줄을 나눠 선다.</p>
  <p class="dim2">자동 반복 사냥과 자동 이어하기를 뺐다. 글씨체를 바꿨다(함렛·Pretendard).</p>` };
const CHG_KEY = CHANGES && (h => { for (const ch of CHANGES.html.replace(/<[^>]+>|\s+/g, '')) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'c' + (h >>> 0).toString(36); })(7);

// v0.19 메뉴: 아래 탭 다섯 개, 탭마다 작은 탭
const TABS = {
  market: { icon: '市', name: '장터', subs: { market: ['시장', renderMarket], tavern: ['주점', renderTavern], explore: ['견문', () => XP.render()], house: ['상관', () => LV.renderHouse()] } },
  map:    { icon: '圖', name: '지도', subs: { map: ['지도', renderMap], challenge: ['도전', () => LV.renderChallenges()] } },
  party:  { icon: '團', name: '일행', subs: { units: ['용병', renderCompany], smith: ['장비', () => XT.renderSmith()], heal: ['치료', renderTemple] } },
  friends:{ icon: '友', name: '동료', subs: { friends: ['동료', () => ON.render()] } },
  office: { icon: '官', name: '관아', subs: { office: ['관청', renderOffice], fame: ['명성', renderRecord], settings: ['설정', renderSettings] } },
  // 새 시대 J: 관리자에게만 보이는 관리 탭
  admin:  { icon: '管', name: '관리', admin: true, subs: Object.fromEntries(Object.entries(ON.ADMIN_SUBS).map(([k, n]) => [k, [n, () => ON.adminRender(k)]])) },
};
const tabShown = k => !TABS[k].admin || ON.isAdmin();
const subs = {};   // 탭마다 마지막으로 본 작은 탭
for (const [k, t] of Object.entries(TABS)) subs[k] = Object.keys(t.subs)[0];
let sub = 'market';
// 예전 탭 이름도 받아 준다 (할 일 알림 등)
const ALIAS = { tavern: ['market', 'tavern'], house: ['market', 'house'], shop: ['market', 'house'], base: ['market', 'house'],
  challenge: ['map', 'challenge'], company: ['party', 'units'], units: ['party', 'units'], smith: ['party', 'smith'], temple: ['party', 'heal'], heal: ['party', 'heal'],
  record: ['office', 'fame'], fame: ['office', 'fame'], friends: ['friends', 'friends'] };
function setTab(t, sb) {
  if (!TABS[t] || !tabShown(t)) return;
  tab = t; sub = sb && TABS[t].subs[sb] ? sb : subs[t]; subs[t] = sub;
  if (t !== 'friends') ON.leaveTalk();
}
function goTab(t) {
  const a = ALIAS[t];
  if (a) setTab(a[0], a[1]); else setTab(t);
  render();
}
// 장을 마칠 때 「새 기능 열림」
const unlockedHtml = done => { const ks = ST.openedAt(done); return ks.length ? `<div class="unlocked"><div class="ul-h">새 기능 열림</div>${ks.map(k => `<div class="ul-i">🔓 ${esc(ST.UNLOCK_NAME[k])}</div>`).join('')}</div>` : ''; };
// 이야기 장에 따라 잠긴 작은 탭
const SUB_LOCK = { smith: 'smith', challenge: 'challenge', house: 'house' };
const lockedHtml = k => `<div class="card locked"><div class="lk">鎖</div><b>${esc(ST.UNLOCK_NAME[k])}</b><div class="dim2">${esc(ST.lockText(k))}</div>
  <button class="pri" style="margin-top:10px" data-act="tab" data-t="market" data-k="market">지금 할 일 보기</button></div>`;
const subDot = k => (k === 'heal' && S.player.seals.length) || (k === 'units' && LV.companyAlert()) || (k === 'explore' && XP.dot());
function subBar() {
  const list = Object.entries(TABS[tab].subs);
  return list.length < 2 ? '' : `<div class="subtabs">${list.map(([k, [nm]]) => `<button class="${k === sub ? 'on' : ''} ${SUB_LOCK[k] && !ST.isOpen(S, SUB_LOCK[k]) ? 'lock' : ''}" data-act="sub" data-k="${k}">${nm}${SUB_LOCK[k] && !ST.isOpen(S, SUB_LOCK[k]) ? ' 🔒' : subDot(k) ? '<em class="dot"></em>' : ''}</button>`).join('')}</div>`;
}
const tabDot = k => (k === 'market' && ST.chapter(S)?.ready) || (k === 'party' && LV.companyAlert()) || (k === 'friends' && (ON.giftCount() || ON.chatBadge() || ON.claimables().length)) || (k === 'admin' && ON.isAdmin() && ON.adminDot());

// 긴 화면 접기: .main 바로 아래의 구역 제목(.sec)마다 접히는 묶음으로 바꾼다
const FOLD_SHUT = /나라별 관계|^나라 견문|특산품 독점|^대기 중|업적|최근 소식|인연|도박판|지난 전투|떠돌이|^점포$|용병 도감|적 도감|본거지|수레와 배|^대기 용병 장비|^재료$|^진귀각|^주간 경매/;
let folds = {};
try { folds = JSON.parse(localStorage.getItem('cheonsang.folds') || '{}'); } catch (e) { /* */ }
function foldSections(root) {
  let cur = null;
  for (const k of [...root.children]) {
    if (k.classList.contains('sec')) {
      const title = k.textContent.trim(), key = tab + ':' + title.replace(/[\d/·.,%\s]+/g, '').slice(0, 14);
      const d = document.createElement('details'); d.className = 'fold'; d.dataset.k = key;
      const sm = document.createElement('summary'); sm.className = 'sec'; sm.innerHTML = k.innerHTML;
      d.append(sm); k.replaceWith(d); d.open = folds[key] ?? !FOLD_SHUT.test(title); cur = d;
    } else if (cur && !k.classList.contains('subtabs')) cur.append(k);
  }
}
// 긴 설명(.hint)은 「?」 단추로 접는다 (v0.23). 접는 제목 아래에 있으면 그 제목 끝에 모으고, 아니면 그 자리에
function foldHints(root) {
  for (const el of root.querySelectorAll('.hint')) {
    const sec = el.closest('details.fold')?.querySelector(':scope > summary.sec');
    const old = sec?.querySelector('.qh');
    if (old) { old.dataset.h += '<br><br>' + el.innerHTML; el.remove(); continue; }
    const b = document.createElement('button'); b.className = 'qh'; b.dataset.act = 'qhelp'; b.dataset.h = el.innerHTML; b.textContent = '?'; b.setAttribute('aria-label', '설명 보기');
    if (sec) { sec.append(b); el.remove(); } else el.replaceWith(b);
  }
}
document.addEventListener('toggle', e => {
  const d = e.target; if (!d.classList?.contains('fold')) return;
  folds[d.dataset.k] = d.open; try { localStorage.setItem('cheonsang.folds', JSON.stringify(folds)); } catch (er) { /* */ }
}, true);

// ---------------- 시장 ----------------
// 공유 시세의 까닭: 「○○상단 매입으로 +8%」
// 2026-12-17 수레 칸: 바닷가·뱃길에서는 배 짐칸이 더해진다. 육로 칸을 따로 보여 준다
function cartChip() {
  const n = E.cargoCount(S), all = E.cartCap(S), land = E.landCap(S), sp = all - land;
  if (!sp) return `<span>수레 <b>${n}/${all}</b></span>`;
  return `<span title="수레(육로) ${land}칸 + 배 짐칸 ${sp}">수레 <b class="${n > land ? 'cwarn' : ''}">${n}</b>/${land}<small class="shipc">+배${sp}</small></span>`;
}
function cartBar() {
  const n = E.cargoCount(S), all = E.cartCap(S), land = E.landCap(S), sp = all - land;
  return `<div class="bar cbar"><i class="${sp && n > land ? 'over' : ''}" style="width:${Math.min(100, 100 * n / all)}%"></i>${sp ? `<em class="landmk" style="left:${100 * land / all}%" title="육로 ${land}칸"></em>` : ''}</div>`;
}
function cartSplit() {
  const n = E.cargoCount(S), land = E.landCap(S), sp = E.cartCap(S) - land;
  return sp ? `<div class="cartsplit dim2">수레(육로) ${land}칸 · 배 짐칸 +${sp}${n > land ? ` · <b class="cwarn">${n - land}개 넘쳐 육로로는 못 간다</b>` : ''}</div>` : '';
}
function flowLine(c, g) {
  const fp = E.flowPct(S, c, g), who = ON.flowWho(c, g);
  if (Math.abs(fp) < 0.01 || !who) return '';
  return `<div class="monoline dim2">${esc(who.name)} 상단${who.v < 0 ? ' 매입' : ' 매도'} 등 동료 거래로 ${fp > 0 ? '+' : '−'}${Math.round(Math.abs(fp) * 100)}% (6시간마다 절반, 최대 ±${E.FLOW_CAP * 100}%)</div>`;
}
// 도시 깃발: 특산품 창에서 깃발 주인과 혜택
function flagLine(c, g) {
  if (PRICE_MULT[c][g] >= 0.9) return '';
  const f = ON.flagOf(c), off = Math.round((1 - MONOPOLY.discount) * 100);
  if (f?.mine) return `<div class="monoline gold">⚑ 내 깃발 — 이 도시 특산품을 ${off}% 싸게 산다</div>`;
  return `<div class="monoline dim2">⚑ ${f ? `${esc(f.name)} 상단의 깃발 (투자 ${won(f.v)})` : '깃발 없음'} · 이 도시 투자 1위가 깃발을 꽂고 특산품을 ${off}% 싸게 산다 (장터 › 상관)</div>`;
}
function goodTags(c, g) {
  const m = PRICE_MULT[c][g];
  let t = '';
  if (m < 0.9) t += E.hasMonopoly(S, c, g) ? '<span class="tag gold">깃발</span>' : '<span class="tag sp">특산</span>';
  else if (m >= 1.6) t += '<span class="tag rare">귀함</span>';
  if (WAR_BOOM[g] && E.warOf(S, S.cities[c].owner)) t += '<span class="tag war">전쟁특수</span>';
  const fp = E.flowPct(S, c, g);
  if (Math.abs(fp) >= 0.03) t += `<span class="tag fl">동료 ${fp > 0 ? '+' : '−'}${Math.round(Math.abs(fp) * 100)}%</span>`;
  const ev = S.events.find(e => e.city === c && e.goods[g] && e.start <= S.day && S.day < e.end);
  if (ev) t += ev.jp ? `<span class="tag jp">${ev.jp === 'boom' ? '대박' : '헐값'}</span>` : `<span class="tag ev">${ev.goods[g] > 1 ? '귀해짐' : '흔해짐'}</span>`;
  return t;
}
function renderMarket() {
  const c = S.player.city, C = S.cities[c];
  const n = E.cartNext(S);
  // v0.28: 등락은 「지난번에 본 값」 대비. 가진 것 → 다른 곳에서 비싼 것 → 특산·사건 → 나머지 순으로
  const rows = Object.keys(GOODS).map((g, i) => {
    const p = E.priceAt(S, c, g), prev = C.prev?.[g], d = prev ? Math.round((p - prev) / prev * 100) : null;
    const own = S.player.cargo[g];
    // 기억하는 다른 도시 중 가장 비싸게 팔리는 곳 (여기보다 15% 넘게 비쌀 때만)
    let best = null;
    for (const [k, m] of Object.entries(S.memory || {})) { const v = m?.prices?.[g]; if (k !== c && v && (!best || v > best.v)) best = { k, v }; }
    const hint = best && best.v > p * 1.15 ? `<em class="besthint">→ ${esc(CITIES[best.k]?.name || '')} ${won(best.v)}</em>` : '';
    const tags = goodTags(c, g), key = own ? 0 : hint ? 1 : tags ? 2 : 3;
    return { key, i, html: `<button class="good cmp" data-act="good" data-g="${g}">
      <div class="gico">${GOODS[g].icon}</div>
      <div class="gname"><b>${GOODS[g].name}</b>${tags}<small>${own ? `<span class="own">보유 ${own.q}개 · 평균 ${won(own.cost)}</span>` : `재고 ${Math.round(C.stock[g] * E.tradeDK(S))}`}${hint}</small></div>
      <div class="gprice num">${won(p)}<small class="${d > 0 ? 'up' : d < 0 ? 'dn' : 'dim2'}">${d ? `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}%` : ''}</small></div>
    </button>` };
  }).sort((a, b) => a.key - b.key || a.i - b.i).map(r => r.html).join('');
  return `${nowCard()}<div class="cart"><span>수레</span>${cartBar()}<span class="num">${E.cargoCount(S)}/${E.cartCap(S)}</span><button class="sm taxbtn" data-act="tax-info">세금 ${E.pct(E.taxRate(S, c))} ▸</button>
      ${n ? `<button class="sm" data-act="cart">늘리기 ${won(n.cost)}</button>` : ''}</div>${cartSplit()}
    ${XT.shopCard()}${XT.sellAllButton()}
    ${XT.destCard()}${ST.isOpen(S, 'together') ? ON.siegeHtml(S, true) : ''}${ST.isOpen(S, 'order') ? ON.ordersHtml(S, true) : ''}
    ${(() => { const tr = ON.cityTrace?.(c); return tr ? `<div class="trace">👣 ${esc(tr)}</div>` : ''; })()}
    <div class="sec row" style="align-items:center"><span class="sp">오늘 시세 <small class="dim2">지난번 대비</small></span><button class="sm" data-act="price-table">비교표 · 팔 곳</button></div><div class="goods">${rows}</div>${EG.coinHere(S) ? '<button class="dropcoin" data-act="egg-coin" aria-label="엽전"></button>' : ''}`;
}

// ---------------- 장(章) 이야기 · 지금 할 일 (v0.23) ----------------
const pctOf = g => Math.round(100 * g.now / g.n);
const goalNum = g => g.n >= 1000 ? `${pctOf(g)}%` : `${g.now}/${g.n}`;
function sceneHtml(C, lines, open) {
  const n = ST.CHAPTERS.indexOf(C) + 1;
  return `${sceneArt('ch' + n, { title: esc(C.title), sub: `第${C.no}章`, fallbackUrl: cityArtUrl(S.player.city) })}<div class="chs">
    ${lines.map(l => { const m = l.match(/^\((.+?)\) (.*)$/); const who = m ? m[1] : C.who;
      return `<div class="say"><i class="av">${esc(who[0])}</i><div><b>${esc(who)}</b><p>${esc(m ? m[2] : l)}</p></div></div>`; }).join('')}
    ${open ? `<div class="sc-goals">${C.goals.map(g => `<span><i>${g.ic}</i>${esc(g.t)}</span>`).join('')}</div>` : ''}</div>`;
}
let nowMore = false;   // 이야기 카드: 나머지 목표 펼침
function nowCard() {
  const ch = ST.chapter(S);
  const urgent = E.paydayIn(S) <= 5 && E.monthlyWage(S) > S.player.gold ? { t: `${E.paydayIn(S)}일 뒤 급료 ${won(E.monthlyWage(S))} — 돈이 모자라다`, go: 'units' } : null;
  const urg = urgent ? `<button class="nowurg" data-act="todo-go" data-t="${urgent.go}"><b>급함</b>${esc(urgent.t)}</button>` : '';
  if (!ch) return urg;
  const { C, goals } = ch, done = goals.filter(g => g.done).length;
  // 2026-12-15 카드 높이 줄이기: 「나머지 목표」는 제목 줄에
  const more = !ch.ready && !nowMore && goals.length > 1 ? `<button class="nowmore" data-act="now-more" aria-label="나머지 목표 보기">나머지 ${goals.length - 1} ▾</button>` : '';
  const head = `<div class="nowh"><span class="nowno">第${C.no}章</span><b>${esc(C.title)}</b><small>${done}/${goals.length}</small>${more}<button class="sm nowtalk" data-act="story-talk" aria-label="이야기 다시 보기">話</button></div>`;
  if (ch.ready) return `<div class="nowc ready">${head}
    <button class="pri nowdone" data-act="story-done">장 마치기<small>보상 ${won(C.reward.gold)}${C.reward.box ? ` + ${['', '나무', '쇠', '금'][C.reward.box]} 상자` : ''}${ST.openedAt(ch.i + 1).length ? ` · 새 기능 ${ST.openedAt(ch.i + 1).length}가지 열림` : C.opens ? ` · ${esc(C.opens)}` : ''}</small></button></div>${urg}`;
  const i = goals.findIndex(g => !g.done), g = goals[i];
  return `<div class="nowc">${head}
    <button class="nowg" data-act="story-go" data-i="${i}"><i class="nowic">${g.ic}</i><span class="sp"><b>${esc(g.t)}</b>${g.sub ? `<small class="nowsub">${esc(g.sub(S))}</small>` : ''}<em class="bar"><i style="width:${pctOf(g)}%"></i></em></span><big class="num">${goalNum(g)}</big><span class="nowgo">가기 ›</span></button>
    <div class="nowl" ${nowMore ? '' : 'hidden'}>${goals.map((x, k) => k === i ? '' : `<button class="${x.done ? 'on' : ''}" data-act="story-go" data-i="${k}"><i>${x.done ? '✓' : x.ic}</i>${esc(x.t)}<small>${x.done ? '' : goalNum(x)}</small></button>`).join('')}</div></div>${urg}`;
}

let gq = 1;
function openGood(g, keepQ = false) {
  const c = S.player.city, own = S.player.cargo[g];
  // 처음 수량: 다른 곳에서 사 온 물건이면 가진 만큼(팔기), 아니면 10개(사기)
  if (!keepQ) gq = own && !E.resaleQ(S, c, g) ? own.q : Math.max(1, Math.min(10, E.maxBuy(S, c, g)));
  const maxB = E.maxBuy(S, c, g);
  const p = E.priceAt(S, c, g);
  const buyT = gq > 0 ? E.quoteBuy(S, c, g, gq) : 0;
  const sellQ = own ? Math.min(gq, own.q) : 0;
  const sellT = sellQ ? E.quoteSell(S, c, g, sellQ) : 0;
  const profit = sellQ ? sellT - own.cost * sellQ : 0;
  const tr = E.taxRate(S, c), sellTax = sellQ && tr < 1 ? Math.round(sellT / (1 - tr) * tr) : 0;
  // 살 때 목적지 미리보기: 이 수량을 아는 시세 중 가장 남는 도시에 팔면 (값 오르내림·그 도시 세금 넣음)
  const room = Math.max(0, E.cartCap(S) - E.cargoCount(S)), bd = XT.bestDest(S, g, Math.max(gq, 1));
  const dst = bd ? E.tradeEst(S, bd.c, g, gq) : null, bdFull = bd ? E.tradeEst(S, bd.c, g, Math.min(room, maxB)) : null;
  const preview = gq > 0 && maxB > 0 ? (bd && dst ? `<div class="card" style="margin-top:8px;padding:8px 10px"><div class="stat">${gq}개를 사서 <b>${esc(CITIES[bd.c].name)}</b>에 팔면 약 <b class="${dst.profit >= 0 ? 'up' : 'dn'}">${dst.profit >= 0 ? '+' : ''}${won(dst.profit)}</b> <span class="dim2">(${S.day === S.memory[bd.c].day ? '오늘' : `${S.day - S.memory[bd.c].day}일 전`} 시세 · 그곳 세금 ${E.pct(dst.tax)})</span></div>
      <div class="stat dim2">${bdFull.best < Math.min(room, maxB) ? `${bdFull.best}개까지만 사면 가장 많이 남는다` : `살 수 있는 ${bdFull.best}개를 다 사도 남는다`} (약 +${won(bdFull.bestProfit)})${gq > bdFull.best ? ' — <span class="dn">지금 수량은 너무 많다</span>' : ''}${E.priceStale(S, bd.c) ? ' · <span class="dn">본 뒤 큰 변화가 있어 달라졌을 수 있다</span>' : ''}</div>
      ${gq !== bdFull.best && bdFull.best > 0 ? `<button class="sm" style="margin-top:4px" data-act="q" data-set="${bdFull.best}">남는 만큼(${bdFull.best}개)으로</button>` : ''}</div>`
      : !Object.keys(S.memory || {}).some(x => x !== c) ? `<div class="dim2" style="margin-top:8px">아직 다른 도시 시세를 모른다. 특산품은 보통 이웃 도시에서 더 비싸게 팔린다 — 가 보면 어디가 남는지 여기에 나온다.</div>`   // 처음엔 아는 도시가 없어 「남길 곳이 없다」로 겁주지 않는다
      : `<div class="dim2" style="margin-top:8px">아는 시세로는 이 물건을 사서 남길 곳이 없다 (세금·값 내림까지 따지면).</div>`) : '';
  const mems = Object.keys(CITIES).filter(x => x !== c).map(x => ({ x, m: S.memory[x] })).filter(o => o.m);
  const best = mems.reduce((a, o) => !a || o.m.prices[g] > a.m.prices[g] ? o : a, null);
  openSheet(`<div class="row"><div class="gico">${GOODS[g].icon}</div><div class="sp"><h3>${GOODS[g].name}</h3><div class="muted">${goodTags(c, g)} 지금 시세 <b class="gold">${won(p)}</b></div></div></div>
    <div class="muted" style="margin-top:8px">${own ? `보유 ${own.q}개 · 평균 매입가 ${won(own.cost)}` : '가진 물건 없음'} · 살 수 있는 최대 ${maxB}개</div>
    ${(() => { const n = E.cargoCount(S), land = E.landCap(S), sp = E.cartCap(S) - land; if (!sp) return ''; const lr = Math.max(0, land - n);
      return `<div class="dim2" style="margin-top:4px">수레(육로) ${land}칸 · 배 짐칸 +${sp} — ${n + gq > land ? `<b class="cwarn">이만큼 사면 짐 ${n + gq}개라 뱃길로만 갈 수 있다</b>` : `육로로도 갈 수 있다 (육로 남은 칸 ${lr - gq})`}</div>${lr > 0 && lr < maxB && gq !== lr ? `<button class="sm" style="margin-top:4px" data-act="q" data-set="${lr}">육로 칸까지만 (${lr}개)</button>` : ''}`; })()}
    <div class="qty"><button data-act="q" data-d="-10">−10</button><button data-act="q" data-d="-1">−1</button><div class="n num">${gq}</div><button data-act="q" data-d="1">+1</button><button data-act="q" data-d="10">+10</button></div>
    <div class="row"><button class="sm sp" data-act="q" data-set="${maxB}">살 수 있는 만큼</button>${own ? `<button class="sm sp" data-act="q" data-set="${own.q}">가진 것 전부</button>` : ''}</div>
    <div class="two">
      <button class="pri" data-act="buy" data-g="${g}" ${gq < 1 || gq > maxB ? 'disabled' : ''}>사기<small>${gq > 0 ? won(buyT) : '-'}</small></button>
      <button data-act="sell" data-g="${g}" ${sellQ < 1 ? 'disabled' : ''}>팔기 ${sellQ ? sellQ + '개' : ''}<small>${sellQ ? `${won(sellT)} · <span class="${profit >= 0 ? 'up' : 'dn'}">${profit >= 0 ? '+' : ''}${profit.toLocaleString()}</span>${sellTax ? ` · 세금 ${won(sellTax)}` : ''}` : '-'}</small></button>
    </div>${preview}
    ${flowLine(c, g)}${flagLine(c, g)}${ON.isOnline?.() && ST.isOpen(S, 'order') ? `<button class="sm" style="width:100%;margin-top:6px" data-act="on-ord-post" data-g="${g}">구매 의뢰 넣기 (동료가 가져다주면 돈을 받는다)</button>` : ''}${E.resaleQ(S, c, g) ? `<div class="dim2 resale">방금 여기서 산 ${E.resaleQ(S, c, g)}개는 이곳에 되팔면 산 값의 ${Math.round(E.RESALE * 100)}%까지만 받는다. 다른 도시에 가서 팔자.</div>` : ''}
    <div class="sec" style="margin:16px 0 4px">기억하는 다른 도시 시세</div>
    ${mems.length ? `<div class="mem">${mems.map(o => `<span>${CITIES[o.x].name}</span><span class="num ${o === best ? 'best' : ''}">${won(o.m.prices[g])}</span><span class="dim2">${S.day - o.m.day}일 전</span>`).join('')}</div>` : '<div class="dim2">아직 다른 도시에 가 보지 않았다.</div>'}
    <div class="dim2" style="margin-top:8px">많이 사면 값이 오르고, 많이 팔면 값이 내려간다. 이곳에서 팔 때 세금 ${E.pct(tr)} <button class="sm" data-act="tax-info">내역</button></div>`);
  openSheet.g = g;
}

// ---------------- 주점 ----------------
const CHATTER = [
  '요즘 산길에 도적이 들끓는다더군.', '왜관 쪽 배들이 부쩍 늘었어.', '남만 상인들이 향신료를 싣고 왔다지?',
  '북쪽 여진 기병들이 용병 일을 찾아 내려왔다네.', '산에서 도깨비불을 봤다는 사람이 있더라고.', '인삼은 바다 건너가면 금값이라지.',
];
function renderTavern() {
  const c = S.player.city, C = S.cities[c];
  const rivalsHere = S.rivals.filter(r => r.city === c && !r.travel).map(r => RIVALS.find(x => x.id === r.id));
  const free = E.freeRumorHere(S);
  const lack = E.missingRoles(S);
  const offers = C.tavern.map((o, i) => {
    const T = UNITS[o.tid], st = E.unitStats(S, { tid: o.tid, lv: o.lv, promoted: false });
    const rec = lack.includes(roleOf(T)) ? `<span class="rectag">일행에 없는 ${ROLES[roleOf(T)].name}</span>` : '';
    return `<div class="offer ${T.rarity === 3 ? 'r3' : ''} ${o.wander ? 'wander' : ''}">${portrait(o.tid, T)}
      <div class="sp">${o.wander ? '<div class="wtag">떠돌이 장수 · 열흘 안에 떠남</div>' : ''}<b>${esc(T.name)}</b> ${stars(T.rarity)} <span class="dim2">${RARITY[T.rarity]}</span>${rec}
        <div class="stat">${roleTag(T)} · Lv${o.lv} · 체력 ${st.hp} · 공격 ${st.atk} · 방어 ${st.def}</div>
        <div class="stat">필살기 「${SKILLS[T.skill].name}」 · 월급 ${won(T.wage)}</div></div>
      <button class="pri sm" data-act="hire" data-i="${i}">${won(E.hirePrice(o, S))}</button></div>`;
  }).join('');
  const fest = EG.festival(S), owl = EG.nightOwl(S);
  const eggs = (fest && !EG.egg(S).fest[fest.key] ? `<div class="card egg"><b>${fest.name}</b><p class="serif">주모가 웃으며 떡 한 접시를 내온다. "오늘 같은 날은 그냥 드시오."</p><button class="pri" data-act="egg-tteok">떡을 나눠 먹는다</button></div>` : '')
    + (owl ? `<div class="card egg"><b>잠 못 드는 거간꾼</b><p class="serif">"${esc(owl)}"</p></div>` : '')
    + (EG.potatoHere(S) ? `<div class="card egg"><b>옷차림이 이상한 상인</b><p class="serif">"이 감자란 것을 사겠소? 아직 이 땅에는 없는 물건이오."${S.player.egg?.potato ? ` <span class="dim2">(가진 감자 ${S.player.egg.potato}개)</span>` : ''}</p><button data-act="egg-potato">감자 사기 (100냥)</button></div>` : '');
  const sfest = SEA.seasonFest(S.day), fdone = sfest && (S.player.fest ??= {})[sfest.key];
  const festCard = sfest && !fdone ? `<div class="card egg fest"><b>${esc(sfest.name)}</b><p class="serif">${esc(sfest.text)}</p><button class="pri" data-act="sfest">${sfest.id === 'ssireum' ? '씨름판에 나간다 (300냥)' : sfest.id === 'chilseok' ? '소문을 듣는다' : '함께한다'}</button></div>` : '';
  // 2026-12-15 자주 쓰는 차례로: 고용 → 의뢰판 → 주모와 객주
  return festCard + eggs + `<div class="sec">고용할 수 있는 용병 · ${S.units.length}/${E.rosterCap(S)}명</div>
    ${offers || '<div class="empty">지금은 일자리를 찾는 용병이 없다. 열흘마다 새로 온다.</div>'}
    <div class="dim2 hint" style="margin:4px 12px">떠돌이 장수는 아주 드물게(일행 최고 Lv40부터) 들르고 몸값이 비싸다. 이순신 같은 역사 인물은 일반 병종을 전설까지 키워야 만난다.</div>
    ${XT.questSection()}
    <div class="sec">주모와 객주</div>
    <div class="card"><div class="muted serif">"${esc(lastRumor || CHATTER[(S.day + c.length) % CHATTER.length])}"</div>
      <div class="row" style="margin-top:10px">
        ${free ? '<button class="pri sp" data-act="rumor" data-free="1">공짜 소문 듣기</button>' : ''}
        <button class="sm" data-act="rumor">소문 사기 ${won(E.rumorCost(S))}</button>
        <button class="sm" data-act="price-rumor">모든 도시 시세 듣기 ${won(E.priceRumorCost(S))}</button></div>
      <div class="dim2 hint" style="margin-top:6px">소문은 앞으로 터질 시세 변동, 요괴 출현, 전쟁 소식을 먼저 알려 준다.</div></div>
    ${rivalsHere.length ? `<div class="dim2" style="margin:8px 12px">같은 주막: ${rivalsHere.map(R => `<b>${esc(R.name)}</b>`).join(', ')} — "${esc(rivalsHere[0].lines[S.day % rivalsHere[0].lines.length])}"</div>` : ''}`;
}

// ---------------- 관청 ----------------
// 관청: 내 깃발과 남의 깃발
function flagCard() {
  const rows = Object.keys(CITIES).map(c => ({ c, f: ON.flagOf(c) })).filter(x => x.f), lost = ON.flagLost(S);
  if (!rows.length && !lost.length) return '';
  return `<div class="sec">도시 깃발</div><div class="card"><div class="mem">${rows.map(({ c, f }) => `<span>${f.mine ? '<b class="gold">⚑</b>' : '⚑'} ${esc(CITIES[c].name)}</span><span>${esc(f.name)}</span><span class="num dim2">${won(f.v)}</span>`).join('')}</div>
    ${lost.length ? `<div class="mem" style="margin-top:8px">${lost.map(x => `<span class="dim2">내 투자 ${esc(CITIES[x.c].name)}</span><span style="color:#e07a5f">${esc(x.why || '깃발 없음')}</span><span class="num dim2">${won(x.v)}</span>`).join('')}</div>` : ''}
    <div class="dim2" style="margin-top:6px">도시마다 투자 1위(같으면 먼저 채운 사람)가 깃발 주인이다. 깃발 주인은 그 도시 특산품을 ${Math.round((1 - MONOPOLY.discount) * 100)}% 싸게 산다. 투자는 장터 › 상관에서.</div></div>`;
}
function renderOffice() {
  const c = S.player.city, owner = S.cities[c].owner;
  const r = E.rankOf(S, owner), merit = S.player.merit[owner];
  const next = RANK_MERIT[r + 1];
  let html = `<div class="sec">${esc(FACTIONS[owner].name)} 관청</div>
    <div class="card"><div class="row"><b class="sp">내 관직: ${esc(E.rankName(S, owner))}</b>${fTag(owner)}</div>
      <div class="stat">공적 ${merit}${next ? ` / 다음 관직까지 ${next}` : ' (최고 관직)'} · 이곳 세금 ${Math.round(E.taxRate(S, c) * 100)}%</div>
      ${next ? `<div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, 100 * merit / next)}%"></i></div>` : ''}
      ${E.rankBlock(S, owner) ? `<div class="gold" style="margin-top:6px">다음 관직 조건: ${esc(E.rankBlock(S, owner))}${merit >= next ? ' (공적은 채움)' : ''}</div>${RANK_REQ[r + 1]?.key === 'event' ? '<button class="sm" style="margin-top:6px" data-act="go-explore">견문 보러 가기</button>' : ''}` : ''}
      <div class="dim2 hint" style="margin-top:6px">관직이 오르려면 공적과 함께 조건이 필요하다 (2단계: 이 나라 도시의 견문 사건 해결, 3단계: 참전, 4단계: 공성·수성 승리. 전쟁을 하지 않는 중립국은 어느 전쟁이든 참전·승리하면 된다). 공적은 그 나라 사냥터에서 이길 때마다 1씩, 보스·의뢰·전쟁에서 더 많이 쌓인다. 관직이 오르면 세금이 줄고, 거느릴 용병(단계마다 +3)과 출전 파티(2·3·4단계에서 6·7·8명)가 늘며, 높은 관직이면 특산품 독점과 장수 지휘가 열린다.</div>
      ${E.hostile(S, owner) ? `<div class="up" style="margin-top:6px">이 나라는 당신을 적으로 여긴다. 세금 ${Math.round(E.taxRate(S, c) * 100)}%.</div>` : ''}</div>`;
  const wars = S.wars.filter(w => w.att === owner || w.def === owner || w.side);
  for (const w of wars) {
    const attP = (w.progress + 100) / 2;
    html += `<div class="sec">전쟁</div><div class="card war">
      <h4>${esc(FACTIONS[w.att].name)}의 ${esc(CITIES[w.city].name)} 침공</h4>
      <div class="row dim2"><span class="sp">${esc(FACTIONS[w.att].name)} (공격)</span><span>${esc(FACTIONS[w.def].name)} (수비)</span></div>
      <div class="prog"><i style="left:0;width:${attP}%;background:${factionColor(w.att)}"></i><i style="left:${attP}%;right:0;background:${factionColor(w.def)}"></i></div>
      <div class="dim2">${S.day - w.start}일째 · 가운데 선을 넘어 끝까지 밀면 승리. 무기·화약·쌀·약재 값이 뛰었다. <span class="hint">도시 주인은 바뀌지 않는다. 이긴 나라는 이 도시에서 ${E.WAR_SPOIL.days}일 동안 자기 나라 관직 상인의 세금을 ${E.spoilPct}%p 깎는다(공격 쪽이 이기면 약탈로 특산품도 준다). 이긴 편 참전자: 2,000냥·공적 40·승전 상자(이번 전쟁 공적 50부터 쇠, 150부터 금)·이 도시 세금 없음 ${E.WAR_SPOIL.days}일.</span></div>`;
    // v0.19 참전 하나로: 고르기(정식 참전·용병 계약) → 임무 → 결전 준비(작전) → 결전
    if (!w.side && (w.att === owner || w.def === owner)) {
      const enemy = w.att === owner ? w.def : w.att;
      html += `<div class="dim2" style="margin-top:10px">참전 방식을 고른다</div><div class="two">
        <button class="pri" data-act="join" data-w="${w.id}">정식 참전<small>공적이 크다 · ${esc(FACTIONS[enemy].name)} 세금이 무거워짐</small></button>
        ${LV.mercButton(w, owner)}</div>`;
    } else if (w.side && E.mySide(w) === owner) {
      html += `<div class="muted" style="margin-top:8px">${w.merc ? '용병 계약으로 ' : ''}참전 중 · 이번 전쟁 공적 ${w.warMerit}</div>
        <div class="two"><button data-act="mission" data-w="${w.id}">전투 임무<small>하루 · 공적 +12</small></button>
        <button data-act="supply" data-w="${w.id}">군수품 납품<small>시세보다 15% 비싸게</small></button></div>
        ${LV.warPlan(w, owner)}
        ${!w.siegeDone ? `<button class="warn" style="width:100%;margin-top:8px" data-act="siege" data-w="${w.id}" ${w.warMerit < 20 ? 'disabled' : ''}>${w.side === 'att' ? '공성전' : '수성전'}: 적장과 결전${w.warMerit < 20 ? ' (공적 20 필요)' : ''}</button>` : ''}
        ${LV.bigButton(w)}`;
    } else if (w.side) html += `<div class="muted" style="margin-top:8px">${esc(FACTIONS[E.mySide(w)].name)} 편으로 참전 중. 그 나라 관청에서 임무를 받는다.</div>`;
    html += '</div>';
  }
  const pw = S.plannedWar;
  if (pw && pw.known) html += `<div class="card war"><b>소문</b> · ${esc(jo(FACTIONS[pw.att].name, '이', '가'))} ${esc(CITIES[pw.city].name)} 침공을 준비 중. 무기와 화약을 미리 사 두면 큰돈이 된다.</div>`;
  if (!wars.length) html += '<div class="empty">지금은 이 나라에 전쟁이 없다.</div>';
  html += LV.officeExtra(owner);
  html += flagCard();
  html += `<div class="sec">나라별 관계</div><div class="card">${Object.keys(FACTIONS).map(f => `<div class="row"><span class="sp">${fTag(f)} ${esc(E.rankName(S, f))}</span><span class="dim2">공적 ${S.player.merit[f]}${E.hostile(S, f) ? ' · <span class="up">적대</span>' : ''} · 국력 ${E.factionPower(S, f)}</span></div>`).join('')}</div>`;
  return html;
}

// ---------------- 의원·절 ----------------
function renderTemple() {
  const instant = E.healCost(S, true), rest = E.healCost(S, false);
  const seals = S.player.seals.map(b => `<div class="offer" style="border-color:var(--gold2)">${portrait(b, UNITS[b])}
    <div class="sp"><b>${esc(UNITS[b].name)}의 봉인석</b> ${stars(4)}<div class="stat">해봉하면 전설 용병이 된다.</div></div>
    <button class="pri sm" data-act="unseal" data-b="${b}">해봉 ${won(UNSEAL_COST)} · 영석 ${UNSEAL_SPIRIT}</button></div>`).join('');
  return `<div class="sec">일행의 상태</div>${unitGrid(hurtOrder(E.partyUnits(S)), false)}
    <div class="sec">치료</div>
    <div class="card"><div class="two" style="margin-top:0">
      <button class="pri" data-act="heal" data-i="1" ${instant ? '' : 'disabled'}>의원 치료<small>바로 · ${instant ? won(instant) : '다친 이 없음'}</small></button>
      <button data-act="heal" data-i="0" ${rest ? '' : 'disabled'}>여관에서 하루 쉬기<small>하루 · ${rest ? (S.player.gold < rest ? `가진 돈 전부(${won(Math.max(0, S.player.gold))})` : won(rest)) : '다친 이 없음'}</small></button></div>
      <div class="dim2 hint" style="margin-top:6px">길을 걸을 때도 하루에 체력 10%씩 회복한다.</div></div>
    <div class="sec">봉인석</div>${seals || `<div class="empty">깊은 골의 요괴 보스를 쓰러뜨리면 아주 드물게(${Math.round(E.SEAL_CHANCE * 100)}%) 봉인석을 얻는다. 해봉에는 ${won(UNSEAL_COST)}과 영석 ${UNSEAL_SPIRIT}개가 든다.</div>`}`;
}

// ---------------- 지도 ----------------
let mapZoom = 1;
try { mapZoom = +(localStorage.getItem('cheonsang.mapzoom') || 1); } catch (e) { /* */ }
// 확대했을 때 지금 있는 도시가 보이게 스크롤
function scrollMap() {
  const el = document.querySelector('.map.zoom'); if (!el) return;
  const C = CITIES[S.player.city], sv = el.querySelector('svg');
  const fx = (C.x - MAP_BOX.x) / MAP_BOX.w, fy = (C.y - MAP_BOX.y) / MAP_BOX.h;
  el.scrollLeft = fx * sv.clientWidth - el.clientWidth / 2; el.scrollTop = fy * sv.clientHeight - el.clientHeight / 2;
}
// 경험치 덤 알림 (새 시대): 쉬어 온 기운 남은 판수, 따라잡기, 지원군
function expBonusLine(s) {
  const L = E.expBonus(s, E.guestOn(s)).map(b => b.k === 'rest' ? `💤 쉬어 온 기운 ×2 (${s.player.rest.pool}판 남음)` : b.k === 'behind' ? '🏃 따라잡기 +50%' : '🤝 함께 싸움 +30%');
  return L.length ? `<div class="card dim2" style="padding:6px 10px">경험치 덤: <b class="gold">${L.join(' · ')}</b></div>` : '';
}
function renderMap() {
  const here = S.player.city;
  const adj = E.neighbors(here).map(n => n.to);
  // 휘어 지나갈 점(via)이 있으면 그 점을 지나는 곡선으로 (뱃길이 땅을 가로지르지 않게)
  const routes = ROUTES.map(([a, b, , sea, via]) => { const on = a === here || b === here, A = CITIES[a], Bc = CITIES[b];
    const d = via ? `M${A.x} ${A.y} Q${2 * via[0] - (A.x + Bc.x) / 2} ${2 * via[1] - (A.y + Bc.y) / 2} ${Bc.x} ${Bc.y}` : `M${A.x} ${A.y} L${Bc.x} ${Bc.y}`;
    return `<path class="${sea ? 'sea-route' : ''}" d="${d}" fill="none" stroke="${sea ? '#f2f8ff' : '#4a2c0c'}" stroke-width="${on ? 3 : 2}" stroke-linecap="round" stroke-dasharray="${sea ? '6 4' : ''}" opacity="${on ? 1 : .45}" ${on ? 'filter="url(#glow)"' : ''}/>`; }).join('');
  // 친구 흔적: 최근 이틀 동료가 지나간 길 (같은 길은 한 번만, 이름은 가장 최근 사람)
  const rd = new Map(ROUTES.map(([a, b, , , via]) => { const A = CITIES[a], Bc = CITIES[b]; return [[a, b].sort().join('|'), via ? `M${A.x} ${A.y} Q${2 * via[0] - (A.x + Bc.x) / 2} ${2 * via[1] - (A.y + Bc.y) / 2} ${Bc.x} ${Bc.y}` : `M${A.x} ${A.y} L${Bc.x} ${Bc.y}`]; }));
  const trails = new Map(); for (const x of (ON.friendTrails?.() || []).sort((p, q) => q.t - p.t)) { const k = [x.a, x.b].sort().join('|'); if (rd.has(k) && !trails.has(k)) trails.set(k, x); }
  const trailSvg = [...trails].map(([k, x]) => `<path class="trail" d="${rd.get(k)}" fill="none"><title>${esc(x.name)} 상단이 지나간 길</title></path>`).join('');
  // 바로 갈 수 있는 도시 이름 옆에 걸리는 날 수 (막힌 길은 ✕)
  const dayOf = to => { const r = E.routeInfo(S, to); return !r ? '' : r.blocked ? ' ✕' : ` ${r.days}일`; };
  const jps = new Map(E.jackpots(S).map(e => [e.city, e.jp]));   // 대박(大)·헐값(廉) 표시
  const bases = ON.baseMarks(S);   // 본거지(家): 나와 동료
  const sgCity = ON.siegeCity();   // 이번 주 원정 요새(城)
  const qCities = new Set(QU.ensureQuests(S).active.map(q => QU.questTarget(q)));   // 맡은 의뢰 목적지(依)
  const cities = Object.entries(CITIES).map(([id, C]) => {
    const own = S.cities[id].owner, w = S.wars.find(x => x.city === id);
    return `<g class="city ${adj.includes(id) ? 'adj' : ''}" data-act="city" data-c="${id}">
      <circle cx="${C.x}" cy="${C.y}" r="22" fill="transparent"/>
      ${id === here ? `<circle class="here-ring" cx="${C.x}" cy="${C.y}" r="12" fill="none" stroke="#f1cf7a" stroke-width="2"/><circle cx="${C.x}" cy="${C.y}" r="15" fill="none" stroke="#f1cf7a" stroke-width="3" filter="url(#glow)"/>` : ''}
      ${adj.includes(id) ? `<circle cx="${C.x}" cy="${C.y}" r="14" fill="none" stroke="#f1cf7a" stroke-width="1.5" stroke-dasharray="3 3"/>` : ''}
      <circle cx="${C.x}" cy="${C.y + 1.5}" r="9.5" fill="#000" opacity=".45"/>
      <circle cx="${C.x}" cy="${C.y}" r="9" fill="${factionColor(own)}" stroke="#f3e7cf" stroke-width="1.5"/>
      <circle cx="${C.x - 2.5}" cy="${C.y - 3}" r="3" fill="#fff" opacity=".35"/>
      ${(() => { const nm = C.name + (adj.includes(id) ? dayOf(id) : ''), w = nm.replace(/ /g, '').length * 11.5 + (nm.includes('일') ? 2 : 6), west = C.lab === 'w', tx = west ? C.x - 13 : C.x, ty = west ? C.y + 4 : C.y + 23;
        return `<rect x="${west ? tx - w + 3 : tx - w / 2}" y="${ty - 11}" width="${w}" height="15" rx="4" fill="#0b0806" opacity=".55"/><text x="${tx}" y="${ty}" text-anchor="${west ? 'end' : 'middle'}" font-size="11.5" fill="#f3e7cf" stroke="#0b0806" stroke-width="2.5">${esc(C.name)}${nm !== C.name ? `<tspan fill="#f1cf7a" font-size="10">${esc(nm.slice(C.name.length))}</tspan>` : ''}</text>`; })()}
      ${w ? `<text x="${C.x + 14}" y="${C.y - 10}" font-size="15">⚔</text>` : ''}
      ${(() => { const wk = SEA.weatherOf(S.day, id); return wk === 'clear' ? '' : `<text class="wmk" x="${C.x + 11}" y="${C.y + 4}" font-size="11">${SEA.WEATHER[wk].icon}</text>`; })()}
      ${qCities.has(id) ? `<text class="qmk" x="${C.x - 24}" y="${C.y + 6}" font-size="13">依</text>` : ''}
      ${S.player.dest === id ? `<circle class="destring" cx="${C.x}" cy="${C.y}" r="17" fill="none" stroke="#7fd6ff" stroke-width="2" stroke-dasharray="4 3"/>` : ''}
      ${(() => { const f = ON.flagOf(id); return f ? `<text class="flagm ${f.mine ? 'mine' : ''}" x="${C.x - 8}" y="${C.y - 12}" font-size="12">⚑</text>` : ''; })()}
      ${bases[id]?.some(b => b.mine) ? `<path class="baseroof" d="M${C.x - 5.5} ${C.y + 0.5} L${C.x} ${C.y - 5} L${C.x + 5.5} ${C.y + 0.5} M${C.x - 3.5} ${C.y} V${C.y + 4.5} H${C.x + 3.5} V${C.y}"/>` : ''}
      ${sgCity === id ? `<text class="sgm" x="${C.x + 12}" y="${C.y - 8}" font-size="13">城</text>` : ''}
      ${jps.has(id) ? `<text class="jpm" x="${C.x - 24}" y="${C.y - 8}" font-size="14">${jps.get(id) === 'boom' ? '大' : '廉'}</text>` : ''}
    </g>`;
  }).join('');
  const nearHunt = Object.entries(HUNTS).filter(([, H]) => H.city === here).sort((a, b) => a[1].lv0 - b[1].lv0);
  const tierOf = H => H.polar ? ['극지', 't5'] : H.yokai ? ['요괴', 't5'] : H.lv0 <= 10 ? ['초급', 't1'] : H.lv0 <= 25 ? ['중급', 't2'] : H.lv0 <= 48 ? ['상급', 't3'] : ['고급', 't4'];
  const myLv = Math.max(1, ...E.partyUnits(S).map(u => u.lv));
  const sight = S.sightings.filter(x => x.known);
  const huntCard = ([h, H]) => {
    const st = S.hunts[h], bossOk = E.bossAvailable(S, h);
    const [tn, tc] = tierOf(H), bossWord = H.den ? '두령' : H.field ? '우두머리' : '보스', fit = H.lv > myLv + 8 ? ' <span class="tag war">버거움</span>' : H.lv < myLv - 25 ? ' <span class="tag">쉬움</span>' : '';
    return `<div class="card"><div class="hunt"><div class="sp"><h4><span class="htier ${tc}">${tn}</span> ${esc(H.name)}${fit}</h4>
      <div class="stat">적 레벨 ${Math.round(shiftLv(H.lv, st.stage * 2))} 안팎 · ${bossWord} ${esc(E.foeName(H.boss))} Lv${H.bossLv}${st.beaten ? ' ✓' : ''}</div>
      <div class="dim2">${H.foes.map(f => esc(ENEMIES[f].name)).join(' · ')}${H.chief ? ` · 두목 ${esc(ENEMIES[H.chief].name)}` : ''}</div>
      <div class="pips" style="margin-top:6px">${Array.from({ length: HUNT_STAGES }, (_, i) => `<i class="${i < st.stage ? 'on' : ''}"></i>`).join('')}</div></div>
      <div style="display:grid;gap:6px"><button class="pri sm" data-act="hunt" data-h="${h}">${H.den ? '토벌' : '사냥'} (하루)</button>
      <button class="warn sm" data-act="boss" data-h="${h}" ${bossOk ? '' : 'disabled'}>${bossWord} 도전</button></div></div>
      <div class="dim2" style="margin-top:6px">${bossOk ? (H.den ? '두령이 산채 깊은 곳에 있다. 잡으면 현상금 ' + won(E.bountyOf(S, ENEMIES[H.boss].bounty)) + '.' : H.field ? '우두머리가 나타났다. 잡으면 현상금 ' + won(E.bountyOf(S, ENEMIES[H.boss].bounty)) + '.' : `보스가 기다리고 있다.${H.yokai && !S.units.some(u => u.tid === H.boss) && !S.player.seals.includes(H.boss) ? ` 잡으면 ${Math.round(E.SEAL_CHANCE * 100)}% 확률로 봉인석을 얻는다.` : ''}`) : ''}</div></div>`;
  };
  // 초반 정리: 일행보다 20레벨 넘게 센 사냥터는 아래로 접는다 (하나는 다음 목표로 남김)
  const far = H => H.lv > myLv + 20 && !S.hunts[Object.keys(HUNTS).find(k => HUNTS[k] === H)]?.stage;
  const nearL = nearHunt.filter(([, H]) => !far(H)), farL = nearHunt.filter(([, H]) => far(H));
  if (!nearL.length && farL.length) nearL.push(farL.shift());
  const easeN = S.player.huntEase > 0 ? S.player.huntEase : 0, heroU = S.units.find(E.isHero);
  const easeCard = easeN ? `<div class="card"><div class="hint">연달아 져서 「가기」가 당분간 낮은 사냥터를 짚는다 (${easeN}번 더 이기면 원래대로). 대장간에서 장비를 만들고 강화하면 다시 올라설 수 있다.</div>${heroU ? `<button class="sm" style="margin-top:6px" data-act="equip" data-u="${heroU.uid}">대장간 가기</button>` : ''}</div>` : '';
  const huntCards = easeCard + nearL.map(huntCard).join('') + (farL.length ? `<details class="farhunt"><summary class="dim2">더 높은 사냥터 ${farL.length}곳 (적 레벨 ${Math.round(farL[0][1].lv)}~) ▸</summary>${farL.map(huntCard).join('')}</details>` : '');
  requestAnimationFrame(scrollMap);
  const B = MAP_BOX;
  // 2026-12-15 사냥터 바로가기: 지도 위에 알맞은 사냥터 하나와 「다른 사냥터」 (목록은 지도 아래라 한참 내려야 했다)
  const pick = [...nearL].reverse().find(([, H]) => H.lv <= myLv + 8) || nearL[0];
  const quick = pick ? `<div class="card huntq"><div class="sp"><b>${esc(pick[1].name)}</b><small class="dim2">적 Lv${Math.round(shiftLv(pick[1].lv, S.hunts[pick[0]].stage * 2))} · 점 ${S.hunts[pick[0]].stage}/${HUNT_STAGES}</small></div>
      <button class="pri sm" data-act="hunt" data-h="${pick[0]}">${pick[1].den ? '토벌' : '사냥'}</button><button class="sm" data-act="hunt-list" aria-label="다른 사냥터 보기">다른 곳${nearHunt.length > 1 ? ' ' + (nearHunt.length - 1) : ''} ↓</button></div>` : '';
  return `${XT.destCard()}${quick}<div class="mapbox"><button class="sm mapzoom" data-act="mapzoom">${mapZoom > 1 ? '전체 보기' : '확대'}</button><div class="map ${mapZoom > 1 ? 'zoom' : ''}"><svg viewBox="${B.x} ${B.y} ${B.w} ${B.h}">
      <image href="${B.img}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" preserveAspectRatio="none"/>
      <defs><filter id="glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      ${MAP_LABELS.map(([t, x, y, sz, v, sea]) => `<text class="natl ${sea ? 'sea' : ''}" x="${x}" y="${y}" font-size="${sz}" text-anchor="middle">${v ? [...t].map((ch, i) => `<tspan x="${x}" dy="${i ? sz * 1.05 : 0}">${ch}</tspan>`).join('') : t}</text>`).join('')}
      <circle class="egg-sea" cx="${EG.ISLE.x}" cy="${EG.ISLE.y}" r="18" fill="transparent"/>${routes}${trailSvg}${cities}</svg></div></div>
    <div class="row" style="margin:6px 12px"><span class="dim2 sp">점선 테두리 도시는 바로 갈 수 있는 곳. 파란 점선은 뱃길(뱃삯 ${won(E.ferryFee(S))}).</span><button class="sm" data-act="price-table">시세 비교표</button></div>
    ${sight.length ? `<div class="sec">출몰 소문</div>${sight.map(x => `<div class="card war">${esc(HUNTS[x.hunt].name)}(${esc(CITIES[HUNTS[x.hunt].city].name)})에 ${esc(E.foeName(x.boss))} 출현 · ${x.until - S.day}일 남음</div>`).join('')}` : ''}
    ${LV.mapCards()}
    <div class="sec">근처 사냥터·산채</div><div class="dim2 hint">한 곳에서 ${HUNT_STAGES}번 이기면(점 ${HUNT_STAGES}개) 우두머리·두령·보스가 나타난다. 소문으로 출현을 들으면 바로 도전할 수 있다. 「버거움」은 일행보다 적이 훨씬 세다는 뜻이다.</div>${expBonusLine(S)}${huntCards || `<div class="empty">이 도시 근처엔 사냥터가 없다.</div>`}
    <div class="dim2 hint" style="margin:8px 12px">시련의 탑·대요괴는 위의 「도전」, 이번 주 원정은 동료 › 함께에 있다.</div>`;
}

function openCity(id) {
  const here = S.player.city, r = E.routeInfo(S, id), C = CITIES[id], m = S.memory[id];
  let body;
  if (id === here) body = '<p class="muted">지금 머무는 곳이다.</p>';
  else if (r) body = `<p>${r.sea ? '뱃길' : '육로'} ${r.days}일${r.fee ? ` · 뱃삯 ${won(r.fee)}` : ''}${r.sea ? '' : ' · 도적을 만날 수 있음'}</p>
    <button class="pri" style="width:100%" data-act="go" data-c="${id}">떠나기</button>`;
  else {
    const rt = XT.routeTo(id);
    body = rt ? `<p>이웃 도시를 거쳐 약 ${rt.days}일<br><span class="dim2">${rt.hops.map(c => esc(CITIES[c].name)).join(' → ')}</span></p>
      <div class="two"><button data-act="dest" data-c="${id}">${S.player.dest === id ? '안내 중' : '길 안내 켜기'}</button><button class="pri" data-act="go" data-c="${rt.next}">${esc(ro(CITIES[rt.next].name))} 출발</button></div>`
      : '<p class="muted">지금은 갈 길이 막혀 있다.</p>';
  }
  body += `<div class="sec" style="margin:12px 0 4px">이 도시 세금</div>${XT.taxHtml(S, id, true)}${id === here ? '<button class="sm" style="margin-top:6px" data-act="tax-info">세금 내역·줄이는 법</button>' : ''}`;
  const spec = Object.keys(GOODS).filter(g => PRICE_MULT[id][g] < 0.9);
  if (spec.length) body += `<div class="stat" style="margin-top:8px">특산(싸게 삼): ${spec.map(g => GOODS[g].name).join(', ')}</div>`;
  const myCargo = Object.entries(S.player.cargo).filter(([, x]) => x.q > 0);
  if (m && myCargo.length && id !== here) body += `<div class="sec" style="margin:12px 0 4px">내 짐을 여기서 다 팔면 <small class="dim2">${S.day - m.day}일 전 시세 · 세금·값 내림 넣음</small></div><div class="mem">${myCargo.map(([g, x]) => { const net = E.estSell(S, id, g, m.prices[g], m.st?.[g], x.q), d = net - x.cost * x.q;
    return `<span>${GOODS[g].name} ${x.q}개</span><span class="num">${won(net)}</span><span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${won(d)}</span>`; }).join('')}</div>`;
  let mem = '';
  if (m) {
    const list = Object.keys(GOODS).sort((a, b) => m.prices[b] / GOODS[b].base - m.prices[a] / GOODS[a].base);
    mem = `<div class="sec" style="margin:14px 0 4px">${S.day - m.day}일 전 시세 (비싼 순)</div><div class="mem">${list.slice(0, 6).map(g => `<span>${GOODS[g].name}</span><span class="num">${won(m.prices[g])}</span><span class="dim2">${PRICE_MULT[id][g] < 0.9 ? '특산' : ''}</span>`).join('')}</div>`;
  }
  openSheet(`<h3>${esc(C.name)} <small class="muted">${esc(C.hanja)}</small> ${fTag(S.cities[id].owner)}</h3>${cityChips(id)}${body}${cityHunts(id)}${mem}`);
}
// 도시 창 맨 위: 지도 아이콘(⚑ ⚔ 大·廉 城 依 날씨)의 내용을 짧은 칩으로, 누르면 자세히 (2026-12-15)
// 2026-12-15 가는 데 걸리는 날 vs 사건이 남은 날
function reachTxt(id, e) {
  if (id === S.player.city) return '';
  const d = XT.routeTo(id)?.days; if (d == null) return '';
  const left = e.end - S.day - d;
  return left > 0 ? ` · 여기서 약 ${d}일, 닿으면 ${left}일 남음` : ` · 여기서 약 ${d}일 — <b class="dn">도착 전에 끝남</b>`;
}
function cityChips(id) {
  const fN = f => FACTIONS[f]?.name || f, out = [];
  const f = ON.flagOf(id);
  if (f) out.push(['⚑', f.mine ? '내 깃발' : `${f.name} 깃발`, `${f.mine ? '이 도시 투자 1위는 내 상단이다. 깃발이 꽂힌 도시는 특산품 매매에 덤이 붙는다.' : `동료 ${esc(f.name)} 상단이 이 도시 투자 1위다. 더 많이 투자하면 깃발을 가져올 수 있다.`}`, f.mine ? 'mine' : '']);
  const w = S.wars.find(x => x.city === id);
  if (w) { const sea = ROUTES.some(r => (r[0] === id || r[1] === id) && r[3]);
    out.push(['⚔', `${fN(w.att)} 공격 중`, `${QU.josa(fN(w.att), '이', '가')} ${fN(w.def)}의 ${esc(QU.josa(CITIES[id].name, '을', '를'))} 치고 있다 · ${S.day - w.start + 1}일째 · 공격 쪽 기세 ${Math.round((w.progress + 100) / 2)}%${sea ? ' · 뱃길 봉쇄(대형 정크 이상이면 뚫고 감)' : ''}. ${w.side ? `나는 ${fN(E.mySide(w))} 편으로 참전 중.` : '두 나라 관청에서 참전하거나 용병 계약을 맺을 수 있다. 무기·화약·쌀값이 오른다.'}`, 'war']); }
  { const p = E.spoilOf(S, id); if (p) out.push(['勝', `${fN(p.f)} ${p.tribute ? '조공' : '승전 특혜'}`, `${esc(fN(p.f))} 관직이 있는 상인은 ${p.until - S.day}일 동안 이 도시 세금이 ${E.spoilPct}%p 준다.${p.tribute ? ' 약탈로 특산품이 덜 난다.' : ''}${E.spoilTax(S, id) ? ' (나도 받는 중)' : ''}`, 'war']); }
  for (const e of E.jackpots(S).filter(e => e.city === id)) { const g = Object.keys(e.goods)[0];
    out.push([e.jp === 'boom' ? '大' : '廉', `${GOODS[g]?.name || ''} ${e.jp === 'boom' ? '대박' : '헐값'}`, `${esc(e.text)} — ${e.start > S.day ? `${e.start - S.day}일 뒤부터 ${e.end - e.start}일 동안` : `${e.end - S.day}일 남음`}${reachTxt(id, e)}${e.jp === 'boom' && S.player.cargo[g] ? ` (수레에 ${S.player.cargo[g].q}개)` : ''}`, e.jp === 'boom' ? 'boom' : '']); }
  for (const e of E.eventsSeen(S, id).filter(e => !e.jp)) { const gs = Object.keys(e.goods), up = e.goods[gs[0]] > 1;
    out.push([up ? '貴' : '賤', `${gs.map(g => GOODS[g]?.name || '').join('·')} ${up ? '귀해짐' : '흔해짐'}`, `${esc(e.text)} — ${e.end - S.day}일 남음${e.fade ? ` (끝나기 ${E.EVENT_FADE}일 전부터 천천히 원래 값으로)` : ''}${reachTxt(id, e)}`, '']); }
  if (ON.siegeCity() === id) out.push(['城', '원정 요새', '이번 주 원정 요새가 이 근처에 있다. 동료 › 함께에서 함께 칠 수 있다.', '']);
  for (const b of ON.baseMarks(S)[id] || []) out.push(['家', b.mine ? '내 본거지' : `${b.name} 본거지`, b.mine ? '내 상단 본거지가 있는 도시다. 건물은 장터 › 상관에서 올린다.' : `동료 ${esc(b.name)} 상단의 본거지가 있는 도시다.`, '']);
  const qs = QU.ensureQuests(S).active.filter(q => QU.questTarget(q) === id);
  if (qs.length) out.push(['依', `의뢰 ${qs.length}`, qs.map(q => esc(q.title)).join('<br>'), '']);
  const wk = SEA.weatherOf(S.day, id);
  if (wk !== 'clear') { const bw = SEA.battleWeather(S.day, id); out.push([SEA.WEATHER[wk].icon, SEA.WEATHER[wk].name, [bw?.text, wk === 'snow' ? '육로가 하루 늦어질 수 있다(15%)' : wk === 'rain' ? '육로가 하루 늦어질 수 있다(10%)' : wk === 'storm' ? '뱃길 풍랑 확률 +15%p' : wk === 'fog' ? '길에서 도적을 더 자주 만난다' : ''].filter(Boolean).join(' · '), '']); }
  if (!out.length) return '';
  return `<div class="cchips">${out.map(([ic, t, , cl], i) => `<button class="cchip ${cl}" data-act="cchip" data-i="${i}"><b>${ic}</b> ${t}</button>`).join('')}</div>`
    + out.map(([, , d], i) => `<div class="cchip-d dim2" id="cchip-${i}" hidden>${d}</div>`).join('');
}
// 도시 창: 그 도시 사냥터와 일행에 맞는지
function cityHunts(id) {
  const L = Object.entries(HUNTS).filter(([, H]) => H.city === id).sort((a, b) => a[1].lv - b[1].lv);
  if (!L.length) return '';
  const myLv = Math.max(1, ...E.partyUnits(S).map(u => u.lv));
  return `<div class="sec" style="margin:12px 0 4px">근처 사냥터</div><div class="mem chunt">${L.map(([h, H]) => { const fit = H.lv > myLv + 8 ? '<span class="tag war">버거움</span>' : H.lv < myLv - 25 ? '<span class="tag">쉬움</span>' : '<span class="tag ok">알맞음</span>';
    return `<span>${esc(H.name)}</span><span class="num">Lv${Math.round(H.lv)}</span><span>${fit}${S.hunts[h]?.beaten ? ' ✓' : ''}</span>`; }).join('')}</div>`;
}

// 역할 표시: 색 띠에 한글 이름 (방패·돌격·사격·책사·의원)
const roleTag = D => { const r = roleOf(D); return `<b class="rl rl-${r}">${ROLES[r].name}</b>`; };
// 역할과 다른 줄에 선 용병 (방패·돌격이 뒷줄, 사격·책사·의원이 앞줄)
const rowBad = u => { const f = ['grd', 'asl'].includes(roleOf(UNITS[u.tid])); return f !== (E.rowOf(u) === 'f') && E.rowCount(S, f ? 'f' : 'b') < E.ROW_MAX; };   // 옮길 자리가 없으면(그 줄이 꽉 참) 표시하지 않는다
// 출전 파티 역할 수와 켜진 편성 효과
function roleBar(units) {
  const roles = units.map(u => roleOf(UNITS[u.tid])), n = {};
  for (const r of roles) n[r] = (n[r] || 0) + 1;
  const on = formationsOf(roles).map(F => F.id);
  const bad = units.filter(rowBad);
  return `<div class="hint">줄 배치: 방패·돌격은 앞줄, 사격·책사·의원은 뒷줄이 좋다. 앞줄이 살아 있는 동안 근접 적은 뒷줄을 거의 치지 못하고, 적의 도발도 앞줄 방패만 한다. 근접 병종이 뒷줄에 서면 힘이 60%로 줄고, 뒷줄 병종이 앞줄에 서면 먼저 얻어맞는다. 한 줄에 ${E.ROW_MAX}명까지.</div>
    ${(() => { const L = ['grd', 'med'].filter(r => !roles.includes(r)); return L.length && units.length >= 3 ? `<div class="rolebar"><span class="fm rowwarn">일행에 ${L.map(r => ROLES[r].name).join('·')}${QU.josa(ROLES[L[L.length - 1]].name, '이', '가').slice(-1)} 없다 — ${L.length > 1 ? '앞에서 막아 줄 사람도, 다친 아군을 고쳐 줄 사람도 없어 오래 버티지 못한다' : L.includes('med') ? '다친 아군을 고쳐 줄 사람이 없어 오래 싸우면 쓰러진다' : '앞에서 막아 줄 사람이 없어 일행이 빨리 무너진다'}. 주점에서 「일행에 없는 …」 표시가 붙은 용병을 찾자</span></div>` : ''; })()}
    ${bad.length ? `<div class="rolebar"><span class="fm rowwarn">줄 확인: ${bad.map(u => esc(E.unitName(S, u)) + (E.rowOf(u) === 'f' ? ' (앞줄)' : ' (뒷줄)')).join(', ')} — 용병을 눌러 줄을 옮기자</span></div>` : ''}
    <div class="rolebar">${ROLE_ORDER.map(r => `<span>${roleTag({ role: r })} ${n[r] || 0}</span>`).join('')}</div>
    ${on.length ? `<div class="rolebar">${FORMATIONS.filter(F => on.includes(F.id)).map(F => `<span class="fm">${F.name} · ${esc(F.desc)}${F.bad ? ` <i class="fmbad">· ${esc(F.bad)}</i>` : ''}</span>`).join('')}</div>` : ''}
    ${(() => { const near = FORMATIONS.filter(F => !on.includes(F.id)).map(F => ({ F, miss: Object.entries(F.need).map(([r, k]) => [r, k - (n[r] || 0)]).filter(([, d]) => d > 0) })).filter(x => x.miss.reduce((t, [, d]) => t + d, 0) === 1);
      return near.length ? `<div class="rolebar">${near.map(({ F, miss }) => `<span class="fm next">다음: ${ROLES[miss[0][0]].name} 1명 더 → ${F.name} (${esc(F.desc)}${F.bad ? ', ' + esc(F.bad) : ''})</span>`).join('')}</div>` : ''; })()}
    <details class="fmall"><summary>진형 장단점 모두 보기</summary><table class="fmtab"><tr><th>진형</th><th>필요 역할</th><th>장점</th><th>단점</th></tr>${FORMATIONS.map(F => `<tr class="${on.includes(F.id) ? 'on' : ''}"><td>${F.name}${on.includes(F.id) ? ' <b>켜짐</b>' : ''}</td><td>${Object.entries(F.need).map(([r, k]) => ROLES[r].name + (k > 1 ? ' ' + k : '')).join('·')}</td><td>${esc(F.desc)}</td><td class="bad">${F.bad ? esc(F.bad) : '없음'}</td></tr>`).join('')}</table><p class="fmnote">여러 진형이 함께 켜지면 장점과 단점을 모두 더합니다.</p></details>`;
}

// ---------------- 상단 ----------------
// 2026-12-16 체력바 아래 얇은 경험치바. 주인공 레벨 제한에 걸리면 흐리게, 최고 레벨이면 가득
function expBar(u) {
  const max = u.lv >= MAX_LEVEL, need = E.expNeed(u.lv), held = !max && u.lv >= E.lvCap(S, u);
  const p = max ? 100 : Math.min(100, 100 * (u.exp || 0) / need);
  return `<div class="expb${held ? ' held' : ''}" title="${max ? '최고 레벨' : `경험치 ${Math.floor(u.exp || 0)} / ${need}${held ? ' · 주인공 레벨 +' + E.UNIT_OVER_HERO + '까지만 오른다' : ''}`}"><i style="width:${p.toFixed(1)}%"></i></div>`;
}
function unitGrid(list, clickable = true) {
  return `<div class="units">${list.map(u => {
    const T = UNITS[u.tid], st = E.unitStats(S, u), r = E.unitRarity(u);
    return `<button class="ucard r${r} ${S.party.includes(u.uid) && clickable ? 'inparty' : ''}" ${clickable ? `data-act="unit" data-u="${u.uid}"` : 'tabindex="-1"'}>
      ${portrait(unitArtKey(S, u.tid, E.artTier(u)), T)}<span class="lv">Lv${u.lv}</span>${u.away ? `<span class="nstep">훈련 중</span>` : ""}
      ${(() => { const n = clickable && E.nextStep(S, u); return n && (n.ready || n.lv - u.lv <= 10) ? `<span class="nstep ${n.ready ? 'ready' : ''}">${n.ready ? `${n.to} 가능` : `Lv${n.lv}에 ${n.to}`}</span>` : ''; })()}
      <div class="cap">${esc(E.unitName(S, u))}<span>${roleTag(T)} · ${RARITY[r]}${clickable && S.party.includes(u.uid) ? ` · <i class="${rowBad(u) ? 'rowwarn' : ''}">${E.rowOf(u) === 'f' ? '앞줄' : '뒷줄'}${rowBad(u) ? '!' : ''}</i>` : ''}</span><div class="hpb"><i style="width:${100 * u.hp / st.hp}%"></i></div>${expBar(u)}</div></button>`;
  }).join('')}</div>`;
}
// 용병 목록 정렬·걸러 보기 (화면 상태만, 저장하지 않음)
// 2026-12-16 고른 정렬·보기를 기억한다 (cheonsang.listSort / cheonsang.listFilter), 전투력 정렬 추가
const SORTS = { lv: '레벨', power: '전투력', rarity: '등급', cls: '역할', nation: '나라' };
let listSort = 'lv', listFilter = 'all';
try { const a = localStorage.getItem('cheonsang.listSort'), b = localStorage.getItem('cheonsang.listFilter'); if (SORTS[a]) listSort = a; if (b) listFilter = b; } catch (e) { /* */ }
const FILTERS = { all: '전체', ready: '전직 가능', joseon: '조선', ming: '명', japan: '일본', other: '그 밖' };
if (!FILTERS[listFilter]) listFilter = 'all';
function sortUnits(list) {
  const key = { lv: u => -u.lv, power: u => -E.unitPower(S, u), rarity: u => -E.unitRarity(u) * 100 - u.lv / 100, cls: u => ROLE_ORDER.indexOf(roleOf(UNITS[u.tid])) * 100 - u.lv / 100, nation: u => UNITS[u.tid].nation }[listSort];
  return [...list].sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : b.lv - a.lv; });
}
// 출전 파티 보이는 순서: 주인공 → 앞줄 → 뒷줄, 줄 안은 역할 순(방패·돌격·사격·책사·의원), 같으면 레벨 높은 순 (화면만, 파티 순서는 그대로)
function partyOrder(list) {
  const k = u => (E.isHero(u) ? 0 : E.rowOf(u) === 'f' ? 1000 : 2000) + ROLE_ORDER.indexOf(roleOf(UNITS[u.tid])) * 10;
  return [...list].sort((a, b) => k(a) - k(b) || b.lv - a.lv);
}
// 치료창: 체력 비율 낮은 순
const hurtOrder = list => [...list].sort((a, b) => a.hp / E.unitStats(S, a).hp - b.hp / E.unitStats(S, b).hp);
function filterUnits(list) {
  if (listFilter === 'all') return list;
  if (listFilter === 'ready') return list.filter(u => E.nextStep(S, u)?.ready);
  if (listFilter === 'other') return list.filter(u => !['joseon', 'ming', 'japan'].includes(UNITS[u.tid].nation));
  return list.filter(u => UNITS[u.tid].nation === listFilter);
}
function bondSection(party) {
  const pb = E.partyBonds(S, party);
  const legends = new Set(S.units.filter(u => u.legend).map(u => u.tid)), inParty = new Set(party.filter(u => u.legend).map(u => u.tid));
  const rows = BONDS.map(b => {
    const on = pb.bonds.includes(b), have = b.need.every(t => legends.has(t));
    const who = b.need.map(t => `<span class="${inParty.has(t) ? 'on' : legends.has(t) ? 'have' : ''}">${esc(LEGEND_FORM[t].name)}</span>`).join(' + ');
    return `<div class="bond ${on ? 'on' : have ? 'have' : ''}"><div class="row"><b class="sp">${esc(b.name)}</b><span class="stat">${esc(b.desc)}</span></div><div class="dim2">${who} · ${esc(b.note.split(', ').slice(1).join(', ') || b.note)}</div></div>`;
  }).join('');
  const nat = pb.nation ? `${esc(FACTIONS[pb.nation.f].name)} ${pb.nation.n}명 출전 · 공격·방어 +${Math.round(pb.nation.pct * 100)}%` : `같은 나라 용병 ${NATION_BOND[0].n}명이면 +${NATION_BOND[0].pct * 100}%, ${NATION_BOND[1].n}명이면 +${NATION_BOND[1].pct * 100}% (주인공은 고른 나라로 셈)`;
  return `<div class="sec">인연 ${pb.bonds.length}/${BONDS.length}</div><div class="card"><div class="stat ${pb.nation ? 'gold' : ''}">나라 인연: ${nat}</div>
    <div class="dim2 hint" style="margin:4px 0 6px">역사 인연은 두 인물이 모두 전설이 되어 함께 출전하면 켜진다.</div>${rows}</div>`;
}
function codexSection() {
  const commons = Object.keys(UNITS).filter(t => UNITS[t].rarity === 1);
  const others = [...WANDERERS, ...EX_TIDS, ...Object.keys(UNITS).filter(t => UNITS[t].rarity === 4)];
  const cx = S.codex || {};
  const awk = t => (cx[t] ?? -1) >= 4;   // 각성 칸
  const filled = commons.reduce((n, t) => n + (cx[t] ?? -1) + 1, 0) + others.filter(t => S.collection[t]).length + others.filter(awk).length;
  const total = commons.length * 5 + others.length * 2;
  const names = t => [UNITS[t].name, '정예 ' + UNITS[t].name, ASCEND_FORM[t].name, LEGEND_FORM[t].name, '신화 ' + LEGEND_FORM[t].name];
  const rows = commons.map(t => { const m = cx[t] ?? -1; return `<div class="cxrow">${names(t).map((n, i) =>
    (i <= m ? `<button class="cx on ${i >= 3 ? 'leg' : ''}" data-act="ptbig" data-k="${unitArtKey(S, t, i)}" data-t="${t}" data-n="${esc(n)}">${portrait(unitArtKey(S, t, i), UNITS[t])}<small>${esc(n)}</small></button>` : `<div class="cx ${i >= 3 ? 'leg' : ''}"><div class="pt q">?</div><small>???</small></div>`)).join('')}</div>`; }).join('');
  const cell = (on, key, t, n, leg) => on ? `<button class="cx on ${leg ? 'leg' : ''}" data-act="ptbig" data-k="${key}" data-t="${t}" data-n="${esc(n)}">${portrait(key, UNITS[t])}<small>${esc(n)}</small></button>` : `<div class="cx ${leg ? 'leg' : ''}"><div class="pt q">?</div><small>???</small></div>`;
  const oth = others.map(t => cell(S.collection[t], t, t, UNITS[t].name) + cell(awk(t), unitArtKey(S, t, 4), t, '각성 ' + UNITS[t].name, true)).join('');
  return `<div class="sec">용병 도감 ${filled}/${total}</div>
    <div class="dim2 hint" style="margin:0 12px 6px">병종마다 일반 · 정예 · 영웅 · 전설 · 신화 다섯 칸. 전설 5명이면 「열전」, 모든 병종을 전설까지 채우면 「천하 인물지」 업적. 신화 칸은 Lv${MYTH.level} 신화 전직(병종마다 한 명)으로 채운다.</div>
    <a class="btnlink" style="margin:0 12px 8px" href="gallery.html" target="_blank" rel="noopener">장수 그림첩 열기 (그림·능력치 모아 보기)</a>
    <div class="codex">${rows}</div><div class="sec" style="font-size:13px">떠돌이·견문 장수와 전설 요괴</div><div class="dim2 hint" style="margin:0 12px 6px">한 사람에 두 칸: 처음 거느렸을 때 · Lv${AWAKEN.level} 각성.</div><div class="codex one"><div class="cxrow cxaw">${oth}</div></div>
    ${bestiarySection()}`;
}
// 적 도감: 쓰러뜨린 적과 그 수. 누르면 자세히
function bestiarySection() {
  const B = S.bestiary || {}, ids = Object.keys(ENEMIES).filter(e => !ENEMIES[e].fb);
  const seen = ids.filter(e => B[e]).length;
  const groups = Object.entries(FOE_FAMS).map(([fam, nm]) => {
    const list = ids.filter(e => ENEMIES[e].fam === fam);
    return `<div class="dim2" style="margin:8px 12px 4px">${nm} ${list.filter(e => B[e]).length}/${list.length}</div><div class="col-grid">${list.map(e => {
      const D = ENEMIES[e], ok = !!B[e];
      return `<button class="ucard foe ${ok ? '' : 'no'} ${D.boss ? 'r4' : D.chief ? 'r3' : ''}" data-act="foe" data-e="${e}" ${ok ? '' : 'disabled'}>${portrait(e, { nation: D.fam, cls: D.cls, mark: D.mark })}<div class="cap" style="font-size:10px">${ok ? esc(D.name) : '???'}${ok ? `<small>${B[e]}</small>` : ''}</div></button>`;
    }).join('')}</div>`;
  }).join('');
  return `<div class="sec">적 도감 ${seen}/${ids.length}</div><div class="dim2 hint" style="margin:0 12px">이긴 싸움에서 만난 적이 오른다. 20종이면 「견문록」, 모두 채우면 「천하 요괴록」.</div>${groups}`;
}
function openFoe(e) {
  const D = ENEMIES[e], where = Object.values(HUNTS).filter(H => H.foes.includes(e) || H.chief === e || H.boss === e).map(H => H.name);
  const ab = (D.ab || []).map(a => AB_NAMES[a]);
  modal(`<div style="display:flex;gap:12px;align-items:flex-start"><button style="width:84px;flex:none" class="ucard ptzoom" data-act="ptbig" data-k="${e}" data-e="${e}" data-n="${esc(D.name)}" aria-label="그림 크게 보기">${portrait(e, { nation: D.fam, cls: D.cls, mark: D.mark })}<i class="zmark" aria-hidden="true">⤢</i></button>
    <div><h3 style="margin:0 0 4px">${esc(D.name)}</h3><div class="stat">${FOE_FAMS[D.fam]} · ${roleTag(D)}${D.boss ? ' · 산채 두령' : D.chief ? ' · 두목' : ''}</div>
    <div class="stat">처치 ${S.bestiary[e] || 0}번</div></div></div>
    ${D.skill ? `<p>필살기 「${esc(SKILLS[D.skill].name)}」: ${esc(skillText(D.skill))}</p>` : ''}
    ${ab.length ? `<p>특수 능력: ${ab.map(esc).join(', ')}</p>` : ''}
    ${where.length ? `<p class="muted">나오는 곳: ${where.map(esc).join(', ')}</p>` : '<p class="muted">길 위에서 드물게 만난다.</p>'}
    ${D.bounty ? `<p class="gold">현상금 ${won(E.bountyOf(S, D.bounty))}</p>` : ''}`);
}
function renderCompany() {
  const party = E.partyUnits(S), bench = filterUnits(sortUnits(S.units.filter(u => !S.party.includes(u.uid))));
  const benchAll = S.units.length - party.length;
  const chips = (obj, cur, act) => Object.entries(obj).map(([k, v]) => `<button class="chip ${k === cur ? 'on' : ''}" data-act="${act}" data-k="${k}">${v}</button>`).join('');
  const cat = S.player.egg?.cat ? `<button class="catbox" data-act="egg-cat" aria-label="고양이 쓰다듬기"><b>猫</b><span>길고양이 · 쓰다듬기</span></button>` : '';
  const pn = E.partyNext(S);
  const pnHtml = `<div class="dim2 hint"><b>출전 인원 늘리기</b> — 처음 ${E.PARTY_BASE}명, 어느 나라든 관직 2·3·4단계가 되면 6·7·8명까지 출전한다.${pn ? `<br>다음 ${pn.next}명: 관직 ${pn.need}단계 필요. 가장 가까운 곳은 ${esc(pn.fname)} ${esc(pn.rank)}${pn.steps.length ? `<br>남은 것: ${pn.steps.map(esc).join(' · ')}` : ''}` : `<br>이미 최대 ${E.PARTY_MAX}명이다.`}<br>공적은 그 나라 도시의 의뢰, 전쟁 참전, 견문 사건, 길 위 사건으로 쌓인다.</div>`;
  return `${cat}<div class="sec">출전 파티 ${party.length}/${E.partyCap(S)}</div>${pnHtml}${roleBar(party)}
    <div class="autop"><span>자동 편성</span>${Object.entries(E.AUTO_MODES).map(([k, nm]) => `<button class="${(S.autoMode || 'bal') === k ? 'on' : ''}" data-act="autoparty" data-k="${k}">${nm}</button>`).join('')}</div>
    <div class="dim2 hint">자동 편성 기준 — 균형: 방패·의원·책사를 하나씩 두고 센 순서로. 최강: 역할 상관없이 센 순서로. 키우기: 방패·의원만 두고 레벨 낮은 용병부터 데려가 키운다. 약점: 이 도시 사냥터에 많은 무리(도적·해적·짐승·요괴)의 약점 역할을 먼저 넣는다. 지금 이 도시: ${esc(FAM_NAME[E.localFam(S)] || '사냥터 없음')}.</div>
    ${ON.guestLine(S) ? `<div class="dim2" style="margin:0 12px 6px">＋ 지원군 ${esc(ON.guestLine(S))} (동료 탭)</div>` : ''}
    <div class="presets">${Object.entries(E.PRESETS).map(([k, nm]) => { const p = S.presets?.[k];
      return `<div class="pre"><b>${nm} <span class="dim2">${p ? `${p.length}명` : '빈 칸'}</span></b><div class="prb"><button class="sm" data-act="pre-load" data-k="${k}" ${p ? '' : 'disabled'}>적용</button><button class="sm" data-act="pre-save" data-k="${k}">저장</button></div></div>`; }).join('')}</div>${unitGrid(partyOrder(party))}
    ${LV.renderTrain()}
    ${bondSection(party)}
    ${benchAll ? `<div class="sec">대기 중 ${bench.length}/${benchAll}</div>
      <div class="chips">정렬 ${chips(SORTS, listSort, 'lsort')}</div><div class="chips">보기 ${chips(FILTERS, listFilter, 'lfilter')}</div>
      ${bench.length ? unitGrid(bench) : '<div class="empty">조건에 맞는 용병이 없다.</div>'}` : ''}
    <div class="dim2 hint" style="margin:6px 12px">카드를 누르면 출전 교체, 전직, 내보내기. 월 급료 합계 ${won(E.monthlyWage(S))} (매달 1일).</div>
`;
}
function gradeCard() {
  const G = GR.gradeOf(S), parts = GR.fameParts(S);
  return `<div class="card grade"><div class="row"><span class="sp"><span class="dim2">상단 등급 ${G.g + 1}/${GR.GRADES.length}</span><br><b class="serif" style="font-size:19px">${esc(G.name)}</b></span><span class="num gold">명성 ${G.fame.toLocaleString()}</span></div>
    <div class="bar" style="margin-top:6px"><i style="width:${Math.round(G.pct * 100)}%"></i></div>
    <div class="dim2" style="margin-top:4px">${G.next ? `다음 「${esc(G.nextName)}」까지 ${(G.next - G.fame).toLocaleString()} · 오를 때마다 포상 상자` : '가장 높은 등급이다.'}</div>
    <div class="gparts">${parts.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('')}</div></div>`;
}
// 상인 특기 (v0.28): 지금 효과와 다음 등급의 효과, 바꾸기
function perkCard() {
  const k = S.player.perk, P = PERKS[k], g = S.player.gradeGot || 0;
  if (!P) return '';
  const nx = g < 9 && perkValue(k, g + 1) !== perkValue(k, g) ? perkText(k, g + 1) : '';
  return `<div class="card perkcard"><div class="row"><span class="perkico">${P.icon}</span><span class="sp"><span class="dim2">상인 특기</span><br><b class="serif" style="font-size:17px">${esc(P.name)}</b></span>
    <button class="sm" data-act="perk-menu">바꾸기</button></div>
    <div style="margin-top:6px">${esc(perkText(k, g))}</div>${nx ? `<div class="dim2" style="margin-top:3px">다음 등급: ${esc(nx)}</div>` : ''}</div>`;
}
function perkMenu() {
  const g = S.player.gradeGot || 0, cost = E.perkChangeCost(S);
  openSheet(`<h3>상인 특기 바꾸기</h3><p class="dim2">바꾸는 값 ${won(cost)} (상단 등급에 따라 오른다). 효과는 지금 등급 기준.</p>
    <div class="opts perkopts">${Object.entries(PERKS).map(([k, p]) => `<button class="opt ${k === S.player.perk ? 'on' : ''}" data-act="perk-pick" data-k="${k}" ${k === S.player.perk ? 'disabled' : ''}><b>${p.icon} ${esc(p.name)}${k === S.player.perk ? ' (지금)' : ''}</b><span>${esc(perkText(k, g))}</span></button>`).join('')}</div>
    <button style="width:100%;margin-top:10px" data-act="close-sheet">닫기</button>`);
}
function renderRecord() {
  const nAch = ACHIEVEMENTS.filter(a => S.player.ach[a.id] !== undefined).length;
  return `<div data-act="egg-name">${ON.crestBanner(S)}</div>${gradeCard()}${perkCard()}${XT.goalCard()}
    <div class="sec">업적과 칭호 ${nAch}/${ACHIEVEMENTS.length}</div>
    <div class="grid-ach">${ACHIEVEMENTS.filter(a => !a.hidden || S.player.ach[a.id] !== undefined).map(a => `<div class="ach ${S.player.ach[a.id] !== undefined ? 'on' : ''}"><b>${esc(a.name)}</b>${esc(a.desc)}<div class="dim2">칭호 「${esc(a.title)}」</div></div>`).join('')}${ACHIEVEMENTS.some(a => a.hidden && S.player.ach[a.id] === undefined) ? `<div class="ach"><b>???</b>숨은 업적 ${ACHIEVEMENTS.filter(a => a.hidden && S.player.ach[a.id] === undefined).length}개</div>` : ''}</div>
    ${codexSection()}${LV.renderLog()}`;
}
// v0.22: 설정은 명성 맨 아래에 묻혀 있어 찾기 어려웠다 → 관아 › 설정
function renderSettings() {
  return `<div class="sec">소리·화면</div>
    <div class="card" style="display:grid;gap:8px">
      <div class="two" style="margin:0"><button data-act="bgm">배경음 ${bgmOn() ? '켜짐' : '꺼짐'}</button><button data-act="mute">효과음 ${isMuted() ? '꺼짐' : '켜짐'}</button></div>
      <button data-act="fullscreen">전체 화면 ${fsWanted() ? '항상 켜짐' : '꺼짐'}</button>
      ${fsSupported() ? '' : '<div class="dim2">이 브라우저는 전체 화면을 지원하지 않는다. 아이폰은 공유 → 홈 화면에 추가로 설치해 열면 주소창 없이 실행된다.</div>'}
    </div>
    <div class="sec">기록</div>
    <div class="card" style="display:grid;gap:8px">
      <div class="dim2 hint">다른 기기로 옮길 때: 동료 탭에서 구글 로그인하면 저절로 이어진다. 로그인 없이 옮기려면 백업 코드를 쓴다.</div>
      <button data-act="export">백업 코드 만들기</button>
      <button data-act="import">백업 코드로 불러오기</button>
    </div>
    <div class="sec">조작 도움말</div>
    <div class="card dim2" style="display:grid;gap:4px">
      <div>· 아래 탭을 한 번 더 누르면 그 안의 작은 탭(시장 → 주점 → 상관…)으로 넘어간다.</div>
      <div>· 휴대폰 뒤로 버튼: 열린 창을 닫고, 창이 없으면 장터로. 장터에서 두 번 누르면 나간다.</div>
      <div>· 오른쪽 위 종(鐘): 할 일·받을 보상·소식을 한곳에서 본다.</div>
    </div>
    <div style="margin:28px 12px 12px;text-align:center"><button class="sm warn" data-act="reset">처음부터 새로 하기</button><div class="dim2" style="margin-top:4px">이 기기 기록을 지우고 새 상단으로 시작한다</div></div>`;
}

const FAM_NAME = { thief: '도적', pirate: '해적', beast: '짐승', yokai: '요괴' };
const SKILL_ICON = { single: '刺', multi: '連', all: '掃', heal: '癒', guard: '盾' };
function skillText(k) {
  const S2 = SKILLS[k];
  const t = { all: '적 전체 공격', multi: `무작위 ${S2.n}회 공격`, single: '적 하나에 강타', heal: '아군 전체 회복', guard: '아군이 받는 피해 감소' }[S2.kind];
  return `${t}${S2.power && S2.kind !== 'heal' && S2.kind !== 'guard' ? ` (${S2.power}배)` : ''}${S2.rally ? ', 아군 공격 상승' : ''}${S2.guard ? ', 아군 방어 상승' : ''}${S2.heal ? ', 소량 회복' : ''}`;
}
// 전설 단계: 시험 전투 → 통과하면 전직 버튼
// 신화 (새 시대): 시련(자기 그림자) → 용린·돈으로 전직
// 신화 시련 그림자 미리 보기: 세기·필살기·특징 (2026-12-15)
const SHADOW_TRAIT = { grd: '단단함 — 오래 버티니 화력을 모아야 함', asl: '강공 — 앞줄이 크게 다침', sht: '원거리 강공 — 뒷줄까지 노림', tac: '약화 — 아군 능력이 깎임', med: '회복 — 빨리 몰아쳐야 함' };
function shadowInfo(u) {
  const f = previewFoe(E.mythTrialEnemies(S, u)[0]), sk = SKILLS[f.skill], tr = SHADOW_TRAIT[roleOf(UNITS[u.tid])];
  return `<div class="shadowinfo"><b>${esc(f.name)}</b> Lv${f.lv}<div>체력 ${f.maxHp.toLocaleString()} · 공격 ${f.atk.toLocaleString()} · 방어 ${f.def.toLocaleString()}</div>${sk ? `<div>필살기 「${esc(sk.name)}」 ${esc(skillText(f.skill).replace(/아군/g, '자기 편').replace('적 전체', '우리 일행 전체').replace('적 하나', '우리 일행 하나'))}</div>` : ''}${tr ? `<div class="dim2">특징: ${tr}</div>` : ''}</div>`;
}
function mythBlock(u) {
  const M = MYTH, dr = S.player.mats.dragon || 0;
  if (E.mythTaken(S, u)) return `<div class="dim2" style="margin-top:8px">이 병종의 신화가 이미 상단에 있다 (병종마다 한 명).</div>`;
  if (!u.mtrial) { const why = E.canMythTrial(S, u);
    return `${why && u.lv < MYTH.level ? '' : shadowInfo(u)}<button class="legbtn myth" style="width:100%;margin-top:8px" data-act="mtrial" data-u="${u.uid}" ${why ? 'disabled' : ''}>신화 시련 · 자기 그림자<small style="display:block;margin-top:2px">${why ? esc(why) : '같은 병종의 그림자와 대요괴의 부하 둘. 지면 잃는 것 없음'}</small></button>`; }
  const ok = u.lv >= M.level && S.player.gold >= M.cost && dr >= M.mats.dragon;
  return `<button class="pri legbtn myth" style="width:100%;margin-top:8px" data-act="mythup" data-u="${u.uid}" ${ok ? '' : 'disabled'}>신화로 오르기<small style="display:block;margin-top:2px">${won(M.cost)} · 용린 ${dr}/${M.mats.dragon} · 능력치 ×${M.mult}, 필살기 위력 ×${M.skill}</small></button>`;
}
function legendBlock(u) {
  const L = LEGEND_FORM[u.tid], Tr = TRIALS[u.tid], uid = u.uid;
  const legNeed = Object.entries(LEGEND.mats).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ');
  if (E.legendTaken(S, u)) return `<div class="card legnote">이미 「${esc(L.name)}」${QU.josa(L.name, '이', '가').slice(L.name.length)} 상단에 있다. 역사 인물은 한 명씩만 될 수 있어, 이 용병은 영웅으로 남는다.</div>`;
  if (!u.trial && !E.isHero(u)) {
    const why = E.canTrial(S, u);
    return `<div class="card legnote"><b>전설 시험 · ${esc(Tr.title)}</b><div class="stat">${esc(Tr.desc)}</div>
      <div class="dim2">이기면 「${esc(L.name)}」(으)로 전직할 수 있다. 일행은 다 나은 몸으로 나서고, 져도 돈은 잃지 않는다.</div>
      <button class="legbtn" style="width:100%;margin-top:8px" data-act="trial" data-u="${uid}" ${why ? 'disabled' : ''}>시험에 나서기<small style="display:block;margin-top:2px">${why ? esc(why) : `적 ${Tr.foes.length}명 · Lv${u.lv + Math.min(...Tr.foes.map(f => f[1]))}~${u.lv + Math.max(...Tr.foes.map(f => f[1]))}`}</small></button></div>`;
  }
  return `<button class="${u.lv >= LEGEND.level ? 'pri' : ''} legbtn" style="width:100%;margin-top:8px" data-act="legend" data-u="${uid}">전설 「${esc(L.name)}」(으)로 전직<small style="display:block;margin-top:2px">${E.isHero(u) ? '' : '시험 통과 · '}${won(LEGEND.cost)} · ${legNeed} · 능력치 ${Math.round((LEGEND.mult - 1) * 100)}% 상승, 필살기 「${SKILLS[L.skill].name}」</small></button>`;
}
let uTab = 'stat';
const U_TABS = { stat: '능력치', skill: '필살기·특성', gear: '장비', story: '이야기' };
// 막대: 부대에서 가장 높은 값을 꽉 찬 막대로. 장비로 오른 몫은 밝은 색으로 따로
function statBars(u, st, bare) {
  const all = S.units.map(x => E.unitStats(S, x));
  const row = (k, label) => {
    const top = Math.max(...all.map(x => x[k]), st[k]), b0 = Math.min(bare[k], st[k]), plus = Math.round((st[k] - bare[k]) * 10) / 10;
    return `<div class="sbar"><span class="sbl">${label}</span><div class="sbt"><i style="width:${100 * b0 / top}%"></i><i class="eq" style="width:${100 * Math.max(0, st[k] - b0) / top}%"></i></div>
      <b class="sbn">${k === 'hp' ? `${Math.min(u.hp, st.hp)}/` : ''}${st[k]}${plus > 0 ? `<em>+${plus}</em>` : ''}</b></div>`;
  };
  const chip = (k, hi) => {
    const v = st[k], p = v - bare[k];
    return `<div class="schip ${hi ? 'hi' : ''}"><span>${SUB_NAME[k]}</span><b>${STAT_FMT[k](v)}</b>${p > 1e-6 ? `<em>+${STAT_FMT[k](p).replace('×', '')}</em>` : ''}</div>`;
  };
  const R = ROLE_STAT[roleOf(UNITS[u.tid])];
  const extra = [['sp', '필살 게이지'], ['drain', '흡혈'], ['ward', '받는 피해 −'], ['exp', '경험치']].filter(([k]) => st[k] > 0)
    .map(([k, n]) => `<div class="schip"><span>${n}</span><b>${Math.round(st[k] * 100)}%</b></div>`).join('');
  return `${row('hp', '체력')}${row('atk', '공격')}${row('def', '방어')}${row('spd', '속도')}
    <div class="dim2 sbnote">막대: 우리 부대 최고를 끝으로 · <em class="eqc">밝은 몫</em>은 장비로 오른 만큼</div>
    <div class="schips">${chip(R.k, true)}${chip('crit')}${chip('eva')}${R.k !== 'cdmg' ? chip('cdmg') : ''}${extra}</div>
    <div class="rsdesc"><b>${R.name}</b> — ${R.desc}. 역할 전용 무기(${esc(weaponName(UNITS[u.tid]))})와 부가 옵션으로 오른다.</div>`;
}
// 급료일이 닷새 안이면 머리에 알림. 돈이 모자라면 붉게
function payChip() {
  const d = E.paydayIn(S), w = E.monthlyWage(S);
  if (!w || d > 5 || S.player.gold >= w) return '';   // 2026-12-16 돈이 모자랄 때만 (상단 한 줄로)
  return `<span class="pay ${S.player.gold < w ? 'short' : ''}" data-act="payinfo">급료 ${d === 1 ? '내일' : `D-${d}`}</span>`;
}
function openUnit(uid) {
  const u = E.unitById(S, uid); if (!u) return;
  const T = UNITS[u.tid], st = E.unitStats(S, u), bare = E.unitStats(S, u, true), r = E.unitRarity(u), hero = E.isHero(u);
  const canPro = (T.rarity === 1 || hero) && !u.promoted;
  const canAsc = u.promoted && !u.ascended && ASCEND_FORM[u.tid];
  const canLeg = u.ascended && !u.legend && LEGEND_FORM[u.tid];
  const sk = E.unitSkill(u), role = roleOf(T), inParty = S.party.includes(uid), row = E.rowOf(u);
  // 전직 길: 일반 → 정예 → 영웅 → 전설
  const tierN = E.unitTier(u);
  const path = (T.rarity === 1 || hero) && ASCEND_FORM[u.tid] ? `<div class="tpath">${(hero ? [HERO_BASE_NAME[u.tid], PROMOTE_NAME[u.tid]] : [T.name, '정예 ' + T.name]).concat(ASCEND_FORM[u.tid].name, LEGEND_FORM[u.tid].name).map((n, i) =>
    `<span class="${i === tierN ? 'on' : i < tierN ? 'done' : ''} ${i === 3 ? 'leg' : ''}" data-act="artpv" data-u="${uid}" data-t="${i}" data-n="${esc(n)}"><div class="tpv">${portrait(unitArtKey(S, u.tid, i), T)}${!hero && i > 0 && !hasTierArt(u.tid, i) ? '<em>그림 준비 중</em>' : ''}</div>${'★'.repeat(i + 1)}<b>${esc(n)}</b><small>Lv${[1, PROMOTE.level, ASCEND.level, LEGEND.level][i]}</small></span>`).join('<i>›</i>')}</div>
    <div class="dim2" style="text-align:center;font-size:11px">단계 그림을 누르면 크게 본다</div>` : '';
  const ascNeed = Object.entries(ASCEND.mats).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ');
  const tr = traitOf(u.tid, u.lv, r), tk = ROLE_TRAIT[role];
  const myForms = FORMATIONS.filter(F => F.need[role]);
  const pane = {
    stat: () => statBars(u, st, bare) + drillBox(u),
    skill: () => `<div class="upbox"><div class="uplab">역할 ${roleTag(T)}</div>${ROLES[role].desc}</div>
      <div class="upbox"><div class="uplab">필살기 고르기 <span class="dim2">싸움에 쓸 것 하나</span></div><div class="skpick">${E.skillChoices(u).map((c, i) => `<button class="${c.k === sk ? 'on' : ''}" data-act="pick-skill" data-u="${uid}" data-k="${c.k}" ${c.open ? '' : 'disabled'}>
        <i>${SKILL_ICON[SKILLS[c.k].kind]}</i><span class="sp"><b>${esc(SKILLS[c.k].name)}${i === 0 ? ' <small class="dim2">본래</small>' : ''}</b><small>${c.open ? `${esc(skillText(c.k))} · ${SKILL_USE[SKILLS[c.k].kind]}` : `Lv${c.lv}에 열림`}</small></span>${c.k === sk ? '<em>✓</em>' : ''}</button>`).join('')}</div></div>
      <div class="upbox"><div class="uplab">특성 「${TRAITS[tk].name}」${tr ? '' : ` <span class="dim2">Lv${TRAIT_LEVEL}에 깨우침</span>`}</div>${TRAITS[tk].desc}</div>
      <div class="upbox"><div class="uplab">이 역할이 여는 부대 편성</div>${myForms.map(F => `<div class="stat"><b>${F.name}</b> (${Object.entries(F.need).map(([k, n]) => `${ROLES[k].name} ${n}`).join('·')}) — ${F.desc}${F.bad ? ` <span class="dn">· 단점 ${F.bad}</span>` : ''}</div>`).join('')}</div>`,
    gear: () => `${['w', 'h', 'a', 'r'].map(k => { const it = u.eq?.[k], ax = SM.affixLine(u, k);
        return `<div class="upbox"><div class="uplab">${{ w: '무기', h: '투구', a: '갑옷', r: '장신구' }[k]}</div><div class="row">${itemIcon(it ? { slot: k, ...it } : null, 'sm')}<b>${it ? gradeName({ slot: k, ...it }) : esc(SM.eqName(u, k))}</b></div>
        ${it ? `<div class="stat">${SM.bonusText(u, k)}</div>${ax ? `<div class="stat axl">옵션: ${ax}</div>` : ''}` : '<div class="dim2">비어 있음</div>'}</div>`; }).join('')}
      ${XT.setCard(u)}`,
    story: () => `${(() => { const tl = (u.legend && LEGEND_FORM[u.tid]?.tale) || QU.taleFor(u.tid); return tl ? `<div class="upbox tale">${esc(tl)}</div>` : path ? '' : '<div class="dim2">전해지는 이야기가 없다.</div>'; })()}${path}`,
  };
  openSheet(`<div class="uhead">
      <button class="ucard r${r} ptzoom" style="width:96px;flex:none" data-act="ptbig" data-u="${uid}" aria-label="그림 크게 보기">${portrait(unitArtKey(S, u.tid, tierN), T)}<i class="zmark" aria-hidden="true">⤢</i></button>
      <div class="sp"><h3>${esc(E.unitName(S, u))}${hero ? ` <small class="dim2">${esc(E.heroTitle(u))}</small>` : ''}</h3>
        <div>${roleTag(T)} ${stars(r)} <span class="dim2">${hero ? (r ? `주인공 · ${RARITY[r]}` : '주인공') : RARITY[r]}</span></div>
        <div class="stat">Lv${u.lv} <span class="dim2">경험 ${u.exp}/${E.expNeed(u.lv)}${!hero && u.lv >= E.lvCap(S, u) && u.lv < MAX_LEVEL ? ' · 주인공 레벨 +5까지' : ''}</span></div><div class="xpb"><i style="width:${100 * u.exp / E.expNeed(u.lv)}%"></i></div>
        <div class="stat">${inParty || hero ? `<b class="${row === 'f' ? 'gold' : ''}">${row === 'f' ? '앞줄' : '뒷줄'}</b> 출전` : '<span class="dim2">대기 중</span>'}${hero ? '' : ` · 월급 ${won(E.wageOf(u))}`}</div></div></div>
    <div class="utabs">${Object.entries(U_TABS).map(([k, n]) => `<button class="${uTab === k ? 'on' : ''}" data-act="utab" data-t="${k}" data-u="${uid}">${n}</button>`).join('')}</div>
    <div class="upane">${pane[uTab]()}</div>
    ${hero ? '' : `<div class="two">
      <button class="pri" data-act="toggle" data-u="${uid}">${inParty ? '대기로 빼기' : '출전시키기'}</button>
      <button class="warn" data-act="dismiss" data-u="${uid}">내보내기</button></div>`}
    <div class="two"><button data-act="row" data-u="${uid}">${row === 'f' ? '뒷줄로 옮기기' : '앞줄로 옮기기'}<small>앞·뒷줄 각 ${E.ROW_MAX}명${inParty || hero ? ` · 지금 앞 ${E.rowCount(S, 'f')} 뒤 ${E.rowCount(S, 'b')}` : ''}</small></button>
    <button data-act="equip" data-u="${uid}">대장간<small>장비 만들기·강화</small></button></div>
    ${LV.trainButton(u)}
    ${canPro ? `<button style="width:100%;margin-top:8px" data-act="promote" data-u="${uid}" ${u.lv < PROMOTE.level ? 'disabled' : ''}>${hero ? `「${esc(PROMOTE_NAME[u.tid])}」(으)로` : '정예로'} 전직 ${won(PROMOTE.cost)} ${u.lv < PROMOTE.level ? `(Lv${PROMOTE.level} 필요)` : '· 능력치 35% 상승'}</button>` : ''}
    ${canAsc ? `<button class="${u.lv >= ASCEND.level ? 'pri' : ''}" style="width:100%;margin-top:8px" data-act="ascend" data-u="${uid}" ${u.lv < ASCEND.level ? 'disabled' : ''}>영웅 「${esc(ASCEND_FORM[u.tid].name)}」으로 전직<small style="display:block;margin-top:2px">${won(ASCEND.cost)} · ${ascNeed} ${u.lv < ASCEND.level ? `· Lv${ASCEND.level} 필요` : `· 능력치 ${Math.round((ASCEND.mult - 1) * 100)}% 상승, 필살기 「${SKILLS[ASCEND_FORM[u.tid].skill].name}」`}</small></button>` : ''}
    ${canLeg ? legendBlock(u) : ''}
    ${E.mythReady(u) && !u.mythic ? mythBlock(u) : ''}
    ${E.canAwakenKind(u) && !u.awakened ? `<button class="${u.lv >= AWAKEN.level ? 'pri' : ''}" style="width:100%;margin-top:8px" data-act="awaken" data-u="${uid}" ${u.lv < AWAKEN.level ? 'disabled' : ''}>각성<small style="display:block;margin-top:2px">${won(AWAKEN.cost)} · ${Object.entries(AWAKEN.mats).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ')} · ${u.lv < AWAKEN.level ? `Lv${AWAKEN.level} 필요` : `능력치 ${Math.round((AWAKEN.mult[T.rarity] - 1) * 100)}% 상승 · 마지막 단계 (신화는 일반 병종만)`}</small></button>` : ''}`);
}
// 단련 점수 (새 시대): 10레벨마다 1점, 능력마다 10점까지
function drillBox(u) {
  const left = E.drillLeft(u), D = E.DRILL, c = E.drillResetCost(u);
  const eff = k => k === 'crit' ? `+${(D.k[k] * 100).toFixed(1)}%p` : `+${Math.round(D.k[k] * 100)}%`;
  return `<div class="upbox"><div class="uplab">단련 <span class="dim2">남은 점수 <b class="${left ? 'gold' : ''}">${left}</b> · ${D.per}레벨마다 1점</span></div>
    <div class="drill">${Object.keys(D.k).map(k => { const n = u.drill?.[k] || 0;
      return `<button data-act="drill" data-u="${u.uid}" data-k="${k}" ${left > 0 && n < D.max ? '' : 'disabled'}>${D.name[k]} <b>${n}</b>/${D.max}<small>점당 ${eff(k)}</small></button>`; }).join('')}</div>
    ${E.drillUsed(u) ? `<button style="width:100%;margin-top:6px" data-act="drill-reset" data-u="${u.uid}">다시 찍기<small>${c ? won(c) : '첫 번째는 공짜'}</small></button>` : ''}</div>`;
}
// 자리 고르기: 파티가 가득 찼거나 가려는 줄이 가득 찼을 때 누구와 바꿀지
async function pickSwap(title, note, list) {
  const btn = u => ({ label: `${E.unitName(S, u)} · ${ROLES[roleOf(UNITS[u.tid])].name} · Lv${u.lv} · ${E.rowOf(u) === 'f' ? '앞줄' : '뒷줄'}`, value: u.uid });
  return modal(`<h3>${title}</h3><p class="stat">${note}</p>`, [...list.map(btn), { label: '그만두기', value: null }]);
}

// ---------------- 이동 ----------------
function renderTravel() {
  const t = S.player.travel;
  music(t.sea ? 'travel_sea' : 'travel_land');
  const done = t.total - t.left, key = `${t.from}-${t.to}`;
  const pd = E.paydayIn(S), pw = E.monthlyWage(S);
  const tw = SEA.WEATHER[SEA.weatherOf(S.day, t.to)]; rainAmb(SEA.weatherOf(S.day, t.to) === 'storm' ? 2 : SEA.weatherOf(S.day, t.to) === 'rain' ? 1 : 0);
  const status = `${t.sea ? '배를 타고 건너는 중' : '수레를 끌고 가는 중'} · ${done}/${t.total}일 · ${tw.icon} ${tw.name}${pw && pd <= 3 ? ` · 급료 ${pd === 1 ? '내일' : `D-${pd}`} ${won(pw)}${S.player.gold < pw ? ' (돈 모자람!)' : ''}` : ''}`;
  const sec = $('.travel');
  if (sec && sec.dataset.trip === key) {   // 같은 길이면 풍경은 그대로 두고 글자만 바꾼다
    sec.querySelector('.tdate').textContent = E.dateText(S.day);
    sec.querySelector('.tstat').textContent = status;
    sec.querySelector('.tprog i').style.width = `${100 * done / t.total}%`;
    return;
  }
  app.innerHTML = `<section class="travel" data-trip="${key}">
    ${XV.travelScene(t.sea, cityArtUrl(t.to))}
    <div class="dim2 tdate">${E.dateText(S.day)}</div>
    <h2>${esc(CITIES[t.from].name)} → ${esc(CITIES[t.to].name)}</h2>
    <div class="muted tstat">${status}</div>
    <div class="tprog"><i style="width:${100 * done / t.total}%"></i></div>
    <div class="log" id="tlog"></div>
  </section>`;
  if (!traveling) travelLoop();
}
async function travelLoop() {
  traveling = true;
  while (S.player.travel) {
    await new Promise(r => setTimeout(r, 480));
    const res = E.travelDay(S);
    commit();
    if (res.news?.length) showNews(res.news);
    if (S.player.travel) renderTravel();
    const logEl = $('#tlog');
    if (res.storm && logEl) logEl.textContent = '풍랑을 만나 하루를 지체했다.';
    if (res.late && logEl) logEl.textContent = res.weather === 'snow' ? '눈길에 수레바퀴가 빠져 하루를 지체했다.' : '빗길이 질척여 하루를 지체했다.';
    if (res.encounter) {
      const ttl = res.encTitle || '도적 습격';
      if (logEl) logEl.textContent = ttl === '맹수 습격' ? '수풀에서 짐승이 뛰쳐나왔다!' : ttl === '요괴 습격' ? '어둠 속에서 요괴가 나타났다!' : '도적 떼가 길을 막았다!';
      sfx.gong();
      await new Promise(r => setTimeout(r, 600));
      await runBattle(S, { title: ttl, enemies: res.encounter, ctx: { kind: 'road' } });
      commit();
    } else if (!res.arrived && !res.storm) {
      const ev = RD.rollRoad(S);
      if (ev) await roadEvent(ev);
    }
    if (!res.arrived && !res.encounter && S.player.travel) { const mo = EG.moonSinger(S, S.player.travel.sea); if (mo) { commit(); await modal(`<h3>보름달 바다</h3><p class="serif">${esc(mo)}</p>`); } }
    if (res.arrived) { EG.arrived(S, S.player.city); commit(); break; }
  }
  traveling = false;
  setTab('market', 'market');
  render();
  toast(`${CITIES[S.player.city].name}에 도착했다.`);
  XV.arriveFx(CITIES[S.player.city].name, `${CITIES[S.player.city].hanja} · ${E.dateText(S.day)}`);
  const wd = S.cities[S.player.city].tavern.find(o => o.wander);
  if (wd) setTimeout(() => toast(`주점에 떠돌이 장수 ${QU.josa(UNITS[wd.tid].name, '이', '가')} 들렀다는 소문이다!`), 900);
  setTimeout(() => { if (!$('#battle')?.hidden || !$('#modal-wrap')?.hidden) return; XP.introCard(); }, 700);   // 처음 온 도시: 소개 카드
}

// 길 위의 사건: 선택지를 고르고, 싸움이 나면 전투까지 치른다
async function roadEvent(ev) {
  sfx.tap();
  const v = RD.view(S, ev);
  const btns = v.choices.filter(c => c.ok).map(c => ({ label: c.label, cls: c.i === 0 ? 'pri' : '', value: c.i }));
  const i = await modal(`${sceneArt(ROAD_SCENE[ev.id] || (ev.sea ? 'sea_calm' : 'road_trade'), { title: esc(v.title), sub: S.player.travel?.sea ? '바닷길' : '길 위' })}<p class="serif">${esc(v.text)}</p>`, btns);
  const r = RD.choose(S, ev, i);
  commit();
  if (r.fight) {
    const logEl = $('#tlog'); if (logEl) logEl.textContent = r.text;
    sfx.gong();
    await new Promise(res => setTimeout(res, 500));
    const out = await runBattle(S, { title: r.title || v.title, enemies: r.fight, ctx: { kind: 'road' } });
    const msg = r.after?.(S, !!out.won);
    commit();
    if (msg) await modal(`<h3>${esc(v.title)}</h3><p>${esc(msg)}</p>`);
  } else {
    await modal(`<h3>${esc(v.title)}</h3><p>${esc(r.text)}</p>`);
  }
  if (S.player.travel) renderTravel();
}

// ---------------- 조작 ----------------
// 휴대폰 뒤로 버튼·Esc (v0.22): 창 닫기 → 장터로 → 한 번 더 누르면 나감
let backArmed = 0;
function onBack() {
  if (!$('#battle')?.hidden) return true;          // 싸우는 중에는 무시
  if (backPress()) return true;
  if (S && !$('.title') && tab !== 'market') { setTab('market'); render(); return true; }
  if (Date.now() - backArmed < 2000) return false;
  backArmed = Date.now(); toast('한 번 더 누르면 나갑니다'); return true;
}
try {
  history.pushState({ cs: 1 }, '');
  addEventListener('popstate', () => { if (onBack()) history.pushState({ cs: 1 }, ''); else history.back(); });
} catch (e) { /* */ }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) onBack(); });

// 휴대폰을 세게 흔들면 가끔 수레에서 짐 하나가 떨어진다 (이스터에그)
let shakeAt = 0;
addEventListener('devicemotion', ev => {
  const a = ev.accelerationIncludingGravity; if (!a || !S || $('.title')) return;
  const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
  if (g < 28 || Date.now() - shakeAt < 15000) return;
  shakeAt = Date.now();
  const t = EG.shakeDrop(S); if (t) { sfx.hit(); commit(); toast(t, 3500); render(); }
});
// 지도의 빈 바다를 3초 누르면 안개 속 섬 (이스터에그)
let seaHold = 0;
document.addEventListener('pointerdown', ev => {
  const el = ev.target.closest?.('.egg-sea'); if (!el || !S) return;
  clearTimeout(seaHold);
  seaHold = setTimeout(() => {
    const svg = el.ownerSVGElement; if (!svg) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'ghost-isle');
    const { x, y } = EG.ISLE;
    g.innerHTML = `<ellipse cx="${x}" cy="${y}" rx="26" ry="11" fill="#3d4a3a"/><ellipse cx="${x - 6}" cy="${y - 6}" rx="12" ry="8" fill="#56664f"/><path d="M${x + 4} ${y - 8} l6 -14 l6 14z" fill="#6c7b63"/><ellipse cx="${x}" cy="${y}" rx="40" ry="18" fill="#dfe6e3" opacity=".35"/>`;
    svg.appendChild(g); setTimeout(() => g.remove(), 4200);
    const first = EG.seeIsle(S); commit(); sfx.gong();
    toast(first ? '안개 속에 지도에 없는 섬이 보였다가… 사라졌다.' : '또 그 섬이다. 아무도 믿어 주지 않는다.', 4200);
  }, 3000);
}, true);
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(t, () => clearTimeout(seaHold), true);

document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act;
  if (a === 'now-more') { nowMore = true; render(); return; }
  if (a === 'notice') { sfx.tap(); ON.openNotice?.(); return; }
  if (a === 'qhelp') { ev.preventDefault(); sfx.tap(); modal(`<div class="qhtxt">${el.dataset.h}</div>`); return; }   // 「?」 설명 (접힌 제목 안에서도 접히지 않게)
  const fail = msg => { if (msg) { toast(msg); return true; } return false; };
  if (S && await XT.handle(a, el)) return;
  if (S && await LV.handle(a, el)) return;
  if (S && await XP.handle(a, el)) return;
  if (await ON.handle(a, el)) return;
  switch (a) {
    case 'continue': {
      if (!(await loginGate())) { if (!$('#modal-wrap:not([hidden])')) renderTitle(); break; }
      if (!S) { renderTitle(); break; }   // 로그인하며 다른 계정 기록이라 비워졌으면 시작 화면으로
      const away = EG.longAway(S);
      render();
      if (away) { const go = async () => { if (!$('#modal-wrap').hidden) return setTimeout(go, 1500); const out = {}; E.openBox(S, 1, out, { src: '반가운 선물' }); commit(); sfx.coin(); await modal(`<h3>어디 갔다 왔소!</h3><p class="serif">일행이 우르르 몰려와 반긴다. "한참을 기다렸소. 이거라도 받으시오."</p>${itemsHtml(out.items)}`); render(); }; setTimeout(go, 3000); }
      break;
    }
    case 'egg-coin': { const t = EG.pickCoin(S); if (t) { sfx.coin(); commit(); toast(t); render(); } break; }
    case 'egg-potato': { const r = EG.buyPotato(S); if (fail(r.err)) break; sfx.coin(); commit(); toast(r.text, 4500); render(); break; }
    case 'egg-name': {
      const now = Date.now(); nameTaps = now - nameTapAt < 1500 ? nameTaps + 1 : 1; nameTapAt = now;
      if (nameTaps === 10) { nameTaps = 0; const L = EG.nicknames(S, E.partyUnits(S).filter(u => !E.isHero(u)).map(u => E.unitName(S, u)));
        modal(`<h3>일행이 붙인 별명</h3>${L.length ? L.map(([n, k]) => `<p><b>${esc(n)}</b>: "우리 행수? 「<b class="gold">${esc(k)}</b>」라고들 부르지."</p>`).join('') : '<p>아직 별명을 붙여 줄 동료가 없다.</p>'}`); }
      break;
    }
    case 'egg-title': {   // 天商 글자를 일곱 번 누르면 엽전 비
      const now = Date.now(); titleTaps = now - titleTapAt < 1500 ? titleTaps + 1 : 1; titleTapAt = now;
      if (titleTaps === 7) { try { sessionStorage.setItem('cheonsang.coinrain', '1'); } catch (e) { /* */ } XV.setWeather('coin'); sfx.bigcoin(); coinShower(48); toast('하늘에서 엽전이 쏟아진다!'); }
      break;
    }
    case 'weather': openWeather(); break;
    case 'base-go': goTab('house'); setTimeout(() => { const h = [...document.querySelectorAll('.main summary, .main .sec')].find(x => /상단 본거지/.test(x.textContent)); const d = h?.closest('details'); if (d) d.open = true; h?.scrollIntoView({ block: 'start' }); document.querySelector('.main')?.scrollBy(0, -60); }, 60); break;
    case 'flag-info': LV.flagSheet(S, el.dataset.c || S.player.city); sfx.tap(); break;
    case 'flag-go': closeSheet(); goTab('house'); setTimeout(() => document.querySelector('.flagrank')?.scrollIntoView({ block: 'center' }), 60); break;
    case 'sfest': {
      const f = SEA.seasonFest(S.day); S.player.fest ??= {};
      if (!f || S.player.fest[f.key]) break;
      if (f.id === 'ssireum') {
        if (S.player.gold < 300) { toast('돈이 모자랍니다'); break; }
        S.player.gold -= 300; S.player.fest[f.key] = 1;
        const lv = v1Lv(QU.heroLv(S)), win = Math.random() < Math.min(0.85, 0.35 + lv / 150);
        if (win) { const prize = Math.round((1500 + lv * 60) * DIFF.gold / 10) * 10; S.player.gold += prize; E.unlock(S, 'ssireum'); sfx.bigcoin(); coinShower(24); bigText('천하장사!', `상금 ${won(prize)}`); }
        else { sfx.lose?.(); toast('모래판에 등이 닿았다. 내년을 기약하자.', 3600); }
      } else if (f.id === 'chilseok') {
        S.player.fest[f.key] = 1; const r = E.buyRumor(S, true); if (!r.err) lastRumor = r.text; sfx.tap();
      } else if (f.id === 'dongji') {
        S.player.fest[f.key] = 1; S.player.dongji = S.day + 10; sfx.heal(); toast('팥죽을 먹었다. 열흘 동안 길에서 도적·맹수를 덜 만난다.', 4000);
      } else {
        S.player.fest[f.key] = 1;
        for (const u of E.partyUnits(S)) { const mx = E.unitStats(S, u).hp; u.hp = Math.min(mx, u.hp + Math.round(mx * 0.3)); }
        sfx.heal(); toast('화전을 나눠 먹었다. 일행이 기운을 차렸다.', 3600);
      }
      commit(); render(); break;
    }
    case 'egg-tteok': { const t = EG.tteok(S); if (t) { sfx.heal(); commit(); toast(t, 4000); render(); } break; }
    case 'egg-cat': { const t = EG.petCat(S); if (t) { sfx.coin(); commit(); toast(t, 3500); render(); } break; }
    case 'title': renderTitle(); break;
    case 'a2hs': await addHome(); break;
    case 'new': if (!(await loginGate())) break; draft = { name: '', nation: 'joseon', gender: 'm', job: 'sword', perk: 'haggle' }; renderCreate(); break;
    case 'draft': draft[el.dataset.k] = el.dataset.v; renderCreate(); break;
    case 'start':
      if (!draft.name) { toast('이름을 지어 주세요'); $('#nm').focus(); break; }
      if (S) E.save(S);   // 시즌 상단을 만들 때도 지금 기록은 저장해 둔다
      S = E.newGame(draft); S.bornAt = Date.now(); { const eg = EG.nameEgg(S); if (eg) setTimeout(() => toast(eg, 4500), 1800); } if (ON.myUid()) { S.owner = ON.myUid(); S.ownerName = ON.accountName(); } setTab('market', 'market'); sfx.gong(); render();   // 여는 이야기는 1장 대화가 맡는다
      break;
    case 'tab': {   // 같은 탭을 다시 누르면 안의 작은 탭을 차례로 넘긴다 (v0.22)
      const t = el.dataset.t, ks = Object.keys(TABS[t]?.subs || {});
      if (t === tab && ks.length > 1) setTab(t, ks[(ks.indexOf(sub) + 1) % ks.length]); else if (t === tab && t === 'friends') ON.nextFtab(); else setTab(t);
      sfx.tap(); render(); window.scrollTo?.(0, 0); if (tab === 'friends') ON.onOpen(); break; }
    case 'bell': sfx.tap(); openBell(); break;
    case 'go-friends': closeSheet(); setTab('friends'); sfx.tap(); render(); ON.onOpen(); break;
    case 'go-together': closeSheet(); ON.setFtab('together'); setTab('friends'); sfx.tap(); render(); ON.onOpen(); break;
    case 'sub': setTab(tab, el.dataset.k); sfx.tap(); render(); break;
    case 'go-explore': closeSheet(); setTab('market', 'explore'); sfx.tap(); render(); break;
    case 'close-sheet': closeSheet(); break;
    case 'good': openGood(el.dataset.g); break;
    case 'good-q': gq = Math.max(1, +el.dataset.q || 1); openGood(el.dataset.g, true); break;
    case 'tax-info': XT.openTaxInfo(); break;
    case 'q': {
      if (el.dataset.set !== undefined) gq = +el.dataset.set; else gq = Math.max(0, gq + +el.dataset.d);
      openGood(openSheet.g, true); break;
    }
    case 'buy': {
      const g = el.dataset.g, r = E.buy(S, g, gq);
      if (fail(r.err)) break;
      sfx.coin(); toast(`${GOODS[g].name} ${gq}개를 ${won(r.cost)}에 샀다.`); closeSheet(); render(); break;
    }
    case 'sell': {
      const g = el.dataset.g, q = Math.min(gq, S.player.cargo[g]?.q || 0), r = E.sell(S, g, q);
      if (fail(r.err)) break;
      closeSheet(); render();
      if (r.big) jackpot(r.profit); else { sfx.coin(); toast(`${GOODS[g].name} ${q}개를 ${won(r.rev)}에 팔았다. ${r.profit >= 0 ? '이익' : '손해'} ${won(Math.abs(r.profit))}${r.evb ? ` (잔치 덤 +${won(r.evb)})` : ''}${r.tax ? ` · 세금 ${won(r.tax)}` : ''}${r.saved ? ` (감면으로 ${won(r.saved)} 아낌)` : ''}`); }
      break;
    }
    case 'cart': { if (fail(E.upgradeCart(S))) break; sfx.coin(); toast(`수레를 늘렸다. 이제 ${E.cartCap(S)}개까지 싣는다.`); render(); break; }
    case 'perk-menu': perkMenu(); break;
    case 'perk-pick': {
      const k = el.dataset.k, cost = E.perkChangeCost(S);
      closeSheet();
      modal(`<h3>특기 바꾸기</h3><p>「${esc(PERKS[S.player.perk]?.name || '')}」${jo(PERKS[S.player.perk]?.name || '', '을', '를').slice(-1)} 버리고 「${esc(PERKS[k].name)}」${jo(PERKS[k].name, '으로', '로').replace(PERKS[k].name, '')} 바꿀까? ${won(cost)}이 든다.</p><p class="dim2">${esc(perkText(k, S.player.gradeGot || 0))}</p>`, [{ label: '그만두기', value: false }, { label: `바꾸기 ${won(cost)}`, cls: 'pri', value: true }])
        .then(ok => { if (!ok) return; if (fail(E.changePerk(S, k))) return; sfx.coin(); E.save(S); toast(`특기가 「${PERKS[k].name}」${jo(PERKS[k].name, '으로', '로').replace(PERKS[k].name, '')} 바뀌었다.`); render(); });
      break;
    }
    case 'rumor': {
      const free = !!el.dataset.free;
      const r = E.buyRumor(S, free);
      if (fail(r.err)) break;
      if (free) S.player.freeRumor[S.player.city] = S.day;
      if (!free && r.text === lastRumor) { S.player.gold += E.rumorCost(S); commit(); toast('주모: "아까 한 얘기잖소. 돈은 도로 가져가시오."', 4000); }
      lastRumor = r.text; sfx.tap(); render(); break;
    }
    case 'price-rumor': {   // 2026-12-15 주점 「모든 도시 시세 듣기」
      const r = E.buyPriceRumor(S);
      if (fail(r.err)) break;
      commit(); sfx.coin(); toast(`주모: "요즘 각 도시 시세는 이렇다오." — 모든 도시 시세를 오늘 것으로 알게 됐다 (${won(r.cost)})`, 3500);
      if (el.closest('#sheet')) XT.openPriceTable(); else render();
      break;
    }
    case 'cchip': { const d = document.getElementById('cchip-' + el.dataset.i); if (d) { const open = d.hidden; document.querySelectorAll('.cchip-d').forEach(x => x.hidden = true); d.hidden = !open; } break; }
    case 'hire': {
      const o = S.cities[S.player.city].tavern[+el.dataset.i];
      if (fail(E.hire(S, +el.dataset.i))) break;
      sfx.coin(); render();   // 획득 연출(카드 뒤집기)은 render가 띄운다 (v0.37)
      if (UNITS[o.tid].rarity === 3) { const tale = QU.taleFor(o.tid); if (tale) modal(`<h3>${esc(UNITS[o.tid].name)}</h3><p>${esc(tale)}</p>`); }   // 연출 아래에 깔려 닫으면 보인다
      break;
    }
    case 'join': { const w = S.wars.find(x => x.id === +el.dataset.w); if (fail(E.joinWar(S, w, S.cities[S.player.city].owner))) break; sfx.gong(); render(); break; }
    case 'mission': {
      const w = S.wars.find(x => x.id === +el.dataset.w);
      await runBattle(S, { title: `${FACTIONS[E.enemySide(w)].name} 부대와 교전`, enemies: E.warSquad(S, w, false), ctx: { kind: 'war', war: w } });
      render(); break;
    }
    case 'siege': {
      const w = S.wars.find(x => x.id === +el.dataset.w);
      const go = await modal(`<h3>${w.side === 'att' ? '공성전' : '수성전'}</h3><p>${esc(FACTIONS[E.enemySide(w)].name)} 장수와 결전을 벌인다. 이기면 전세가 크게 기운다.</p>`, [{ label: '출진', cls: 'pri', value: true }, { label: '물러서기', value: false }]);
      if (!go) break;
      sfx.gong();
      await runBattle(S, { title: '결전', enemies: E.warSquad(S, w, true), ctx: { kind: 'siege', war: w } });
      render(); break;
    }
    case 'supply': openSupply(S.wars.find(x => x.id === +el.dataset.w)); break;
    case 'deliver': {
      const w = S.wars.find(x => x.id === +el.dataset.w), g = el.dataset.g, have = S.player.cargo[g]?.q || 0;
      const q = have > 0 ? await askQty(`${esc(GOODS[g].name)} 군수 납품`, have, { note: `<div class="dim2">수레에 ${have}개 · 전부 넘기면 약 ${won(E.quoteSell(S, S.player.city, g, have) / (1 - E.taxRate(S, S.player.city)) * 1.15)}. 공적은 한 번에 +${SUPPLY_MERIT.once}까지</div>`, ok: '납품' }) : have;   // 2026-12-16 수량 고르기
      if (have > 0 && !q) break;
      const r = E.sell(S, g, q, { supply: true });
      if (fail(r.err)) break;
      // 2026-12-15 납품 공적 상한: 한 번 +30, 한 전쟁에서 납품으로 +300까지 (판 금액÷250 그대로면 은 한 짐에 +1,000이라 관직이 단숨에 오르던 것)
      const merit = Math.max(0, Math.min(SUPPLY_MERIT.once, Math.max(1, Math.round(r.rev / 250)), SUPPLY_MERIT.war - (w.supMerit || 0))); w.supMerit = (w.supMerit || 0) + merit;
      E.warContribute(S, w, Math.min(10, r.rev / 600), merit);
      E.logAct(S, 'war', `군수 납품: ${FACTIONS[E.mySide(w)]?.name || ''}에 ${GOODS[g].name} ${q}개 (${Math.round(r.rev).toLocaleString()}냥, 공적 +${merit})`);
      closeSheet(); render();
      if (r.big) jackpot(r.profit); else sfx.coin();
      toast(`${GOODS[g].name} ${q}개 납품: ${won(r.rev)}, 공적 +${merit}${merit < SUPPLY_MERIT.once && (w.supMerit || 0) >= SUPPLY_MERIT.war ? ' (이번 전쟁 납품 공적은 다 받았다)' : ''}`);
      break;
    }
    case 'heal': { if (fail(E.heal(S, el.dataset.i === '1'))) break; sfx.heal(); toast('일행이 기운을 되찾았다.'); render(); break; }
    case 'unseal': {
      const b = el.dataset.b;
      if (fail(E.unseal(S, b))) break;
      sfx.gong(); setTimeout(() => { sfx.bigcoin(); coinShower(24); }, 900);
      await modal(`<div class="flip"><div class="inner"><div class="face back">封</div><div class="face front">${portrait(b, UNITS[b])}</div></div></div>
        <h3 style="text-align:center">${esc(UNITS[b].name)}</h3><p style="text-align:center">${stars(4)} 전설 용병이 봉인에서 풀려나 상단에 합류했다!</p>${QU.taleFor(b) ? `<p class="muted">${esc(QU.taleFor(b))}</p>` : ''}`);
      render(); break;
    }
    case 'city': openCity(el.dataset.c); break;
    case 'go': { if (fail(E.startTravel(S, el.dataset.c))) break; closeSheet(); commit(); render(); break; }
    case 'hunt': case 'boss': {
      const h = el.dataset.h; let boss = a === 'boss';
      if (partyTired()) { const ok = await modal('<h3>지친 일행</h3><p>일행이 많이 다쳤다. 여관에서 하루 쉬고 싸우는 편이 낫다.</p>', [{ label: '치료하러 가기', cls: 'pri', value: 'heal' }, { label: '그래도 싸운다', cls: 'warn', value: true }, { label: '그만두기', value: false }]);
        if (ok === 'heal') { goHeal(); break; } if (!ok) break; }
      if (boss) sfx.gong();
      const news = S.news.length;
      // 이어 싸우기 (v0.24): 사냥에서 이기면 「다음 판」. 일행이 지쳤거나 보스가 나오면 멈춘다
      const tired = () => { const P = E.partyUnits(S); const hp = P.reduce((t, u) => t + u.hp, 0) / P.reduce((t, u) => t + E.unitStats(S, u).hp, 0); return hp < 0.6 ? `일행 체력 ${Math.round(hp * 100)}% — 쉬고 싸우자` : null; };   // 40%에선 다음 판에서 자주 져 60%로
      for (;;) {   // 판 수 제한 없음 (2026-12-23): 지치거나 보스가 나오거나 「그만」을 누르면 멈춘다
        const had = E.bossAvailable(S, h);   // 보스는 새로 나타났을 때만 멈춘다
        const out = await runBattle(S, { title: `${HUNTS[h].name}${boss ? ' · ' + E.foeName(HUNTS[h].boss) : ''}`, enemies: E.huntParty(S, h, boss), ctx: { kind: boss ? 'boss' : 'hunt', hunt: h },
          next: boss ? null : '다음 판 ›', nextWhy: () => tired() || (!had && E.bossAvailable(S, h) ? `${jo(E.foeName(HUNTS[h].boss), '이', '가')} 나타났다` : null),
          bossBtn: () => !boss && E.bossAvailable(S, h) ? `⚔ ${HUNTS[h].den ? '두령' : HUNTS[h].field ? '우두머리' : '보스'} ${E.foeName(HUNTS[h].boss)} 도전` : null });
        commit();
        if (out?.boss) { boss = true; sfx.gong(); continue; }   // 결과 창의 빨간 버튼: 바로 우두머리·보스전
        if (!out?.next) break;
      }
      render(); if (S.news.length > news) showNews(S.news.slice(0, 1));
      break;
    }
    case 'unit': openUnit(+el.dataset.u); break;
    case 'foe': openFoe(el.dataset.e); break;
    case 'hunt-list': { const d = [...document.querySelectorAll('.main details.fold')].find(x => /사냥터/.test(x.querySelector('summary')?.textContent || '')); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break; }
    case 'mapzoom': mapZoom = mapZoom > 1 ? 1 : 1.8; try { localStorage.setItem('cheonsang.mapzoom', mapZoom); } catch (e) { /* */ } render(); break;
    case 'payinfo': { const w = E.monthlyWage(S); toast(`${E.paydayIn(S)}일 뒤 용병 급료 ${jo(won(w), "이", "가")} 나간다.${S.player.gold < w ? ` ${won(w - S.player.gold)} 모자란다. 모자라면 용병들이 투덜댄다.` : ''}`); break; }
    case 'story-go': { const ch = ST.chapter(S), g = ch?.goals[+el.dataset.i]; if (!g) break; sfx.tap();
      if (g.done) { toast('이미 이룬 목표다.'); break; }
      if (g.go[0] === 'map' && g.go[2] !== 'g.city.adj' && typeof g.go[2] === 'function' && g.go[2](S).includes('hunt') && partyTired()) { goHeal('허 행수: "그 몸으로는 못 싸우네. 먼저 일행을 치료하게."'); break; }   // 지친 채로 사냥만 짚어 막히지 않게
      { const sel = typeof g.go[2] === 'function' ? g.go[2](S) : g.go[2]; setTab(g.go[0], g.go[1]); render();
        if (!guideHl(sel, true, sel === '[data-act=sell-all]') && sel === '[data-act=sell-all]') { setTab('map', 'map'); render(); guideHl('g.city.adj', true); toast('허 행수: "여기선 남지 않네. 실은 짐을 비싸게 받는 이웃 도시로 가 보게."'); } }   // 팔아서 남는 게 없으면 이웃 도시로
      break; }
    case 'story-talk': { const ch = ST.chapter(S); if (!ch) break; sfx.tap(); modal(sceneHtml(ch.C, ch.C.intro, true)); break; }
    case 'story-done': {
      const r = ST.finish(S); if (!r) break;
      sfx.bigcoin(); coinShower(30); commit();
      modal(`${sceneHtml(r.C, r.C.outro)}<div class="sc-rw"><b class="gold">+${won(r.gold)}</b>${itemsHtml(r.items)}${unlockedHtml(S.story.done)}${r.C.opens ? `<div class="dim2">이제 해 볼 것: ${esc(r.C.opens)}</div>` : ''}</div>`, [{ label: '다음 장으로', cls: 'pri', value: true }]).then(() => render());
      break; }
    case 'tut-show': { const t = E.TUTORIAL[S.player.tutorial]; if (!t?.go) break; sfx.tap(); setTab(t.go[0], t.go[1]); render(); guideHl(t.go[2], true); break; }
    case 'tut-end': S.player.tutorial = E.TUTORIAL.length; sfx.tap(); commit(); render(); toast('허 행수: "그럼 이제 혼자 해 보게."'); break;
    case 'pick-skill': { const uid = +el.dataset.u; if (fail(E.pickSkill(S, uid, el.dataset.k))) break; sfx.tap(); commit(); openUnit(uid); toast(`필살기 「${SKILLS[el.dataset.k].name}」를 쓴다.`); break; }
    case 'utab': uTab = el.dataset.t; sfx.tap(); openUnit(+el.dataset.u); break;
    case 'drill': { const e = E.drill(S, +el.dataset.u, el.dataset.k); if (e) { toast(e); break; } sfx.coin(); commit(); openUnit(+el.dataset.u); break; }
    case 'drill-reset': { const u = E.unitById(S, +el.dataset.u), c = E.drillResetCost(u);
      if (!await modal(`<h3>단련 다시 찍기</h3><p>찍은 점수를 모두 돌려받는다. ${c ? `값 ${won(c)} (다음엔 두 배)` : '이번은 공짜, 다음부터는 돈이 든다.'}</p>`, [{ label: '그만두기', value: false }, { label: '다시 찍기', cls: 'pri', value: true }])) break;
      const e = E.drillReset(S, u.uid); if (e) { toast(e); break; } commit(); render(); openUnit(u.uid); break; }
    case 'row': {
      const uid = +el.dataset.u, u = E.unitById(S, uid);
      let err = E.moveRow(S, uid);
      if (err === 'full') {
        const to = E.rowOf(u) === 'f' ? 'b' : 'f', toN = to === 'f' ? '앞줄' : '뒷줄';
        const other = await pickSwap(`${toN}이 가득 찼다`, `${toN}은 ${E.ROW_MAX}명까지. ${esc(jo(E.unitName(S, u), '과', '와'))} 자리를 바꿀 사람을 고르세요.`, E.partyUnits(S).filter(x => x.uid !== uid && E.rowOf(x) === to));
        if (other == null) { openUnit(uid); break; }
        err = E.moveRow(S, uid, other);
      }
      if (fail(err)) break;
      sfx.tap(); commit(); render(); openUnit(uid); break;
    }
    case 'pre-save': { E.savePreset(S, el.dataset.k); sfx.tap(); commit(); render(); toast(`${E.PRESETS[el.dataset.k]} 편성으로 저장했다.`); break; }
    case 'pre-load': { const msg = E.loadPreset(S, el.dataset.k); sfx.tap(); commit(); render(); toast(msg || `${E.PRESETS[el.dataset.k]} 편성을 불러왔다.`); break; }
    case 'ptbig': {   // 상세 창 그림을 누르면 화면 가득 크게 (2027-01-01). 아무 데나 누르면 닫힌다
      // data-u: 내 용병 · data-k(+data-t 용병 종류 / data-e 적): 도감·적 상세에서
      const u = el.dataset.u ? E.unitById(S, +el.dataset.u) : null, De = ENEMIES[el.dataset.e];
      const key = u ? unitArtKey(S, u.tid, E.artTier(u)) : el.dataset.k; if (!key) break; sfx.tap?.();
      const info = u ? UNITS[u.tid] : De ? { nation: De.fam, cls: De.cls, mark: De.mark } : UNITS[el.dataset.t] || {};
      const d = document.createElement('div'); d.className = 'ptbig';
      d.innerHTML = `<div class="ptbig-in">${portrait(key, info)}</div><b>${esc(u ? E.unitName(S, u) : el.dataset.n || '')}</b><small>누르면 닫힌다</small>`;
      const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 180); };
      d.onclick = close; document.body.appendChild(d);
      break;
    }
    case 'artpv': {   // 전직 단계 그림 미리보기
      const u = E.unitById(S, +el.dataset.u), t = +el.dataset.t; if (!u) break;
      const ready = E.isHero(u) || t === 0 || hasTierArt(u.tid, t, S.player.gender);
      await modal(`<div class="artpv">${portrait(unitArtKey(S, u.tid, t), UNITS[u.tid])}</div><h3 style="text-align:center;margin:8px 0 2px">${esc(el.dataset.n)}</h3>
        <p class="dim2" style="text-align:center">${t === E.unitTier(u) ? '지금 모습' : t < E.unitTier(u) ? '지나온 모습' : '전직하면 이 모습이 된다'}${ready ? '' : ' · 이 단계 그림은 아직 없어 앞 단계 그림으로 보인다'}</p>`, [{ label: '닫기', value: true }]);
      break;
    }
    case 'autoparty': { const k = el.dataset.k || S.autoMode || 'bal', fam = el.dataset.fam || E.localFam(S); E.autoParty(S, k, fam); sfx.tap(); commit(); render();
      toast(k === 'weak' ? (fam ? `${FAM_NAME[fam]}의 약점 역할을 먼저 넣었다.` : '이 도시엔 사냥터가 없어 균형 있게 짰다.') : `「${E.AUTO_MODES[k]}」 기준으로 출전 파티를 짰다.`); break; }
    case 'toggle': {
      const uid = +el.dataset.u; let err = E.togglePartyMember(S, uid);
      if (err === 'full') {
        const out = await pickSwap('누구와 바꿀까?', `출전은 주인공 포함 ${E.partyCap(S)}명까지${E.partyCap(S) < E.PARTY_MAX ? ` (관직이 오르면 늘어남, 최대 ${E.PARTY_MAX}명)` : ''}. 대기로 뺄 사람을 고르면 ${esc(jo(E.unitName(S, E.unitById(S, uid)), '이', '가'))} 그 자리에 선다.`, E.partyUnits(S).filter(x => !E.isHero(x)));
        if (out == null) { openUnit(uid); break; }
        err = E.swapPartyMember(S, uid, out);
      }
      if (fail(err)) break;
      sfx.tap(); commit(); closeSheet(); render(); break;
    }
    case 'lsort': listSort = el.dataset.k; try { localStorage.setItem('cheonsang.listSort', listSort); } catch (e) { /* */ } sfx.tap(); render(); break;
    case 'lfilter': listFilter = el.dataset.k; try { localStorage.setItem('cheonsang.listFilter', listFilter); } catch (e) { /* */ } sfx.tap(); render(); break;
    case 'trial': {
      const u = E.unitById(S, +el.dataset.u);
      if (fail(E.canTrial(S, u))) break;
      closeSheet(); sfx.gong();
      for (const x of E.partyUnits(S)) x.hp = E.unitStats(S, x).hp;   // 시험은 몸을 추스른 채로 치른다
      await runBattle(S, { title: `전설 시험 · ${TRIALS[u.tid].title}`, enemies: E.trialEnemies(S, u), ctx: { kind: 'trial', uid: u.uid } });
      commit(); render(); openUnit(u.uid); break;
    }
    case 'mtrial': {
      const u = E.unitById(S, +el.dataset.u);
      if (fail(E.canMythTrial(S, u))) break;
      closeSheet(); sfx.gong();
      for (const x of E.partyUnits(S)) x.hp = E.unitStats(S, x).hp;
      await runBattle(S, { title: `신화 시련 · ${UNITS[u.tid].name}의 그림자`, enemies: E.mythTrialEnemies(S, u), ctx: { kind: 'mtrial', uid: u.uid } });
      commit(); render(); openUnit(u.uid); break;
    }
    case 'mythup': {
      const u = E.unitById(S, +el.dataset.u);
      if (fail(E.mythUp(S, u.uid))) break;
      commit(); closeSheet(); render(); sfx.bigcoin(); coinShower(30); bigText('신화!', E.unitName(S, u)); break;
    }
    case 'awaken': {
      const u = E.unitById(S, +el.dataset.u);
      if (fail(E.awaken(S, u.uid))) break;
      closeSheet(); render(); sfx.bigcoin(); bigText('각성!', E.unitName(S, u)); break;
    }
    case 'promote': case 'ascend': case 'legend': {
      const u = E.unitById(S, +el.dataset.u), before = E.unitTier(u);
      if (fail(a === 'promote' ? E.promote(S, u.uid) : a === 'ascend' ? E.ascend(S, u.uid) : E.legendUp(S, u.uid))) break;
      closeSheet(); render(); sfx.bigcoin();
      const tier = E.unitTier(u), title = ['', '전직!', '영웅 탄생!', '전설 탄생!'][tier];
      const msg = tier >= 2 ? `필살기가 「${SKILLS[E.baseSkill(u)].name}」으로 강해졌다.` : '능력치가 크게 올랐다.';
      if (tier === 3) coinShower();
      if (hasTierArt(u.tid, tier, S.player.gender)) {   // 새 단계 그림이 있으면 옛 모습에서 새 모습으로 뒤집어 보여 준다
        await modal(`<div class="flip ${tier === 2 ? 'gold' : ''}"><div class="inner"><div class="face back pt-old">${portrait(unitArtKey(S, u.tid, before), UNITS[u.tid])}</div><div class="face front">${portrait(unitArtKey(S, u.tid, tier), UNITS[u.tid])}</div></div></div>
          <h3 style="text-align:center">${title}</h3><p style="text-align:center">${esc(E.unitName(S, u))}<br><span class="dim2">${msg} 새 모습이 되었다.</span></p>`);
      } else bigText(title, `${E.unitName(S, u)}`);
      if (tier >= 2 && !hasTierArt(u.tid, tier, S.player.gender)) toast(msg);
      if (tier === 3) await modal(`<h3>${esc(E.unitName(S, u))}</h3><p class="serif">${esc(LEGEND_FORM[u.tid].tale)}</p>`);
      break;
    }
    case 'dismiss': {
      const u = E.unitById(S, +el.dataset.u);
      const ok = await modal(`<h3>내보내기</h3><p>${esc(jo(E.unitName(S, u), '을', '를'))} 내보낼까? 되돌릴 수 없다. 끼고 있던 장비는 가방으로 온다.</p>`, [{ label: '내보낸다', cls: 'warn', value: true }, { label: '그만두기', value: false }]);
      if (!ok) break;
      const hadEq = ['w', 'h', 'a', 'r'].some(k => u.eq?.[k]);
      const lost = E.dismiss(S, u.uid); closeSheet(); render();
      if (hadEq) toast(lost ? `가방이 가득 차 장비 ${lost}개를 잃었다.` : '장비는 대장간 가방에 넣어 두었다.');
      break;
    }
    case 'mute': setMuted(!isMuted()); render(); break;
    case 'bgm': setBgm(!bgmOn()); render(); break;
    case 'fullscreen':
      localStorage.setItem(FS_KEY, fsWanted() ? '0' : '1');
      if (!fsWanted() && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      render(); break;
    case 'export': {
      const code = E.exportCode(S);
      await modal(`<h3>백업 코드</h3><p class="muted">이 코드를 메모장 같은 곳에 저장해 두면, 다른 기기에서 불러올 수 있다.</p><textarea id="code" readonly>${esc(code)}</textarea><button style="width:100%;margin-top:8px" id="copy">복사하기</button>`, [{ label: '닫기', value: true }]);
      break;
    }
    case 'import': {
      const p = modal('<h3>백업 코드로 불러오기</h3><p class="muted">지금 진행 중인 게임은 덮어써진다.</p><textarea id="code" placeholder="백업 코드를 붙여 넣기"></textarea>', [{ label: '불러오기', cls: 'pri', value: 'go' }, { label: '취소', value: null }]);
      const ta = $('#code'); let val = '';
      ta.oninput = () => { val = ta.value; };
      if (await p !== 'go') break;
      try { S = E.importCode(val); setTab('market', 'market'); E.save(S); render(); toast('불러왔다.'); } catch (e) { toast(e.message === 'old-era' ? '지난 시대의 백업 코드는 새 시대에서 불러올 수 없다. 새 상단으로 시작해 주세요.' : '코드가 올바르지 않다.', 4000); }
      break;
    }
    case 'reset': {
      const ok = await modal('<h3>처음부터</h3><p>지금 게임이 지워진다. 백업 코드를 먼저 만들어 두는 것이 좋다.</p>', [{ label: '지우고 새로 하기', cls: 'warn', value: true }, { label: '그만두기', value: false }]);
      if (!ok) break;
      E.wipe(); S = null; renderTitle(); break;
    }
  }
});

// 백업 코드 복사 (모달 안의 버튼)
document.addEventListener('click', async ev => {
  if (ev.target.id !== 'copy') return;
  const ta = $('#code');
  try { await navigator.clipboard.writeText(ta.value); toast('복사했다.'); }
  catch (e) { ta.select(); toast('길게 눌러 복사하세요.'); }
});

function openSupply(w) {
  const c = S.player.city;
  const list = Object.keys(WAR_BOOM).filter(g => S.player.cargo[g]);
  openSheet(`<h3>군수품 납품</h3><p class="muted">${esc(FACTIONS[E.mySide(w)].name)} 군에 시세보다 15% 비싸게, 세금 없이 넘긴다. 250냥어치마다 공적 1 (한 번에 최대 30, 한 전쟁에서 납품으로 최대 300).</p>
    ${list.length ? list.map(g => {
      const q = S.player.cargo[g].q, rev = Math.round(E.quoteSell(S, c, g, q) / (1 - E.taxRate(S, c)) * 1.15);
      return `<div class="good" style="width:100%;margin:0 0 6px"><div class="gico">${GOODS[g].icon}</div><div class="gname"><b>${GOODS[g].name}</b><small>${q}개</small></div>
        <button class="pri sm" data-act="deliver" data-w="${w.id}" data-g="${g}">${won(rev)}</button></div>`;
    }).join('') : `<div class="empty">납품할 물건이 없다. ${Object.keys(WAR_BOOM).map(g => GOODS[g].name).join(', ')} 같은 물건을 싣고 오자.</div>`}`);
}

// 전체 화면: 브라우저는 사용자가 화면을 눌러야만 전체 화면을 허락하므로, 전체 화면이 아니면 다음 터치 때 다시 요청한다.
// 홈 화면에 추가한 앱은 manifest display: standalone(2026-12-16부터, 위쪽 검은 상태바).
const FS_KEY = 'cheonsang.fullscreen';
// 2026-12-16 홈 화면 앱(바로가기)으로 열면 기본은 전체 화면을 켜지 않는다: 삼성 인터넷이 카메라 줄을 흰색으로 칠해서.
// 위쪽은 theme_color(검정) 상태바가 된다. 설정에서 직접 켠 사람만 전체 화면.
const fsWanted = () => { const v = localStorage.getItem(FS_KEY); return v ? v !== '0' : !isInstalled(); };
const fsActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || matchMedia('(display-mode: fullscreen)').matches;
const fsSupported = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function enterFull() {
  if (!fsWanted() || fsActive() || !fsSupported()) return;
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.then) p.then(() => screen.orientation?.lock?.('portrait').catch(() => {})).catch(() => {});
  } catch (e) { /* 막힌 환경(액자 안 등)에서는 조용히 넘어감 */ }
}
document.addEventListener('pointerup', e => { if (!e.target.closest?.('[data-act="fullscreen"]')) enterFull(); }, true);

// 오프라인 지원: 웹사이트(https)로 열었을 때만. 범위는 이 폴더(cheonsang/)로 한정된다.
if ('serviceWorker' in navigator && window.isSecureContext && !window.claude && !TEST) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {}));
}

// 시작
renderTitle();
watchLeave(() => S);
BV_HOOK.crest = s => ON.crestHtml(ON.crestOf(s));
ON.init({ runBattle, toTitle: () => { closeSheet?.(); renderTitle(); }, getS: () => S, full: () => { if (S && !$('.title')) render(); }, setS: v => { S = v; E.save(S); if ($('.title')) renderTitle(); else render(); }, render: () => { if ($('.title')) renderTitle(); else if (S && (tab === 'friends' || tab === 'admin') && !S.player.travel && $('.main')) render(); }, goAdmin: () => { closeSheet?.(); setTab('admin'); render(); } });
hanjaFont();
connectCloud().then(cloud => {
  if (!cloud) return;
  S = E.migrate(cloud);
  if ($('.title')) renderTitle();   // 타이틀에 있으면 이어하기를 클라우드 저장으로 바꿔 보여 준다
});
