import { REGIONS, ADJ, TERRAIN } from '../data/regions.js';
import { FACTIONS, factionInfo } from '../data/factions.js';
import { dateLabel, factionTotals } from '../engine/state.js';

const $ = sel => document.querySelector(sel);
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderTopbar(s) {
  const f = FACTIONS[s.player], me = s.factions[s.player];
  const t = factionTotals(s, s.player);
  $('#tb-faction').innerHTML = `<span class="chip" style="background:${f.color}">${f.emblem}</span>${esc(f.name)}`;
  $('#tb-date').textContent = dateLabel(s);
  $('#tb-res').innerHTML =
    `<span>💰 ${fmt(me.gold)}</span><span>🌾 ${fmt(me.food)}</span><span>⚔️ ${fmt(t.troops)}</span><span>🏯 ${t.count}</span>`;
}

function bar(label, v) {
  return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${Math.min(100, v)}%"></i></div><b>${v}</b></div>`;
}

export function renderSheet(s, id, onPick) {
  const sheet = $('#sheet');
  if (!id) { sheet.classList.remove('open'); return; }
  const R = REGIONS[id], st = s.regions[id], f = factionInfo(st.owner);
  const capital = FACTIONS[st.owner]?.capital === id;
  const tag = st.owner === s.player ? '<em class="tag mine">내 영토</em>'
    : FACTIONS[st.owner]?.side === FACTIONS[s.player].side ? '<em class="tag ally">같은 진영</em>'
    : st.owner === 'neutral' ? '<em class="tag">중립</em>' : '<em class="tag enemy">적 진영</em>';
  sheet.innerHTML = `
    <div class="grip"></div>
    <header>
      <h2>${capital ? '★ ' : ''}${esc(R.name)}</h2>
      <button class="x" aria-label="닫기">✕</button>
    </header>
    <p class="owner"><span class="chip" style="background:${f.color}">${f.emblem}</span>${esc(f.name)} ${tag}
      <span class="terrain">${TERRAIN[R.terrain].icon} ${TERRAIN[R.terrain].name}</span></p>
    <p class="troops">⚔️ 병력 <b>${fmt(st.troops)}</b></p>
    ${bar('농업', st.agri)}${bar('상업', st.comm)}${bar('성벽', st.wall)}${bar('민심', st.loyalty)}
    <h3>인접 거점</h3>
    <div class="adj">${ADJ[id].map(a => {
      const af = factionInfo(s.regions[a].owner);
      return `<button data-go="${a}"><i style="background:${af.color}"></i>${esc(REGIONS[a].name)}</button>`;
    }).join('')}</div>`;
  sheet.querySelector('.x').onclick = () => onPick(null);
  sheet.querySelectorAll('[data-go]').forEach(b => b.onclick = () => onPick(b.dataset.go, true));
  sheet.classList.add('open');
}

export function showModal(title, html, buttons = [{ label: '확인' }]) {
  const m = $('#modal');
  m.innerHTML = `<div class="box"><h2>${esc(title)}</h2><div class="body">${html}</div><div class="btns"></div></div>`;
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
  return `<ul class="report">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
}

export function overviewHtml(s) {
  const rows = Object.entries(FACTIONS).map(([id, f]) => {
    const t = factionTotals(s, id);
    return { id, f, ...t };
  }).sort((a, b) => b.troops - a.troops);
  const row = r => `<tr class="${r.id === s.player ? 'me' : ''} ${r.count ? '' : 'dead'}">
      <td><span class="chip" style="background:${r.f.color}">${r.f.emblem}</span>${esc(r.f.name)}</td>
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
      <span class="diff">난이도 ${'★'.repeat(f.difficulty)}${'☆'.repeat(5 - f.difficulty)}</span>
    </button>`;
  const list = Object.entries(FACTIONS);
  $('#select-list').innerHTML =
    `<h3>자유민족</h3><div class="grid">${list.filter(([, f]) => f.side === 'free').map(card).join('')}</div>
     <h3>어둠의 세력</h3><div class="grid">${list.filter(([, f]) => f.side === 'shadow').map(card).join('')}</div>`;
  $('#select-list').querySelectorAll('[data-f]').forEach(b => b.onclick = () => onPick(b.dataset.f));
}
