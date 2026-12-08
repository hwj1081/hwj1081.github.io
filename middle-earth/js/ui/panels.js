import { REGIONS, ADJ, TERRAIN } from '../data/regions.js';
import { FACTIONS, factionInfo } from '../data/factions.js';
import { dateLabel, factionTotals, DIFFICULTY } from '../engine/state.js';
import { COMMANDS, blockReason, orderLabel } from '../engine/orders.js';
import { SPECIAL } from '../engine/special.js';
import { OFFICERS, SKILLS, RACE_ICON } from '../data/officers.js';
import { REL, relation, relInfo, chance, canAct, envoy, DIPLO_COST } from '../engine/diplomacy.js';
import { ringRisk, ringActive, joinCandidates, safePath, playerSide, eyeDiverted, MODES, BEARER, MAX_MEMBERS, DOOM } from '../engine/ring.js';

const $ = sel => document.querySelector(sel);
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 조사 자동 처리: "우글룩이(가)" → "우글룩이", "간달프을(를)" → "간달프를"
const JOSA = { '이(가)': ['이', '가'], '을(를)': ['을', '를'], '은(는)': ['은', '는'], '과(와)': ['과', '와'], '(으)로': ['으로', '로'] };
export function josa(text) {
  return String(text).replace(/([가-힣])(이\(가\)|을\(를\)|은\(는\)|과\(와\)|\(으\)로)/g, (_, ch, j) => {
    const jong = (ch.charCodeAt(0) - 0xac00) % 28;
    const [a, b] = JOSA[j];
    if (j === '(으)로') return ch + (jong === 0 || jong === 8 ? b : a); // 받침 없음 또는 ㄹ → 로
    return ch + (jong ? a : b);
  });
}

export { fmt, esc };

// 이번 달 명령도 위임도 없는 내 거점
export function pendingRegions(s) {
  return Object.keys(s.regions).filter(id => s.regions[id].owner === s.player && !s.orders[id] && !s.delegate?.[id]);
}

export function renderTopbar(s) {
  const f = FACTIONS[s.player], me = s.factions[s.player];
  const t = factionTotals(s, s.player);
  $('#tb-faction').innerHTML = `<span class="chip" style="background:${f.color}">${f.emblem}</span>${esc(f.name)}`;
  $('#tb-date').textContent = dateLabel(s);
  $('#tb-res').innerHTML =
    `<span>💰 ${fmt(me.gold)}</span><span>🌾 ${fmt(me.food)}</span><span>⚔️ ${fmt(t.troops)}</span><span>🏯 ${t.count}</span><span class="shadow-g ${s.shadow >= 75 ? 'hi' : s.shadow >= 50 ? 'mid' : ''}" title="사우론의 그림자">🌑 ${Math.round(s.shadow)}</span><button id="tb-next" title="명령을 기다리는 거점으로">📜 ${pendingRegions(s).length ? `${pendingRegions(s).length}곳 대기` : '완료'}</button>`;
}

function bar(label, v) {
  return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${Math.min(100, v)}%"></i></div><b>${v}</b></div>`;
}

const STATUS = { serving: '', free: '재야', captive: '포로', army: '출진 중', hidden: '숨음', dead: '사망', quest: '원정대', unborn: '미등장', away: '행방불명' };

// 장수 한 줄 요약
export function officerLine(s, id, opts = {}) {
  const d = OFFICERS[id], o = s.officers[id];
  const tag = o.status === 'serving' ? (s.factions[o.faction]?.leader === id ? '<em class="tag lead">군주</em>' : '')
    : `<em class="tag ${o.status}">${STATUS[o.status]}</em>`;
  const loy = o.status === 'serving' && o.faction === s.player && !d.fixed
    ? `<span class="loy ${o.loyalty < 40 ? 'low' : ''}">♥${o.loyalty}</span>` : '';
  return `<span class="on">${RACE_ICON[d.race] || '👤'} ${esc(d.name)}${tag}</span>
    <span class="os">통${d.lead} 무${d.war} 지${d.int} 매${d.cha}${loy}</span>
    ${d.skills.length && !opts.short ? `<span class="sk">${d.skills.join('·')}</span>` : ''}`;
}

