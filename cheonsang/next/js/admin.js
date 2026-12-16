// 관리 탭 (새 시대 J): 현황 · 사람 · 콘텐츠 · 소통. 모두에게 쓰이는 운영 장치(점검 모드 · 예약 공지·보상 · 문의·답장)도 여기 있다.
// Firebase 규칙은 그대로: 세상 문서(guilds/world)는 관리자만 고치고, 문의·활동 기록은 각자 users 문서에 둔다.
// 시험판(TEST)은 세상 문서·users 문서의 칸 이름에 t_를 붙여 진짜 게임과 섞이지 않게 한다 (uf, pre/unpre).
import { TEST, ERA, uf } from './env.js';
import { esc, won, toast, modal } from './kit.js';
import * as E from './engine.js';
import * as SG from './siege.js';
import { CITIES, GOODS, MATS, FACTIONS, RANK_REQ } from './data.js';
import { CHAPTERS } from './story.js';
import { oldGear } from './smith.js';
import { GRADES, gradeOf } from './items.js';

let K = null;   // online.js가 넘겨주는 도구 모음
export const init = k => { K = k; };
const DAY = 86400000;
const G = () => K.guild() || {};
const W = k => G()[uf(k)];
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
const userRef = uid => K.fb.doc(K.db(), 'users', uid);
const readUser = async uid => K.unpre((await K.fb.getDoc(userRef(uid))).data() || {}) || {};
const writeUser = (uid, o) => K.fb.setDoc(userRef(uid), K.pre(o), { merge: true });
const setWorld = async (k, v) => { await K.fb.updateDoc(K.worldRef(), { [uf(k)]: v }); G()[uf(k)] = v; };
const opt = (v, t, cur) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(t)}</option>`;
const memberOpts = (f, all) => `${all ? opt('', '— 고르기 —', K.form[f]) : ''}${K.members().map(m => opt(m.uid, m.name, K.form[f])).join('')}`;
const fnum = (f, d = 0) => { const x = Math.round(+(K.form[f] ?? d)); return Number.isFinite(x) ? x : d; };

// ---------- 관리 기록 (세상 문서, 최근 100개) ----------
export async function log(what, uid = null, undo = null) {
  try { await setWorld('admLog', [...(W('admLog') || []), { id: 'l' + Date.now().toString(36), at: Date.now(), what: String(what).slice(0, 120), uid, name: uid ? K.nameOf(uid) : '', ...(undo ? { undo } : {}) }].slice(-100)); } catch (e) { /* 기록 실패는 조치를 막지 않는다 */ }
}
// 되돌릴 수 있는 기록 고치기: 돈·재료·공적만 반대로
const invOps = ops => (ops || []).filter(o => ['gold', 'mat', 'merit'].includes(o.k) && o.v).map(o => ({ ...o, v: -o.v }));
async function undo(id) {
  const L = [...(W('admLog') || [])], x = L.find(e => e.id === id);
  if (!x?.undo || x.undone) return;
  const ok = await modal(`<h3>되돌리기</h3><p>「${esc(x.what)}」${x.name ? ` (${esc(x.name)})` : ''}을(를) 되돌린다.</p>`, [{ label: '취소', value: false }, { label: '되돌리기', cls: 'warn', value: true }]);
  if (!ok) return;
  await K.run(async () => {
    if (x.undo.k === 'adm') await K.sendAdm(x.uid, invOps(x.undo.ops), '되돌리기', true);
    if (x.undo.k === 'gift') { let n = 0; for (const gid of x.undo.ids || []) { const r = K.fb.doc(K.db(), 'guilds', K.WORLD, 'gifts', gid); if ((await K.fb.getDoc(r)).exists()) { await K.fb.deleteDoc(r); n++; } } toast(`받지 않은 선물 ${n}개를 거뒀다.`); }
    x.undone = true;
    await setWorld('admLog', L);
    await log(`되돌림: ${x.what}`, x.uid);
  });
}
export const canUndo = ops => invOps(ops).length > 0;

// ---------- 현황 ----------
// 이상 기록: 오늘(한국 날짜) 첫 기록과 비교해 재산·레벨이 크게 뛴 사람
const MERIT_JUMP = 1500;   // 하루 공적이 이만큼 넘게 늘면 알림 (사냥 승리 +1~10, 군수 납품 전쟁마다 300까지)
export function anomalies() {
  const k = E.kstDay(), out = [];
  for (const m of K.members()) {
    const why = [], d = m.ds;
    if (d && d.k === k) {
      const gw = (m.worth || 0) - (d.w || 0), gl = (m.top || 0) - (d.lv || 0);
      if (gw > Math.max(1000000, (d.w || 0) * 2)) why.push(`재산 ${won(d.w || 0)} → ${won(m.worth || 0)} (오늘 +${won(gw)})`);
      if (gl >= 15 && d.lv >= 20) why.push(`최고 레벨 ${d.lv} → ${m.top} (오늘 +${gl})`);
      if (d.mr != null && m.mr != null && m.mr - d.mr >= MERIT_JUMP) why.push(`공적 ${d.mr.toLocaleString()} → ${m.mr.toLocaleString()} (오늘 +${(m.mr - d.mr).toLocaleString()})`);
      if (d.rk != null && m.rk != null && m.rk - d.rk >= 2) why.push(`관직 ${d.rk}단계 → ${m.rk}단계 (하루에 ${m.rk - d.rk}단계)`);
    }
    if ((m.gold || 0) > 2e9) why.push(`돈 ${won(m.gold)} (지나치게 많음)`);
    if ((m.top || 0) > 200) why.push(`레벨 ${m.top} (최대 200 넘음)`);
    if (why.length) out.push({ m, why });
  }
  return out;
}
function statusHtml() {
  const list = K.members().filter(m => !G().banned?.includes(m.uid)), now = Date.now();
  const lvB = [[1, 39], [40, 79], [80, 119], [120, 159], [160, 200]].map(([a, b]) => [`${a}~${b}`, list.filter(m => (m.top || 0) >= a && (m.top || 0) <= b).length]);
  const ws = list.map(m => m.worth || 0).sort((a, b) => a - b), q = p => ws.length ? ws[Math.min(ws.length - 1, Math.floor(p * ws.length))] : 0;
  const act7 = list.filter(m => now - (m.at || 0) < 7 * DAY), x = K.exp(), part = new Set();
  if (x) { (x.by || []).forEach(o => Object.keys(o || {}).forEach(u => part.add(u))); Object.keys(x.honor || {}).forEach(u => part.add(u)); }
  const gone = list.filter(m => now - (m.at || 0) >= 7 * DAY).sort((a, b) => (a.at || 0) - (b.at || 0));
  const an = anomalies();
  seen('an', an.map(x => x.m.uid).sort().join(','));
  return `${K.adminHtml('status')}
    <div class="card" style="display:grid;gap:4px"><b>분포</b>
      <div class="dim2">최고 레벨: ${lvB.map(([t, n]) => `${t} <b>${n}</b>`).join(' · ')}</div>
      <div class="dim2">재산: 아래 ${won(q(0))} · 1/4 ${won(q(0.25))} · 가운데 ${won(q(0.5))} · 3/4 ${won(q(0.75))} · 위 ${won(ws[ws.length - 1] || 0)}</div>
      <div class="dim2">이번 주 원정 참여: <b>${part.size}</b>명 / 7일 안 접속 ${act7.length}명 (${act7.length ? Math.round(part.size / act7.length * 100) : 0}%)</div>
      <div class="dim2">7일 넘게 안 들어온 사람 ${gone.length}명${gone.length ? ': ' + gone.slice(0, 12).map(m => `${esc(m.name)} ${Math.floor((now - (m.at || 0)) / DAY)}일`).join(' · ') : ''}</div></div>
    <div class="card adm-an" style="display:grid;gap:6px"><b>이상 기록 ${an.length ? `<span class="warn-t">${an.length}명</span>` : '없음'}</b>
      ${an.map(({ m, why }) => `<div class="an-row"><b>${esc(m.name)}</b> <span class="dim2">${esc(m.acct || '')}</span>${why.map(w => `<div class="warn-t">• ${esc(w)}</div>`).join('')}
        <div class="row" style="gap:4px"><button class="sm pri" data-act="ad-who" data-uid="${esc(m.uid)}">자세히</button><button class="sm" data-act="ad-log" data-uid="${esc(m.uid)}">활동 기록</button><button class="sm" data-act="on-adm-bk" data-uid="${esc(m.uid)}">백업</button></div></div>`).join('')}
      <div class="dim2">오늘(한국 날짜) 첫 기록보다 재산이 100만 냥 넘게·세 배 넘게 늘었거나, 최고 레벨이 15 넘게 오른 사람(Lv20 이상), 공적이 1,500 넘게 늘었거나 관직이 2단계 넘게 오른 사람을 보여 준다. 알림만 하고, 조치는 직접 한다.</div></div>
    ${stallCard(list)}${loginCard(list)}${switchCard()}${eraCard()}`;
}
// 막힘 분포: 이야기 몇 장·관직 몇 단계에 몇 명이 있나 (순위 문서의 ch·rk, 2026-12-16부터 올라옴)
function stallCard(list) {
  const has = list.filter(m => m.ch != null || m.rk != null);
  const names = L => L.slice(0, 8).map(m => esc(m.name)).join(' · ') + (L.length > 8 ? ` 외 ${L.length - 8}명` : '');
  const bar = (t, L, max) => `<div class="adm-bar"><span>${t}</span><i style="width:${max ? Math.round(L.length / max * 100) : 0}%"></i><b>${L.length}</b></div>${L.length ? `<div class="dim2 adm-bn">${names(L)}</div>` : ''}`;
  const chs = CHAPTERS.map((c, i) => [`${i + 1}장`, has.filter(m => (m.ch ?? 0) === i), c.title]);
  const rks = [0, 1, 2, 3, 4].map(r => [`${r}단계`, has.filter(m => (m.rk ?? 0) === r)]);
  const mx = L => Math.max(1, ...L.map(x => x[1].length));
  return `<div class="card" style="display:grid;gap:4px"><b>막힘 분포 <span class="dim2">(${has.length}명)</span></b>
    <div class="dim2">이야기 장 (마치지 못한 장)</div>${chs.map(([t, L]) => bar(t, L, mx(chs))).join('')}
    <div class="dim2" style="margin-top:4px">최고 관직 단계</div>${rks.map(([t, L]) => bar(t, L, mx(rks))).join('')}
    <div class="dim2">한 칸에 사람이 오래 몰려 있으면 그 장의 목표나 그 관직의 조건(2 사건·3 참전·4 공성)이 막힌 것일 수 있다. 다음 저장부터 올라오는 정보라 아직 안 들어온 사람은 빠진다.</div></div>`;
}
// 접속 추이: 최근 14일, 하루에 들어온 사람 수 (순위 문서의 days = 접속한 한국 날짜)
function loginCard(list) {
  const today = E.kstDay(), N = 14;
  const cnt = Array.from({ length: N }, (_, i) => { const k = today - (N - 1 - i); return list.filter(m => (m.days || [E.kstDay(m.at || 0)]).includes(k)).length; });
  const mx = Math.max(1, ...cnt);
  const lab = i => { const d = new Date((today - (N - 1 - i)) * DAY); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  return `<div class="card" style="display:grid;gap:4px"><b>접속 추이 <span class="dim2">(최근 14일)</span></b>
    <div class="adm-chart">${cnt.map((n, i) => `<div title="${lab(i)} ${n}명"><b>${n || ''}</b><i style="height:${Math.round(n / mx * 100)}%"></i><span>${i % 2 === (N - 1) % 2 ? lab(i) : ''}</span></div>`).join('')}</div>
    <div class="dim2">그날 한 번이라도 저장한 사람 수. 이 기능이 들어간 날부터 날마다 쌓이고, 그 전은 마지막 접속일만 센다.</div></div>`;
}
// 관리 탭 알림 점: 새 이상 기록이나 새 문의가 있으면
const K_SEEN = (TEST ? 'cheonsang.next.' : 'cheonsang.') + 'admSeen';
const seenGet = () => { try { return JSON.parse(ls.get(K_SEEN) || '{}'); } catch (e) { return {}; } };
function seen(k, v) { const o = seenGet(); if (o[k] !== v) { o[k] = v; ls.set(K_SEEN, JSON.stringify(o)); } }
export function dot() {
  if (!K?.isAdmin()) return false;
  const o = seenGet();
  const an = anomalies().map(x => x.m.uid).sort().join(',');
  if (an && an !== o.an) return true;
  const inq = Math.max(0, ...K.members().map(m => m.inq?.at || 0));
  return inq > (o.inq || 0);
}

// ---------- 사람: 목록(이름 찾기·정렬)과 상세 창 ----------
const SORTS = { at: '최근 접속', lv: '레벨', worth: '재산', rank: '관직' };
const sortFn = { at: (a, b) => (b.at || 0) - (a.at || 0), lv: (a, b) => (b.top || 0) - (a.top || 0), worth: (a, b) => (b.worth || 0) - (a.worth || 0), rank: (a, b) => (b.rk ?? -1) - (a.rk ?? -1) || (b.mr || 0) - (a.mr || 0) };
const ERA_TAG = { ok: '', unver: ' <span class="tag">확인 전</span>', old: ' <span class="tag war">지난 시대</span>' };
function peopleHtml() {
  const all = K.allMembers(), g = G(), srt = sortFn[K.form.ads] ? K.form.ads : 'at', q = (K.form.adq || '').trim().toLowerCase();
  const list = [...all].sort(sortFn[srt]);
  const sub = m => srt === 'worth' ? won(m.worth || 0) : srt === 'rank' ? (m.rk != null ? `관직 ${m.rk}단계 · 공적 ${(m.mr || 0).toLocaleString()}` : esc(m.rank || '')) : K.ago(m.at);
  return `<div class="card" style="display:grid;gap:6px">
    <b>동료 ${all.length}명 <span class="dim2">이번 시대 ${K.members().length} · 확인 전 ${all.filter(m => K.memberEra(m) === 'unver').length} · 지난 시대 ${all.filter(m => K.memberEra(m) === 'old').length}</span></b>
    <div class="row" style="gap:6px"><input data-f="adq" class="sp" placeholder="이름 찾기" value="${esc(K.form.adq || '')}" style="min-width:0"><select data-f="ads" style="width:auto">${Object.entries(SORTS).map(([k, t]) => opt(k, t, srt)).join('')}</select></div>
    <div class="adm-pl">${list.map(m => `<button class="adm-p" data-act="ad-who" data-uid="${esc(m.uid)}" data-n="${esc(((m.name || '') + ' ' + (m.acct || '')).toLowerCase())}"${q && !((m.name || '') + ' ' + (m.acct || '')).toLowerCase().includes(q) ? ' hidden' : ''}>${K.crestHtml(m.crest, false, m.uid)}<span class="sp"><b>${esc(m.name)}</b>${ERA_TAG[K.memberEra(m)] || ''}${g.muted?.[m.uid] > Date.now() ? ' <span class="tag war">대화 금지</span>' : ''}</span><span class="dim2">Lv${m.top || 1} · ${sub(m)}</span></button>`).join('')}</div>
    ${(g.banned || []).length ? `<b style="margin-top:6px">내보낸 계정</b>${g.banned.map(u => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${esc(g.bannedName?.[u] || u.slice(0, 6))}</span><button class="sm" data-act="ad-who" data-uid="${esc(u)}">자세히</button><button class="sm" data-act="on-adm-unban" data-uid="${esc(u)}">다시 허용</button></div>`).join('')}` : ''}
  </div>`;
}
document.addEventListener('input', e => {
  if (e.target?.dataset?.f !== 'adq') return;
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('.adm-p').forEach(b => { b.hidden = !!q && !b.dataset.n.includes(q); });
});
document.addEventListener('change', e => { if (e.target?.dataset?.f === 'ads' && K?.isAdmin()) K.ctx.render(); });

