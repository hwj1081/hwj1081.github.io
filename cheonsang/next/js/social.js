// 동료 실시간 (v0.20): 접속 표시, 세상 대화, 신호, 귓속말, 협동 초대, 자동 소식판, 지원군 감사.
// 로그인한 뒤에만 불러온다. 실시간 DB의 coop/world/_live 아래를 쓴다 (지금 규칙 그대로 동작).
import { $, esc, toast, modal } from './kit.js';
import { RT, ERA } from './env.js';

let K = null;            // { fb, rtdb, uid, me(), ctx, crestHtml, members(), joinRoom(id), roomId(), onTokens(n, why) }
let offs = [], beat = null;
let online = {};         // uid → { n, c, at, city, lv }
let chat = [];           // [{ id, u, n, c, t, x, k }]
let dms = [];            // 나에게 온 귓속말 [{ id, u, n, t, x }]
let unread = 0, dmUnread = 0, lastPost = 0, lastNews = 0, draft = '', viewing = false;
const CHAT_MAX = 60, DM_KEEP = 3 * 86400000, ON_FRESH = 6 * 60000;
export const SIGNALS = [
  ['集', '모여라! 협동방 연다'], ['討', '원정 같이 치자'], ['救', '도와줘!'],
  ['謝', '고마워!'], ['讚', '잘했다!'], ['別', '먼저 간다, 또 보자'],
];
const P = (...p) => K.fb.dbRef(K.rtdb, ['coop', RT, '_live', ...p].join('/'));
const clip = (t, n = 80) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
const hhmm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

export const started = () => !!K;
export function start(k) {
  if (K) return;
  K = k;
  const { fb } = K;
  // 접속 표시: 2분마다 살아 있음을 알리고, 끊기면 지운다
  const me = P('on', K.uid);
  const ping = () => { if (!K) return; const m = K.me(); if (m) fb.dbSet(me, { n: m.name, c: m.crest, at: Date.now(), city: m.city, lv: m.lv, e: ERA }).catch(() => {}); };   // e: 이번 시대 버전에서 보낸 신호 (전환 전 옛 버전은 e가 없다)
  ping(); setTimeout(ping, 5000); try { fb.onDisconnect(me).remove(); } catch (e) { /* */ }
  beat = setInterval(ping, 120000);
  offs.push(fb.onValue(P('on'), snap => { online = snap.val() || {}; refreshBits(); }, () => {}));
  // 세상 대화
  offs.push(fb.onValue(P('chat'), snap => {
    const v = snap.val() || {};
    const list = Object.entries(v).map(([id, m]) => ({ id, ...m })).filter(m => m && m.t).sort((a, b) => a.t - b.t);
    const fresh = list.filter(m => !chat.some(x => x.id === m.id) && m.u !== K.uid);
    if (chat.length && fresh.length && !viewing) unread += fresh.length;
    chat = list.slice(-CHAT_MAX);
    // 오래된 것 정리: 넘친 만큼 지운다 (누가 지우든 같은 결과)
    if (list.length > CHAT_MAX + 10) for (const m of list.slice(0, list.length - CHAT_MAX)) fb.dbRemove(P('chat', m.id)).catch(() => {});
    drawLog(); refreshBits();
  }, () => {}));
  // 귓속말
  offs.push(fb.onValue(P('dm', K.uid), snap => {
    const v = snap.val() || {}, now = Date.now();
    const list = Object.entries(v).map(([id, m]) => ({ id, ...m })).filter(m => m?.t).sort((a, b) => a.t - b.t);
    for (const m of list) if (now - m.t > DM_KEEP) fb.dbRemove(P('dm', K.uid, m.id)).catch(() => {});
    const fresh = list.filter(m => !dms.some(x => x.id === m.id));
    if (dms.length || fresh.some(m => now - m.t < 60000)) for (const m of fresh) if (now - m.t < 600000) { toast(`귓속말 · ${m.n}: ${m.x}`, 4500); if (!viewing) dmUnread++; }
    dms = list.filter(m => now - m.t <= DM_KEEP);
    drawLog(); refreshBits();
  }, () => {}));
  // 협동 초대
  offs.push(fb.onChildAdded(P('inv', K.uid), snap => {
    const v = snap.val(); fb.dbRemove(snap.ref || P('inv', K.uid, snap.key)).catch(() => {});
    if (!v || Date.now() - v.t > 10 * 60000 || K.roomId()) return;
    modal(`<h3>함께 싸우기 초대</h3><p><b>${esc(v.n)}</b>님이 협동방으로 부른다.</p><p class="dim2">들어가면 각자 용병을 내서 한 파티로 보스와 싸운다. 함께 싸운 사람이 많을수록 보상이 커진다.</p>`,
      [{ label: '나중에', value: false }, { label: '들어가기', cls: 'pri', value: true }]).then(ok => { if (ok) K.joinRoom(v.room); });
  }));
  // 지원군 감사: 내 용병을 빌려 간 사람이 보낸 인사 → 인장
  offs.push(fb.onChildAdded(P('thx', K.uid), snap => {
    const v = snap.val(); fb.dbRemove(snap.ref || P('thx', K.uid, snap.key)).catch(() => {});
    if (v) K.onTokens(2, `${v.n}님이 빌려 간 지원군의 감사`, 'lend');
  }));
}
export function stop() {
  if (!K) return;
  for (const o of offs) try { o(); } catch (e) { /* */ }
  offs = []; clearInterval(beat); beat = null;
  try { K.fb.dbRemove(P('on', K.uid)).catch(() => {}); } catch (e) { /* */ }
  K = null; online = {}; chat = []; dms = []; sent.length = 0; unread = 0; dmUnread = 0;
}

