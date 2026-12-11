// 온라인(멀티 1단계): 구글 로그인, 클라우드 저장, 동료 상단(초대 코드), 순위표, 본거지 구경, 선물.
// Firebase는 이 폴더 안의 js/vendor/firebase.js에서 필요할 때만 불러온다(혼자 하기·오프라인에는 영향 없음).
import { $, esc, won, toast, modal, openSheet, closeSheet } from './kit.js';
import * as E from './engine.js';
import { portrait, unitArtKey } from './art.js';
import { UNITS, GOODS, MATS, FACTIONS, JOBS, CITIES, ENEMIES, growth, foeTier, toOldLv } from './data.js';
import { snapTeam, fromSnap, createBattle, bigUp, PARTY_SCALE } from './battle.js';
import { setSaveHook, saveSeasonJson, wipeSeason } from './storage.js';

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
const K_JOIN = 'cheonsang.joinCode';  // 초대 링크로 들어왔을 때 받아 둔 코드
export const MAX_MEMBERS = 8;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

let fb = null, auth = null, db = null, rtdb = null, fbApp = null, user = null, booting = null;
let ctx = { getS: () => null, setS: () => {}, render: () => {} };
let guild = null;          // { code, name, owner, members: [uid] }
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
  if (c.includes('unauthorized-domain')) return '이 주소는 로그인 허용 도메인에 없다.';
  return e?.message ? String(e.message).slice(0, 80) : '알 수 없는 오류';
};

export const signedIn = () => !!user;
export const myUid = () => user?.uid || null;

// ---------- 시작 ----------
export function init(c) {
  ctx = { ...ctx, ...c };
  // 초대 링크: ?join=CODE → 받아 두고 주소에서 지운다
  try {
    const u = new URL(location.href), j = (u.searchParams.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (j) { ls.set(K_JOIN, j); u.searchParams.delete('join'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); setTimeout(() => toast(`동료 상단 초대(${j})를 받았다. 상단 → 동료에서 참가할 수 있다.`, 5000), 800); }
  } catch (e) { /* */ }
  setSaveHook((json, now) => now ? (clearTimeout(pushTimer), pushNow(json)) : schedulePush(json));
  if (ls.get(K_ON) === '1') boot().then(() => { if (user) afterLogin(false); }).catch(() => {});
}
export const pendingJoin = () => ls.get(K_JOIN);

async function boot() {
  if (booting) return booting;
  booting = (async () => {
    fb = await import('./vendor/firebase.js');
    const app = fb.initializeApp(CFG); fbApp = app;
    auth = fb.getAuth(app);
    db = fb.getFirestore(app);
    try { await fb.setPersistence(auth, fb.browserLocalPersistence); } catch (e) { /* */ }
    try { const r = await fb.getRedirectResult(auth); if (r?.user) user = r.user; } catch (e) { lastErr = errText(e); }
    await new Promise(res => { const off = fb.onAuthStateChanged(auth, u => { user = u; off(); res(); }); });
    fb.onAuthStateChanged(auth, u => { const was = !!user; user = u; if (was !== !!u) ctx.render(); });
  })();
  return booting;
}

export async function login() {
  if (busy) return;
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
  } catch (e) { toast(errText(e)); }
  busy = false; ctx.render();
}

export async function logout() {
  if (!auth) return;
  const ok = await modal('<h3>로그아웃</h3><p>이 기기에서 로그아웃한다. 지금 기록은 이 기기에 그대로 남고, 클라우드 기록도 지워지지 않는다.</p>', [{ label: '취소', value: false }, { label: '로그아웃', cls: 'warn', value: true }]);
  if (!ok) return;
  await flush();
  await fb.signOut(auth);
  user = null; guild = null; members = []; gifts = []; loaded = false;
  ls.set(K_ON, null);
  ctx.render();
}

// ---------- 클라우드 저장 ----------
const userRef = () => fb.doc(db, 'users', user.uid);

async function afterLogin(announce) {
  try {
    const snap = await fb.getDoc(userRef());
    const d = snap.exists() ? snap.data() : null;
    const cur = ctx.getS();
    let S = cur && !cur.season ? cur : E.load();
    const uid = user.uid;
    const mineOrNew = x => !x?.owner || x.owner === uid;
    // 시즌 기록: 내 것이 아니면 버리고, 클라우드가 더 새로우면 그것으로 (묻지 않음)
    { const ls = E.loadSeason(); if (ls && !mineOrNew(ls)) { wipeSeason(); if (cur?.season) ctx.setS(E.load()); } }
    if (d?.season) {
      const ls = E.loadSeason(); let cs = null; try { cs = JSON.parse(d.season); } catch (e) { /* */ }
      if (cs && (!ls || (cs.savedAt || 0) > (ls.savedAt || 0) + 5000)) { saveSeasonJson(d.season); if (ctx.getS()?.season) ctx.setS(E.migrate(cs)); }
    }
    let cloud = null; if (d?.json) try { cloud = JSON.parse(d.json); } catch (e) { /* */ }
    if (S && !mineOrNew(S)) {
      // 이 기기의 기록은 다른 구글 계정의 것: 절대 내 계정으로 올리지 않는다
      if (cloud) { ctx.setS(E.migrate({ ...cloud, owner: uid })); toast('이 계정의 클라우드 기록을 불러왔다.'); }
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
        if (pick === 'cloud') { const m = E.migrate({ ...cloud, owner: uid }); if (!cur || !cur.season) ctx.setS(m); else E.save(m); toast('클라우드 기록을 불러왔다.'); S = null; }
      } else if ((S.savedAt || 0) <= (cloud.savedAt || 0)) S = null;   // 같으면 올릴 필요 없음
    } else if (!S && cloud && !ctx.getS()) { ctx.setS(E.migrate({ ...cloud, owner: uid })); toast('클라우드 기록을 불러왔다.'); }
    if (S) { S.owner = uid; if (cur === S) E.save(S); await pushNow(JSON.stringify(S)); }
    if (d?.guild) await loadGuild(d.guild, false);
    loaded = true;
    if (announce) toast(`${user.displayName || '상단주'}님, 클라우드 저장이 켜졌다.`);
    await refresh(false);
  } catch (e) { lastErr = errText(e); toast('클라우드 연결 실패: ' + lastErr); }
  ctx.render();
}

function schedulePush(json) {
  if (!user || !db) return;
  clearTimeout(pushTimer);
  // 너무 자주 올리지 않는다: 마지막 업로드 뒤 최소 20초
  const wait = Math.max(3000, 20000 - (Date.now() - lastPushed));
  pushTimer = setTimeout(() => pushNow(json), wait);
}
export async function flush() {
  const S = ctx.getS();
  if (!user || !db || !S) return;
  clearTimeout(pushTimer);
  await pushNow(JSON.stringify(S));
}
async function pushNow(json) {
  if (!user || !db) return;
  if (pushing) { pushAgain = json; return; }   // 올리는 중이면 끝난 뒤 한 번 더 (버리지 않는다)
  pushing = true;
  try {
    const s = JSON.parse(json);
    // 주인이 이 계정인 기록만 올린다 (친구 기기에서 로그인해도 남의 기록이 섞이지 않게)
    if (s.owner === user.uid) {
      if (s.season) {   // 시즌 기록: 따로 올리고, 시즌 거래 흐름·점수를 동료에게
        await fb.setDoc(userRef(), { season: json, seasonAt: s.savedAt || Date.now() }, { merge: true });
        lastPushed = Date.now();
        await pushFlow(s);
        await pushProfile(E.load());   // 동료 순위에는 혼자 하기 상단을 보인다
      } else {
        await fb.setDoc(userRef(), { json, savedAt: s.savedAt || Date.now(), name: s.player.name, guild: guild?.code || null }, { merge: true });
        lastPushed = Date.now();
        await pushProfile(s);
      }
      lastErr = '';
    }
  } catch (e) { lastErr = '저장 올리기 실패: ' + errText(e); }
  pushing = false;
  if (pushAgain) { const j = pushAgain; pushAgain = null; await pushNow(j); }
}
// 동료에게 보이는 내 요약. Firestore는 undefined 값을 받지 않으므로 JSON으로 한 번 걸러 올린다
async function pushProfile(s) {
  if (!guild || !s?.player || s.owner !== user.uid) return;
  await fb.setDoc(fb.doc(db, 'guilds', guild.code, 'members', user.uid), JSON.parse(JSON.stringify(profileOf(s))));
}