const SLOT_NAME = { w: '무기', h: '투구', a: '갑옷', r: '장신구' };
async function who(uid) {
  let d = {}, s = null;
  await K.run(async () => { d = await readUser(uid); });
  try { s = d.json ? JSON.parse(d.json) : null; } catch (e) { s = null; }
  if (s) try { E.migrate(s); } catch (e) { /* 옛 기록: 그대로 보여 준다 */ }
  const m = K.allMembers().find(x => x.uid === uid) || {}, g = G(), b = (act, t, cls = '', h) => `<button class="sm ${cls}" data-act="${act}" data-uid="${esc(uid)}"${h != null ? ` data-h="${h}"` : ''}>${t}</button>`;
  const sec = (t, body) => `<div class="adm-sec"><b>${t}</b>${body}</div>`;
  const ln = x => `<div class="dim2">${x}</div>`;
  let body = '';
  if (!s) body = '<div class="card dim2">클라우드 기록이 없다 (초기화했거나 아직 저장 전).</div>';
  else {
    const P = s.player, U = s.units || [], party = (() => { try { return E.partyUnits(s); } catch (e) { return []; } })();
    const hero = U.find(u => E.isHero(u)) || U[0];
    // 관직·공적
    const facs = Object.keys(FACTIONS).filter(f => (P.merit?.[f] || 0) > 0 || f === P.nation).sort((a, b) => (a === P.nation ? -1 : b === P.nation ? 1 : (P.merit[b] || 0) - (P.merit[a] || 0)));
    const mk = f => [2, 3, 4].map(lv => `${RANK_REQ[lv].key === 'event' ? '사건' : RANK_REQ[lv].key === 'war' ? '참전' : '공성'}${E.hasMark(s, f, RANK_REQ[lv].key) ? '✓' : '✗'}`).join(' ');
    body += sec('관직 · 공적', facs.map(f => ln(`<b>${esc(FACTIONS[f].name)}</b> ${esc(E.rankName(s, f))} (${E.rankOf(s, f)}단계) · 공적 ${Math.round(P.merit?.[f] || 0).toLocaleString()} · ${mk(f)}${P.rankFloor?.[f] ? ` · 옛 관직 보호 ${P.rankFloor[f]}단계` : ''}`)).join(''));
    // 진행 상황
    const ch = s.story?.ch ?? 0;
    body += sec('진행 상황', ln(`주인공 Lv${Math.round(hero?.lv || 1)} · 최고 Lv${Math.round(Math.max(1, ...U.map(u => u.lv)))} · ${esc(E.dateText(s.day || 0))}`)
      + ln(`이야기 ${ch >= CHAPTERS.length ? '모두 마침' : `${ch + 1}장 「${esc(CHAPTERS[ch]?.title || '')}」`} · 출전 ${party.length}명 · 용병 ${U.length}명 · 신화 ${U.filter(u => u.mythic).length}명`)
      + ln(`시련의 탑 ${s.tower?.best || 0}층${s.wt?.best ? ` · 이번 주 탑 ${s.wt.best}층` : ''} · 다녀간 도시 ${Object.keys(P.visited || {}).length}곳`));
    // 재산·재료
    const cargo = Object.entries(P.cargo || {}).filter(([k, x]) => GOODS[k] && x?.q > 0);
    const flags = Object.keys(CITIES).filter(c => { try { return K.flagOf(c)?.uid === uid; } catch (e) { return false; } });
    body += sec('재산 · 재료', ln(`돈 ${won(P.gold || 0)} · 재산 ${won(E.assets(s))}`)
      + ln(`짐 ${cargo.length ? cargo.map(([k, x]) => `${esc(GOODS[k].name)} ${x.q}`).join(' · ') : '없음'}`)
      + ln(Object.entries(MATS).map(([k, x]) => `${x.name} ${(P.mats?.[k] || 0).toLocaleString()}`).join(' · '))
      + ln(`점포 ${Object.keys(s.shops || {}).length} · 투자 도시 ${Object.values(s.invest || {}).filter(v => v > 0).length} · 깃발 ${flags.length ? flags.map(c => esc(CITIES[c].name)).join(' · ') : '없음'}`));
    // 장비 요약
    let old = []; try { old = oldGear(s); } catch (e) { /* */ }
    const gtxt = it => { if (!it) return '—'; const gi = gradeOf(it), G0 = GRADES[Math.max(0, gi)] || GRADES[0]; return `<span style="color:${G0.color}">${G0.name}</span>${it.plus ? `+${it.plus}` : ''}${it.ilv ? ` Lv${it.ilv}` : ''}`; };
    body += sec(`장비 요약 <span class="dim2">낡은 장비 ${old.length}개</span>`, party.map(u => ln(`<b>${esc(E.unitName(s, u))}</b> Lv${Math.round(u.lv)} · ${['w', 'h', 'a', 'r'].map(k => `${SLOT_NAME[k]} ${gtxt(u.eq?.[k])}`).join(' · ')}`)).join(''));
  }
  const owner = s ? (s.owner === uid ? '이 계정 ✓' : s.owner ? '다른 계정 ✗' : '표시 없음') : '-';
  const muted = g.muted?.[uid] > Date.now();
  const html = `<h3>${esc(m.name || K.nameOf(uid))}</h3>
    <p class="dim2">${esc(m.acct || d.acct || '')} · uid ${esc(uid.slice(0, 8))} · 마지막 접속 ${K.ago(m.at)} · 저장 ${s ? when(s.savedAt) : '-'} · 주인 ${owner}${d.resetAt ? ` · 마지막 초기화 ${when(d.resetAt)}` : ''}</p>
    ${body}
    <div class="adm-sec"><b>조치</b><div class="row" style="gap:4px;flex-wrap:wrap">${b('ad-log', '활동 기록')}${b('on-adm-edit', '기록 고치기', 'pri')}${b('on-adm-bk', '백업')}${muted ? b('on-adm-mute', '대화 금지 풀기', '', 0) : b('on-adm-mute', '대화 1시간 금지', '', 1) + b('on-adm-mute', '하루 금지', '', 24)}${b('on-adm-drop', '순위 정보 지우기')}</div></div>
    <div class="adm-sec adm-danger"><b>위험</b><div class="row" style="gap:4px;flex-wrap:wrap">${b('on-adm-reset', '기록 초기화', 'warn')}${uid === K.user()?.uid ? '' : (g.banned || []).includes(uid) ? b('on-adm-unban', '다시 허용') : b('on-adm-ban', '내보내기', 'warn')}</div><div class="dim2">초기화는 되돌릴 수 없다. 누르면 한 번 더 묻는다.</div></div>`;
  await modal(html, [{ label: '닫기', value: false }]);
}

