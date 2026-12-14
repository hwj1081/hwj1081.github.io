// 온라인: 구글 로그인, 클라우드 저장, 하나의 세상(로그인한 모두가 동료), 순위표, 본거지 구경, 선물, 관리자.
// Firebase는 이 폴더 안의 js/vendor/firebase.js에서 필요할 때만 불러온다(혼자 하기·오프라인에는 영향 없음).
import { $, esc, won, toast, modal, openSheet, closeSheet } from './kit.js';
import * as E from './engine.js';
import { portrait, unitArtKey } from './art.js';
import { UNITS, GOODS, MATS, FACTIONS, JOBS, CITIES, ENEMIES, HUNTS, PRICE_MULT, growth, foeTier, toOldLv, BAG_MAX } from './data.js';
import { snapTeam, fromSnap, createBattle, bigUp, PARTY_SCALE, WEAK_OF } from './battle.js';
import { setSaveHook, wipeSeason, localLoadSeason, replaceSave } from './storage.js';
import { BOX, itemName } from './items.js';
import { itemsHtml, upsHtml } from './battleview.js';
import { gradeOf } from './grade.js';
import * as SG from './siege.js';
import * as UN from './union.js';

const CFG = {
  apiKey: 'AIzaSyCauaVgX4eUhSQjXCPDj495IAr3PQy8jvk',
  authDomain: 'mobile-game-f5f80.firebaseapp.com',
  databaseURL: 'https://mobile-game-f5f80-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'mobile-game-f5f80',
  storageBucket: 'mobile-game-f5f80.firebasestorage.app',
  messagingSenderId: '918732659386',
  appId: '1:918732659386:web:9926cea18be5f86b7ac083',
};
const K_ON = 'cheonsang.online';      // 한 번이라도 로그인했으면 '1' (다음에 열 때 자동 연결)
const K_NOTICE = 'cheonsang.noticeSeen';   // 마지막으로 본 공지 시각
const WORLD = 'world';   // 방 없이 모두가 함께하는 하나의 세상 (Firestore guilds/world)

let fb = null, auth = null, db = null, rtdb = null, fbApp = null, user = null, booting = null;
let SO = null;            // 실시간 소통 (js/social.js, 로그인 뒤에 불러옴)
let ctx = { getS: () => null, setS: () => {}, render: () => {} };
let guild = null;          // 세상 문서 { code: 'world', admin, adminName, banned: [uid], notice: {text, at} }
let members = [];          // 동료들의 공개 정보
let gifts = [];            // 나에게 온 선물
let busy = false, loaded = false, lastErr = '';
let pushTimer = null, pushing = false, lastPushed = 0, pushAgain = null;

const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* */ } } };
const errText = e => {
  const c = e?.code || '';
  if (c.includes('popup-closed') || c.includes('cancelled-popup')) return '로그인 창을 닫았다.';
  if (c.includes('network') || c.includes('unavailable')) return '인터넷에 연결되지 않았다.';
  if (c.includes('permission')) return '권한이 없다. (접근 규칙을 확인해 주세요)';
  if (c.includes('unauthorized-domain')) return '이 주소에서는 구글 로그인을 쓸 수 없다. 아래 「브라우저로 열기」를 눌러 주세요.';
  if (c.includes('internal-error') || c.includes('web-storage') || c.includes('operation-not-supported')) return '이 화면에서는 구글 로그인 창이 열리지 않는다. 아래 「브라우저로 열기」로 크롬·사파리에서 열어 주세요.';
  return e?.message ? String(e.message).slice(0, 80) : '알 수 없는 오류';
};

export const signedIn = () => !!user;
// 로그인이 안 되는 곳 (v0.26.1): 다른 페이지 안(Claude 아티팩트 등)이나 앱 안 브라우저(카카오톡·인스타 등)
const PAGE_URL = 'https://hwj1081.github.io/cheonsang/';
function loginEnv() {
  let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  const ok = /(^|\.)github\.io$|^localhost$|^127\.|^game\.test$/.test(location.hostname);
  if (framed || !ok) return 'frame';
  if (/KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Line\/|NAVER\(|DaumApps|everytimeApp|; wv\)/i.test(navigator.userAgent || '')) return 'inapp';
  return '';
}
function openOutside(force) {
  const ua = navigator.userAgent || '', url = location.hostname.endsWith('github.io') ? location.origin + location.pathname : PAGE_URL;
  if (/KAKAOTALK/i.test(ua)) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); return; }
  // 안드로이드: 크롬으로 바로 넘긴다 (앱 안 브라우저든, 로그인이 막힌 화면이든)
  if (/Android/i.test(ua) && (force || loginEnv() === 'inapp')) { location.href = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`; return; }
  let w = null; try { w = window.open(url, '_blank', 'noopener'); } catch (e) { /* */ }
  if (w) return;
  try { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { /* */ }
  try { if (window.top !== window.self) { window.top.location.href = url; return; } } catch (e) { /* */ }
  try { navigator.clipboard?.writeText(url); } catch (e) { /* */ }
}
// 구글 로그인이 막히는 오류 (앱 안 브라우저·다른 페이지 안)
const blockedErr = e => /unauthorized-domain|internal-error|web-storage|operation-not-supported|disallowed/.test(String(e?.code || e?.message || ''));
// 기록 코드: 저장을 글자로 옮긴다 (로그인이 안 되는 곳에서 하던 기록을 브라우저로 가져갈 때)
const CODE_HEAD = 'CHS1:';
let codeText = '';
document.addEventListener('input', e => { if (e.target.id === 'savecode-in') codeText = e.target.value; }, true);
async function copySaveCode() {
  const S = ctx.getS() || E.load();
  if (!S) { toast('옮길 기록이 없다.'); return; }
  const code = CODE_HEAD + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  let done = false;
  try { await navigator.clipboard.writeText(code); done = true; } catch (e) { /* 막힌 곳: 직접 복사 */ }
  modal(`<h3>기록 코드</h3><p>${done ? '복사했다. ' : ''}브라우저에서 연 천상의 동료 탭 › 「기록 코드 붙여넣기」에 넣으면 이 기록이 그대로 옮겨진다.</p>
    <textarea readonly rows="4" style="width:100%;font-size:11px" onclick="this.select()">${esc(code)}</textarea>
    <p class="dim2">${done ? '' : '눌러서 모두 고른 뒤 복사해 주세요. '}길이 ${code.length.toLocaleString()}자</p>`);
}
async function pasteSaveCode() {
  codeText = '';
  const ok = await modal(`<h3>기록 코드 붙여넣기</h3><textarea id="savecode-in" rows="4" style="width:100%;font-size:11px" placeholder="CHS1:로 시작하는 코드"></textarea>
    <p class="dim2">이 기기의 지금 기록은 코드의 기록으로 바뀐다.</p>`, [{ label: '취소', value: false }, { label: '가져오기', cls: 'warn', value: true }]);
  if (!ok) return;
  const t = codeText.trim().replace(/\s+/g, '');
  let sv = null;
  try { sv = JSON.parse(decodeURIComponent(escape(atob(t.startsWith(CODE_HEAD) ? t.slice(CODE_HEAD.length) : t)))); } catch (e) { /* */ }
  if (!sv?.player || !Array.isArray(sv.units)) { toast('코드가 맞지 않다. 처음부터 끝까지 모두 붙여 넣어 주세요.', 4000); return; }
  delete sv.owner;
  try { localStorage.setItem('cheonsang.__t', '1'); localStorage.removeItem('cheonsang.__t'); } catch (e) { toast('저장할 수 없는 환경이다.'); return; }
  replaceSave(JSON.stringify(sv));
  toast(`${sv.player.name} 상단의 기록을 가져왔다.`);
  setTimeout(() => location.reload(), 600);
}
export const myUid = () => user?.uid || null;
// 시작 화면에서: 전에 로그인했던 기기면 연결이 끝날 때까지 기다린 뒤 로그인 여부를 알려 준다
export async function ensureSignedIn() {
  if (user) return true;
  if (ls.get(K_ON) === '1') { try { await boot(); } catch (e) { /* */ } }
  return !!user;
}

// ---------- 시작 ----------
export function init(c) {
  ctx = { ...ctx, ...c };
  // 방 시절의 시즌 기록은 끝난 것으로 정리한다 (하나의 세상으로 새로 시작)
  // v0.19: 시즌은 따로 기록을 두지 않는다. 남아 있던 시즌 기록은 정리 (상금은 결산 때 지금 기록으로)
  try { if (localLoadSeason()) wipeSeason(); } catch (e) { /* */ }
  try { const u = new URL(location.href); if (u.searchParams.has('join')) { u.searchParams.delete('join'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } } catch (e) { /* */ }
  UN.init({
    get fb() { return fb; }, get db() { return db; }, rtdb: () => getRtdb(), uid: () => user?.uid, ctx,
    members: () => members, crestHtml: (c, big) => crestHtml(c, big), view: uid => view(uid), flush: () => flush().then(() => pushProfile(ctx.getS())).catch(() => {}),
    addTokens: (S, n, kind) => addTokens(S, n, kind), run: fn => run(fn), dot: uid => SO?.dot(uid) || '', news: t => news(t), badge: () => navBadge(),
    CREST: { ICONS: CREST_ICONS, COLORS: CREST_COLORS, SHAPES: CREST_SHAPES, PATTERNS: CREST_PATTERNS, TEXT: CREST_TEXT },
  });
  setSaveHook((json, now) => now ? (clearTimeout(pushTimer), leavePush(json), pushNow(json)) : schedulePush(json));
  if (ls.get(K_ON) === '1') boot().then(() => { if (user) afterLogin(false); }).catch(() => {});
}

async function boot() {
  if (booting) return booting;
  booting = (async () => {
    fb = await import('./vendor/firebase.js');
    const app = fb.initializeApp(CFG); fbApp = app;
    auth = fb.getAuth(app);
    db = fb.getFirestore(app);
    try { await fb.setPersistence(auth, fb.browserLocalPersistence); } catch (e) { /* */ }
    try { const r = await fb.getRedirectResult(auth); if (r?.user) user = r.user; } catch (e) { lastErr = blockedErr(e) ? '' : errText(e); }
    await new Promise(res => { const off = fb.onAuthStateChanged(auth, u => { user = u; off(); res(); }); });
    fb.onAuthStateChanged(auth, u => { const was = !!user; user = u; if (was !== !!u) ctx.render(); });
  })();
  return booting;
}

export async function login() {
  if (busy) return;
  // 로그인이 막히는 곳이면 묻지 않고 바로 브라우저로 연다 (v0.28.1)
  if (loginEnv()) { openOutside(true); return; }
  busy = true; ctx.render();
  try {
    await boot();
    const p = new fb.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { const r = await fb.signInWithPopup(auth, p); user = r.user; }
    catch (e) {
      if (String(e?.code).includes('popup-blocked') || String(e?.code).includes('operation-not-supported')) { ls.set(K_ON, '1'); await fb.signInWithRedirect(auth, p); return; }
      throw e;
    }
    ls.set(K_ON, '1');
    busy = false;
    await afterLogin(true);
  } catch (e) {
    if (blockedErr(e)) { lastErr = ''; busy = false; ctx.render(); openOutside(true); return; }
    lastErr = errText(e); toast(lastErr, 4500);
  }
  busy = false; ctx.render();
}

export async function logout() {
  if (!auth) return;
  const ok = await modal('<h3>로그아웃</h3><p>이 기기에서 로그아웃한다. 지금 기록은 이 기기에 그대로 남고, 클라우드 기록도 지워지지 않는다.</p>', [{ label: '취소', value: false }, { label: '로그아웃', cls: 'warn', value: true }]);
  if (!ok) return;
  await flush();
  await fb.signOut(auth);
  SO?.stop();
  user = null; guild = null; members = []; gifts = []; loaded = false;
  ls.set(K_ON, null);
  ctx.toTitle ? ctx.toTitle() : ctx.render();   // 구글 로그인 필수 (v0.34.1): 로그아웃하면 시작 화면으로
}

// ---------- 클라우드 저장 ----------
const userRef = () => fb.doc(db, 'users', user.uid);

async function afterLogin(announce) {
  try {
    const snap = await fb.getDoc(userRef());
    const d = snap.exists() ? snap.data() : null;
    const uid = user.uid, acct = user.displayName || '';
    // 관리자가 이 계정 기록을 초기화했으면 그 전 기록은 버린다
    if (d?.resetAt) {
      const L = E.load(), old = x => x && x.owner === uid && (x.bornAt || 0) < d.resetAt;
      if (old(L)) { E.wipe(); ctx.setS(null); await modal('<h3>기록 초기화</h3><p>관리자가 이 계정의 기록을 초기화했다. 새 상단으로 시작한다.</p>'); }
    }
    const cur = ctx.getS();
    let S = cur || E.load();
    const mineOrNew = x => !x?.owner || x.owner === uid;
    if (d?.season) fb.setDoc(userRef(), { season: null, seasonAt: 0 }, { merge: true }).catch(() => {});   // 옛 시즌 기록 정리
    let cloud = null; if (d?.json) try { cloud = JSON.parse(d.json); } catch (e) { /* */ }
    if (cloud && d.resetAt && (cloud.bornAt || 0) < d.resetAt) cloud = null;   // 초기화 전에 올라온 기록
    if (S && !mineOrNew(S)) {
      // 이 기기의 기록은 다른 구글 계정의 것: 절대 내 계정으로 올리지 않는다
      if (cloud) { ctx.setS(E.migrate({ ...cloud, owner: uid, ownerName: acct })); toast('이 계정의 클라우드 기록을 불러왔다.'); }
      else {
        await modal(`<h3>다른 사람의 기록</h3><p>이 기기에 있는 기록(${esc(S.player.name)} 상단)은 다른 구글 계정의 것이다. 이 계정(${esc(user.displayName || '')})은 새 상단으로 시작한다.</p><p class="dim2">원래 주인의 기록은 그 사람 클라우드에 그대로 있다.</p>`);
        ctx.setS(null);
      }
      S = null;
    } else if (S && !S.owner && !cloud) {
      // 처음 연결: 이 기기 기록을 내 계정에 올릴지 묻는다 (친구 기기에서 로그인한 경우를 막기 위해)
      const pick = await modal(`<h3>이 기기 기록</h3><p>이 기기에 ${esc(S.player.name)} 상단(${esc(E.dateText(S.day))}, ${won(S.player.gold)})이 있다. 이 기록이 내 것인가?</p>`,
        [{ label: '내 기록이다 — 내 계정에 올리기', cls: 'pri', value: 'mine' }, { label: '아니다 — 새 상단으로 시작', value: 'new' }]);
      if (pick === 'new') { ctx.setS(null); S = null; }
    }
    if (S && cloud) {
      const newer = (cloud.savedAt || 0) > (S.savedAt || 0) + 5000;
      if (newer) {
        const pick = await modal(`<h3>클라우드 기록</h3><p>다른 기기에서 저장한 더 새로운 기록이 있다.</p>
          <div class="card"><b>클라우드</b> ${esc(cloud.player.name)} · ${esc(E.dateText(cloud.day))} · ${won(cloud.player.gold)}<br><span class="dim2">${new Date(cloud.savedAt).toLocaleString()}</span></div>
          <div class="card"><b>이 기기</b> ${esc(S.player.name)} · ${esc(E.dateText(S.day))} · ${won(S.player.gold)}<br><span class="dim2">${new Date(S.savedAt || 0).toLocaleString()}</span></div>`,
          [{ label: '클라우드 기록 불러오기', cls: 'pri', value: 'cloud' }, { label: '이 기기 기록으로 덮어쓰기', value: 'local' }]);
        if (pick === 'cloud') { ctx.setS(E.migrate({ ...cloud, owner: uid, ownerName: acct })); toast('클라우드 기록을 불러왔다.'); S = null; }
      } else if ((S.savedAt || 0) <= (cloud.savedAt || 0)) S = null;   // 같으면 올릴 필요 없음
    } else if (!S && cloud && !ctx.getS()) { ctx.setS(E.migrate({ ...cloud, owner: uid, ownerName: acct })); toast('클라우드 기록을 불러왔다.'); }
    if (S) { S.owner = uid; S.ownerName = acct; if (cur === S) E.save(S); await pushNow(JSON.stringify(S)); }
    { const c2 = ctx.getS(); if (c2 && c2.owner === uid && c2.ownerName !== acct) { c2.ownerName = acct; E.save(c2); } }
    await loadWorld();
    loaded = true; refreshTok(true);
    if (announce) toast(`${user.displayName || '상단주'}님, 클라우드 저장이 켜졌다.`);
    await refresh(false);
  } catch (e) { lastErr = errText(e); toast('클라우드 연결 실패: ' + lastErr); }
  ctx.render();
}

function schedulePush(json) {
  if (!user || !db) return;
  clearTimeout(pushTimer);
  // 너무 자주 올리지 않는다: 마지막 업로드 뒤 최소 8초 (v0.37: 20초 → 8초, 갑자기 꺼져도 잃는 것이 적게)
  const wait = Math.max(2000, 8000 - (Date.now() - lastPushed));
  pushTimer = setTimeout(() => pushNow(json), wait);
}
export async function flush() {
  const S = ctx.getS();
  if (!user || !db || !S) return;
  clearTimeout(pushTimer);
  await pushNow(JSON.stringify(S));
}
// v0.37 나갈 때 저장: 화면을 닫는 순간에는 보통 업로드가 끝나기 전에 페이지가 사라지므로,
// 페이지가 닫혀도 끝까지 보내지는 요청(keepalive)으로 클라우드 기록을 한 번 더 올린다. 로그인 토큰은 미리 받아 둔다.
let idTok = null, idTokAt = 0;
async function refreshTok(force) {
  if (!user || (!force && idTok && Date.now() - idTokAt < 30 * 60000)) return;
  try { idTok = await user.getIdToken(); idTokAt = Date.now(); } catch (e) { /* */ }
}
function leavePush(json) {
  try {
    if (!user || !idTok || Date.now() - idTokAt > 55 * 60000) return;
    const s = JSON.parse(json);
    if (s.owner !== user.uid) return;
    const body = JSON.stringify({ fields: { json: { stringValue: json }, savedAt: { integerValue: String(s.savedAt || Date.now()) } } });
    if (new Blob([body]).size > 60000) return;   // keepalive 요청은 64KB까지
    fetch(`https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/users/${user.uid}?updateMask.fieldPaths=json&updateMask.fieldPaths=savedAt`,
      { method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idTok }, body }).catch(() => {});
  } catch (e) { /* 보통 업로드가 따로 돈다 */ }
}
async function pushNow(json) {
  if (!user || !db) return;
  if (pushing) { pushAgain = json; return; }   // 올리는 중이면 끝난 뒤 한 번 더 (버리지 않는다)
  pushing = true;
  try {
    const s = JSON.parse(json);
    // 주인이 이 계정인 기록만 올린다 (친구 기기에서 로그인해도 남의 기록이 섞이지 않게)
    if (s.owner === user.uid) {
      await fb.setDoc(userRef(), { json, savedAt: s.savedAt || Date.now(), name: s.player.name, acct: user.displayName || '' }, { merge: true });
      lastPushed = Date.now(); refreshTok();
      await pushProfile(s);
      if (seasonActive()) await pushFlow(s);
      if (Date.now() - lastBkCheck > 3600000) { lastBkCheck = Date.now(); backupDaily(json); }
      lastErr = '';
    }
  } catch (e) { lastErr = '저장 올리기 실패: ' + errText(e); }
  pushing = false;
  if (pushAgain) { const j = pushAgain; pushAgain = null; await pushNow(j); }
}
// 동료에게 보이는 내 요약. Firestore는 undefined 값을 받지 않으므로 JSON으로 한 번 걸러 올린다
async function pushProfile(s) {
  if (!guild || isBanned() || !s?.player || s.owner !== user.uid) return;
  await fb.setDoc(fb.doc(db, 'guilds', WORLD, 'members', user.uid), JSON.parse(JSON.stringify(profileOf(s))));
}

// 동료에게 보이는 내 정보 (저장 전체가 아니라 요약만)
function profileOf(s) {
  const P = s.player;
  const party = E.partyUnits(s).map(u => ({ tid: u.tid, tier: E.unitTier(u), lv: Math.round(u.lv), name: E.unitName(s, u) }));
  const base = s.base ? { city: s.base.city, lv: Object.values(s.base.b || {}).reduce((a, b) => a + b, 0) } : null;
  return {
    uid: user.uid, name: P.name, acct: user.displayName || '', crest: crestOf(s), nation: P.nation, gender: P.gender, job: P.job,
    rank: E.rankName(s, P.nation), worth: Math.round(E.assets(s)), gold: Math.round(P.gold), day: s.day,
    top: Math.max(...s.units.map(u => u.lv)), units: s.units.length, party, base,
    visited: Object.keys(P.visited || {}).length, ach: Object.keys(P.ach || {}).length,
    city: P.city, at: Date.now(), grade: gradeOf(s).name, union: UN.profileTag(s),
    ...battleInfo(s),
  };
}

// ---------- 2단계: 지원군·대전·레이드 ----------
export const EVEN_LV = 60;          // 레벨 맞춤 대전: 모두 이 레벨, 장비 없이
export const GUEST_DAYS = 10;       // 빌린 지원군은 게임 날짜로 10일
export const RAID_TRIES = 3;        // 레이드 도전: 하루(실제 날짜) 3번
const RAID_BOSSES = ['heukryong', 'daidara', 'den_nanhai', 'garuda', 'den_macau', 'eungryong'];
const artOf = s => (tid, tier) => unitArtKey(s, tid, tier);
const evenUnits = units => units.map(u => ({ ...u, lv: EVEN_LV, eq: { w: null, a: null, r: null } }));
const lendUnit = s => {
  const want = s.online?.lend, ok = u => u && !E.isHero(u);
  const u = s.units.find(x => x.uid === want);
  return ok(u) ? u : [...s.units].filter(ok).sort((a, b) => E.unitTier(b) - E.unitTier(a) || b.lv - a.lv)[0] || null;
};
function battleInfo(s) {
  const party = E.partyUnits(s), lu = lendUnit(s);
  const o = s.online || {};
  return {
    team: snapTeam(s, party, artOf(s)),
    teamEven: snapTeam(s, evenUnits(party), artOf(s)),
    lend: lu ? { ...snapTeam(s, [lu], artOf(s))[0], name: E.unitName(s, lu) } : null,
    pvp: { w: o.pvp?.w || 0, l: o.pvp?.l || 0 },
  };
}
const myTop = s => Math.max(...s.units.map(u => u.lv));

// 지원군 빌리기: 내 최고 레벨 +5까지로 맞춰서 온다 (너무 센 지원군 방지)
export async function borrow(uid) {
  const S = ctx.getS(), m = members.find(x => x.uid === uid);
  if (!S || !m?.lend) { toast('빌려줄 용병이 없다.'); return; }
  const cap = myTop(S) + 5;
  const snap = { ...m.lend };
  if (snap.lv > cap) {
    const r = growth(cap, 0.08) / growth(snap.lv, 0.08);
    snap.maxHp = Math.round(snap.maxHp * r); snap.atk = Math.round(snap.atk * r); snap.def = Math.round(snap.def * r); snap.lv = cap;
  }
  if (S.guest && S.guest.until >= S.day) {
    const ok = await modal(`<h3>지원군 바꾸기</h3><p>지금 함께하는 ${esc(S.guest.snap.name)}(${esc(S.guest.fromName)})을(를) 돌려보내고 ${esc(m.name)}의 ${esc(snap.name)}을(를) 데려온다.</p>`, [{ label: '취소', value: false }, { label: '바꾸기', cls: 'pri', value: true }]);
    if (!ok) return;
  }
  S.guest = { from: uid, fromName: m.name, snap, until: S.day + GUEST_DAYS - 1 };
  E.save(S);
  SO?.thank(uid);   // 빌려준 사람에게 감사 → 그쪽이 인장을 받는다
  toast(`${m.name}의 ${snap.name} Lv${Math.round(snap.lv)}이(가) ${GUEST_DAYS}일 동안 지원군으로 함께 싸운다.`, 4000);
  ctx.render();
}
export function guestLine(S) {
  const G = S?.guest;
  if (!G || G.until < S.day) return '';
  return `${G.snap.name} Lv${Math.round(G.snap.lv)} (${G.fromName}) · ${G.until - S.day + 1}일 남음${G.off ? ' · 쉬는 중' : ''}`;
}

// 대전: 동료 파티(찍어 둔 능력치)와 자동 전투. even이면 양쪽 모두 Lv60·장비 없이
// 대전 결과 기록 (자동 대전·실시간 대전 공통)
function pvpRecord(S, uid, name, win, even, live) {
  const o = (S.online ??= {}); o.pvp ??= { w: 0, l: 0 }; o.vs ??= {};
  const v = (o.vs[uid] ??= { w: 0, l: 0 });
  win ? (o.pvp.w++, v.w++) : (o.pvp.l++, v.l++);
  // 하루(실제 날짜) 첫 승에만 작은 보상
  let prize = '';
  if (win && o.pvpDay !== today()) {
    o.pvpDay = today();
    const g = Math.round((300 + toOldLv(myTop(S)) * 100) / 10) * 10;
    S.player.gold += g; S.player.mats.spirit = (S.player.mats.spirit || 0) + 1;
    prize = `<p class="gold">오늘 첫 대전 승리 보상: ${won(g)} · 영석 1</p>`;
  }
  E.save(S);
  return `<h3>${win ? '승리' : '패배'}</h3><p>${esc(name)} 상단과의 ${live ? '실시간 ' : ''}${even ? '레벨 맞춤 ' : ''}대전. 상대 전적 ${v.w}승 ${v.l}패 · 내 전체 ${o.pvp.w}승 ${o.pvp.l}패</p>${prize}<p class="dim2">대전은 부상·경험치 변화가 없다.${!prize ? ' 하루 첫 승에는 작은 보상이 있다.' : ''}</p>`;
}
export async function pvp(uid, even) {
  const S = ctx.getS(), m = members.find(x => x.uid === uid);
  const theirs = even ? m?.teamEven : m?.team;
  if (!S || !theirs?.length) { toast('상대 파티 정보가 없다. 상대가 게임을 한 번 저장하면 생긴다.'); return; }
  const mine = even ? evenUnits(E.partyUnits(S)) : E.partyUnits(S);
  await ctx.runBattle(S, {
    title: `대전 · ${m.name} 상단${even ? ' (레벨 맞춤)' : ''}`, enemies: [], ctx: { kind: 'pvp' },
    build: () => { const b = createBattle({ ...S, guest: null }, mine, []); b.enemies = fromSnap(theirs, 'e'); return b; },
    custom: async win => ({ html: pvpRecord(S, uid, m.name, win, even) }),
  });
  ctx.render();
}

// ---------- 실시간 대전 (v0.37): 접속 중인 동료에게 신청 → 받아들이면 둘이 같은 싸움을 실시간으로 함께 본다 ----------
// 신청한 사람(방장)이 계산해 프레임을 보내고, 받은 사람은 자기 편이 아래에 오도록 뒤집어 재생한다. 필살기는 양쪽 다 자동.
const PV_WAIT = 30000;
let pvLive = null, pvOff = null;
const pvReq = uid => C('_live', 'pvp', uid);
const pvUnits = (S, even) => even ? evenUnits(E.partyUnits(S)) : E.partyUnits(S);
const pvBusy = () => !!(pvLive || roomId || coopLive || !$('#battle')?.hidden);
const flipEv = e => ({ ...e, ...(e.result ? { result: e.result === 'win' ? 'lose' : 'win' } : {}), ...(e.side ? { side: e.side === 'a' ? 'e' : 'a' } : {}) });
const closeTop = mk => { const m = $('#modal'); if (m?.querySelector('#' + mk)) m.querySelector('.btns button')?.click(); };   // 그 창이 아직 떠 있을 때만 닫는다
export const canLivePvp = uid => !!(SO?.isOnline(uid) && uid !== user?.uid);

export async function askLivePvp(uid) {
  const S = ctx.getS(), m = members.find(x => x.uid === uid);
  if (!S || !m) return;
  if (!canLivePvp(uid)) { toast('상대가 지금 접속해 있지 않다.'); return; }
  if (pvBusy()) { toast('지금은 다른 일을 하는 중이다.'); return; }
  if (!E.partyUnits(S).length) { toast('출전 파티가 비어 있다.'); return; }
  const pick = await modal(`<h3>실시간 대전 · ${esc(m.name)} 상단</h3><p>상대가 받아들이면 둘이 같은 싸움을 실시간으로 함께 본다. 양쪽 모두 지금 출전 파티로 싸우고, 필살기는 자동이다.</p>
    <p class="dim2">그대로: 지금 레벨·장비 그대로. 레벨 맞춤: 양쪽 모두 Lv${EVEN_LV}·장비 없이 조합과 진형만으로. 부상·경험치 변화는 없다.</p>`,
    [{ label: '취소', value: null }, { label: `Lv${EVEN_LV} 맞춤`, value: 'even' }, { label: '그대로', cls: 'pri', value: 'raw' }]);
  if (!pick) return;
  const even = pick === 'even', id = 'pv' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  getRtdb(); pvLive = id;
  let ans = null, off = null, timer = null;
  try {
    await fb.dbSet(C(id), { a: user.uid, an: S.player.name, b: uid, even, at: Date.now(), state: 'ask' });
    fb.onDisconnect(C(id)).remove();
    await fb.dbSet(fb.dbPush(pvReq(uid)), { id, n: S.player.name, even, t: Date.now() });
    off = fb.onValue(C(id), snap => {
      const v = snap.val();
      if (!v) ans = 'gone'; else if (v.state === 'go' && v.tb) ans = v; else if (v.state === 'no' || v.state === 'busy') ans = v.state;
      if (v?.seen) { const st = $('#pvst'); if (st && !st.dataset.seen) { st.dataset.seen = '1'; st.textContent = '상대 화면에 신청 창이 떴다. 대답을 기다리는 중…'; st.style.color = '#9fd3a8'; } }
      if (ans) closeTop('pvwait');
    });
    timer = setTimeout(() => { ans ??= 'late'; closeTop('pvwait'); }, PV_WAIT);
    const t0 = Date.now(), tick = setInterval(() => { const el = $('#pvleft'); if (el) el.textContent = Math.max(0, Math.ceil((PV_WAIT - (Date.now() - t0)) / 1000)); else clearInterval(tick); }, 250);
    await modal(`<h3 id="pvwait">대전 신청</h3><p><b>${esc(m.name)}</b>님에게 신청을 보냈다. <span class="dim2">(<b id="pvleft">30</b>초)</span></p>
      <p id="pvst" class="dim2">상대 화면에 전하는 중…</p><p class="dim2" style="font-size:11px">상대가 게임을 켜 두고 있어야 받는다. 상대가 옛 버전이면 새로고침이 필요하다.</p>`, [{ label: '신청 거두기', value: false }]);
    clearInterval(tick);
  } catch (e) { ans = 'err'; }
  clearTimeout(timer); try { off?.(); } catch (e) { /* */ }
  if (!ans || typeof ans === 'string') {
    pvLive = null; fb.dbRemove(C(id)).catch(() => {});
    toast({ no: `${m.name}님이 대전을 거절했다.`, busy: `${m.name}님은 지금 다른 일을 하는 중이다.`, late: '대답이 없어 신청을 거두었다.', err: '신청을 보내지 못했다.' }[ans] || '신청을 거두었다.');
    return;
  }
  await runLivePvp(true, id, { uid, name: ans.bn || m.name, even, theirs: ans.tb });
}

// 로그인 뒤 나에게 온 실시간 대전 신청을 듣는다
function listenPvp() {
  if (pvOff || !user) return;
  try {
    pvOff = fb.onChildAdded(pvReq(user.uid), snap => {
      const v = snap.val(); fb.dbRemove(snap.ref).catch(() => {});
      if (v && Math.abs(Date.now() - v.t) < 2 * 60000) answerPvp(v);   // 기기 시계가 조금 달라도 받는다 (남은 시간은 받은 때부터 셈)
    });
  } catch (e) { /* 대전 신청 없이도 나머지는 된다 */ }
}
async function answerPvp(v) {
  const S = ctx.getS(), got = Date.now(), leftS = () => Math.max(0, Math.ceil((PV_WAIT - 2000 - (Date.now() - got)) / 1000));
  if (!S || pvBusy()) { fb.dbUpdate(C(v.id), { state: 'busy' }).catch(() => {}); return; }
  const atick = setInterval(() => { const el = $('#pvaleft'); if (el) el.textContent = leftS(); }, 250);
  fb.dbUpdate(C(v.id), { seen: true }).catch(() => {});   // 신청한 사람 화면에 「창이 떴다」 표시
  const timer = setTimeout(() => closeTop('pvask'), PV_WAIT - 2000);
  const ok = await modal(`<h3 id="pvask">실시간 대전 신청</h3><p><b>${esc(v.n)}</b>님이 ${v.even ? `Lv${EVEN_LV} 맞춤 ` : ''}대전을 신청했다. <span class="dim2">(<b id="pvaleft">${leftS()}</b>초)</span></p>
    <p class="dim2">받아들이면 둘이 같은 싸움을 실시간으로 함께 본다. 내 지금 출전 파티로 싸우고, 필살기는 자동이다. 부상·경험치 변화는 없다.</p>`,
    [{ label: '거절', value: false }, { label: '받아들이기', cls: 'pri', value: true }]);
  clearTimeout(timer); clearInterval(atick);
  const cur = (await fb.dbGet(C(v.id)).catch(() => null))?.val?.();
  if (!ok) { if (cur?.state === 'ask') fb.dbUpdate(C(v.id), { state: 'no' }).catch(() => {}); return; }
  if (!cur || cur.state !== 'ask') { toast('신청이 이미 거두어졌다.'); return; }
  if (pvBusy() || !E.partyUnits(S).length) { fb.dbUpdate(C(v.id), { state: 'busy' }).catch(() => {}); toast('지금은 대전을 할 수 없다.'); return; }
  pvLive = v.id;
  await fb.dbUpdate(C(v.id), { state: 'go', bn: S.player.name, tb: snapTeam(S, pvUnits(S, cur.even), artOf(S)) });
  await runLivePvp(false, v.id, { uid: cur.a, name: cur.an, even: cur.even });
}

async function runLivePvp(isHost, id, o) {
  const S = ctx.getS(), offs = [], queue = [];
  let gone = false, ended = false, seq = 0, buf = [], lastSend = 0, b = null;
  if (isHost) {
    b = createBattle({ ...S, guest: null }, pvUnits(S, o.even), []);
    b.enemies = fromSnap(o.theirs, 'e');
    for (const f of b.allies) { f.art ||= unitArtKey(S, f.tid, f.tier || 0); f.owner = 'auto'; f.auto = true; }
    try { await fb.dbUpdate(C(id), { state: 'battle', setup: clean({ allies: b.allies, enemies: b.enemies, forms: b.forms || [] }) }); }
    catch (e) { pvLive = null; toast('대전을 시작하지 못했다.'); return; }
  } else {
    const st = await new Promise(res => {
      let off = null, done = false;
      const end = v => { if (done) return; done = true; try { off?.(); } catch (e) { /* */ } res(v); };
      off = fb.onValue(C(id), snap => { const v = snap.val(); if (!v) end(null); else if (v.state === 'battle' && v.setup) end(v.setup); });
      setTimeout(() => end(null), 15000);
    });
    if (!st) { pvLive = null; toast('상대와 연결이 끊겨 대전이 열리지 않았다.'); return; }
    const as = (f, side) => ({ ...f, side, owner: 'auto' });
    b = { allies: (st.enemies || []).map(f => as(f, 'a')), enemies: (st.allies || []).map(f => as(f, 'e')), t: 0, over: null, autoSkill: false, extra: [], big: 1, forms: [], bond: null };
  }
  if (!isHost) offs.push(fb.onChildAdded(C(id, 'frames'), snap => { const v = snap.val(); if (v) queue.push(v); }));
  offs.push(fb.onValue(C(id), snap => { if (!snap.exists()) gone = true; }));
  const host = isHost ? {
    poll: () => [],
    push: ev => { buf.push(...ev); if (ev.some(e => e.type === 'end')) host.flush(b, true); },
    flush: (bb, force) => {
      const now = performance.now();
      if (!force && now - lastSend < 150) return;
      lastSend = now;
      const st = [...bb.allies, ...bb.enemies].map(f => [f.id, Math.round(f.hp), Math.round(f.sp)]);
      fb.dbSet(fb.dbPush(C(id, 'frames')), clean({ n: seq++, t: Math.round(bb.t * 100) / 100, ev: buf, st })).catch(() => {});
      buf = [];
    },
  } : null;
  const mirror = isHost ? null : {
    b,
    take: () => queue.splice(0).sort((x, y) => x.n - y.n).map(fr => { const ev = (fr.ev || []).map(flipEv); if (ev.some(e => e.type === 'end')) ended = true; return { ...fr, ev }; }),
    skill: () => {}, auto: () => {}, gone: () => gone && !queue.length,
  };
  await ctx.runBattle(S, {
    title: `실시간 대전 · ${o.name} 상단${o.even ? ' (레벨 맞춤)' : ''}`, enemies: [], ctx: { kind: 'pvp', live: true }, me: user.uid,
    build: isHost ? () => b : undefined, host, mirror,
    custom: async win => {
      for (const f of offs) try { f(); } catch (e) { /* */ }
      pvLive = null;
      if (isHost) setTimeout(() => fb.dbRemove(C(id)).catch(() => {}), 20000);
      if (!isHost && gone && !ended) return { html: '<h3>대전 중단</h3><p>상대와 연결이 끊겼다. 이번 대전은 기록하지 않는다.</p>' };
      return { html: pvpRecord(S, o.uid, o.name, win, o.even, true) };
    },
  });
  ctx.render();
}

// ---------- 레이드 보스 (모임 공동, 한 주에 한 마리) ----------
let raid = null;
// v0.36.2: 시즌·이벤트·주간 일은 한국 시간 00:00을 기준으로 바뀐다
const DAY = 86400000, KST = 9 * 3600000;
const kDay = (t = Date.now()) => Math.floor((t + KST) / DAY);                      // 한국 날짜 번호
const midnightAfter = t => Math.ceil((t + KST) / DAY) * DAY - KST;                  // t 이후 첫 00:00 (한국)
// v0.37: 끝나는 시각은 헷갈리지 않게 그날 23:59로 (자정 1분 전). 예전에 자정으로 맞춘 것도 그 전날 23:59로 읽는다
const dayEnd = t => ((t + KST) % DAY === 0 ? t : midnightAfter(t + 60000)) - 60000;
export const endLabel = t => { const d = new Date(dayEnd(t) + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 23:59`; };
const weekKey = () => 'w' + Math.floor((kDay() + 3) / 7);   // 월요일 00:00(한국)에 바뀜
const today = () => new Date(Date.now() + KST).toISOString().slice(0, 10);   // 한국 날짜
const raidRef = id => fb.doc(db, 'guilds', WORLD, 'raid', id);
// 5인 파티(그 레벨·그 단계)가 한 번 도전에 주는 피해 ÷ 보스 기본 체력 (모의 전투로 잰 값, Lv 10·30·60·90·120)
const RAID_DMG = { heukryong: [0.05, 0.38, 1.34, 2, 0.77], daidara: [0.83, 2.71, 2.98, 3, 1.48], den_nanhai: [1.9, 5.41, 6.33, 6.64, 3.33],
  garuda: [0.72, 2.95, 4.03, 4.02, 2.06], den_macau: [2.93, 6.95, 8.62, 9.35, 4.94], eungryong: [0.43, 2.08, 2.73, 2.56, 1.26] };
