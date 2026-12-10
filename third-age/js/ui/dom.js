import { buzz } from '../fx.js';
// 작은 DOM 도우미
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const fmt = n => Math.round(n).toLocaleString('ko-KR');

// 아이콘 (이모지 대신 작은 SVG)
const ICONS = {
  crown: '<path d="M4 17l-1-9 5 4 4-7 4 7 5-4-1 9z" fill="#e3c46a" stroke="#7a5a12" stroke-width="1.4" stroke-linejoin="round"/><path d="M4 19.5h16" stroke="#e3c46a" stroke-width="2"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="#e3c46a" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="#e3c46a" stroke-width="1.4"/>',
  gold: '<circle cx="12" cy="12" r="8" fill="#d9ad45" stroke="#7a5a12" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="#7a5a12" stroke-width="1.5"/>',
  food: '<path d="M12 21V8" stroke="#d9c06a" stroke-width="2"/><g fill="#d9c06a"><ellipse cx="9" cy="9" rx="2.4" ry="4" transform="rotate(-30 9 9)"/><ellipse cx="15" cy="9" rx="2.4" ry="4" transform="rotate(30 15 9)"/><ellipse cx="9" cy="14" rx="2.4" ry="4" transform="rotate(-30 9 14)"/><ellipse cx="15" cy="14" rx="2.4" ry="4" transform="rotate(30 15 14)"/><ellipse cx="12" cy="5" rx="2" ry="3.5"/></g>',
  troops: '<path d="M5 19L17 5M15 5h3v3" stroke="#d8d2c4" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M19 19L7 5M9 5H6v3" stroke="#d8d2c4" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  morale: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#c8513d"/>',
  city: '<path d="M4 20V11l3-2v-3h2v2l3-3 3 3V6h2v3l3 2v9z" fill="#d8d2c4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="#e9d9b0" stroke-width="2" stroke-linecap="round"/>',
  diplo: '<path d="M6 4h10l2 2v14H6z" fill="none" stroke="#e9d9b0" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 9h6M9 12h6M9 15h4" stroke="#e9d9b0" stroke-width="1.5" stroke-linecap="round"/><circle cx="16" cy="17" r="2.6" fill="#b3402a"/>',
  people: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="#e9d9b0" stroke-width="1.7"/><path d="M3 20c0-4 2.7-6 6-6s6 2 6 6" fill="none" stroke="#e9d9b0" stroke-width="1.7"/><circle cx="17" cy="9" r="2.5" fill="none" stroke="#c4b08a" stroke-width="1.5"/><path d="M16 14c3 0 5 2 5 5" fill="none" stroke="#c4b08a" stroke-width="1.5"/>',
  orders: '<path d="M6 3h9l3 3v15H6z" fill="none" stroke="#e9d9b0" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 10l2 2 4-4M9 16h6" stroke="#e3c46a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="#e3c46a"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#f0d27a"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="#e9d9b0" stroke-width="2.4" stroke-linecap="round"/>',
  inf: '<path d="M12 3l6 3v5c0 5-3 8-6 10-3-2-6-5-6-10V6z" fill="#c9c2b2"/>',
  cav: '<path d="M6 20l2-6-3-3 4-6 3 2 6-2-1 5 3 3-3 2-3-1-2 6z" fill="#c9c2b2"/>',
  arc: '<path d="M7 3c8 4 8 14 0 18" stroke="#c9c2b2" stroke-width="2" fill="none"/><path d="M7 3v18M4 12h15M16 9l3 3-3 3" stroke="#c9c2b2" stroke-width="1.6" fill="none"/>',
  sie: '<path d="M4 18h16M7 18l3-9 9-4M10 9l-3 9" stroke="#c9c2b2" stroke-width="2" fill="none"/><circle cx="8" cy="19" r="2" fill="#c9c2b2"/><circle cx="17" cy="19" r="2" fill="#c9c2b2"/>',
  spc: '<path d="M12 2l2.6 6.6L21 9l-5 4.4L17.5 21 12 17l-5.5 4L8 13.4 3 9l6.4-.4z" fill="#c9c2b2"/>',
};
export function icon(name, size = 18) {
  const s = h('span', { class: 'ic', style: { width: size + 'px', height: size + 'px' } });
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return s;
}

// 모달 (가운데 띄우는 창)
// 휴대폰의 "뒤로" 버튼: 열린 창을 위에서부터 닫는다. 창이 없으면 두 번 눌러야 나간다.
// 기록에는 지킴이 항목 하나만 두고, 뒤로 가기가 오면 다시 채운다.
const backStack = [];
let lastBack = 0, leaving = false;
if (typeof history !== 'undefined' && typeof addEventListener !== 'undefined') {
  history.replaceState({ ta: 'base' }, '');
  history.pushState({ ta: 'guard' }, '');
  addEventListener('popstate', () => {
    if (leaving) return;
    const top = backStack.pop();
    if (top) { history.pushState({ ta: 'guard' }, ''); top(); return; }
    if (Date.now() - lastBack < 2000) { leaving = true; history.back(); return; }
    lastBack = Date.now();
    history.pushState({ ta: 'guard' }, '');
    toast('한 번 더 누르면 게임을 나갑니다.');
  });
}
// fn: 뒤로 버튼으로 닫을 때 부를 함수. 돌려주는 함수를 부르면 목록에서 빠진다
export function onBack(fn) {
  backStack.push(fn);
  return () => { const i = backStack.lastIndexOf(fn); if (i >= 0) backStack.splice(i, 1); };
}

export function modal(content, { onClose, cls = '' } = {}) {
  const back = h('div', { class: 'modal-back' });
  const box = h('div', { class: 'modal ' + cls }, content);
  back.append(box);
  let done = false;
  const close = () => {
    if (done) return;
    done = true; release();
    back.classList.add('out'); setTimeout(() => back.remove(), 180); onClose?.();
  };
  const release = onBack(close);
  back.addEventListener('click', e => { if (e.target === back) close(); });
  swipeClose(box, close);
  document.body.append(back);
  return close;
}

// 창을 아래로 끌어내리면 닫힌다 (맨 위까지 스크롤된 상태에서만)
export function swipeClose(el, close) {
  let y0 = null, dy = 0, scroller = null;
  el.addEventListener('touchstart', e => {
    scroller = e.target.closest('[data-scroll], .modal, .sheet-body, .plan');
    if (scroller && scroller.scrollTop > 0) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { el.style.transform = `translateY(${dy * 0.6}px)`; el.style.transition = 'none'; }
  }, { passive: true });
  el.addEventListener('touchend', () => {
    if (y0 == null) return;
    el.style.transition = ''; el.style.transform = '';
    if (dy > 110) close();
    y0 = null;
  });
}

export function toast(text, ms = 1800) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = h('div', { class: 'toast' }, text);
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 300);
}

// replaceChildren인데 null·false는 건너뛴다
export const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));

// 단추를 누를 때 아주 짧은 진동 (안드로이드)
if (typeof document !== 'undefined') document.addEventListener('pointerdown', e => { if (e.target.closest?.('.btn,.chip,.tabs button,.map-tools button')) buzz(6); }, { capture: true, passive: true });
