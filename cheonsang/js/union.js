// 상단 연맹 (v0.26, 7차): 만들기·가입, 연맹 대화, 금고, 연맹 문장, 연합전 연맹 순위.
// 지금 Firebase 규칙 그대로 동작한다:
//  - 연맹 문서는 Firestore guilds/world/raid/u_<id> (레이드 모음은 동료 누구나 만들고 고칠 수 있다)
//  - 연맹 대화는 실시간 DB coop/world/_union/<id>/chat
//  - 내가 든 연맹은 내 저장(S.union)과 동료 요약(members/{uid}.union)에 적어 남에게 보인다
import { $, esc, won, toast, modal } from './kit.js';
import * as E from './engine.js';
import { MATS } from './data.js';

let K = null;     // online.js가 넘겨주는 것 { fb, db, rtdb(), uid(), ctx, members(), crestHtml, CREST, addTokens(S,n,kind), run(fn), dot(uid), news(t), myName() }
let cur = null;   // 내 연맹 문서 { id, ...data }
let list = null;  // 연맹 목록 (아직 없을 때만 읽는다)
let chat = [], chatOff = null, chatId = null, unread = 0, viewing = false, lastPost = 0, draft = '';

export const CREATE_COST = 50000;
export const LV_XP = [0, 40, 120, 300, 700, 1500, 3000];          // Lv1~7
export const capOf = lv => Math.min(30, 8 + (lv - 1) * 4);         // 8 · 12 · 16 · … · 30명
export const lvOf = xp => { let l = 1; for (let i = 1; i < LV_XP.length; i++) if ((xp || 0) >= LV_XP[i]) l = i + 1; return l; };
const ROLE = { lead: '맹주', off: '부맹주', mem: '맹원' };
const MAT_XP = { iron: 0.2, spirit: 2, star: 10 };                  // 재료 하나가 연맹 경험치 몇
const GOLD_XP = 1000;                                               // 1천냥 = 경험치 1
const CHAT_MAX = 60, LOG_MAX = 30, NAME_MAX = 8;
const FRAME_LV = { si: 3, go: 5 };                                  // 연맹 문장 테: 은테 Lv3, 금테 Lv5

const today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);   // 한국 날짜 (00:00에 바뀜)
const ref = id => K.fb.doc(K.db, 'guilds', 'world', 'raid', 'u_' + id);
const P = (...p) => K.fb.dbRef(K.rtdb(), ['coop', 'world', '_union', ...p].join('/'));
const clip = (t, n = 80) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
const hhmm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const me = () => K.uid();
const roleOf = (u = cur, uid = me()) => u?.ranks?.[uid] || null;
const canManage = () => ['lead', 'off'].includes(roleOf());
const isLead = () => roleOf() === 'lead';
const nMembers = u => Object.keys(u?.ranks || {}).length;
const S_ = () => K.ctx.getS();
const newId = () => Math.random().toString(36).slice(2, 8);
const pushLog = (d, x) => [...(d.log || []), { t: Date.now(), x }].slice(-LOG_MAX);

export function init(k) { K = k; }
export const mine = () => cur;
export const badge = () => (viewing ? 0 : unread) + (canManage() ? Object.keys(cur?.reqs || {}).length : 0);
export const tagOf = u => u ? { id: u.id, n: u.name, c: u.crest } : null;
// 동료 요약에 실을 꼬리표 (online.profileOf가 부른다)
export const profileTag = S => S?.union?.id ? { id: S.union.id, n: S.union.n, c: S.union.c } : null;