const RAID_TRIES_PER = 6;   // 한 사람이 평균 6번쯤 도전하면 잡히게
function raidDmg(eid, lv) {
  const L = [10, 30, 60, 90, 120], v = RAID_DMG[eid];
  for (let i = 1; i < L.length; i++) if (lv <= L[i]) { const t = Math.max(0, (lv - L[i - 1]) / (L[i] - L[i - 1])); return v[i - 1] + (v[i] - v[i - 1]) * t; }
  return v[v.length - 1];
}
function raidBase(eid, lv) { const D = ENEMIES[eid]; return Math.round(D.hp * growth(lv, 0.07) * foeTier(lv)); }
async function loadRaid() {
  if (!guild) { raid = null; return; }
  const id = weekKey();
  const snap = await fb.getDoc(raidRef(id));
  if (snap.exists()) { raid = { id, ...snap.data() }; return; }
  const data = makeRaid(RAID_BOSSES[+weekKey().slice(1) % RAID_BOSSES.length]);
  try { await fb.setDoc(raidRef(id), data); } catch (e) { /* 동시에 만들어졌으면 다시 읽기 */ }
  const again = await fb.getDoc(raidRef(id));
  raid = again.exists() ? { id, ...again.data() } : null;
}
// 새 보스: 최근 2주 안에 접속한 동료들의 최고 레벨 평균, 체력은 그 사람 수만큼
function makeRaid(eid) {
  const act = members.filter(m => Date.now() - (m.at || 0) < 14 * 86400000);
  const n = Math.max(1, act.length), tops = act.map(m => m.top || 1);
  const lv = Math.max(10, Math.min(120, Math.round(tops.reduce((a, b) => a + b, 0) / Math.max(1, tops.length)) || 10));
  const maxHp = Math.max(100, Math.round(raidBase(eid, lv) * raidDmg(eid, lv) * RAID_TRIES_PER * n));
  return { eid, lv, maxHp, hp: maxHp, dmg: {}, names: {}, tries: {}, claimed: {}, killedAt: null, at: Date.now() };
}
// 레이드 보스는 체력이 매우 크므로 재생(최대 체력 비율)·도주·분열은 뺀다
export function raidBattle(S, foe) {
  const b = createBattle(S, E.partyUnits(S), [foe]);
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['regen', 'flee', 'split'].includes(a));
  return b;
}
// ---------- 공동 납품 (v0.21): 한 주에 한 도시·한 상품을 모두 함께 채운다. 레이드 문서 모음에 'g주차'로 둔다 ----------
let goal = null;
const goalRef = () => raidRef('g' + weekKey());
const GOAL_PER = 60;   // 한 사람 몫 (개)
function makeGoal() {
  const w = +weekKey().slice(1), cs = Object.keys(CITIES), city = cs[(w * 7) % cs.length];
  const want = Object.keys(GOODS).filter(g => GOODS[g].base >= 40 && (PRICE_MULT[city]?.[g] || 1) >= 1.3);
  const good = want.length ? want[w % want.length] : Object.keys(GOODS)[w % Object.keys(GOODS).length];
  const act = members.filter(m => Date.now() - (m.at || 0) < 14 * 86400000).length;
  return { city, good, need: Math.max(GOAL_PER, Math.max(1, act) * GOAL_PER), got: 0, by: {}, names: {}, claimed: {}, doneAt: null, at: Date.now() };
}
async function loadGoal() {
  if (!guild) { goal = null; return; }
  let snap = await fb.getDoc(goalRef());
  if (!snap.exists()) { try { await fb.setDoc(goalRef(), makeGoal()); } catch (e) { /* 동시에 만들어졌으면 다시 읽기 */ } snap = await fb.getDoc(goalRef()); }
  goal = snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
export const goalInfo = () => goal;
function goalReward(uid = user?.uid) {
  const n = goal?.by?.[uid] || 0;
  if (!n) return null;
  const base = GOODS[goal.good].base;
  return { gold: Math.round((3000 + n * base * 0.6) / 100) * 100, tok: 3 + Math.min(6, Math.floor(n / 20)), n };
}
// 납품: 그 도시에서 가진 만큼(남은 양까지) 세금 없이 시세의 1.15배로 넘기고, 모두의 막대를 채운다
export async function goalDeliver() {
  const S = ctx.getS();
  if (!S || !goal || goal.got >= goal.need || S.player.city !== goal.city) return;
  const have = S.player.cargo[goal.good]?.q || 0, q = Math.min(have, goal.need - goal.got);
  if (q <= 0) { toast(`${GOODS[goal.good].name}이(가) 없다.`); return; }
  let put = 0;
  await run(async () => {
    await fb.runTransaction(db, async tx => {
      const r = await tx.get(goalRef()), d = r.data();
      put = Math.min(q, Math.max(0, d.need - d.got));
      if (!put) return;
      const got = d.got + put;
      tx.update(goalRef(), { got, [`by.${user.uid}`]: (d.by?.[user.uid] || 0) + put, [`names.${user.uid}`]: S.player.name, ...(got >= d.need && !d.doneAt ? { doneAt: Date.now() } : {}) });
    });
    await loadGoal();
  });
  if (!put) { ctx.full?.(); return; }
  const r = E.sell(S, goal.good, put, { supply: true });
  E.save(S);
  toast(`${GOODS[goal.good].name} ${put}개를 납품했다 · ${won(r.rev)}`);
  if (goal.got >= goal.need) news(`공동 납품 완수! ${CITIES[goal.city].name}에 ${GOODS[goal.good].name} ${goal.need}개를 모두 채웠다.`);
  ctx.full?.();
}
export async function goalClaim() {
  const S = ctx.getS(), rw = goalReward();
  if (!S || !goal || goal.got < goal.need || !rw || goal.claimed?.[user.uid]) return;
  await run(async () => {
    await fb.updateDoc(goalRef(), { [`claimed.${user.uid}`]: true });
    goal.claimed = { ...(goal.claimed || {}), [user.uid]: true };
    S.player.gold += rw.gold; addTokens(S, rw.tok);
    seasonAdd(S, 'quest', SEASON_PTS.quest * 4);
    const out = {}; E.openBox(S, 2, out, { src: '공동 납품 상자' });
    E.save(S);
    await modal(`<h3>공동 납품 보상</h3><p>${GOODS[goal.good].name} ${rw.n}개를 보탰다.</p><p class="gold">${won(rw.gold)} · 인장 ${rw.tok}</p>${itemsHtml(out.items)}`);
  });
  ctx.full?.();
}
// 장터·함께 탭에 보이는 카드. here: 지금 도시가 목표 도시일 때만 (장터)
export function goalCard(S, here) {
  if (!goal || !S || (here && S.player.city !== goal.city)) return '';
  const G = GOODS[goal.good], pct = Math.min(1, goal.got / goal.need), done = goal.got >= goal.need;
  const mine = goal.by?.[user.uid] || 0, have = S.player.cargo[goal.good]?.q || 0, rw = goalReward(), got = goal.claimed?.[user.uid];
  const top = Object.entries(goal.by || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<div class="card goalc"><div class="row" style="align-items:center;gap:8px"><div class="gico">${G.icon}</div><div class="sp"><b>공동 납품</b> <span class="dim2">이번 주 · 모두 함께</span>
      <div>${esc(CITIES[goal.city].name)}에 <b>${esc(G.name)}</b> ${goal.got.toLocaleString()} / ${goal.need.toLocaleString()}개</div></div></div>
    <div class="bar"><i style="width:${Math.round(pct * 100)}%"></i></div>
    <div class="dim2">${done ? '다 채웠다! 보탠 사람은 보상을 받는다.' : `납품하면 세금 없이 시세의 1.15배로 사 준다. 다 채우면 보탠 사람 모두 돈·인장·장비 상자.`}${mine ? ` · 내 몫 ${mine}개` : ''}</div>
    ${top.length && !here ? `<div class="dim2">${top.map(([u, n]) => `${memberCrest(u)} ${esc(goal.names?.[u] || '?')} ${n}`).join(' · ')}</div>` : ''}
    ${done ? (rw ? (got ? '<div class="dim2">보상을 받았다.</div>' : `<button class="pri" data-act="on-goal-claim">보상 받기 (${won(rw.gold)} · 인장 ${rw.tok})</button>`) : '')
      : S.player.city === goal.city ? `<button class="pri" data-act="on-goal-give" ${have ? '' : 'disabled'}>${have ? `납품하기 (${Math.min(have, goal.need - goal.got)}개)` : `${esc(G.name)}을(를) 사 와야 한다`}</button>`
      : `<div class="dim2">${esc(CITIES[goal.city].name)}에 가서 납품할 수 있다.${have ? ` (지금 ${have}개 실음)` : ''}</div>`}</div>`;
}
// ---------- 상단 연합전 (v0.22, 3차): 레이드 모음에 's주차' 문서 ----------
let siege = null;
const siegeRef = () => raidRef('s' + weekKey());
function activeLv() {
  const act = members.filter(m => Date.now() - (m.at || 0) < 14 * 86400000), tops = act.map(m => m.top || 1);
  return { n: Math.max(1, act.length), lv: Math.max(10, Math.min(120, Math.round(tops.reduce((a, b) => a + b, 0) / Math.max(1, tops.length)) || 10)) };
}
async function loadSiege() {
  if (!guild) { siege = null; return; }
  let snap = await fb.getDoc(siegeRef());
  if (!snap.exists()) { const a = activeLv(); try { await fb.setDoc(siegeRef(), SG.makeSiege(+weekKey().slice(1), a.n, a.lv)); } catch (e) { /* 동시에 만들어졌으면 다시 읽기 */ } snap = await fb.getDoc(siegeRef()); }
  siege = snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
export const siegeInfo = () => siege;
// 알림 종·동료 탭 점: 받을 보상과 남은 공성 도전 (v0.22)
export function claimables() {
  if (!user || !guild) return [];
  const out = [];
  if (siege) for (let i = 0; i < 3; i++) if (SG.stageReward(siege, i, user.uid) && !siege.claimed?.[`${user.uid}_${i}`]) out.push(`연합전 ${SG.fortOf(siege.fort).stages[i].name} 보상 받기`);
  if (goal && goal.got >= goal.need && goal.by?.[user.uid] && !goal.claimed?.[user.uid]) out.push('공동 납품 보상 받기');
  if (raid && raid.hp <= 0 && raidReward() && !raid.claimed?.[user.uid]) out.push('레이드 보상 받기');
  return out;
}
export function onlineTodos() {
  const out = claimables().map(t => ({ k: '보상', t, hot: true }));
  if (siege && siege.stage < 3 && siegeTries() > 0) out.push({ k: '연합전', t: `${SG.fortOf(siege.fort).name} ${SG.fortOf(siege.fort).stages[siege.stage].name} 공격 — 오늘 ${siegeTries()}번 남음` });
  if (goal && goal.got < goal.need) out.push({ k: '공동 납품', t: `${CITIES[goal.city].name}에 ${GOODS[goal.good].name} ${goal.got}/${goal.need}` });
  return out;
}
export const siegeCity = () => siege && siege.stage < 3 ? SG.fortCity(SG.fortOf(siege.fort)) : null;
const siegeTries = () => { const t = siege?.tries?.[user?.uid]; return t && t.d === today() ? Math.max(0, SG.SIEGE_TRIES - t.n) : SG.SIEGE_TRIES; };
const fallen = () => siege && siege.stage >= 3;
export const siegeFoes = () => siege && !fallen() ? SG.stageFoes(siege) : null;
// 게이지를 깎아 기록한다 (거래로 한 번에). 지금 단계에 넣고, 0이 되면 다음 단계로. useTry: 하루 도전 하나를 쓴다
async function siegeRecord(dealt, useTry) {
  const S = ctx.getS(); let res = null;
  await fb.runTransaction(db, async tx => {
    const r = await tx.get(siegeRef()), d = r.data();
    if (d.stage >= 3) { res = { stage: 3, put: 0 }; return; }
    const st = d.stage, hp = [...d.hp], by = d.by.map(o => ({ ...o })), put = Math.min(dealt, hp[st]);
    hp[st] = Math.max(0, Math.round((hp[st] - put) * 100) / 100);
    by[st][user.uid] = Math.round(((by[st][user.uid] || 0) + put) * 100) / 100;
    const t = d.tries?.[user.uid], n = t && t.d === today() ? t.n + 1 : 1;
    const stage = hp[st] <= 0 ? st + 1 : st;
    tx.update(siegeRef(), { hp, by, stage, [`names.${user.uid}`]: S.player.name, ...(useTry ? { [`tries.${user.uid}`]: { d: today(), n } } : {}) });
    res = { stage: st, put, broke: stage > st };
  });
  await loadSiege();
  return res;
}
function siegeBattle(S, foes) {
  const b = createBattle(S, E.partyUnits(S), foes);
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['regen', 'flee', 'split'].includes(a));
  return b;
}
const siegeResultHtml = (res, dealt, note = '') => {
  const F = SG.fortOf(siege.fort), st = F.stages[Math.min(2, res.stage)];
  return `<h3>${res.broke ? `${st.name} 함락!` : '공성 끝'}</h3><p>${esc(F.name)} ${st.name}에 공성 게이지 <b>${dealt.toFixed(2)}</b>를 깎았다.${note}</p>
    ${res.broke ? `<p class="gold">${res.stage >= 2 ? `${esc(F.name)}이(가) 무너졌다!` : `다음은 ${F.stages[res.stage + 1].name}.`} 동료 › 함께에서 이 단계 보상을 받자.</p>` : ''}
    <p class="dim2">공성은 부상·경험치 변화가 없다. 남은 도전 ${siegeTries()}번 (오늘).</p>`;
};
export async function siegeFight() {
  const S = ctx.getS();
  if (!S || !siege || fallen()) return;
  if (siegeTries() <= 0) { toast('오늘 공성 도전을 다 썼다. 내일 다시. (함께 싸우기 방의 「공성」은 줄어든 몫으로 더 보탤 수 있다)'); return; }
  const F = SG.fortOf(siege.fort), foes = SG.stageFoes(siege);
  await ctx.runBattle(S, {
    title: `연합전 · ${F.name} ${F.stages[siege.stage].name}`, enemies: foes, ctx: { kind: 'siege_u', boss: !!F.stages[siege.stage].boss },
    build: () => siegeBattle(S, foes),
    custom: async (win, b) => {
      const dealt = SG.siegeDealt(b.enemies, win, siege);
      try {
        const res = await siegeRecord(dealt, true);
        if (res.broke) news(`연합전: ${F.name} ${F.stages[res.stage].name}${res.stage >= 2 ? '이 무너졌다! 요새 함락!' : '을(를) 깨뜨렸다!'}`);
        return { html: siegeResultHtml(res, res.put) };
      } catch (e) { return { html: `<h3>기록 실패</h3><p>${esc(errText(e))}</p>` }; }
    },
  });
  ctx.full?.();
}
// 화약 보급: 요새 도시에서 대면(세금 없이 1.15배) 모두의 공성 피해가 오른다 (한 사람 몫 60개면 +50%까지)
export async function siegeSupply() {
  const S = ctx.getS();
  if (!S || !siege || fallen()) return;
  const F = SG.fortOf(siege.fort), city = SG.fortCity(F), g = SG.SUPPLY_GOOD;
  if (S.player.city !== city) return;
  const cap = siege.act * SG.SUPPLY_PER, q = Math.min(S.player.cargo[g]?.q || 0, Math.max(0, cap - (siege.supply || 0)));
  if (q <= 0) { toast(siege.supply >= cap ? '보급이 이미 넉넉하다.' : `${GOODS[g].name}이(가) 없다.`); return; }
  let put = 0;
  await run(async () => {
    await fb.runTransaction(db, async tx => {
      const d = (await tx.get(siegeRef())).data();
      put = Math.min(q, Math.max(0, d.act * SG.SUPPLY_PER - (d.supply || 0)));
      if (put) tx.update(siegeRef(), { supply: (d.supply || 0) + put, [`sup.${user.uid}`]: (d.sup?.[user.uid] || 0) + put, [`names.${user.uid}`]: S.player.name });
    });
    await loadSiege();
  });
  if (put) { const r = E.sell(S, g, put, { supply: true }); addTokens(S, Math.max(1, Math.floor(put / 20)), 'gift'); E.save(S); toast(`${GOODS[g].name} ${put}개 보급 · ${won(r.rev)} · 공성 피해 ×${SG.supplyMult(siege).toFixed(2)}`); }
  ctx.full?.();
}
export async function siegeClaim(stage) {
  const S = ctx.getS(), rw = siege && SG.stageReward(siege, stage, user.uid), key = `${user.uid}_${stage}`;
  if (!S || !rw || siege.claimed?.[key]) return;
  await run(async () => {
    await fb.updateDoc(siegeRef(), { [`claimed.${key}`]: true });
    siege.claimed = { ...(siege.claimed || {}), [key]: true };
    S.player.gold += rw.gold; addTokens(S, rw.tok);
    if (stage === 2) (S.player.crestUnlock ??= {}).siege = true;
    seasonAdd(S, 'raid', SEASON_PTS.raid * [0.3, 0.4, 0.6][stage] * Math.min(1.5, Math.max(0.3, rw.share)));
    const out = {}; E.openBox(S, rw.box, out, { ilv: siege.lv, src: '연합전 전리품' });
    E.save(S);
    const F = SG.fortOf(siege.fort);
    modal(`<h3>연합전 보상 · ${F.stages[stage].name}</h3><p>${won(rw.gold)} · 인장 ${rw.tok}</p>${stage === 2 ? '<p class="gold">문장 「성곽 테」가 열렸다.</p>' : ''}${itemsHtml(out.items)}`);
  });
}
// 함께 싸우기 방의 공성: 함께한 보너스를 얹어 각자 기록. 오늘 도전이 남았으면 하나 쓰고, 없으면 30%만
export async function siegeCoopRecord(win, enemies, bonus) {
  if (!siege) return '';
  await loadSiege().catch(() => {});
  if (fallen()) return '<p class="dim2">요새는 이미 무너졌다.</p>';
  const left = siegeTries() > 0, dealt = SG.siegeDealt(enemies, win, siege, bonus) * (left ? 1 : 0.3);
  try {
    const res = await siegeRecord(Math.round(dealt * 100) / 100, left);
    const F = SG.fortOf(siege.fort);
    if (res.broke) news(`연합전: ${F.name} ${F.stages[res.stage].name}${res.stage >= 2 ? '이 무너졌다! 요새 함락!' : '을(를) 깨뜨렸다!'}`);
    return siegeResultHtml(res, res.put, left ? ` (함께 ×${bonus})` : ' (오늘 도전을 다 써서 30%)');
  } catch (e) { return `<p>기록 실패: ${esc(errText(e))}</p>`; }
}
// 동료 › 함께 카드 (here: 장터 — 요새 도시일 때 보급 카드만)
export function siegeHtml(S, here) {
  if (!siege || !S) return '';
  const F = SG.fortOf(siege.fort), city = SG.fortCity(F), g = SG.SUPPLY_GOOD, cap = siege.act * SG.SUPPLY_PER;
  const supply = siege.supply || 0, have = S.player.cargo[g]?.q || 0, done = fallen();
  const supplyRow = done ? '' : `<div class="row" style="gap:6px;align-items:center"><span class="sp dim2">화약 보급 ${supply}/${cap} · 공성 피해 ×${SG.supplyMult(siege).toFixed(2)}</span>${supply >= cap ? '<small class="ok-t">보급 완료</small>' : S.player.city === city ? `<button class="sm" data-act="on-siege-sup" ${have ? '' : 'disabled'}>${have ? `화약 ${Math.min(have, cap - supply)}개 보급` : '화약 없음'}</button>` : `<small class="dim2">${esc(CITIES[city].name)}에서</small>`}</div>`;
  if (here) return S.player.city === city && !done ? `<div class="card goalc"><b>${F.mark} 연합전 보급 — ${esc(F.name)}</b><div class="dim2">화약을 대면 세금 없이 1.15배로 사 주고, 모두의 공성 피해가 오른다. 20개마다 인장 1.</div>${supplyRow}</div>` : '';
  const stages = F.stages.map((st, i) => {
    const pct = siege.max[i] ? 1 - siege.hp[i] / siege.max[i] : 0, rw = SG.stageReward(siege, i, user.uid), key = `${user.uid}_${i}`;
    const state = i < siege.stage ? '함락' : i === siege.stage ? '공격 중' : '대기';
    return `<div class="sgst ${i < siege.stage ? 'done' : i === siege.stage ? 'cur' : ''}"><div class="row" style="gap:6px;align-items:center"><b>${st.name}</b><span class="dim2 sp">${state} · ${Math.round(pct * 100)}%${siege.by[i]?.[user.uid] ? ` · 내 몫 ${siege.by[i][user.uid].toFixed(1)}` : ''}</span>
      ${rw && !siege.claimed?.[key] ? `<button class="sm pri" data-act="on-siege-claim" data-s="${i}">보상 (${won(rw.gold)} · 인장 ${rw.tok})</button>` : rw ? '<small class="dim2">받음</small>' : ''}</div>
      <div class="bar"><i style="width:${Math.round(pct * 100)}%"></i></div></div>`;
  }).join('');
  const tot = {}; siege.by.forEach(o => { for (const [u, v] of Object.entries(o || {})) tot[u] = (tot[u] || 0) + v; });
  const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const foes = done ? [] : SG.stageFoes(siege), left = siegeTries();
  return `<div class="sec">상단 연합전 (이번 주)</div>
    <div class="card sgc" style="display:grid;gap:8px">
      <div class="row" style="gap:10px;align-items:center"><div class="sgmark">${F.mark}</div><div class="sp"><b class="serif" style="font-size:16px">${esc(F.name)}</b> <span class="dim2">Lv${siege.lv} · ${esc(CITIES[city].name)} · ${siege.act}명 몫</span>
        <div class="dim2">${done ? '요새를 무너뜨렸다! 다음 주 월요일에 새 요새.' : `모두 함께 성문 → 성벽 → 본진. 지금 상대: ${foes.map(f => esc(ENEMIES[f.eid].name)).join(', ')}`}</div></div></div>
      ${stages}${supplyRow}
      ${done ? '' : `<div class="two"><button class="pri" data-act="on-siege" ${left ? '' : 'disabled'}>공격하기 (오늘 ${left}/${SG.SIEGE_TRIES})</button><button data-act="on-siege-room">함께 공성 방 열기</button></div>`}
      ${top.length ? `<div class="dim2">${top.map(([u, v], i) => `${i + 1}. ${memberCrest(u)} ${esc(siege.names?.[u] || '?')} ${v.toFixed(1)}`).join(' · ')}</div>` : ''}
      ${UN.siegeRankHtml(siege, members)}
      <div class="dim2">이기든 지든 깎은 만큼 보탠다(이기면 ×1.25). 함께 공성하면 인원 보너스(1.5~2배)가 붙는다. 단계가 깨지면 보탠 사람마다 돈·인장·장비 상자, 본진을 깨면 금 상자와 「성곽 테」.</div>
    </div>`;
}
const triesLeft = () => { const t = raid?.tries?.[user.uid]; return t && t.d === today() ? Math.max(0, RAID_TRIES - t.n) : RAID_TRIES; };

export async function raidFight() {
  const S = ctx.getS();
  if (!S || !raid || raid.hp <= 0) return;
  if (triesLeft() <= 0) { toast('오늘 도전을 다 썼다. 내일 다시.'); return; }
  const base = raidBase(raid.eid, raid.lv);
  const foe = { eid: raid.eid, lv: raid.lv, hpm: raid.hp / base };
  let dealt = 0;
  await ctx.runBattle(S, {
    title: `레이드 · ${ENEMIES[raid.eid].name}`, enemies: [foe], ctx: { kind: 'raid', boss: true },
    build: () => raidBattle(S, foe),
    custom: async (win, b) => {
      const boss = b.enemies[0];
      dealt = Math.max(0, Math.round((boss.maxHp - Math.max(0, boss.hp)) / boss.maxHp * raid.hp));   // 파티가 크면 보스 체력도 커지므로 비율로
      try {
        await fb.runTransaction(db, async tx => {
          const r = await tx.get(raidRef(raid.id));
          const d = r.data(), t = d.tries?.[user.uid];
          const n = t && t.d === today() ? t.n + 1 : 1;
          const hp = Math.max(0, d.hp - dealt);
          tx.update(raidRef(raid.id), { hp, [`dmg.${user.uid}`]: (d.dmg?.[user.uid] || 0) + dealt, [`names.${user.uid}`]: S.player.name,
            [`tries.${user.uid}`]: { d: today(), n }, ...(hp <= 0 && !d.killedAt ? { killedAt: Date.now() } : {}) });
        });
        await loadRaid();
      } catch (e) { return { html: `<h3>기록 실패</h3><p>${esc(errText(e))}</p>` }; }
      const pct = (dealt / raid.maxHp * 100).toFixed(1);
      return { html: `<h3>${raid.hp <= 0 ? '레이드 보스 처치!' : '레이드 도전 끝'}</h3><p>${ENEMIES[raid.eid].name}에게 <b>${dealt.toLocaleString()}</b> 피해 (전체의 ${pct}%).</p>
        <p class="dim2">레이드는 부상·경험치 변화가 없다. 남은 도전 ${triesLeft()}번 (오늘).</p>${raid.hp <= 0 ? '<p class="gold">상단 → 동료에서 보상을 받자.</p>' : ''}` };
    },
  });
  ctx.render();
}
// 보상: 처치한 주에 피해를 준 사람마다 한 번. 몫이 클수록 많이
export function raidReward(r = raid, uid = user?.uid) {
  const d = r?.dmg?.[uid] || 0;
  if (!d) return null;
  const n = Math.max(1, Object.keys(r.dmg).length), share = d / r.maxHp;
  const k = Math.max(0.3, Math.min(1.5, share * n));
  // v0.17: 예전(150·Lv²)은 다른 보상의 수십 배였다 → 주간 강적 한 주 보상의 1.5배쯤 (Lv60·제 몫이면 약 7만 냥)
  return { gold: Math.round(r.lv * 1200 * k / 10) * 10, star: share * n >= 0.6 ? 2 : 1, spirit: 3 };
}
export async function raidClaim() {
  const S = ctx.getS();
  if (!S || !raid || raid.hp > 0 || raid.claimed?.[user.uid]) return;
  const rw = raidReward();
  if (!rw) return;
  await run(async () => {
    await fb.updateDoc(raidRef(raid.id), { [`claimed.${user.uid}`]: true });
    raid.claimed = { ...(raid.claimed || {}), [user.uid]: true };
    (S.player.crestUnlock ??= {}).raid = true;
    S.player.gold += rw.gold; S.player.mats.star = (S.player.mats.star || 0) + rw.star; S.player.mats.spirit = (S.player.mats.spirit || 0) + rw.spirit;
    seasonAdd(S, 'raid', SEASON_PTS.raid * Math.min(1.5, rw.gold / Math.max(1, raid.lv * 1200)));
    const out = {}; E.openBox(S, rw.star >= 2 ? 3 : 2, out, { ilv: raid.lv, uqFrom: raid.eid, src: '레이드 상자' });
    const tk = 4 + rw.star; addTokens(S, tk);
    E.save(S);
    modal(`<h3>레이드 보상</h3><p>${won(rw.gold)} · ${MATS.star.name} ${rw.star} · ${MATS.spirit.name} ${rw.spirit} · 인장 ${tk}</p>${itemsHtml(out.items)}`);
  });
}
function raidHtml() {
  if (!raid) return '';
  const D = ENEMIES[raid.eid], pct = Math.max(0, raid.hp) / raid.maxHp;
  const rows = Object.entries(raid.dmg || {}).sort((a, b) => b[1] - a[1]);
  const dead = raid.hp <= 0, rw = raidReward(), got = raid.claimed?.[user.uid];
  const left = triesLeft();
  return `<div class="sec">레이드 (이번 주)</div>
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="gap:10px;align-items:center"><div class="cx on" style="width:64px;flex:none">${portrait(raid.eid, { nation: 'enemy', cls: D.cls, mark: D.mark })}</div>
        <div class="sp"><b class="serif" style="font-size:16px">${esc(D.name)}</b> <span class="dim2">Lv${raid.lv}</span>
          <div class="hp" style="height:8px;background:#2a2018;border-radius:4px;overflow:hidden;margin:6px 0"><i style="display:block;height:100%;width:${(pct * 100).toFixed(1)}%;background:#b8432f"></i></div>
          <span class="dim2">${dead ? '처치했다! 다음 주 월요일에 새 보스가 온다.' : `남은 체력 ${Math.round(raid.hp).toLocaleString()} / ${raid.maxHp.toLocaleString()}`}</span></div></div>
      ${dead ? (rw ? (got ? '<div class="dim2">보상을 받았다.</div>' : `<button class="pri" data-act="on-raid-claim">보상 받기 (${won(rw.gold)} · 천외운철 ${rw.star} · 영석 ${rw.spirit})</button>`) : '<div class="dim2">이번 주에는 피해를 주지 못해 보상이 없다.</div>')
        : `<button class="pri" data-act="on-raid" ${left ? '' : 'disabled'}>도전하기 (오늘 ${left}/${RAID_TRIES})</button>`}
      ${rows.length ? `<div style="display:grid;gap:2px">${rows.map(([u, d], i) => `<div class="row" style="align-items:center;gap:6px"><span class="sp">${i + 1}. ${memberCrest(u)} ${esc(raid.names?.[u] || '?')}</span><span class="num">${d.toLocaleString()} (${(d / raid.maxHp * 100).toFixed(1)}%)</span></div>`).join('')}</div>` : ''}
      <div class="dim2">모두의 피해가 쌓여 보스 체력을 깎는다. 지금 출전 파티로 싸우며, 부상·경험치 변화는 없다. 처치하면 피해 몫에 따라 돈·천외운철·영석.</div>
    </div>`;
}

// 내가 빌려줄 용병 고르기
export async function pickLend() {
  const S = ctx.getS();
  if (!S) return;
  const list = S.units.filter(u => !E.isHero(u)).sort((a, b) => E.unitTier(b) - E.unitTier(a) || b.lv - a.lv);
  const cur = lendUnit(S);
  let chosen = null;
  const pick = e => { const b = e.target.closest('[data-lend]'); if (b) { chosen = +b.dataset.lend; $('#modal .btns button')?.click(); } };
  document.addEventListener('click', pick, true);
  await modal(`<h3>빌려줄 용병</h3><p class="dim2">동료가 지원군으로 데려갈 수 있다. 내 용병은 그대로 남고, 지금 능력치를 찍어 보낸다.</p>
    <div style="display:grid;gap:4px;max-height:50vh;overflow:auto">${list.map(u => `<button class="sm ${cur?.uid === u.uid ? 'pri' : ''}" data-lend="${u.uid}">${esc(E.unitName(S, u))} Lv${Math.round(u.lv)}</button>`).join('') || '<span class="dim2">용병이 없다</span>'}</div>`, [{ label: '닫기', value: false }]);
  document.removeEventListener('click', pick, true);
  if (chosen == null) return;
  (S.online ??= {}).lend = chosen;
  E.save(S); await flush();
  toast('빌려줄 용병을 정했다.');
  ctx.render();
}

// ---------- 하나의 세상 (방 없음) ----------
// 로그인한 사람은 모두 같은 세상의 동료다. 세상 문서 guilds/world에는 관리자·내보낸 사람·공지만 있다.
const worldRef = () => fb.doc(db, 'guilds', WORLD);
async function loadWorld() {
  const g = await fb.getDoc(worldRef());
  guild = { code: WORLD, admin: null, adminName: '', banned: [], notice: null, ...(g.exists() ? g.data() : {}) };
  E.LIVE.ev = guild.event ? { ...guild.event, until: dayEnd(guild.event.until) } : null;
  const n = guild.notice;
  if (n?.text && n.at > +(ls.get(K_NOTICE) || 0)) {
    ls.set(K_NOTICE, String(n.at));
    setTimeout(() => modal(`<h3>공지</h3><p style="white-space:pre-wrap">${esc(n.text)}</p><p class="dim2">${esc(guild.adminName || '관리자')} · ${new Date(n.at).toLocaleString()}</p>`), 300);
  }
}
export const isAdmin = () => !!(user && guild?.admin && guild.admin === user.uid);
const isBanned = () => !!(user && guild?.banned?.includes(user.uid));

// ---------- 내 상단 문장(紋章) ----------
// 문장 = 글자(i) + 바탕색(c) + 모양(s) + 무늬(p) + 글자색(t) + 테(f). 일부는 업적·레이드·시즌으로 열리고, 관리자 전용도 있다.
export const CREST_ICONS = ['商', '龍', '虎', '鶴', '松', '月', '星', '舟', '金', '玉', '山', '風', '雲', '花', '劍', '福', '義', '信', '天', '海'];
export const CREST_COLORS = ['#b8432f', '#c9a23a', '#3f7a5a', '#2f5f8a', '#6b4a8a', '#8a5a2f', '#4a4a4a', '#a33a6b', '#1f6f73', '#7a2424'];
// 열어야 하는 것들. need(s) → 열렸으면 true. 관리자 전용은 admin: true
const ACH = s => Object.keys(s?.player?.ach || {}).length;
const MEDALS = s => s?.player?.seasonMedals || [];
const UNLOCK = {
  ach5:    { text: '업적 5개', need: s => ACH(s) >= 5 },
  ach10:   { text: '업적 10개', need: s => ACH(s) >= 10 },
  ach20:   { text: '업적 20개', need: s => ACH(s) >= 20 },
  raid:    { text: '레이드 보상 받기', need: s => !!s?.player?.crestUnlock?.raid },
  siege:   { text: '연합전 본진 함락 보상', need: s => !!s?.player?.crestUnlock?.siege },
  season:  { text: '시즌 참가 상금 받기', need: s => MEDALS(s).length > 0 },
  top3:    { text: '시즌 3위 안', need: s => MEDALS(s).some(m => m.rank <= 3) },
  tok:     { text: '인장 상점에서 사기', need: s => !!s?.player?.crestUnlock?.tok },
  admin:   { text: '관리자 전용', need: () => isAdmin(), admin: true },
};
export const CREST_SHAPES = { sq: { name: '네모' }, ci: { name: '원' }, sh: { name: '방패' }, oc: { name: '팔각' }, di: { name: '마름모' }, fa: { name: '부채' },
  st: { name: '별', lock: 'season' }, se: { name: '옥새', lock: 'admin' } };
export const CREST_PATTERNS = { no: { name: '민무늬' }, ri: { name: '겹테' }, sl: { name: '빗살' }, wa: { name: '물결' }, ch: { name: '바둑' },
  sc: { name: '용비늘', lock: 'raid' }, gl: { name: '금박', lock: 'top3' }, ad: { name: '서기(瑞氣)', lock: 'admin' } };
export const CREST_TEXT = { w: { name: '흰 글자' }, k: { name: '먹 글자' }, g: { name: '금 글자', lock: 'ach10' } };
export const CREST_FRAMES = { no: { name: '테 없음' }, si: { name: '은테', lock: 'ach5' }, go: { name: '금테', lock: 'ach20' }, ja: { name: '옥테', lock: 'raid' }, al: { name: '동맹 테', lock: 'tok' }, sg: { name: '성곽 테', lock: 'siege' }, ro: { name: '어보 테', lock: 'admin' } };
const SPECIAL_COLORS = [{ c: 'linear-gradient(135deg,#f1d27a,#b8862f)', lock: 'top3', name: '황금' }, { c: 'linear-gradient(135deg,#5a2a7a,#c9a23a)', lock: 'admin', name: '자금(紫金)' }];

const hashOf = t => [...String(t || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const firstChar = t => { const x = String(t || '').trim(); if (!x) return ''; try { return [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(x)][0].segment; } catch (e) { return [...x][0]; } };
export function crestOf(s) {
  const P = s?.player || {};
  const base = { i: firstChar(P.name) || '商', c: CREST_COLORS[hashOf(P.name) % CREST_COLORS.length], s: 'sq', p: 'no', t: 'w', f: 'no' };
  return P.crest?.i ? { ...base, ...P.crest } : base;
}
const cls = (map, k, d) => map[k] ? k : d;
export const crestHtml = (c, big) => {
  if (!c) return '';
  const k = `crest sh-${cls(CREST_SHAPES, c.s, 'sq')} pt-${cls(CREST_PATTERNS, c.p, 'no')} tx-${cls(CREST_TEXT, c.t, 'w')}${big ? ' lg' : ''}`;
  return `<span class="crw fr-${cls(CREST_FRAMES, c.f, 'no')}${big ? ' lg' : ''}"><span class="${k}" style="--c:${esc(c.c || '#b8432f')}"><b>${esc(c.i || '商')}</b></span></span>`;
};
const memberCrest = uid => { const m = members.find(x => x.uid === uid); return m?.crest ? crestHtml(m.crest) : ''; };
export function crestBanner(s) {
  if (!s) return '';
  return `<div class="crest-banner">${crestHtml(crestOf(s), true)}<div class="sp"><b class="serif">${esc(s.player.name)} 상단</b><div class="dim2">${esc(FACTIONS[s.player.nation]?.name || '')} 출신 · 업적 ${ACH(s)}개${MEDALS(s).length ? ` · 시즌 메달 ${MEDALS(s).length}` : ''}</div></div><button class="sm" data-act="on-crest">문장</button></div>`;
}
// 클라우드 상태: off(로그인 안 함) · other(다른 계정 기록) · err(올리기 실패) · ok
export function cloudState(s) {
  if (!user) return 'off';
  if (s?.owner && s.owner !== user.uid) return 'other';
  if (lastErr) return 'err';
  return 'ok';
}
export const accountName = () => user ? (user.displayName || '구글 계정') : '';
export async function pickCrest() {
  const S = ctx.getS();
  if (!S) return;
  const name = S.player.name || '';
  const sel = { ...crestOf(S) };
  const open = lock => !lock || UNLOCK[lock]?.need(S);
  const lockTag = lock => open(lock) ? '' : ` 🔒`;
  const icons = [...new Set([firstChar(name), ...CREST_ICONS].filter(Boolean))];
  const opt = (k, v, label, lock, extra = '') => `<button class="sm cr-opt ${sel[k] === v ? 'pri' : ''} ${open(lock) ? '' : 'locked'}" data-ck="${k}" data-cv="${esc(v)}" ${open(lock) ? '' : `data-lock="${esc(UNLOCK[lock].text)}"`} ${extra}>${label}${lockTag(lock)}</button>`;
  const row = (title, html) => `<div class="cr-sec">${title}</div><div class="cr-row">${html}</div>`;
  const draw = () => {
    const pv = $('#crest-pv');
    if (pv) pv.innerHTML = `${crestHtml(sel, true)}<span class="sp"><b class="serif" style="font-size:18px">${esc(name)} 상단</b><br><span class="dim2">머리줄·순위·레이드·시즌·협동·전투·본거지에 보인다</span></span>${crestHtml(sel)}`;
    document.querySelectorAll('#modal [data-ck]').forEach(x => x.classList.toggle('pri', sel[x.dataset.ck] === x.dataset.cv));
  };
  const pick = e => {
    const b = e.target.closest('[data-ck]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.lock) { toast(`잠김 — ${b.dataset.lock}`); return; }
    sel[b.dataset.ck] = b.dataset.cv;
    const inp = $('#crest-ch'); if (b.dataset.ck === 'i' && inp) inp.value = '';
    draw();
  };
  const typed = e => { if (e.target?.id === 'crest-ch') { const ch = firstChar(e.target.value); if (ch) { sel.i = ch; draw(); } } };
  document.addEventListener('click', pick, true);
  document.addEventListener('input', typed, true);
  setTimeout(draw, 0);
  const colorBtn = (c, lock, label) => opt('c', c, `<span class="crest" style="--c:${c}"><b>　</b></span>${label ? ` ${label}` : ''}`, lock);
  const ok = await modal(`<h3>상단 문장</h3>
    <div id="crest-pv" class="row" style="gap:10px;align-items:center;margin:4px 0 8px"></div>
    <div class="crest-edit">
    ${row('글자', icons.map(i => opt('i', i, `<span style="font-size:17px">${esc(i)}</span>`)).join('') + `<input id="crest-ch" maxlength="2" placeholder="직접" autocomplete="off" style="width:64px;text-align:center;font-size:16px">`)}
    ${row('바탕색', CREST_COLORS.map(c => colorBtn(c)).join('') + SPECIAL_COLORS.map(x => colorBtn(x.c, x.lock, x.name)).join(''))}
    ${row('모양', Object.entries(CREST_SHAPES).map(([k, x]) => opt('s', k, x.name, x.lock)).join(''))}
    ${row('무늬', Object.entries(CREST_PATTERNS).map(([k, x]) => opt('p', k, x.name, x.lock)).join(''))}
    ${row('글자색', Object.entries(CREST_TEXT).map(([k, x]) => opt('t', k, x.name, x.lock)).join(''))}
    ${row('테', Object.entries(CREST_FRAMES).map(([k, x]) => opt('f', k, x.name, x.lock)).join(''))}
    <div class="dim2" style="margin-top:6px">🔒 표시는 업적·레이드·시즌으로 열린다. 눌러 보면 조건이 보인다.</div>
    </div>`,
    [{ label: '취소', value: false }, { label: '저장', cls: 'pri', value: true }]);
  document.removeEventListener('click', pick, true);
  document.removeEventListener('input', typed, true);
  if (!ok) return;
  S.player.crest = sel;
  E.save(S);
  toast('문장을 바꿨다.');
  if (user) flush().then(() => refresh(true)).catch(() => {});
  ctx.render();
}

// ---------- 관리자 ----------
// 관리자 한 명(이 세상을 연 사람). 처음 한 번 「관리자 등록」을 누른 계정이 관리자가 된다.
let ftab = 'talk';   // 동료 탭 안의 작은 탭: talk · rank · together · gift · admin
// 아래 동료 탭을 다시 누르면 안의 탭을 차례로 (로그인해서 탭이 보일 때만)
export function setFtab(k) { ftab = k; }
export function nextFtab() { if (!user || !guild) return false; const ks = ['talk', 'rank', 'together', 'union', 'gift', ...(isAdmin() ? ['admin'] : [])]; ftab = ks[(ks.indexOf(ftab) + 1) % ks.length]; return true; }
const form = {};
const grab = e => { const f = e.target?.dataset?.f; if (f) form[f] = e.target.value; };
document.addEventListener('input', grab, true);
document.addEventListener('change', grab, true);

async function claimAdmin() {
  if (!user || guild?.admin) return;
  const ok = await modal(`<h3>관리자 등록</h3><p>이 계정(${esc(accountName())})을 천상 세상의 관리자로 등록한다. 한 번 정하면 다른 사람은 등록할 수 없다.</p><p class="dim2">게임을 만든 사람만 누르세요.</p>`, [{ label: '취소', value: false }, { label: '등록', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => {
    await fb.setDoc(worldRef(), { admin: user.uid, adminName: accountName(), banned: [], notice: null, createdAt: Date.now() });
    await loadWorld();
    ftab = 'admin';
    toast('관리자로 등록했다. 동료 탭의 「관리」에서 쓸 수 있다.');
  });
}
const ago = t => { const m = Math.round((Date.now() - (t || 0)) / 60000); return !t ? '-' : m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
const nameOf = uid => members.find(m => m.uid === uid)?.name || (uid || '').slice(0, 6);

async function adminNotice(clear) {
  const text = (form.notice ?? guild.notice?.text ?? '').trim();
  if (!clear && !text) { toast('공지 내용을 적어 주세요.'); return; }
  await run(async () => {
    await fb.updateDoc(worldRef(), { notice: clear ? null : { text: text.slice(0, 300), at: Date.now() }, adminName: accountName() });
    if (!clear) ls.set(K_NOTICE, String(Date.now()));
    await loadWorld();
    toast(clear ? '공지를 내렸다.' : '공지를 올렸다. 모두 다음 접속 때 본다.');
  });
}
async function adminGift() {
  const to = form.gto || 'all', what = form.gkind || 'gold', n = Math.floor(+(form.gn || 0));
  if (!(n > 0)) { toast('수량을 적어 주세요.'); return; }
  const [kind, key] = what === 'gold' ? ['gold', 'gold'] : what.startsWith('box:') ? ['box', what.slice(4)] : ['mat', what.slice(4)];
  const targets = to === 'all' ? members.map(m => m.uid) : [to];
  const g = { kind, key, n };
  const ok = await modal(`<h3>운영 선물</h3><p>${to === 'all' ? `동료 모두(${targets.length}명)` : esc(nameOf(to))}에게 ${esc(giftText(g))}을(를) 보낸다. 관리자 돈은 줄지 않는다.</p>`, [{ label: '취소', value: false }, { label: '보내기', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => {
    for (const uid of targets) await fb.addDoc(fb.collection(db, 'guilds', WORLD, 'gifts'), { from: 'admin', fromName: '운영자', to: uid, kind, key, n, cost: 0, at: Date.now() });
    await refresh(false);
    toast(`운영 선물을 ${targets.length}명에게 보냈다.`);
  });
}
async function adminSeason(kind) {
  if (!season) return;
  const label = { end: '지금 끝내기', week: '7일 연장' }[kind];
  const ok = await modal(`<h3>시즌 ${season.n} ${label}</h3><p>${kind === 'end' ? '지금 재산으로 순위를 확정하고 상금을 받을 수 있게 한다.' : '실제 시간으로 7일 더 진행한다.'}</p>`, [{ label: '취소', value: false }, { label, cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => {
    await fb.updateDoc(seasonRef(season.sid), { endAt: kind === 'end' ? Date.now() - 1 : dayEnd(Math.max(Date.now(), season.endAt) + 7 * DAY) });
    await loadSeason();
    toast(kind === 'end' ? '시즌을 끝냈다.' : '시즌을 7일 연장했다.');
  });
}
async function adminRaid(eid) {
  const boss = eid || raid?.eid || RAID_BOSSES[0];
  const ok = await modal(`<h3>레이드 ${eid ? '보스 바꾸기' : '체력 초기화'}</h3><p>이번 주 보스를 ${esc(ENEMIES[boss].name)}(으)로 새로 세운다. 지금까지의 피해·도전 횟수·보상 기록은 사라진다.</p>`, [{ label: '취소', value: false }, { label: '새로 세우기', cls: 'warn', value: true }]);
  if (!ok) return;
  await run(async () => { await fb.setDoc(raidRef(weekKey()), makeRaid(boss)); await loadRaid(); toast('레이드 보스를 새로 세웠다.'); });
}
async function adminRooms() {
  const ok = await modal('<h3>협동방 정리</h3><p>열려 있는 협동 전투방을 모두 닫는다. 싸우는 중인 방도 끊긴다.</p>', [{ label: '취소', value: false }, { label: '모두 닫기', cls: 'warn', value: true }]);
  if (!ok) return;
  await run(async () => { getRtdb(); await fb.dbRemove(fb.dbRef(rtdb, 'rooms/' + WORLD)); await fb.dbRemove(fb.dbRef(rtdb, 'coop/' + WORLD)); toast('협동방을 정리했다.'); });
}
// ---------- 새 시대 준비: 개국 공신(재산 40 · 최고 레벨 30 · 업적 20 · 다녀간 도시 10, 항목 1등=100) ----------
const FOUNDER_W = { worth: 40, top: 30, ach: 20, visited: 10 };
function founderRank(list) {
  const mx = Object.fromEntries(Object.keys(FOUNDER_W).map(k => [k, Math.max(1, ...list.map(m => +m[k] || 0))]));
  return list.map(m => ({ uid: m.uid, name: m.name, score: Math.round(Object.entries(FOUNDER_W).reduce((t, [k, w]) => t + w * (+m[k] || 0) / mx[k], 0) * 10) / 10 }))
    .sort((a, b) => b.score - a.score);
}
async function adminFounders() {
  const all = (await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'members'))).docs.map(d => d.data()).filter(m => m?.uid && !(guild.banned || []).includes(m.uid));
  if (!all.length) { toast('동료 기록이 없다.'); return; }
  const R = founderRank(all), top = R.slice(0, 3);
  const ok = await modal(`<h3>개국 공신 정하기</h3><p class="dim2">재산 40 · 최고 레벨 30 · 업적 20 · 다녀간 도시 10 (항목마다 1등을 100으로)</p>
    <div class="card" style="display:grid;gap:3px">${R.slice(0, 8).map((r, i) => `<div class="row"><span class="sp">${i < 3 ? '🏅' : `${i + 1}.`} ${esc(r.name || '?')}</span><span class="num">${r.score}</span></div>`).join('')}</div>
    <p class="dim2">새 시대가 열리면 세 상단 이름 옆에 🏅와 금빛 테두리가 붙는다.</p>`,
    [{ label: '그만두기', value: false }, { label: '이 셋으로 확정', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => { await fb.updateDoc(worldRef(), { founders: top.map(r => ({ uid: r.uid, name: r.name || '' })) }); await loadWorld(); toast('개국 공신을 정했다.'); });
}
async function adminArchive() {
  const ok = await modal('<h3>모든 저장 보관</h3><p>모든 계정의 지금 기록을 각자 문서의 보관 칸(arch1)에 그대로 한 벌 복사한다. 게임에서는 쓰지 않고 관리자만 본다.</p>', [{ label: '취소', value: false }, { label: '보관', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => {
    const all = await fb.getDocs(fb.collection(db, 'users'));
    let n = 0, fail = 0;
    for (const d of all.docs) {
      const x = d.data() || {};
      if (!x.json) continue;
      try { await fb.setDoc(fb.doc(db, 'users', d.id), { arch1: { at: Date.now(), json: x.json } }, { merge: true }); n++; } catch (e) { fail++; }
    }
    await fb.updateDoc(worldRef(), { archAt: Date.now(), archN: n, archFail: fail });
    await loadWorld();
    toast(`${n}명의 기록을 보관했다.${fail ? ` 실패 ${fail}명.` : ''}`, 4000);
  });
}
async function adminView(uid) {
  await run(async () => {
    const d = (await fb.getDoc(fb.doc(db, 'users', uid))).data() || {};
    let m = null; try { m = d.json ? JSON.parse(d.json) : null; } catch (e) { /* */ }
    const line = (t, x) => x ? `<div class="card"><b>${t}</b> ${crestHtml(crestOf(x))} ${esc(x.player.name)} 상단 · ${esc(E.dateText(x.day))} · ${won(x.player.gold)} · 용병 ${x.units.length}명<br><span class="dim2">주인 ${x.owner === uid ? '이 계정 ✓' : x.owner ? '다른 계정 ✗' : '표시 없음'} · 저장 ${new Date(x.savedAt || 0).toLocaleString()}</span></div>` : `<div class="card dim2">${t} 기록 없음</div>`;
    await modal(`<h3>${esc(d.acct || nameOf(uid))} 계정 기록</h3><p class="dim2">uid ${esc(uid)}${d.resetAt ? ` · 마지막 초기화 ${new Date(d.resetAt).toLocaleString()}` : ''}</p>${line('기록', m)}`);
  });
}
async function adminReset(uid) {
  const ok = await modal(`<h3>${esc(nameOf(uid))} 기록 초기화</h3><p>이 계정의 클라우드 기록과 순위 정보를 지운다. 그 사람이 다음에 접속하면 기기에 남은 기록도 지워지고 새 상단으로 시작한다.</p><p class="dim2">되돌릴 수 없다.</p>`, [{ label: '취소', value: false }, { label: '초기화', cls: 'warn', value: true }]);
  if (!ok) return;
  await run(async () => {
    await fb.setDoc(fb.doc(db, 'users', uid), { json: null, savedAt: 0, season: null, seasonAt: 0, resetAt: Date.now() }, { merge: true });
    try { await fb.deleteDoc(fb.doc(db, 'guilds', WORLD, 'members', uid)); } catch (e) { /* */ }
    if (season) try { await fb.deleteDoc(flowRef(season.sid, uid)); } catch (e) { /* */ }
    await refresh(false);
    toast('초기화했다.');
  });
}
async function adminDrop(uid) {
  await run(async () => { await fb.deleteDoc(fb.doc(db, 'guilds', WORLD, 'members', uid)); await refresh(false); toast('순위 정보를 지웠다. 그 사람이 다시 저장하면 새로 올라온다.'); });
}
async function adminBan(uid, on) {
  if (on) {
    const ok = await modal(`<h3>${esc(nameOf(uid))} 내보내기</h3><p>이 계정은 순위·선물·레이드·시즌·협동에 참여할 수 없게 된다 (혼자 하기와 클라우드 저장은 그대로). 나중에 다시 허용할 수 있다.</p>`, [{ label: '취소', value: false }, { label: '내보내기', cls: 'warn', value: true }]);
    if (!ok) return;
  }
  await run(async () => {
    await fb.updateDoc(worldRef(), { banned: on ? fb.arrayUnion(uid) : fb.arrayRemove(uid), [`bannedName.${uid}`]: on ? nameOf(uid) : null });
    if (on) try { await fb.deleteDoc(fb.doc(db, 'guilds', WORLD, 'members', uid)); } catch (e) { /* */ }
    await refresh(false);
    toast(on ? '내보냈다.' : '다시 허용했다.');
  });
}
// ---------- v0.33 관리자: 시즌 점수 초기화·삭제·되돌리기 ----------
async function adminSeasonX(kind) {
  if (!season) return;
  const T = {
    reset: ['시즌 점수 초기화', `시즌 ${season.n}의 점수·순위를 모두 0으로 되돌린다. 기록(돈·용병·레벨)은 그대로다. 기간은 바뀌지 않는다.`],
    del: ['시즌 삭제', `시즌 ${season.n}을(를) 통째로 지운다. 잘못 연 시즌일 때 쓴다. 상금은 주지 않는다.`],
    reopen: ['시즌 되돌리기', `끝난 시즌 ${season.n}의 결과를 지우고 7일 더 이어 간다. 이미 상금을 받은 사람은 그대로 둔다.`],
  }[kind];
  const ok = await modal(`<h3>${T[0]}</h3><p>${T[1]}</p><p class="dim2">되돌릴 수 없다.</p>`, [{ label: '취소', value: false }, { label: T[0], cls: 'warn', value: true }]);
  if (!ok) return;
  await run(async () => {
    const fs = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season', season.sid, 'flow'));
    if (kind !== 'reopen') for (const d of fs.docs) await fb.deleteDoc(flowRef(season.sid, d.id)).catch(() => {});
    if (kind === 'reset') await fb.updateDoc(seasonRef(season.sid), { ep: (season.ep || 0) + 1, results: null });
    if (kind === 'del') await fb.deleteDoc(seasonRef(season.sid));
    if (kind === 'reopen') await fb.updateDoc(seasonRef(season.sid), { results: null, endAt: dayEnd(Date.now() + 7 * DAY) });
    myFlow = { f: {}, feed: [] };
    await loadSeason();
    toast({ reset: '시즌 점수를 0으로 되돌렸다.', del: '시즌을 지웠다.', reopen: '시즌을 7일 더 이어 간다.' }[kind], 3600);
  });
}
async function adminSeasonHistory() {
  await run(async () => {
    const all = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season'));
    const list = all.docs.map(d => ({ sid: d.id, ...d.data() })).sort((a, b) => b.startAt - a.startAt);
    await modal(`<h3>지난 시즌</h3>${list.map(x => `<div class="card"><b>시즌 ${x.n}</b> <span class="dim2">${new Date(x.startAt).toLocaleDateString()} ~ ${new Date(x.endAt).toLocaleDateString()}${x.ep ? ` · 초기화 ${x.ep}번` : ''}</span>
      ${x.results ? `<div class="stat">${x.results.slice(0, 5).map((r, i) => `${i + 1}. ${esc(r.name || '?')} ${r.pts != null ? ptsText(r.pts) + '점' : won(r.worth || 0)}`).join('<br>') || '참가자 없음'}</div>` : '<div class="dim2">진행 중</div>'}</div>`).join('') || '<p class="dim2">시즌이 없다.</p>'}`);
  });
}

// ---------- v0.33 관리자: 개인 기록 편집 (users/{uid}.adm 에 명령을 남기면 그 사람 기기가 적용한다) ----------
const BK_SLOTS = ['bk0', 'bk1', 'bk2'];
async function adminEdit(uid) {
  for (const k of ['eg', 'ei', 'es', 'est', 'emf', 'emv', 'erk', 'egr', 'elv', 'elw']) delete form[k];
  const nat = Object.keys(FACTIONS).map(f => `<option value="${f}">${esc(FACTIONS[f].name)}</option>`).join('');
  const inp = (f, ph) => `<input data-f="${f}" type="number" placeholder="${ph}" style="width:100%">`;
  const v = await modal(`<h3>${esc(nameOf(uid))} 기록 고치기</h3>
    <p class="dim2">빈칸은 그대로. 돈·재료·공적은 더하거나(+) 뺀다(−). 그 사람이 다음에 접속하면(접속 중이면 몇 분 안에) 적용된다.</p>
    <div class="admform">
      <label>돈 ±</label>${inp('eg', '예: 50000 또는 -1000')}
      <label>${esc(MATS.iron?.name || '쇠')} ±</label>${inp('ei', '0')}
      <label>${esc(MATS.spirit?.name || '영석')} ±</label>${inp('es', '0')}
      <label>${esc(MATS.star?.name || '별')} ±</label>${inp('est', '0')}
      <label>공적 나라</label><select data-f="emf">${nat}</select>
      <label>공적 ±</label>${inp('emv', '0')}
      <label>관직 바닥 (0~4)</label>${inp('erk', '그 나라 관직을 이 단계 아래로 안 내림')}
      <label>상단 등급 (1~10)</label>${inp('egr', '이 등급까지 올림')}
      <label>레벨 맞추기</label>${inp('elv', '1~100')}
      <label>레벨 대상</label><select data-f="elw"><option value="hero">주인공만</option><option value="party">출전 일행</option><option value="all">용병 전원</option></select>
    </div>`, [{ label: '취소', value: false }, { label: '보내기', cls: 'pri', value: true }]);
  if (!v) return;
  const n = k => { const x = Math.round(+(form[k] || 0)); return Number.isFinite(x) ? x : 0; };
  const ops = [];
  if (n('eg')) ops.push({ k: 'gold', v: n('eg') });
  for (const [f, m] of [['ei', 'iron'], ['es', 'spirit'], ['est', 'star']]) if (n(f) && MATS[m]) ops.push({ k: 'mat', m, v: n(f) });
  if (n('emv')) ops.push({ k: 'merit', f: form.emf || Object.keys(FACTIONS)[0], v: n('emv') });
  if (form.erk !== undefined && form.erk !== '') ops.push({ k: 'rank', f: form.emf || Object.keys(FACTIONS)[0], v: Math.max(0, Math.min(4, n('erk'))) });
  if (n('egr')) ops.push({ k: 'grade', v: Math.max(1, Math.min(10, n('egr'))) - 1 });
  if (n('elv')) ops.push({ k: 'lv', who: form.elw || 'hero', v: Math.max(1, Math.min(100, n('elv'))) });
  if (!ops.length) { toast('고칠 것이 없다.'); return; }
  await sendAdm(uid, ops, `기록 고치기 ${ops.length}건`);
}
async function sendAdm(uid, ops, what) {
  await run(async () => {
    const ref = fb.doc(db, 'users', uid), d = (await fb.getDoc(ref)).data() || {};
    const q = [...(d.adm || []), { id: 'a' + Date.now().toString(36), at: Date.now(), ops }].slice(-10);   // 쌓아 두면 차례로 적용
    await fb.setDoc(ref, { adm: q }, { merge: true });
    toast(`${nameOf(uid)}에게 ${what}을(를) 보냈다.`, 3600);
  });
}
async function adminBackups(uid) {
  let d = {};
  try { d = (await fb.getDoc(fb.doc(db, 'users', uid))).data() || {}; } catch (e) { toast(e?.code ? errText(e) : '읽지 못했다.'); return; }
  {
    const rows = BK_SLOTS.map(k => d[k] && { k, ...d[k] }).filter(Boolean).sort((a, b) => b.at - a.at);
    const sum = j => { try { const x = JSON.parse(j); return `${esc(x.player.name)} · ${esc(E.dateText(x.day))} · ${won(x.player.gold)} · 최고 Lv${Math.max(...x.units.map(u => u.lv))}`; } catch (e) { return '읽을 수 없음'; } };
    const pickK = await modal(`<h3>${esc(nameOf(uid))} 백업</h3><p class="dim2">하루에 한 번 그 사람 기기가 저절로 남긴다 (최근 3개). 고르면 그 사람이 다음에 접속할 때 그 기록으로 돌아간다.</p>
      ${rows.map(r => `<div class="card"><b>${new Date(r.at).toLocaleString()}</b><div class="stat">${sum(r.json)}</div></div>`).join('') || '<p>백업이 아직 없다.</p>'}`,
      [{ label: '닫기', value: false }, ...rows.map(r => ({ label: `${new Date(r.at).toLocaleDateString()} 기록으로 되돌리기`, cls: 'warn', value: r.k }))]);
    if (!pickK) return;
    const ok = await modal(`<h3>되돌리기 확인</h3><p>${esc(nameOf(uid))}의 지금 기록이 ${new Date(rows.find(r => r.k === pickK).at).toLocaleString()} 기록으로 바뀐다.</p>`, [{ label: '취소', value: false }, { label: '되돌린다', cls: 'warn', value: true }]);
    if (ok) await sendAdm(uid, [{ k: 'restore', slot: pickK }], '백업 되돌리기');
  }
}
// 내 기기: 관리자 명령 적용 (afterLogin·refresh 때)
let admBusy = false;
async function applyAdm() {
  if (!user || !db || admBusy) return;
  const S = ctx.getS(); if (!S || S.owner !== user.uid) return;
  if (S.player.travel || document.querySelector('#battle:not([hidden])')) return;   // 이동·전투 중에는 미룬다
  admBusy = true;
  try {
    const d = (await fb.getDoc(userRef())).data() || {};
    const q = (d.adm || []).filter(a => a && !(S.player.admDone || []).includes(a.id));
    if (!q.length) return;
    let cur = S; const notes = [];
    for (const a of q) for (const o of a.ops || []) {
      const P = cur.player;
      if (o.k === 'gold') { P.gold = Math.max(0, P.gold + o.v); notes.push(`돈 ${o.v > 0 ? '+' : ''}${won(o.v)}`); }
      if (o.k === 'mat') { P.mats[o.m] = Math.max(0, (P.mats[o.m] || 0) + o.v); notes.push(`${MATS[o.m]?.name || o.m} ${o.v > 0 ? '+' : ''}${o.v}`); }
      if (o.k === 'merit') { P.merit[o.f] = Math.max(0, (P.merit[o.f] || 0) + o.v); notes.push(`${FACTIONS[o.f]?.name || ''} 공적 ${o.v > 0 ? '+' : ''}${o.v}`); }
      if (o.k === 'rank') { (P.rankFloor ??= {})[o.f] = o.v; notes.push(`${FACTIONS[o.f]?.name || ''} 관직 바닥 ${o.v}단계`); }
      if (o.k === 'grade') { P.gradeGot = Math.max(P.gradeGot || 0, o.v); notes.push(`상단 등급 ${o.v + 1}단계`); }
      if (o.k === 'lv') {
        const list = o.who === 'all' ? cur.units : o.who === 'party' ? E.partyUnits(cur) : cur.units.filter(E.isHero);
        for (const u of list) { u.lv = o.v; u.exp = 0; u.hp = E.unitStats(cur, u).hp; }
        notes.push(`${o.who === 'all' ? '용병 전원' : o.who === 'party' ? '출전 일행' : '주인공'} Lv${o.v}`);
      }
      if (o.k === 'restore' && d[o.slot]?.json) {
        try { const b = JSON.parse(d[o.slot].json); if (b.owner === user.uid || !b.owner) { b.owner = user.uid; b.player.admDone = [...(P.admDone || [])]; cur = b; notes.push(`${new Date(d[o.slot].at).toLocaleString()} 기록으로 되돌림`); } } catch (e) { /* */ }
      }
    }
    cur.player.admDone = [...(cur.player.admDone || []), ...q.map(a => a.id)].slice(-30);
    await fb.setDoc(userRef(), { adm: [] }, { merge: true }).catch(() => {});
    if (cur !== S) { E.migrate(cur); ctx.setS(cur); } else { E.save(S); ctx.render(); }
    if (notes.length) modal(`<h3>운영자 조치</h3><p>운영자가 기록을 고쳤다.</p><p>${notes.map(esc).join('<br>')}</p>`);
  } catch (e) { /* 다음에 다시 */ } finally { admBusy = false; }
}
// 내 기기: 하루에 한 번 백업 (3칸을 돌려 쓴다, 너무 크면 건너뜀)
async function backupDaily(json) {
  try {
    if (json.length > 250000) return;
    const d = (await fb.getDoc(userRef())).data() || {};
    const slots = BK_SLOTS.map(k => ({ k, at: d[k]?.at || 0 }));
    const newest = Math.max(...slots.map(x => x.at));
    if (Date.now() - newest < 20 * 3600000) return;
    const oldest = slots.sort((a, b) => a.at - b.at)[0].k;
    await fb.setDoc(userRef(), { [oldest]: { at: Date.now(), json } }, { merge: true });
  } catch (e) { /* */ }
}
let lastBkCheck = 0;
setInterval(() => { if (user && !document.hidden) applyAdm(); }, 300000);

// ---------- v0.33 관리자: 통계·대화 관리 ----------
function adminStats() {
  const list = members.filter(m => !guild.banned?.includes(m.uid)), now = Date.now();
  const act = d => list.filter(m => now - (m.at || 0) < d).length;
  const avg = k => list.length ? Math.round(list.reduce((t, m) => t + (m[k] || 0), 0) / list.length) : 0;
  const med = k => { const a = list.map(m => m[k] || 0).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
  const top = [...list].sort((a, b) => (b.worth || 0) - (a.worth || 0)).slice(0, 5);
  const cnt = k => { const o = {}; for (const m of list) if (m[k]) o[m[k]] = (o[m[k]] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const on = SO?.onlineList?.() || [];
  return `<div class="card" style="display:grid;gap:4px"><b>통계</b>
    <div class="mem"><span>지금 접속</span><span class="num">${on.length}명</span><span></span>
      <span>하루 안 / 7일 안 접속</span><span class="num">${act(86400000)} / ${act(7 * 86400000)}명</span><span class="dim2">전체 ${list.length}</span>
      <span>평균 재산 (가운데)</span><span class="num">${won(avg('worth'))}</span><span class="dim2">${won(med('worth'))}</span>
      <span>평균 최고 레벨</span><span class="num">Lv${avg('top')}</span><span></span>
      <span>평균 게임 날짜</span><span class="num">${avg('day')}일</span><span></span></div>
    <div class="dim2">재산 순: ${top.map(m => `${esc(m.name)} ${won(m.worth || 0)}`).join(' · ') || '-'}</div>
    <div class="dim2">머무는 도시: ${cnt('city').slice(0, 5).map(([c, n]) => `${esc(CITIES[c]?.name || c)} ${n}`).join(' · ') || '-'}</div>
    <div class="dim2">상단 등급: ${cnt('grade').map(([g, n]) => `${esc(g)} ${n}`).join(' · ') || '-'}</div></div>`;
}
async function adminMute(uid, hours) {
  await run(async () => {
    await fb.updateDoc(worldRef(), { [`muted.${uid}`]: hours ? Date.now() + hours * 3600000 : null });
    await loadWorld(); toast(hours ? `${nameOf(uid)}의 대화를 ${hours}시간 막았다.` : `${nameOf(uid)}의 대화 금지를 풀었다.`);
  });
}

// ---------- v0.33 관리자: 기간 이벤트 ----------
export const EVENT_KINDS = { exp: ['경험치', 2], gold: ['전투 돈', 1.5], drop: ['장비 드롭', 2], trade: ['장사 이익', 1.3] };
async function adminEvent(stop) {
  if (stop) { await run(async () => { await fb.updateDoc(worldRef(), { event: null }); await loadWorld(); toast('이벤트를 끝냈다.'); }); return; }
  const on = Object.keys(EVENT_KINDS).filter(k => form['ev_' + k] === '1'), days = +(form.evd || 3);
  if (!on.length) { toast('켤 배율을 하나 이상 고르세요.'); return; }
  const name = (form.evn || '').trim().slice(0, 30) || on.map(k => `${EVENT_KINDS[k][0]} ${EVENT_KINDS[k][1]}배`).join(' · ');
  const ev = { name, until: dayEnd(Date.now() + days * DAY), at: Date.now() };
  for (const k of on) ev[k] = EVENT_KINDS[k][1];
  const ok = await modal(`<h3>기간 이벤트</h3><p>「${esc(name)}」<br>${on.map(k => `${EVENT_KINDS[k][0]} ×${EVENT_KINDS[k][1]}`).join(', ')} · 실제 시간 ${days}일 (${endLabel(dayEnd(Date.now() + days * DAY))} 끝)</p>`, [{ label: '취소', value: false }, { label: '시작', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => { await fb.updateDoc(worldRef(), { event: ev }); await loadWorld(); toast('이벤트를 시작했다.'); });
}
export const liveEvent = () => { const e = guild?.event && { ...guild.event, until: dayEnd(guild.event.until) }; return e && e.until > Date.now() ? e : null; };
export const muteUntil = () => (user && guild?.muted?.[user.uid]) || 0;

function adminHtml() {
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`;
  const list = [...members].sort((a, b) => (b.at || 0) - (a.at || 0));
  const ev = liveEvent(), sel = (f, opts) => `<select data-f="${f}">${opts.map(([v, t]) => opt(v, t, form[f])).join('')}</select>`;
  const evCard = `<div class="card" style="display:grid;gap:6px"><b>기간 이벤트</b>
      ${ev ? `<div class="row" style="gap:6px"><span class="sp gold">진행 중: 「${esc(ev.name)}」 · ${new Date(ev.until).toLocaleString()}까지</span><button class="sm warn" data-act="on-adm-ev" data-stop="1">끝내기</button></div>` : ''}
      <div class="admform">${Object.entries(EVENT_KINDS).map(([k, [n, x]]) => `<label>${n} ×${x}</label>${sel('ev_' + k, [['', '끔'], ['1', '켬']])}`).join('')}
        <label>기간</label>${sel('evd', [['1', '1일'], ['3', '3일'], ['7', '7일']])}
        <label>이름 (선택)</label><input data-f="evn" maxlength="30" placeholder="예: 추석 맞이 잔치" value="${esc(form.evn || '')}"></div>
      <button class="sm pri" data-act="on-adm-ev">${ev ? '새 이벤트로 바꾸기' : '이벤트 시작'}</button>
      <div class="dim2">모두의 화면 위에 띠로 보인다. 실제 시간 기준.</div></div>`;
  return `<div class="sec">관리 (관리자 전용)</div>
    <div class="card" style="display:grid;gap:6px;border-color:var(--gold2)">
      <b>새 시대 준비 (초기화 날 직전에)</b>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">1. 개국 공신: ${(guild.founders || []).length ? guild.founders.map(f => '🏅 ' + esc(f.name)).join(' · ') : '<span class="dim2">아직 없음</span>'}</span><button class="sm" data-act="on-adm-founders">상위 3 정하기</button></div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">2. 모든 저장 보관: ${guild.archAt ? `${new Date(guild.archAt).toLocaleString()} · ${guild.archN || 0}명${guild.archFail ? ` · 실패 ${guild.archFail}` : ''}` : '<span class="dim2">아직 안 함</span>'}</span><button class="sm" data-act="on-adm-arch">${guild.archAt ? '다시 보관' : '보관하기'}</button></div>
      <div class="dim2">둘 다 끝나면 Claude에게 알려 주세요. 그 뒤 새 시대로 바꿔 올린다.</div>
    </div>${adminStats()}${evCard}
    <div class="card" style="display:grid;gap:6px">
      <b>공지</b>
      <textarea data-f="notice" rows="3" maxlength="300" placeholder="모두에게 보일 공지 (접속하면 한 번 뜨고, 동료 탭 위에 계속 보인다)" style="width:100%;box-sizing:border-box">${esc(form.notice ?? guild.notice?.text ?? '')}</textarea>
      <div class="row" style="gap:6px"><button class="sm pri" data-act="on-adm-notice">공지 올리기</button>${guild.notice ? '<button class="sm" data-act="on-adm-notice" data-clear="1">공지 내리기</button>' : ''}</div>
    </div>
    <div class="card" style="display:grid;gap:6px">
      <b>운영 선물</b>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <select data-f="gto">${opt('all', '모두', form.gto)}${members.map(m => opt(m.uid, m.name, form.gto)).join('')}</select>
        <select data-f="gkind">${opt('gold', '돈', form.gkind)}${Object.entries(MATS).map(([k, x]) => opt('mat:' + k, `${x.icon} ${x.name}`, form.gkind)).join('')}${Object.entries(BOX).map(([k, x]) => opt('box:' + k, x.name, form.gkind)).join('')}</select>
        <input data-f="gn" type="number" min="1" value="${esc(form.gn || '')}" placeholder="수량" style="width:90px">
        <button class="sm pri" data-act="on-adm-gift">보내기</button>
      </div>
      <div class="dim2">받는 사람은 동료 탭의 「받은 선물」에서 받는다. 보낸 사람은 '운영자'로 보인다.</div>
    </div>
    <div class="card" style="display:grid;gap:6px">
      <b>시즌</b>
      ${seasonActive() ? `<div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">시즌 ${season.n} · ${new Date(season.endAt).toLocaleString()} 끝남</span><button class="sm" data-act="on-adm-season" data-k="week">7일 연장</button><button class="sm warn" data-act="on-adm-season" data-k="end">지금 끝내기</button></div>`
        : '<div class="row" style="gap:6px"><span class="sp dim2">진행 중인 시즌 없음</span><button class="sm pri" data-act="on-season-start">새 시즌 시작</button></div>'}
      <div class="row" style="gap:6px;flex-wrap:wrap">${season ? `<button class="sm warn" data-act="on-adm-sx" data-k="reset">점수만 0으로</button>${season.results ? '<button class="sm" data-act="on-adm-sx" data-k="reopen">끝난 시즌 되돌리기</button>' : ''}<button class="sm warn" data-act="on-adm-sx" data-k="del">시즌 삭제</button>` : ''}<button class="sm" data-act="on-adm-shist">지난 시즌 보기</button></div>
      <b>레이드</b>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">${raid ? `${esc(ENEMIES[raid.eid].name)} Lv${raid.lv} · 체력 ${Math.round(Math.max(0, raid.hp)).toLocaleString()}/${raid.maxHp.toLocaleString()}` : '없음'}</span><button class="sm" data-act="on-adm-raid">체력 초기화</button></div>
      <div class="row" style="gap:4px;flex-wrap:wrap">${RAID_BOSSES.map(e => `<button class="sm" data-act="on-adm-raid" data-e="${e}">${esc(ENEMIES[e].name)}</button>`).join('')}</div>
      <b>협동방</b>
      <div class="row" style="gap:6px"><span class="sp dim2">열린 방 ${Object.keys(openRooms || {}).length}개</span><button class="sm" data-act="on-adm-rooms">모두 닫기</button></div>
    </div>

    <div class="card" style="display:grid;gap:4px">
      <b>동료 ${members.length}명</b>
      ${list.map(m => `<div style="border-top:1px solid var(--line);padding:5px 0;display:grid;gap:4px">
        <div class="row" style="gap:6px;align-items:center">${crestHtml(m.crest)}<span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${esc(m.acct || '')} · ${ago(m.at)} · ${esc((m.uid || '').slice(0, 6))}</span></span></div>
        <div class="row" style="gap:4px;flex-wrap:wrap"><button class="sm" data-act="on-adm-view" data-uid="${esc(m.uid)}">기록 보기</button><button class="sm" data-act="on-adm-drop" data-uid="${esc(m.uid)}">순위 정보 지우기</button><button class="sm pri" data-act="on-adm-edit" data-uid="${esc(m.uid)}">기록 고치기</button><button class="sm" data-act="on-adm-bk" data-uid="${esc(m.uid)}">백업</button>${guild.muted?.[m.uid] > Date.now() ? `<button class="sm" data-act="on-adm-mute" data-uid="${esc(m.uid)}" data-h="0">대화 금지 풀기</button>` : `<button class="sm" data-act="on-adm-mute" data-uid="${esc(m.uid)}" data-h="1">대화 1시간 금지</button><button class="sm" data-act="on-adm-mute" data-uid="${esc(m.uid)}" data-h="24">하루 금지</button>`}<button class="sm warn" data-act="on-adm-reset" data-uid="${esc(m.uid)}">기록 초기화</button>${m.uid === user.uid ? '' : `<button class="sm warn" data-act="on-adm-ban" data-uid="${esc(m.uid)}">내보내기</button>`}</div></div>`).join('')}
      ${(guild.banned || []).length ? `<b style="margin-top:6px">내보낸 계정</b>${guild.banned.map(u => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${esc(guild.bannedName?.[u] || u.slice(0, 6))}</span><button class="sm" data-act="on-adm-view" data-uid="${esc(u)}">기록 보기</button><button class="sm" data-act="on-adm-unban" data-uid="${esc(u)}">다시 허용</button></div>`).join('')}` : ''}
    </div>`;
}