// ---------- 전환 현황 (새 시대로 넘어왔는가) ----------
const OLD_NOTICE = '새 시대가 열렸습니다! 앱(또는 브라우저 탭)을 완전히 껐다가 다시 켜 주세요. 지난 기록은 보관되어 있고, 새 상단으로 함께 다시 시작합니다.';
function switchCard() {
  const all = K.allMembers(), at = W('archAt') || 0, now = Date.now();
  const by = k => all.filter(m => K.memberEra(m) === k);
  const ok = by('ok'), unver = by('unver'), old = by('old');
  const stillOld = old.filter(m => (m.at || 0) > at && at);   // 보관(전환 직전) 뒤에도 옛 버전으로 저장한 사람
  const names = l => l.slice(0, 15).map(m => esc(m.name)).join(' · ') + (l.length > 15 ? ` 외 ${l.length - 15}명` : '');
  const mb = G().minBuild || 0;
  return `<div class="card" style="display:grid;gap:6px"><b>전환 현황 (시대 ${ERA})</b>
    <div><b class="ok-t">${ok.length}</b>명 새 시대에서 하는 중 <span class="dim2">${names(ok)}</span></div>
    <div><b>${unver.length}</b>명 새 시대 · 확인 전 <span class="dim2">(새 버전을 받았고 다음 저장 때 순위에 올라옴) ${names(unver)}</span></div>
    <div><b class="${stillOld.length ? 'warn-t' : ''}">${stillOld.length}</b>명 아직 옛 버전으로 하는 중 <span class="dim2">(전환 뒤에도 지난 시대 기록을 저장함) ${names(stillOld)}</span></div>
    <div class="dim2">전환 뒤 아직 안 들어온 사람 ${old.length - stillOld.length}명</div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="sm ${stillOld.length ? 'pri' : ''}" data-act="ad-notice-old">옛 버전 사용자에게 공지 올리기</button><button class="sm" data-act="ad-reload-all">켜 둔 창 모두 새로고침 요청</button></div>
    <div class="dim2">공지: 옛 버전도 새 공지는 창으로 띄우므로 「앱을 껐다 켜 달라」는 안내가 간다. 새로고침 요청: 이 배포(${K.BUILD}번)보다 옛 새 버전 창에 「새 버전으로 열기」 창을 띄운다 (앞으로의 업데이트용${mb ? ` · 지금 요청 ${mb}번` : ''}).</div></div>`;
}
async function noticeOld() {
  const ok = await modal(`<h3>옛 버전 사용자에게 공지</h3><p class="serif">${esc(OLD_NOTICE)}</p><p class="dim2">지금 공지를 이 글로 바꾼다. 모두의 맨 위 띠에도 보인다.</p>`, [{ label: '취소', value: false }, { label: '공지 올리기', cls: 'pri', value: true }]);
  if (!ok) return;
  await K.run(async () => { await K.fb.updateDoc(K.worldRef(), { notice: { text: OLD_NOTICE, at: Date.now() } }); await log('공지: 옛 버전 안내'); await K.loadWorld(); toast('공지를 올렸다.'); });
}
async function reloadAll() {
  const ok = await modal(`<h3>켜 둔 창 모두 새로고침 요청</h3><p>지금 배포(${K.BUILD}번)보다 옛 버전으로 켜 둔 창에 「새 버전으로 열기」 창이 뜬다 (2분 안쪽, 다음 새로 읽기 때). 기록은 먼저 저장된다.</p><p class="dim2">이 기능이 들어가기 전 버전(전환 전 옛 게임)에는 닿지 않는다. 그쪽은 공지로 안내한다.</p>`, [{ label: '취소', value: false }, { label: '요청하기', cls: 'pri', value: true }]);
  if (!ok) return;
  await K.run(async () => { await K.fb.updateDoc(K.worldRef(), { minBuild: K.BUILD }); await log(`새로고침 요청 (${K.BUILD}번)`); await K.loadWorld(); toast('요청했다.'); });
}
// ---------- 초기화 날 도구 ----------
function eraCard() {
  const f = W('founders') || [], at = W('archAt');
  const step = (ok, t, d) => `<div class="row" style="gap:6px;align-items:baseline"><b class="${ok ? 'ok-t' : 'dim2'}">${ok ? '✓' : '○'}</b><span class="sp">${t}<br><span class="dim2">${d}</span></span></div>`;
  return `<div class="card" style="display:grid;gap:6px"><b>초기화 날 점검표 (시대 ${ERA})</b>
    ${step(f.length > 0, '1. 개국 공신 정하기', f.length ? f.map(x => '🏅 ' + esc(x.name)).join(' · ') : '콘텐츠 › 「지난 시대 상위 3 정하기」. 누구든 새 시대 기록을 올리기 전에.')}
    ${step(!!at, '2. 모든 저장 보관', at ? `${when(at)} · ${W('archN') || 0}명 보관${W('archFail') ? ` · 실패 ${W('archFail')}` : ''}` : '각자 users 문서에 지금 기록을 그대로 한 벌 더 남긴다 (관리자만 봄).')}
    <button class="sm ${at ? '' : 'pri'}" data-act="ad-arch">${at ? '다시 보관하기' : '모든 저장 보관'}</button>
    ${step(false, '3. 새 주소로 전환', '시험판 next/를 본 주소로 옮긴다 (Claude가 배포).')}
    ${step(false, '4. 새 시대 안내', '전환 뒤 첫 접속에 저절로 뜬다.')}</div>`;
}
async function archiveAll() {
  const ok = await modal(`<h3>모든 저장 보관</h3><p>모든 계정의 지금 기록을 각자 문서의 보관 칸(arch+그 기록의 시대 번호)에 복사한다. 게임에서는 쓰지 않고 관리자만 본다.</p>${TEST ? '<p class="dim2">시험판: 시험 기록(t_)만 보관한다.</p>' : ''}`, [{ label: '취소', value: false }, { label: '보관', cls: 'pri', value: true }]);
  if (!ok) return;
  await K.run(async () => {
    const all = await K.fb.getDocs(K.fb.collection(K.db(), 'users'));
    let n = 0, fail = 0;
    for (const d of all.docs) {
      const x = K.unpre(d.data() || {}) || {};
      if (!x.json) continue;
      let era = 1; try { era = JSON.parse(x.json)?.era || 1; } catch (e) { /* */ }
      try { await writeUser(d.id, { ['arch' + era]: { at: Date.now(), json: x.json } }); n++; } catch (e) { fail++; }
    }
    await K.fb.updateDoc(K.worldRef(), { [uf('archAt')]: Date.now(), [uf('archN')]: n, [uf('archFail')]: fail });
    await K.loadWorld();
    await log(`모든 저장 보관 ${n}명${fail ? ` (실패 ${fail})` : ''}`);
    toast(`${n}명의 기록을 보관했다.${fail ? ` 실패 ${fail}명.` : ''}`, 4000);
  });
}