// ---------- 보내기 ----------
async function send(m) {
  if (!K) return false;
  const now = Date.now();
  const mu = K.muteUntil?.() || 0;
  if (mu > now) { toast(`관리자가 대화를 막았다. ${new Date(mu).toLocaleString()}까지`); return false; }
  if (now - lastPost < 1500) { toast('조금 천천히.'); return false; }
  lastPost = now;
  const me = K.me();
  await K.fb.dbSet(K.fb.dbPush(P('chat')), { u: K.uid, n: me.name, c: me.crest, ...(me.lux ? { l: me.lux } : {}), t: now, ...m }).catch(() => toast('보내지 못했다.'));
  return true;
}
export async function say(text) { const x = clip(text); if (!x) return; if (await send({ x, k: 'say' })) { draft = ''; const i = $('#chatin'); if (i) i.value = ''; } }
export const signal = i => SIGNALS[i] && send({ x: SIGNALS[i][1], k: 'sig', i: SIGNALS[i][0] });
// 자동 소식판: 큰일이 생기면 모두에게 한 줄 (한 사람이 너무 자주 올리지 않게 1분에 한 번)
export function news(text) {
  if (!K || Date.now() - lastNews < 60000) return;
  lastNews = Date.now();
  const me = K.me();
  K.fb.dbSet(K.fb.dbPush(P('chat')), { u: K.uid, n: me.name, c: me.crest, ...(me.lux ? { l: me.lux } : {}), t: Date.now(), x: clip(text, 100), k: 'news' }).catch(() => {});
}
export async function whisper(uid, name) {
  if (!K || uid === K.uid) return;
  const v = await modal(`<h3>귓속말 · ${esc(name)}</h3><input id="dmin" maxlength="80" placeholder="할 말 (80자)" style="width:100%"><p class="dim2">받는 사람에게만 보인다. 사흘 뒤 지워진다.</p>`,
    [{ label: '취소', value: false }, { label: '보내기', cls: 'pri', value: 'go' }]);
  // 모달이 닫히기 전에 값을 읽어야 해서 버튼 누를 때 담아 둔다 (아래 캡처)
  const x = clip(dmText); dmText = '';
  if (v !== 'go' || !x) return;
  const me = K.me();
  await K.fb.dbSet(K.fb.dbPush(P('dm', uid)), { u: K.uid, n: me.name, t: Date.now(), x }).catch(() => toast('보내지 못했다.'));
  sent.push({ id: 's' + Date.now(), u: K.uid, to: name, t: Date.now(), x }); if (sent.length > 20) sent.shift(); drawLog(); toast(`${name}에게 귓속말을 보냈다.`);
}
let dmText = ''; const sent = [];   // 내가 보낸 귓속말 (이 기기에서만 보인다)
document.addEventListener('input', e => { if (e.target.id === 'dmin') dmText = e.target.value; if (e.target.id === 'chatin') draft = e.target.value; }, true);
document.addEventListener('keydown', e => { if (e.target.id === 'chatin' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); say(e.target.value); } }, true);

