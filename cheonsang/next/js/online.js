// 온라인: 구글 로그인, 클라우드 저장, 하나의 세상(로그인한 모두가 동료), 순위표, 본거지 구경, 선물, 관리자.
// Firebase는 이 폴더 안의 js/vendor/firebase.js에서 필요할 때만 불러온다(혼자 하기·오프라인에는 영향 없음).
import { TEST, ERA, BUILD, uf, eraId, RT } from './env.js';
import { $, esc, won, toast, modal, openSheet, closeSheet } from './kit.js';
import * as E from './engine.js';
import { portrait, unitArtKey } from './art.js';
import { UNITS, GOODS, SHOP, MATS, FACTIONS, JOBS, CITIES, ENEMIES, HUNTS, PRICE_MULT, growth, foeTier, toOldLv, v1Lv, fromV1, MAX_LEVEL, BAG_MAX } from './data.js';
import { snapTeam, fromSnap, createBattle, bigUp, partyBigOld, WEAK_OF } from './battle.js';
import { setSaveHook, wipeSeason, localLoadSeason, replaceSave } from './storage.js';
import { BOX, itemName } from './items.js';
import { itemsHtml, upsHtml } from './battleview.js';
import { gradeOf } from './grade.js';
import * as SG from './siege.js';
import { giveMythGear, estateValue, LUX, LUX_ITEMS, luxOpen, luxEnsure, luxSpend, luxTitle, aucLots, realWeek } from './late.js';
import * as ST from './story.js';
import * as AD from './admin.js';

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
let members = [];          // 동료들의 공개 정보 (이번 시대로 확인된 요약만: 순위·대화·선물 등)
let allMembers = [];       // 관리 화면용: 지난 시대·옛 버전 요약까지 모두
export const memberEra = m => m.era === ERA && m.ev === ERA ? 'ok' : m.era === ERA ? 'unver' : 'old';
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
  if (!E.isCurrentEra(sv)) { toast('지난 시대의 기록 코드는 새 시대에서 불러올 수 없다. 새 상단으로 시작해 주세요.', 4000); return; }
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
// 시험판(env.TEST): 내 저장 문서의 칸 이름에 t_를 붙여 진짜 기록과 섞이지 않게
const pre = o => TEST ? Object.fromEntries(Object.entries(o).map(([k, v]) => [uf(k), v])) : o;
const unpre = d => !d || !TEST ? d : Object.fromEntries(Object.entries(d).filter(([k]) => k.startsWith('t_')).map(([k, v]) => [k.slice(2), v]));
const myDoc = async () => unpre((await fb.getDoc(userRef())).data() || null);
const setMine = (o) => fb.setDoc(userRef(), pre(o), { merge: true });