// ---------- 사람: 활동 기록 ----------
const ALOG_ICON = { trade: '市', grow: '昇', gift: '贈', siege: '城', battle: '戰', adm: '官', myth: '神', war: '軍' };
async function showLog(uid) {
  await K.run(async () => {
    const d = await readUser(uid);
    const L = [...(d.alog || [])].reverse();
    const inq = (d.inq || []).slice(-5).reverse();
    await modal(`<h3>${esc(K.nameOf(uid))} 활동 기록</h3><p class="dim2">최근 큰 거래·전직·선물·원정·전투 (새 것부터, 최대 60개). 그 사람이 마지막으로 올린 저장 기준.</p>
      <div class="alog">${L.map(x => `<div><small>${when(x.t)}</small> <b>${ALOG_ICON[x.k] || '·'}</b> ${esc(x.x)}</div>`).join('') || '<div class="dim2">기록이 없다.</div>'}</div>
      ${inq.length ? `<b>보낸 문의</b>${inq.map(i => `<div class="dim2">${when(i.at)} [${esc(INQ_CAT[i.cat] || i.cat)}] ${esc(i.text)}${i.reply ? ` → 답장함` : ''}</div>`).join('')}` : ''}`);
  });
}

// ---------- 콘텐츠: 원정 ----------
function expCard() {
  const x = K.exp();
  if (!x) return '<div class="card dim2">이번 주 원정 문서가 없다.</div>';
  const F = SG.fortOf(x.fort), today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const uids = new Set(); (x.by || []).forEach(o => Object.keys(o || {}).forEach(u => uids.add(u)));
  const rows = [...uids].map(u => ({ u, by: [0, 1, 2, 3].map(i => x.by[i]?.[u] || 0), t: x.tries?.[u]?.d === today ? x.tries[u].n : 0 }))
    .sort((a, b) => b.by.reduce((s, v, i) => s + (i ? v : v / 10), 0) - a.by.reduce((s, v, i) => s + (i ? v : v / 10), 0));
  const stOpts = SG.STAGE_NAMES.map((n, i) => opt(i, n, K.form.xrs)).join('');
  return `<div class="card" style="display:grid;gap:6px"><b>이번 주 원정 관리 — ${esc(F.name)}</b>
    <div class="dim2">${x.basis === 'last' ? '지난주 함께한' : '최근 접속'} ${x.n}명 기준 · ${x.stage >= SG.FELL ? '함락됨' : `지금 ${SG.STAGE_NAMES[x.stage]}`}</div>
    ${SG.STAGE_NAMES.map((n, i) => `<div class="dim2">${n}: ${Math.round((x.max[i] - x.left[i]) * 10) / 10} / ${x.max[i]} ${i < x.stage ? '✓' : ''}</div>`).join('')}
    <div class="adm-tbl"><span>이름</span><span>보급</span><span>성문</span><span>성벽</span><span>본진</span><span>오늘</span>
      ${rows.map(r => `<span>${esc(x.names?.[r.u] || K.nameOf(r.u))}</span>${r.by.map(v => `<span class="num">${Math.round(v * 10) / 10}</span>`).join('')}<span class="num">${r.t}/${SG.TRIES}</span>`).join('') || '<span class="dim2">아직 참여자 없음</span>'}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><input data-f="xn" type="number" min="1" placeholder="목표 인원" value="${esc(K.form.xn ?? x.n)}" style="width:80px"><button class="sm" data-act="ad-x-n">목표 크기 바꾸기</button></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${x.stage < SG.FELL ? `<button class="sm warn" data-act="ad-x-skip">${SG.STAGE_NAMES[x.stage]} 넘기기</button><button class="sm warn" data-act="ad-x-fall">함락 처리</button>` : ''}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><select data-f="xru">${memberOpts('xru', true)}</select><select data-f="xrs">${stOpts}</select><button class="sm" data-act="ad-x-rw">보상 다시 받게</button></div>
    <div class="dim2">보상 다시 받게: 그 단계에 한 사람 몫만큼 기여한 것으로 적고, 이미 받았으면 다시 받을 수 있게 한다 (단계가 깨진 뒤에만 받는다).</div></div>`;
}
async function expDo(kind) {
  const x = K.exp(); if (!x) return;
  const ref = K.expRef(x.id);
  if (kind === 'n') {
    const n = Math.max(1, fnum('xn', x.n));
    if (n === x.n) { toast('지금과 같은 인원이다.'); return; }
    await K.run(async () => {
      const max = SG.STAGE_PER.map(p => p * n), left = x.left.map((l, i) => i < x.stage ? 0 : Math.max(0, Math.round((max[i] - (x.max[i] - l)) * 100) / 100));
      let stage = x.stage; while (stage < SG.FELL && left[stage] <= 0) stage++;
      await K.fb.updateDoc(ref, { n, max, left, stage, basis: 'admin', ...(stage >= SG.FELL && x.stage < SG.FELL ? { fellAt: Date.now() } : {}) });
      await K.loadExp(); await log(`원정 목표 ${x.n}명 → ${n}명`);
      toast(`목표를 ${n}명 기준으로 바꿨다.`);
    });
    return;
  }
  if (kind === 'skip' || kind === 'fall') {
    if (x.stage >= SG.FELL) return;
    const to = kind === 'fall' ? SG.FELL : x.stage + 1;
    const ok = await modal(`<h3>${kind === 'fall' ? '함락 처리' : `${SG.STAGE_NAMES[x.stage]} 넘기기`}</h3><p>${kind === 'fall' ? '남은 단계를 모두 깬 것으로 하고 함락 혜택(72시간)을 연다.' : `${SG.STAGE_NAMES[x.stage]}을(를) 깬 것으로 하고 ${SG.STAGE_NAMES[to] || '함락'}(으)로 넘어간다.`} 그때까지 보탠 사람은 보상을 받을 수 있다.</p>`, [{ label: '취소', value: false }, { label: '진행', cls: 'warn', value: true }]);
    if (!ok) return;
    await K.run(async () => {
      const left = x.left.map((l, i) => i < to ? 0 : l);
      await K.fb.updateDoc(ref, { left, stage: to, ...(to >= SG.FELL ? { fellAt: Date.now() } : {}) });
      await K.loadExp(); await log(kind === 'fall' ? `원정 ${SG.fortOf(x.fort).name} 함락 처리` : `원정 ${SG.STAGE_NAMES[x.stage]} 넘기기`);
      toast('처리했다.');
    });
    return;
  }
  if (kind === 'rw') {
    const uid = K.form.xru, st = Math.max(0, Math.min(3, fnum('xrs', 0)));
    if (!uid) { toast('사람을 고르세요.'); return; }
    await K.run(async () => {
      const share = Math.round(x.max[st] / x.n * 100) / 100, cur = x.by[st]?.[uid] || 0;
      const by = x.by.map(o => ({ ...o })); by[st][uid] = Math.max(cur, share);
      await K.fb.updateDoc(ref, { by, [`claimed.${uid}_${st}`]: false, [`names.${uid}`]: x.names?.[uid] || K.nameOf(uid) });
      await K.loadExp(); await log(`원정 ${SG.STAGE_NAMES[st]} 보상 다시 받게`, uid);
      toast(`${K.nameOf(uid)}이(가) ${SG.STAGE_NAMES[st]} 보상을 ${x.stage > st ? '받을 수 있다' : '단계가 깨지면 받을 수 있다'}.`, 3600);
    });
  }
}