function officersHtml(s, rid) {
  const ids = Object.keys(s.officers).filter(id => {
    const o = s.officers[id];
    return o.region === rid && ['serving', 'free', 'captive', 'army'].includes(o.status);
  });
  const order = { serving: 0, army: 1, free: 2, captive: 3 };
  ids.sort((a, b) => order[s.officers[a].status] - order[s.officers[b].status] || OFFICERS[b].lead - OFFICERS[a].lead);
  if (!ids.length) return '<p class="none">장수 없음</p>';
  return `<div class="olist">${ids.map(id => `<button data-off="${id}">${officerLine(s, id)}</button>`).join('')}</div>`;
}

// 장수 상세 창의 본문
export function officerDetailHtml(s, id) {
  const d = OFFICERS[id], o = s.officers[id];
  const f = o.faction ? factionInfo(o.faction) : null;
  const where = o.status === 'captive' ? `${esc(f.name)}에 억류 · ${esc(REGIONS[o.region].name)}`
    : f ? `${esc(f.name)} · ${esc(REGIONS[o.region].name)}` : `재야 · ${esc(REGIONS[o.region].name)}`;
  const age = d.born > 0 ? `${s.year - d.born}세${d.life && s.year - d.born >= d.life * 0.85 ? ' (노령)' : ''}` : '불멸';
  return `<p>${RACE_ICON[d.race] || '👤'} ${esc(d.race)} · ${age}<br>${where}</p>
    ${bar('통솔', d.lead)}${bar('무력', d.war)}${bar('지력', d.int)}${bar('매력', d.cha)}
    ${o.faction === s.player && o.status === 'serving' ? bar('충성', o.loyalty) : ''}
    ${d.skills.length ? `<h4>특기</h4><ul class="skills">${d.skills.map(k => `<li><b>${k}</b> ${esc(SKILLS[k])}</li>`).join('')}</ul>` : ''}
    ${d.fixed ? '<p class="note">이 장수는 주군을 결코 배신하지 않습니다.</p>' : ''}`;
}

function commandsHtml(s, id) {
  const o = s.orders[id];
  if (o) return `<div class="order"><span>이번 달 명령: <b>${esc(orderLabel(o))}</b></span><button data-cancel>취소</button></div>`;
  const side = FACTIONS[s.regions[id].owner].side;
  return `<div class="cmds">${Object.entries(COMMANDS).filter(([k, c]) => (!c.side || c.side === side) && (k !== 'special' || SPECIAL[s.regions[id].owner])).map(([k, c]) => {
    const why = blockReason(s, id, k);
    if (k === 'special') c = { ...c, ...SPECIAL[s.regions[id].owner] };
    const cost = c.gold ? `💰${c.gold}` : c.food ? `🌾${c.food}` : '';
    return `<button data-cmd="${k}" ${why ? `disabled title="${esc(why)}"` : ''}>
      <span class="ci">${c.icon}</span><span class="cn">${c.name}</span><span class="cc">${k === 'special' && why ? esc(why.replace(/개월 뒤에 다시 쓸 수 있습니다/, '개월 대기')) : cost}</span></button>`;
  }).join('')}</div>`;
}