async function afterLogin(announce) {
  try {
    const d = await myDoc();
    const uid = user.uid, acct = user.displayName || '';
    // 관리자가 이 계정 기록을 초기화했으면 그 전 기록은 버린다
    if (d?.resetAt) {
      const L = E.load(), old = x => x && x.owner === uid && (x.bornAt || 0) < d.resetAt;
      if (old(L)) { E.wipe(); ctx.setS(null); await modal('<h3>기록 초기화</h3><p>관리자가 이 계정의 기록을 초기화했다. 새 상단으로 시작한다.</p>'); }
    }
    const cur = ctx.getS();
    let S = cur || E.load();
    const mineOrNew = x => !x?.owner || x.owner === uid;
    if (d?.season) setMine({ season: null, seasonAt: 0 }).catch(() => {});   // 옛 시즌 기록 정리
    let cloud = null; if (d?.json) try { cloud = JSON.parse(d.json); } catch (e) { /* */ }
    if (cloud && d.resetAt && (cloud.bornAt || 0) < d.resetAt) cloud = null;   // 초기화 전에 올라온 기록
    if (cloud && !E.isCurrentEra(cloud)) { E.noteLegacy(cloud); cloud = null; }   // 지난 시대 기록: 이어 하지 않고 새 시대 안내에만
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
    if (s.owner !== user.uid || !E.isCurrentEra(s)) return;   // 지난 시대 기록은 올리지 않는다
    const body = JSON.stringify({ fields: { [uf('json')]: { stringValue: json }, [uf('savedAt')]: { integerValue: String(s.savedAt || Date.now()) } } });
    if (new Blob([body]).size > 60000) return;   // keepalive 요청은 64KB까지
    fetch(`https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/users/${user.uid}?updateMask.fieldPaths=${uf('json')}&updateMask.fieldPaths=${uf('savedAt')}`,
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
    if (s.owner === user.uid && E.isCurrentEra(s)) {   // 지난 시대 기록(옛 백업 코드 등)은 클라우드·순위에 올리지 않는다
      await setMine({ json, savedAt: s.savedAt || Date.now(), name: s.player.name, acct: user.displayName || '', alog: s.alog || [] });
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
  if (!guild || isBanned() || !s?.player || s.owner !== user.uid || !E.isCurrentEra(s)) return;
  const prof = JSON.parse(JSON.stringify({ ...profileOf(s), era: ERA, ev: ERA }));   // ev: 이번 시대 기록임을 확인하고 올린 요약 (예전엔 옛 기록도 era만 붙어 올라갔다)
  const mref = fb.doc(db, 'guilds', WORLD, 'members', user.uid);
  await (TEST ? fb.setDoc(mref, { t: prof }, { merge: true }) : fb.setDoc(mref, prof));
}

// 동료에게 보이는 내 정보 (저장 전체가 아니라 요약만)
// 동료 본거지 미리보기: 들인 장식을 단계별 색으로 늘어놓는다
// 지도의 본거지 표시 (家): 나와 동료. 도시마다 [{uid, name, tier, mine}]
export function baseMarks(S = ctx.getS()) {
  const out = {};
  const add = (c, x) => { if (CITIES[c]) (out[c] ??= []).push(x); };
  if (user && guild) for (const m of members) if (m.uid !== user.uid && m.base?.city) add(m.base.city, { uid: m.uid, name: m.name });
  if (S?.base?.city) add(S.base.city, { uid: 'me', name: S.player.name, mine: true });
  for (const c in out) out[c].sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0));
  return out;
}
function profileOf(s) {
  const P = s.player;
  { const k = E.kstDay(); if (s.dsnap?.k !== k) s.dsnap = { k, w: Math.round(E.assets(s)), lv: Math.round(Math.max(...s.units.map(u => u.lv))) }; }   // 이상 기록 알림용: 오늘 첫 기록
  const party = E.partyUnits(s).map(u => ({ tid: u.tid, tier: E.artTier(u), lv: Math.round(u.lv), name: E.unitName(s, u) }));
  const base = s.base ? { city: s.base.city, lv: Object.values(s.base.b || {}).reduce((a, b) => a + b, 0) } : null;
  return {
    uid: user.uid, name: P.name, acct: user.displayName || '', crest: crestOf(s), nation: P.nation, gender: P.gender, job: P.job,
    rank: E.rankName(s, P.nation), worth: Math.round(E.assets(s)), gold: Math.round(P.gold), day: s.day,
    top: Math.max(...s.units.map(u => u.lv)), units: s.units.length, party, base,
    visited: Object.keys(P.visited || {}).length, ach: Object.keys(P.ach || {}).length,
    city: P.city, at: Date.now(), grade: gradeOf(s).name, lux: luxTitle(s), val: estateValue(s), tw: s.tower?.best || 0, wt: s.wt && s.wt.best ? { k: s.wt.k, f: s.wt.best } : null, wv: s.wk ? { k: s.wk.k, g: estateValue(s) - (s.wk.v ?? s.wk.a ?? 0) } : null,
    ...battleInfo(s),
    mk: mkOut(), inv: s.invest || {}, invAt: s.investAt || {}, trail: (s.trail || []).filter(x => Date.now() - x.t < 2 * DAY), wk: s.wk ? { k: s.wk.k, gain: Math.round(E.assets(s)) - s.wk.a } : null, wkPrev: s.wkPrev || null, since: (s.online ??= {}).since ??= Date.now(),
    ds: s.dsnap, inq: s.online.inq || null,
  };
}

// ---------- 2단계: 지원군·대전·레이드 ----------
export const EVEN_LV = fromV1(60);          // 레벨 맞춤 대전: 모두 이 레벨, 장비 없이
export const GUEST_DAYS = 10;       // 빌린 지원군은 게임 날짜로 10일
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

// 대전: 동료 파티(찍어 둔 능력치)와 자동 전투. even이면 양쪽 모두 EVEN_LV(지난 판 Lv60)·장비 없이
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
    for (const f of b.allies) { f.art ||= unitArtKey(S, f.tid, f.atier ?? f.tier ?? 0); f.owner = 'auto'; f.auto = true; }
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

// ---------- 주간 시각 (한국 시간) ----------
// v0.36.2: 시즌·이벤트·주간 일은 한국 시간 00:00을 기준으로 바뀐다
const DAY = 86400000, KST = 9 * 3600000;
const kDay = (t = Date.now()) => Math.floor((t + KST) / DAY);                      // 한국 날짜 번호
const midnightAfter = t => Math.ceil((t + KST) / DAY) * DAY - KST;                  // t 이후 첫 00:00 (한국)
// v0.37: 끝나는 시각은 헷갈리지 않게 그날 23:59로 (자정 1분 전). 예전에 자정으로 맞춘 것도 그 전날 23:59로 읽는다
const dayEnd = t => ((t + KST) % DAY === 0 ? t : midnightAfter(t + 60000)) - 60000;
export const endLabel = t => { const d = new Date(dayEnd(t) + KST); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 23:59`; };
const weekKey = () => 'w' + Math.floor((kDay() + 3) / 7);   // 월요일 00:00(한국)에 바뀜
const today = () => new Date(Date.now() + KST).toISOString().slice(0, 10);   // 한국 날짜
const raidRef = id => fb.doc(db, 'guilds', WORLD, 'raid', eraId(id));
// ---------- 이번 주 원정 (새 시대 E): 레이드·공동 납품·연합전·주간 강적을 하나로. 레이드 모음에 'x주차' 문서 ----------
// 보급 → 성문 → 성벽 → 본진. 적은 각자 내 레벨, 기여는 「적을 몇 % 깎았나」. 주차·단계는 전투를 시작할 때 기준으로 기록한다
let exp = null, prevExp = null;
const weekNo = () => +weekKey().slice(1);
const expRef = id => raidRef(id);
const myLv = S => Math.max(1, Math.round(E.avgLevel(S)));
// 목표 크기: 지난주 실제로 참여한 사람 수 (보급·싸움·명예), 없으면 최근 3일 접속자
function expBasis(prev) {
  if (prev) { const u = new Set(); (prev.by || []).forEach(o => Object.keys(o || {}).forEach(k => u.add(k))); Object.keys(prev.honor || {}).forEach(k => u.add(k)); if (u.size) return { n: u.size, basis: 'last' }; }
  return { n: Math.max(1, members.filter(m => Date.now() - (m.at || 0) < 3 * DAY).length), basis: 'recent' };
}
async function loadExp() {
  if (!guild) { exp = prevExp = null; return; }
  const id = 'x' + weekNo(), pid = 'x' + (weekNo() - 1);
  const ps = await fb.getDoc(expRef(pid)).catch(() => null);
  prevExp = ps?.exists() ? { id: pid, ...ps.data() } : null;
  let snap = await fb.getDoc(expRef(id));
  if (!snap.exists()) { const b = expBasis(prevExp); try { await fb.setDoc(expRef(id), SG.makeExpedition(weekNo(), b.n, b.basis)); } catch (e) { /* 동시에 만들어졌으면 다시 읽기 */ } snap = await fb.getDoc(expRef(id)); }
  exp = snap.exists() ? { id, ...snap.data() } : null;
}
export const expInfo = () => exp;
const xFell = (x = exp) => !!x && x.stage >= SG.FELL;
const xTries = () => { const t = exp?.tries?.[user?.uid]; return t && t.d === today() ? Math.max(0, SG.TRIES - t.n) : SG.TRIES; };
const xName = (x, st = x.stage) => `${SG.fortOf(x.fort).name} ${st >= SG.FELL ? '본진 (명예)' : SG.STAGE_NAMES[st]}`;
// 지도의 城 표시: 함락 전 요새 도시
export const siegeCity = () => exp && !xFell() ? SG.fortCity(SG.fortOf(exp.fort)) : null;
// 함께 싸우기 방의 「원정」: 성문이 열린 뒤 (함락 뒤에는 본진 명예전)
export const siegeFoes = (lv, size) => exp && exp.stage >= 1 ? SG.stageFoes(exp.fort, Math.min(3, exp.stage), lv, size) : null;
// 함락 혜택 (지난주 일요일에 무너뜨린 것도 72시간 동안)
const fallX = () => [exp, prevExp].find(x => SG.fallActive(x));
const specMemo = {};
E.HOOK.taxFree = (s, c) => { const x = fallX(); return !!x && SG.fortCity(SG.fortOf(x.fort)) === c; };
E.HOOK.priceK = (s, c, g) => { const x = fallX(); return x && (specMemo[x.fort] ??= SG.specialties(x.fort)).includes(g) ? SG.FALL_PRICE : 1; };
// 받을 단계 보상 목록 [x, stage]
function xRewards() {
  const S = ctx.getS(), out = [];
  if (!S || !user) return out;
  for (const x of [prevExp, exp]) if (x) for (let i = 0; i < 4; i++) if (SG.stageReward(x, i, user.uid, myLv(S)) && !x.claimed?.[`${user.uid}_${i}`]) out.push([x, i]);
  return out;
}
// 알림 종·동료 탭 점: 받을 보상
const togetherOpen = () => { const S = ctx.getS(); return !S || ST.isOpen(S, 'together'); };
export function claimables() {
  if (!user || !guild || !togetherOpen()) return [];
  return xRewards().map(([x, i]) => `${x === prevExp ? '지난주 ' : ''}원정 ${SG.STAGE_NAMES[i]} 보상 받기`);
}
export function onlineTodos() {
  const out = claimables().map(t => ({ k: '보상', t, hot: true }));
  if (exp && !xFell() && togetherOpen()) {
    if (exp.stage === 0) out.push({ k: '원정', t: `보급: ${CITIES[SG.fortCity(SG.fortOf(exp.fort))].name}에 ${GOODS[exp.good].name} ${Math.ceil(exp.left[0])}개 더` });
    else if (xTries() > 0) out.push({ k: '원정', t: `${xName(exp)} 공격 — 오늘 ${xTries()}번 남음${SG.rallyOn() ? ' · 막판 응원 ×1.5' : ''}` });
  }
  return out;
}
// 기록 (거래로 한 번에). id·st는 전투를 시작할 때의 주차·단계
async function xRecord(id, st, dealt, useTry) {
  const S = ctx.getS(); let res = null;
  await fb.runTransaction(db, async tx => {
    const ref = expRef(id), d = (await tx.get(ref)).data();
    const t = d.tries?.[user.uid], n = t && t.d === today() ? t.n + 1 : 1;
    const up = { [`names.${user.uid}`]: S.player.name, ...(useTry ? { [`tries.${user.uid}`]: { d: today(), n } } : {}) };
    if (st >= SG.FELL) {   // 함락 뒤 명예전: 피해 순위만
      up[`honor.${user.uid}`] = Math.round(((d.honor?.[user.uid] || 0) + dealt) * 100) / 100;
      res = { stage: st, put: dealt, honor: true };
    } else {
      const left = [...d.left], by = d.by.map(o => ({ ...o }));
      const put = d.stage === st ? Math.min(dealt, left[st]) : dealt;   // 그새 단계가 넘어갔으면 몫만 인정
      if (d.stage === st) left[st] = Math.max(0, Math.round((left[st] - put) * 100) / 100);
      by[st][user.uid] = Math.round(((by[st][user.uid] || 0) + put) * 100) / 100;
      const broke = d.stage === st && left[st] <= 0, stage = broke ? st + 1 : d.stage;
      Object.assign(up, { left, by, stage, ...(broke && stage >= SG.FELL ? { fellAt: Date.now() } : {}) });
      res = { stage: st, put, broke, late: d.stage !== st };
    }
    tx.update(ref, up);
  });
  await loadExp();
  return res;
}
function siegeBattle(S, foes) {
  const b = createBattle(S, E.partyUnits(S), foes);
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['regen', 'flee', 'split'].includes(a));
  return b;
}
function xNews(x, res) {
  if (!res.broke) return;
  news(res.stage >= 3 ? `이번 주 원정: ${SG.fortOf(x.fort).name}이(가) 무너졌다! ${SG.FALL_HOURS}시간 동안 ${CITIES[SG.fortCity(SG.fortOf(x.fort))].name} 세금 0, 특산품 시세 +10%`
    : `이번 주 원정: ${SG.fortOf(x.fort).name} ${SG.STAGE_NAMES[res.stage]}을(를) 깨뜨렸다! 다음은 ${SG.STAGE_NAMES[res.stage + 1]}.`);
}
const xResultHtml = (x, res, note = '') => `<h3>${res.honor ? '명예전 끝' : res.broke ? `${SG.STAGE_NAMES[res.stage]} 함락!` : '원정 공격 끝'}</h3>
  <p>${esc(xName(x, res.stage))}에 <b>${res.put.toFixed(2)}</b>${res.honor ? ' 명예 피해' : '만큼 게이지를 깎았다'}.${note}</p>
  ${res.late ? '<p class="dim2">싸우는 사이 이 단계가 무너졌다. 시작할 때의 단계로 몫을 인정했다.</p>' : ''}
  ${res.broke ? `<p class="gold">${res.stage >= 3 ? `${esc(SG.fortOf(x.fort).name)} 함락!` : `다음은 ${SG.STAGE_NAMES[res.stage + 1]}.`} 동료 › 함께에서 이 단계 보상을 받자.</p>` : ''}
  <p class="dim2">원정은 부상·경험치 변화가 없다. 남은 공격 ${xTries()}번 (오늘).</p>`;
export async function siegeFight() {
  const S = ctx.getS();
  if (!S || !exp || exp.stage < 1) return;
  if (xTries() <= 0) { toast('오늘 원정 공격을 다 썼다. 내일 다시. (함께 싸우기 방의 「원정」은 줄어든 몫으로 더 보탤 수 있다)'); return; }
  const x = exp, id = x.id, st = x.stage, lv = myLv(S), foes = SG.stageFoes(x.fort, Math.min(3, st), lv, E.partyUnits(S).length), rally = st < SG.FELL && SG.rallyOn();
  await ctx.runBattle(S, {
    title: `원정 · ${xName(x, st)}`, enemies: foes, ctx: { kind: 'siege_u', boss: st >= 3 },
    build: () => siegeBattle(S, foes),
    custom: async (win, b) => {
      try {
        const res = await xRecord(id, st, SG.dealtOf(b.enemies, win, rally), true);
        xNews(x, res);
        return { html: xResultHtml(x, res, rally ? ' (막판 응원 ×1.5)' : '') };
      } catch (e) { return { html: `<h3>기록 실패</h3><p>${esc(errText(e))}</p>` }; }
    },
  });
  ctx.full?.();
}
// 보급: 요새 도시에 이번 주 상품을 대면 세금 없이 시세의 1.15배로 사 준다. 다 차면 성문이 열린다
export async function siegeSupply() {
  const S = ctx.getS();
  if (!S || !exp || exp.stage !== 0) return;
  const x = exp, city = SG.fortCity(SG.fortOf(x.fort)), g = x.good;
  if (S.player.city !== city) return;
  const q = Math.min(S.player.cargo[g]?.q || 0, Math.ceil(x.left[0]));
  if (q <= 0) { toast(`${GOODS[g].name}이(가) 없다.`); return; }
  let res = null;
  await run(async () => {
    await fb.runTransaction(db, async tx => {
      const ref = expRef(x.id), d = (await tx.get(ref)).data();
      if (d.stage !== 0) { res = null; return; }
      const put = Math.min(q, Math.ceil(d.left[0])), left = [...d.left], by = d.by.map(o => ({ ...o }));
      left[0] = Math.max(0, left[0] - put); by[0][user.uid] = (by[0][user.uid] || 0) + put;
      const broke = left[0] <= 0;
      tx.update(ref, { left, by, stage: broke ? 1 : 0, [`names.${user.uid}`]: S.player.name });
      res = { stage: 0, put, broke };
    });
    await loadExp();
  });
  if (res?.put) {
    const r = E.sell(S, g, res.put, { supply: true }); addTokens(S, Math.max(1, Math.floor(res.put / 10)), 'gift'); E.save(S);
    toast(`${GOODS[g].name} ${res.put}개 보급 · ${won(r.rev)}${res.broke ? ' · 성문이 열렸다!' : ''}`);
    xNews(x, res);
  }
  ctx.full?.();
}
export async function siegeClaim(which, stage) {
  const S = ctx.getS(), x = which === 'prev' ? prevExp : exp;
  if (!S || !x) return;
  const lv = myLv(S), rw = SG.stageReward(x, stage, user.uid, lv), key = `${user.uid}_${stage}`;
  if (!rw || x.claimed?.[key]) return;
  await run(async () => {
    await fb.updateDoc(expRef(x.id), { [`claimed.${key}`]: true });
    x.claimed = { ...(x.claimed || {}), [key]: true };
    S.player.gold += rw.gold; addTokens(S, rw.tok);
    const P = S.player.mats;
    for (const m of ['spirit', 'star', 'dragon']) if (rw[m]) P[m] = (P[m] || 0) + rw[m];
    E.unlock(S, 'weekly');
    if (stage === 3) { const cu = (S.player.crestUnlock ??= {}); cu.siege = cu.raid = true; }
    seasonAdd(S, 'raid', SEASON_PTS.raid * [0.15, 0.2, 0.25, 0.4][stage] * Math.min(1.5, Math.max(0.3, rw.share)));
    const out = {}; E.openBox(S, rw.box, out, { ilv: lv, src: '원정 전리품' });
    if (rw.myth && Math.random() < rw.myth) giveMythGear(S, out, '원정 본진', lv);
    E.save(S);
    const mats = ['spirit', 'star', 'dragon'].filter(m => rw[m]).map(m => `${MATS[m].name} ${rw[m]}`).join(' · ');
    modal(`<h3>원정 보상 · ${SG.STAGE_NAMES[stage]}</h3><p>${won(rw.gold)} · 인장 ${rw.tok}${mats ? ` · ${mats}` : ''}</p><p class="dim2">내 몫 ${Math.round(rw.share * 100)}% · 내 레벨 ${lv} 기준</p>
      ${stage === 3 ? '<p class="gold">원정 문장 장식(성곽 테·옥테·용비늘)이 열렸다.</p>' : ''}${(out.notes || []).map(n => `<p class="gold">${esc(n)}</p>`).join('')}${itemsHtml(out.items)}`);
  });
  ctx.full?.();
}
// 함께 싸우기 방의 원정: 함께한 보너스를 얹어 각자 기록. 오늘 공격이 남았으면 하나 쓰고, 없으면 30%만
export async function siegeCoopRecord(win, enemies, bonus, id, st) {
  await loadExp().catch(() => {});
  const x = id === exp?.id ? exp : id === prevExp?.id ? prevExp : null;
  if (!x) return '<p class="dim2">원정 기록을 찾지 못했다.</p>';
  const left = xTries() > 0, rally = st < SG.FELL && SG.rallyOn(), dealt = SG.dealtOf(enemies, win, rally, bonus) * (left ? 1 : 0.3);
  try {
    const res = await xRecord(id, st, Math.round(dealt * 100) / 100, left);
    xNews(x, res);
    return xResultHtml(x, res, `${left ? ` (함께 ×${bonus})` : ' (오늘 공격을 다 써서 30%)'}${rally ? ' (막판 응원 ×1.5)' : ''}`);
  } catch (e) { return `<p>기록 실패: ${esc(errText(e))}</p>`; }
}
// 장터: 요새 도시에서 보급 카드 / 동료 › 함께: 원정 카드
export function siegeHtml(S, here) {
  if (!exp || !S) return '';
  const x = exp, F = SG.fortOf(x.fort), city = SG.fortCity(F), G = GOODS[x.good], have = S.player.cargo[x.good]?.q || 0, done = xFell();
  const supBtn = S.player.city === city ? `<button class="pri" data-act="on-siege-sup" ${have ? '' : 'disabled'}>${have ? `${G.name} ${Math.min(have, Math.ceil(x.left[0]))}개 보급` : `${esc(G.name)}을(를) 사 와야 한다`}</button>`
    : `<div class="dim2">${esc(CITIES[city].name)}에 가서 보급할 수 있다.${have ? ` (지금 ${have}개 실음)` : ''}</div>`;
  if (here) return S.player.city === city && x.stage === 0 ? `<div class="card goalc"><b>${F.mark} 원정 보급 — ${esc(F.name)}</b><div class="dim2">${esc(G.name)} ${Math.ceil(x.left[0])}개가 더 필요하다. 세금 없이 시세의 1.15배로 사 주고, 10개마다 인장 1. 다 차면 성문이 열린다.</div>${supBtn}</div>` : '';
  const lv = myLv(S);
  const stages = SG.STAGE_NAMES.map((nm, i) => {
    const pct = x.max[i] ? 1 - x.left[i] / x.max[i] : 0, mine = x.by[i]?.[user.uid] || 0, rw = SG.stageReward(x, i, user.uid, lv), key = `${user.uid}_${i}`;
    const state = i < x.stage ? '함락' : i === x.stage ? (i ? '공격 중' : '모으는 중') : '대기';
    return `<div class="sgst ${i < x.stage ? 'done' : i === x.stage ? 'cur' : ''}"><div class="row" style="gap:6px;align-items:center"><b>${nm}</b><span class="dim2 sp">${state} · ${Math.round(pct * 100)}%${mine ? ` · 내 몫 ${i ? mine.toFixed(1) : mine}` : ''}</span>
      ${rw && !x.claimed?.[key] ? `<button class="sm pri" data-act="on-siege-claim" data-s="${i}">보상 (${won(rw.gold)}${rw.dragon ? ` · 용린 ${rw.dragon}` : ''})</button>` : rw ? '<small class="dim2">받음</small>' : ''}</div>
      <div class="bar"><i style="width:${Math.round(pct * 100)}%"></i></div></div>`;
  }).join('');
  const prevRw = xRewards().filter(([y]) => y === prevExp);
  const prevHtml = prevRw.length ? `<div class="row" style="gap:4px;flex-wrap:wrap"><span class="sp dim2">지난주 원정 보상</span>${prevRw.map(([, i]) => `<button class="sm pri" data-act="on-siege-claim" data-w="prev" data-s="${i}">${SG.STAGE_NAMES[i]}</button>`).join('')}</div>` : '';
  const tot = {}; x.by.forEach((o, i) => { if (i) for (const [u, v] of Object.entries(o || {})) tot[u] = (tot[u] || 0) + v; });
  const rank = Object.entries(done ? (x.honor || {}) : tot).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const left = xTries(), rally = SG.rallyOn(), fall = SG.fallActive(x);
  const foes = x.stage >= 1 ? SG.stageFoes(x.fort, Math.min(3, x.stage), lv, E.partyUnits(S).length) : [];
  const basis = x.basis === 'last' ? `지난주 함께한 ${x.n}명 기준` : `최근 3일 접속 ${x.n}명 기준`;
  return `<div class="sec">이번 주 원정</div>
    <div class="card sgc" style="display:grid;gap:8px">
      <div class="row" style="gap:10px;align-items:center"><div class="sgmark">${F.mark}</div><div class="sp"><b class="serif" style="font-size:16px">${esc(F.name)}</b> <span class="dim2">${esc(CITIES[city].name)} · ${basis}</span>
        <div class="dim2">${done ? `무너뜨렸다! ${fall ? `${SG.FALL_HOURS}시간 동안 ${esc(CITIES[city].name)} 세금 0, 특산품 시세 +10%. ` : ''}이제 본진 명예전(피해 순위)만 열려 있다.` : x.stage === 0 ? `보급부터: ${esc(CITIES[city].name)}에 ${esc(G.name)} ${Math.ceil(x.left[0])}/${x.max[0]}개` : `적은 내 레벨(Lv${lv})로 나온다: ${foes.map(f => esc(ENEMIES[f.eid].name)).join(', ')}`}</div></div></div>
      ${stages}
      ${x.stage === 0 ? supBtn : `<div class="two"><button class="pri" data-act="on-siege" ${left ? '' : 'disabled'}>${done ? '명예전' : '공격하기'} (오늘 ${left}/${SG.TRIES})</button><button data-act="on-siege-room">함께 원정 방 열기</button></div>`}
      ${!done && rally ? '<div class="gold">막판 응원: 금요일부터 끝나지 않은 원정은 기여 ×1.5</div>' : ''}
      ${rank.length ? `<div class="dim2">${done ? '명예 피해 ' : ''}${rank.map(([u, v], i) => `${i + 1}. ${memberCrest(u)} ${esc(x.names?.[u] || '?')} ${v.toFixed(1)}`).join(' · ')}</div>` : ''}
      ${prevHtml}
      <div class="dim2">보급이 차야 성문이 열린다. 성문·성벽·본진은 이기든 지든 깎은 만큼 보탠다(이기면 ×1.25, 함께 1.5~2배, 금요일부터 ×1.5). 깬 단계마다 보탠 사람이 내 레벨만큼 돈·인장·상자, 본진은 용린·천외운철·영석과 신화 장비 기회(제 몫 이상 2%).</div>
    </div>`;
}
// ---------- 구매 의뢰 (새 시대 F): 「화약 50개 구함, 개당 600냥」. 대금은 미리 묶어 두고, 누구나 나눠 납품하면 바로 받는다 ----------
// 레이드 모음의 'orders' 문서 하나에 모두 (한 사람 한 건). 3일이 지나면 남은 대금은 의뢰한 사람에게 돌아간다
export const isOnline = () => !!(user && guild);
export const ORDER = { days: 3, maxQ: 500, priceMax: 3 };   // 개당 값은 기본값의 3배까지
let orders = {};
const ordRef = () => raidRef('orders');
async function loadOrders() {
  if (!guild) { orders = {}; return; }
  const snap = await fb.getDoc(ordRef()).catch(() => null);
  orders = Object.fromEntries(Object.entries(snap?.exists() ? (snap.data().o || {}) : {}).filter(([, o]) => o));
  await settleMine().catch(() => {});
}
export const ordersAt = c => Object.values(orders).filter(o => o.city === c && o.got < o.need && Date.now() < o.until && !o.closed);
export const myOrder = () => user && orders[user.uid] || null;
// 내 의뢰 정리: 도착한 물건 받기 · 기한이 지났으면 남은 대금 돌려받기 · 다 끝났으면 지우기 (거래로 한 번만)
async function settleMine() {
  const S = ctx.getS(), o = myOrder();
  if (!S || !o || S.owner !== user.uid) return;
  const due = o.got - (o.taken || 0), over = Date.now() >= o.until || o.closed;
  if (due <= 0 && !(over && !o.refunded)) return;
  let res = null;
  await fb.runTransaction(db, async tx => {
    const d = (await tx.get(ordRef())).data() || {}, x = d.o?.[user.uid];
    if (!x || x.at !== o.at) return;
    const dueNow = x.got - (x.taken || 0), over2 = Date.now() >= x.until || x.closed;
    const refund = over2 && !x.refunded ? (x.need - x.got) * x.price : 0;
    const done = over2 || x.got >= x.need;
    tx.update(ordRef(), done ? { [`o.${user.uid}`]: null } : { [`o.${user.uid}.taken`]: x.got });   // 끝난 의뢰는 비운다
    res = { due: dueNow, refund, g: x.good, c: x.city, price: x.price };
  });
  if (!res || !GOODS[res.g]) return;   // 상품 이름이 없는 의뢰는 넣지 않는다 (짐에 「undefined」가 생기던 것)
  if (res.due > 0) {
    const sh = S.shops?.[res.c], room = sh ? SHOP.store[sh.lv] - Object.values(sh.store).reduce((t, x) => t + x.q, 0) : 0, inStore = Math.max(0, Math.min(res.due, room));
    const put = (box, q) => { if (q <= 0) return; const it = box[res.g] || (box[res.g] = { q: 0, cost: 0 }); it.cost = Math.round((it.cost * it.q + res.price * q) / (it.q + q)); it.q += q; };
    put(sh?.store || {}, inStore); put(S.player.cargo, res.due - inStore);
    toast(`구매 의뢰: ${GOODS[res.g].name} ${res.due}개가 도착했다 (${inStore ? `${CITIES[res.c].name} 창고 ${inStore}개` : ''}${inStore && res.due - inStore ? ' · ' : ''}${res.due - inStore ? `수레 ${res.due - inStore}개` : ''})`, 3600);
  }
  if (res.refund > 0) { S.player.gold += res.refund; toast(`구매 의뢰가 끝나 남은 대금 ${won(res.refund)}을 돌려받았다.`, 3600); }
  E.save(S);
  const snap = await fb.getDoc(ordRef()).catch(() => null); orders = Object.fromEntries(Object.entries(snap?.exists() ? (snap.data().o || {}) : {}).filter(([, o]) => o));
}
// 의뢰 넣기 (지금 도시에 받는다)
export async function orderPost(g) {
  const S = ctx.getS();
  if (!S || !user || !guild) return;
  if (myOrder()) { toast('구매 의뢰는 한 사람 한 건이다. 지난 의뢰가 끝나거나 거두어야 새로 넣는다.'); return; }
  const c = S.player.city, base = E.priceAt(S, c, g), maxP = Math.round(GOODS[g].base * ORDER.priceMax * E.tradePK(S));   // 교역 규모(물건값 배율)만큼 상한도 올림
  const val = { q: 50, p: Math.min(maxP, Math.round(base * 1.2)) };
  const pr = modal(`<h3>구매 의뢰 · ${esc(GOODS[g].name)}</h3><p class="dim2">${esc(CITIES[c].name)}에서 받는다. 대금은 지금 묶어 두고, 동료가 가져올 때마다 개당 값을 받는다. ${ORDER.days}일이 지나면 남은 대금은 돌아온다.</p>
    <div class="row" style="gap:8px;align-items:center"><span>수량</span><input id="oq" type="number" min="1" max="${ORDER.maxQ}" value="${val.q}" style="width:90px"><span>개당</span><input id="op" type="number" min="1" max="${maxP}" value="${val.p}" style="width:100px"><span>냥</span></div>
    <p class="dim2">지금 이곳 시세 ${won(base)} · 개당 ${won(maxP)}까지 · 묶일 돈 <b id="ot">${won(val.q * val.p)}</b></p>`, [{ label: '그만두기', value: false }, { label: '의뢰 넣기', cls: 'pri', value: true }]);
  const upd = () => { val.q = Math.max(1, Math.min(ORDER.maxQ, Math.floor(+$('#oq')?.value || 0))); val.p = Math.max(1, Math.min(maxP, Math.floor(+$('#op')?.value || 0))); const t = $('#ot'); if (t) t.textContent = won(val.q * val.p); };
  $('#oq')?.addEventListener('input', upd); $('#op')?.addEventListener('input', upd);
  if (!await pr) return;
  const total = val.q * val.p;
  if (S.player.gold < total) { toast('돈이 모자란다.'); return; }
  await run(async () => {
    const o = { uid: user.uid, name: S.player.name, city: c, good: g, need: val.q, got: 0, taken: 0, price: val.p, at: Date.now(), until: Date.now() + ORDER.days * DAY, by: {} };
    if (!(await fb.getDoc(ordRef())).exists()) await fb.setDoc(ordRef(), { made: Date.now() }, { merge: true });
    let ok = false;
    await fb.runTransaction(db, async tx => {
      const x = (await tx.get(ordRef())).data()?.o?.[user.uid];
      if (x) return;   // 다른 기기에서 이미 넣었다
      tx.update(ordRef(), { [`o.${user.uid}`]: o }); ok = true;
    });
    if (!ok) { await loadOrders(); return; }
    S.player.gold -= total; E.save(S);
    news(`구매 의뢰: ${CITIES[c].name}에서 ${GOODS[g].name} ${val.q}개 구함 (개당 ${won(val.p)})`);
    await loadOrders();
  });
  ctx.full?.();
}
// 의뢰 거두기: 더 받지 않고 남은 대금을 돌려받는다
export async function orderCancel() {
  if (!myOrder()) return;
  await run(async () => { await fb.updateDoc(ordRef(), { [`o.${user.uid}.closed`]: true }); await loadOrders(); });
  ctx.full?.();
}
// 납품: 그 도시에서 가진 만큼(남은 양까지) 넘기고 개당 값을 받는다
export async function orderFill(uid) {
  const S = ctx.getS(), o = orders[uid];
  if (!S || !o || uid === user.uid || S.player.city !== o.city) return;
  const have = S.player.cargo[o.good]?.q || 0;
  if (!have) { toast(`${GOODS[o.good].name}이(가) 없다.`); return; }
  let put = 0;
  await run(async () => {
    await fb.runTransaction(db, async tx => {
      const d = (await tx.get(ordRef())).data() || {}, x = d.o?.[uid];
      if (!x || x.at !== o.at || x.closed || Date.now() >= x.until) { put = 0; return; }
      put = Math.min(have, x.need - x.got);
      if (put > 0) tx.update(ordRef(), { [`o.${uid}.got`]: x.got + put, [`o.${uid}.by.${user.uid}`]: (x.by?.[user.uid] || 0) + put });
    });
    if (put > 0) {
      const it = S.player.cargo[o.good], pay = put * o.price, profit = pay - it.cost * put;
      it.q -= put; if (it.q <= 0) delete S.player.cargo[o.good];
      S.player.gold += pay; E.HOOK.profit(S, profit); E.save(S);
      toast(`${esc(o.name)} 상단에 ${GOODS[o.good].name} ${put}개 납품 · ${won(pay)} (${profit >= 0 ? '+' : ''}${won(profit)})`, 3600);
    } else toast('이미 다 찼거나 끝난 의뢰다.');
    await loadOrders();
  });
  ctx.full?.();
}
// 장터(here: 지금 도시의 의뢰만)·동료 › 함께에 보이는 카드
export function ordersHtml(S, here) {
  if (!user || !guild || !S) return '';
  const mine = myOrder(), list = (here ? ordersAt(S.player.city) : Object.values(orders).filter(o => o.got < o.need && Date.now() < o.until && !o.closed)).filter(o => o.uid !== user.uid);
  if (here && !list.length) return '';
  const row = o => { const have = S.player.cargo[o.good]?.q || 0, left = o.need - o.got, at = S.player.city === o.city;
    return `<div class="row" style="gap:6px;align-items:center"><span class="sp">${memberCrest(o.uid)} <b>${esc(o.name)}</b> · ${esc(CITIES[o.city].name)} ${esc(GOODS[o.good].name)} ${left}/${o.need}개 · 개당 <b class="gold">${won(o.price)}</b> <small class="dim2">${Math.max(0, Math.ceil((o.until - Date.now()) / 3600000))}시간 남음</small></span>
      ${at ? `<button class="sm ${have ? 'pri' : ''}" data-act="on-ord-fill" data-u="${esc(o.uid)}" ${have ? '' : 'disabled'}>${have ? `${Math.min(have, left)}개 납품` : '없음'}</button>` : ''}</div>`; };
  const mineHtml = mine ? `<div class="row" style="gap:6px;align-items:center"><span class="sp">내 의뢰: ${esc(CITIES[mine.city].name)} ${esc(GOODS[mine.good].name)} ${mine.got}/${mine.need}개 · 개당 ${won(mine.price)}${mine.closed ? ' · 거둠' : ''}</span>${mine.closed ? '' : '<button class="sm" data-act="on-ord-cancel">거두기</button>'}</div>` : '';
  return `<div class="sec">구매 의뢰${here ? ` · ${esc(CITIES[S.player.city].name)}` : ''}</div><div class="card" style="display:grid;gap:6px">${list.map(row).join('') || '<div class="dim2">지금 열린 의뢰가 없다.</div>'}${here ? '' : mineHtml}
    ${here ? '' : `<div class="dim2">시장에서 물건을 눌러 「구매 의뢰」를 넣는다. 대금은 미리 묶이고, 동료가 나눠 가져올 때마다 바로 치른다. 받은 물건은 그 도시 창고(없으면 수레)로. ${ORDER.days}일이 지나거나 거두면 남은 대금이 돌아온다. 한 사람 한 건.</div>`}</div>`;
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
let reloadAsked = false;
async function loadWorld() {
  const g = await fb.getDoc(worldRef());
  guild = { code: WORLD, admin: null, adminName: '', banned: [], notice: null, ...(g.exists() ? g.data() : {}) };
  E.LIVE.ev = guild.event ? { ...guild.event, until: dayEnd(guild.event.until) } : null;
  AD.onWorld();
  // 관리자가 「모두 새로고침」을 누른 뒤: 이 창이 그보다 옛 배포면 새 버전을 받으라고 한 번 알린다
  if ((guild.minBuild || 0) > BUILD && !reloadAsked) {
    reloadAsked = true;
    setTimeout(async () => {
      await modal('<h3>새 버전이 나왔다</h3><p>게임이 바뀌었다. 지금 기록을 저장하고 새 버전으로 다시 연다.</p>', [{ label: '새 버전으로 열기', cls: 'pri', value: 1 }]);
      try { await flush(); } catch (e) { /* */ }
      try { if (window.caches) for (const k of await caches.keys()) if (k.startsWith('cheonsang-')) await caches.delete(k); } catch (e) { /* */ }
      location.replace(location.pathname + '?r=' + Date.now());
    }, 500);
  }
  const n = guild.notice;
  if (n?.text && n.at > +(ls.get(K_NOTICE) || 0)) {
    ls.set(K_NOTICE, String(n.at));
    setTimeout(openNotice, 300);
  }
  ctx.full?.();   // 맨 위 띠(공지·이벤트)를 바로 보이게
}
// 공지 (v2): 모든 화면 맨 위 띠에서 이벤트와 번갈아 보이고, 누르면 전체
export const noticeText = () => guild?.notice?.text || '';
export function openNotice() {
  const n = guild?.notice; if (!n?.text) return;
  modal(`<h3>공지</h3><p style="white-space:pre-wrap">${esc(n.text)}</p><p class="dim2">${esc(guild.adminName || '관리자')} · ${new Date(n.at).toLocaleString()}</p>`);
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
  raid:    { text: '원정 본진 함락 보상', need: s => !!s?.player?.crestUnlock?.raid },
  siege:   { text: '원정 본진 함락 보상', need: s => !!s?.player?.crestUnlock?.siege },
  season:  { text: '시즌 참가 상금 받기', need: s => MEDALS(s).length > 0 },
  top3:    { text: '시즌 3위 안', need: s => MEDALS(s).some(m => m.rank <= 3) },
  tok:     { text: '인장 상점에서 사기', need: s => !!s?.player?.crestUnlock?.tok },
  admin:   { text: '관리자 전용', need: () => isAdmin(), admin: true },
};
// 진귀각(희귀품 상점·주간 경매)에서 얻는 꾸밈
for (const [k, it] of Object.entries(LUX_ITEMS)) UNLOCK['lx_' + k] = { text: it.auc ? '주간 경매에서 낙찰' : '진귀각에서 사기', need: s => !!s?.lux?.own?.[k] };
export const CREST_SHAPES = { sq: { name: '네모' }, ci: { name: '원' }, sh: { name: '방패' }, oc: { name: '팔각' }, di: { name: '마름모' }, fa: { name: '부채' },
  st: { name: '별', lock: 'season' }, se: { name: '옥새', lock: 'admin' } };
export const CREST_PATTERNS = { no: { name: '민무늬' }, ri: { name: '겹테' }, sl: { name: '빗살' }, wa: { name: '물결' }, ch: { name: '바둑' },
  sc: { name: '용비늘', lock: 'raid' }, gl: { name: '금박', lock: 'top3' }, ad: { name: '서기(瑞氣)', lock: 'admin' } };
export const CREST_TEXT = { w: { name: '흰 글자' }, k: { name: '먹 글자' }, g: { name: '금 글자', lock: 'ach10' } };
export const CREST_FRAMES = { no: { name: '테 없음' }, si: { name: '은테', lock: 'ach5' }, go: { name: '금테', lock: 'ach20' }, ja: { name: '옥테', lock: 'raid' }, al: { name: '동맹 테', lock: 'tok' }, sg: { name: '성곽 테', lock: 'siege' }, ro: { name: '어보 테', lock: 'admin' } };
const SPECIAL_COLORS = [{ c: 'linear-gradient(135deg,#f1d27a,#b8862f)', lock: 'top3', name: '황금' }, { c: 'linear-gradient(135deg,#5a2a7a,#c9a23a)', lock: 'admin', name: '자금(紫金)' }];
for (const [k, it] of Object.entries(LUX_ITEMS)) {
  if (it.kind === 'fr') CREST_FRAMES[it.key] = { name: it.name, lock: 'lx_' + k };
  else if (it.kind === 'pt') CREST_PATTERNS[it.key] = { name: it.name, lock: 'lx_' + k };
  else if (it.kind === 'co') SPECIAL_COLORS.push({ c: it.c, lock: 'lx_' + k, name: it.name });
}

const hashOf = t => [...String(t || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const firstChar = t => { const x = String(t || '').trim(); if (!x) return ''; try { return [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(x)][0].segment; } catch (e) { return [...x][0]; } };
export function crestOf(s) {
  const P = s?.player || {};
  const base = { i: firstChar(P.name) || '商', c: CREST_COLORS[hashOf(P.name) % CREST_COLORS.length], s: 'sq', p: 'no', t: 'w', f: 'no' };
  return P.crest?.i ? { ...base, ...P.crest } : base;
}
const cls = (map, k, d) => map[k] ? k : d;
// 개국 공신 (새 시대): 세상 문서의 founders [{uid, name}]. 이름 옆 🏅와 문장 금빛 테두리. 강함과는 상관없다
export const founders = () => guild?.[uf('founders')] || [];
export const isFounder = uid => !!uid && founders().some(f => f.uid === uid);
export const crestHtml = (c, big, uid) => {
  if (!c) return '';
  if (uid && isFounder(uid)) return `<span class="fdr" title="개국 공신">${crestHtml(c, big)}<i>🏅</i></span>`;
  const k = `crest sh-${cls(CREST_SHAPES, c.s, 'sq')} pt-${cls(CREST_PATTERNS, c.p, 'no')} tx-${cls(CREST_TEXT, c.t, 'w')}${big ? ' lg' : ''}`;
  return `<span class="crw fr-${cls(CREST_FRAMES, c.f, 'no')}${big ? ' lg' : ''}"><span class="${k}" style="--c:${esc(c.c || '#b8432f')}"><b>${esc(c.i || '商')}</b></span></span>`;
};
const memberCrest = uid => { const m = members.find(x => x.uid === uid); return m?.crest ? crestHtml(m.crest, false, m.uid) : ''; };
export function crestBanner(s) {
  if (!s) return '';
  return `<div class="crest-banner">${crestHtml(crestOf(s), true)}<div class="sp"><b class="serif">${esc(s.player.name)} 상단</b>${luxTitle(s) ? ` <span class="luxt">${esc(luxTitle(s))}</span>` : ''}<div class="dim2">${esc(FACTIONS[s.player.nation]?.name || '')} 출신 · 업적 ${ACH(s)}개${MEDALS(s).length ? ` · 시즌 메달 ${MEDALS(s).length}` : ''}</div></div><button class="sm" data-act="on-crest">문장</button></div>`;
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
    <div class="dim2" style="margin-top:6px">🔒 표시는 업적·원정·시즌으로 열린다. 눌러 보면 조건이 보인다.</div>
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
let rkTab = 'val';   // 순위 부문: val 상단 가치 · wk 이번 주 · lv 최고 레벨 · tw 시련의 탑
let ftab = 'talk';   // 동료 탭 안의 작은 탭: talk · rank · together · gift · admin
// 아래 동료 탭을 다시 누르면 안의 탭을 차례로 (로그인해서 탭이 보일 때만)
export function setFtab(k) { ftab = k; }
export function nextFtab() { if (!user || !guild) return false; const ks = ['talk', 'rank', 'together', 'gift']; ftab = ks[(ks.indexOf(ftab) + 1) % ks.length]; return true; }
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
    toast('관리자로 등록했다. 아래 「관리」 탭에서 쓸 수 있다.');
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
    await AD.log(clear ? '공지 내림' : `공지: ${text.slice(0, 60)}`);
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
    const ids = [];
    for (const uid of targets) ids.push((await fb.addDoc(fb.collection(db, 'guilds', WORLD, 'gifts'), { from: 'admin', fromName: '운영자', to: uid, kind, key, n, cost: 0, at: Date.now(), era: ERA })).id);
    await AD.log(`운영 선물 ${giftText(g)} → ${to === 'all' ? `모두 ${targets.length}명` : nameOf(to)}`, to === 'all' ? null : to, { k: 'gift', ids });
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
    await AD.log(`시즌 ${season.n} ${label}`);
    await loadSeason();
    toast(kind === 'end' ? '시즌을 끝냈다.' : '시즌을 7일 연장했다.');
  });
}
async function adminExp() {
  const ok = await modal('<h3>이번 주 원정 다시 세우기</h3><p>이번 주 요새를 처음 상태로 되돌린다. 지금까지의 보급·공격·보상 기록은 사라진다.</p>', [{ label: '취소', value: false }, { label: '다시 세우기', value: true, cls: 'warn' }]);
  if (!ok) return;
  await run(async () => { const b = expBasis(prevExp); await fb.setDoc(expRef('x' + weekNo()), SG.makeExpedition(weekNo(), b.n, b.basis)); await loadExp(); await AD.log('원정 다시 세우기'); toast('원정을 다시 세웠다.'); });
}
async function adminRooms() {
  const ok = await modal('<h3>협동방 정리</h3><p>열려 있는 협동 전투방을 모두 닫는다. 싸우는 중인 방도 끊긴다.</p>', [{ label: '취소', value: false }, { label: '모두 닫기', cls: 'warn', value: true }]);
  if (!ok) return;
  await run(async () => { getRtdb(); await fb.dbRemove(fb.dbRef(rtdb, 'rooms/' + RT)); await fb.dbRemove(fb.dbRef(rtdb, 'coop/' + RT)); await AD.log('협동방 모두 닫기'); toast('협동방을 정리했다.'); });
}
async function adminView(uid) {
  await run(async () => {
    const d = unpre((await fb.getDoc(fb.doc(db, 'users', uid))).data() || {}) || {};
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
    await AD.log('기록 초기화', uid);
    await refresh(false);
    toast('초기화했다.');
  });
}
async function adminDrop(uid) {
  await run(async () => { await fb.deleteDoc(fb.doc(db, 'guilds', WORLD, 'members', uid)); await AD.log('순위 정보 지우기', uid); await refresh(false); toast('순위 정보를 지웠다. 그 사람이 다시 저장하면 새로 올라온다.'); });
}
async function adminBan(uid, on) {
  if (on) {
    const ok = await modal(`<h3>${esc(nameOf(uid))} 내보내기</h3><p>이 계정은 순위·선물·원정·시즌·협동에 참여할 수 없게 된다 (혼자 하기와 클라우드 저장은 그대로). 나중에 다시 허용할 수 있다.</p>`, [{ label: '취소', value: false }, { label: '내보내기', cls: 'warn', value: true }]);
    if (!ok) return;
  }
  await run(async () => {
    await fb.updateDoc(worldRef(), { banned: on ? fb.arrayUnion(uid) : fb.arrayRemove(uid), [`bannedName.${uid}`]: on ? nameOf(uid) : null });
    if (on) try { await fb.deleteDoc(fb.doc(db, 'guilds', WORLD, 'members', uid)); } catch (e) { /* */ }
    await AD.log(on ? '내보내기' : '다시 허용', uid);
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
    await AD.log(`시즌 ${season.n} ${T[0]}`);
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
  for (const k of ['eg', 'ei', 'es', 'est', 'edr', 'emf', 'emv', 'erk', 'egr', 'elv', 'elw']) delete form[k];
  const nat = Object.keys(FACTIONS).map(f => `<option value="${f}">${esc(FACTIONS[f].name)}</option>`).join('');
  const inp = (f, ph) => `<input data-f="${f}" type="number" placeholder="${ph}" style="width:100%">`;
  const v = await modal(`<h3>${esc(nameOf(uid))} 기록 고치기</h3>
    <p class="dim2">빈칸은 그대로. 돈·재료·공적은 더하거나(+) 뺀다(−). 그 사람이 다음에 접속하면(접속 중이면 몇 분 안에) 적용된다.</p>
    <div class="admform">
      <label>돈 ±</label>${inp('eg', '예: 50000 또는 -1000')}
      <label>${esc(MATS.iron?.name || '쇠')} ±</label>${inp('ei', '0')}
      <label>${esc(MATS.spirit?.name || '영석')} ±</label>${inp('es', '0')}
      <label>${esc(MATS.star?.name || '별')} ±</label>${inp('est', '0')}
      <label>${esc(MATS.dragon?.name || '용린')} ±</label>${inp('edr', '0')}
      <label>공적 나라</label><select data-f="emf">${nat}</select>
      <label>공적 ±</label>${inp('emv', '0')}
      <label>관직 바닥 (0~4)</label>${inp('erk', '그 나라 관직을 이 단계 아래로 안 내림')}
      <label>상단 등급 (1~10)</label>${inp('egr', '이 등급까지 올림')}
      <label>레벨 맞추기</label>${inp('elv', `1~${MAX_LEVEL}`)}
      <label>레벨 대상</label><select data-f="elw"><option value="hero">주인공만</option><option value="party">출전 파티</option><option value="all">용병 전원</option></select>
    </div>`, [{ label: '취소', value: false }, { label: '보내기', cls: 'pri', value: true }]);
  if (!v) return;
  const n = k => { const x = Math.round(+(form[k] || 0)); return Number.isFinite(x) ? x : 0; };
  const ops = [];
  if (n('eg')) ops.push({ k: 'gold', v: n('eg') });
  for (const [f, m] of [['ei', 'iron'], ['es', 'spirit'], ['est', 'star'], ['edr', 'dragon']]) if (n(f) && MATS[m]) ops.push({ k: 'mat', m, v: n(f) });
  if (n('emv')) ops.push({ k: 'merit', f: form.emf || Object.keys(FACTIONS)[0], v: n('emv') });
  if (form.erk !== undefined && form.erk !== '') ops.push({ k: 'rank', f: form.emf || Object.keys(FACTIONS)[0], v: Math.max(0, Math.min(4, n('erk'))) });
  if (n('egr')) ops.push({ k: 'grade', v: Math.max(1, Math.min(10, n('egr'))) - 1 });
  if (n('elv')) ops.push({ k: 'lv', who: form.elw || 'hero', v: Math.max(1, Math.min(MAX_LEVEL, n('elv'))) });
  if (!ops.length) { toast('고칠 것이 없다.'); return; }
  await sendAdm(uid, ops, `기록 고치기 ${ops.length}건`);
}
async function sendAdm(uid, ops, what, inner = false) {
  const go = async () => {
    const ref = fb.doc(db, 'users', uid), d = unpre((await fb.getDoc(ref)).data() || {}) || {};
    const q = [...(d.adm || []), { id: 'a' + Date.now().toString(36), at: Date.now(), ops }].slice(-10);   // 쌓아 두면 차례로 적용
    await fb.setDoc(ref, pre({ adm: q }), { merge: true });
    if (!inner) await AD.log(what, uid, AD.canUndo(ops) ? { k: 'adm', ops } : null);
    toast(`${nameOf(uid)}에게 ${what}을(를) 보냈다.`, 3600);
  };
  if (inner) await go(); else await run(go);
}
async function adminBackups(uid) {
  let d = {};
  try { d = unpre((await fb.getDoc(fb.doc(db, 'users', uid))).data() || {}) || {}; } catch (e) { toast(e?.code ? errText(e) : '읽지 못했다.'); return; }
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
  if (!user || !db || admBusy) return;   // 시험판은 t_adm 칸을 쓴다 (myDoc이 걸러 읽음)
  const S = ctx.getS(); if (!S || S.owner !== user.uid) return;
  if (S.player.travel || document.querySelector('#battle:not([hidden])')) return;   // 이동·전투 중에는 미룬다
  admBusy = true;
  try {
    const d = (await myDoc()) || {};
    await AD.onMyDoc(d, S).catch(() => {});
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
        notes.push(`${o.who === 'all' ? '용병 전원' : o.who === 'party' ? '출전 파티' : '주인공'} Lv${o.v}`);
      }
      if (o.k === 'mythgear') { const out = {}; for (let i = 0; i < (o.v || 1); i++) giveMythGear(cur, out, '운영자', Math.max(...cur.units.map(u => u.lv))); notes.push(`신화 장비 ${o.v || 1}개`); }
      if (o.k === 'itemdel') {
        const bi = (P.bag || []).findIndex(it => it.id === o.id);
        let nm = null;
        if (bi >= 0) nm = P.bag.splice(bi, 1)[0].nm;
        else for (const u of cur.units) for (const k of Object.keys(u.eq || {})) if (u.eq[k]?.id === o.id) { nm = u.eq[k].nm; u.eq[k] = null; }
        if (nm !== null) notes.push(`장비 회수: ${nm || '신화 장비'}`);
      }
      if (o.k === 'restore' && d[o.slot]?.json) {
        try { const b = JSON.parse(d[o.slot].json); if (b.owner === user.uid || !b.owner) { b.owner = user.uid; b.player.admDone = [...(P.admDone || [])]; cur = b; notes.push(`${new Date(d[o.slot].at).toLocaleString()} 기록으로 되돌림`); } } catch (e) { /* */ }
      }
    }
    cur.player.admDone = [...(cur.player.admDone || []), ...q.map(a => a.id)].slice(-30);
    if (notes.length) E.logAct(cur, 'adm', `운영자 조치: ${notes.join(', ')}`.slice(0, 120));
    await setMine({ adm: [] }).catch(() => {});
    if (cur !== S) { E.migrate(cur); ctx.setS(cur); } else { E.save(S); ctx.render(); }
    if (notes.length) modal(`<h3>운영자 조치</h3><p>운영자가 기록을 고쳤다.</p><p>${notes.map(esc).join('<br>')}</p>`);
  } catch (e) { /* 다음에 다시 */ } finally { admBusy = false; }
}
// 내 기기: 하루에 한 번 백업 (3칸을 돌려 쓴다, 너무 크면 건너뜀)
async function backupDaily(json) {
  try {
    if (json.length > 250000) return;
    const d = (await myDoc()) || {};
    const slots = BK_SLOTS.map(k => ({ k, at: d[k]?.at || 0 }));
    const newest = Math.max(...slots.map(x => x.at));
    if (Date.now() - newest < 20 * 3600000) return;
    const oldest = slots.sort((a, b) => a.at - b.at)[0].k;
    await setMine({ [oldest]: { at: Date.now(), json } });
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
    await loadWorld(); await AD.log(hours ? `대화 ${hours}시간 금지` : '대화 금지 풀기', uid); toast(hours ? `${nameOf(uid)}의 대화를 ${hours}시간 막았다.` : `${nameOf(uid)}의 대화 금지를 풀었다.`);
  });
}

// ---------- v0.33 관리자: 기간 이벤트 ----------
export const EVENT_KINDS = { exp: ['경험치', 2], gold: ['전투 돈', 1.5], drop: ['장비 드롭', 2], trade: ['장사 이익', 1.3] };
async function adminEvent(stop) {
  if (stop) { await run(async () => { await fb.updateDoc(worldRef(), { event: null }); await loadWorld(); await AD.log('이벤트 끝냄'); toast('이벤트를 끝냈다.'); }); return; }
  const on = Object.keys(EVENT_KINDS).filter(k => form['ev_' + k] === '1'), days = +(form.evd || 3);
  if (!on.length) { toast('켤 배율을 하나 이상 고르세요.'); return; }
  const name = (form.evn || '').trim().slice(0, 30) || on.map(k => `${EVENT_KINDS[k][0]} ${EVENT_KINDS[k][1]}배`).join(' · ');
  const ev = { name, until: dayEnd(Date.now() + days * DAY), at: Date.now() };
  for (const k of on) ev[k] = EVENT_KINDS[k][1];
  const ok = await modal(`<h3>기간 이벤트</h3><p>「${esc(name)}」<br>${on.map(k => `${EVENT_KINDS[k][0]} ×${EVENT_KINDS[k][1]}`).join(', ')} · 실제 시간 ${days}일 (${endLabel(dayEnd(Date.now() + days * DAY))} 끝)</p>`, [{ label: '취소', value: false }, { label: '시작', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => { await fb.updateDoc(worldRef(), { event: ev }); await loadWorld(); await AD.log(`이벤트 「${name}」 ${days}일`); toast('이벤트를 시작했다.'); });
}
export const liveEvent = () => { const e = guild?.event && { ...guild.event, until: dayEnd(guild.event.until) }; return e && e.until > Date.now() ? e : null; };
export const muteUntil = () => (user && guild?.muted?.[user.uid]) || 0;

export function adminHtml(sec) {
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`;
  const list = [...allMembers].sort((a, b) => (b.at || 0) - (a.at || 0));
  const eraTag = m => ({ ok: '', unver: ' <span class="tag">확인 전 · 다음 저장 때 순위에 나옴</span>', old: ' <span class="tag war">지난 시대·옛 버전</span>' })[memberEra(m)];
  const ev = liveEvent(), sel = (f, opts) => `<select data-f="${f}">${opts.map(([v, t]) => opt(v, t, form[f])).join('')}</select>`;
  const evCard = `<div class="card" style="display:grid;gap:6px"><b>기간 이벤트</b>
      ${ev ? `<div class="row" style="gap:6px"><span class="sp gold">진행 중: 「${esc(ev.name)}」 · ${new Date(ev.until).toLocaleString()}까지</span><button class="sm warn" data-act="on-adm-ev" data-stop="1">끝내기</button></div>` : ''}
      <div class="admform">${Object.entries(EVENT_KINDS).map(([k, [n, x]]) => `<label>${n} ×${x}</label>${sel('ev_' + k, [['', '끔'], ['1', '켬']])}`).join('')}
        <label>기간</label>${sel('evd', [['1', '1일'], ['3', '3일'], ['7', '7일']])}
        <label>이름 (선택)</label><input data-f="evn" maxlength="30" placeholder="예: 추석 맞이 잔치" value="${esc(form.evn || '')}"></div>
      <button class="sm pri" data-act="on-adm-ev">${ev ? '새 이벤트로 바꾸기' : '이벤트 시작'}</button>
      <div class="dim2">모두의 화면 위에 띠로 보인다. 실제 시간 기준.</div></div>`;
  if (sec === 'status') return adminStats();
  if (sec === 'people') return `    <div class="card" style="display:grid;gap:4px">
      <b>동료 ${allMembers.length}명</b> <span class="dim2">이번 시대 ${members.length} · 확인 전 ${allMembers.filter(m => memberEra(m) === 'unver').length} · 지난 시대·옛 버전 ${allMembers.filter(m => memberEra(m) === 'old').length}</span>
      ${list.map(m => `<div style="border-top:1px solid var(--line);padding:5px 0;display:grid;gap:4px">
        <div class="row" style="gap:6px;align-items:center">${crestHtml(m.crest, false, m.uid)}<span class="sp"><b>${esc(m.name)}</b>${eraTag(m)} <span class="dim2">${esc(m.acct || '')} · ${ago(m.at)} · ${esc((m.uid || '').slice(0, 6))}</span></span></div>
        <div class="row" style="gap:4px;flex-wrap:wrap"><button class="sm" data-act="on-adm-view" data-uid="${esc(m.uid)}">기록 보기</button><button class="sm" data-act="ad-log" data-uid="${esc(m.uid)}">활동 기록</button><button class="sm" data-act="on-adm-drop" data-uid="${esc(m.uid)}">순위 정보 지우기</button><button class="sm pri" data-act="on-adm-edit" data-uid="${esc(m.uid)}">기록 고치기</button><button class="sm" data-act="on-adm-bk" data-uid="${esc(m.uid)}">백업</button>${guild.muted?.[m.uid] > Date.now() ? `<button class="sm" data-act="on-adm-mute" data-uid="${esc(m.uid)}" data-h="0">대화 금지 풀기</button>` : `<button class="sm" data-act="on-adm-mute" data-uid="${esc(m.uid)}" data-h="1">대화 1시간 금지</button><button class="sm" data-act="on-adm-mute" data-uid="${esc(m.uid)}" data-h="24">하루 금지</button>`}<button class="sm warn" data-act="on-adm-reset" data-uid="${esc(m.uid)}">기록 초기화</button>${m.uid === user.uid ? '' : `<button class="sm warn" data-act="on-adm-ban" data-uid="${esc(m.uid)}">내보내기</button>`}</div></div>`).join('')}
      ${(guild.banned || []).length ? `<b style="margin-top:6px">내보낸 계정</b>${guild.banned.map(u => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${esc(guild.bannedName?.[u] || u.slice(0, 6))}</span><button class="sm" data-act="on-adm-view" data-uid="${esc(u)}">기록 보기</button><button class="sm" data-act="on-adm-unban" data-uid="${esc(u)}">다시 허용</button></div>`).join('')}` : ''}
    </div>`;
  if (sec === 'content') return `${evCard}
    <div class="card" style="display:grid;gap:6px">
      <b>시즌</b>
      ${seasonActive() ? `<div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">시즌 ${season.n} · ${new Date(season.endAt).toLocaleString()} 끝남</span><button class="sm" data-act="on-adm-season" data-k="week">7일 연장</button><button class="sm warn" data-act="on-adm-season" data-k="end">지금 끝내기</button></div>`
        : '<div class="row" style="gap:6px"><span class="sp dim2">진행 중인 시즌 없음</span><button class="sm pri" data-act="on-season-start">새 시즌 시작</button></div>'}
      <div class="row" style="gap:6px;flex-wrap:wrap">${season ? `<button class="sm warn" data-act="on-adm-sx" data-k="reset">점수만 0으로</button>${season.results ? '<button class="sm" data-act="on-adm-sx" data-k="reopen">끝난 시즌 되돌리기</button>' : ''}<button class="sm warn" data-act="on-adm-sx" data-k="del">시즌 삭제</button>` : ''}<button class="sm" data-act="on-adm-shist">지난 시즌 보기</button></div>
      <b>개국 공신</b>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">${founders().length ? founders().map(f => '🏅 ' + esc(f.name)).join(' · ') : '아직 없음'}</span><button class="sm" data-act="on-adm-founders">지난 시대 상위 3 정하기</button></div>
      <b>이번 주 원정</b>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="sp">${exp ? `${esc(xName(exp))} · ${exp.n}명 기준 · 남은 ${Math.ceil(exp.left[Math.min(3, exp.stage)] || 0)}` : '없음'}</span><button class="sm warn" data-act="on-adm-raid">다시 세우기</button></div>
      <b>협동방</b>
      <div class="row" style="gap:6px"><span class="sp dim2">열린 방 ${Object.keys(openRooms || {}).length}개</span><button class="sm" data-act="on-adm-rooms">모두 닫기</button></div>
    </div>`;
  return `    <div class="card" style="display:grid;gap:6px">
      <b>공지</b>
      <textarea data-f="notice" rows="3" maxlength="300" placeholder="모두에게 보일 공지 (새 공지는 접속하면 한 번 뜨고, 화면 맨 위 띠에서 이벤트와 번갈아 계속 보인다)" style="width:100%;box-sizing:border-box">${esc(form.notice ?? guild.notice?.text ?? '')}</textarea>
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
    </div>`;
}

export async function refresh(render = true) {
  if (!user || !db) return;
  try {
    await loadWorld();
    if (!isBanned()) {
      const read = async () => { allMembers = (await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'members'))).docs.map(d => TEST ? d.data().t : d.data()).filter(m => m?.uid); return allMembers.filter(m => memberEra(m) === 'ok'); };   // 이번 시대 기록만 (확인 표시 ev가 있는 것)
      members = await read();
      // 내 정보가 아직 없으면 지금 올리고 다시 읽는다
      if (!members.some(m => m.uid === user.uid)) {
        const main = ctx.getS() || E.load();
        if (main?.owner === user.uid) { await pushProfile(main); members = await read(); }
      }
      { // 내 흐름: 서버(동료 요약)·저장(아직 못 올린 것)·메모리 중 더 새것을 합친다
        const me = members.find(m => m.uid === user.uid), sv = me?.mk || { f: {}, feed: [] }, cur = ctx.getS() || E.load(), loc = cur?.owner === user.uid ? cur.mkf : null;
        const lf = { ...(loc?.f || {}), ...pendingFlow(myFlow.f, loc?.f) }, ft = x => x?.[0]?.t || 0;
        const feeds = [sv.feed, loc?.feed, myFlow.feed].filter(Boolean).sort((a, b) => ft(b) - ft(a));
        const late = pendingFlow(lf, sv.f);
        myFlow = { f: { ...(sv.f || {}), ...late }, feed: feeds[0] || [] };
        if (Object.keys(late).length && cur?.owner === user.uid) pushProfile(cur).catch(() => {});   // 지난번에 못 올린 거래를 바로 알린다
      }
      startMkTimer(read); setTimeout(aucSettle, 4000);
      const gs = TEST ? null : await fb.getDocs(fb.query(fb.collection(db, 'guilds', WORLD, 'gifts'), fb.where('to', '==', user.uid)));
      gifts = gs ? gs.docs.map(d => ({ id: d.id, ...d.data() })).filter(g => g.era === ERA).sort((a, b) => a.at - b.at) : [];
      await loadExp().catch(() => {});
      await loadOrders().catch(() => {});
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
    if (SO.started() || (AD.maintOn?.() && !isAdmin())) return;   // 점검 중에는 접속 표시·대화를 켜지 않는다
    SO.start({
      fb, rtdb: getRtdb(), uid: user.uid, ctx: { ...ctx, badge: navBadge }, crestHtml,
      me: () => { const S = ctx.getS(); return S ? { name: S.player.name, crest: crestOf(S), lux: luxTitle(S), city: S.player.city, lv: Math.round(Math.max(...S.units.map(u => u.lv))) } : null; },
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
export const chatBadge = () => SO?.badge?.() || 0;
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
    <div class="dim2">인장은 함께할 때만 얻는다: 협동 승리(둘 이상, 사람이 많을수록 더), 원정 보상, 내 지원군을 빌려 간 동료의 감사(하루 3번), 하루 첫 선물.</div></div>`;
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
  if (TEST) { toast('시험판에서는 선물을 보낼 수 없다.'); return; }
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
      await fb.addDoc(fb.collection(db, 'guilds', WORLD, 'gifts'), { from: user.uid, fromName: S.player.name, to, kind, key, n, cost, at: Date.now(), era: ERA });
      toast(`${m.name}에게 ${giftText({ kind, key, n })}을(를) 보냈다.`);
      if (addTokens(S, 1, 'gift')) { E.save(S); toast('하루 첫 선물 · 인장 +1', 2500); }
    } catch (e) { take(-1); E.save(S); throw e; }
  });
}
export const giftText = g => g.kind === 'gold' ? won(g.n) : g.kind === 'mat' ? `${MATS[g.key]?.name || g.key} ${g.n}개` : g.kind === 'box' ? `${BOX[g.key]?.name || '상자'} ${g.n}개` : g.kind === 'item' ? `장비 「${g.key}」` : `${GOODS[g.key]?.name || g.key} ${g.n}개`;
const giftItemOf = g => { try { const it = JSON.parse(g.item || 'null'); return it && typeof it === 'object' && ['w', 'h', 'a', 'r'].includes(it.slot) ? it : null; } catch (e) { return null; } };
// 가방의 장비를 동료에게 (v0.18)
export async function giftItem(id) {
  { const it0 = ctx.getS()?.player.bag.find(x => x.id === id); if (it0?.bound || it0?.g === 5) { toast('신화 장비는 주인에게 묶여 있어 보낼 수 없다.'); return; } }
  if (TEST) { toast('시험판에서는 선물을 보낼 수 없다.'); return; }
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
      await fb.addDoc(fb.collection(db, 'guilds', WORLD, 'gifts'), { from: user.uid, fromName: S.player.name, to, kind: 'item', era: ERA, key: itemName(it) || '장비', n: 1, cost: 0, item: JSON.stringify(it), at: Date.now() });
      toast(`${nameOf(to)}에게 「${itemName(it)}」을(를) 보냈다.`);
    } catch (e) { S.player.bag.push(it); E.save(S); throw e; }
  });
}

