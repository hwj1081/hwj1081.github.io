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
