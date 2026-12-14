// 저장: 브라우저 저장(localStorage)에 더해, Claude 링크로 열었을 때는 개인 클라우드 저장소에도 저장한다.
// 화면을 벗어날 때(뒤로 가기, 앱 전환, 탭 닫기)도 바로 저장한다.
import { ERA } from './env.js';
const KEY = 'cheonsang.save.v1';
const SEASON_KEY = 'cheonsang.season.v1';   // v0.18까지의 따로 둔 시즌 기록 (v0.19부터 정리만 한다)
let ref = null;          // 클라우드 문서
let pending = null;      // 아직 올리지 않은 저장 문자열
let writing = false;
let timer = null;
let getState = () => null;
let hook = null;          // 온라인(구글 로그인) 저장에 알리기
export function setSaveHook(fn) { hook = fn; }

// 새 시대: 이 기기에 남은 지난 시대 저장은 새 게임이 덮기 전에 따로 한 벌 남긴다 (cheonsang.save.era1)
try {
  const t = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
  if (t && !localStorage.getItem('cheonsang.save.era1') && (JSON.parse(t).era ?? 1) < ERA) localStorage.setItem('cheonsang.save.era1', t);
} catch (e) { /* 저장 불가한 환경 */ }

export function localLoad(key = KEY) {
  try { const t = localStorage.getItem(key); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
export const localLoadSeason = () => localLoad(SEASON_KEY);
function localSave(json, key = KEY) { try { localStorage.setItem(key, json); } catch (e) { /* 저장 불가한 환경 */ } }
export function wipeSeason() { try { localStorage.removeItem(SEASON_KEY); } catch (e) { /* */ } }

let locked = false;   // 기록 코드로 가져온 뒤 다시 열 때까지: 지금 화면의 옛 기록이 덮어쓰지 않게
export function replaceSave(json) { locked = true; clearTimeout(timer); localSave(json); pending = json; push(); }
export function save(s) {
  if (!s || locked) return;
  s.savedAt = Date.now();
  const json = JSON.stringify(s);
  localSave(json);
  pending = json;
  if (hook) try { hook(json, false); } catch (e) { /* */ }
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
}

async function push() {
  if (!ref || !pending || writing) return;
  writing = true;
  const json = pending; pending = null;
  try { await ref.set({ json, savedAt: JSON.parse(json).savedAt }); }
  catch (e) { if (!pending) pending = json; }
  writing = false;
  if (pending) { clearTimeout(timer); timer = setTimeout(push, 1500); }
}

export function wipe() {
  try { localStorage.removeItem(KEY); } catch (e) { /* */ }
  pending = null;
  if (ref) ref.delete().catch(() => {});
}

// 화면을 벗어날 때 바로 저장
export function watchLeave(current) {
  getState = current;
  const flush = () => {
    if (locked) return;
    const s = getState();
    if (s) { s.savedAt = Date.now(); const json = JSON.stringify(s); localSave(json); pending = json; if (hook) try { hook(json, true); } catch (e) { /* */ } }
    clearTimeout(timer); push();
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  // v0.37: 탭 닫기·새로고침(beforeunload), 백그라운드에서 멈출 때(freeze)도 한 번 더
  window.addEventListener('beforeunload', flush);
  document.addEventListener('freeze', flush);
}

// Claude 링크로 열었으면 클라우드 저장소에 연결하고, 더 새로운 저장을 돌려준다
export async function connectCloud() {
  if (!window.claude || typeof window.claude.use !== 'function') return null;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    const doc = db.collection('data/users/' + id).doc('save');
    const snap = await Promise.race([doc.get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
    ref = doc;
    if (snap.exists && !snap.metadata?.fromCache) {
      const d = snap.data();
      const cloud = d && d.json ? JSON.parse(d.json) : null;
      const local = localLoad();
      if (cloud && (!local || (cloud.savedAt || 0) > (local.savedAt || 0))) { localSave(d.json); return cloud; }
    }
    // 클라우드에 아직 저장이 없을 때만 지금 기기의 저장을 올린다 (캐시만 읽었을 때는 덮어쓰지 않음)
    if (!snap.exists && !snap.metadata?.fromCache && !pending) { const local = localLoad(); if (local) pending = JSON.stringify(local); }
    if (pending) push();
    return null;
  } catch (e) { return null; }
}