export async function refresh(render = true) {
  if (!user || !db) return;
  try {
    await loadWorld();
    if (!isBanned()) {
      const read = async () => (await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'members'))).docs.map(d => d.data()).filter(m => m?.uid);
      members = await read();
      // 내 정보가 아직 없으면 지금 올리고 다시 읽는다
      if (!members.some(m => m.uid === user.uid)) {
        const main = ctx.getS() || E.load();
        if (main?.owner === user.uid) { await pushProfile(main); members = await read(); }
      }
      const gs = await fb.getDocs(fb.query(fb.collection(db, 'guilds', WORLD, 'gifts'), fb.where('to', '==', user.uid)));
      gifts = gs.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at);
      await loadRaid();
      await loadGoal().catch(() => {});
      await loadSiege().catch(() => {});
      await UN.load().catch(() => {}); UN.checkAsk().catch(() => {});
      applyAdm();
      await loadSeason();
      try { watchRooms(); } catch (e) { /* */ }
      startSocial();
    } else { members = []; gifts = []; SO?.stop(); }
    lastErr = '';
  } catch (e) { lastErr = '동료 정보 읽기 실패: ' + errText(e); }
  if (render) ctx.render();
}

// ---------- 실시간 소통·인장 ----------
async function startSocial() {
  try {
    SO ??= await import('./social.js');
    if (SO.started()) return;
    SO.start({
      fb, rtdb: getRtdb(), uid: user.uid, ctx: { ...ctx, badge: navBadge }, crestHtml,
      me: () => { const S = ctx.getS(); return S ? { name: S.player.name, crest: crestOf(S), city: S.player.city, lv: Math.round(Math.max(...S.units.map(u => u.lv))) } : null; },
      joinRoom: id => joinRoom(id), roomId: () => roomId, isAdmin: () => isAdmin(), muteUntil: () => muteUntil(),
      onTokens: (n, why, kind) => { const S = ctx.getS(); if (S && addTokens(S, n, kind)) { E.save(S); toast(`인장 +${n} · ${why}`, 3500); } },
    });
    listenPvp();
    ctx.render();
  } catch (e) { /* 대화 없이도 나머지는 된다 */ }
}
function navBadge() {
  const b = document.querySelector('.nav [data-t=friends]'); if (!b) return;
  if (chatBadge() && !b.querySelector('.dot')) b.insertAdjacentHTML('beforeend', '<em class="dot"></em>');
}
export const chatBadge = () => (SO?.badge?.() || 0) + UN.badge();
export const news = t => SO?.news(t);
export const leaveTalk = () => SO?.leaveView?.();
const today_ = () => new Date(Date.now() + KST).toISOString().slice(0, 10);
// 인장(印): 함께할 때만 얻는 표. 하루 상한이 있는 것(지원군 감사 5, 선물 1)
const TOKEN_CAP = { lend: 6, gift: 1 };
export function addTokens(S, n, kind) {
  const P = S.player, d = (S.online ??= {}).tokDay ??= { d: '', n: {} };
  if (d.d !== today_()) { d.d = today_(); d.n = {}; }
  if (kind && TOKEN_CAP[kind] != null) { if ((d.n[kind] || 0) >= TOKEN_CAP[kind]) return false; d.n[kind] = (d.n[kind] || 0) + n; }
  P.tokens = (P.tokens || 0) + n;
  return true;
}
export const TOKEN_SHOP = [
  { k: 'spirit', name: '영석 3개', cost: 3, give: S => { S.player.mats.spirit = (S.player.mats.spirit || 0) + 3; } },
  { k: 'star', name: '천외운철 1개', cost: 8, give: S => { S.player.mats.star = (S.player.mats.star || 0) + 1; } },
  { k: 'box2', name: '쇠 상자', cost: 12, box: 2 },
  { k: 'box3', name: '금 상자', cost: 40, box: 3 },
  { k: 'crest', name: '문장 「동맹 테」', cost: 25, once: S => !!S.player.crestUnlock?.tok, give: S => { (S.player.crestUnlock ??= {}).tok = true; } },
];
function tokenShopHtml(S) {
  const t = S.player.tokens || 0;
  return `<div class="sec">인장 상점 · 印 ${t}</div><div class="card" style="display:grid;gap:6px">
    ${TOKEN_SHOP.map(x => { const done = x.once?.(S); return `<div class="row" style="gap:6px;align-items:center"><span class="sp">${esc(x.name)}</span>${done ? '<span class="dim2">가짐</span>' : `<button class="sm ${t >= x.cost ? 'pri' : ''}" data-act="on-tok" data-k="${x.k}" ${t >= x.cost ? '' : 'disabled'}>印 ${x.cost}</button>`}</div>`; }).join('')}
    <div class="dim2">인장은 함께할 때만 얻는다: 협동 승리(둘 이상, 사람이 많을수록 더), 레이드 보상, 내 지원군을 빌려 간 동료의 감사(하루 3번), 하루 첫 선물.</div></div>`;
}
async function buyToken(k) {
  const S = ctx.getS(), x = TOKEN_SHOP.find(y => y.k === k);
  if (!S || !x || x.once?.(S) || (S.player.tokens || 0) < x.cost) return;
  S.player.tokens -= x.cost;
  const out = {};
  if (x.box) E.openBox(S, x.box, out, { ilv: Math.max(...S.units.map(u => u.lv)), src: '인장 상점' }); else x.give(S);
  E.save(S); ctx.render();
  if (out.items?.length) modal(`<h3>${esc(x.name)}</h3>${itemsHtml(out.items)}`); else toast(`${x.name}을(를) 받았다.`);
}