export function renderSheet(s, id, h) {
  const sheet = $('#sheet');
  if (!id) { sheet.classList.remove('open'); return; }
  const R = REGIONS[id], st = s.regions[id], f = factionInfo(st.owner);
  const capital = FACTIONS[st.owner]?.capital === id;
  const tag = st.owner === s.player ? '<em class="tag mine">내 영토</em>'
    : FACTIONS[st.owner]?.side === FACTIONS[s.player].side ? '<em class="tag ally">같은 진영</em>'
    : st.owner === 'neutral' ? '<em class="tag">중립</em>' : '<em class="tag enemy">적 진영</em>';
  const keep = sheet.dataset.id === id ? sheet.scrollTop : 0;
  sheet.dataset.id = id;
  sheet.innerHTML = `
    <div class="grip"></div>
    <header>
      <h2>${capital ? '★ ' : ''}${esc(R.name)}</h2>
      <button class="x" aria-label="닫기">✕</button>
    </header>
    <p class="owner"><span class="chip" style="background:${f.color}">${f.emblem}</span>${esc(f.name)} ${tag}
      <span class="terrain">${TERRAIN[R.terrain].icon} ${TERRAIN[R.terrain].name}</span></p>
    <p class="troops">⚔️ 병력 <b>${fmt(st.troops)}</b> <span class="sub">훈련 ${st.train}</span></p>
    ${st.owner === s.player ? `<h3 class="cmdh">명령 <button class="mini deleg ${s.delegate?.[id] ? 'on' : ''}" data-deleg>🤖 위임 ${s.delegate?.[id] ? '켜짐' : '꺼짐'}</button></h3>
      ${s.delegate?.[id] && !s.orders[id] ? '<p class="note">명령을 내리지 않으면 턴 종료 때 AI가 내정 명령을 대신 정합니다.</p>' : ''}${commandsHtml(s, id)}` : ''}
    <h3>장수</h3>${officersHtml(s, id)}
    ${bar('농업', st.agri)}${bar('상업', st.comm)}${bar('성벽', st.wall)}${bar('민심', st.loyalty)}
    <h3>인접 거점</h3>
    <div class="adj">${ADJ[id].map(a => {
      const af = factionInfo(s.regions[a].owner);
      return `<button data-go="${a}"><i style="background:${af.color}"></i>${esc(REGIONS[a].name)}</button>`;
    }).join('')}</div>`;
  sheet.querySelector('.x').onclick = () => h.pick(null);
  sheet.querySelectorAll('[data-go]').forEach(b => b.onclick = () => h.pick(b.dataset.go, true));
  sheet.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => h.command(b.dataset.cmd));
  sheet.querySelector('[data-cancel]')?.addEventListener('click', h.cancel);
  sheet.querySelector('[data-deleg]')?.addEventListener('click', h.delegate);
  sheet.querySelectorAll('[data-off]').forEach(b => b.onclick = () => h.officer(b.dataset.off));
  sheet.classList.add('open');
  sheet.scrollTop = keep;
}

// 병력 수와 대상 거점을 고르는 창 (징병, 이동, 출진 공용)
// opt: { title, targets: [{id, html}] | null, max, min, step, officers: [id] | null, maxOfficers, preset: [id],
//        info(target, amount, officers) -> html, valid(amount, officers) -> bool, onConfirm(target, amount, officers) }
export function amountDialog(opt) {
  const m = $('#modal');
  const step = opt.step || 100;
  let target = opt.targets?.[0]?.id ?? null;
  const min = opt.min ?? step;
  let amount = Math.max(min, Math.floor(opt.max / 2 / step) * step);
  let picked = [...(opt.preset || [])];
  m.innerHTML = `<div class="box"><h2>${esc(opt.title)}</h2>
    ${opt.targets ? `<div class="tsel">${opt.targets.map(t => `<button data-t="${t.id}">${t.html}</button>`).join('')}</div>` : ''}
    ${opt.officers?.length ? `<h4>동행 장수 <small>(최대 ${opt.maxOfficers})</small></h4><div class="osel">${opt.officers.map(id =>
      `<button data-o="${id}">${officerLine(opt.state, id, { short: true })}</button>`).join('')}</div>` : ''}
    <label class="amt">병력 <b></b><input type="range" min="${min}" max="${opt.max}" step="${step}" value="${amount}"></label>
    <div class="quick"><button data-q=".25">1/4</button><button data-q=".5">1/2</button><button data-q="1">전부</button></div>
    <div class="info"></div>
    <div class="btns"><button class="primary" data-ok>명령</button><button data-no>취소</button></div></div>`;
  const range = m.querySelector('input'), out = m.querySelector('.amt b'), info = m.querySelector('.info');
  const update = () => {
    out.textContent = fmt(amount);
    m.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === target));
    m.querySelectorAll('[data-o]').forEach(b => b.classList.toggle('on', picked.includes(b.dataset.o)));
    m.querySelector('[data-ok]').disabled = opt.valid ? !opt.valid(amount, picked) : false;
    info.innerHTML = josa(opt.info(target, amount, picked));
  };
  range.oninput = () => { amount = +range.value; update(); };
  m.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    amount = Math.max(min, Math.floor(opt.max * b.dataset.q / step) * step);
    if (b.dataset.q === '1') amount = opt.max;
    range.value = amount; update();
  });
  m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { target = b.dataset.t; update(); });
  m.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const id = b.dataset.o;
    if (picked.includes(id)) picked = picked.filter(x => x !== id);
    else if (picked.length < (opt.maxOfficers ?? 99)) picked.push(id);
    update();
  });
  m.querySelector('[data-ok]').onclick = () => { m.classList.remove('open'); opt.onConfirm(target, amount, picked); };
  m.querySelector('[data-no]').onclick = () => m.classList.remove('open');
  update();
  m.classList.add('open');
}

