// 공통 화면 도구: 모달, 바텀시트, 토스트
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
    w.hidden = false;
    m.querySelectorAll('.btns button').forEach(btn => btn.onclick = () => {
      w.hidden = true; m.innerHTML = '';
      res(buttons[+btn.dataset.i].value);
    });
  });
}

export function openSheet(html) { $('#sheet').innerHTML = html; $('#sheet-wrap').hidden = false; }
export function closeSheet() { $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; }
export const sheetOpen = () => !$('#sheet-wrap').hidden;