async function run(fn) {
  if (busy) return;
  busy = true; ctx.render();
  try { await fn(); } catch (e) { toast(e?.code ? errText(e) : (e?.message || '실패')); }
  busy = false; ctx.render();
}

// ---------- 선물 ----------
const GIFT_GOLD = [1000, 10000, 100000];
export async function sendGift(to) {
  const S = ctx.getS(), m = members.find(x => x.uid === to);
  if (!S || !m || !guild) return;
  const goods = Object.entries(S.player.cargo).filter(([, x]) => x.q > 0);
  const mats = Object.entries(S.player.mats || {}).filter(([, n]) => n > 0);
  const btn = (kind, key, n, label) => `<button class="sm" data-gift="${kind}|${key}|${n}">${label}</button>`;
  const html = `<h3>${esc(m.name)}에게 선물</h3>
    <div class="sec">돈</div><div class="row" style="gap:6px;flex-wrap:wrap">${GIFT_GOLD.map(n => S.player.gold >= n ? btn('gold', 'gold', n, won(n)) : '').join('') || '<span class="dim2">돈이 모자란다</span>'}</div>
    <div class="sec">재료</div><div class="row" style="gap:6px;flex-wrap:wrap">${mats.map(([k, n]) => btn('mat', k, Math.min(n, k === 'spirit' || k === 'star' ? 1 : 10), `${MATS[k].icon} ${MATS[k].name} ${Math.min(n, k === 'spirit' || k === 'star' ? 1 : 10)}`)).join('') || '<span class="dim2">없음</span>'}</div>
    <div class="sec">수레의 물건</div><div class="row" style="gap:6px;flex-wrap:wrap">${goods.map(([g, x]) => btn('good', g, Math.min(x.q, 10), `${esc(GOODS[g].name)} ${Math.min(x.q, 10)}`)).join('') || '<span class="dim2">없음</span>'}</div>`;
  let chosen = null;
  const pick = e => { const b = e.target.closest('[data-gift]'); if (b) { chosen = b.dataset.gift; $('#modal .btns button')?.click(); } };
  document.addEventListener('click', pick, true);
  await modal(html, [{ label: '닫기', value: false }]);
  document.removeEventListener('click', pick, true);
  if (!chosen) return;
  const [kind, key, nStr] = chosen.split('|'), n = +nStr;
  // 먼저 내 것에서 빼고, 못 보내면 되돌린다
  const take = sign => {
    if (kind === 'gold') S.player.gold -= sign * n;
    else if (kind === 'mat') S.player.mats[key] = (S.player.mats[key] || 0) - sign * n;
    else { const it = S.player.cargo[key] || (S.player.cargo[key] = { q: 0, cost: 0 }); it.q -= sign * n; if (it.here) it.here.q = Math.max(0, Math.min(it.here.q, it.q)); if (it.q <= 0) delete S.player.cargo[key]; }
  };
  const have = kind === 'gold' ? S.player.gold : kind === 'mat' ? (S.player.mats[key] || 0) : (S.player.cargo[key]?.q || 0);
  if (have < n) { toast('가진 것이 모자란다.'); return; }
  const cost = kind === 'good' ? (S.player.cargo[key]?.cost || GOODS[key].base) : 0;
  take(1); E.save(S);
  await run(async () => {
    try {
      await fb.addDoc(fb.collection(db, 'guilds', WORLD, 'gifts'), { from: user.uid, fromName: S.player.name, to, kind, key, n, cost, at: Date.now() });
      toast(`${m.name}에게 ${giftText({ kind, key, n })}을(를) 보냈다.`);
      if (addTokens(S, 1, 'gift')) { E.save(S); toast('하루 첫 선물 · 인장 +1', 2500); }
    } catch (e) { take(-1); E.save(S); throw e; }
  });
}
export const giftText = g => g.kind === 'gold' ? won(g.n) : g.kind === 'mat' ? `${MATS[g.key]?.name || g.key} ${g.n}개` : g.kind === 'box' ? `${BOX[g.key]?.name || '상자'} ${g.n}개` : g.kind === 'item' ? `장비 「${g.key}」` : `${GOODS[g.key]?.name || g.key} ${g.n}개`;
const giftItemOf = g => { try { const it = JSON.parse(g.item || 'null'); return it && typeof it === 'object' && ['w', 'h', 'a', 'r'].includes(it.slot) ? it : null; } catch (e) { return null; } };
// 가방의 장비를 동료에게 (v0.18)
export async function giftItem(id) {
  const S = ctx.getS();
  if (!S || !user || !guild) { toast('로그인하면 동료에게 장비를 보낼 수 있다.'); return; }
  const it = S.player.bag.find(x => x.id === id);
  if (!it || it.lock) return;
  const others = members.filter(m => m.uid !== user.uid);
  if (!others.length) { toast('보낼 동료가 없다.'); return; }
  const to = await modal(`<h3>장비 선물</h3><p>「${esc(itemName(it) || '')}」을(를) 누구에게 보낼까?</p>`, [...others.slice(0, 12).map(m => ({ label: m.name, value: m.uid })), { label: '그만두기', value: null }]);
  if (!to) return;
  const i = S.player.bag.indexOf(it); if (i < 0) return;
  S.player.bag.splice(i, 1); E.save(S);
  await run(async () => {
    try {
      await fb.addDoc(fb.collection(db, 'guilds', WORLD, 'gifts'), { from: user.uid, fromName: S.player.name, to, kind: 'item', key: itemName(it) || '장비', n: 1, cost: 0, item: JSON.stringify(it), at: Date.now() });
      toast(`${nameOf(to)}에게 「${itemName(it)}」을(를) 보냈다.`);
    } catch (e) { S.player.bag.push(it); E.save(S); throw e; }
  });
}