export function showModal(title, html, buttons = [{ label: '확인' }]) {
  const m = $('#modal');
  m.innerHTML = `<div class="box"><h2>${esc(title)}</h2><div class="body">${josa(html)}</div><div class="btns"></div></div>`;
  const btns = m.querySelector('.btns');
  for (const b of buttons) {
    const e = document.createElement('button');
    e.textContent = b.label;
    if (b.primary) e.className = 'primary';
    e.onclick = () => { m.classList.remove('open'); b.onClick?.(); };
    btns.appendChild(e);
  }
  m.classList.add('open');
}

export function reportHtml(lines) {
  // 📖 로 시작하는 줄과 그 뒤 설명은 '역사의 순간'으로 강조한다
  let ev = false;
  return `<ul class="report">${lines.map(l => {
    if (l.startsWith('📖')) ev = true;
    else if (/^\p{Extended_Pictographic}/u.test(l)) ev = false;
    return `<li${ev ? ' class="ev"' : ''}>${esc(josa(l))}</li>`;
  }).join('')}</ul>`;
}

export function overviewHtml(s) {
  const rows = Object.entries(FACTIONS).map(([id, f]) => {
    const t = factionTotals(s, id);
    return { id, f, ...t };
  }).sort((a, b) => b.troops - a.troops);
  const rel = id => id === s.player ? '' : REL[relation(s, s.player, id)].icon;
  const row = r => `<tr class="${r.id === s.player ? 'me' : ''} ${r.count ? '' : 'dead'}">
      <td><span class="chip" style="background:${r.f.color}">${r.f.emblem}</span>${esc(r.f.name)} ${rel(r.id)}</td>
      <td>${r.count}</td><td>${fmt(r.troops)}</td></tr>`;
  const side = sd => rows.filter(r => r.f.side === sd).map(row).join('');
  return `<table class="ov"><thead><tr><th>세력</th><th>거점</th><th>병력</th></tr></thead>
    <tbody><tr class="sec"><td colspan="3">자유민족</td></tr>${side('free')}
    <tr class="sec"><td colspan="3">어둠의 세력</td></tr>${side('shadow')}</tbody></table>`;
}

export function renderFactionSelect(onPick) {
  const card = ([id, f]) => `
    <button class="fcard" data-f="${id}" style="--c:${f.color}">
      <span class="emb">${f.emblem}</span>
      <span class="fn">${esc(f.name)}</span>
      <span class="fl">${esc(f.leader)} · ${esc(f.race)}</span>
      <span class="fd">${esc(f.desc)}</span>
      ${SPECIAL[id] ? `<span class="fsp">${SPECIAL[id].icon} ${esc(SPECIAL[id].name)}: ${esc(SPECIAL[id].desc)}</span>` : ''}
      <span class="diff">난이도 ${'★'.repeat(f.difficulty)}${'☆'.repeat(5 - f.difficulty)}</span>
    </button>`;
  const list = Object.entries(FACTIONS);
  const modes = `<div class="modes">${Object.entries(MODES).map(([k, m]) =>
    `<button data-mode="${k}"><b>${m.name}</b><small>${m.desc}</small></button>`).join('')}</div>`;
  const diffs = `<div class="modes three">${Object.entries(DIFFICULTY).map(([k, d]) =>
    `<button data-diff="${k}"><b>${d.name}</b><small>${d.desc}</small></button>`).join('')}</div>`;
  $('#select-list').innerHTML = `<h3>승리 방식</h3>${modes}<h3>난이도</h3>${diffs}` +
    `<h3>자유민족</h3><div class="grid">${list.filter(([, f]) => f.side === 'free').map(card).join('')}</div>
     <h3>어둠의 세력</h3><div class="grid">${list.filter(([, f]) => f.side === 'shadow').map(card).join('')}</div>`;
  let mode = 'conquest';
  const markMode = () => $('#select-list').querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  $('#select-list').querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; markMode(); });
  markMode();
  let diff = 'normal';
  const markDiff = () => $('#select-list').querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('on', b.dataset.diff === diff));
  $('#select-list').querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { diff = b.dataset.diff; markDiff(); });
  markDiff();
  $('#select-list').querySelectorAll('[data-f]').forEach(b => b.onclick = () => onPick(b.dataset.f, mode, diff));
}