// 문장 기본값: 연맹 이름 첫 글자
const baseCrest = name => ({ i: [...String(name || '盟')][0], c: K.CREST.COLORS[[...String(name)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % K.CREST.COLORS.length], s: 'sh', p: 'ri', t: 'w', f: 'no' });

// ---------- 읽기 ----------
export async function load() {
  const S = S_();
  if (!K || !S) return;
  const id = S.union?.id;
  if (!id) { cur = null; watchChat(null); return; }
  const snap = await K.fb.getDoc(ref(id));
  const d = snap.exists() ? snap.data() : null;
  if (!d || d.gone || !d.ranks?.[me()]) {
    cur = null; watchChat(null);
    const was = S.union.n; delete S.union; E.save(S);
    toast(d && !d.gone ? `「${was}」 연맹에서 내보내졌다.` : `「${was}」 연맹이 흩어졌다.`, 4000);
    return;
  }
  cur = { id, ...d };
  // 내 저장의 꼬리표를 최신으로 (이름·문장이 바뀌었을 수 있다)
  if (S.union.n !== d.name || JSON.stringify(S.union.c) !== JSON.stringify(d.crest)) { S.union = tagOf(cur); E.save(S); }
  watchChat(id);
}
async function loadList() {
  const qs = await K.fb.getDocs(K.fb.query(K.fb.collection(K.db, 'guilds', 'world', 'raid'), K.fb.where('kind', '==', 'union')));
  list = qs.docs.map(d => ({ id: d.id.slice(2), ...d.data() })).filter(u => !u.gone && nMembers(u) > 0)
    .sort((a, b) => (b.xp || 0) - (a.xp || 0));
}
// 거래로 연맹 문서를 고친다. fn(d)가 고칠 내용(객체)을 돌려주고, 못 하면 문자열(이유)을 돌려준다
async function tx(fn, id = cur?.id) {
  let why = null;
  await K.fb.runTransaction(K.db, async t => {
    const r = await t.get(ref(id)); if (!r.exists()) { why = '연맹이 없다.'; return; }
    const out = fn(r.data());
    if (typeof out === 'string') { why = out; return; }
    if (out) t.update(ref(id), out);
  });
  if (why) throw new Error(why);
  await load();
}

// ---------- 만들기·가입·나가기 ----------
async function ask(title, body, label = '확인') {
  return modal(`<h3>${title}</h3>${body}`, [{ label: '취소', value: false }, { label, cls: 'pri', value: true }]);
}
let nameText = '';
document.addEventListener('input', e => { if (e.target.id === 'un-name') nameText = e.target.value; if (e.target.id === 'un-chatin') draft = e.target.value; if (e.target.id === 'un-notice') noteText = e.target.value; }, true);
document.addEventListener('keydown', e => { if (e.target.id === 'un-chatin' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); say(e.target.value); } }, true);
let noteText = '';

async function create() {
  const S = S_(); if (!S || cur) return;
  if (S.player.gold < CREATE_COST) { toast(`연맹을 세우려면 ${won(CREATE_COST)}이 든다.`); return; }
  nameText = '';
  const ok = await ask('연맹 세우기', `<p>여러 상단이 한 깃발 아래 모인다. 세우는 데 <b>${won(CREATE_COST)}</b>.</p>
    <input id="un-name" maxlength="${NAME_MAX}" placeholder="연맹 이름 (${NAME_MAX}자)" style="width:100%" autocomplete="off">
    <p class="dim2">세운 사람이 맹주가 된다. 문장·공지·가입 방식은 나중에 바꿀 수 있다.</p>`, '세우기');
  const name = clip(nameText, NAME_MAX);
  if (!ok) return;
  if (!name) { toast('이름을 적자.'); return; }
  await K.run(async () => {
    await loadList();
    if (list.some(u => u.name === name)) throw new Error('같은 이름의 연맹이 있다.');
    const id = newId(), crest = baseCrest(name);
    await K.fb.setDoc(ref(id), { kind: 'union', name, crest, leader: me(), ranks: { [me()]: 'lead' }, names: { [me()]: S.player.name },
      joined: { [me()]: Date.now() }, give: {}, open: true, notice: '', xp: 0, vault: { gold: 0, mats: {} }, att: {}, reqs: {},
      log: [{ t: Date.now(), x: `${S.player.name}이(가) 연맹을 세웠다.` }], at: Date.now(), gone: false });
    S.player.gold -= CREATE_COST;
    S.union = { id, n: name, c: crest }; E.save(S);
    list = null; await load(); await K.flush();
    K.news(`「${name}」 연맹이 섰다.`);
    toast(`「${name}」 연맹을 세웠다.`);
  });
}
async function join(id) {
  const S = S_(); if (!S || cur) return;
  const u = list?.find(x => x.id === id); if (!u) return;
  await K.run(async () => {
    let asked = false;
    await tx(d => {
      if (d.gone) return '흩어진 연맹이다.';
      if (d.ranks?.[me()]) return null;
      if (nMembers(d) >= capOf(lvOf(d.xp))) return '자리가 없다.';
      if (!d.open) { asked = true; return { [`reqs.${me()}`]: { n: S.player.name, t: Date.now(), lv: Math.round(Math.max(...S.units.map(x => x.lv))) } }; }
      return { [`ranks.${me()}`]: 'mem', [`names.${me()}`]: S.player.name, [`joined.${me()}`]: Date.now(), log: pushLog(d, `${S.player.name}이(가) 들어왔다.`) };
    }, id).catch(e => { if (!/연맹이 없다/.test(e.message)) throw e; });
    if (asked) { cur = null; toast(`「${u.name}」에 가입을 청했다. 맹주·부맹주가 받아 주면 들어간다.`); (S.online ??= {}).unionAsk = { id, n: u.name, t: Date.now() }; E.save(S); return; }
    S.union = { id, n: u.name, c: u.crest }; E.save(S);
    await load(); await K.flush();
    toast(`「${u.name}」 연맹에 들었다.`);
  });
}
// 가입 신청이 받아들여졌는지: 연맹 문서에 내 이름이 생기면 들어간다
export async function checkAsk() {
  const S = S_(), a = S?.online?.unionAsk;
  if (!a || S.union?.id) return;
  const snap = await K.fb.getDoc(ref(a.id)).catch(() => null), d = snap?.exists() ? snap.data() : null;
  if (d?.ranks?.[me()] && !d.gone) { S.union = { id: a.id, n: d.name, c: d.crest }; delete S.online.unionAsk; E.save(S); await load(); K.flush(); toast(`「${d.name}」 연맹이 가입을 받아 주었다.`, 4000); }
  else if (!d || d.gone || (!d.reqs?.[me()] && Date.now() - a.t > 60000)) { delete S.online.unionAsk; E.save(S); }
}
async function cancelAsk() {
  const S = S_(), a = S?.online?.unionAsk; if (!a) return;
  await K.run(async () => { await tx(d => d.reqs?.[me()] ? { reqs: without(d.reqs, me()) } : null, a.id).catch(() => {}); delete S.online.unionAsk; E.save(S); });
}
// 맵에서 한 칸을 지운 새 맵 (deleteField 없이)
const without = (o, k) => { const x = { ...(o || {}) }; delete x[k]; return x; };