export async function claimGift(id) {
  const S = ctx.getS(), g = gifts.find(x => x.id === id);
  if (!S || !g) return;
  if (g.kind === 'item') {
    if (!giftItemOf(g)) { toast('알 수 없는 장비다.'); return; }
    if (S.player.bag.length >= BAG_MAX) { toast('장비 가방이 가득 찼다. 정리하고 다시 받자.'); return; }
  }
  if (g.kind === 'good') {
    if (!GOODS[g.key]) { toast('알 수 없는 물건이다.'); return; }
    if (E.cargoCount(S) + g.n > E.cartCap(S)) { toast('수레에 자리가 없다. 물건을 팔고 다시 받자.'); return; }
  }
  await run(async () => {
    await fb.deleteDoc(fb.doc(db, 'guilds', WORLD, 'gifts', id));   // 먼저 지워서 두 번 받지 않게
    if (g.kind === 'gold') S.player.gold += g.n;
    else if (g.kind === 'mat') { const k = g.key === 'hide' ? 'iron' : g.key; S.player.mats[k] = (S.player.mats[k] || 0) + g.n; }
    else if (g.kind === 'item') { const it = giftItemOf(g); delete it.lock; it.id = Math.random().toString(36).slice(2, 10); S.player.bag.push(it); }
    else if (g.kind === 'box') { const out = {}; for (let k = 0; k < Math.min(5, g.n); k++) E.openBox(S, +g.key || 1, out, { src: `${g.fromName}의 선물` }); setTimeout(() => modal(`<h3>상자를 열었다</h3>${itemsHtml(out.items)}`), 300); }
    else { const it = S.player.cargo[g.key] || (S.player.cargo[g.key] = { q: 0, cost: 0 }); it.cost = Math.round((it.cost * it.q + (g.cost || GOODS[g.key].base) * g.n) / (it.q + g.n)); it.q += g.n; }
    gifts = gifts.filter(x => x.id !== id);
    E.save(S);
    toast(`${g.fromName}의 선물 ${giftText(g)}을(를) 받았다.`);
  });
}
export const giftCount = () => gifts.length;