// 외교 화면
export function diplomacyHtml(s) {
  const me = s.player, who = envoy(s, me);
  const head = `<p class="dhead">사절: ${who ? esc(OFFICERS[who].name) + ` (매력 ${OFFICERS[who].cha})` : '없음'} · 비용 💰${DIPLO_COST}<br>
    ${canAct(s) ? '이번 달 사절을 보낼 수 있습니다.' : '<b>이번 달에는 이미 사절을 보냈습니다.</b>'}</p>`;
  const others = Object.entries(FACTIONS).filter(([id]) => id !== me && s.factions[id].alive);
  const row = ([id, f]) => {
    const rel = relation(s, me, id), ri = relInfo(s, me, id);
    const extra = rel === 'truce' ? ` (${ri.until - s.turn}개월 남음)` : '';
    const t = factionTotals(s, id);
    const btn = (action, label) => {
      const p = action === 'war' ? (rel === 'war' ? 0 : 1) : chance(s, me, id, action);
      if (!p) return '';
      const pct = action === 'war' ? '' : ` ${Math.round(p * 100)}%`;
      return `<button data-dip="${action}" data-f="${id}" ${canAct(s) ? '' : 'disabled'}>${label}${pct}</button>`;
    };
    return `<div class="drow"><div class="dname"><span class="chip" style="background:${f.color}">${f.emblem}</span>${esc(f.name)}
        <em class="rel ${rel}">${REL[rel].icon} ${REL[rel].name}${extra}</em><small>🏯${t.count} ⚔️${fmt(t.troops)}</small></div>
      <div class="dbtns">${btn('alliance', '동맹')}${btn('truce', '휴전')}${btn('aid', '원군')}${btn('war', '선전포고')}</div></div>`;
  };
  const side = sd => others.filter(([, f]) => f.side === sd).map(row).join('');
  return `${head}<h4>자유민족</h4>${side('free')}<h4>어둠의 세력</h4>${side('shadow')}`;
}

// 반지 원정대 창
const pct = p => `${Math.round(p * 100)}%`;
export function ringHtml(s) {
  const R = s.ring;
  const head = `<p class="dhead">🌑 사우론의 그림자 <b>${Math.round(s.shadow)}</b> / 100 · ${esc(MODES[s.mode].name)}<br>
    <small>${s.shadow > 50 ? `자유민족 사기 −${Math.round((s.shadow - 50) / 2.5)}%` : '그림자가 50을 넘으면 자유민족의 사기가 떨어집니다'}</small></p>`;
  if (!ringActive(s)) {
    return head + `<p>${R.status === 'destroyed' ? '🔥 절대반지는 운명의 산에서 파괴되었습니다.' : '💀 절대반지는 사우론의 손에 있습니다.'}</p>`;
  }
  if (playerSide(s) === 'shadow') {
    const seen = R.lastSeen ? `마지막 목격: <b>${esc(REGIONS[R.lastSeen.rid].name)}</b> (${s.turn - R.lastSeen.turn}개월 전)` : '아직 반지 운반자의 행방을 모릅니다.';
    return head + `<p>👁️ ${seen}</p><p class="note">장수가 있는 거점에서 <b>반지 수색</b> 명령을 내리면 주변 2걸음 안에서 원정대가 발각될 확률이 오릅니다.
      나즈굴이 수색하면 효과가 두 배입니다. 어둠의 땅에서 발각되면 붙잡을 수 있습니다.</p>`;
  }
  const here = R.region, plan = R.plan;
  const path = safePath(s, here);
  const auto = `<p><button data-auto class="mini deleg ${s.ringAuto ? 'on' : ''}">🤖 원정대 위임 ${s.ringAuto ? '켜짐' : '꺼짐'}</button>
    <small>${s.ringAuto ? ' AI가 매달 이동과 숨기를 정합니다.' : ' 켜면 AI가 원정대를 움직입니다.'}</small></p>`;
  const opt = (to, label, risk, on) => `<button data-ring="${to || ''}" data-hide="${to ? 0 : 1}" class="${on ? 'on' : ''}">${label}<small>발각 ${pct(risk)}</small></button>`;
  const moves = ADJ[here].map(n => {
    const f = factionInfo(s.regions[n].owner);
    const star = n === path[0] ? ' ⭐' : '';
    return opt(n, `<i style="background:${f.color}"></i>${esc(REGIONS[n].name)}${star}`, ringRisk(s, n), plan.to === n);
  }).join('');
  const members = R.members.map(id => `<li>${officerLine(s, id, { short: true })}${id === BEARER ? '<em class="tag lead">운반자</em>'
    : `<button data-leave="${id}" class="mini">이탈</button>`}</li>`).join('');
  const cands = joinCandidates(s).map(id => `<li>${officerLine(s, id, { short: true })}<button data-join="${id}" class="mini">합류</button></li>`).join('');
  return head + `<p>💍 원정대 위치: <b>${esc(REGIONS[here].name)}</b> · 이곳 발각 ${pct(ringRisk(s, here))}
      (숨으면 ${pct(ringRisk(s, here, true))})<br>운명의 산까지 ${path.length}걸음 (⭐ 추천 경로)
      ${R.climb ? '<br>🌋 <b>등정 중! 한 달만 더 버티면 반지를 파괴합니다</b>' : ''}
      ${eyeDiverted(s) ? '<br>⚔️ 이번 달 사우론의 눈이 전장으로 돌아가 있습니다' : ''}</p>
    ${auto}<h4>이번 달 계획</h4><div class="rplan${s.ringAuto ? ' off' : ''}">${opt(null, '🌿 머물며 숨기', ringRisk(s, here, true), !plan.to && plan.hide)}${moves}</div>
    <p class="note">어둠의 땅은 주둔 병력이 많을수록 위험합니다. 운명의 산에서는 사우론의 눈 때문에 발각률이 크게 오르지만,
      같은 달에 자유민족이 모르도르를 공격하면 눈이 전장으로 돌아갑니다.</p>
    <h4>원정대 (${R.members.length}/${MAX_MEMBERS})</h4><ul class="olist2 ring-m">${members}</ul>
    ${cands ? `<h4>합류할 수 있는 장수</h4><ul class="olist2 ring-m">${cands}</ul>` : ''}`;
}