export async function claimGift(id) {
  const S = ctx.getS(), g = gifts.find(x => x.id === id);
  if (!S || !g) return;
  if (g.kind === 'item') {
    if (!giftItemOf(g) || giftItemOf(g).g === 5) { toast('받을 수 없는 장비다.'); return; }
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
    else if (g.kind === 'item') { const it = giftItemOf(g); delete it.lock; it.id = Math.random().toString(36).slice(2, 10); if (!E.getGear(S, it)) S.player.bag.push(it); }
    else if (g.kind === 'box') { const out = {}; for (let k = 0; k < Math.min(5, g.n); k++) E.openBox(S, +g.key || 1, out, { src: `${g.fromName}의 선물` }); setTimeout(() => modal(`<h3>상자를 열었다</h3>${itemsHtml(out.items)}`), 300); }
    else if (GOODS[g.key]) { const it = S.player.cargo[g.key] || (S.player.cargo[g.key] = { q: 0, cost: 0 }); it.cost = Math.round((it.cost * it.q + (g.cost || GOODS[g.key].base) * g.n) / (it.q + g.n)); it.q += g.n; }
    else if (MATS[g.key]) S.player.mats[g.key] = (S.player.mats[g.key] || 0) + g.n;   // 2026-12-16 모르는 선물이 짐에 「undefined」로 들어가 화면이 멈추던 것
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
const okFlow = f => !members.length || members.some(m => m.uid === f.uid);   // 이번 시대 동료의 점수만 (지난 시대 기록이 섞여 올린 점수는 뺀다)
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
// 새 시대 · 하루 점수 체감: 하루(한국 날짜) 목표까지는 그대로, 목표~2배는 50%, 그 위는 10%. 오래 붙잡는 것보다 매일 들어오는 게 낫게
export const SEASON_DAY = { goal: 10, steps: [[1, 1], [2, 0.5], [Infinity, 0.1]] };
export function seasonDim(R, v, day = E.kstDay()) {
  if (R.dday !== day) { R.dday = day; R.draw = 0; }
  let left = v, out = 0, raw = R.draw || 0;
  for (const [upto, k] of SEASON_DAY.steps) {
    const room = Math.max(0, upto * SEASON_DAY.goal - raw), take = Math.min(left, room);
    out += take * k; raw += take; left -= take;
    if (left <= 0) break;
  }
  R.draw = raw;
  return out;
}
export function seasonAdd(s, kind, units) {   // 다른 모듈에서도 부른다
  if (!s || !seasonActive() || !user) return;
  const R = run_(s); if (!R) return;
  const v = seasonDim(R, units ?? SEASON_PTS[kind] ?? 0);
  R.pts = Math.round((R.pts + v) * 100) / 100;
  if (kind === 'trade') R.trade = Math.round((R.trade + v) * 100) / 100; else R.deeds = Math.round((R.deeds + v) * 100) / 100;
}
const ptsText = v => Math.round(v * 10).toLocaleString();   // 화면에는 ×10 정수로

async function loadSeason() {
  if (!guild || TEST) { season = null; flows = []; return; }   // 시험판은 시즌 없음
  const all = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season'));
  const list = all.docs.map(d => ({ sid: d.id, ...d.data() })).filter(x => x.era === ERA).sort((a, b) => b.startAt - a.startAt);   // 이번 시대 시즌만
  season = list[0] || null;
  if (!season) { flows = []; return; }
  if (!season.results && season.endAt) season.endAt = dayEnd(season.endAt);   // 예전 시즌도 마지막 날 23:59(한국)에 맞춘다
  const fs = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season', season.sid, 'flow'));
  flows = fs.docs.map(d => ({ uid: d.id, ...d.data() })).filter(okFlow);
  const mine = flows.find(x => x.uid === user.uid);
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
let mkTimer = null;
function startMkTimer(read) {   // 동료 흐름·깃발: 2분마다 다시 읽는다
  clearInterval(mkTimer);
  mkTimer = setInterval(async () => { if (!user || !guild || document.hidden) return; try { members = await read(); await loadOrders(); } catch (e) { /* */ } aucSettle(); }, 120000);
}
function pendingFlow(local, server = {}) { const o = {}; for (const [k, x] of Object.entries(local)) if (!server[k] || x.t > server[k].t) o[k] = x; return o; }
function startFlowTimer() {
  clearInterval(flowTimer);
  flowTimer = setInterval(async () => {
    if (!user || !guild || !seasonActive() || document.hidden) return;
    try {
      const fs = await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'season', season.sid, 'flow'));
      flows = fs.docs.map(d => ({ uid: d.id, ...d.data() })).filter(okFlow);
    } catch (e) { /* */ }
  }, 120000);
}
// 시세에 더할 동료들의 흐름 (나는 빼고) — 시즌 동안 모두에게
// 신화 (새 시대): 소식판에 알리고, 천하에서 처음이면 「천하 최초」 업적(칭호). 먼저 쓴 사람이 이긴다 (거래)
const FIRST_ACH = { unit: 'first_myth_unit', gear: 'first_myth_gear' };
E.HOOK.myth = (s, kind, name) => {
  news(kind === 'unit' ? `${name}을(를) 신화로 올렸다!` : `신화 장비 「${name}」을(를) 얻었다!`);
  if (!user || !guild || !db) return;
  const ref = raidRef('first_' + kind);
  fb.runTransaction(db, async tx => {
    const r = await tx.get(ref);
    if (r.exists()) return false;
    tx.set(ref, { uid: user.uid, name: s.player.name, what: name, at: Date.now() });
    return true;
  }).then(won => {
    if (!won) return;
    const S = ctx.getS(); if (!S) return;
    E.unlock(S, FIRST_ACH[kind]); E.save(S);
    news(`천하 최초! ${kind === 'unit' ? '처음으로 신화 용병을 거느렸다' : '처음으로 신화 장비를 손에 넣었다'}.`);
    toast(`천하 최초! 칭호 「${kind === 'unit' ? '천하 최초 신화' : '천하 최초 신물'}」`, 5000);
  }).catch(() => {});
};
// ---------- 진귀각 주간 경매 (새 시대: 후반 돈 쓸 곳) ----------
// 세상 문서 raid/auc_<주>에 { lots: { 물건: { bid, uid, name, at } } }. 부른 값은 곧바로 내 돈에서 맡겨 두고(s.auc.held),
// 남이 더 높게 부르면 내 화면이 맡긴 돈을 돌려받는다. 월요일이 지나면 가장 높게 부른 사람이 가져간다(낙찰은 세상 소식에).
const aucRef = w => raidRef('auc_' + w);
let auc = null, aucAt = 0, settling = false;
const aucMin = (k, top) => top ? Math.ceil(top.bid * (1 + LUX.aucStep) / 1000) * 1000 : LUX_ITEMS[k].start;
async function aucLoad() {
  if (!db || !guild) return null;
  const w = realWeek(); aucAt = Date.now();
  try { const d = await fb.getDoc(aucRef(w)); auc = { w, lots: d.exists() ? d.data().lots || {} : {} }; } catch (e) { /* */ }
  return auc;
}
export async function aucSettle() {
  const S = ctx.getS(); if (!S?.auc || !user || !db || !guild || settling) return;
  settling = true;
  try {
    const A = S.auc, done = A.w < realWeek();
    const d = await fb.getDoc(aucRef(A.w)); const lots = d.exists() ? d.data().lots || {} : {};
    let changed = false;
    for (const [k, amt] of Object.entries(A.held || {})) {
      const it = LUX_ITEMS[k], top = lots[k];
      if (top?.uid !== user.uid) { S.player.gold += amt; delete A.held[k]; changed = true; toast(`경매 「${it?.name || k}」 — 더 높은 값이 나와 맡긴 ${won(amt)}을 돌려받았다.`, 4000); }
      else if (done) {
        delete A.held[k]; luxEnsure(S).own[k] = 1; changed = true;
        const t = luxSpend(S, amt);
        E.log(S, `[진귀각] 주간 경매에서 「${it.name}」을(를) ${won(amt)}에 낙찰받았다.`);
        news(`주간 경매에서 「${it.name}」을(를) ${won(amt)}에 낙찰받았다!${t ? ` 칭호 「${t}」` : ''}`);
        toast(`낙찰! 「${it.name}」 — ${it.kind === 'ti' ? '진귀각에서 칭호로 고를 수 있다' : '문장 고르기에서 쓸 수 있다'}`, 5000);
      }
    }
    if (done && !Object.keys(A.held || {}).length) { delete S.auc; changed = true; }
    if (changed) { E.save(S); ctx.full?.(); }
  } catch (e) { /* */ }
  settling = false;
}
// 진귀각 물건 미리보기: 문장에 씌워 보거나 칭호 글자
export function luxPreview(S, it) {
  if (it.kind === 'ti') return `<span class="luxt">${esc(it.name)}</span>`;
  const c = crestOf(S);
  return crestHtml(it.kind === 'fr' ? { ...c, f: it.key } : it.kind === 'pt' ? { ...c, p: it.key } : { ...c, c: it.c });
}
const KIND = { fr: '문장 테', pt: '문장 무늬', co: '문장 바탕색', ti: '칭호' };
export const luxKind = it => KIND[it.kind] || '';
export function aucHtml(S, rerender) {
  if (!user || !guild) return '<div class="dim2">로그인하면 동료들과 주간 경매에 낄 수 있다.</div>';
  const w = realWeek();
  if (auc?.w !== w || Date.now() - aucAt > 30000) aucLoad().then(() => { aucSettle(); rerender?.(); });
  else if (S.auc) aucSettle();
  const lots = auc?.w === w ? auc.lots : null;
  const left = ((w + 1) * 7 - 3) * 86400e3 - 9 * 3600e3 - Date.now();
  const lt = left > 86400e3 ? `${Math.floor(left / 86400e3)}일 ${Math.floor(left % 86400e3 / 3600e3)}시간` : `${Math.max(0, Math.floor(left / 3600e3))}시간 ${Math.max(0, Math.floor(left % 3600e3 / 60e3))}분`;
  const rows = aucLots(w).map(k => {
    const it = LUX_ITEMS[k], top = lots?.[k], mine = top?.uid === user.uid, own = !!S.lux?.own?.[k];
    return `<div class="luxrow"><span class="lxpv">${luxPreview(S, it)}</span><span class="sp"><b>${esc(it.name)}</b> <span class="dim2">${luxKind(it)}${own ? ' · 가지고 있음' : ''}</span>
      <div class="stat">${!lots ? '불러오는 중…' : top ? `지금 <b class="gold">${won(top.bid)}</b> · ${mine ? '<b class="up">내가 가장 높다</b>' : esc(top.name)}` : '아직 부른 사람 없음'}${lots && !mine && !own ? ` · <b>${won(aucMin(k, top))}</b>부터` : ''}</div></span>
      <button class="sm ${mine || own ? '' : 'pri'}" data-act="on-auc-bid" data-k="${k}" ${!lots || mine || own || !luxOpen(S) ? 'disabled' : ''}>${own ? '보유' : mine ? '최고가' : '부르기'}</button></div>`;
  }).join('');
  return `<div class="dim2">이번 주 경매 · 남은 시간 ${lt}</div><div class="hint">월요일 0시에 가장 높게 부른 상단이 가져간다. 부른 값은 맡겨 두고, 더 높은 값이 나오면 돌려받는다.</div>${rows}`;
}
async function aucBid(k) {
  const S = ctx.getS(), it = LUX_ITEMS[k], w = realWeek();
  if (!S || !user || !guild || !it?.auc) return;
  if (!luxOpen(S)) return toast(`주인공 Lv${LUX.open}부터 낄 수 있다.`);
  if (!aucLots(w).includes(k)) return toast('이번 주 경매 물건이 아니다.');
  if (S.lux?.own?.[k]) return toast('이미 가지고 있다.');
  await aucSettle();
  if (S.auc && S.auc.w !== w) return toast('지난주 경매를 정산하는 중이다. 잠시 뒤에 다시.');
  await aucLoad();
  const top = auc?.lots?.[k];
  if (top?.uid === user.uid) return toast('이미 가장 높게 불렀다.');
  const min = aucMin(k, top), opts = [min, Math.round(min * 1.2 / 1000) * 1000, Math.round(min * 1.5 / 1000) * 1000];
  const amt = await modal(`<h3>주간 경매 · ${esc(it.name)}</h3><p style="text-align:center">${luxPreview(S, it)}</p>
    <p>${top ? `지금 가장 높은 값 <b class="gold">${won(top.bid)}</b> (${esc(top.name)})` : `시작값 ${won(it.start)}`}. 얼마를 부를까?</p>
    <p class="dim2">부른 값은 곧바로 맡겨 둔다. 남이 더 높게 부르면 돌려받는다. 가진 돈 ${won(S.player.gold)}.</p>`,
    [{ label: '그만두기', value: false }, ...opts.map((v, i) => ({ label: `${won(v)}${i ? ` (+${i === 1 ? 20 : 50}%)` : ''}`, cls: i ? '' : 'pri', value: v }))]);
  if (!amt) return;
  if (S.player.gold < amt) return toast('돈이 모자란다.');
  const ref = aucRef(w);
  let res = false;
  try {
    res = await fb.runTransaction(db, async tx => {
      const r = await tx.get(ref), lots = r.exists() ? r.data().lots || {} : {}, cur = lots[k];
      if (cur?.uid === user.uid) return 'mine';
      if (amt < aucMin(k, cur)) return 'low';
      const v = { bid: amt, uid: user.uid, name: S.player.name, at: Date.now() };
      if (r.exists()) tx.update(ref, { ['lots.' + k]: v }); else tx.set(ref, { w, lots: { [k]: v } });
      return 'ok';
    });
  } catch (e) { return toast('경매장에 닿지 못했다. 잠시 뒤에 다시.'); }
  if (res !== 'ok') { await aucLoad(); ctx.full?.(); return toast(res === 'low' ? '그사이 누가 더 높게 불렀다. 다시 불러 보자.' : '이미 가장 높게 불렀다.'); }
  S.player.gold -= amt; (S.auc ??= { w, held: {} }).held[k] = amt; E.log(S, `[진귀각] 주간 경매 「${it.name}」에 ${won(amt)}을 불렀다.`); E.save(S);
  if (auc?.w === w) auc.lots[k] = { bid: amt, uid: user.uid, name: S.player.name, at: Date.now() };
  toast(`「${it.name}」에 ${won(amt)}을 불렀다. 지금은 내가 가장 높다.`, 3500);
  ctx.full?.();
}
// 따라잡기 (새 시대): 최근 7일 안에 들어온 동료들의 최고 레벨 중간값보다 내가 낮으면 경험치 +50%
export function behindMedian() {
  const now = Date.now(), L = members.filter(m => m.uid !== user?.uid && now - (m.at || 0) < 7 * DAY && m.top).map(m => m.top).sort((a, b) => a - b);
  if (L.length < 2) return 0;
  const k = L.length >> 1;
  return L.length % 2 ? L[k] : (L[k - 1] + L[k]) / 2;
}
E.HOOK.behind = s => { const m = behindMedian(); return m > 0 && myTop(s) < m; };
// 공유 시세 (새 시대: 늘 켠다). 동료들이 어느 도시에서 무엇을 팔고 샀는지(흐름)가 내 시세에 반영된다 (나는 빼고, 6시간마다 절반)
const flowOf = (m, k) => m.uid !== user?.uid && m.mk?.f?.[k] && !AD.flowCut(k, m.mk.f[k].t) ? decay(m.mk.f[k].v, m.mk.f[k].t) : 0;
E.HOOK.flow = (s, c, g) => {
  if (!user || !guild) return 0;
  let v = 0; const k = c + '|' + g;
  for (const m of members) v += flowOf(m, k);
  return Math.round(v);
};
// 2026-12-15 이번 주 탑 순위: 같은 주(week) 기록만. 나는 지금 기록으로
export function wtRank(s, week) {
  const me = { name: s.player.name, f: s.wt?.k === week ? s.wt.best : 0, me: true };
  const list = (user && guild ? members.filter(m => m.uid !== user.uid && m.wt?.k === week && m.wt.f > 0).map(m => ({ name: m.name, f: m.wt.f })) : []);
  return [...list, me].sort((a, b) => b.f - a.f);
}
// 시세가 움직인 까닭: 가장 크게 움직인 동료 (+: 팔아서 쌓임 → 값 내림, −: 사 가서 값 올림)
export function flowWho(c, g) {
  if (!user || !guild) return null;
  const k = c + '|' + g; let top = null;
  for (const m of members) { const v = flowOf(m, k); if (Math.abs(v) >= 1 && (!top || Math.abs(v) > Math.abs(top.v))) top = { name: m.name, v }; }
  return top;
}
E.HOOK.trade = (s, c, g, q, n = q) => {   // q: 시세에 주는 몫(시장 깊이로 나눔), n: 실제 개수
  if (!user) return;
  const k = c + '|' + g, x = myFlow.f[k];
  myFlow.f[k] = { v: Math.round((x ? decay(x.v, x.t) : 0) + q), t: Date.now() };
  if (Math.abs(n) >= 30) {
    myFlow.feed = [{ t: Date.now(), c, g, q: n, text: `${s.player.name}: ${CITIES[c].name}에서 ${GOODS[g].name} ${Math.abs(n)}개 ${n > 0 ? '팔았다' : '샀다'}` }, ...(myFlow.feed || [])].slice(0, 8);
  }
  s.mkf = { f: { ...myFlow.f }, feed: [...(myFlow.feed || [])] };   // 올리기 전에 창을 닫아도 다음에 이어 올린다
};
// 도시 깃발: 그 도시 투자 1위 (같으면 먼저 채운 사람). 나는 지금 기록으로 센다
// 친구 흔적: 최근 이틀 동료가 지나간 길과, 이 도시에서 한 큰 거래 한 줄
// ---------- 한 주 회고: 온라인 부분 (원정 결과 · 동료 소식 · 이번 주 예고) ----------
const weekStartOf = k => (+k.slice(1) * 7 - 3) * DAY - KST;
export async function retroOnline(S, R) {
  if (!user || !guild) return '';
  const out = [], k = R.k;
  // 원정 결과 (지난주 문서)
  const X = prevExp && prevExp.id === 'x' + k.slice(1) ? prevExp : null;
  if (X && togetherOpen()) {
    const score = u => X.by.reduce((t, b, i) => t + (b?.[u] || 0) / (X.max[i] || 1), 0);
    const uids = [...new Set(X.by.flatMap(b => Object.keys(b || {})))].sort((a, b) => score(b) - score(a));
    const me = uids.indexOf(user.uid);
    out.push(`<div class="rt-sec"><div class="rt-h">원정 결과</div><div>${esc(xName(X))} — ${X.stage >= SG.FELL ? '<b class="gold">함락!</b>' : `${SG.STAGE_NAMES[X.stage] || ''}에서 멈춤`} · 함께한 ${uids.length}명</div>
      <div class="dim2">${me >= 0 ? `내 기여 ${me + 1}위 / ${uids.length}명` : '나는 참여하지 않았다'}${xRewards().some(([x]) => x === prevExp) ? ' · <b class="gold">받을 보상이 남아 있다</b>' : ''}</div></div>`);
  }
  // 동료 소식
  const gainOf = m => m.wkPrev?.k === k ? m.wkPrev.gain : m.wk?.k === k ? m.wk.gain : null;
  const others = members.filter(m => m.uid !== user.uid);
  const top = others.map(m => ({ m, g: gainOf(m) })).filter(x => x.g > 0).sort((a, b) => b.g - a.g)[0];
  const t0 = weekStartOf(k), t1 = t0 + 7 * DAY;
  const firsts = [];
  for (const kind of ['unit', 'gear']) { try { const d = await fb.getDoc(raidRef('first_' + kind)); const v = d.exists() ? d.data() : null; if (v && v.at >= t0 && v.at < t1) firsts.push(`🏆 천하 최초 — ${esc(v.name)} 상단이 ${kind === 'unit' ? '신화 용병' : `신화 장비 「${esc(v.what || '')}」`}`); } catch (e) { /* */ } }
  const fresh = others.filter(m => m.since >= t0 && m.since < t1);
  const news_ = [top ? `💰 가장 많이 번 동료: <b>${esc(top.m.name)}</b> 상단 +${won(top.g)}` : '', ...firsts, fresh.length ? `🙌 새로 들어온 동료: ${fresh.map(m => esc(m.name)).join(', ')}` : ''].filter(Boolean);
  if (news_.length) out.push(`<div class="rt-sec"><div class="rt-h">동료 소식</div>${news_.map(x => `<div>${x}</div>`).join('')}</div>`);
  // 이번 주 예고: 원정 요새와 보급 상품, 지난 회고 뒤 깃발 주인이 바뀐 도시
  const pre = [];
  if (exp && togetherOpen()) pre.push(`🏯 이번 주 원정: ${esc(xName(exp))} — 보급은 ${esc(CITIES[SG.fortCity(SG.fortOf(exp.fort))].name)}에 ${esc(GOODS[exp.good].name)}`);
  const snapF = (S.online ??= {}).flags || {}, nowF = {};
  for (const c of Object.keys(CITIES)) { const f = flagOf(c, S); if (f) nowF[c] = { uid: f.uid, name: f.name }; }
  const moved = Object.keys(nowF).filter(c => snapF[c] && snapF[c].uid !== nowF[c].uid).map(c => `${CITIES[c].name}: ${esc(snapF[c].name)} → <b>${esc(nowF[c].name)}</b>`);
  if (moved.length) pre.push(`⚑ 깃발 주인이 바뀐 도시 — ${moved.join(' · ')}`);
  S.online.flags = nowF;
  if (pre.length) out.push(`<div class="rt-sec"><div class="rt-h">이번 주 예고</div>${pre.map(x => `<div>${x}</div>`).join('')}</div>`);
  return out.join('');
}
// 개국 공신 정하기: 지난 시대 동료 요약(members)으로 종합 점수 = 재산 40 · 최고 레벨 30 · 업적 20 · 다녀간 도시 10 (항목마다 1등 = 100)
// 초기화 날에는 새 시대 기록이 올라오기 전에(누구든 새로 저장하면 요약이 덮인다) 가장 먼저 한다
export const FOUNDER_W = { worth: 40, top: 30, ach: 20, visited: 10 };
export function founderRank(list) {
  const mx = Object.fromEntries(Object.keys(FOUNDER_W).map(k => [k, Math.max(1, ...list.map(m => +m[k] || 0))]));
  return list.map(m => ({ uid: m.uid, name: m.name, score: Math.round(Object.entries(FOUNDER_W).reduce((t, [k, w]) => t + w * (+m[k] || 0) / mx[k], 0) * 10) / 10 }))
    .sort((a, b) => b.score - a.score);
}
async function adminFounders() {
  const all = (await fb.getDocs(fb.collection(db, 'guilds', WORLD, 'members'))).docs.map(d => d.data()).filter(m => m?.uid && (m.era || 1) < ERA);   // 지난 시대 요약(맨 위 칸)
  if (!all.length) { toast('지난 시대 동료 기록이 없다.'); return; }
  const R = founderRank(all), top = R.slice(0, 3);
  const ok = await modal(`<h3>개국 공신 정하기</h3><p class="dim2">재산 40 · 최고 레벨 30 · 업적 20 · 다녀간 도시 10 (항목마다 1등을 100으로)</p>
    <div class="card" style="display:grid;gap:3px">${R.slice(0, 8).map((r, i) => `<div class="row"><span class="sp">${i < 3 ? '🏅' : `${i + 1}.`} ${esc(r.name || '?')}</span><span class="num">${r.score}</span></div>`).join('')}</div>
    <p class="dim2">${TEST ? '시험판에서는 시험 표시로만 저장된다 (지금 게임에는 보이지 않음).' : '확정하면 세 상단에 칭호와 금빛 테두리가 붙는다.'}</p>`,
    [{ label: '그만두기', value: false }, { label: '이 셋으로 확정', cls: 'pri', value: true }]);
  if (!ok) return;
  await run(async () => { await fb.updateDoc(worldRef(), { [uf('founders')]: top.map(r => ({ uid: r.uid, name: r.name || '' })) }); await loadWorld(); await AD.log(`개국 공신: ${top.map(r => r.name).join(', ')}`); });
  toast('개국 공신을 정했다.'); ctx.render?.();
}
export function friendTrails() {
  if (!user || !guild) return [];
  return members.filter(m => m.uid !== user.uid).flatMap(m => (m.trail || []).filter(x => Date.now() - x.t < 2 * DAY).map(x => ({ ...x, name: m.name, uid: m.uid })));
}
const agoDay = t => { const d = E.kstDay() - E.kstDay(t); return d <= 0 ? '오늘' : d === 1 ? '어제' : `${d}일 전`; };
export function cityTrace(c) {
  if (!user || !guild) return null;
  const all = members.filter(m => m.uid !== user.uid).flatMap(m => (m.mk?.feed || []).filter(x => x.c === c && Date.now() - x.t < 2 * DAY).map(x => ({ ...x, name: m.name })));
  const x = all.sort((a, b) => b.t - a.t)[0];
  return x ? `${agoDay(x.t)} ${x.name} 상단이 이곳에서 ${GOODS[x.g]?.name || ''} ${Math.abs(x.q)}개를 ${x.q > 0 ? '팔았다' : '샀다'}` : null;
}
export function flagOf(c, S = ctx.getS()) {
  let top = null;
  const cand = members.filter(m => m.uid !== user?.uid).map(m => ({ uid: m.uid, name: m.name, crest: m.crest, v: m.inv?.[c] || 0, t: m.invAt?.[c] || 0 }));
  if (S && user) cand.push({ uid: user.uid, name: S.player.name, crest: crestOf(S), v: S.invest?.[c] || 0, t: S.investAt?.[c] || 0, mine: true });
  for (const x of cand) if (x.v > 0 && !AD.flagBanned(c, x.uid) && (!top || x.v > top.v || (x.v === top.v && x.t < top.t))) top = x;
  return top;
}
// 이 도시 투자 순위 (깃발 계산과 같은 규칙: 많은 순, 같으면 먼저 채운 사람). 혼자면 나만
export function flagRank(c, S = ctx.getS()) {
  const cand = (user && guild ? members.filter(m => m.uid !== user.uid) : []).map(m => ({ uid: m.uid, name: m.name, v: m.inv?.[c] || 0, t: m.invAt?.[c] || 0 }));
  if (S) cand.push({ uid: user?.uid || 'me', name: S.player.name, v: S.invest?.[c] || 0, t: S.investAt?.[c] || 0, mine: true });
  return cand.filter(x => x.v > 0 && !(user && AD.flagBanned(c, x.uid))).sort((a, b) => b.v - a.v || a.t - b.t);
}
export const flagBannedMe = c => !!user && AD.flagBanned(c, user.uid);
// 내가 투자했는데 깃발이 없는 도시: 왜 없는지 (관청 깃발 목록에 보인다)
export function flagLost(S) {
  if (!user || !guild || !S) return [];
  return Object.entries(S.invest || {}).filter(([c, v]) => v > 0 && !flagOf(c, S)?.mine).map(([c, v]) => {
    const top = flagOf(c, S);
    return { c, v, why: AD.flagBanned(c, user.uid) ? '관리에서 깃발 자격이 빠짐' : top ? `${top.name} 상단 투자(${won(top.v)})에 밀림` : '' };
  });
}
const lateFlag = E.HOOK.flag;
E.HOOK.flag = (s, c) => (user && guild ? !!flagOf(c, s)?.mine : lateFlag(s, c));
// 내 흐름 (동료 요약에 실어 보낸다): 다 사라진 것은 뺀다
function mkOut() {
  for (const [k, x] of Object.entries(myFlow.f)) if (Math.abs(decay(x.v, x.t)) < 1) delete myFlow.f[k];
  return { f: myFlow.f, feed: (myFlow.feed || []).filter(x => Date.now() - x.t < 2 * DAY) };
}
E.HOOK.profit = (s, profit) => { if (profit > 0) seasonAdd(s, 'trade', profit / norm(s)); };
// 전투로 얻는 시즌 점수
E.BATTLE_HOOKS.push((s, ctx, win) => {
  if (!win || !ctx) return;
  const k = ctx.kind === 'boss' ? (UNITS[HUNTS[ctx.hunt]?.boss] ? 'boss' : 'den') : { mythic: 'mythic' }[ctx.kind];
  if (k) seasonAdd(s, k);
  if (ctx.kind === 'tower' && s.tower?.cur && s.tower.cur % 10 === 0) seasonAdd(s, 'tower');
});
// 자동 소식판: 큰일만 (명품, 보스·신화, 탑 10층마다)
E.BATTLE_HOOKS.push((s, ctx, win, out) => {
  if (!win || !SO) return;
  const uq = (out?.items || []).find(it => it.uq);
  if (uq) return news(`명품 「${itemName(uq)}」을(를) 얻었다!`);
  if (ctx?.kind === 'mythic') return news(`대요괴 ${ENEMIES[ctx.mythic]?.name || ''}를 쓰러뜨렸다!`);
  if (ctx?.kind === 'boss' && HUNTS[ctx.hunt]) return news(`${HUNTS[ctx.hunt].name}의 ${ENEMIES[HUNTS[ctx.hunt].boss]?.name || '보스'}를 쓰러뜨렸다.`);
  if (ctx?.kind === 'tower' && s.tower?.cur && s.tower.cur % 10 === 0 && s.tower.cur >= s.tower.best) news(`시련의 탑 ${s.tower.cur}층에 올랐다.`);
});
async function pushFlow(s) {
  if (!guild || !seasonActive()) return;
  const R = run_(s);
  await fb.setDoc(flowRef(season.sid, user.uid), { ep: season.ep || 0, name: s.player.name, pts: R?.pts || 0, trade: R?.trade || 0, deeds: R?.deeds || 0, at: Date.now() });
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
  await modal(`<h3>새 시즌 시작</h3><p>각자 지금 기록 그대로, 시즌 동안 쌓은 점수(장사 이익·보스·도전·협동·원정)로 겨룬다. 점수는 레벨에 맞춰 보정된다. 시즌 동안 서로의 거래가 모두의 시세를 움직인다.</p>
    <p class="dim2">기간(실제 시간): 마지막 날 23:59(한국 시간)에 마감된다. 끝나면 순위가 확정되고 상금·상자를 받는다.</p>
    <div class="row" style="gap:6px">${Object.entries(SEASON_REAL).map(([d, n]) => `<button class="sm" data-weeks="${d}">${n}</button>`).join('')}</div>`, [{ label: '취소', value: false }]);
  document.removeEventListener('click', pick, true);
  if (!chosen) return;
  await run(async () => {
    const n = (season?.n || 0) + 1, sid = 's' + Date.now().toString(36);
    await fb.setDoc(seasonRef(sid), { n, v: 2, era: ERA, startAt: Date.now(), endAt: dayEnd(Date.now() + chosen * DAY), by: user.uid, byName: ctx.getS()?.player.name || '', results: null, claimed: {} });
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
// 머리줄에는 시즌 끝나기 3일 안에만 (평소엔 동료 탭에서 본다)
export const seasonBadge = () => seasonActive() && season.endAt - Date.now() < 3 * DAY ? `시즌 ${season.n} 마감 D-${Math.max(0, Math.ceil((season.endAt - Date.now()) / DAY) - 1) || '오늘'}` : '';
function seasonHtml(S) {
  const left = season ? season.endAt - Date.now() : 0;
  const dleft = left > 0 ? (left > 86400000 ? `${Math.ceil(left / 86400000)}일` : `${Math.ceil(left / 3600000)}시간`) : '';
  const st = season ? (season.results && season.v === 2 ? season.results : season.results ? season.results.map(r => ({ ...r, pts: null })) : standings()) : [];
  const feed = members.flatMap(m => m.uid === user.uid ? [] : (m.mk?.feed || [])).sort((a, b) => b.t - a.t).slice(0, 6);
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
      <div>내 점수 <b class="gold">${ptsText(mine?.pts || 0)}</b> <span class="dim2">장사 ${ptsText(mine?.trade || 0)} · 활약 ${ptsText(mine?.deeds || 0)}</span></div>
      <div class="dim2">오늘 ${ptsText(mine?.dday === E.kstDay() ? mine.draw || 0 : 0)} / ${ptsText(SEASON_DAY.goal)} — 넘으면 절반, 두 배를 넘으면 10%만 쌓인다 (매일 조금씩이 유리)</div>`;
  }
  return `<div class="sec">시즌</div>
    <div class="card" style="display:grid;gap:6px">${body}
      ${st.length ? `<div style="display:grid;gap:2px">${st.map((r, i) => `<div class="row" style="align-items:center"><span class="sp">${i + 1}. ${memberCrest(r.uid)} ${esc(r.name)}</span><span class="num">${r.pts != null ? ptsText(r.pts) + '점' : r.worth != null ? won(r.worth) : ''}</span></div>`).join('')}</div>` : ''}
      ${feed.length ? `<div class="dim2">동료 거래 소식</div>${feed.map(x => `<div class="dim2">· ${esc(x.text)}</div>`).join('')}` : ''}
      <div class="dim2">점수: 장사 이익 + 보스·산채·탑 10층·대요괴·협동·원정. 모두 주인공 레벨의 하루 기대 수입으로 나눠 센다. 1·2·3위 ${SEASON_PRIZE.map(won).join('·')}+금 상자, 참가 ${won(SEASON_JOIN)}+쇠 상자.</div>
    </div>`;
}

// ---------- 4단계: 실시간 협동 전투 (Realtime Database) ----------
// 방장 폰이 전투를 계산하고, 사건과 체력을 rooms/{모임}/{방}/frames로 보낸다. 다른 사람은 같은 화면을 재생하고 자기 용병 필살기만 누른다.
const COOP_FULL = 3;   // 협동: 하루 온전한 보상 횟수
const COOP_BONUS = { 1: 1, 2: 1.5, 3: 1.75, 4: 2 };
// mult = 보상 배수, fit = 난이도별 보스 세기
const DIFF = { 1: { name: '보통', mult: 1, fit: 0.7 }, 2: { name: '어려움', mult: 1.4, fit: 1.0 }, 3: { name: '지옥', mult: 2, fit: 1.15 } };
// 보스끼리 세기 차이를 고르는 값 (새 시대: 여섯 명 모의전에서 보스마다 이긴 비율이 비슷하게)
const COOP_FIT = { heukryong: 0.43, daidara: 0.44, den_nanhai: 0.6, garuda: 0.57, den_macau: 0.72, eungryong: 0.5 };
// 레벨별 세기: 여섯 명(그 레벨 장비·단련)이 「어려움」을 반쯤 이기는 값 (Lv10~200 모의전: 보통 0.96~1, 어려움 0.42~0.65, 지옥 0.06~0.42)
const COOP_LV = [[1, 1.3], [20, 1.55], [39, 1.75], [40, 2], [60, 2.5], [79, 2.6], [80, 3.3], [100, 3.3], [119, 3.1], [120, 4.8], [160, 4.8], [200, 4.7]];   // 전직(40·80·120)에서 힘이 뛰어 계단으로
const coopLvK = lv => { const K = COOP_LV; if (lv <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (lv <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * (lv - a) / (b - a); } return K[K.length - 1][1]; };
const COOP_MAX = 8;   // 함께 싸우기: 사람도, 출전 용병도 모두 합쳐 여덟
// 함께 사냥 (v0.21): 출전 용병 수만큼(난이도마다 하나씩 더, 여섯까지) 사냥터 무리가 나온다. 이기면 각자 내 용병이 경험치를 크게 받는다
const HUNT_DIFF = { 1: { more: 0, mult: 1 }, 2: { more: 1, mult: 1.3 }, 3: { more: 2, mult: 1.7 } };
const HUNT_EXP = 1.5;
function coopHuntFoes(hid, nAllies, lv, diff) {
  const H = HUNTS[hid], D = HUNT_DIFF[diff] || HUNT_DIFF[1];
  const mult = D.mult * Math.max(0.55, Math.min(1.05, 1 - 0.006 * (v1Lv(lv) - 30)));
  const list = Array.from({ length: Math.min(6, Math.max(3, nAllies + D.more)) }, (_, k) => ({ eid: H.foes[k % H.foes.length], lv, mult }));
  if (H.chief) list[0] = { eid: H.chief, lv, mult };
  return list;
}
const famIcon = hid => { const f = ENEMIES[HUNTS[hid].foes[0]]?.fam, r = WEAK_OF[f]; return r ? ` <small class="dim2">약:${ROLE_ICON[r]}</small>` : ''; };
const ROLE_ICON = { grd: '盾', asl: '突', sht: '射', tac: '策', med: '醫' };
let room = null, roomId = null, roomOff = null, roomOpen = false, coopLive = null;
let openRooms = {}, roomsOff = null;
const R = (...p) => fb.dbRef(rtdb, ['rooms', RT, ...p].join('/'));
const C = (...p) => fb.dbRef(rtdb, ['coop', RT, ...p].join('/'));   // 전투 프레임·입력은 방 목록과 따로 (목록이 가벼워지게)
const clean = o => JSON.parse(JSON.stringify(o));
const getRtdb = () => (rtdb ??= fb.getDatabase(fbApp));
const perHead = n => Math.max(1, Math.min(4, Math.floor(COOP_MAX / Math.max(1, n))));
// 모임의 열린 방 목록을 지켜본다
function watchRooms() {
  if (!guild || roomsOff) return;
  getRtdb();
  roomsOff = fb.onValue(fb.dbRef(rtdb, 'rooms/' + RT), snap => {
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
  if (n >= COOP_MAX) { toast('방이 가득 찼다.'); return; }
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
  const sgm = room.foe?.mode === 'siege' && siegeFoes(lv, coopAllies(room).length);
  const html = `<div class="coop"><h3>함께 싸우기</h3><p class="dim2">방장 ${esc(room.hostName)} · ${n}/${COOP_MAX}명 · 한 사람당 ${per}명까지 출전 (모두 합쳐 ${COOP_MAX}명)</p>
    <div class="card" style="display:grid;gap:6px">${ms.map(([uid, m]) => `<div>${crestHtml(m.crest, false, uid)} <b>${esc(m.name)}</b>${uid === room.host ? ' <span class="tag">방장</span>' : ''}
      <div class="dim2">${(m.units || []).slice(0, per).map(x => `${esc(x.name)} Lv${Math.round(x.lv)}`).join(', ') || '용병 없음'}</div></div>`).join('')}</div>
    <div class="row" style="gap:6px;margin:8px 0"><button class="sm" data-act="on-coop-units">내 출전 용병 고르기</button></div>
    ${inviteRow(room)}
    <div class="sec">상대</div>
    <div class="card" style="display:grid;gap:6px">
      ${isHost ? `<div class="row" style="gap:4px"><button class="sm ${hunt ? '' : 'pri'}" data-act="on-coop-mode" data-m="boss">보스 토벌</button><button class="sm ${hunt ? 'pri' : ''}" data-act="on-coop-mode" data-m="hunt">함께 사냥</button>${siegeFoes(lv, 6) ? `<button class="sm ${sgm ? 'pri' : ''}" data-act="on-coop-mode" data-m="siege">이번 주 원정</button>` : ''}</div>` : ''}
      <div><b>${sgm ? `원정 · ${esc(xName(exp))}` : hunt ? `${esc(HUNTS[hunt].name)} 사냥` : esc(D?.name || '?')}</b> Lv${lv}${sgm ? '' : ` · ${DIFF[room.foe?.diff || 1].name}`}${hunt ? ` · 적 ${coopHuntFoes(hunt, Math.min(COOP_MAX, coopAllies(room).length), lv, room.foe?.diff || 1).length}` : ''}</div>
      ${isHost && hunt ? `<div class="row" style="gap:4px;flex-wrap:wrap">${Object.keys(HUNTS).filter(h => !HUNTS[h].field || h === hunt).map(h => `<button class="sm ${hunt === h ? 'pri' : ''}" data-act="on-coop-hunt" data-h="${h}">${esc(HUNTS[h].name)}${famIcon(h)}</button>`).join('')}</div>` : ''}
      ${isHost && !sgm ? `${hunt ? '' : `<div class="row" style="gap:4px;flex-wrap:wrap">${RAID_BOSSES.map(e => `<button class="sm ${room.foe?.eid === e ? 'pri' : ''}" data-act="on-coop-foe" data-e="${e}">${esc(ENEMIES[e].name)}</button>`).join('')}</div>`}
        <div class="row" style="gap:4px">${Object.entries(DIFF).map(([k, d]) => `<button class="sm ${+room.foe?.diff === +k ? 'pri' : ''}" data-act="on-coop-diff" data-d="${k}">${d.name}</button>`).join('')}</div>` : '<div class="dim2">상대는 방장이 고른다.</div>'}
      <div class="dim2">${sgm ? '이번 주 원정의 지금 단계와 싸운다(레벨은 출전 용병 평균). 이기든 지든 깎은 만큼 각자 원정에 보태고, 함께한 인원 보너스(1.5~2배)가 붙는다. 오늘 원정 공격이 남았으면 하나씩 쓰고, 다 썼으면 30%로 보탠다.' : hunt ? `레벨은 출전 용병 평균. 이기면 각자 <b>출전한 내 용병이 경험치를 ${HUNT_EXP}배</b>로 받고, 돈·재료·장비를 나눠 받는다. 적의 「약」 표시 역할을 데려가면 1.3배로 친다.` : '레벨은 출전 용병 평균. 이기면 모두 돈·영석(어려움부터 천외운철)을 받는다.'} 지거나 끊겨도 잃는 것은 없다.</div>
    </div>
    <div class="two" style="margin-top:10px"><button data-act="on-coop-leave">${isHost ? '방 닫기' : '나가기'}</button>${isHost ? `<button class="pri" data-act="on-coop-start" ${n < 1 ? 'disabled' : ''}>싸움 시작</button>` : '<button disabled>방장이 시작하길 기다리는 중…</button>'}</div></div>`;
  if (roomShown && !$('#sheet .coop')) { roomOpen = false; return; }   // 사용자가 닫았으면 다시 띄우지 않는다 (함께 탭의 「내 방 보기」로 다시 연다)
  if (!roomShown || first) { openSheet(html); roomShown = true; } else $('#sheet').innerHTML = html;
}
function inviteRow(r) {
  const list = (SO?.onlineList() || []).filter(o => o.uid !== user.uid && !r.members?.[o.uid]);
  return `<div class="dim2">접속 중인 동료 부르기 · 둘이면 보상 1.5배, 넷이면 2배</div><div class="onrow">${list.map(o => `<button class="onp" data-act="so-inv" data-uid="${esc(o.uid)}">${crestHtml(o.c)}<b>${esc(o.n)}</b><small>초대</small></button>`).join('') || '<span class="dim2">지금 접속한 다른 동료가 없다</span>'}</div>`;
}
const coopAllies = r => { const ms = Object.entries(r.members || {}), per = perHead(ms.length); return ms.flatMap(([, m]) => (m.units || []).slice(0, per)).slice(0, COOP_MAX); };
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
  const hunt = room.foe.mode === 'hunt' && HUNTS[room.foe.hunt] ? room.foe.hunt : null;
  const foe = { eid: room.foe.eid, lv, mult: (COOP_FIT[room.foe.eid] || 0.5) * d.fit * coopLvK(lv) };
  const sgm = room.foe.mode === 'siege' && siegeFoes(lv, allies.length), xs = sgm ? { name: xName(exp), id: exp.id, st: exp.stage } : null;
  const foes = sgm ? sgm : hunt ? coopHuntFoes(hunt, allies.length, lv, room.foe.diff || 1) : [foe];
  const b = createBattle({ ...S, guest: null }, [], foes);
  b.allies = fromSnap(allies, 'a', 'c').map((f, i) => ({ ...f, owner: allies[i].owner, name: allies[i].name }));
  b.big = hunt ? 1 : partyBigOld(b.allies.length);
  if (b.big > 1) for (const f of b.enemies) bigUp(f, b.big);
  if (sgm) for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['regen', 'split'].includes(a));
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['flee'].includes(a));
  const plain = f => JSON.parse(JSON.stringify(f));
  await fb.dbRemove(C(roomId)).catch(() => {});
  fb.onDisconnect(C(roomId)).remove();
  await fb.dbUpdate(R(roomId), { state: 'battle', setup: { allies: b.allies.map(plain), enemies: b.enemies.map(plain), lv, diff: room.foe.diff || 1, eid: foe.eid, ...(hunt ? { hunt, foes } : {}), ...(sgm ? { siege: xs.name, xid: xs.id, xst: xs.st, foes } : {}) } });
  coopLive = { b, foe, hunt, foes, siege: xs?.name || null, xid: xs?.id, xst: xs?.st };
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
  const title = sgName ? `원정 · ${sgName}` : hunt ? `함께 사냥 · ${HUNTS[hunt].name} (${DIFF[diff].name})` : `함께 싸우기 · ${ENEMIES[eid].name} (${DIFF[diff].name})`;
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
    crests: Object.fromEntries(Object.entries(room?.members || {}).map(([u, m]) => [u, crestHtml(m.crest, false, u)])),
    build: isHost ? () => live.b : undefined, host, mirror,
    custom: async (win, bb) => {
      for (const o of offs) try { o(); } catch (e) { /* */ }
      if (isHost) { try { await fb.dbUpdate(R(id), { state: 'done', result: win ? 'win' : 'lose' }); } catch (e) { /* */ } setTimeout(() => { fb.dbRemove(R(id)).catch(() => {}); fb.dbRemove(C(id)).catch(() => {}); }, 4000); }
      coopLive = null; room = null; roomId = null;
      if (sgName) {   // 원정: 져도 깎은 만큼 보탠다 (시작할 때의 주차·단계로)
        const people = new Set((isHost ? live.b.allies : setup.allies).map(f => f.owner).filter(Boolean)).size, bonus = COOP_BONUS[Math.min(4, people)] || 1;
        if (people >= 2 && win) addTokens(S, 2);
        E.save(S);
        return { html: `${await siegeCoopRecord(win, bb.enemies, bonus, isHost ? live.xid : setup.xid, isHost ? live.xst : setup.xst)}${people >= 2 && win ? '<p class="gold">함께 이겨 인장 +2</p>' : ''}` };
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
  const bon = E.expBonus(S, people >= 2), xm = 1 + bon.reduce((a, b) => a + b.add, 0);
  if (bon.some(b => b.k === 'rest')) S.player.rest.pool--;
  for (const u of myCoopUnits(S, Math.max(1, mine))) { const up = E.expUp(S, u, Math.round(exp * xm)); if (up) out.ups.push(up); }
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
      ${list.filter(([id]) => id !== roomId).map(([id, r]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${crestHtml(r.hostCrest)} <b>${esc(r.hostName)}</b>의 방 · ${Object.keys(r.members || {}).length}명 · ${esc(r.foe?.mode === 'siege' ? '이번 주 원정' : r.foe?.mode === 'hunt' ? `${HUNTS[r.foe.hunt]?.name || ''} 사냥` : ENEMIES[r.foe?.eid]?.name || '')} ${r.state === 'lobby' ? '' : '<span class="tag">싸우는 중</span>'}</span>${r.state === 'lobby' && !roomId ? `<button class="sm" data-act="on-coop-join" data-id="${esc(id)}">들어가기</button>` : ''}</div>`).join('')}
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
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="sm" data-act="on-crest">문장 바꾸기</button><button class="sm" data-act="on-refresh" ${busy ? 'disabled' : ''}>새로고침</button><button class="sm" data-act="on-logout">로그아웃</button><button class="sm" data-act="ad-inq-new">문의·신고</button>${isAdmin() ? '<button class="sm pri" data-act="on-admin">관리 탭</button>' : ''}</div>
    </div>
    ${lastErr ? `<div class="card dim2">${esc(lastErr)}</div>` : ''}
`;
  if (!loaded) return head + '<div class="empty">불러오는 중…</div>';
  if (isBanned()) return head + '<div class="card">관리자가 이 계정을 동료 활동에서 내보냈다. 혼자 하기와 클라우드 저장은 그대로 쓸 수 있다.</div>';
  const list = [...members].sort((a, b) => b.worth - a.worth);
  if (ftab === 'admin') ftab = 'rank';
  const nRooms = Object.keys(openRooms || {}).length, raidReady = xRewards().length > 0;
  if (ftab !== 'talk') SO?.leaveView();
  const tabs = [['talk', '대화', ftab === 'talk' ? 0 : chatBadge()], ['rank', '순위', 0], ['together', '함께', nRooms + (raidReady ? 1 : 0)], ['gift', '선물', gifts.length]];
  const bar = `<div class="ftabs">${tabs.map(([k, t, n]) => `<button class="${k === ftab ? 'on' : ''}" data-act="on-ftab" data-k="${k}">${t}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
  let body;
  if (ftab === 'talk') body = SO?.chatHtml() || '<div class="empty">대화 연결 중…</div>';
  else if (ftab === 'together' && !togetherOpen()) body = `<div class="card locked"><div class="lk">鎖</div><b>${esc(ST.UNLOCK_NAME.together)}</b><div class="dim2">${esc(ST.lockText('together'))}</div></div>${ST.isOpen(ctx.getS(), 'order') ? ordersHtml(ctx.getS(), false) : ''}`;
  else if (ftab === 'together') body = `
    ${siegeHtml(S, false)}
    ${ordersHtml(S, false)}
    ${coopHtml()}
    ${seasonHtml(S)}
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
    <div class="card" style="display:grid;gap:4px">${list.filter(m => m.uid !== user.uid).map(m => `<div class="row" style="gap:6px;align-items:center">${crestHtml(m.crest, false, m.uid)}<span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${ago(m.at)}</span></span><button class="sm" data-act="on-gift" data-uid="${esc(m.uid)}">선물</button></div>`).join('') || '<div class="dim2">아직 다른 동료가 없다.</div>'}
      <div class="dim2">돈(1천·1만·10만냥), 재료, 수레의 물건을 보낼 수 있다. 받는 사람은 이 탭에서 받는다.</div></div>`;
  else body = `
    ${rankHtml()}
    <div class="sec">대전 전적</div>
    <div class="card">${[...members].sort((a, b) => (b.pvp?.w || 0) - (a.pvp?.w || 0)).map(m => { const v = S.online?.vs?.[m.uid];
      return `<div class="row" style="gap:6px;align-items:center;padding:3px 0">${crestHtml(m.crest, false, m.uid)}<span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${m.pvp?.w || 0}승 ${m.pvp?.l || 0}패${v && m.uid !== user.uid ? ` · 나와 ${v.w}승 ${v.l}패` : ''}</span></span>${m.uid === user.uid ? '<span class="dim2">나</span>' : `${canLivePvp(m.uid) ? `<button class="sm pri" data-act="on-livepvp" data-uid="${esc(m.uid)}">실시간</button>` : ''}<button class="sm" data-act="on-pvp" data-uid="${esc(m.uid)}">대전</button><button class="sm" data-act="on-pvp" data-uid="${esc(m.uid)}" data-even="1">Lv${EVEN_LV} 맞춤</button>`}</div>`; }).join('')}
      <div class="dim2">「대전」은 상대가 마지막으로 저장한 출전 파티와 자동으로 싸운다. 「실시간」은 접속 중인 상대에게 신청해, 받아들이면 둘이 같은 싸움을 함께 본다. 맞춤 대전은 양쪽 모두 Lv${EVEN_LV}·장비 없이 조합과 진형만으로 겨룬다.</div></div>
    <div class="dim2" style="margin:6px 12px">이름을 누르면 그 상단의 파티와 본거지를 구경하고 선물을 보낼 수 있다. 내 정보는 저장할 때마다 동료에게 올라간다.</div>
    ${!guild?.admin ? '<div style="margin:10px 12px"><span class="dim2">아직 관리자가 없다. 게임을 만든 사람이 한 번 눌러 등록하세요.</span> <button class="sm" data-act="on-adm-claim">관리자 등록</button></div>' : ''}`;
  return head + bar + body;
}

// 동료 순위 (부문별): 최근 14일 안에 들어온 사람만 순위에, 그 밖은 「쉬는 중」으로 접는다
const RK = {
  val: ['상단 가치', m => m.val ?? m.worth ?? 0, v => won(v), '재산 + 도시 투자 + 본거지·꾸밈·배 + 진귀각에 쓴 돈. 돈을 써도 순위가 떨어지지 않는다'],
  wk:  ['이번 주', m => m.wv?.k === 'w' + realWeek() ? m.wv.g : null, v => (v >= 0 ? '+' : '') + won(v), '월요일 0시부터 늘어난 상단 가치. 늦게 온 동료도 1등을 노릴 수 있다'],
  lv:  ['최고 레벨', m => m.top || 0, v => 'Lv' + Math.round(v), '용병 가운데 가장 높은 레벨'],
  tw:  ['시련의 탑', m => m.tw || 0, v => v + '층', '시련의 탑 가장 높이 오른 층'],
};
const ACTIVE_DAYS = 14;
function rankHtml() {
  const [name, get, fmt, note] = RK[rkTab] || RK.val, now = Date.now();
  const me = m => m.uid === user.uid;
  const act = members.filter(m => me(m) || now - (m.at || 0) < ACTIVE_DAYS * DAY), rest = members.filter(m => !act.includes(m));
  const list = act.filter(m => get(m) != null).sort((a, b) => get(b) - get(a));
  const none = act.filter(m => get(m) == null);
  const row = (m, i) => `<div class="rank-row ${me(m) ? 'me' : ''}" data-act="on-view" data-uid="${esc(m.uid)}" style="cursor:pointer;align-items:center;gap:6px">
        <span class="rkn ${i < 3 ? 'top' + (i + 1) : ''}">${i + 1}</span>${crestHtml(m.crest, false, m.uid)}<span class="sp">${SO?.dot(m.uid) || ''}<b>${esc(m.name)}</b>${m.lux ? ` <span class="luxt">${esc(m.lux)}</span>` : ''}${me(m) ? ' <span class="tag">나</span>' : ''} <span class="dim2">${m.grade ? `${esc(m.grade)} · ` : ''}${esc(FACTIONS[m.nation]?.name || '')} · ${esc(m.rank || '')} · 최고 Lv${m.top} · ${ago(m.at)}</span></span><span class="num">${fmt(get(m))}</span></div>`;
  return `<div class="sec">동료 순위 · ${list.length}명</div>
    <div class="ftabs rktabs">${Object.entries(RK).map(([k, x]) => `<button class="${k === rkTab ? 'on' : ''}" data-act="on-rk" data-k="${k}">${x[0]}</button>`).join('')}</div>
    <div class="card">${list.map(row).join('') || '<div class="dim2">아직 아무도 없다.</div>'}${!members.some(me) ? '<div class="rank-row"><span class="sp dim2">나 — 정보 올리는 중… 새로고침을 눌러 보자</span></div>' : ''}
      ${none.length ? `<div class="dim2" style="margin-top:6px">이번 주 기록 없음: ${none.map(m => esc(m.name)).join(', ')}</div>` : ''}
      <div class="dim2" style="margin-top:6px">${esc(note)}. 최근 ${ACTIVE_DAYS}일 안에 들어온 동료만 센다.</div></div>
    ${rest.length ? `<details class="card rkrest"><summary class="dim2">쉬는 중 ${rest.length}명 (${ACTIVE_DAYS}일 넘게 안 들어옴)</summary>${rest.sort((a, b) => (b.at || 0) - (a.at || 0)).map(m => `<div class="row" data-act="on-view" data-uid="${esc(m.uid)}" style="cursor:pointer;gap:6px;padding:3px 0">${crestHtml(m.crest, false, m.uid)}<span class="sp">${esc(m.name)} <span class="dim2">${ago(m.at)}</span></span></div>`).join('')}</details>` : ''}`;
}
export function view(uid) {
  const m = members.find(x => x.uid === uid);
  if (!m) return;
  const mine = uid === user?.uid;
  const party = (m.party || []).map(p => `<div class="cx on">${portrait(unitArtKey({ player: { gender: m.gender } }, p.tid, p.tier), UNITS[p.tid] || {})}<small>${esc(p.name)} Lv${p.lv}</small></div>`).join('');
  const html = `<h3>${crestHtml(m.crest, false, m.uid)} ${esc(m.name)} 상단 ${SO?.isOnline(uid) ? '<span class="tag ok-t">접속 중</span>' : ''}</h3>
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
// 시험판: 진짜 게임 기록(세상 문서·다른 사람 저장·동료 목록·선물·시즌)을 바꾸는 관리자 기능은 막는다
const TEST_OK = new Set(['on-admin', 'on-adm-view', 'on-adm-raid', 'on-adm-founders', 'on-adm-rooms', 'on-adm-chatdel', 'on-adm-edit', 'on-adm-bk']);
export async function handle(a, el) {
  if (TEST && a.startsWith('on-adm') && !TEST_OK.has(a)) { toast('시험판에서는 이 관리자 기능을 쓸 수 없다 (진짜 게임 기록 보호).'); return true; }
  if (a.startsWith('so-')) return SO ? SO.handle(a, el) : true;
  if (a.startsWith('ad-')) return AD.handle(a, el);
  switch (a) {
    case 'on-login': await login(); return true;
    case 'on-outside': openOutside(true); return true;
    case 'on-code-copy': await copySaveCode(); return true;
    case 'on-code-paste': await pasteSaveCode(); return true;
    case 'on-logout': await logout(); return true;
    case 'on-refresh': await run(() => refresh(false)); return true;
    case 'on-crest': await pickCrest(); return true;
    case 'on-auc-bid': await aucBid(el.dataset.k); return true;
    case 'on-admin': ctx.goAdmin?.(); return true;
    case 'on-ftab': ftab = el.dataset.k; ctx.render(); return true;
    case 'on-rk': rkTab = el.dataset.k; ctx.render(); return true;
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
    case 'on-adm-chatclear': if (isAdmin()) await SO?.clearChat?.(); return true;
    case 'on-adm-chatdel': if (isAdmin()) await SO?.removeChat?.(el.dataset.id); return true;
    case 'on-adm-raid': if (isAdmin()) await adminExp(); return true;
    case 'on-adm-founders': if (isAdmin()) await adminFounders(); return true;
    case 'on-adm-rooms': if (isAdmin()) await adminRooms(); return true;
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
    case 'on-siege': await siegeFight(); return true;
    case 'on-ord-post': await orderPost(el.dataset.g); return true;
    case 'on-ord-fill': await orderFill(el.dataset.u); return true;
    case 'on-ord-cancel': await orderCancel(); return true;
    case 'on-siege-sup': await siegeSupply(); return true;
    case 'on-siege-claim': await siegeClaim(el.dataset.w || 'cur', +el.dataset.s); return true;
    case 'on-siege-room': if (!roomId) await openRoom('siege'); else { showRoom(); if (room?.host === user.uid) await coopFoe(null, null, 'siege'); } return true;
    case 'on-lend': await pickLend(); return true;
    case 'on-tok': await buyToken(el.dataset.k); return true;
    case 'on-guest-off': { const S = ctx.getS(); if (S?.guest) { S.guest.off = !S.guest.off; E.save(S); ctx.render(); } return true; }
  }
  return false;
}
// 관리 탭(admin.js)에 넘기는 도구 모음. 변수는 로그인 뒤에 정해지므로 함수로 넘긴다
AD.init({
  get fb() { return fb; }, db: () => db, user: () => user, guild: () => guild, members: () => members, allMembers: () => allMembers, memberEra, BUILD, WORLD,
  worldRef, raidRef, expRef, ordRef, exp: () => exp, orders: () => orders, loadWorld, loadExp, loadOrders, refresh, run,
  get ctx() { return ctx; }, form, nameOf, sendAdm, pre, unpre, SO: () => SO, isAdmin, adminHtml, myDoc, setMine, flagOf,
});
export const adminRender = sub => AD.render(sub);
export const ADMIN_SUBS = AD.ADMIN_SUBS;
// 동료 탭을 열 때 최신 정보로
let lastRefresh = 0;
export function onOpen() { if (user && loaded && Date.now() - lastRefresh > 30000) { lastRefresh = Date.now(); refresh(true); } }