export async function invite(uid) {
  if (!K || !K.roomId()) return;
  const me = K.me();
  await K.fb.dbSet(K.fb.dbPush(P('inv', uid)), { n: me.name, room: K.roomId(), t: Date.now() }).catch(() => {});
  toast(`${online[uid]?.n || '동료'}에게 초대를 보냈다.`);
}
export function thank(uid) {
  if (!K || !uid || uid === K.uid) return;
  K.fb.dbSet(K.fb.dbPush(P('thx', uid)), { n: K.me().name, t: Date.now() }).catch(() => {});
}

// ---------- 보기 ----------
export const isOnline = uid => { const o = online[uid]; return !!o && Date.now() - (o.at || 0) < ON_FRESH; };
export const onlineList = () => {
  // 옛 버전(전환 전 게임)을 켜 둔 사람도 같은 자리에 신호를 보낸다: 동료에게는 숨기고 관리자에게만 「옛 버전」으로 보인다
  const list = Object.entries(online).filter(([u]) => isOnline(u)).map(([uid, o]) => ({ uid, ...o, old: o.e !== ERA })).filter(o => !o.old || K?.isAdmin?.());
  // 나 자신은 서버 기록이 늦거나 기기 시계가 어긋나도 늘 센다 (맨 앞)
  const m = K?.me?.();
  if (K && m && !list.some(o => o.uid === K.uid)) list.unshift({ uid: K.uid, n: m.name, c: m.crest, at: Date.now(), city: m.city, lv: m.lv });
  return list.sort((a, b) => (b.uid === K?.uid) - (a.uid === K?.uid));
};
export const badge = () => unread + dmUnread;
export const dot = uid => isOnline(uid) ? '<b class="ondot" title="접속 중">●</b>' : '';