async function leave() {
  const S = S_(); if (!S || !cur) return;
  const alone = nMembers(cur) <= 1;
  const ok = await ask('연맹 나가기', alone ? '<p>나 혼자 남은 연맹이다. 나가면 연맹이 흩어지고 금고도 사라진다.</p>' : isLead() ? '<p>맹주가 나가면 부맹주(없으면 가장 많이 보탠 맹원)가 맹주를 잇는다.</p>' : '<p>연맹을 나간다. 보탠 것은 돌려받지 못한다.</p>', '나가기');
  if (!ok) return;
  const name = cur.name;
  await K.run(async () => {
    await tx(d => {
      const ranks = without(d.ranks, me()), names = without(d.names, me()), joined = without(d.joined, me());
      if (!Object.keys(ranks).length) return { ranks, names, joined, gone: true, log: pushLog(d, `${S.player.name}이(가) 나가 연맹이 흩어졌다.`) };
      let leader = d.leader;
      if (d.leader === me()) {
        const rest = Object.keys(ranks), give = d.give || {};
        leader = rest.find(u => ranks[u] === 'off') || rest.sort((a, b) => (give[b] || 0) - (give[a] || 0))[0];
        ranks[leader] = 'lead';
      }
      return { ranks, names, joined, leader, log: pushLog(d, `${S.player.name}이(가) 나갔다.${leader !== d.leader ? ` 새 맹주 ${names[leader] || '?'}.` : ''}`) };
    }).catch(() => {});
    cur = null; watchChat(null); delete S.union; E.save(S); list = null; await K.flush();
    toast(`「${name}」 연맹을 나왔다.`);
  });
}