// ---------- 콘텐츠: 신화·천하 최초 ----------
let firsts = null;
async function loadFirsts() {
  firsts = {};
  for (const k of ['unit', 'gear']) { try { const d = await K.fb.getDoc(K.raidRef('first_' + k)); firsts[k] = d.exists() ? d.data() : null; } catch (e) { firsts[k] = null; } }
}
function mythCard() {
  if (!firsts) { loadFirsts().then(() => K.ctx.render()).catch(() => {}); }
  const F = firsts || {}, news = K.SO()?.recentNews?.() || [];
  const row = (k, t) => `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><span class="sp">${t}: ${F[k] ? `<b>${esc(F[k].name)}</b> <span class="dim2">${esc(F[k].what || '')} · ${when(F[k].at)}</span>` : '<span class="dim2">아직 없음</span>'}</span>
    <select data-f="fu_${k}">${memberOpts('fu_' + k, true)}</select><button class="sm" data-act="ad-first" data-k="${k}">바로잡기</button>${F[k] ? `<button class="sm warn" data-act="ad-first" data-k="${k}" data-clear="1">비우기</button>` : ''}</div>`;
  return `<div class="card" style="display:grid;gap:6px"><b>신화 · 천하 최초</b>
    ${row('unit', '신화 용병')}${row('gear', '신화 장비')}
    <div class="dim2">바로잡기: 고른 사람을 천하 최초로 적는다 (칭호는 그 사람에게 「기록 고치기」로 따로 준다).</div>
    <b>지급 · 회수</b>
    <div class="row" style="gap:6px;flex-wrap:wrap"><select data-f="mu">${memberOpts('mu', true)}</select>
      <select data-f="mk">${opt('dragon', '용린', K.form.mk)}${opt('mythgear', '신화 장비 (새로 만듦)', K.form.mk)}</select>
      <input data-f="mn" type="number" placeholder="수량 (±)" value="${esc(K.form.mn || '')}" style="width:80px"><button class="sm pri" data-act="ad-myth-give">보내기</button><button class="sm warn" data-act="ad-myth-take">신화 장비 회수</button></div>
    <div class="dim2">용린은 −를 적으면 뺀다. 신화 장비는 그 사람의 최고 레벨로 만든다. 회수는 그 사람 기록의 신화 장비 목록에서 고른다.</div>
    <b>서버 소식</b>
    ${news.length ? news.map(n => `<div class="row" style="gap:6px;align-items:center"><span class="sp dim2">${when(n.t)} <b>${esc(n.n)}</b> ${esc(n.x)}</span><button class="sm" data-act="on-adm-chatdel" data-id="${esc(n.id)}">지우기</button></div>`).join('') : '<div class="dim2">최근 소식이 없다 (대화에 연결되면 보인다).</div>'}</div>`;
}
async function setFirst(k, clear) {
  const uid = K.form['fu_' + k];
  if (!clear && !uid) { toast('사람을 고르세요.'); return; }
  await K.run(async () => {
    const ref = K.raidRef('first_' + k);
    if (clear) await K.fb.deleteDoc(ref);
    else await K.fb.setDoc(ref, { uid, name: K.nameOf(uid), what: firsts?.[k]?.uid === uid ? firsts[k].what : '관리자 지정', at: firsts?.[k]?.at || Date.now() });
    await loadFirsts(); await log(`천하 최초(${k === 'unit' ? '신화 용병' : '신화 장비'}) ${clear ? '비움' : '바로잡음'}`, clear ? null : uid);
    toast('바꿨다.');
  });
}
async function mythGive() {
  const uid = K.form.mu, k = K.form.mk || 'dragon', n = fnum('mn', 0);
  if (!uid || !n) { toast('사람과 수량을 정하세요.'); return; }
  const ops = k === 'dragon' ? [{ k: 'mat', m: 'dragon', v: n }] : [{ k: 'mythgear', v: Math.max(1, Math.min(3, n)) }];
  await K.sendAdm(uid, ops, k === 'dragon' ? `용린 ${n > 0 ? '+' : ''}${n}` : `신화 장비 ${Math.max(1, Math.min(3, n))}개`);
}
async function mythTake() {
  const uid = K.form.mu;
  if (!uid) { toast('사람을 고르세요.'); return; }
  let d; try { d = await readUser(uid); } catch (e) { toast('읽지 못했다.'); return; }
  let s = null; try { s = JSON.parse(d.json || 'null'); } catch (e) { /* */ }
  if (!s) { toast('기록이 없다.'); return; }
  const items = [...(s.player.bag || []).map(it => ({ it, who: '가방' })), ...s.units.flatMap(u => Object.values(u.eq || {}).filter(Boolean).map(it => ({ it, who: E.unitName(s, u) })))].filter(x => x.it.g === 5);
  if (!items.length) { toast('신화 장비가 없다.'); return; }
  const id = await modal(`<h3>${esc(K.nameOf(uid))} 신화 장비 회수</h3><p class="dim2">고른 장비를 그 사람 기록에서 지운다 (다음 접속 때).</p>`, [{ label: '취소', value: false }, ...items.map(x => ({ label: `${x.it.nm || '신화 장비'} (${x.who})`, cls: 'warn', value: x.it.id }))]);
  if (id) await K.sendAdm(uid, [{ k: 'itemdel', id }], '신화 장비 회수');
}