// ---------- 3단계: 시즌 = 기간 경쟁 (v0.19) ----------
// 관리자가 실제 시간 1·2·4주짜리 시즌을 연다. 따로 기록을 만들지 않고, 지금 기록으로 시즌 동안 쌓은 점수를 겨룬다.
// 점수 = 장사 이익 + 보스·도전·협동·레이드 기여. 모두 그때의 '하루 기대 수입'(주인공 레벨 기준)으로 나눠 세므로 큰 상단도 새 상단도 비슷한 출발선.
// 시즌 동안 동료들이 어느 도시에서 무엇을 팔고 샀는지(흐름)가 모두의 시세에 반영된다.
const FLOW_HALF = 6 * 3600 * 1000;      // 동료 거래의 영향은 실제 시간 6시간마다 절반으로
const SEASON_REAL = { 7: '1주', 14: '2주', 28: '4주' };
const SEASON_PRIZE = [100000, 50000, 30000], SEASON_JOIN = 10000;
export const SEASON_PTS = { boss: 3, den: 2, tower: 1, weekly: 2, mythic: 6, coop: 4, raid: 8, quest: 1 };   // 하루 기대 수입 몇 배인가
let season = null;       // { sid, n, startAt, endAt, results, claimed, v }
let flows = [];          // 동료들의 흐름·점수 문서
let myFlow = { f: {}, feed: [] };
let flowTimer = null;
const seasonRef = sid => fb.doc(db, 'guilds', WORLD, 'season', sid);
const flowRef = (sid, uid) => fb.doc(db, 'guilds', WORLD, 'season', sid, 'flow', uid);
const decay = (v, t) => v * Math.pow(0.5, (Date.now() - t) / FLOW_HALF);
const seasonActive = () => !!(season && !season.results && Date.now() < season.endAt && Date.now() >= (season.startAt || 0));
// 하루 기대 수입: 출석 도장과 같은 눈금 (Lv1 560냥 … 옛레벨 100 6,500냥)
const norm = s => 500 + toOldLv(s.units.find(E.isHero)?.lv || 1) * 60;
// 지금 기록의 시즌 점수 (이 시즌 것이 아니면 0에서 새로)
function run_(s) {
  if (!season) return null;
  const ep = season.ep || 0;   // 관리자가 점수를 초기화하면 ep가 오른다
  if (s.seasonRun?.sid !== season.sid || (s.seasonRun.ep || 0) !== ep) s.seasonRun = { sid: season.sid, n: season.n, ep, pts: 0, trade: 0, deeds: 0 };
  return s.seasonRun;
}
export function seasonAdd(s, kind, units) {   // 다른 모듈에서도 부른다
  if (!s || !seasonActive() || !user) return;
  const R = run_(s); if (!R) return;
  const v = units ?? SEASON_PTS[kind] ?? 0;
  R.pts = Math.round((R.pts + v) * 100) / 100;
  if (kind === 'trade') R.trade = Math.round((R.trade + v) * 100) / 100; else R.deeds = Math.round((R.deeds + v) * 100) / 100;
}
const ptsText = v => Math.round(v * 10).toLocaleString();   // 화면에는 ×10 정수로