export function endingHtml(s) {
  const e = s.ended, won = e.winner === playerSide(s);
  const t = factionTotals(s, s.player);
  return `<p class="ending ${won ? 'win' : 'lose'}">${won ? '🌅 승리' : '🌑 패배'}</p>
    <p>${esc(e.reason)}</p>
    <p>제3시대 ${e.year}년 ${e.month}월 · ${e.turn - 1}개월의 여정<br>${esc(FACTIONS[s.player].name)}: 거점 ${t.count} · 병력 ${fmt(t.troops)}</p>`;
}

// 도움말
export function helpHtml() {
  const sec = (t, items) => `<h4>${t}</h4><ul class="help">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
  return sec('기본', [
      '한 턴은 한 달입니다. 내 거점마다 한 달에 명령 하나를 내리고 <b>턴 종료</b>를 누릅니다.',
      '위쪽 <b>📜 N곳 대기</b>를 누르면 아직 명령이 없는 거점으로 차례로 이동합니다.',
      '거점 창의 <b>🤖 위임</b>을 켜면, 명령을 내리지 않은 달에 AI가 내정을 대신 맡습니다. 메뉴에서 한꺼번에 켤 수 있습니다.',
      '비용과 병력은 명령할 때 빠지고, 취소하면 돌려받습니다. 게임은 매 턴 자동 저장됩니다.' ])
    + sec('경제', [
      '금은 매달 상업 × 민심에 비례해 들어옵니다. 군량은 9월 말 수확 때 농업 × 민심만큼 들어옵니다.',
      '병사는 매달 군량을 먹습니다. 군량이 바닥나면 병사가 흩어집니다.',
      '민심이 낮으면 수입이 줄어듭니다. 구휼로 올리세요.' ])
    + sec('전투', [
      '출진은 인접 거점만 공격할 수 있고, 자동으로 3합을 겨룹니다. 병력, 훈련, 지형, 성벽, 장수가 승패를 가릅니다.',
      '장수의 통솔은 병사의 질, 무력은 타격, 지력은 계략을 올립니다. 특기(기마, 궁술, 산악, 숲, 축성 등)도 효과가 있습니다.',
      '양쪽에 장수가 있으면 <b>일기토</b>가 벌어질 수 있습니다. 이긴 쪽의 사기가 오르고, 진 장수는 전사할 수 있습니다.',
      '공격 측 병력이 2.5배 이상이면 상대가 무너집니다.',
      '턴 종료 뒤 내가 관련된 전투는 짧은 연출로 보여 줍니다. 메뉴의 ⚔️ 전투 연출에서 끌 수 있습니다.',
      '보고서를 닫으면 주인이 바뀐 거점이 지도에서 깜빡입니다: 금색은 얻은 곳, 붉은색은 잃은 곳, 파란 점선은 역사의 순간이 일어난 곳.' ])
    + sec('장수', [
      '재야 장수(👤)와 포로는 같은 거점에서 등용할 수 있습니다. 매력이 높을수록 잘 됩니다. 등용 때 지력으로 <b>설전</b>을 벌입니다.',
      '충성(♥)이 40 아래로 떨어지면 떠나거나 배신할 수 있습니다. 포상으로 올리세요.',
      '장수는 나이가 들면 세상을 떠나고, 후계자가 등장합니다. 군주가 죽으면 다른 장수가 뒤를 잇습니다.' ])
    + sec('고유 명령', [
      '세력마다 ⭐ 고유 명령이 하나 있습니다(예: 로한 🐎 로히림 소집, 로리엔 🪞 갈라드리엘의 거울, 모르도르 👁️ 어둠의 군세).',
      '한 번 쓰면 몇 달 동안 그 세력 전체에서 다시 쓸 수 없습니다. 명령 버튼에 남은 기간이 나옵니다.' ])
    + sec('외교', [
      '한 달에 한 번 사절을 보냅니다. 같은 진영과는 동맹, 적과는 휴전을 맺을 수 있습니다. 동맹은 원군을 보내 줍니다.',
      '맹약을 깨면 장수들의 충성이 떨어집니다.' ])
    + sec('절대반지', [
      '자유민족은 💍 버튼으로 원정대를 움직여 운명의 산에서 반지를 파괴합니다. 원정대 위임을 켜면 AI가 움직입니다.',
      '어둠의 세력은 <b>반지 수색</b> 명령으로 원정대를 찾습니다. 나즈굴이 수색하면 효과가 두 배입니다.',
      '사우론의 그림자(🌑)가 50을 넘으면 자유민족의 사기가 떨어집니다.',
      '원작의 큰 사건들이 조건이 맞으면 📖 <b>역사의 순간</b>으로 일어납니다.' ]);
}

// ─── 세력 추이 그래프 ──────────────────────────────────────────
// 세 줄: 자유민족·어둠의 세력·내 세력. 색은 검증된 범주 팔레트 1~3번(양피지 배경, 선 끝 이름표로 대비 보완).
const TREND = [
  { k: 'free', name: '자유민족', color: '#257de0' },
  { k: 'shadow', name: '어둠의 세력', color: '#f47230' },
  { k: 'me', name: '내 세력', color: '#00b894' },
];
export function trendHtml(s) {
  const H = s.history || [];
  if (H.length < 2) return '<p>한 달 이상 지나야 추이를 볼 수 있습니다.</p>';
  const W = 340, Ht = 190, L = 26, R = 96, T = 12, B = 24;
  const max = Math.max(10, ...H.map(p => Math.max(p.free, p.shadow, p.me)));
  const yMax = Math.ceil(max / 10) * 10;
  const x = i => L + (W - L - R) * i / (H.length - 1);
  const y = v => T + (Ht - T - B) * (1 - v / yMax);
  const grid = [0, yMax / 2, yMax].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="tg"/><text x="${L - 4}" y="${y(v) + 4}" class="ty">${v}</text>`).join('');
  // x축: 연도 눈금 (최대 5개)
  const years = H.map((p, i) => ({ i, p })).filter(({ p }, i) => i === 0 || p.m === 1);
  const stepY = Math.max(1, Math.ceil(years.length / 5));
  const xt = years.filter((_, j) => j % stepY === 0).map(({ i, p }) => `<text x="${x(i)}" y="${Ht - 6}" class="tx">${p.y}</text>`).join('');
  // 선 끝 이름표: 겹치지 않게 세로로 벌린다
  const ends = TREND.map(t => ({ ...t, v: H[H.length - 1][t.k], ly: y(H[H.length - 1][t.k]) })).sort((a, b) => a.ly - b.ly);
  for (let i = 1; i < ends.length; i++) ends[i].ly = Math.max(ends[i].ly, ends[i - 1].ly + 13);
  const lines = TREND.map(t => `<polyline fill="none" stroke="${t.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"
    points="${H.map((p, i) => `${x(i).toFixed(1)},${y(p[t.k]).toFixed(1)}`).join(' ')}"/>`).join('');
  const labels = ends.map(e => `<circle cx="${W - R + 6}" cy="${e.ly - 4}" r="4" fill="${e.color}"/><text x="${W - R + 13}" y="${e.ly}" class="tl">${e.name} ${e.v}</text>`).join('');
  // 표: 매년 1월(과 마지막 달)
  const rows = H.filter((p, i) => i === H.length - 1 || p.m === 1 || i === 0);
  const table = `<details class="ttable"><summary>표로 보기</summary><table><tr><th>시점</th><th>자유민족</th><th>어둠</th><th>내 세력</th></tr>
    ${rows.map(p => `<tr><td>${p.y}.${p.m}</td><td>${p.free}</td><td>${p.shadow}</td><td>${p.me} <small>(${fmt(p.meT)}명)</small></td></tr>`).join('')}</table></details>`;
  return `<p class="note">거점 수 (전체 ${Object.keys(s.regions).length}곳). 그래프를 누르거나 끌면 그 달의 수치가 보입니다.</p>
    <div class="trend"><svg viewBox="0 0 ${W} ${Ht}" data-n="${H.length}" data-l="${L}" data-r="${R}" data-w="${W}">${grid}${xt}${lines}${labels}
      <line class="tcross" y1="${T}" y2="${Ht - B}" x1="-10" x2="-10"/></svg><div class="ttip" hidden></div></div>${table}`;
}
// 그래프 위 손가락/마우스 위치의 달 수치를 보여준다
export function bindTrend(s) {
  const svg = document.querySelector('#modal .trend svg');
  if (!svg) return;
  const H = s.history, tip = document.querySelector('#modal .ttip'), cross = svg.querySelector('.tcross');
  const { n, l, r, w } = Object.fromEntries(Object.entries(svg.dataset).map(([k, v]) => [k, +v]));
  const at = ev => {
    const b = svg.getBoundingClientRect();
    const vx = (ev.clientX - b.left) / b.width * w;
    const i = Math.max(0, Math.min(n - 1, Math.round((vx - l) / (w - l - r) * (n - 1))));
    const p = H[i], cx = l + (w - l - r) * i / (n - 1);
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx);
    tip.hidden = false;
    tip.innerHTML = `<b>${p.y}년 ${p.m}월</b><br>${TREND.map(t => `<i style="background:${t.color}"></i>${t.name} ${p[t.k]}곳`).join('<br>')}`;
    const px = cx / w * b.width; // 십자선 반대편에 띄워 선을 가리지 않게
    tip.style.left = `${px < b.width / 2 ? Math.min(b.width - 130, px + 10) : Math.max(0, px - 140)}px`;
  };
  svg.addEventListener('pointerdown', at);
  svg.addEventListener('pointermove', ev => (ev.buttons || ev.pointerType === 'mouse') && at(ev));
  svg.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('x1', -10); cross.setAttribute('x2', -10); });
}