// ---------- 콘텐츠: 경제 ----------
function econCard() {
  const O = Object.entries(K.orders() || {}).filter(([, o]) => o && !o.closed);
  const fx = W('flagX') || {}, mr = W('mkReset') || {};
  const flags = Object.keys(CITIES).map(c => [c, K.flagOf(c)]).filter(([, f]) => f);
  return `<div class="card" style="display:grid;gap:6px"><b>구매 의뢰</b>
    ${O.map(([u, o]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${esc(o.name || K.nameOf(u))} · ${esc(CITIES[o.city]?.name || o.city)} ${esc(GOODS[o.g]?.name || o.g)} ${o.got}/${o.need}개 · 개당 ${won(o.p || 0)} <span class="dim2">${Date.now() >= o.until ? '기한 지남' : `${when(o.until)}까지`}</span></span><button class="sm warn" data-act="ad-ord-x" data-uid="${esc(u)}">강제 취소</button></div>`).join('') || '<div class="dim2">열린 의뢰가 없다.</div>'}
    <div class="dim2">강제 취소하면 의뢰한 사람이 다음 접속 때 남은 대금을 돌려받고, 받은 물건은 창고로 간다.</div>
    <b>도시 깃발</b>
    ${flags.map(([c, f]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${esc(CITIES[c].name)}: <b>${esc(f.name)}</b> <span class="dim2">투자 ${won(f.v)}</span></span><button class="sm" data-act="ad-flag-x" data-c="${c}" data-uid="${esc(f.uid)}">자격 빼기</button></div>`).join('') || '<div class="dim2">깃발이 없다.</div>'}
    ${Object.entries(fx).filter(([, a]) => a?.length).map(([c, a]) => `<div class="row" style="gap:6px;align-items:center"><span class="sp dim2">${esc(CITIES[c]?.name || c)} 자격 뺌: ${a.map(u => esc(K.nameOf(u))).join(', ')}</span><button class="sm" data-act="ad-flag-x" data-c="${c}" data-clear="1">되돌리기</button></div>`).join('')}
    <div class="dim2">자격 빼기: 그 도시 깃발 계산에서 그 사람을 뺀다 (투자금은 그대로).</div>
    <b>공유 시세 되돌리기</b>
    <div class="row" style="gap:6px;flex-wrap:wrap"><select data-f="mrc">${Object.keys(CITIES).map(c => opt(c, CITIES[c].name, K.form.mrc)).join('')}</select><select data-f="mrg">${opt('*', '모든 상품', K.form.mrg)}${Object.keys(GOODS).map(g => opt(g, GOODS[g].name, K.form.mrg)).join('')}</select><button class="sm warn" data-act="ad-mk-reset">동료 효과 0으로</button><button class="sm warn" data-act="ad-mk-reset" data-all="1">모든 도시</button></div>
    <div class="dim2">지금까지의 동료 사고팔기 효과를 지운다 (그 뒤 거래는 다시 쌓인다).${Object.keys(mr).length ? ` 최근: ${Object.entries(mr).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, t]) => `${k === '*' ? '모든 도시' : esc(k.replace('|', ' '))} ${when(t)}`).join(' · ')}` : ''}</div></div>`;
}
async function orderClose(uid) {
  const ok = await modal(`<h3>구매 의뢰 강제 취소</h3><p>${esc(K.nameOf(uid))}의 의뢰를 닫는다.</p>`, [{ label: '취소', value: false }, { label: '강제 취소', cls: 'warn', value: true }]);
  if (!ok) return;
  await K.run(async () => { await K.fb.updateDoc(K.ordRef(), { [`o.${uid}.closed`]: true }); await K.loadOrders(); await log('구매 의뢰 강제 취소', uid); toast('닫았다.'); });
}
async function flagX(c, uid, clear) {
  if (!clear && !await modal(`<h3>깃발 자격 빼기</h3><p>${esc(CITIES[c]?.name || c)} 깃발 계산에서 <b>${esc(K.nameOf(uid))}</b>을(를) 뺀다. 투자금은 그대로지만 깃발이 다음 사람에게 넘어간다.</p>`, [{ label: '그만두기', value: false }, { label: '자격 빼기', cls: 'warn', value: true }])) return;
  await K.run(async () => {
    const fx = { ...(W('flagX') || {}) };
    if (clear) delete fx[c]; else fx[c] = [...new Set([...(fx[c] || []), uid])];
    await setWorld('flagX', fx); await log(`${CITIES[c]?.name || c} 깃발 ${clear ? '자격 되돌림' : '자격 빼기'}`, clear ? null : uid);
    toast('바꿨다.');
  });
}
async function mkReset(all) {
  const c = K.form.mrc || Object.keys(CITIES)[0], g = K.form.mrg || '*';
  const key = all ? '*' : g === '*' ? c + '|*' : c + '|' + g;
  await K.run(async () => {
    const mr = { ...(W('mkReset') || {}), [key]: Date.now() };
    await setWorld('mkReset', mr); await log(`공유 시세 되돌리기: ${all ? '모든 도시' : `${CITIES[c]?.name} ${g === '*' ? '모든 상품' : GOODS[g]?.name}`}`);
    toast('동료 효과를 지웠다. 모두 다음 새로 읽기 때 반영된다.');
  });
}
// 공유 시세: 이 흐름이 되돌리기 전에 생긴 것이면 뺀다 (online.js flowOf가 부름)
export function flowCut(k, t) {
  const mr = W('mkReset'); if (!mr) return false;
  const c = k.split('|')[0], r = Math.max(mr['*'] || 0, mr[c + '|*'] || 0, mr[k] || 0);
  return !!r && (t || 0) < r;
}
// 도시 깃발에서 뺀 사람 (online.js flagOf가 부름)
export const flagBanned = (c, uid) => !!W('flagX')?.[c]?.includes(uid);

