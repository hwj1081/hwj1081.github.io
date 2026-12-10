// 온라인(멀티 1단계): 구글 로그인, 클라우드 저장, 동료 상단(초대 코드), 순위표, 본거지 구경, 선물.
// Firebase는 이 폴더 안의 js/vendor/firebase.js에서 필요할 때만 불러온다(혼자 하기·오프라인에는 영향 없음).
import { $, esc, won, toast, modal } from './kit.js';
import * as E from './engine.js';
import { portrait, unitArtKey } from './art.js';
import { UNITS, GOODS, MATS, FACTIONS, JOBS, CITIES, ENEMIES, growth, foeTier } from './data.js';
import { snapTeam, fromSnap, createBattle } from './battle.js';
import { setSaveHook } from './storage.js';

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

let fb = null, auth = null, db = null, user = null, booting = null;
let ctx = { getS: () => null, setS: () => {}, render: () => {} };
let guild = null;          // { code, name, owner, members: [uid] }
let members = [];          // 동료들의 공개 정보
let gifts = [];            // 나에게 온 선물
let busy = false, loaded = false, lastErr = '';
let pushTimer = null, pushing = false, lastPushed = 0;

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
    const app = fb.initializeApp(CFG);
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
    const S = ctx.getS();
    if (d?.json) {
      let cloud = null; try { cloud = JSON.parse(d.json); } catch (e) { /* */ }
      const newer = cloud && (!S || (cloud.savedAt || 0) > (S.savedAt || 0) + 5000);
      if (newer) {
        const pick = await modal(`<h3>클라우드 기록</h3><p>다른 기기에서 저장한 더 새로운 기록이 있다.</p>
          <div class="card"><b>클라우드</b> ${esc(cloud.player.name)} · ${esc(E.dateText(cloud.day))} · ${won(cloud.player.gold)}<br><span class="dim2">${new Date(cloud.savedAt).toLocaleString()}</span></div>
          ${S ? `<div class="card"><b>이 기기</b> ${esc(S.player.name)} · ${esc(E.dateText(S.day))} · ${won(S.player.gold)}<br><span class="dim2">${new Date(S.savedAt || 0).toLocaleString()}</span></div>` : ''}`,
          [{ label: '클라우드 기록 불러오기', cls: 'pri', value: 'cloud' }, ...(S ? [{ label: '이 기기 기록으로 덮어쓰기', value: 'local' }] : [])]);
        if (pick === 'cloud') { ctx.setS(E.migrate(cloud)); toast('클라우드 기록을 불러왔다.'); }
        else if (S) await pushNow(JSON.stringify(S));
      } else if (S && (S.savedAt || 0) > (cloud?.savedAt || 0)) await pushNow(JSON.stringify(S));
    } else if (S) await pushNow(JSON.stringify(S));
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
  if (!user || !db || pushing) return;
  pushing = true;
  try {
    const s = JSON.parse(json);
    await fb.setDoc(userRef(), { json, savedAt: s.savedAt || Date.now(), name: s.player.name, guild: guild?.code || null }, { merge: true });
    lastPushed = Date.now();
    if (guild) await fb.setDoc(fb.doc(db, 'guilds', guild.code, 'members', user.uid), profileOf(s));
  } catch (e) { lastErr = errText(e); }
  pushing = false;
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
        const gs = await fb.getDocs(fb.query(fb.collection(db, 'guilds', guild.code, 'gifts'), fb.where('to', '==', user.uid)));
        gifts = gs.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at);
        await loadRaid();
      }
    }
    lastErr = '';
  } catch (e) { lastErr = errText(e); }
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
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
  return head + `
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="align-items:center"><b class="sp serif" style="font-size:17px">${esc(guild.name)}</b><span class="dim2">${guild.members.length}/${MAX_MEMBERS}명</span></div>
      <div class="row" style="gap:6px;align-items:center"><span class="sp">초대 코드 <b class="num" style="letter-spacing:2px">${esc(guild.code)}</b></span><button class="sm pri" data-act="on-share">초대 링크 보내기</button></div>
      ${pj && pj !== guild.code ? `<button class="sm" data-act="on-join" data-code="${esc(pj)}">받은 초대(${esc(pj)})로 모임 옮기기</button>` : ''}
    </div>
    ${gifts.length ? `<div class="sec">받은 선물 ${gifts.length}</div><div class="card" style="display:grid;gap:6px">${gifts.map(g => `<div class="row" style="align-items:center;gap:6px"><span class="sp"><b>${esc(g.fromName)}</b> → ${esc(giftText(g))}</span><button class="sm pri" data-act="on-claim" data-id="${esc(g.id)}">받기</button></div>`).join('')}</div>` : ''}
    ${raidHtml()}
    <div class="sec">지원군</div>
    <div class="card" style="display:grid;gap:6px">
      <div class="row" style="gap:6px;align-items:center"><span class="sp">함께하는 지원군: ${guestLine(S) ? `<b>${esc(guestLine(S))}</b>` : '<span class="dim2">없음 — 동료 이름을 눌러 빌리자</span>'}</span>${guestLine(S) ? `<button class="sm" data-act="on-guest-off">${S.guest.off ? '다시 출전' : '쉬게 하기'}</button>` : ''}</div>
      <div class="row" style="gap:6px;align-items:center"><span class="sp">내가 빌려줄 용병: <b>${esc(lendUnit(S) ? `${E.unitName(S, lendUnit(S))} Lv${Math.round(lendUnit(S).lv)}` : '없음')}</b></span><button class="sm" data-act="on-lend">바꾸기</button></div>
      <div class="dim2">지원군은 ${GUEST_DAYS}일 동안 모든 전투에 한 자리 더 끼어 싸운다(내 최고 레벨+5까지로 맞춰짐). 경험치·부상은 없다.</div>
    </div>
    <div class="sec">동료 순위 (재산)</div>
    <div class="card">${list.map((m, i) => `<div class="rank-row ${m.uid === user.uid ? 'me' : ''}" data-act="on-view" data-uid="${esc(m.uid)}" style="cursor:pointer">
        <span style="width:24px">${i + 1}</span><span class="sp"><b>${esc(m.name)}</b> <span class="dim2">${esc(FACTIONS[m.nation]?.name || '')} · ${esc(m.rank || '')} · 최고 Lv${m.top} · ${esc(E.dateText(m.day))} · ${ago(m.at)}</span></span><span class="num">${won(m.worth)}</span></div>`).join('') || '<div class="empty">아직 정보가 없다. 새로고침을 눌러 보자.</div>'}</div>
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
