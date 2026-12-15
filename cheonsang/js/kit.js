// 공통 화면 도구: 모달, 바텀시트, 토스트
import { ghostOut } from './visual.js';
export const $ = sel => document.querySelector(sel);
export const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const won = n => `${Math.round(n).toLocaleString()}냥`;

export function toast(text, ms = 2600) {
  const t = document.createElement('div');
  t.textContent = text;
  const box = $('#toast');
  while (box.children.length >= 3) box.firstChild.remove();   // 한 번에 셋까지만
  box.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

// 모달. buttons: [{label, cls, value}] → 누른 버튼의 value로 resolve
export function modal(html, buttons = [{ label: '확인', cls: 'pri', value: true }]) {
  return new Promise(res => {
    const w = $('#modal-wrap'), m = $('#modal');
    m.innerHTML = html + `<div class="btns">${buttons.map((b, i) => `<button class="${b.cls || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div>`;
    w.hidden = false; m._btns = buttons;
    m.querySelectorAll('.btns button').forEach(btn => btn.onclick = () => {
      ghostOut(m, 'g-modal');
      w.hidden = true; m.innerHTML = '';
      res(buttons[+btn.dataset.i].value);
    });
  });
}

export function openSheet(html) { $('#sheet').innerHTML = html; $('#sheet-wrap').hidden = false; }
export function closeSheet() { if (!$('#sheet-wrap').hidden) ghostOut($('#sheet'), 'g-sheet'); $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; }
export const sheetOpen = () => !$('#sheet-wrap').hidden;
// 뒤로 가기(휴대폰 뒤로 버튼·Esc): 창이 떠 있으면 닫는다. 닫았으면 true (v0.22)
// 창은 「취소·닫기」에 해당하는 단추(값이 false·null)를 누른 것으로, 단추가 하나면 그것을 누른다
export function backPress() {
  const w = $('#modal-wrap'), m = $('#modal');
  if (w && !w.hidden) {
    const bs = [...m.querySelectorAll('.btns button')], vals = m._btns || [];
    const i = vals.findIndex(b => b.value === false || b.value == null || b.value === 'cancel');
    const btn = i >= 0 ? bs[i] : bs.length === 1 ? bs[0] : null;
    if (btn) btn.click();
    return true;
  }
  if (sheetOpen()) { closeSheet(); return true; }
  return false;
}

// 2026-12-15 저절로 뜨는 창·연출은 차례로: 창·얻음 연출·큰 연출·전투가 끝난 뒤 하나씩 띄운다
export const uiBusy = () => !!document.querySelector('#modal-wrap:not([hidden]), .gainfx, .lvrays, .rankseal, #battle:not([hidden])');
const freeQ = []; let freeRun = false;
function freePump() {
  if (!freeQ.length) { freeRun = false; return; }
  if (uiBusy()) { setTimeout(freePump, 300); return; }
  const f = freeQ.shift(); try { f(); } catch (e) { console.error(e); }
  setTimeout(freePump, 450);
}
export function whenFree(fn, wait = 350) { freeQ.push(fn); if (!freeRun) { freeRun = true; setTimeout(freePump, wait); } }
export const modalFree = (html, buttons) => new Promise(res => whenFree(() => modal(html, buttons).then(res)));