// ---------- 맹주·부맹주 ----------
async function accept(uid, yes) {
  if (!canManage()) return;
  await K.run(() => tx(d => {
    const r = d.reqs?.[uid]; if (!r) return null;
    const reqs = without(d.reqs, uid);
    if (!yes) return { reqs };
    if (nMembers(d) >= capOf(lvOf(d.xp))) return '자리가 없다. 연맹 레벨을 올리자.';
    return { reqs, [`ranks.${uid}`]: 'mem', [`names.${uid}`]: r.n, [`joined.${uid}`]: Date.now(), log: pushLog(d, `${r.n}이(가) 들어왔다.`) };
  }));
}
async function memberMenu(uid) {
  if (!cur || uid === me()) { K.view(uid); return; }
  const r = roleOf(cur, uid), name = cur.names?.[uid] || '?';
  const btns = [{ label: '닫기', value: false }, { label: '상단 보기', value: 'view' }];
  if (isLead()) btns.push(r === 'off' ? { label: '맹원으로', value: 'mem' } : { label: '부맹주로', value: 'off' }, { label: '맹주 넘기기', value: 'lead' });
  if (canManage() && (isLead() || r === 'mem')) btns.push({ label: '내보내기', value: 'kick' });
  if (canManage()) btns.push({ label: '금고에서 주기', cls: 'pri', value: 'give' });
  const v = await modal(`<h3>${esc(name)} <span class="tag">${ROLE[r]}</span></h3><p class="dim2">들어온 날 ${new Date(cur.joined?.[uid] || 0).toLocaleDateString()} · 보탬 ${Math.round(cur.give?.[uid] || 0)}</p>`, btns);
  if (v === 'view') K.view(uid);
  else if (v === 'off' || v === 'mem') await K.run(() => tx(d => d.ranks?.[uid] ? { [`ranks.${uid}`]: v, log: pushLog(d, `${name}이(가) ${ROLE[v]}이(가) 되었다.`) } : '이미 나간 사람이다.'));
  else if (v === 'lead') { if (await ask('맹주 넘기기', `<p><b>${esc(name)}</b>에게 맹주를 넘긴다. 나는 부맹주가 된다.</p>`, '넘기기')) await K.run(() => tx(d => d.ranks?.[uid] ? { leader: uid, [`ranks.${uid}`]: 'lead', [`ranks.${me()}`]: 'off', log: pushLog(d, `맹주가 ${name}에게 넘어갔다.`) } : '이미 나간 사람이다.')); }
  else if (v === 'kick') { if (await ask('내보내기', `<p><b>${esc(name)}</b>을(를) 연맹에서 내보낸다.</p>`, '내보내기')) await K.run(() => tx(d => d.ranks?.[uid] && d.ranks[uid] !== 'lead' ? { ranks: without(d.ranks, uid), names: without(d.names, uid), joined: without(d.joined, uid), log: pushLog(d, `${name}을(를) 내보냈다.`) } : '내보낼 수 없다.')); }
  else if (v === 'give') await giveFromVault(uid, name);
}
async function setOpen() { if (canManage()) await K.run(() => tx(d => ({ open: !d.open, log: pushLog(d, d.open ? '이제 맹주·부맹주가 받아 줘야 들어온다.' : '이제 누구나 바로 들어온다.') }))); }
async function editNotice() {
  if (!canManage()) return;
  noteText = cur.notice || '';
  const ok = await ask('연맹 공지', `<textarea id="un-notice" maxlength="120" rows="3" style="width:100%">${esc(noteText)}</textarea><p class="dim2">맹원 모두에게 연맹 탭 위에 보인다 (120자).</p>`, '저장');
  if (ok) await K.run(() => tx(() => ({ notice: clip(noteText, 120) })));
}
async function editCrest() {
  if (!isLead()) return;
  const lv = lvOf(cur.xp), sel = { ...cur.crest }, C = K.CREST;
  const opt = (k, v, label, lock) => `<button class="sm cr-opt ${sel[k] === v ? 'pri' : ''} ${lock ? 'locked' : ''}" data-uk="${k}" data-uv="${esc(v)}" ${lock ? `data-lock="${esc(lock)}"` : ''}>${label}${lock ? ' 🔒' : ''}</button>`;
  const row = (t, h) => `<div class="cr-sec">${t}</div><div class="cr-row">${h}</div>`;
  const draw = () => { const pv = $('#un-pv'); if (pv) pv.innerHTML = `${K.crestHtml(sel, true)}<b class="serif" style="font-size:18px">${esc(cur.name)}</b>`; document.querySelectorAll('#modal [data-uk]').forEach(x => x.classList.toggle('pri', sel[x.dataset.uk] === x.dataset.uv)); };
  const pick = e => { const b = e.target.closest('[data-uk]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.lock) { toast(`잠김 — ${b.dataset.lock}`); return; } sel[b.dataset.uk] = b.dataset.uv; draw(); };
  const typed = e => { if (e.target?.id === 'un-ch') { const ch = [...e.target.value.trim()][0]; if (ch) { sel.i = ch; draw(); } } };
  document.addEventListener('click', pick, true); document.addEventListener('input', typed, true); setTimeout(draw, 0);
  const icons = [...new Set([[...cur.name][0], ...C.ICONS])];
  const ok = await modal(`<h3>연맹 문장</h3><div id="un-pv" class="row" style="gap:10px;align-items:center;margin:4px 0 8px"></div><div class="crest-edit">
    ${row('글자', icons.map(i => opt('i', i, `<span style="font-size:17px">${esc(i)}</span>`)).join('') + '<input id="un-ch" maxlength="2" placeholder="직접" autocomplete="off" style="width:64px;text-align:center;font-size:16px">')}
    ${row('바탕색', C.COLORS.map(c => opt('c', c, `<span class="crest" style="--c:${c}"><b>　</b></span>`)).join(''))}
    ${row('모양', Object.entries(C.SHAPES).filter(([, x]) => !x.lock).map(([k, x]) => opt('s', k, x.name)).join(''))}
    ${row('무늬', Object.entries(C.PATTERNS).filter(([, x]) => !x.lock).map(([k, x]) => opt('p', k, x.name)).join(''))}
    ${row('글자색', Object.entries(C.TEXT).filter(([k]) => k !== 'g').map(([k, x]) => opt('t', k, x.name)).join('') + opt('t', 'g', '금 글자', lv >= 4 ? '' : '연맹 Lv4'))}
    ${row('테', [['no', '테 없음'], ['si', '은테'], ['go', '금테']].map(([k, n]) => opt('f', k, n, FRAME_LV[k] && lv < FRAME_LV[k] ? `연맹 Lv${FRAME_LV[k]}` : '')).join(''))}
    <div class="dim2" style="margin-top:6px">연맹 문장은 맹원 이름 옆·순위·연합전 연맹 순위에 보인다.</div></div>`,
    [{ label: '취소', value: false }, { label: '저장', cls: 'pri', value: true }]);
  document.removeEventListener('click', pick, true); document.removeEventListener('input', typed, true);
  if (ok) await K.run(async () => { await tx(d => ({ crest: sel, log: pushLog(d, '연맹 문장을 바꿨다.') })); await K.flush(); });
}

// ---------- 금고·출석 ----------
async function deposit(kind, key, n) {
  const S = S_(); if (!S || !cur) return;
  const have = kind === 'gold' ? S.player.gold : (S.player.mats[key] || 0);
  if (have < n) { toast('모자라다.'); return; }
  const xp = kind === 'gold' ? n / GOLD_XP : n * (MAT_XP[key] || 0);
  const what = kind === 'gold' ? won(n) : `${MATS[key].name} ${n}개`;
  await K.run(async () => {
    await tx(d => {
      const v = d.vault || { gold: 0, mats: {} };
      const before = lvOf(d.xp), after = lvOf((d.xp || 0) + xp);
      return { vault: kind === 'gold' ? { gold: (v.gold || 0) + n, mats: { ...(v.mats || {}) } } : { gold: v.gold || 0, mats: { ...(v.mats || {}), [key]: (v.mats?.[key] || 0) + n } },
        xp: Math.round(((d.xp || 0) + xp) * 10) / 10, [`give.${me()}`]: Math.round(((d.give?.[me()] || 0) + xp) * 10) / 10,
        log: pushLog(d, `${S.player.name}이(가) 금고에 ${what}을(를) 넣었다.${after > before ? ` 연맹 Lv${after}!` : ''}`) };
    });
    if (kind === 'gold') S.player.gold -= n; else S.player.mats[key] -= n;
    E.save(S);
    toast(`금고에 ${what}.`);
  });
}
async function attend() {
  const S = S_(); if (!S || !cur || cur.att?.[me()] === today()) return;
  await K.run(async () => {
    await tx(d => d.att?.[me()] === today() ? '오늘은 이미 했다.' : { [`att.${me()}`]: today(), xp: (d.xp || 0) + 1, [`give.${me()}`]: (d.give?.[me()] || 0) + 1 });
    K.addTokens(S, 1); E.save(S);
    toast('연맹 출석 · 연맹 경험치 +1 · 인장 +1');
  });
}
let giveN = '';
document.addEventListener('input', e => { if (e.target.id === 'un-give') giveN = e.target.value; }, true);
async function giveFromVault(uid, name) {
  if (!canManage()) return;
  const v = cur.vault || { gold: 0, mats: {} };
  giveN = '';
  const opts = [['gold', '돈', v.gold || 0], ...Object.keys(MATS).map(k => [k, MATS[k].name, v.mats?.[k] || 0])].filter(x => x[2] > 0);
  if (!opts.length) { toast('금고가 비었다.'); return; }
  const pickK = await modal(`<h3>금고에서 ${esc(name)}에게</h3><p class="dim2">무엇을 줄까?</p>`, [{ label: '취소', value: false }, ...opts.map(([k, n, q]) => ({ label: `${n} (${k === 'gold' ? won(q) : q})`, value: k }))]);
  if (!pickK) return;
  const max = pickK === 'gold' ? v.gold : v.mats[pickK];
  const ok = await ask('얼마나', `<input id="un-give" type="number" min="1" max="${max}" placeholder="1 ~ ${max}" style="width:100%">`, '주기');
  const n = Math.floor(+giveN);
  if (!ok || !(n > 0) || n > max) { if (ok) toast('수를 다시 적자.'); return; }
  const S = S_(), what = pickK === 'gold' ? won(n) : `${MATS[pickK].name} ${n}개`;
  await K.run(async () => {
    await tx(d => {
      const have = pickK === 'gold' ? d.vault?.gold || 0 : d.vault?.mats?.[pickK] || 0;
      if (have < n) return '금고에 그만큼 없다.';
      if (!d.ranks?.[uid]) return '이미 나간 사람이다.';
      const vv = { gold: d.vault?.gold || 0, mats: { ...(d.vault?.mats || {}) } }; if (pickK === 'gold') vv.gold = have - n; else vv.mats[pickK] = have - n;
      return { vault: vv, log: pushLog(d, `${S.player.name}이(가) 금고에서 ${name}에게 ${what}을(를) 주었다.`) };
    });
    if (uid === me()) { if (pickK === 'gold') S.player.gold += n; else S.player.mats[pickK] = (S.player.mats[pickK] || 0) + n; E.save(S); }
    else await K.fb.addDoc(K.fb.collection(K.db, 'guilds', 'world', 'gifts'), { from: me(), fromName: `${cur.name} 금고`, to: uid, kind: pickK === 'gold' ? 'gold' : 'mat', key: pickK === 'gold' ? '' : pickK, n, at: Date.now() });
    toast(`${name}에게 ${what}.${uid === me() ? '' : ' (동료 › 선물에서 받는다)'}`);
  });
}

// ---------- 연맹 대화 ----------
function watchChat(id) {
  if (chatId === id) return;
  try { chatOff?.(); } catch (e) { /* */ }
  chatOff = null; chatId = id; chat = []; unread = 0;
  if (!id) return;
  chatOff = K.fb.onValue(P(id, 'chat'), snap => {
    const v = snap.val() || {};
    const all = Object.entries(v).map(([k, m]) => ({ k, ...m })).filter(m => m?.t).sort((a, b) => a.t - b.t);
    const fresh = all.filter(m => !chat.some(x => x.k === m.k) && m.u !== me());
    if (chat.length && fresh.length && !viewing) { unread += fresh.length; K.badge?.(); }
    chat = all.slice(-CHAT_MAX);
    if (all.length > CHAT_MAX + 10) for (const m of all.slice(0, all.length - CHAT_MAX)) K.fb.dbRemove(P(id, 'chat', m.k)).catch(() => {});
    drawLog();
  }, () => {});
}
async function say(text) {
  const x = clip(text); if (!x || !cur) return;
  if (Date.now() - lastPost < 1200) { toast('조금 천천히.'); return; }
  lastPost = Date.now();
  const S = S_();
  await K.fb.dbSet(K.fb.dbPush(P(cur.id, 'chat')), { u: me(), n: S.player.name, r: roleOf(), t: Date.now(), x }).catch(() => toast('보내지 못했다.'));
  draft = ''; const i = $('#un-chatin'); if (i) i.value = '';
}
function drawLog() {
  const el = $('#un-log'); if (!el) return;
  const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  el.innerHTML = chat.map(m => `<div class="cm ${m.u === me() ? 'me' : ''}"><small>${hhmm(m.t)}</small> <b>${esc(m.n)}</b>${m.r && m.r !== 'mem' ? ` <span class="nw">${ROLE[m.r]}</span>` : ''} ${esc(m.x)}</div>`).join('') || '<div class="dim2">연맹 대화는 맹원끼리만 보인다. 먼저 인사해 보자.</div>';
  if (atEnd) el.scrollTop = el.scrollHeight;
}
export const leaveView = () => { viewing = false; };

// ---------- 연합전 연맹 순위 ----------
// siege.by(단계별 uid→깎은 양)를 동료 요약의 연맹 꼬리표로 묶는다
export function siegeRank(siege, members) {
  if (!siege) return [];
  const tag = {}; for (const m of members) if (m.union?.id) tag[m.uid] = m.union;
  if (cur) for (const u of Object.keys(cur.ranks || {})) tag[u] = tagOf(cur);
  const sum = {};
  siege.by.forEach(o => { for (const [u, v] of Object.entries(o || {})) { const t = tag[u]; if (!t) continue; (sum[t.id] ??= { ...t, v: 0, who: new Set() }).v += v; sum[t.id].who.add(u); } });
  return Object.values(sum).map(x => ({ ...x, who: x.who.size })).sort((a, b) => b.v - a.v);
}
export function siegeRankHtml(siege, members) {
  const r = siegeRank(siege, members);
  if (!r.length) return '';
  return `<div class="unrank"><b class="dim2">연맹 순위</b>${r.slice(0, 5).map((x, i) => `<div class="row ${x.id === cur?.id ? 'me' : ''}" style="gap:6px;align-items:center"><span style="width:18px">${i + 1}</span>${K.crestHtml(x.c)}<span class="sp">${esc(x.n)} <small class="dim2">${x.who}명</small></span><span class="num">${x.v.toFixed(1)}</span></div>`).join('')}</div>`;
}

// ---------- 화면 ----------
export function html(S, siege, members) {
  if (!cur) return noneHtml(S);
  viewing = true; unread = 0;
  const lv = lvOf(cur.xp), next = LV_XP[lv], cap = capOf(lv), n = nMembers(cur), v = cur.vault || { gold: 0, mats: {} };
  const pct = next ? Math.round(((cur.xp || 0) - LV_XP[lv - 1]) / (next - LV_XP[lv - 1]) * 100) : 100;
  const refocus = document.activeElement?.id === 'un-chatin';
  setTimeout(() => { const el = $('#un-log'); if (el) { drawLog(); el.scrollTop = el.scrollHeight; } if (refocus) $('#un-chatin')?.focus(); }, 0);
  const byU = {}; members.forEach(m => { byU[m.uid] = m; });
  const sg = {}; siege?.by?.forEach(o => { for (const [u, x] of Object.entries(o || {})) sg[u] = (sg[u] || 0) + x; });
  const order = { lead: 0, off: 1, mem: 2 };
  const ms = Object.keys(cur.ranks).sort((a, b) => order[cur.ranks[a]] - order[cur.ranks[b]] || (cur.give?.[b] || 0) - (cur.give?.[a] || 0));
  const reqs = Object.entries(cur.reqs || {});
  const rank = siegeRank(siege, members), myPos = rank.findIndex(x => x.id === cur.id);
  const attended = cur.att?.[me()] === today();
  return `<div class="sec">상단 연맹</div>
    <div class="card unhead">
      <div class="row" style="gap:10px;align-items:center">${K.crestHtml(cur.crest, true)}<div class="sp"><b class="serif" style="font-size:18px">${esc(cur.name)}</b> <span class="tag">Lv${lv}</span> <span class="tag">${ROLE[roleOf()]}</span>
        <div class="dim2">맹원 ${n}/${cap} · ${cur.open ? '누구나 가입' : '받아 줘야 가입'} · 맹주 ${esc(cur.names?.[cur.leader] || '?')}</div></div></div>
      <div class="bar"><i style="width:${pct}%"></i></div><div class="dim2">연맹 경험치 ${Math.floor(cur.xp || 0)}${next ? ` / ${next} — 다음 레벨에 자리 ${capOf(lv + 1)}명` : ' (최고 레벨)'}</div>
      ${cur.notice ? `<div class="unnote">${esc(cur.notice)}</div>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="sm ${attended ? '' : 'pri'}" data-act="un-att" ${attended ? 'disabled' : ''}>${attended ? '오늘 출석함' : '출석 (경험치·인장 +1)'}</button>
        ${canManage() ? '<button class="sm" data-act="un-notice">공지</button><button class="sm" data-act="un-open">' + (cur.open ? '가입 닫기(받아 주기)' : '가입 열기') + '</button>' : ''}
        ${isLead() ? '<button class="sm" data-act="un-crest">문장</button>' : ''}<button class="sm" data-act="un-leave">나가기</button></div>
    </div>
    ${reqs.length && canManage() ? `<div class="sec">가입 신청 ${reqs.length}</div><div class="card" style="display:grid;gap:6px">${reqs.map(([u, r]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp"><b>${esc(r.n)}</b> <span class="dim2">최고 Lv${r.lv || '?'}</span></span><button class="sm" data-act="un-acc" data-uid="${esc(u)}" data-y="0">거절</button><button class="sm pri" data-act="un-acc" data-uid="${esc(u)}" data-y="1">받기</button></div>`).join('')}</div>` : ''}
    <div class="sec">연맹 대화</div>
    <div class="card chat"><div id="un-log" class="chatlog unlog"></div>
      <div class="row" style="gap:6px;margin-top:6px"><input id="un-chatin" class="sp" maxlength="80" placeholder="맹원에게 할 말 (80자)" value="${esc(draft)}"><button class="sm pri" data-act="un-say">보내기</button></div></div>
    <div class="sec">맹원 ${n}</div>
    <div class="card">${ms.map(u => { const m = byU[u]; return `<div class="rank-row ${u === me() ? 'me' : ''}" data-act="un-mem" data-uid="${esc(u)}" style="cursor:pointer;align-items:center;gap:6px">${m ? K.crestHtml(m.crest) : ''}<span class="sp">${K.dot(u)}<b>${esc(cur.names?.[u] || m?.name || '?')}</b> <span class="tag ${cur.ranks[u] !== 'mem' ? 'gold' : ''}">${ROLE[cur.ranks[u]]}</span> <span class="dim2">${m ? `Lv${m.top} · ` : ''}보탬 ${Math.round(cur.give?.[u] || 0)}${sg[u] ? ` · 연합전 ${sg[u].toFixed(1)}` : ''}</span></span>${cur.att?.[u] === today() ? '<small class="ok-t">출석</small>' : ''}</div>`; }).join('')}</div>
    <div class="sec">연맹 금고</div>
    <div class="card" style="display:grid;gap:6px">
      <div><b>${won(v.gold || 0)}</b> ${Object.keys(MATS).map(k => v.mats?.[k] ? ` · ${MATS[k].icon} ${MATS[k].name} ${v.mats[k]}` : '').join('')}</div>
      <div class="row" style="gap:6px;flex-wrap:wrap">${[1000, 10000, 100000].map(g => `<button class="sm" data-act="un-dep" data-k="gold" data-n="${g}" ${S.player.gold >= g ? '' : 'disabled'}>${won(g)}</button>`).join('')}
        ${[['iron', 10], ['spirit', 1], ['star', 1]].map(([k, q]) => `<button class="sm" data-act="un-dep" data-k="${k}" data-n="${q}" ${(S.player.mats[k] || 0) >= q ? '' : 'disabled'}>${MATS[k].name} ${q}</button>`).join('')}</div>
      <div class="dim2">넣은 만큼 연맹 경험치가 오른다(1천냥·쇠가죽 5개 = 1, 영석 2, 천외운철 10). ${canManage() ? '맹원 이름을 눌러 금고에서 나눠 줄 수 있다.' : '맹주·부맹주가 금고에서 나눠 준다.'}</div></div>
    ${siege ? `<div class="sec">이번 주 연합전</div><div class="card" style="display:grid;gap:4px"><div>${myPos >= 0 ? `우리 연맹 <b>${myPos + 1}위</b> · 깎은 양 <b>${rank[myPos].v.toFixed(1)}</b> (${rank[myPos].who}명)` : '<span class="dim2">아직 우리 연맹이 깎은 몫이 없다. 동료 › 함께에서 공격하자.</span>'}</div>${siegeRankHtml(siege, members)}</div>` : ''}
    <div class="sec">연맹 소식</div>
    <div class="card unlogs">${[...(cur.log || [])].reverse().slice(0, 12).map(l => `<div><small class="dim2">${new Date(l.t).toLocaleDateString()}</small> ${esc(l.x)}</div>`).join('')}</div>`;
}
function noneHtml(S) {
  const a = S?.online?.unionAsk;
  if (!list) { setTimeout(() => loadList().then(() => K.ctx.render()).catch(() => {}), 0); }
  return `<div class="sec">상단 연맹</div>
    <div class="card" style="display:grid;gap:6px">
      <p style="margin:0">연맹은 여러 상단이 한 깃발 아래 모이는 모임이다. 연맹 대화, 함께 채우는 금고, 연맹 문장, 연합전 연맹 순위가 생긴다.</p>
      ${a ? `<div class="row" style="gap:6px;align-items:center"><span class="sp">「${esc(a.n)}」에 가입 신청 중…</span><button class="sm" data-act="un-cancel">신청 취소</button></div>` : ''}
      <button class="pri" data-act="un-new" ${S.player.gold >= CREATE_COST ? '' : 'disabled'}>연맹 세우기 (${won(CREATE_COST)})</button>
    </div>
    <div class="sec">연맹 목록</div>
    <div class="card">${!list ? '<div class="dim2">불러오는 중…</div>' : list.length ? list.map(u => { const lv = lvOf(u.xp), n = nMembers(u), full = n >= capOf(lv);
      return `<div class="row" style="gap:6px;align-items:center;padding:4px 0">${K.crestHtml(u.crest)}<span class="sp"><b>${esc(u.name)}</b> <span class="tag">Lv${lv}</span> <span class="dim2">${n}/${capOf(lv)}명 · 맹주 ${esc(u.names?.[u.leader] || '?')}</span>${u.notice ? `<br><small class="dim2">${esc(u.notice.slice(0, 40))}</small>` : ''}</span>
        <button class="sm ${u.open ? 'pri' : ''}" data-act="un-join" data-id="${esc(u.id)}" ${full || a ? 'disabled' : ''}>${full ? '가득' : u.open ? '들어가기' : '신청'}</button></div>`; }).join('') : '<div class="dim2">아직 연맹이 없다. 먼저 세워 보자.</div>'}</div>`;
}

export async function handle(a, el) {
  if (!a.startsWith('un-')) return false;
  switch (a) {
    case 'un-new': await create(); break;
    case 'un-join': await join(el.dataset.id); break;
    case 'un-cancel': await cancelAsk(); break;
    case 'un-leave': await leave(); break;
    case 'un-att': await attend(); break;
    case 'un-say': await say($('#un-chatin')?.value); return true;
    case 'un-dep': await deposit(el.dataset.k === 'gold' ? 'gold' : 'mat', el.dataset.k, +el.dataset.n); break;
    case 'un-acc': await accept(el.dataset.uid, el.dataset.y === '1'); break;
    case 'un-mem': await memberMenu(el.dataset.uid); break;
    case 'un-open': await setOpen(); break;
    case 'un-notice': await editNotice(); break;
    case 'un-crest': await editCrest(); break;
  }
  K.ctx.render();
  return true;
}