// ---------- 소통: 문의·신고함 ----------
export const INQ_CAT = { bug: '버그', ux: '불편', report: '신고', etc: '기타' };
let inqCache = null, inqBusy = false;
async function loadInq() {
  if (inqBusy) return; inqBusy = true;
  try {
    const out = [];
    for (const m of K.members().filter(m => m.inq?.n > 0 || m.inq?.at)) {
      try { const d = await readUser(m.uid); for (const i of d.inq || []) out.push({ ...i, uid: m.uid, who: m.name }); } catch (e) { /* */ }
    }
    inqCache = out.sort((a, b) => (!!a.reply - !!b.reply) || b.at - a.at);
  } finally { inqBusy = false; }
  K.ctx.render();
}
function inqCard() {
  if (!inqCache && !inqBusy) loadInq();
  const L = inqCache || [];
  const open = L.filter(i => !i.reply);
  return `<div class="card" style="display:grid;gap:6px"><div class="row" style="gap:6px;align-items:center"><b class="sp">문의 · 신고함 ${open.length ? `<span class="warn-t">${open.length}</span>` : ''}</b><button class="sm" data-act="ad-inq-load">새로 읽기</button></div>
    ${!inqCache ? '<div class="dim2">불러오는 중…</div>' : ''}
    ${L.slice(0, 30).map(i => `<div class="inq ${i.reply ? 'done' : ''}"><div><b>[${esc(INQ_CAT[i.cat] || i.cat)}]</b> ${esc(i.who)} <span class="dim2">${when(i.at)}${i.target ? ` · 대상 ${esc(K.nameOf(i.target))}` : ''}${i.st === 'seen' && !i.reply ? ' · 확인 중' : ''}</span></div>
      <div style="white-space:pre-wrap">${esc(i.text)}</div>
      ${i.reply ? `<div class="dim2">↳ 답장 (${when(i.rAt)}): ${esc(i.reply)}${i.rGift ? ` · ${esc(i.rGift)}` : ''}${i.rSeen ? ' · 읽음' : ''}</div>`
        : `<textarea data-f="rp_${esc(i.id)}" rows="2" maxlength="300" placeholder="답장" style="width:100%;box-sizing:border-box">${esc(K.form['rp_' + i.id] || '')}</textarea>
      <div class="row" style="gap:6px;flex-wrap:wrap"><select data-f="rk_${esc(i.id)}">${opt('', '보상 없음', K.form['rk_' + i.id])}${opt('gold', '돈', K.form['rk_' + i.id])}${opt('dragon', '용린', K.form['rk_' + i.id])}${opt('spirit', MATS.spirit?.name || '영석', K.form['rk_' + i.id])}</select><input data-f="rn_${esc(i.id)}" type="number" placeholder="수량" style="width:80px" value="${esc(K.form['rn_' + i.id] || '')}">
        <button class="sm pri" data-act="ad-inq-reply" data-uid="${esc(i.uid)}" data-id="${esc(i.id)}">답장</button>${i.st !== 'seen' ? `<button class="sm" data-act="ad-inq-seen" data-uid="${esc(i.uid)}" data-id="${esc(i.id)}">확인 중</button>` : ''}<button class="sm" data-act="ad-log" data-uid="${esc(i.uid)}">활동 기록</button></div>`}</div>`).join('') || (inqCache ? '<div class="dim2">문의가 없다.</div>' : '')}
    <div class="dim2">문의는 보낸 사람 자기 문서에 담겨 다른 동료는 못 본다. 답장은 그 사람이 다음에 접속할 때 창으로 뜬다.</div></div>`;
}
async function inqUpdate(uid, id, fn) {
  const d = await readUser(uid), L = d.inq || [], i = L.find(x => x.id === id);
  if (!i) throw new Error('문의를 찾지 못했다');
  fn(i);
  await writeUser(uid, { inq: L });
  return i;
}
async function inqReply(uid, id) {
  const text = (K.form['rp_' + id] || '').trim(), rk = K.form['rk_' + id] || '', rn = fnum('rn_' + id, 0);
  if (!text) { toast('답장을 적어 주세요.'); return; }
  const gift = rk && rn > 0 ? (rk === 'gold' ? { k: 'gold', v: rn } : { k: 'mat', m: rk, v: rn }) : null;
  const giftTxt = gift ? (rk === 'gold' ? won(rn) : `${MATS[rk]?.name || rk} ${rn}`) : '';
  await K.run(async () => {
    await inqUpdate(uid, id, i => { i.reply = text.slice(0, 300); i.rAt = Date.now(); i.st = 'done'; if (giftTxt) i.rGift = giftTxt; });
    if (gift) await K.sendAdm(uid, [gift], `답장 보상 ${giftTxt}`, true);
    await log(`문의 답장${giftTxt ? ` + ${giftTxt}` : ''}`, uid, gift ? { k: 'adm', ops: [gift] } : null);
    delete K.form['rp_' + id];
    toast('답장을 보냈다.');
  });
  await loadInq();
}
async function inqSeen(uid, id) {
  await K.run(async () => { await inqUpdate(uid, id, i => { i.st = 'seen'; }); });
  await loadInq();
}
// 보내는 쪽 (모두)
export async function inqNew() {
  const S = K.ctx.getS(); if (!S) return;
  for (const k of ['iq_c', 'iq_t', 'iq_x']) delete K.form[k];
  const v = await modal(`<h3>문의 · 신고</h3><p class="dim2">관리자에게만 보인다. 답장은 다음 접속 때 창으로 온다.</p>
    <div class="admform"><label>종류</label><select data-f="iq_c">${Object.entries(INQ_CAT).map(([k, t]) => opt(k, t)).join('')}</select>
      <label>신고 대상 (선택)</label><select data-f="iq_t">${opt('', '없음')}${K.members().filter(m => m.uid !== K.user()?.uid).map(m => opt(m.uid, m.name)).join('')}</select></div>
    <textarea data-f="iq_x" rows="4" maxlength="500" placeholder="무슨 일이 있었는지 적어 주세요 (어느 화면에서, 무엇을 했을 때)" style="width:100%;box-sizing:border-box;margin-top:6px"></textarea>`,
  [{ label: '취소', value: false }, { label: '보내기', cls: 'pri', value: true }]);
  if (!v) return;
  const text = (K.form.iq_x || '').trim();
  if (!text) { toast('내용을 적어 주세요.'); return; }
  await K.run(async () => {
    const d = (await K.myDoc()) || {}, L = (d.inq || []).slice(-19);
    if (L.filter(i => !i.reply).length >= 5) { toast('답장을 기다리는 문의가 5개다. 답장이 온 뒤 보내 주세요.'); return; }
    L.push({ id: 'q' + Date.now().toString(36), at: Date.now(), cat: K.form.iq_c || 'bug', target: K.form.iq_t || null, text: text.slice(0, 500), st: 'new', day: S.day, city: S.player.city });
    await K.setMine({ inq: L });
    inqSummary(S, L); E.save(S);
    toast('문의를 보냈다.');
  });
}
const inqSummary = (S, L) => { (S.online ??= {}).inq = { n: L.filter(i => !i.reply || !i.rSeen).length, at: L.length ? L[L.length - 1].at : 0 }; };
// 내 문서를 읽을 때(online.applyAdm): 새 답장이 있으면 창으로
export async function onMyDoc(d, S) {
  const L = d?.inq || [], fresh = L.filter(i => i.reply && !i.rSeen);
  if (!S) return;
  const before = JSON.stringify(S.online?.inq || null);
  if (fresh.length) {
    for (const i of fresh) i.rSeen = Date.now();
    await K.setMine({ inq: L }).catch(() => {});
    modal(`<h3>관리자 답장</h3>${fresh.map(i => `<div class="card"><div class="dim2">[${esc(INQ_CAT[i.cat] || i.cat)}] ${when(i.at)}</div><div style="white-space:pre-wrap">${esc(i.text)}</div><div class="gold" style="margin-top:6px;white-space:pre-wrap">↳ ${esc(i.reply)}</div>${i.rGift ? `<div class="dim2">보상 ${esc(i.rGift)}은(는) 곧 들어온다.</div>` : ''}</div>`).join('')}`);
  }
  inqSummary(S, L);
  if (JSON.stringify(S.online.inq) !== before) E.save(S);
  if (!maint()) schedApply();
}

// ---------- 소통: 예약 공지·보상 ----------
function schedCard() {
  const L = (W('sched') || []).slice().sort((a, b) => a.at - b.at);
  return `<div class="card" style="display:grid;gap:6px"><b>예약 공지 · 보상</b>
    <div class="admform"><label>시각</label><input data-f="sc_at" type="datetime-local" value="${esc(K.form.sc_at || '')}">
      <label>공지 (선택)</label><input data-f="sc_tx" maxlength="200" placeholder="예: 점검 보상을 드립니다" value="${esc(K.form.sc_tx || '')}">
      <label>보상</label><select data-f="sc_k">${opt('', '없음', K.form.sc_k)}${opt('gold', '돈', K.form.sc_k)}${Object.entries(MATS).map(([k, x]) => opt(k, x.name, K.form.sc_k)).join('')}</select>
      <label>수량</label><input data-f="sc_n" type="number" min="1" value="${esc(K.form.sc_n || '')}"></div>
    <button class="sm pri" data-act="ad-sched">예약하기</button>
    ${L.map(x => `<div class="row" style="gap:6px;align-items:center"><span class="sp">${x.at <= Date.now() ? '✓' : '⏰'} ${when(x.at)} ${esc(x.text || '')}${x.gift ? ` <span class="gold">${esc(schedGiftText(x.gift))}</span>` : ''}</span><button class="sm" data-act="ad-sched-del" data-id="${esc(x.id)}">지우기</button></div>`).join('') || '<div class="dim2">예약이 없다.</div>'}
    <div class="dim2">그 시각이 지나면 접속한 사람에게 공지가 한 번 뜨고 보상을 받는다 (예약을 만들 때 이미 있던 상단만, 한 번씩).</div></div>`;
}
const schedGiftText = g => g.k === 'gold' ? won(g.n) : `${MATS[g.k]?.name || g.k} ${g.n}`;
async function schedAdd() {
  const at = Date.parse(K.form.sc_at || ''), text = (K.form.sc_tx || '').trim().slice(0, 200), k = K.form.sc_k || '', n = fnum('sc_n', 0);
  if (!Number.isFinite(at)) { toast('시각을 정하세요.'); return; }
  if (!text && !(k && n > 0)) { toast('공지나 보상 중 하나는 있어야 한다.'); return; }
  await K.run(async () => {
    const x = { id: 's' + Date.now().toString(36), at, text, ...(k && n > 0 ? { gift: { k, n } } : {}), made: Date.now() };
    await setWorld('sched', [...(W('sched') || []), x].slice(-20));
    await log(`예약 ${when(at)} ${text}${x.gift ? ` + ${schedGiftText(x.gift)}` : ''}`);
    for (const f of ['sc_at', 'sc_tx', 'sc_k', 'sc_n']) delete K.form[f];
    toast('예약했다.');
  });
}
async function schedDel(id) {
  await K.run(async () => { await setWorld('sched', (W('sched') || []).filter(x => x.id !== id)); await log('예약 지움'); });
}
const K_SCHED = 'cheonsang.schedSeen';
// 모두: 세상 문서를 읽을 때 때가 된 예약을 보여 주고 보상을 준다
function schedApply() {
  const S = K.ctx.getS(), now = Date.now();
  if (!S || S.owner !== K.user()?.uid) return;   // 내 상단을 연 뒤에 (보상과 공지를 함께)
  const due = (W('sched') || []).filter(x => x.at <= now && now - x.at < 30 * DAY);
  if (!due.length) return;
  const seen = new Set((ls.get(K_SCHED) || '').split(',').filter(Boolean)), got = new Set(S?.player?.schedGot || []);
  const show = [], gave = [];
  for (const x of due) {
    if (x.gift && !got.has(x.id) && (S.online?.since || 0) <= (x.made || x.at)) {   // 예약을 만들 때 이미 있던 상단만
      const P = S.player;
      if (x.gift.k === 'gold') P.gold += x.gift.n; else P.mats[x.gift.k] = (P.mats[x.gift.k] || 0) + x.gift.n;
      (P.schedGot ??= []).push(x.id); P.schedGot = P.schedGot.slice(-30);
      E.logAct(S, 'gift', `예약 보상 ${schedGiftText(x.gift)}`);
      gave.push(x);
    }
    if ((x.text || gave.includes(x)) && !seen.has(x.id)) { show.push(x); seen.add(x.id); }
  }
  if (gave.length) E.save(S);
  ls.set(K_SCHED, [...seen].slice(-40).join(','));
  if (show.length) setTimeout(() => modal(`<h3>운영 소식</h3>${show.map(x => `<div class="card">${x.text ? `<div style="white-space:pre-wrap">${esc(x.text)}</div>` : ''}${gave.includes(x) ? `<div class="gold">받음: ${esc(schedGiftText(x.gift))}</div>` : ''}<div class="dim2">${when(x.at)}</div></div>`).join('')}`).then(() => K.ctx.render()), 500);
}