// 동료에게 보이는 내 정보 (저장 전체가 아니라 요약만)
function profileOf(s) {
  const P = s.player;
  const party = E.partyUnits(s).map(u => ({ tid: u.tid, tier: E.unitTier(u), lv: Math.round(u.lv), name: E.unitName(s, u) }));
  const base = s.base ? { city: s.base.city, lv: Object.values(s.base.b || {}).reduce((a, b) => a + b, 0) } : null;
  return {
    uid: user.uid, name: P.name, nation: P.nation, gender: P.gender, job: P.job,
    rank: E.rankName(s, P.nation), worth: Math.round(E.assets(s)), gold: Math.round(P.gold), day: s.day,
    top: Math.max(...s.units.map(u => u.lv)), units: s.units.length, party, base,
    visited: Object.keys(P.visited || {}).length, ach: Object.keys(P.ach || {}).length,
    city: P.city, at: Date.now(),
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
  toast(`${m.name}의 ${snap.name} Lv${Math.round(snap.lv)}이(가) ${GUEST_DAYS}일 동안 지원군으로 함께 싸운다.`, 4000);
  ctx.render();
}
export function guestLine(S) {
  const G = S?.guest;
  if (!G || G.until < S.day) return '';
  return `${G.snap.name} Lv${Math.round(G.snap.lv)} (${G.fromName}) · ${G.until - S.day + 1}일 남음${G.off ? ' · 쉬는 중' : ''}`;
}

// 대전: 동료 파티(찍어 둔 능력치)와 자동 전투. even이면 양쪽 모두 Lv60·장비 없이
export async function pvp(uid, even) {
  const S = ctx.getS(), m = members.find(x => x.uid === uid);
  const theirs = even ? m?.teamEven : m?.team;
  if (!S || !theirs?.length) { toast('상대 파티 정보가 없다. 상대가 게임을 한 번 저장하면 생긴다.'); return; }
  const mine = even ? evenUnits(E.partyUnits(S)) : E.partyUnits(S);
  await ctx.runBattle(S, {
    title: `대전 · ${m.name} 상단${even ? ' (레벨 맞춤)' : ''}`, enemies: [], ctx: { kind: 'pvp' },
    build: () => { const b = createBattle({ ...S, guest: null }, mine, []); b.enemies = fromSnap(theirs, 'e'); return b; },
    custom: async win => {
      const o = (S.online ??= {}); o.pvp ??= { w: 0, l: 0 }; o.vs ??= {};
      const v = (o.vs[uid] ??= { w: 0, l: 0 });
      win ? (o.pvp.w++, v.w++) : (o.pvp.l++, v.l++);
      E.save(S);
      return { html: `<h3>${win ? '승리' : '패배'}</h3><p>${esc(m.name)} 상단과의 ${even ? '레벨 맞춤 ' : ''}대전. 상대 전적 ${v.w}승 ${v.l}패 · 내 전체 ${o.pvp.w}승 ${o.pvp.l}패</p><p class="dim2">대전은 부상·경험치·돈 변화가 없다.</p>` };
    },
  });
  ctx.render();
}

// ---------- 레이드 보스 (모임 공동, 한 주에 한 마리) ----------
let raid = null;
const weekKey = () => 'w' + Math.floor((Date.now() / 86400000 + 3) / 7);   // 월요일에 바뀜
const today = () => new Date().toLocaleDateString('sv');
const raidRef = id => fb.doc(db, 'guilds', guild.code, 'raid', id);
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
  // 이번 주 보스가 아직 없으면 만든다: 동료들의 최고 레벨 평균, 체력은 사람 수만큼
  const n = Math.max(1, guild.members.length);
  const tops = members.map(m => m.top || 1);
  const lv = Math.max(10, Math.min(120, Math.round(tops.reduce((a, b) => a + b, 0) / Math.max(1, tops.length))));
  const eid = RAID_BOSSES[Math.floor(Date.now() / 86400000 / 7) % RAID_BOSSES.length];
  const maxHp = Math.max(100, Math.round(raidBase(eid, lv) * raidDmg(eid, lv) * RAID_TRIES_PER * n));
  const data = { eid, lv, maxHp, hp: maxHp, dmg: {}, names: {}, tries: {}, claimed: {}, killedAt: null, at: Date.now() };
  try { await fb.setDoc(raidRef(id), data); } catch (e) { /* 동시에 만들어졌으면 다시 읽기 */ }
  const again = await fb.getDoc(raidRef(id));
  raid = again.exists() ? { id, ...again.data() } : null;
}
// 레이드 보스는 체력이 매우 크므로 재생(최대 체력 비율)·도주·분열은 뺀다
export function raidBattle(S, foe) {
  const b = createBattle(S, E.partyUnits(S), [foe]);
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['regen', 'flee', 'split'].includes(a));
  return b;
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
    title: `상단 레이드 · ${ENEMIES[raid.eid].name}`, enemies: [foe], ctx: { kind: 'raid', boss: true },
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
  return { gold: Math.round(150 * r.lv * r.lv * k / 10) * 10, star: share * n >= 0.6 ? 2 : 1, spirit: 3 };
}
export async function raidClaim() {
  const S = ctx.getS();
  if (!S || !raid || raid.hp > 0 || raid.claimed?.[user.uid]) return;
  const rw = raidReward();
  if (!rw) return;
  await run(async () => {
    await fb.updateDoc(raidRef(raid.id), { [`claimed.${user.uid}`]: true });
    raid.claimed = { ...(raid.claimed || {}), [user.uid]: true };
    S.player.gold += rw.gold; S.player.mats.star = (S.player.mats.star || 0) + rw.star; S.player.mats.spirit = (S.player.mats.spirit || 0) + rw.spirit;
    E.save(S);
    toast(`레이드 보상: ${won(rw.gold)}, ${MATS.star.name} ${rw.star}, ${MATS.spirit.name} ${rw.spirit}`, 4200);
  });
}
function raidHtml() {
  if (!raid) return '';
  const D = ENEMIES[raid.eid], pct = Math.max(0, raid.hp) / raid.maxHp;
  const rows = Object.entries(raid.dmg || {}).sort((a, b) => b[1] - a[1]);
  const dead = raid.hp <= 0, rw = raidReward(), got = raid.claimed?.[user.uid];
  const left = triesLeft();
  return `<div class="sec">상단 레이드 (이번 주)</div>
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="gap:10px;align-items:center"><div class="cx on" style="width:64px;flex:none">${portrait(raid.eid, { nation: 'enemy', cls: D.cls, mark: D.mark })}</div>
        <div class="sp"><b class="serif" style="font-size:16px">${esc(D.name)}</b> <span class="dim2">Lv${raid.lv}</span>
          <div class="hp" style="height:8px;background:#2a2018;border-radius:4px;overflow:hidden;margin:6px 0"><i style="display:block;height:100%;width:${(pct * 100).toFixed(1)}%;background:#b8432f"></i></div>
          <span class="dim2">${dead ? '처치했다! 다음 주 월요일에 새 보스가 온다.' : `남은 체력 ${Math.round(raid.hp).toLocaleString()} / ${raid.maxHp.toLocaleString()}`}</span></div></div>
      ${dead ? (rw ? (got ? '<div class="dim2">보상을 받았다.</div>' : `<button class="pri" data-act="on-raid-claim">보상 받기 (${won(rw.gold)} · 천외운철 ${rw.star} · 영석 ${rw.spirit})</button>`) : '<div class="dim2">이번 주에는 피해를 주지 못해 보상이 없다.</div>')
        : `<button class="pri" data-act="on-raid" ${left ? '' : 'disabled'}>도전하기 (오늘 ${left}/${RAID_TRIES})</button>`}
      ${rows.length ? `<div style="display:grid;gap:2px">${rows.map(([u, d], i) => `<div class="row"><span class="sp">${i + 1}. ${esc(raid.names?.[u] || '?')}</span><span class="num">${d.toLocaleString()} (${(d / raid.maxHp * 100).toFixed(1)}%)</span></div>`).join('')}</div>` : ''}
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

// ---------- 동료 상단 ----------
const guildRef = code => fb.doc(db, 'guilds', code);
async function loadGuild(code, render = true) {
  const g = await fb.getDoc(guildRef(code));
  if (!g.exists() || !(g.data().members || []).includes(user.uid)) { guild = null; return false; }
  guild = { code, ...g.data() };
  if (render) ctx.render();
  return true;
}

export async function createGuild() {
  if (!user) return;
  let name = `${ctx.getS()?.player.name || ''} 동맹`.trim();
  lastInput = name;
  const ok = await modal(`<h3>동료 상단 만들기</h3><p>친구들을 초대할 모임을 만든다. 최대 ${MAX_MEMBERS}명.</p><input id="gname" maxlength="12" value="${esc(name)}" placeholder="모임 이름 (12자까지)" autocomplete="off">`,
    [{ label: '취소', value: false }, { label: '만들기', cls: 'pri', value: true }]);
  if (!ok) return;
  name = (lastInput || name).slice(0, 12) || '동맹';
  await run(async () => {
    for (let t = 0; t < 5; t++) {
      const code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
      const ex = await fb.getDoc(guildRef(code));
      if (ex.exists()) continue;
      await fb.setDoc(guildRef(code), { name, owner: user.uid, members: [user.uid], createdAt: Date.now() });
      guild = { code, name, owner: user.uid, members: [user.uid] };
      await flush();
      await refresh(false);
      toast(`「${name}」을(를) 만들었다. 초대 링크를 친구에게 보내자.`, 4000);
      return;
    }
    throw new Error('코드를 만들지 못했다. 다시 시도해 주세요.');
  });
}
// modal 안 입력칸 값을 닫히기 전에 받아 둔다
let lastInput = '';
document.addEventListener('input', e => { if (e.target?.id === 'gname' || e.target?.id === 'gcode') lastInput = e.target.value.trim(); });

export async function joinGuild(codeIn) {
  if (!user) return;
  let code = codeIn;
  if (!code) {
    lastInput = '';
    const ok = await modal('<h3>코드로 참가</h3><input id="gcode" maxlength="6" placeholder="초대 코드 6자리" autocomplete="off" style="text-transform:uppercase">', [{ label: '취소', value: false }, { label: '참가', cls: 'pri', value: true }]);
    if (!ok) return;
    code = lastInput;
  }
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) { toast('코드는 6자리다.'); return; }
  if (guild?.code === code) { ls.set(K_JOIN, null); toast('이미 이 모임에 있다.'); ctx.render(); return; }
  if (guild) {
    const ok = await modal(`<h3>모임 옮기기</h3><p>지금 모임 「${esc(guild.name)}」에서 나가고 새 모임에 들어간다.</p>`, [{ label: '취소', value: false }, { label: '옮기기', cls: 'pri', value: true }]);
    if (!ok) return;
  }
  await run(async () => {
    const ref = guildRef(code);
    await fb.runTransaction(db, async tx => {
      const g = await tx.get(ref);
      if (!g.exists()) throw new Error('그런 코드의 모임이 없다.');
      const m = g.data().members || [];
      if (m.includes(user.uid)) return;
      if (m.length >= MAX_MEMBERS) throw new Error(`모임이 가득 찼다 (${MAX_MEMBERS}명).`);
      tx.update(ref, { members: fb.arrayUnion(user.uid) });
    });
    if (guild) await leaveCurrent();
    await loadGuild(code, false);
    ls.set(K_JOIN, null);
    await flush();
    await refresh(false);
    toast(`「${guild.name}」에 들어갔다.`);
  });
}

async function leaveCurrent() {
  if (!guild) return;
  const code = guild.code;
  try { await fb.deleteDoc(fb.doc(db, 'guilds', code, 'members', user.uid)); } catch (e) { /* */ }
  await fb.updateDoc(guildRef(code), { members: fb.arrayRemove(user.uid) });
  guild = null; members = []; gifts = [];
  await fb.setDoc(userRef(), { guild: null }, { merge: true });
}
export async function leaveGuild() {
  if (!guild) return;
  const ok = await modal(`<h3>모임에서 나가기</h3><p>「${esc(guild.name)}」에서 나간다. 받지 않은 선물은 사라진다. 초대 코드가 있으면 다시 들어올 수 있다.</p>`, [{ label: '취소', value: false }, { label: '나가기', cls: 'warn', value: true }]);
  if (!ok) return;
  await run(leaveCurrent);
}

export function inviteLink() { return guild ? `${location.origin}${location.pathname}?join=${guild.code}` : ''; }
export async function share() {
  if (!guild) return;
  const url = inviteLink(), text = `천상(天商) 동료 상단 「${guild.name}」에 들어와! 코드 ${guild.code}`;
  try { if (navigator.share) { await navigator.share({ title: '천상 초대', text, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('초대 링크를 복사했다. 카톡에 붙여 넣자.'); }
  catch (e) { modal(`<h3>초대 링크</h3><p class="dim2">길게 눌러 복사하세요.</p><div class="card" style="word-break:break-all;user-select:all">${esc(url)}</div>`); }
}

export async function refresh(render = true) {
  if (!user || !db) return;
  try {
    if (guild) {
      await loadGuild(guild.code, false);
      if (guild) {
        const ms = await fb.getDocs(fb.collection(db, 'guilds', guild.code, 'members'));
        members = ms.docs.map(d => d.data()).filter(m => guild.members.includes(m.uid));
        // 내 정보가 아직 없으면 지금 올리고 다시 읽는다
        if (!members.some(m => m.uid === user.uid)) {
          const cur = ctx.getS(), main = cur && !cur.season ? cur : E.load();
          if (main?.owner === user.uid) { await pushProfile(main); const again = await fb.getDocs(fb.collection(db, 'guilds', guild.code, 'members')); members = again.docs.map(d => d.data()).filter(m => guild.members.includes(m.uid)); }
        }
        const gs = await fb.getDocs(fb.query(fb.collection(db, 'guilds', guild.code, 'gifts'), fb.where('to', '==', user.uid)));
        gifts = gs.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at);
        await loadRaid();
        await loadSeason();
        try { watchRooms(); } catch (e) { /* */ }
      }
    }
    lastErr = '';
  } catch (e) { lastErr = '동료 정보 읽기 실패: ' + errText(e); }
  if (render) ctx.render();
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
      await fb.addDoc(fb.collection(db, 'guilds', guild.code, 'gifts'), { from: user.uid, fromName: S.player.name, to, kind, key, n, cost, at: Date.now() });
      toast(`${m.name}에게 ${giftText({ kind, key, n })}을(를) 보냈다.`);
    } catch (e) { take(-1); E.save(S); throw e; }
  });
}
export const giftText = g => g.kind === 'gold' ? won(g.n) : g.kind === 'mat' ? `${MATS[g.key]?.name || g.key} ${g.n}개` : `${GOODS[g.key]?.name || g.key} ${g.n}개`;

export async function claimGift(id) {
  const S = ctx.getS(), g = gifts.find(x => x.id === id);
  if (!S || !g) return;
  if (g.kind === 'good') {
    if (!GOODS[g.key]) { toast('알 수 없는 물건이다.'); return; }
    if (E.cargoCount(S) + g.n > E.cartCap(S)) { toast('수레에 자리가 없다. 물건을 팔고 다시 받자.'); return; }
  }
  await run(async () => {
    await fb.deleteDoc(fb.doc(db, 'guilds', guild.code, 'gifts', id));   // 먼저 지워서 두 번 받지 않게
    if (g.kind === 'gold') S.player.gold += g.n;
    else if (g.kind === 'mat') S.player.mats[g.key] = (S.player.mats[g.key] || 0) + g.n;
    else { const it = S.player.cargo[g.key] || (S.player.cargo[g.key] = { q: 0, cost: 0 }); it.cost = Math.round((it.cost * it.q + (g.cost || GOODS[g.key].base) * g.n) / (it.q + g.n)); it.q += g.n; }
    gifts = gifts.filter(x => x.id !== id);
    E.save(S);
    toast(`${g.fromName}의 선물 ${giftText(g)}을(를) 받았다.`);
  });
}
export const giftCount = () => gifts.length;

// ---------- 3단계: 시즌제 공유 세상 ----------
// 모임마다 한 번에 시즌 하나. 시즌 기록은 혼자 하던 기록과 따로이며, 게임 날짜 SEASON_DAYS일째의 재산으로 순위를 매긴다.
// 동료들이 어느 도시에서 무엇을 팔고 샀는지(흐름)가 내 세상의 시세에 반영된다: 팔면 그 도시 재고가 늘어난 것처럼(값↓), 사면 줄어든 것처럼(값↑).
export const SEASON_DAYS = 360;
const FLOW_HALF = 6 * 3600 * 1000;      // 동료 거래의 영향은 실제 시간 6시간마다 절반으로
const SEASON_REAL = { 7: '1주', 14: '2주', 28: '4주' };
const SEASON_PRIZE = [100000, 50000, 30000], SEASON_JOIN = 10000;   // 혼자 하기 기록으로 받는 상금
let season = null;       // { sid, n, startAt, endAt, results, claimed }
let flows = [];          // 동료들의 흐름 문서
let myFlow = { f: {}, feed: [] };
let flowTimer = null;
const seasonRef = sid => fb.doc(db, 'guilds', guild.code, 'season', sid);
const flowRef = (sid, uid) => fb.doc(db, 'guilds', guild.code, 'season', sid, 'flow', uid);
const decay = (v, t) => v * Math.pow(0.5, (Date.now() - t) / FLOW_HALF);
const seasonActive = () => season && !season.results && Date.now() < season.endAt;

async function loadSeason() {
  if (!guild) { season = null; flows = []; return; }
  const all = await fb.getDocs(fb.collection(db, 'guilds', guild.code, 'season'));
  const list = all.docs.map(d => ({ sid: d.id, ...d.data() })).sort((a, b) => b.startAt - a.startAt);
  season = list[0] || null;
  if (!season) { flows = []; return; }
  const fs = await fb.getDocs(fb.collection(db, 'guilds', guild.code, 'season', season.sid, 'flow'));
  flows = fs.docs.map(d => ({ uid: d.id, ...d.data() }));
  const mine = flows.find(x => x.uid === user.uid);
  if (mine) myFlow = { f: { ...(mine.f || {}), ...pendingFlow(myFlow.f, mine.f) }, feed: mine.feed || [] };
  // 시즌 시간이 끝났으면 결과를 적어 둔다 (누가 먼저 보든 한 번)
  if (!season.results && Date.now() >= season.endAt) {
    const results = standings().map(x => ({ uid: x.uid, name: x.name, worth: x.worth, final: !!x.final }));
    try { await fb.updateDoc(seasonRef(season.sid), { results }); season.results = results; } catch (e) { /* */ }
  }
  startFlowTimer();
}
// 아직 못 올린 내 흐름은 서버 값보다 앞선다
function pendingFlow(local, server = {}) { const o = {}; for (const [k, x] of Object.entries(local)) if (!server[k] || x.t > server[k].t) o[k] = x; return o; }
function startFlowTimer() {
  clearInterval(flowTimer);
  flowTimer = setInterval(async () => {
    const S = ctx.getS();
    if (!user || !guild || !season || !S?.season || S.season.sid !== season.sid || document.hidden) return;
    try {
      const fs = await fb.getDocs(fb.collection(db, 'guilds', guild.code, 'season', season.sid, 'flow'));
      flows = fs.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch (e) { /* */ }
  }, 120000);
}
// 시세에 더할 동료들의 흐름 (나는 빼고)
E.HOOK.flow = (s, c, g) => {
  if (!s.season || !season || s.season.sid !== season.sid) return 0;
  let v = 0; const k = c + '|' + g;
  for (const F of flows) if (F.uid !== user?.uid && F.f?.[k]) v += decay(F.f[k].v, F.f[k].t);
  return Math.round(v);
};
// 내가 시즌 기록에서 사고팔면 흐름에 쌓는다 (저장할 때 함께 올라감)
E.HOOK.trade = (s, c, g, q) => {
  if (!s.season) return;
  const k = c + '|' + g, x = myFlow.f[k];
  myFlow.f[k] = { v: Math.round((x ? decay(x.v, x.t) : 0) + q), t: Date.now() };
  if (Math.abs(q) >= 30) {
    myFlow.feed = [{ t: Date.now(), text: `${s.player.name}: ${CITIES[c].name}에서 ${GOODS[g].name} ${Math.abs(q)}개 ${q > 0 ? '팔았다' : '샀다'}` }, ...(myFlow.feed || [])].slice(0, 8);
  }
};
async function pushFlow(s) {
  if (!guild || !season || s.season.sid !== season.sid) return;
  // 거의 사라진 흐름은 지운다
  for (const [k, x] of Object.entries(myFlow.f)) if (Math.abs(decay(x.v, x.t)) < 1) delete myFlow.f[k];
  const worth = Math.round(E.assets(s));
  await fb.setDoc(flowRef(season.sid, user.uid), { name: s.player.name, worth, day: s.day, final: s.season.final || null, f: myFlow.f, feed: myFlow.feed || [], at: Date.now() });
}
// 순위: 결산을 마친 사람은 그때 재산, 아직이면 지금 재산
function standings() {
  return flows.map(F => ({ uid: F.uid, name: F.name, worth: F.final?.worth ?? F.worth, day: F.final ? SEASON_DAYS : F.day, final: !!F.final, at: F.at }))
    .sort((a, b) => b.worth - a.worth);
}
// 게임 날짜가 끝에 닿으면 결산 (main.js render에서 부름)
export function seasonTick(S) {
  if (!S?.season || S.season.final || S.day < SEASON_DAYS) return;
  S.season.final = { worth: Math.round(E.assets(S)), at: Date.now() };
  E.save(S);
  modal(`<h3>시즌 결산</h3><p>${E.dateText(S.day)}, 시즌의 1년이 끝났다. 최종 재산 <b>${won(S.season.final.worth)}</b>으로 순위에 오른다.</p><p class="dim2">계속 놀 수는 있지만 순위 점수는 더 바뀌지 않는다.</p>`);
  flush();
}
export async function startSeason() {
  if (!guild) return;
  if (seasonActive()) { toast('이미 진행 중인 시즌이 있다.'); return; }
  let chosen = null;
  const pick = e => { const b = e.target.closest('[data-weeks]'); if (b) { chosen = +b.dataset.weeks; $('#modal .btns button')?.click(); } };
  document.addEventListener('click', pick, true);
  await modal(`<h3>새 시즌 시작</h3><p>모임 모두가 새 상단으로 같은 날(1588년 3월 1일)부터 시작한다. 서로의 거래가 시세에 영향을 주고, 게임 날짜로 1년째 재산으로 순위를 겨룬다. 혼자 하던 기록은 그대로 남는다.</p>
    <p class="dim2">시즌 기간(실제 시간): 끝나면 순위가 확정되고 혼자 하기 기록으로 상금을 받는다.</p>
    <div class="row" style="gap:6px">${Object.entries(SEASON_REAL).map(([d, n]) => `<button class="sm" data-weeks="${d}">${n}</button>`).join('')}</div>`, [{ label: '취소', value: false }]);
  document.removeEventListener('click', pick, true);
  if (!chosen) return;
  await run(async () => {
    const n = (season?.n || 0) + 1, sid = 's' + Date.now().toString(36);
    await fb.setDoc(seasonRef(sid), { n, startAt: Date.now(), endAt: Date.now() + chosen * 86400000, by: user.uid, byName: ctx.getS()?.player.name || '', results: null, claimed: {} });
    await loadSeason();
    toast(`시즌 ${n}이 시작됐다. 「시즌 참가」로 새 상단을 만들자.`, 4000);
  });
}
// 시즌 참가: 새 주인공 만들기 화면으로 (main.js가 처리)
export function joinSeason() {
  if (!seasonActive()) return;
  const ex = E.loadSeason();
  if (ex?.season?.sid === season.sid) { switchTo('season'); return; }
  myFlow = { f: {}, feed: [] };
  ctx.newSeasonChar({ sid: season.sid, code: guild.code, n: season.n, days: SEASON_DAYS, endAt: season.endAt });
}
// 혼자 하기 ↔ 시즌 기록 바꾸기
export function switchTo(which) {
  const cur = ctx.getS();
  if (cur) E.save(cur);
  const next = which === 'season' ? E.loadSeason() : E.load();
  if (!next) { toast(which === 'season' ? '시즌 기록이 없다.' : '혼자 하기 기록이 없다.'); return; }
  ctx.setS(next);
  toast(which === 'season' ? `시즌 ${next.season.n} 기록으로 바꿨다.` : '혼자 하기 기록으로 돌아왔다.');
}
export async function claimSeason() {
  const S = ctx.getS();
  if (!season?.results || season.claimed?.[user.uid]) return;
  const i = season.results.findIndex(r => r.uid === user.uid);
  if (i < 0) return;
  const prize = SEASON_PRIZE[i] ?? SEASON_JOIN;
  const main = S && !S.season ? S : E.load();
  if (!main) { toast('상금을 받을 혼자 하기 기록이 없다.'); return; }
  await run(async () => {
    await fb.updateDoc(seasonRef(season.sid), { [`claimed.${user.uid}`]: true });
    season.claimed = { ...(season.claimed || {}), [user.uid]: true };
    main.player.gold += prize;
    (main.player.seasonMedals ??= []).push({ n: season.n, rank: i + 1, of: season.results.length });
    E.save(main);
    if (S && S.season) { /* 지금 화면은 시즌 기록: 혼자 하기 저장에만 넣었다 */ }
    toast(`시즌 ${season.n} ${i + 1}위 상금 ${won(prize)}을 혼자 하기 기록으로 받았다.`, 4200);
  });
}
export const seasonBadge = S => S?.season ? `시즌 ${S.season.n}${S.season.final ? ' · 결산 끝' : ` · ${Math.max(0, SEASON_DAYS - S.day)}일 남음`}` : '';
function seasonHtml(S) {
  const inSeason = !!S?.season;
  const ex = E.loadSeason(), mine = ex?.season?.sid && season && ex.season.sid === season.sid;
  const left = season ? season.endAt - Date.now() : 0;
  const dleft = left > 0 ? (left > 86400000 ? `${Math.ceil(left / 86400000)}일` : `${Math.ceil(left / 3600000)}시간`) : '';
  const st = season ? (season.results || standings()) : [];
  const feed = flows.flatMap(F => F.uid === user.uid ? [] : (F.feed || [])).sort((a, b) => b.t - a.t).slice(0, 6);
  let body;
  if (!season || (season.results && season.claimed?.[user.uid]) || (season.results && !season.results.some(r => r.uid === user.uid))) {
    body = `${season?.results ? `<div class="dim2">지난 시즌 ${season.n}: ${season.results.slice(0, 3).map((r, i) => `${i + 1}위 ${esc(r.name)}`).join(' · ')}</div>` : ''}
      <p style="margin:0">모임 모두가 새 상단으로 같은 날 시작해 1년 동안 누가 더 버는지 겨룬다. 서로의 거래가 시세를 움직인다.</p>
      ${inSeason ? `<button data-act="on-season-main">혼자 하기 기록으로 돌아가기</button>` : ''}
      <button class="pri" data-act="on-season-start">새 시즌 시작</button>`;
  } else if (season.results) {
    const i = season.results.findIndex(r => r.uid === user.uid);
    body = `<div><b>시즌 ${season.n} 끝!</b> 내 순위 ${i + 1}위 / ${season.results.length}명</div>
      <button class="pri" data-act="on-season-claim">상금 ${won(SEASON_PRIZE[i] ?? SEASON_JOIN)} 받기 (혼자 하기 기록으로)</button>
      ${inSeason ? `<button data-act="on-season-main">혼자 하기 기록으로 돌아가기</button>` : ''}`;
  } else {
    body = `<div class="row" style="align-items:center"><b class="sp">시즌 ${season.n} 진행 중</b><span class="dim2">${dleft} 남음</span></div>
      ${inSeason ? `<div>지금 <b>시즌 기록</b>으로 하는 중 · 게임 날짜 ${Math.min(S.day, SEASON_DAYS)}/${SEASON_DAYS}일${S.season.final ? ' · 결산 끝' : ''}</div><button data-act="on-season-main">혼자 하기 기록으로 돌아가기</button>`
        : mine ? `<button class="pri" data-act="on-season-go">시즌 기록으로 하기</button>` : `<button class="pri" data-act="on-season-join">시즌 참가 (새 상단 만들기)</button>`}`;
  }
  return `<div class="sec">시즌 (공유 세상)</div>
    <div class="card" style="display:grid;gap:6px">${body}
      ${st.length ? `<div style="display:grid;gap:2px">${st.map((r, i) => `<div class="row"><span class="sp">${i + 1}. ${esc(r.name)}${r.final ? ' <span class="tag">결산</span>' : r.day != null ? ` <span class="dim2">${r.day}일째</span>` : ''}</span><span class="num">${won(r.worth)}</span></div>`).join('')}</div>` : ''}
      ${feed.length ? `<div class="dim2">동료 거래 소식</div>${feed.map(x => `<div class="dim2">· ${esc(x.text)}</div>`).join('')}` : ''}
      <div class="dim2">순위는 게임 날짜 ${SEASON_DAYS}일째 재산(아직이면 지금 재산). 시즌이 끝나면 1·2·3위 ${SEASON_PRIZE.map(won).join('·')}, 참가 ${won(SEASON_JOIN)}을 혼자 하기 기록으로 받는다.</div>
    </div>`;
}

// ---------- 4단계: 실시간 협동 전투 (Realtime Database) ----------
// 방장 폰이 전투를 계산하고, 사건과 체력을 rooms/{모임}/{방}/frames로 보낸다. 다른 사람은 같은 화면을 재생하고 자기 용병 필살기만 누른다.
const DIFF = { 1: { name: '보통', mult: 1 }, 2: { name: '어려움', mult: 1.4 }, 3: { name: '지옥', mult: 2 } };
let room = null, roomId = null, roomOff = null, roomOpen = false, coopLive = null;
let openRooms = {}, roomsOff = null;
const R = (...p) => fb.dbRef(rtdb, ['rooms', guild.code, ...p].join('/'));
const C = (...p) => fb.dbRef(rtdb, ['coop', guild.code, ...p].join('/'));   // 전투 프레임·입력은 방 목록과 따로 (목록이 가벼워지게)
const clean = o => JSON.parse(JSON.stringify(o));
const getRtdb = () => (rtdb ??= fb.getDatabase(fbApp));
const perHead = n => Math.max(1, Math.min(4, Math.floor(8 / Math.max(1, n))));
// 모임의 열린 방 목록을 지켜본다
function watchRooms() {
  if (!guild || roomsOff) return;
  getRtdb();
  roomsOff = fb.onValue(fb.dbRef(rtdb, 'rooms/' + guild.code), snap => {
    openRooms = snap.val() || {};
    for (const [id, r] of Object.entries(openRooms)) if (!r?.host || Date.now() - (r.at || 0) > 3 * 3600000) delete openRooms[id];
    if (roomId && !openRooms[roomId]) leftRoom('방이 닫혔다.');
    else if (roomId) { room = openRooms[roomId]; if (roomOpen) drawRoom(); maybeStart(); }
    ctx.render();
  }, () => {});
}
function myUnitsSnap(S, n) {
  const ids = (S.online?.coop || []).filter(id => S.party.includes(id) || S.units.some(u => u.uid === id));
  let units = ids.map(id => S.units.find(u => u.uid === id)).filter(Boolean);
  if (!units.length) units = E.partyUnits(S);
  return snapTeam(S, units.slice(0, n), artOf(S)).map(x => ({ ...x, owner: user.uid }));
}
export async function openRoom() {
  const S = ctx.getS();
  if (!S || !guild) return;
  await run(async () => {
    getRtdb();
    const ref = fb.dbPush(R());
    roomId = ref.key;
    await fb.dbSet(ref, { host: user.uid, hostName: S.player.name, state: 'lobby', at: Date.now(), foe: { eid: RAID_BOSSES[0], diff: 1 },
      members: { [user.uid]: { name: S.player.name, units: myUnitsSnap(S, 4), at: Date.now() } } });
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
    await fb.dbSet(mref, { name: S.player.name, units: myUnitsSnap(S, 4), at: Date.now() });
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
function showRoom() { roomOpen = true; room = openRooms[roomId] || room; drawRoom(true); }
function drawRoom(first) {
  const S = ctx.getS();
  if (!room) return;
  const ms = Object.entries(room.members || {}), n = ms.length, per = perHead(n);
  const isHost = room.host === user.uid, D = ENEMIES[room.foe?.eid];
  const lv = coopLevel(room);
  const html = `<div class="coop"><h3>함께 싸우기</h3><p class="dim2">방장 ${esc(room.hostName)} · ${n}/8명 · 한 사람당 ${per}명까지 출전 (모두 합쳐 8명)</p>
    <div class="card" style="display:grid;gap:6px">${ms.map(([uid, m]) => `<div><b>${esc(m.name)}</b>${uid === room.host ? ' <span class="tag">방장</span>' : ''}
      <div class="dim2">${(m.units || []).slice(0, per).map(x => `${esc(x.name)} Lv${Math.round(x.lv)}`).join(', ') || '용병 없음'}</div></div>`).join('')}</div>
    <div class="row" style="gap:6px;margin:8px 0"><button class="sm" data-act="on-coop-units">내 출전 용병 고르기</button></div>
    <div class="sec">상대</div>
    <div class="card" style="display:grid;gap:6px">
      <div><b>${esc(D?.name || '?')}</b> Lv${lv} · ${DIFF[room.foe?.diff || 1].name}</div>
      ${isHost ? `<div class="row" style="gap:4px;flex-wrap:wrap">${RAID_BOSSES.map(e => `<button class="sm ${room.foe?.eid === e ? 'pri' : ''}" data-act="on-coop-foe" data-e="${e}">${esc(ENEMIES[e].name)}</button>`).join('')}</div>
        <div class="row" style="gap:4px">${Object.entries(DIFF).map(([k, d]) => `<button class="sm ${+room.foe?.diff === +k ? 'pri' : ''}" data-act="on-coop-diff" data-d="${k}">${d.name}</button>`).join('')}</div>` : '<div class="dim2">상대는 방장이 고른다.</div>'}
      <div class="dim2">레벨은 출전 용병 평균. 이기면 모두 돈·영석(어려움부터 천외운철)을 받는다. 지거나 끊겨도 잃는 것은 없다.</div>
    </div>
    <div class="two" style="margin-top:10px"><button data-act="on-coop-leave">${isHost ? '방 닫기' : '나가기'}</button>${isHost ? `<button class="pri" data-act="on-coop-start" ${n < 1 ? 'disabled' : ''}>싸움 시작</button>` : '<button disabled>방장이 시작하길 기다리는 중…</button>'}</div></div>`;
  if (first || !$('#sheet .coop')) openSheet(html); else $('#sheet').innerHTML = html;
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
export async function coopFoe(eid, diff) {
  if (!room || room.host !== user.uid) return;
  await fb.dbUpdate(R(roomId, 'foe'), { ...(eid ? { eid } : {}), ...(diff ? { diff: +diff } : {}) });
}
// 방장: 전투 준비 → setup을 올리고 시작
export async function coopStart() {
  const S = ctx.getS();
  if (!room || room.host !== user.uid || room.state !== 'lobby') return;
  const allies = coopAllies(room).map((x, i) => ({ ...x }));
  const lv = coopLevel(room), d = DIFF[room.foe.diff || 1];
  const foe = { eid: room.foe.eid, lv, mult: d.mult };
  const b = createBattle({ ...S, guest: null }, [], [foe]);
  b.allies = fromSnap(allies, 'a', 'c').map((f, i) => ({ ...f, owner: allies[i].owner, name: allies[i].name }));
  b.big = 1 + PARTY_SCALE * Math.max(0, b.allies.length - 5);
  if (b.big > 1) for (const f of b.enemies) bigUp(f, b.big);
  for (const f of b.enemies) f.ab = (f.ab || []).filter(a => !['flee'].includes(a));
  const plain = f => JSON.parse(JSON.stringify(f));
  await fb.dbRemove(C(roomId)).catch(() => {});
  fb.onDisconnect(C(roomId)).remove();
  await fb.dbUpdate(R(roomId), { state: 'battle', setup: { allies: b.allies.map(plain), enemies: b.enemies.map(plain), lv, diff: room.foe.diff || 1, eid: foe.eid } });
  coopLive = { b, foe };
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
  const title = `함께 싸우기 · ${ENEMIES[eid].name} (${DIFF[diff].name})`;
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
    title, enemies: [{ eid, lv }], ctx: { kind: 'coop', boss: true }, me: user.uid,
    build: isHost ? () => live.b : undefined, host, mirror,
    custom: async win => {
      for (const o of offs) try { o(); } catch (e) { /* */ }
      if (isHost) { try { await fb.dbUpdate(R(id), { state: 'done', result: win ? 'win' : 'lose' }); } catch (e) { /* */ } setTimeout(() => { fb.dbRemove(R(id)).catch(() => {}); fb.dbRemove(C(id)).catch(() => {}); }, 4000); }
      coopLive = null; room = null; roomId = null;
      if (!win) return { html: `<h3>패배</h3><p>${gone && !isHost ? '방장과 연결이 끊겼다. ' : ''}함께 싸운 용병들이 물러났다. 잃은 것은 없다.</p>` };
      const o = toOldLv(lv), k = DIFF[diff].mult;
      const gold = Math.round(o * 12 * 4 * 3 * k / 10) * 10, spirit = 1 + diff, star = diff >= 2 ? diff - 1 : 0;
      S.player.gold += gold; S.player.mats.spirit = (S.player.mats.spirit || 0) + spirit; if (star) S.player.mats.star = (S.player.mats.star || 0) + star;
      E.save(S);
      return { html: `<h3>함께 승리!</h3><p>${ENEMIES[eid].name}(${DIFF[diff].name})를 물리쳤다.</p><p>${won(gold)} · 영석 ${spirit}${star ? ` · 천외운철 ${star}` : ''}</p>` };
    },
  });
  ctx.render();
}
function coopHtml() {
  if (!guild) return '';
  const list = Object.entries(openRooms);
  return `<div class="sec">함께 싸우기 (실시간)</div>
    <div class="card" style="display:grid;gap:6px">
      ${roomId ? `<button class="pri" data-act="on-coop-show">내 방 보기</button>` : `<button class="pri" data-act="on-coop-open">방 열기</button>`}
      ${list.filter(([id]) => id !== roomId).map(([id, r]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp"><b>${esc(r.hostName)}</b>의 방 · ${Object.keys(r.members || {}).length}명 · ${esc(ENEMIES[r.foe?.eid]?.name || '')} ${r.state === 'lobby' ? '' : '<span class="tag">싸우는 중</span>'}</span>${r.state === 'lobby' && !roomId ? `<button class="sm" data-act="on-coop-join" data-id="${esc(id)}">들어가기</button>` : ''}</div>`).join('')}
      <div class="dim2">모였을 때 각자 용병을 내서 한 파티(최대 8명)로 보스와 싸운다. 방장 폰이 전투를 돌리고, 각자 자기 용병의 필살기를 누른다. 끊긴 사람의 용병은 자동으로 싸운다.</div>
    </div>`;
}

// ---------- 화면 ----------
export function render() {
  const S = ctx.getS();
  if (!user) {
    return `<div class="sec">동료 (온라인)</div>
      <div class="card" style="display:grid;gap:8px">
        <p style="margin:0">구글 계정으로 로그인하면 기록이 클라우드에 저장되어 폰과 PC를 오갈 수 있고, 친구들과 동료 상단을 맺어 순위를 겨루고 선물을 주고받을 수 있다.</p>
        <p class="dim2" style="margin:0">혼자 하기는 로그인하지 않아도 지금처럼 된다.</p>
        ${pendingJoin() ? `<div class="tag">초대 코드 ${esc(pendingJoin())} — 로그인하면 참가할 수 있다</div>` : ''}
        <button class="pri" data-act="on-login" ${busy ? 'disabled' : ''}>${busy ? '연결 중…' : '구글로 로그인'}</button>
        ${lastErr ? `<div class="dim2">${esc(lastErr)}</div>` : ''}
      </div>`;
  }
  const me = user.displayName || user.email || '상단주';
  const head = `<div class="sec">동료 (온라인)</div>
    <div class="card row" style="gap:8px;align-items:center"><span class="sp"><b>${esc(me)}</b><br><span class="dim2">클라우드 저장 켜짐${lastPushed ? ` · ${new Date(lastPushed).toLocaleTimeString()} 저장` : ''}</span></span>
      <button class="sm" data-act="on-refresh" ${busy ? 'disabled' : ''}>새로고침</button><button class="sm" data-act="on-logout">로그아웃</button></div>
    ${lastErr ? `<div class="card dim2">${esc(lastErr)}</div>` : ''}`;
  if (!loaded) return head + '<div class="empty">불러오는 중…</div>';
  if (!guild) {
    const pj = pendingJoin();
    return head + `<div class="card" style="display:grid;gap:8px">
      <p style="margin:0">아직 동료 상단이 없다. 한 명이 모임을 만들고 초대 링크를 보내면 된다 (최대 ${MAX_MEMBERS}명).</p>
      ${pj ? `<button class="pri" data-act="on-join" data-code="${esc(pj)}" ${busy ? 'disabled' : ''}>초대받은 모임(${esc(pj)})에 참가</button>` : ''}
      <button class="${pj ? '' : 'pri'}" data-act="on-create" ${busy ? 'disabled' : ''}>모임 만들기</button>
      <button data-act="on-join" ${busy ? 'disabled' : ''}>코드로 참가</button></div>`;
  }
  const pj = pendingJoin();
  const list = [...members].sort((a, b) => b.worth - a.worth);
  const missing = guild.members.filter(u => !members.some(m => m.uid === u));
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
  return head + `
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="align-items:center"><b class="sp serif" style="font-size:17px">${esc(guild.name)}</b><span class="dim2">${guild.members.length}/${MAX_MEMBERS}명</span></div>
      <div class="row" style="gap:6px;align-items:center"><span class="sp">초대 코드 <b class="num" style="letter-spacing:2px">${esc(guild.code)}</b></span><button class="sm pri" data-act="on-share">초대 링크 보내기</button></div>
      ${pj && pj !== guild.code ? `<button class="sm" data-act="on-join" data-code="${esc(pj)}">받은 초대(${esc(pj)})로 모임 옮기기</button>` : ''}
    </div>
    ${gifts.length ? `<div class="sec">받은 선물 ${gifts.length}</div><div class="card" style="display:grid;gap:6px">${gifts.map(g => `<div class="row" style="align-items:center;gap:6px"><span class="sp"><b>${esc(g.fromName)}</b> → ${esc(giftText(g))}</span><button class="sm pri" data-act="on-claim" data-id="${esc(g.id)}">받기</button></div>`).join('')}</div>` : ''}
    ${coopHtml()}
    ${seasonHtml(S)}
    ${raidHtml()}
    <div class="sec">지원군</div>
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="gap:6px;align-items:center"><span class="sp">함께하는 지원군: ${guestLine(S) ? `<b>${esc(guestLine(S))}</b>` : '<span class="dim2">없음 — 동료 이름을 눌러 빌리자</span>'}</span>${guestLine(S) ? `<button class="sm" data-act="on-guest-off">${S.guest.off ? '다시 출전' : '쉬게 하기'}</button>` : ''}</div>
      <div class="row" style="gap:6px;align-items:center"><span class="sp">내가 빌려줄 용병: <b>${esc(lendUnit(S) ? `${E.unitName(S, lendUnit(S))} Lv${Math.round(lendUnit(S).lv)}` : '없음')}</b></span><button class="sm" data-act="on-lend">바꾸기</button></div>
      <div class="dim2">지원군은 ${GUEST_DAYS}일 동안 모든 전투에 한 자리 더 끼어 싸운다(내 최고 레벨+5까지로 맞춰짐). 경험치·부상은 없다.</div>
    </div>
    <div class="sec">동료 순위 (재산)</div>
    <div class="card">${list.map((m, i) => `<div class="rank-row ${m.uid === user.uid ? 'me' : ''}" data-act="on-view" data-uid="${esc(m.uid)}" style="cursor:pointer">
        <span style="width:24px">${i + 1}</span><span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${esc(FACTIONS[m.nation]?.name || '')} · ${esc(m.rank || '')} · 최고 Lv${m.top} · ${esc(E.dateText(m.day))} · ${ago(m.at)}</span></span><span class="num">${won(m.worth)}</span></div>`).join('')}${missing.map(u => `<div class="rank-row"><span style="width:24px">·</span><span class="sp dim2">${u === user.uid ? '나 — 정보 올리는 중… 새로고침을 눌러 보자' : '참가한 동료 — 아직 정보가 없다 (그 사람이 게임을 열고 동료 탭을 한 번 보면 생긴다)'}</span></div>`).join('')}${!list.length && !missing.length ? '<div class="empty">아직 정보가 없다. 새로고침을 눌러 보자.</div>' : ''}</div>
    <div class="sec">대전 전적</div>
    <div class="card">${[...members].sort((a, b) => (b.pvp?.w || 0) - (a.pvp?.w || 0)).map(m => { const v = S.online?.vs?.[m.uid];
      return `<div class="row" style="gap:6px;align-items:center;padding:3px 0"><span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${m.pvp?.w || 0}승 ${m.pvp?.l || 0}패${v && m.uid !== user.uid ? ` · 나와 ${v.w}승 ${v.l}패` : ''}</span></span>${m.uid === user.uid ? '<span class="dim2">나</span>' : `<button class="sm" data-act="on-pvp" data-uid="${esc(m.uid)}">대전</button><button class="sm" data-act="on-pvp" data-uid="${esc(m.uid)}" data-even="1">Lv${EVEN_LV} 맞춤</button>`}</div>`; }).join('')}
      <div class="dim2">상대가 마지막으로 저장한 출전 파티와 자동으로 싸운다. 맞춤 대전은 양쪽 모두 Lv${EVEN_LV}·장비 없이 조합과 진형만으로 겨룬다.</div></div>
    <div class="dim2" style="margin:6px 12px">이름을 누르면 그 상단의 파티와 본거지를 구경하고 선물을 보낼 수 있다. 내 정보는 저장할 때마다 동료에게 올라간다.</div>
    <div style="margin:10px 12px"><button class="sm warn" data-act="on-leave">모임에서 나가기</button></div>`;
}

export function view(uid) {
  const m = members.find(x => x.uid === uid);
  if (!m) return;
  const mine = uid === user?.uid;
  const party = (m.party || []).map(p => `<div class="cx on">${portrait(unitArtKey({ player: { gender: m.gender } }, p.tid, p.tier), UNITS[p.tid] || {})}<small>${esc(p.name)} Lv${p.lv}</small></div>`).join('');
  const html = `<h3>${esc(m.name)} 상단</h3>
    <p class="dim2">${esc(FACTIONS[m.nation]?.name || '')} 출신 ${esc(JOBS[m.job]?.name || '')} · ${esc(m.rank || '')} · ${esc(E.dateText(m.day))} · 지금 ${esc(CITIES[m.city]?.name || '')}</p>
    <div class="card" style="display:grid;gap:4px">
      <div>재산 <b>${won(m.worth)}</b> (현금 ${won(m.gold)})</div>
      <div>용병 ${m.units}명 · 최고 Lv${m.top} · 다녀간 도시 ${m.visited}곳 · 업적 ${m.ach}개</div>
      <div>본거지 ${m.base ? `${esc(CITIES[m.base.city]?.name || '')} (시설 합계 Lv${m.base.lv})` : '없음'}</div>
    </div>
    <div class="sec">출전 파티</div><div class="cxrow">${party || '<span class="dim2">없음</span>'}</div>`;
  const lend = m.lend ? `<div class="sec">빌려주는 용병</div><div class="card">${esc(m.lend.name)} Lv${Math.round(m.lend.lv)}</div>` : '';
  modal(html + lend, mine ? [{ label: '닫기', value: false }] : [{ label: '닫기', value: false }, ...(m.lend ? [{ label: '지원군으로 빌리기', value: 'borrow' }] : []), { label: '대전', value: 'pvp' }, { label: '선물 보내기', cls: 'pri', value: 'gift' }])
    .then(v => { if (v === 'gift') sendGift(uid); else if (v === 'borrow') borrow(uid); else if (v === 'pvp') pvp(uid, false); });
}

// main.js의 버튼 처리에서 부른다. 처리했으면 true.
export async function handle(a, el) {
  switch (a) {
    case 'on-login': await login(); return true;
    case 'on-logout': await logout(); return true;
    case 'on-refresh': await run(() => refresh(false)); return true;
    case 'on-create': await createGuild(); return true;
    case 'on-join': await joinGuild(el.dataset.code); return true;
    case 'on-leave': await leaveGuild(); return true;
    case 'on-share': await share(); return true;
    case 'on-claim': await claimGift(el.dataset.id); return true;
    case 'on-view': view(el.dataset.uid); return true;
    case 'on-coop-open': await openRoom(); return true;
    case 'on-coop-join': await joinRoom(el.dataset.id); return true;
    case 'on-coop-show': showRoom(); return true;
    case 'on-coop-leave': await leaveRoom(); return true;
    case 'on-coop-units': await coopUnits(); return true;
    case 'on-coop-foe': await coopFoe(el.dataset.e, null); return true;
    case 'on-coop-diff': await coopFoe(null, el.dataset.d); return true;
    case 'on-coop-start': await coopStart(); return true;
    case 'on-season-start': await startSeason(); return true;
    case 'on-season-join': joinSeason(); return true;
    case 'on-season-go': switchTo('season'); return true;
    case 'on-season-main': switchTo('main'); return true;
    case 'on-season-claim': await claimSeason(); return true;
    case 'on-pvp': await pvp(el.dataset.uid, !!el.dataset.even); return true;
    case 'on-raid': await raidFight(); return true;
    case 'on-raid-claim': await raidClaim(); return true;
    case 'on-lend': await pickLend(); return true;
    case 'on-guest-off': { const S = ctx.getS(); if (S?.guest) { S.guest.off = !S.guest.off; E.save(S); ctx.render(); } return true; }
  }
  return false;
}
// 동료 탭을 열 때 최신 정보로
let lastRefresh = 0;
export function onOpen() { if (user && loaded && Date.now() - lastRefresh > 30000) { lastRefresh = Date.now(); refresh(true); } }