async function loadSeason() {
  if (!guild) { season = null; flows = []; return; }
  const all = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season'));
  const list = all.docs.map(d => ({ sid: d.id, ...d.data() })).sort((a, b) => b.startAt - a.startAt);
  season = list[0] || null;
  if (!season) { flows = []; return; }
  if (!season.results && season.endAt) season.endAt = dayEnd(season.endAt);   // 예전 시즌도 마지막 날 23:59(한국)에 맞춘다
  const fs = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season', season.sid, 'flow'));
  flows = fs.docs.map(d => ({ uid: d.id, ...d.data() }));
  const mine = flows.find(x => x.uid === user.uid);
  if (mine) myFlow = { f: { ...(mine.f || {}), ...pendingFlow(myFlow.f, mine.f) }, feed: mine.feed || [] };
  // 옛 방식(따로 기록) 시즌이 진행 중이면 지금 재산 순위로 바로 결산한다
  if (!season.results && season.v !== 2) {
    const results = flows.map(F => ({ uid: F.uid, name: F.name, worth: F.final?.worth ?? F.worth ?? 0, final: true })).sort((a, b) => b.worth - a.worth);
    try { await fb.updateDoc(seasonRef(season.sid), { results, endAt: Math.min(season.endAt, Date.now()) }); season.results = results; } catch (e) { /* */ }
  }
  // 시간이 끝났으면 결과를 적어 둔다 (누가 먼저 보든 한 번)
  if (!season.results && Date.now() >= season.endAt) {
    const results = standings().map(x => ({ uid: x.uid, name: x.name, pts: x.pts }));
    try { await fb.updateDoc(seasonRef(season.sid), { results }); season.results = results; } catch (e) { /* */ }
  }
  startFlowTimer();
}
// 아직 못 올린 내 흐름은 서버 값보다 앞선다
function pendingFlow(local, server = {}) { const o = {}; for (const [k, x] of Object.entries(local)) if (!server[k] || x.t > server[k].t) o[k] = x; return o; }
function startFlowTimer() {
  clearInterval(flowTimer);
  flowTimer = setInterval(async () => {
    if (!user || !guild || !seasonActive() || document.hidden) return;
    try {
      const fs = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season', season.sid, 'flow'));
      flows = fs.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch (e) { /* */ }
  }, 120000);
}
// 시세에 더할 동료들의 흐름 (나는 빼고) — 시즌 동안 모두에게
E.HOOK.flow = (s, c, g) => {
  if (!seasonActive()) return 0;
  let v = 0; const k = c + '|' + g;
  for (const F of flows) if (F.uid !== user?.uid && F.f?.[k]) v += decay(F.f[k].v, F.f[k].t);
  return Math.round(v);
};
E.HOOK.trade = (s, c, g, q) => {
  if (!seasonActive() || !user) return;
  const k = c + '|' + g, x = myFlow.f[k];
  myFlow.f[k] = { v: Math.round((x ? decay(x.v, x.t) : 0) + q), t: Date.now() };
  if (Math.abs(q) >= 30) {
    myFlow.feed = [{ t: Date.now(), text: `${s.player.name}: ${CITIES[c].name}에서 ${GOODS[g].name} ${Math.abs(q)}개 ${q > 0 ? '팔았다' : '샀다'}` }, ...(myFlow.feed || [])].slice(0, 8);
  }
};
E.HOOK.profit = (s, profit) => { if (profit > 0) seasonAdd(s, 'trade', profit / norm(s)); };
// 전투로 얻는 시즌 점수
E.BATTLE_HOOKS.push((s, ctx, win) => {
  if (!win || !ctx) return;
  const k = ctx.kind === 'boss' ? (UNITS[HUNTS[ctx.hunt]?.boss] ? 'boss' : 'den') : { mythic: 'mythic', weekly: 'weekly' }[ctx.kind];
  if (k) seasonAdd(s, k);
  if (ctx.kind === 'tower' && s.tower?.cur && s.tower.cur % 10 === 0) seasonAdd(s, 'tower');
});
// 자동 소식판: 큰일만 (명품, 보스·신화, 탑 10층마다)
E.BATTLE_HOOKS.push((s, ctx, win, out) => {
  if (!win || !SO) return;
  const uq = (out?.items || []).find(it => it.uq);
  if (uq) return news(`명품 「${itemName(uq)}」을(를) 얻었다!`);
  if (ctx?.kind === 'mythic') return news(`신화 보스 ${ENEMIES[ctx.mythic]?.name || ''}를 쓰러뜨렸다!`);
  if (ctx?.kind === 'boss' && HUNTS[ctx.hunt]) return news(`${HUNTS[ctx.hunt].name}의 ${ENEMIES[HUNTS[ctx.hunt].boss]?.name || '보스'}를 쓰러뜨렸다.`);
  if (ctx?.kind === 'tower' && s.tower?.cur && s.tower.cur % 10 === 0 && s.tower.cur >= s.tower.best) news(`시련의 탑 ${s.tower.cur}층에 올랐다.`);
});
async function pushFlow(s) {
  if (!guild || !seasonActive()) return;
  for (const [k, x] of Object.entries(myFlow.f)) if (Math.abs(decay(x.v, x.t)) < 1) delete myFlow.f[k];
  const R = run_(s);
  await fb.setDoc(flowRef(season.sid, user.uid), { ep: season.ep || 0, name: s.player.name, pts: R?.pts || 0, trade: R?.trade || 0, deeds: R?.deeds || 0, f: myFlow.f, feed: myFlow.feed || [], at: Date.now() });
}
function standings() {
  const S = ctx.getS();
  const ep = season?.ep || 0, mineOk = S?.seasonRun?.sid === season?.sid && (S.seasonRun.ep || 0) === ep;
  return flows.filter(F => (F.ep || 0) === ep).map(F => ({ uid: F.uid, name: F.name, pts: F.uid === user?.uid && mineOk ? Math.max(F.pts || 0, S.seasonRun.pts) : (F.pts || 0), at: F.at }))
    .concat(S && user && seasonActive() && !flows.some(F => F.uid === user.uid && (F.ep || 0) === ep) ? [{ uid: user.uid, name: S.player.name, pts: mineOk ? S.seasonRun.pts : 0 }] : [])
    .sort((a, b) => b.pts - a.pts);
}
export async function startSeason() {
  if (!guild || !isAdmin()) return;
  if (seasonActive()) { toast('이미 진행 중인 시즌이 있다.'); return; }
  let chosen = null;
  const pick = e => { const b = e.target.closest('[data-weeks]'); if (b) { chosen = +b.dataset.weeks; $('#modal .btns button')?.click(); } };
  document.addEventListener('click', pick, true);
  await modal(`<h3>새 시즌 시작</h3><p>각자 지금 기록 그대로, 시즌 동안 쌓은 점수(장사 이익·보스·도전·협동·레이드)로 겨룬다. 점수는 레벨에 맞춰 보정된다. 시즌 동안 서로의 거래가 모두의 시세를 움직인다.</p>
    <p class="dim2">기간(실제 시간): 마지막 날 23:59(한국 시간)에 마감된다. 끝나면 순위가 확정되고 상금·상자를 받는다.</p>
    <div class="row" style="gap:6px">${Object.entries(SEASON_REAL).map(([d, n]) => `<button class="sm" data-weeks="${d}">${n}</button>`).join('')}</div>`, [{ label: '취소', value: false }]);
  document.removeEventListener('click', pick, true);
  if (!chosen) return;
  await run(async () => {
    const n = (season?.n || 0) + 1, sid = 's' + Date.now().toString(36);
    await fb.setDoc(seasonRef(sid), { n, v: 2, startAt: Date.now(), endAt: dayEnd(Date.now() + chosen * DAY), by: user.uid, byName: ctx.getS()?.player.name || '', results: null, claimed: {} });
    myFlow = { f: {}, feed: [] };
    await loadSeason();
    toast(`시즌 ${n}이 시작됐다. 모두 지금 기록 그대로 점수를 쌓는다.`, 4000);
  });
}
export async function claimSeason() {
  const S = ctx.getS();
  if (!S || !season?.results || season.claimed?.[user.uid]) return;
  const i = season.results.findIndex(r => r.uid === user.uid);
  if (i < 0) return;
  const prize = SEASON_PRIZE[i] ?? SEASON_JOIN;
  await run(async () => {
    await fb.updateDoc(seasonRef(season.sid), { [`claimed.${user.uid}`]: true });
    season.claimed = { ...(season.claimed || {}), [user.uid]: true };
    S.player.gold += prize;
    (S.player.seasonMedals ??= []).push({ n: season.n, rank: i + 1, of: season.results.length });
    const out = {}; E.openBox(S, i < 3 ? 3 : 2, out, { src: '시즌 상자' });
    E.save(S);
    modal(`<h3>시즌 ${season.n} ${i + 1}위</h3><p>상금 ${won(prize)}과 메달을 받았다.</p>${itemsHtml(out.items)}`);
  });
}
export const seasonBadge = () => seasonActive() ? `시즌 ${season.n}` : '';
function seasonHtml(S) {
  const left = season ? season.endAt - Date.now() : 0;
  const dleft = left > 0 ? (left > 86400000 ? `${Math.ceil(left / 86400000)}일` : `${Math.ceil(left / 3600000)}시간`) : '';
  const st = season ? (season.results && season.v === 2 ? season.results : season.results ? season.results.map(r => ({ ...r, pts: null })) : standings()) : [];
  const feed = flows.flatMap(F => F.uid === user.uid ? [] : (F.feed || [])).sort((a, b) => b.t - a.t).slice(0, 6);
  const mine = S?.seasonRun?.sid === season?.sid ? S.seasonRun : null;
  let body;
  if (!season || (season.results && season.claimed?.[user.uid]) || (season.results && !season.results.some(r => r.uid === user.uid))) {
    body = `${season?.results ? `<div class="dim2">지난 시즌 ${season.n}: ${season.results.slice(0, 3).map((r, i) => `${i + 1}위 ${esc(r.name)}`).join(' · ')}</div>` : ''}
      <p style="margin:0">관리자가 시즌을 열면, 지금 기록 그대로 그 기간 동안 쌓은 점수로 겨룬다.</p>
      ${isAdmin() ? '<button class="pri" data-act="on-season-start">새 시즌 시작 (관리자)</button>' : ''}`;
  } else if (season.results) {
    const i = season.results.findIndex(r => r.uid === user.uid);
    body = `<div><b>시즌 ${season.n} 끝!</b> 내 순위 ${i + 1}위 / ${season.results.length}명</div>
      <button class="pri" data-act="on-season-claim">상금 ${won(SEASON_PRIZE[i] ?? SEASON_JOIN)}·${i < 3 ? '금' : '쇠'} 상자 받기</button>`;
  } else {
    body = `<div class="row" style="align-items:center"><b class="sp">시즌 ${season.n} 진행 중</b><span class="dim2">${dleft} 남음 · ${endLabel(season.endAt)} 끝</span></div>
      <div>내 점수 <b class="gold">${ptsText(mine?.pts || 0)}</b> <span class="dim2">장사 ${ptsText(mine?.trade || 0)} · 활약 ${ptsText(mine?.deeds || 0)}</span></div>`;
  }
  return `<div class="sec">시즌</div>
    <div class="card" style="display:grid;gap:6px">${body}
      ${st.length ? `<div style="display:grid;gap:2px">${st.map((r, i) => `<div class="row" style="align-items:center"><span class="sp">${i + 1}. ${memberCrest(r.uid)} ${esc(r.name)}</span><span class="num">${r.pts != null ? ptsText(r.pts) + '점' : r.worth != null ? won(r.worth) : ''}</span></div>`).join('')}</div>` : ''}
      ${feed.length ? `<div class="dim2">동료 거래 소식</div>${feed.map(x => `<div class="dim2">· ${esc(x.text)}</div>`).join('')}` : ''}
      <div class="dim2">점수: 장사 이익 + 보스·산채·탑 10층·주간 강적·신화·협동·레이드. 모두 주인공 레벨의 하루 기대 수입으로 나눠 센다. 1·2·3위 ${SEASON_PRIZE.map(won).join('·')}+금 상자, 참가 ${won(SEASON_JOIN)}+쇠 상자.</div>
    </div>`;
}

// ---------- 4단계: 실시간 협동 전투 (Realtime Database) ----------
// 방장 폰이 전투를 계산하고, 사건과 체력을 rooms/{모임}/{방}/frames로 보낸다. 다른 사람은 같은 화면을 재생하고 자기 용병 필살기만 누른다.
const COOP_FULL = 3;   // 협동: 하루 온전한 보상 횟수
const COOP_BONUS = { 1: 1, 2: 1.5, 3: 1.75, 4: 2 };
// mult = 보상 배수, fit = 보스 세기 (v0.20: 같은 레벨 보스는 재생 때문에 여덟이 붙어도 못 이겼다 → 보스마다 맞춤)
const DIFF = { 1: { name: '보통', mult: 1, fit: 0.7 }, 2: { name: '어려움', mult: 1.4, fit: 1.0 }, 3: { name: '지옥', mult: 2, fit: 1.15 } };
// 둘이 여덟 명으로 싸울 때 이길 확률이 반쯤 되는 세기 (Lv22·60 모의전 평균)
const COOP_FIT = { heukryong: 0.36, daidara: 0.4, den_nanhai: 0.7, garuda: 0.57, den_macau: 0.8, eungryong: 0.5 };
// 함께 사냥 (v0.21): 출전 용병 수만큼(난이도마다 하나씩 더, 여섯까지) 사냥터 무리가 나온다. 이기면 각자 내 용병이 경험치를 크게 받는다
const HUNT_DIFF = { 1: { more: 0, mult: 1 }, 2: { more: 1, mult: 1.3 }, 3: { more: 2, mult: 1.7 } };
const HUNT_EXP = 1.5;
function coopHuntFoes(hid, nAllies, lv, diff) {
  const H = HUNTS[hid], D = HUNT_DIFF[diff] || HUNT_DIFF[1];
  const mult = D.mult * Math.max(0.55, Math.min(1.05, 1 - 0.006 * (lv - 30)));
  const list = Array.from({ length: Math.min(6, Math.max(3, nAllies + D.more)) }, (_, k) => ({ eid: H.foes[k % H.foes.length], lv, mult }));
  if (H.chief) list[0] = { eid: H.chief, lv, mult };
  return list;
}
const famIcon = hid => { const f = ENEMIES[HUNTS[hid].foes[0]]?.fam, r = WEAK_OF[f]; return r ? ` <small class="dim2">약:${ROLE_ICON[r]}</small>` : ''; };
const ROLE_ICON = { grd: '盾', asl: '突', sht: '射', tac: '策', med: '醫' };
let room = null, roomId = null, roomOff = null, roomOpen = false, coopLive = null;
let openRooms = {}, roomsOff = null;
const R = (...p) => fb.dbRef(rtdb, ['rooms', WORLD, ...p].join('/'));
const C = (...p) => fb.dbRef(rtdb, ['coop', WORLD, ...p].join('/'));   // 전투 프레임·입력은 방 목록과 따로 (목록이 가벼워지게)
const clean = o => JSON.parse(JSON.stringify(o));
const getRtdb = () => (rtdb ??= fb.getDatabase(fbApp));
const perHead = n => Math.max(1, Math.min(4, Math.floor(8 / Math.max(1, n))));
// 모임의 열린 방 목록을 지켜본다
function watchRooms() {
  if (!guild || roomsOff) return;
  getRtdb();
  roomsOff = fb.onValue(fb.dbRef(rtdb, 'rooms/' + WORLD), snap => {
    openRooms = snap.val() || {};
    for (const [id, r] of Object.entries(openRooms)) if (!r?.host || Date.now() - (r.at || 0) > 3 * 3600000) delete openRooms[id];
    if (roomId && !openRooms[roomId]) leftRoom('방이 닫혔다.');
    else if (roomId) { room = openRooms[roomId]; if (roomOpen) drawRoom(); maybeStart(); }
    ctx.render();
  }, () => {});
}
function myCoopUnits(S, n) {
  const ids = (S.online?.coop || []).filter(id => S.party.includes(id) || S.units.some(u => u.uid === id));
  let units = ids.map(id => S.units.find(u => u.uid === id)).filter(Boolean);
  if (!units.length) units = E.partyUnits(S);
  return units.slice(0, n);
}
function myUnitsSnap(S, n) { return snapTeam(S, myCoopUnits(S, n), artOf(S)).map(x => ({ ...x, owner: user.uid })); }
export async function openRoom(mode) {
  const S = ctx.getS();
  if (!S || !guild) return;
  await run(async () => {
    getRtdb();
    const ref = fb.dbPush(R());
    roomId = ref.key;
    await fb.dbSet(ref, { host: user.uid, hostName: S.player.name, state: 'lobby', at: Date.now(), foe: { eid: RAID_BOSSES[0], diff: 1, ...(mode === 'siege' ? { mode } : {}) },
      hostCrest: crestOf(S), members: { [user.uid]: { name: S.player.name, crest: crestOf(S), units: myUnitsSnap(S, 4), at: Date.now() } } });
    fb.onDisconnect(ref).remove();
    watchRooms();
  });
  showRoom();
}
export async function joinRoom(id) {
  const S = ctx.getS(), r = openRooms[id];
  if (!S || !r) return;
  if (r.state !== 'lobby') { toast('이미 싸우는 중인 방이다.'); return; }
  const n = Object.keys(r.members || {}).length;
  if (n >= 8) { toast('방이 가득 찼다.'); return; }
  roomId = id;
  await run(async () => {
    const mref = R(id, 'members', user.uid);
    await fb.dbSet(mref, { name: S.player.name, crest: crestOf(S), units: myUnitsSnap(S, 4), at: Date.now() });
    fb.onDisconnect(mref).remove();
  });
  showRoom();
}
function leftRoom(msg) {
  if (msg && roomId) toast(msg);
  room = null; roomId = null; roomOpen = false; coopLive = null;
  if ($('#sheet .coop')) closeSheet();
}
export async function leaveRoom() {
  if (!roomId) return;
  const id = roomId, host = room?.host === user.uid;
  leftRoom();
  try { if (host) { await fb.dbRemove(R(id)); await fb.dbRemove(C(id)); } else await fb.dbRemove(R(id, 'members', user.uid)); } catch (e) { /* */ }
  ctx.render();
}
let roomShown = false;
function showRoom() { roomOpen = true; roomShown = false; room = openRooms[roomId] || room; drawRoom(true); }
function drawRoom(first) {
  const S = ctx.getS();
  if (!room) return;
  const ms = Object.entries(room.members || {}), n = ms.length, per = perHead(n);
  const isHost = room.host === user.uid, D = ENEMIES[room.foe?.eid];
  const lv = coopLevel(room), hunt = room.foe?.mode === 'hunt' && HUNTS[room.foe.hunt] ? room.foe.hunt : null;
  const sgm = room.foe?.mode === 'siege' && siegeFoes(), SF = sgm && SG.fortOf(siege.fort);
  const html = `<div class="coop"><h3>함께 싸우기</h3><p class="dim2">방장 ${esc(room.hostName)} · ${n}/8명 · 한 사람당 ${per}명까지 출전 (모두 합쳐 8명)</p>
    <div class="card" style="display:grid;gap:6px">${ms.map(([uid, m]) => `<div>${crestHtml(m.crest)} <b>${esc(m.name)}</b>${uid === room.host ? ' <span class="tag">방장</span>' : ''}
      <div class="dim2">${(m.units || []).slice(0, per).map(x => `${esc(x.name)} Lv${Math.round(x.lv)}`).join(', ') || '용병 없음'}</div></div>`).join('')}</div>
    <div class="row" style="gap:6px;margin:8px 0"><button class="sm" data-act="on-coop-units">내 출전 용병 고르기</button></div>
    ${inviteRow(room)}
    <div class="sec">상대</div>
    <div class="card" style="display:grid;gap:6px">
      ${isHost ? `<div class="row" style="gap:4px"><button class="sm ${hunt ? '' : 'pri'}" data-act="on-coop-mode" data-m="boss">보스 토벌</button><button class="sm ${hunt ? 'pri' : ''}" data-act="on-coop-mode" data-m="hunt">함께 사냥</button>${siegeFoes() ? `<button class="sm ${sgm ? 'pri' : ''}" data-act="on-coop-mode" data-m="siege">연합전 공성</button>` : ''}</div>` : ''}
      <div><b>${sgm ? `${esc(SF.name)} ${SF.stages[siege.stage].name} 공성` : hunt ? `${esc(HUNTS[hunt].name)} 사냥` : esc(D?.name || '?')}</b> Lv${sgm ? siege.lv : lv}${sgm ? '' : ` · ${DIFF[room.foe?.diff || 1].name}`}${hunt ? ` · 적 ${coopHuntFoes(hunt, Math.min(8, coopAllies(room).length), lv, room.foe?.diff || 1).length}` : ''}</div>
      ${isHost && hunt ? `<div class="row" style="gap:4px;flex-wrap:wrap">${Object.keys(HUNTS).filter(h => !HUNTS[h].field || h === hunt).map(h => `<button class="sm ${hunt === h ? 'pri' : ''}" data-act="on-coop-hunt" data-h="${h}">${esc(HUNTS[h].name)}${famIcon(h)}</button>`).join('')}</div>` : ''}
      ${isHost && !sgm ? `${hunt ? '' : `<div class="row" style="gap:4px;flex-wrap:wrap">${RAID_BOSSES.map(e => `<button class="sm ${room.foe?.eid === e ? 'pri' : ''}" data-act="on-coop-foe" data-e="${e}">${esc(ENEMIES[e].name)}</button>`).join('')}</div>`}
        <div class="row" style="gap:4px">${Object.entries(DIFF).map(([k, d]) => `<button class="sm ${+room.foe?.diff === +k ? 'pri' : ''}" data-act="on-coop-diff" data-d="${k}">${d.name}</button>`).join('')}</div>` : '<div class="dim2">상대는 방장이 고른다.</div>'}
      <div class="dim2">${sgm ? '이번 주 연합전 요새의 지금 단계와 싸운다(레벨은 요새 레벨). 이기든 지든 깎은 만큼 각자 연합전에 보태고, 함께한 인원 보너스(1.5~2배)가 붙는다. 오늘 공성 도전이 남았으면 하나씩 쓰고, 다 썼으면 30%로 보탠다.' : hunt ? `레벨은 출전 용병 평균. 이기면 각자 <b>출전한 내 용병이 경험치를 ${HUNT_EXP}배</b>로 받고, 돈·재료·장비를 나눠 받는다. 적의 「약」 표시 역할을 데려가면 1.3배로 친다.` : '레벨은 출전 용병 평균. 이기면 모두 돈·영석(어려움부터 천외운철)을 받는다.'} 지거나 끊겨도 잃는 것은 없다.</div>
    </div>
    <div class="two" style="margin-top:10px"><button data-act="on-coop-leave">${isHost ? '방 닫기' : '나가기'}</button>${isHost ? `<button class="pri" data-act="on-coop-start" ${n < 1 ? 'disabled' : ''}>싸움 시작</button>` : '<button disabled>방장이 시작하길 기다리는 중…</button>'}</div></div>`;
  if (roomShown && !$('#sheet .coop')) { roomOpen = false; return; }   // 사용자가 닫았으면 다시 띄우지 않는다 (함께 탭의 「내 방 보기」로 다시 연다)
  if (!roomShown || first) { openSheet(html); roomShown = true; } else $('#sheet').innerHTML = html;
}
function inviteRow(r) {
  const list = (SO?.onlineList() || []).filter(o => o.uid !== user.uid && !r.members?.[o.uid]);
  return `<div class="dim2">접속 중인 동료 부르기 · 둘이면 보상 1.5배, 넷이면 2배</div><div class="onrow">${list.map(o => `<button class="onp" data-act="so-inv" data-uid="${esc(o.uid)}">${crestHtml(o.c)}<b>${esc(o.n)}</b><small>초대</small></button>`).join('') || '<span class="dim2">지금 접속한 다른 동료가 없다</span>'}</div>`;
}
const coopAllies = r => { const ms = Object.entries(r.members || {}), per = perHead(ms.length); return ms.flatMap(([, m]) => (m.units || []).slice(0, per)).slice(0, 8); };
const coopLevel = r => { const a = coopAllies(r); return Math.max(1, Math.round(a.reduce((t, x) => t + x.lv, 0) / Math.max(1, a.length))); };
export async function coopUnits() {
  const S = ctx.getS();
  if (!S || !room) return;
  const per = perHead(Object.keys(room.members || {}).length);
  const cur = new Set(S.online?.coop || E.partyUnits(S).map(u => u.uid));
  let pickSet = new Set([...cur].slice(0, per));
  const list = [...S.units].sort((a, b) => E.unitTier(b) - E.unitTier(a) || b.lv - a.lv);
  const draw = () => `<h3>출전 용병 (${per}명까지)</h3><div style="display:grid;gap:4px;max-height:55vh;overflow:auto">${list.map(u => `<button class="sm ${pickSet.has(u.uid) ? 'pri' : ''}" data-cu="${u.uid}">${esc(E.unitName(S, u))} Lv${Math.round(u.lv)}</button>`).join('')}</div>`;
  const tap = e => { const b = e.target.closest('[data-cu]'); if (!b) return; e.stopPropagation(); const id = +b.dataset.cu;
    if (pickSet.has(id)) pickSet.delete(id); else if (pickSet.size < per) pickSet.add(id); else toast(`${per}명까지`);
    $('#modal').querySelector('div[style*="max-height"]').outerHTML = draw().replace(/^<h3>.*?<\/h3>/, ''); };
  document.addEventListener('click', tap, true);
  const ok = await modal(draw(), [{ label: '취소', value: false }, { label: '정하기', cls: 'pri', value: true }]);
  document.removeEventListener('click', tap, true);
  if (!ok || !pickSet.size) return;
  (S.online ??= {}).coop = [...pickSet];
  E.save(S);
  await fb.dbUpdate(R(roomId, 'members', user.uid), { units: myUnitsSnap(S, per), at: Date.now() });
}
export async function coopFoe(eid, diff, mode, hunt) {
  if (!room || room.host !== user.uid) return;
  const H = mode === 'hunt' && !room.foe?.hunt ? Object.keys(HUNTS)[0] : null;
  await fb.dbUpdate(R(roomId, 'foe'), { ...(eid ? { eid } : {}), ...(diff ? { diff: +diff } : {}), ...(mode ? { mode } : {}), ...(hunt ? { hunt } : H ? { hunt: H } : {}) });
}
// 방장: 전투 준비 → setup을 올리고 시작
export async function coopStart() {
  const S = ctx.getS();
  if (!room || room.host !== user.uid || room.state !== 'lobby') return;
  const allies = coopAllies(room).map((x, i) => ({ ...x }));
  const lv = coopLevel(room), d = DIFF[room.foe.diff || 1];
  const lvAdj = Math.max(0.6, Math.min(1.05, 1 - 0.0053 * (lv - 22)));   // 높은 레벨일수록 보스가 더 세게 커서 조금 덜어 준다
  const hunt = room.foe.mode === 'hunt' && HUNTS[room.foe.hunt] ? room.foe.hunt : null;
  const foe = { eid: room.foe.eid, lv, mult: (COOP_FIT[room.foe.eid] || 0.5) * d.fit * lvAdj };
  const sgm = room.foe.mode === 'siege' && siegeFoes();
  const foes = sgm ? sgm : hunt ? coopHuntFoes(hunt, allies.length, lv, room.foe.diff || 1) : [foe];
  const b = createBattle({ ...S, guest: null }, [], foes);
  b.allies = fromSnap(allies, 'a', 'c').map((f, i) => ({ ...f, owner: allies[i].owner, name: allies[i].name }));
  b.big = hunt ? 1 : 1 + PARTY_SCALE * Math.max(0, b.allies.length - 5);
  if (b.big > 1) for (const f of b.enemies) bigUp(f, b.big);
  if (sgm) for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['regen', 'split'].includes(a));
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['flee'].includes(a));
  const plain = f => JSON.parse(JSON.stringify(f));
  await fb.dbRemove(C(roomId)).catch(() => {});
  fb.onDisconnect(C(roomId)).remove();
  await fb.dbUpdate(R(roomId), { state: 'battle', setup: { allies: b.allies.map(plain), enemies: b.enemies.map(plain), lv, diff: room.foe.diff || 1, eid: foe.eid, ...(hunt ? { hunt, foes } : {}), ...(sgm ? { siege: SG.fortOf(siege.fort).name + ' ' + SG.fortOf(siege.fort).stages[siege.stage].name, foes } : {}) } });
  coopLive = { b, foe, hunt, foes, siege: sgm ? SG.fortOf(siege.fort).name + ' ' + SG.fortOf(siege.fort).stages[siege.stage].name : null };
  runCoop(true);
}
// 다른 사람: 방 상태가 battle이 되면 재생 시작
function maybeStart() {
  if (!room || room.state !== 'battle' || coopLive || room.host === user.uid || !room.setup) return;
  const st = room.setup;
  const b = { allies: st.allies.map(f => ({ ...f })), enemies: st.enemies.map(f => ({ ...f })), t: 0, over: null, autoSkill: false, extra: [], big: 1, forms: [], bond: null };
  coopLive = { b, mirror: true };
  runCoop(false);
}
async function runCoop(isHost) {
  const S = ctx.getS(), id = roomId, live = coopLive;
  roomOpen = false; closeSheet();
  const setup = isHost ? null : room.setup;
  const lv = isHost ? coopLevel(room) : setup.lv, diff = isHost ? (room.foe.diff || 1) : setup.diff, eid = isHost ? room.foe.eid : setup.eid;
  const hunt = isHost ? live.hunt : setup.hunt, foes = (isHost ? live.foes : setup.foes) || [{ eid, lv }];
  const sgName = isHost ? live.siege : setup.siege;
  const title = sgName ? `연합전 공성 · ${sgName}` : hunt ? `함께 사냥 · ${HUNTS[hunt].name} (${DIFF[diff].name})` : `함께 싸우기 · ${ENEMIES[eid].name} (${DIFF[diff].name})`;
  const queue = [], offs = [];
  let seq = 0, buf = [], lastSend = 0, gone = false;
  const inputs = [];
  // 접속 상태: 방 멤버 목록에서 빠지면 그 사람 용병은 자동으로
  if (isHost) offs.push(fb.onChildAdded(C(id, 'inputs'), snap => { const v = snap.val(); if (v) { inputs.push(v); fb.dbRemove(snap.ref).catch(() => {}); } }));
  if (!isHost) offs.push(fb.onChildAdded(C(id, 'frames'), snap => { const v = snap.val(); if (v) queue.push(v); }));
  offs.push(fb.onValue(R(id), snap => { if (!snap.exists()) gone = true; else if (isHost) { const m = snap.val().members || {}; for (const f of live.b.allies) if (f.owner && f.owner !== user.uid) f.auto = f.auto || !m[f.owner]; } }));
  const host = isHost ? {
    poll: () => { const out = []; for (const v of inputs.splice(0)) { const f = live.b.allies.find(x => x.id === v.fid); if (!f || f.owner !== v.uid) continue; if (v.auto != null) { for (const g of live.b.allies) if (g.owner === v.uid) g.auto = !!v.auto; } else out.push(v.fid); } return out; },
    push: ev => { for (const e of ev) { if (e.type === 'spawn') { const f = live.b.enemies.find(x => x.id === e.id); buf.push({ ...e, f: f ? JSON.parse(JSON.stringify(f)) : null }); } else buf.push(e); } if (ev.some(e => e.type === 'end')) host.flush(live.b, true); },
    flush: (b, force) => {
      const now = performance.now();
      if (!force && now - lastSend < 150) return;
      lastSend = now;
      const st = [...b.allies, ...b.enemies].map(f => [f.id, Math.round(f.hp), Math.round(f.sp)]);
      fb.dbSet(fb.dbPush(C(id, 'frames')), clean({ n: seq++, t: Math.round(b.t * 100) / 100, ev: buf, st })).catch(() => {});
      buf = [];
    },
  } : null;
  const mirror = isHost ? null : {
    b: live.b,
    take: () => queue.splice(0).sort((a, b) => a.n - b.n),
    skill: fid => fb.dbSet(fb.dbPush(C(id, 'inputs')), { uid: user.uid, fid }).catch(() => {}),
    auto: v => { const f = live.b.allies.find(x => x.owner === user.uid); if (f) fb.dbSet(fb.dbPush(C(id, 'inputs')), { uid: user.uid, fid: f.id, auto: v }).catch(() => {}); },
    gone: () => gone,
  };
  await ctx.runBattle(S, {
    title, enemies: hunt || sgName ? foes : [{ eid, lv }], ctx: hunt ? { kind: 'coop', hunt } : { kind: 'coop', boss: true }, me: user.uid,
    crests: Object.fromEntries(Object.entries(room?.members || {}).map(([u, m]) => [u, crestHtml(m.crest)])),
    build: isHost ? () => live.b : undefined, host, mirror,
    custom: async (win, bb) => {
      for (const o of offs) try { o(); } catch (e) { /* */ }
      if (isHost) { try { await fb.dbUpdate(R(id), { state: 'done', result: win ? 'win' : 'lose' }); } catch (e) { /* */ } setTimeout(() => { fb.dbRemove(R(id)).catch(() => {}); fb.dbRemove(C(id)).catch(() => {}); }, 4000); }
      coopLive = null; room = null; roomId = null;
      if (sgName) {   // 연합전 공성: 져도 깎은 만큼 보탠다
        const people = new Set((isHost ? live.b.allies : setup.allies).map(f => f.owner).filter(Boolean)).size, bonus = COOP_BONUS[Math.min(4, people)] || 1;
        if (people >= 2 && win) addTokens(S, 2);
        E.save(S);
        return { html: `${await siegeCoopRecord(win, bb.enemies, bonus)}${people >= 2 && win ? '<p class="gold">함께 이겨 인장 +2</p>' : ''}` };
      }
      if (!win) return { html: `<h3>패배</h3><p>${gone && !isHost ? '방장과 연결이 끊겼다. ' : ''}함께 싸운 용병들이 물러났다. 잃은 것은 없다.</p>` };
      const o = toOldLv(lv), k = DIFF[diff].mult;
      // 함께한 사람 수만큼 더: 둘 1.5배 · 셋 1.75배 · 넷 이상 2배 (v0.20)
      const people = new Set((isHost ? live.b.allies : setup.allies).map(f => f.owner).filter(Boolean)).size;
      const bonus = COOP_BONUS[Math.min(4, people)] || 1;
      // 하루(실제 날짜) 첫 3승은 온전히, 그 뒤로는 돈 30%·영석 1 (친구와 오래 놀아도 너무 많이 쌓이지 않게)
      const cd = ((S.online ??= {}).coopDay ??= { d: '', n: 0 }); if (cd.d !== today()) { cd.d = today(); cd.n = 0; } cd.n++;
      const full = cd.n <= COOP_FULL;
      if (hunt) return huntReward(S, { hunt, foes, lv, diff, people, bonus, full, cd, mine: (isHost ? live.b.allies : setup.allies).filter(f => f.owner === user.uid).length, isHost });
      const gold = Math.round(o * 12 * 4 * 6 * k * bonus * (full ? 1 : 0.3) / 10) * 10, spirit = Math.round((full ? 1 + diff : 1) * bonus), star = full && diff >= 2 ? Math.round((diff - 1) * bonus) : 0;
      const tok = people >= 2 ? (full ? 1 + diff + people : 1) : 0; if (tok) addTokens(S, tok);
      S.player.gold += gold; S.player.mats.spirit = (S.player.mats.spirit || 0) + spirit; if (star) S.player.mats.star = (S.player.mats.star || 0) + star;
      const out = {};
      seasonAdd(S, 'coop', SEASON_PTS.coop * (full ? 1 : 0.3) * k);
      if (full && (diff >= 2 || (diff >= 1 && Math.random() < 0.5))) E.openBox(S, diff >= 2 ? 2 : 1, out, { ilv: lv, src: '협동 전리품' });
      E.save(S);
      if (people >= 2 && isHost) news(`${people}명이 함께 ${ENEMIES[eid].name}(${DIFF[diff].name})를 물리쳤다!`);
      return { html: `<h3>함께 승리!</h3><p>${ENEMIES[eid].name}(${DIFF[diff].name})를 물리쳤다.</p>${bonus > 1 ? `<p class="gold">${people}명이 함께 · 보상 ${bonus}배</p>` : '<p class="dim2">둘 이상 함께 이기면 보상 1.5~2배와 인장을 받는다.</p>'}<p>${won(gold)} · 영석 ${spirit}${star ? ` · 천외운철 ${star}` : ''}${tok ? ` · 인장 ${tok}` : ''}</p>${itemsHtml(out.items)}<p class="dim2">${full ? `오늘 ${cd.n}/${COOP_FULL}번째 온전한 보상` : `오늘 온전한 보상(${COOP_FULL}번)을 다 받아 줄어든 보상`}</p>` };
    },
  });
  ctx.render();
}
// 함께 사냥 보상: 내 용병 경험치(1.5배 × 인원 보너스), 돈, 재료, 장비 한 점 기회, 인장
function huntReward(S, { hunt, foes, lv, diff, people, bonus, full, cd, mine, isHost }) {
  const k = DIFF[diff].mult, cut = full ? 1 : 0.3;
  const lvSum = foes.reduce((t, e) => t + toOldLv(e.lv) * (ENEMIES[e.eid]?.chief ? 2 : 1), 0);
  const exp = Math.round(lvSum * 4 * HUNT_EXP * k * bonus * cut), gold = Math.round(lvSum * 12 * k * bonus * cut / 10) * 10;
  const out = { ups: [], mats: {} };
  for (const u of myCoopUnits(S, Math.max(1, mine))) { const up = E.expUp(S, u, exp); if (up) out.ups.push(up); }
  S.player.gold += gold;
  for (const e of foes) { const m = ENEMIES[e.eid]?.drop; if (m && Math.random() < (full ? 0.6 : 0.25)) { S.player.mats[m] = (S.player.mats[m] || 0) + 1; out.mats[m] = (out.mats[m] || 0) + 1; } }
  for (const e of foes) if (ENEMIES[e.eid]) S.bestiary[e.eid] = (S.bestiary[e.eid] || 0) + 1;
  if (full && Math.random() < 0.3 + 0.15 * diff) E.openBox(S, diff >= 3 ? 2 : 1, out, { ilv: lv, src: '사냥 전리품' });
  const tok = people >= 2 ? (full ? diff + people - 1 : 1) : 0; if (tok) addTokens(S, tok);
  seasonAdd(S, 'coop', SEASON_PTS.coop * 0.7 * cut * k);
  E.save(S);
  if (people >= 2 && isHost) news(`${people}명이 함께 ${HUNTS[hunt].name}(${DIFF[diff].name})을 휩쓸었다!`);
  const mats = Object.entries(out.mats).map(([m, n]) => `${MATS[m]?.name || m} ${n}`).join(', ');
  return { html: `<h3>사냥 성공!</h3><p>${esc(HUNTS[hunt].name)}(${DIFF[diff].name}) 무리를 물리쳤다.</p>${bonus > 1 ? `<p class="gold">${people}명이 함께 · 보상 ${bonus}배</p>` : '<p class="dim2">둘 이상 함께 이기면 보상 1.5~2배와 인장을 받는다.</p>'}
    <p>내 용병 경험치 +${exp.toLocaleString()} · ${won(gold)}${mats ? ` · ${mats}` : ''}${tok ? ` · 인장 ${tok}` : ''}</p>${out.ups.length ? upsHtml(out.ups) : ''}${itemsHtml(out.items)}
    <p class="dim2">${full ? `오늘 ${cd.n}/${COOP_FULL}번째 온전한 보상` : `오늘 온전한 보상(${COOP_FULL}번)을 다 받아 줄어든 보상`}</p>` };
}
function coopHtml() {
  if (!guild) return '';
  const list = Object.entries(openRooms);
  return `<div class="sec">함께 싸우기 (실시간)</div>
    <div class="card" style="display:grid;gap:6px">
      ${roomId ? `<button class="pri" data-act="on-coop-show">내 방 보기</button>` : `<button class="pri" data-act="on-coop-open">방 열기</button>`}
      ${list.filter(([id]) => id !== roomId).map(([id, r]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${crestHtml(r.hostCrest)} <b>${esc(r.hostName)}</b>의 방 · ${Object.keys(r.members || {}).length}명 · ${esc(r.foe?.mode === 'siege' ? '연합전 공성' : r.foe?.mode === 'hunt' ? `${HUNTS[r.foe.hunt]?.name || ''} 사냥` : ENEMIES[r.foe?.eid]?.name || '')} ${r.state === 'lobby' ? '' : '<span class="tag">싸우는 중</span>'}</span>${r.state === 'lobby' && !roomId ? `<button class="sm" data-act="on-coop-join" data-id="${esc(id)}">들어가기</button>` : ''}</div>`).join('')}
      <div class="dim2">보스 토벌 또는 <b>함께 사냥</b>(내 용병 경험치 1.5배). 둘이 함께 이기면 보상 1.5배, 셋 1.75배, 넷 이상 2배에 인장까지. 모였을 때 각자 용병을 내서 한 파티(최대 8명)로 보스와 싸운다. 방장 폰이 전투를 돌리고, 각자 자기 용병의 필살기를 누른다. 끊긴 사람의 용병은 자동으로 싸운다.</div>
    </div>`;
}

// ---------- 화면 ----------
export function render() {
  const S = ctx.getS();
  if (!user) {
    const env = loginEnv();
    return `<div class="sec">동료 (온라인)</div>
      <div class="card" style="display:grid;gap:8px">
        <p style="margin:0">구글 계정으로 로그인하면 기록이 클라우드에 저장되어 폰과 PC를 오갈 수 있고, 로그인한 모두와 한 세상에서 순위를 겨루고 선물·레이드·시즌·협동 전투를 함께 할 수 있다.</p>
        <p class="dim2" style="margin:0">혼자 하기는 로그인하지 않아도 지금처럼 된다.</p>
        ${env ? `<div class="card" style="border-left:3px solid var(--gold);margin:0;display:grid;gap:6px"><b>${env === 'frame' ? '여기서는 구글 로그인이 열리지 않는다' : '앱 안 브라우저에서는 구글이 로그인을 막는다'}</b>
          <span class="dim2">크롬·사파리에서 <b>${esc(PAGE_URL.replace('https://', ''))}</b>을(를) 열어 로그인해 주세요. 여기서 하던 기록은 「기록 코드 복사」로 옮겨 갈 수 있다.</span>
          <div class="two"><button class="pri" data-act="on-outside">브라우저로 열기</button><button data-act="on-code-copy">기록 코드 복사</button></div></div>` : ''}
        <button class="${env ? '' : 'pri'}" data-act="on-login" ${busy ? 'disabled' : ''}>${busy ? '연결 중…' : env ? '그래도 로그인 해 보기' : '구글로 로그인'}</button>
        ${lastErr ? `<div class="dim2">${esc(lastErr)}</div>` : ''}
        <div class="row" style="gap:6px;flex-wrap:wrap">${env ? '' : '<button class="sm" data-act="on-code-copy">기록 코드 복사</button>'}<button class="sm" data-act="on-code-paste">기록 코드 붙여넣기</button><span class="dim2 sp" style="font-size:11px">다른 기기·브라우저로 기록 옮기기</span></div>
      </div>`;
  }
  const st = cloudState(S);
  const head = `<div class="sec">동료 (온라인)</div>
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="gap:10px;align-items:center">${S ? crestHtml(crestOf(S), true) : ''}<span class="sp"><b class="serif" style="font-size:17px">${esc(S?.player.name || '')} 상단</b>${S?.season ? ` <span class="tag">${esc(seasonBadge(S))}</span>` : ''}<br>
        <span class="dim2">계정 <b>${esc(accountName())}</b>${isAdmin() ? ' <span class="tag">관리자</span>' : ''} · ${st === 'ok' ? `<b class="ok-t">●</b> 클라우드 저장 중${lastPushed ? ` (${new Date(lastPushed).toLocaleTimeString()})` : ''}` : st === 'other' ? '⚠ 이 기록은 다른 계정의 것 — 올라가지 않음' : '⚠ 올리기 실패'}</span></span></div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="sm" data-act="on-crest">문장 바꾸기</button><button class="sm" data-act="on-refresh" ${busy ? 'disabled' : ''}>새로고침</button><button class="sm" data-act="on-logout">로그아웃</button></div>
    </div>
    ${lastErr ? `<div class="card dim2">${esc(lastErr)}</div>` : ''}
    ${guild?.notice?.text ? `<div class="card" style="border-left:3px solid var(--gold)"><b>공지</b> <span style="white-space:pre-wrap">${esc(guild.notice.text)}</span></div>` : ''}`;
  if (!loaded) return head + '<div class="empty">불러오는 중…</div>';
  if (isBanned()) return head + '<div class="card">관리자가 이 계정을 동료 활동에서 내보냈다. 혼자 하기와 클라우드 저장은 그대로 쓸 수 있다.</div>';
  const list = [...members].sort((a, b) => b.worth - a.worth);
  if (ftab === 'admin' && !isAdmin()) ftab = 'rank';
  const nRooms = Object.keys(openRooms || {}).length, raidReady = raid && raid.hp <= 0 && raidReward() && !raid.claimed?.[user.uid];
  if (ftab !== 'talk') SO?.leaveView();
  if (ftab !== 'union') UN.leaveView();
  const tabs = [['talk', '대화', ftab === 'talk' ? 0 : chatBadge()], ['rank', '순위', 0], ['together', '함께', nRooms + (raidReady ? 1 : 0)], ['union', '연맹', ftab === 'union' ? 0 : UN.badge()], ['gift', '선물', gifts.length], ...(isAdmin() ? [['admin', '관리', 0]] : [])];
  const bar = `<div class="ftabs">${tabs.map(([k, t, n]) => `<button class="${k === ftab ? 'on' : ''}" data-act="on-ftab" data-k="${k}">${t}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
  let body;
  if (ftab === 'admin') body = adminHtml();
  else if (ftab === 'talk') body = SO?.chatHtml() || '<div class="empty">대화 연결 중…</div>';
  else if (ftab === 'union') body = UN.html(S, siege, members);
  else if (ftab === 'together') body = `
    ${coopHtml()}
    ${seasonHtml(S)}
    ${siegeHtml(S, false)}
    ${goalCard(S, false)}
    ${raidHtml()}
    <div class="sec">지원군</div>
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="gap:6px;align-items:center"><span class="sp">함께하는 지원군: ${guestLine(S) ? `<b>${esc(guestLine(S))}</b>` : '<span class="dim2">없음 — 동료 이름을 눌러 빌리자</span>'}</span>${guestLine(S) ? `<button class="sm" data-act="on-guest-off">${S.guest.off ? '다시 출전' : '쉬게 하기'}</button>` : ''}</div>
      <div class="row" style="gap:6px;align-items:center"><span class="sp">내가 빌려줄 용병: <b>${esc(lendUnit(S) ? `${E.unitName(S, lendUnit(S))} Lv${Math.round(lendUnit(S).lv)}` : '없음')}</b></span><button class="sm" data-act="on-lend">바꾸기</button></div>
      <div class="dim2">지원군은 ${GUEST_DAYS}일 동안 모든 전투에 한 자리 더 끼어 싸운다(내 최고 레벨+5까지로 맞춰짐). 경험치·부상은 없다. 내 용병을 빌려 가면 그 동료의 감사로 인장을 받는다.</div>
    </div>
    ${tokenShopHtml(S)}
`;
  else if (ftab === 'gift') body = `
    ${gifts.length ? `<div class="sec">받은 선물 ${gifts.length}</div><div class="card" style="display:grid;gap:6px">${gifts.map(g => `<div class="row" style="align-items:center;gap:6px"><span class="sp"><b>${esc(g.fromName)}</b> → ${esc(giftText(g))}</span><button class="sm pri" data-act="on-claim" data-id="${esc(g.id)}">받기</button></div>`).join('')}</div>` : ''}
    ${!gifts.length ? '<div class="empty">받은 선물이 없다.</div>' : ''}
    <div class="sec">선물 보내기</div>
    <div class="card" style="display:grid;gap:4px">${list.filter(m => m.uid !== user.uid).map(m => `<div class="row" style="gap:6px;align-items:center">${crestHtml(m.crest)}<span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${ago(m.at)}</span></span><button class="sm" data-act="on-gift" data-uid="${esc(m.uid)}">선물</button></div>`).join('') || '<div class="dim2">아직 다른 동료가 없다.</div>'}
      <div class="dim2">돈(1천·1만·10만냥), 재료, 수레의 물건을 보낼 수 있다. 받는 사람은 이 탭에서 받는다.</div></div>`;
  else body = `
    <div class="sec">동료 순위 (재산) · ${list.length}명</div>
    <div class="card">${list.map((m, i) => `<div class="rank-row ${m.uid === user.uid ? 'me' : ''}" data-act="on-view" data-uid="${esc(m.uid)}" style="cursor:pointer;align-items:center;gap:6px">
        <span style="width:22px">${i + 1}</span>${crestHtml(m.crest)}<span class="sp">${SO?.dot(m.uid) || ''}<b>${esc(m.name)}</b>${m.uid === user.uid ? ' <span class="tag">나</span>' : ''}${unTag(m)} <span class="dim2">${m.grade ? `${esc(m.grade)} · ` : ''}${esc(FACTIONS[m.nation]?.name || '')} · ${esc(m.rank || '')} · 최고 Lv${m.top} · ${esc(E.dateText(m.day))} · ${ago(m.at)}</span></span><span class="num">${won(m.worth)}</span></div>`).join('')}${!list.some(m => m.uid === user.uid) ? '<div class="rank-row"><span class="sp dim2">나 — 정보 올리는 중… 새로고침을 눌러 보자</span></div>' : ''}</div>
    <div class="sec">대전 전적</div>
    <div class="card">${[...members].sort((a, b) => (b.pvp?.w || 0) - (a.pvp?.w || 0)).map(m => { const v = S.online?.vs?.[m.uid];
      return `<div class="row" style="gap:6px;align-items:center;padding:3px 0">${crestHtml(m.crest)}<span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${m.pvp?.w || 0}승 ${m.pvp?.l || 0}패${v && m.uid !== user.uid ? ` · 나와 ${v.w}승 ${v.l}패` : ''}</span></span>${m.uid === user.uid ? '<span class="dim2">나</span>' : `${canLivePvp(m.uid) ? `<button class="sm pri" data-act="on-livepvp" data-uid="${esc(m.uid)}">실시간</button>` : ''}<button class="sm" data-act="on-pvp" data-uid="${esc(m.uid)}">대전</button><button class="sm" data-act="on-pvp" data-uid="${esc(m.uid)}" data-even="1">Lv${EVEN_LV} 맞춤</button>`}</div>`; }).join('')}
      <div class="dim2">「대전」은 상대가 마지막으로 저장한 출전 파티와 자동으로 싸운다. 「실시간」은 접속 중인 상대에게 신청해, 받아들이면 둘이 같은 싸움을 함께 본다. 맞춤 대전은 양쪽 모두 Lv${EVEN_LV}·장비 없이 조합과 진형만으로 겨룬다.</div></div>
    <div class="dim2" style="margin:6px 12px">이름을 누르면 그 상단의 파티와 본거지를 구경하고 선물을 보낼 수 있다. 내 정보는 저장할 때마다 동료에게 올라간다.</div>
    ${!guild?.admin ? '<div style="margin:10px 12px"><span class="dim2">아직 관리자가 없다. 게임을 만든 사람이 한 번 눌러 등록하세요.</span> <button class="sm" data-act="on-adm-claim">관리자 등록</button></div>' : ''}`;
  return head + bar + body;
}

const unTag = m => m?.union?.n ? ` <span class="untag">${crestHtml(m.union.c)}${esc(m.union.n)}</span>` : '';
export function view(uid) {
  const m = members.find(x => x.uid === uid);
  if (!m) return;
  const mine = uid === user?.uid;
  const party = (m.party || []).map(p => `<div class="cx on">${portrait(unitArtKey({ player: { gender: m.gender } }, p.tid, p.tier), UNITS[p.tid] || {})}<small>${esc(p.name)} Lv${p.lv}</small></div>`).join('');
  const html = `<h3>${crestHtml(m.crest)} ${esc(m.name)} 상단 ${SO?.isOnline(uid) ? '<span class="tag ok-t">접속 중</span>' : ''}</h3>
    ${m.union ? `<p>${unTag(m)} 연맹</p>` : ''}
    <p class="dim2">${esc(FACTIONS[m.nation]?.name || '')} 출신 ${esc(JOBS[m.job]?.name || '')} · ${esc(m.rank || '')} · ${esc(E.dateText(m.day))} · 지금 ${esc(CITIES[m.city]?.name || '')}</p>
    <div class="card" style="display:grid;gap:4px">
      <div>재산 <b>${won(m.worth)}</b> (현금 ${won(m.gold)})</div>
      <div>용병 ${m.units}명 · 최고 Lv${m.top} · 다녀간 도시 ${m.visited}곳 · 업적 ${m.ach}개</div>
      <div>본거지 ${m.base ? `${esc(CITIES[m.base.city]?.name || '')} (시설 합계 Lv${m.base.lv})` : '없음'}</div>
    </div>
    <div class="sec">출전 파티</div><div class="cxrow">${party || '<span class="dim2">없음</span>'}</div>`;
  const lend = m.lend ? `<div class="sec">빌려주는 용병</div><div class="card">${esc(m.lend.name)} Lv${Math.round(m.lend.lv)}</div>` : '';
  modal(html + lend, mine ? [{ label: '닫기', value: false }] : [{ label: '닫기', value: false }, ...(m.lend ? [{ label: '지원군으로 빌리기', value: 'borrow' }] : []), { label: '귓속말', value: 'dm' }, ...(canLivePvp(uid) ? [{ label: '실시간 대전', cls: 'pri', value: 'live' }] : []), { label: '대전', value: 'pvp' }, { label: '선물 보내기', cls: 'pri', value: 'gift' }])
    .then(v => { if (v === 'gift') sendGift(uid); else if (v === 'borrow') borrow(uid); else if (v === 'pvp') pvp(uid, false); else if (v === 'live') askLivePvp(uid); else if (v === 'dm') SO?.whisper(uid, m.name); });
}

// main.js의 버튼 처리에서 부른다. 처리했으면 true.
export async function handle(a, el) {
  if (a.startsWith('so-')) return SO ? SO.handle(a, el) : true;
  if (a.startsWith('un-')) return user ? UN.handle(a, el) : true;
  switch (a) {
    case 'on-login': await login(); return true;
    case 'on-outside': openOutside(true); return true;
    case 'on-code-copy': await copySaveCode(); return true;
    case 'on-code-paste': await pasteSaveCode(); return true;
    case 'on-logout': await logout(); return true;
    case 'on-refresh': await run(() => refresh(false)); return true;
    case 'on-crest': await pickCrest(); return true;
    case 'on-admin': ftab = 'admin'; ctx.render(); return true;
    case 'on-ftab': ftab = el.dataset.k; ctx.render(); return true;
    case 'on-gift': await sendGift(el.dataset.uid); return true;
    case 'on-adm-claim': await claimAdmin(); return true;
    case 'on-adm-notice': if (isAdmin()) await adminNotice(!!el.dataset.clear); return true;
    case 'on-adm-gift': if (isAdmin()) await adminGift(); return true;
    case 'on-adm-season': if (isAdmin()) await adminSeason(el.dataset.k); return true;
    case 'on-adm-sx': if (isAdmin()) await adminSeasonX(el.dataset.k); return true;
    case 'on-adm-shist': if (isAdmin()) await adminSeasonHistory(); return true;
    case 'on-adm-edit': if (isAdmin()) await adminEdit(el.dataset.uid); return true;
    case 'on-adm-bk': if (isAdmin()) await adminBackups(el.dataset.uid); return true;
    case 'on-adm-mute': if (isAdmin()) await adminMute(el.dataset.uid, +el.dataset.h); return true;
    case 'on-adm-ev': if (isAdmin()) await adminEvent(!!el.dataset.stop); return true;
    case 'on-adm-chatdel': if (isAdmin()) await SO?.removeChat?.(el.dataset.id); return true;
    case 'on-adm-raid': if (isAdmin()) await adminRaid(el.dataset.e || null); return true;
    case 'on-adm-rooms': if (isAdmin()) await adminRooms(); return true;
    case 'on-adm-founders': if (isAdmin()) await adminFounders(); return true;
    case 'on-adm-arch': if (isAdmin()) await adminArchive(); return true;
    case 'on-adm-view': if (isAdmin()) await adminView(el.dataset.uid); return true;
    case 'on-adm-reset': if (isAdmin()) await adminReset(el.dataset.uid); return true;
    case 'on-adm-drop': if (isAdmin()) await adminDrop(el.dataset.uid); return true;
    case 'on-adm-ban': if (isAdmin()) await adminBan(el.dataset.uid, true); return true;
    case 'on-adm-unban': if (isAdmin()) await adminBan(el.dataset.uid, false); return true;
    case 'on-claim': await claimGift(el.dataset.id); return true;
    case 'on-view': view(el.dataset.uid); return true;
    case 'on-coop-open': await openRoom(); return true;
    case 'on-coop-join': await joinRoom(el.dataset.id); return true;
    case 'on-coop-show': showRoom(); return true;
    case 'on-coop-leave': await leaveRoom(); return true;
    case 'on-coop-units': await coopUnits(); return true;
    case 'on-coop-foe': await coopFoe(el.dataset.e, null); return true;
    case 'on-coop-diff': await coopFoe(null, el.dataset.d); return true;
    case 'on-coop-mode': await coopFoe(null, null, el.dataset.m); return true;
    case 'on-coop-hunt': await coopFoe(null, null, 'hunt', el.dataset.h); return true;
    case 'on-coop-start': await coopStart(); return true;
    case 'on-season-start': await startSeason(); return true;
    case 'on-season-claim': await claimSeason(); return true;
    case 'on-livepvp': await askLivePvp(el.dataset.uid); return true;
    case 'on-pvp': await pvp(el.dataset.uid, !!el.dataset.even); return true;
    case 'on-raid': await raidFight(); return true;
    case 'on-raid-claim': await raidClaim(); return true;
    case 'on-goal-give': await goalDeliver(); return true;
    case 'on-siege': await siegeFight(); return true;
    case 'on-siege-sup': await siegeSupply(); return true;
    case 'on-siege-claim': await siegeClaim(+el.dataset.s); return true;
    case 'on-siege-room': if (!roomId) await openRoom('siege'); else { showRoom(); if (room?.host === user.uid) await coopFoe(null, null, 'siege'); } return true;
    case 'on-goal-claim': await goalClaim(); return true;
    case 'on-lend': await pickLend(); return true;
    case 'on-tok': await buyToken(el.dataset.k); return true;
    case 'on-guest-off': { const S = ctx.getS(); if (S?.guest) { S.guest.off = !S.guest.off; E.save(S); ctx.render(); } return true; }
  }
  return false;
}
// 동료 탭을 열 때 최신 정보로
let lastRefresh = 0;
export function onOpen() { if (user && loaded && Date.now() - lastRefresh > 30000) { lastRefresh = Date.now(); refresh(true); } }