// ---------- 소통: 점검 모드 ----------
const maint = () => { const m = W('maint'); return m?.on && (!m.until || m.until > Date.now()) ? m : null; };
export const maintOn = () => !!maint();
function maintCard() {
  const m = maint();
  return `<div class="card" style="display:grid;gap:6px"><b>점검 모드 ${m ? '<span class="warn-t">켜짐</span>' : ''}</b>
    ${m ? `<div>${esc(m.text || '')} <span class="dim2">${m.until ? `${when(m.until)}에 저절로 풀림` : '직접 끌 때까지'}</span></div><button class="sm pri" data-act="ad-maint" data-off="1">점검 끝내기</button>`
      : `<div class="admform"><label>안내</label><input data-f="mt_tx" maxlength="200" placeholder="예: 새 기능을 넣는 중입니다" value="${esc(K.form.mt_tx || '')}">
        <label>시간</label><select data-f="mt_h">${opt('1', '1시간', K.form.mt_h)}${opt('2', '2시간', K.form.mt_h)}${opt('4', '4시간', K.form.mt_h)}${opt('8', '8시간', K.form.mt_h)}${opt('0', '직접 끌 때까지', K.form.mt_h)}</select></div>
      <button class="sm warn" data-act="ad-maint">점검 시작</button>`}
    <div class="dim2">켜면 관리자 말고는 게임 전체가 막히고 점검 안내만 보인다. 이미 켜 둔 화면은 2분 안에 막힌다.</div></div>`;
}
async function maintSet(off) {
  if (!off) {
    const h = fnum('mt_h', 1), ok = await modal(`<h3>점검 시작</h3><p>관리자 말고는 모두 게임을 할 수 없게 된다.${h ? ` ${h}시간 뒤 저절로 풀린다.` : ''}</p>`, [{ label: '취소', value: false }, { label: '점검 시작', cls: 'warn', value: true }]);
    if (!ok) return;
    await K.run(async () => { await setWorld('maint', { on: true, text: (K.form.mt_tx || '').trim().slice(0, 200) || '점검 중입니다. 잠시 뒤 다시 들어와 주세요.', until: h ? Date.now() + h * 3600000 : null, at: Date.now() }); await log(`점검 시작${h ? ` ${h}시간` : ''}`); });
  } else await K.run(async () => { await setWorld('maint', null); await log('점검 끝'); });
}
let maintTimer = null;
function maintGate() {
  const m = maint(), block = m && !K.isAdmin();
  let el = document.getElementById('maint');
  if (!block) { if (el) { el.remove(); K.refresh?.(true).catch?.(() => {}); } clearInterval(maintTimer); maintTimer = null; return; }   // 점검이 풀리면 접속 표시·대화를 다시 켠다
  try { K.SO()?.stop?.(); } catch (e) { /* */ }   // 점검 화면에 막힌 동안은 「접속 중」으로 보이지 않게
  if (!el) { el = document.createElement('div'); el.id = 'maint'; document.body.appendChild(el); }
  el.innerHTML = `<div class="mt-box"><div class="mt-mark">修</div><h2>점검 중</h2><p style="white-space:pre-wrap">${esc(m.text || '')}</p><p class="dim2">${m.until ? `${when(m.until)}쯤 끝난다.` : '곧 끝난다.'} 이 화면은 저절로 풀린다.</p></div>`;
  maintTimer ??= setInterval(() => { K.loadWorld().then(() => onWorld()).catch(() => {}); }, 60000);
}
// 모두: 세상 문서를 읽은 뒤 (online.loadWorld)
export function onWorld() {
  try { maintGate(); } catch (e) { /* */ }
  if (!maint()) try { schedApply(); } catch (e) { /* */ }
}

// ---------- 관리 기록 ----------
function logCard() {
  const L = [...(W('admLog') || [])].reverse();
  return `<div class="card" style="display:grid;gap:4px"><b>내 관리 기록 (최근 100)</b>
    <div class="alog">${L.map(x => `<div class="row" style="gap:6px;align-items:center"><span class="sp"><small>${when(x.at)}</small> ${esc(x.what)}${x.name ? ` <span class="dim2">· ${esc(x.name)}</span>` : ''}${x.undone ? ' <span class="dim2">(되돌림)</span>' : ''}</span>${x.undo && !x.undone ? `<button class="sm" data-act="ad-undo" data-id="${esc(x.id)}">되돌리기</button>` : ''}</div>`).join('') || '<div class="dim2">아직 없다.</div>'}</div>
    <div class="dim2">되돌리기: 기록 고치기는 돈·재료·공적을 반대로 보내고, 운영 선물은 아직 받지 않은 것을 거둔다.</div></div>`;
}

// ---------- 관리 탭 그리기 ----------
export const ADMIN_SUBS = { status: '현황', people: '사람', content: '콘텐츠', talk: '소통' };
export function render(sub) {
  if (!K?.isAdmin()) return '<div class="empty">관리자만 볼 수 있다.</div>';
  const head = TEST ? '<div class="card dim2">시험판: 세상 문서·저장 문서의 시험 칸(t_)만 바꾼다. 운영 선물·내보내기·초기화·공지·시즌은 진짜 기록 보호를 위해 막혀 있다.</div>' : '';
  if (sub === 'people') return head + peopleHtml();
  if (sub === 'content') return head + K.adminHtml('content') + expCard() + mythCard() + econCard();
  if (sub === 'talk') { seen('inq', Math.max(0, ...K.members().map(m => m.inq?.at || 0))); }
  if (sub === 'talk') return head + inqCard() + K.adminHtml('talk') + `<div class="card" style="display:grid;gap:6px"><b>세상 대화 기록</b><div class="dim2">동료 탭의 세상 대화와 서버 소식을 모두 지운다. 한 줄씩 지우려면 대화 옆 ✕를 누른다.</div><button class="sm warn" data-act="on-adm-chatclear">세상 대화 모두 지우기</button></div>` + schedCard() + maintCard() + logCard();
  return head + statusHtml();
}
export async function handle(a, el) {
  if (!a.startsWith('ad-')) return false;
  if (a === 'ad-inq-new') { await inqNew(); return true; }
  if (!K?.isAdmin()) return true;
  const d = el.dataset;
  switch (a) {
    case 'ad-who': await who(d.uid); return true;
    case 'ad-log': await showLog(d.uid); break;
    case 'ad-arch': await archiveAll(); break;
    case 'ad-notice-old': await noticeOld(); break;
    case 'ad-reload-all': await reloadAll(); break;
    case 'ad-undo': await undo(d.id); break;
    case 'ad-x-n': await expDo('n'); break;
    case 'ad-x-skip': await expDo('skip'); break;
    case 'ad-x-fall': await expDo('fall'); break;
    case 'ad-x-rw': await expDo('rw'); break;
    case 'ad-first': await setFirst(d.k, !!d.clear); break;
    case 'ad-myth-give': await mythGive(); break;
    case 'ad-myth-take': await mythTake(); break;
    case 'ad-ord-x': await orderClose(d.uid); break;
    case 'ad-flag-x': await flagX(d.c, d.uid, !!d.clear); break;
    case 'ad-mk-reset': await mkReset(!!d.all); break;
    case 'ad-inq-load': inqCache = null; await loadInq(); break;
    case 'ad-inq-reply': await inqReply(d.uid, d.id); break;
    case 'ad-inq-seen': await inqSeen(d.uid, d.id); break;
    case 'ad-sched': await schedAdd(); break;
    case 'ad-sched-del': await schedDel(d.id); break;
    case 'ad-maint': await maintSet(!!d.off); break;
  }
  K.ctx.render();
  return true;
}