// ─── 첫 3턴 안내 ───────────────────────────────────────────────
export function tipText(s, selected) {
  if (!s.tips || s.turn > 3) return null;
  const mine = Object.keys(s.regions).filter(id => s.regions[id].owner === s.player);
  const ordered = mine.filter(id => s.orders[id]).length;
  const pending = pendingRegions(s).length;
  const free = FACTIONS[s.player].side === 'free';
  if (s.turn === 1 && !ordered && !selected) return '내 거점을 눌러 보세요. 거점마다 한 달에 명령 하나를 내립니다.';
  if (selected && s.regions[selected].owner === s.player && !s.orders[selected])
    return '농업·상업 개발로 수입을 늘리고, 징병·훈련으로 군대를 키우세요. 출진은 이웃 거점만 칠 수 있습니다.';
  if (pending && ordered) return '위쪽 📜 대기를 누르면 명령이 없는 다음 거점으로 갑니다. 🤖 위임을 켜면 AI가 내정을 맡습니다.';
  if (!pending) return '준비가 끝났으면 턴 종료를 누르세요. 한 달이 지나고 보고서가 나옵니다.';
  if (s.turn >= 2) return free ? '💍 버튼에서 반지 원정대를 움직입니다. 9월쯤 출발해 깊은골에서 동료를 모으세요.'
    : '나즈굴이 있는 거점에서 🔎 반지 수색을 명령하면 원정대를 찾기 쉬워집니다.';
  return '거점을 눌러 명령을 내리세요.';
}