const lt = m => m.l ? ` <span class="luxt">${esc(String(m.l).slice(0, 12))}</span>` : '';
function line(m) {
  const mine = m.u === K?.uid;
  if (m.k === 'news') return `<div class="cm news"><small>${hhmm(m.t)}</small> <span class="nw">소식</span> <b>${esc(m.n)}</b>${lt(m)} ${esc(m.x)}</div>`;
  const who = `<button class="cmn" data-act="so-dm" data-uid="${esc(m.u)}" data-n="${esc(m.n)}" ${mine ? 'disabled' : ''}>${K.crestHtml(m.c, false, m.u)}<b>${esc(m.n)}</b>${lt(m)}</button>`;
  if (m.k === 'sig') return `<div class="cm sig ${mine ? 'me' : ''}"><small>${hhmm(m.t)}</small> ${who} <span class="sg">${esc(m.i || '')}</span> ${esc(m.x)}${K.isAdmin?.() && m.id ? ` <button class="cmdel" data-act="on-adm-chatdel" data-id="${esc(m.id)}">✕</button>` : ''}</div>`;
  if (m.k === 'dm') return `<div class="cm dm"><small>${hhmm(m.t)}</small> <span class="nw">귓속말</span> ${m.to ? `→ <b>${esc(m.to)}</b>` : who} ${esc(m.x)}</div>`;
  const del = K.isAdmin?.() && m.id ? ` <button class="cmdel" data-act="on-adm-chatdel" data-id="${esc(m.id)}" title="지우기">✕</button>` : '';
  return `<div class="cm ${mine ? 'me' : ''}"><small>${hhmm(m.t)}</small> ${who} ${esc(m.x)}${del}</div>`;
}
const merged = () => [...chat, ...dms.map(d => ({ ...d, k: 'dm' })), ...sent.map(d => ({ ...d, k: 'dm' }))].sort((a, b) => a.t - b.t).slice(-CHAT_MAX);
function drawLog() {
  const el = $('#chatlog'); if (!el) return;
  const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  el.innerHTML = merged().map(line).join('') || '<div class="dim2">아직 아무 말이 없다. 먼저 인사해 보자.</div>';
  if (atEnd) el.scrollTop = el.scrollHeight;
  if (viewing) { unread = 0; dmUnread = 0; }
}
// 작은 숫자들 (탭 점, 접속 수)만 고친다: 대화 중 화면 전체를 다시 그리지 않게
function refreshBits() {
  const n = $('#onlinen'); if (n) n.textContent = onlineList().length;
  if (!viewing) K?.ctx.badge?.();
}
export function chatHtml() {
  if (!K) return '<div class="empty">연결 중…</div>';
  viewing = true; unread = 0; dmUnread = 0;
  const on = onlineList(), refocus = document.activeElement?.id === 'chatin';   // 다시 그려도 쓰던 자리에 그대로
  setTimeout(() => { const el = $('#chatlog'); if (el) { drawLog(); el.scrollTop = el.scrollHeight; } if (refocus) { const i = $('#chatin'); i?.focus(); } }, 0);
  return `<div class="sec">지금 접속 <span id="onlinen">${on.length}</span>명</div>
    <div class="onrow">${on.map(o => `<button class="onp" data-act="so-dm" data-uid="${esc(o.uid)}" data-n="${esc(o.n)}" ${o.uid === K.uid ? 'disabled' : ''}>${K.crestHtml(o.c, false, o.uid)}<b>${esc(o.n)}</b><small>${o.old ? '옛 버전' : `Lv${o.lv || '?'}`}</small></button>`).join('') || '<span class="dim2">아무도 없다</span>'}</div>
    <div class="sec">세상 대화</div>
    <div class="card chat"><div id="chatlog" class="chatlog"></div>
      <div class="sigs">${SIGNALS.map(([ic, t], i) => `<button class="sm" data-act="so-sig" data-i="${i}" title="${esc(t)}"><b>${ic}</b>${esc(t.split(/[!,]/)[0])}</button>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:6px"><input id="chatin" class="sp" maxlength="80" placeholder="모두에게 할 말 (80자)" value="${esc(draft)}"><button class="sm pri" data-act="so-say">보내기</button></div>
      <div class="dim2" style="margin-top:4px">이름을 누르면 귓속말. 큰 사냥·명품·승진 같은 소식은 저절로 올라온다. 욕설·도배는 관리자가 내보낼 수 있다.</div></div>`;
}
export const leaveView = () => { viewing = false; };

export async function handle(a, el) {
  switch (a) {
    case 'so-say': await say($('#chatin')?.value); return true;
    case 'so-sig': await signal(+el.dataset.i); return true;
    case 'so-dm': await whisper(el.dataset.uid, el.dataset.n); return true;
    case 'so-inv': await invite(el.dataset.uid); return true;
  }
  return false;
}

// 관리 탭: 최근 소식 (새 것부터)
export const recentNews = () => chat.filter(m => m.k === 'news').slice(-12).reverse();
// 관리자: 세상 대화 기록 모두 지우기 (귓속말·초대는 그대로)
export async function clearChat() {
  if (!K || !K.isAdmin?.()) return;
  const ok = await modal(`<h3>세상 대화 모두 지우기</h3><p>지금까지의 세상 대화와 서버 소식(${chat.length}줄)을 모두 지운다. 되돌릴 수 없다.</p><p class="dim2">귓속말과 공지는 지워지지 않는다.</p>`, [{ label: '취소', value: false }, { label: '모두 지우기', cls: 'warn', value: true }]);
  if (!ok) return;
  try { await K.fb.dbRemove(P('chat')); chat = []; drawLog(); toast('세상 대화를 모두 지웠다.'); K.log?.('세상 대화 모두 지움'); }
  catch (e) { toast('지우지 못했다.'); }
}
// 관리자: 대화 한 줄 지우기 (v0.33)
export async function removeChat(id) {
  if (!K || !id || !K.isAdmin?.()) return;
  await K.fb.dbRemove(P('chat', id)).catch(() => toast('지우지 못했다.'));
  chat = chat.filter(m => m.id !== id); drawLog(); toast('지웠다.');
}
