// 앱으로 쓰기: 서비스 워커, 설치, 새 버전 알림, 저장 내보내기·가져오기, 그림 받아 두기, 오류 안내
import { h, modal, toast } from './ui/dom.js';
import { load, SAVE_VERSION } from './engine/state.js';

let installEvt = null;
const listeners = new Set();
const changed = () => listeners.forEach(f => f());
export const onInstallChange = f => { listeners.add(f); return () => listeners.delete(f); };

export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canInstall = () => !standalone() && (!!installEvt || ios());

export function initPwa() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; changed(); });
  addEventListener('appinstalled', () => { installEvt = null; changed(); toast('홈 화면에 설치했습니다.'); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'activated' && had) updateNote();
        });
      });
    }).catch(() => {});
  }
  // 오류가 나도 게임이 멈춘 것처럼 보이지 않게 알린다 (같은 오류는 한 번만)
  const seen = new Set();
  const report = msg => {
    const k = String(msg).slice(0, 80);
    if (seen.has(k)) return;
    seen.add(k);
    console.error(msg);
    toast('문제가 생겼습니다. 저장은 매 턴 되어 있으니 표지로 나갔다 다시 들어오십시오.', 4000);
  };
  addEventListener('error', e => { if (e.message) report(e.message); });
  addEventListener('unhandledrejection', e => report(e.reason?.message || e.reason));
}

function updateNote() {
  const close = modal(h('div', { class: 'menu' },
    h('h2', {}, '새 버전'),
    h('p', {}, '게임이 새 버전으로 바뀌었습니다. 다시 열면 적용됩니다. 진행은 매 턴 저장되어 있습니다.'),
    h('div', { class: 'row2' },
      h('button', { class: 'btn ghost', onclick: () => close() }, '나중에'),
      h('button', { class: 'btn gold', onclick: () => location.reload() }, '지금 다시 열기'))));
}

export async function install() {
  if (installEvt) {
    installEvt.prompt();
    const r = await installEvt.userChoice.catch(() => null);
    if (r?.outcome === 'accepted') installEvt = null;
    changed();
    return;
  }
  modal(h('div', { class: 'menu install-help' },
    h('h2', {}, '홈 화면에 추가'),
    h('ol', {},
      h('li', {}, 'Safari 아래쪽의 공유 버튼(네모에서 화살표가 나오는 모양)을 누릅니다.'),
      h('li', {}, '"홈 화면에 추가"를 고릅니다.'),
      h('li', {}, '홈 화면의 "제3시대" 아이콘으로 열면 전체 화면으로, 인터넷 없이도 할 수 있습니다.')),
    h('p', { class: 'note' }, '다른 브라우저에서는 메뉴의 "앱 설치" 또는 "홈 화면에 추가"를 쓰십시오.')));
}

// 저장 내보내기: 파일로 내려받는다 (기기를 바꾸거나 따로 남겨 둘 때)
export function exportSave(st) {
  const name = `third-age-${st.player}-${st.date.y}-${String(st.date.m).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify(st)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], title: name }).catch(() => {});
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('저장 파일을 내려받았습니다.');
}

// 저장 가져오기: 파일을 골라 읽는다. 옛 버전도 바꿔 읽는다
export function importSave(onLoad) {
  const inp = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
  document.body.append(inp);
  inp.addEventListener('change', async () => {
    const f = inp.files?.[0];
    inp.remove();
    if (!f) return;
    const text = await f.text();
    let raw = null;
    try { raw = JSON.parse(text); } catch { /* 아래에서 알림 */ }
    if (raw?.version > SAVE_VERSION) return toast('더 새 버전의 저장입니다. 게임을 새로 고친 뒤 다시 해 보십시오.', 3000);
    const s = raw && load('x', { getItem: () => text });
    if (!s) return toast('제3시대 연대기의 저장 파일이 아닙니다.', 2600);
    onLoad(s);
  });
  inp.click();
}

// 그림 미리 받기: 그림 목록을 모두 받아 캐시에 둔다 (오프라인용)
export async function cacheArt(urls, onProgress) {
  let done = 0, fail = 0;
  const q = [...urls];
  const worker = async () => {
    while (q.length) {
      const u = q.shift();
      try { const r = await fetch(u); if (!r.ok) fail++; } catch { fail++; }
      onProgress?.(++done, urls.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { done, fail };
}
