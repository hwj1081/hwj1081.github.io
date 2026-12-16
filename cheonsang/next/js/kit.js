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

// 2026-12-16 수량 고르기 창 (창고 맡기기·꺼내기, 군수 납품). 고른 수를 돌려주고, 취소면 0. 하나뿐이면 묻지 않는다
export async function askQty(title, max, { def = max, note = '', ok = '확인' } = {}) {
  if (max <= 1) return Math.max(0, max);
  let q = Math.max(1, Math.min(max, def));
  const p = modal(`<h3>${title}</h3>${note}
    <div class="qty"><button data-qd="-10">−10</button><button data-qd="-1">−1</button><div class="n num">${q}</div><button data-qd="1">+1</button><button data-qd="10">+10</button></div>
    <input class="qrange" type="range" min="1" max="${max}" value="${q}" style="width:100%;margin:0 0 10px">
    <div class="row"><button class="sm sp" data-qs="1">1개</button><button class="sm sp" data-qs="${Math.ceil(max / 2)}">절반</button><button class="sm sp" data-qs="${max}">전부 ${max}개</button></div>`,
    [{ label: ok, cls: 'pri', value: true }, { label: '취소', value: false }]);
  const m = $('#modal'), n = m.querySelector('.qty .n'), r = m.querySelector('.qrange');
  const set = v => { q = Math.max(1, Math.min(max, Math.round(v) || 1)); n.textContent = q; r.value = q; };
  m.querySelectorAll('[data-qd]').forEach(b => b.onclick = () => set(q + +b.dataset.qd));
  m.querySelectorAll('[data-qs]').forEach(b => b.onclick = () => set(+b.dataset.qs));
  r.oninput = () => set(+r.value);
  return (await p) ? q : 0;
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

// ---------- 한자 글꼴 (2026-12-15): 게임 속 한자를 옛 활자체(Zen Antique)로 ----------
// 화면에 나온 한자만 받는다. 아는 한자는 20자씩 묶음으로 받아(늘 같은 주소라 브라우저가 기억) 한 묶음 약 14KB,
// 문장에 새로 친 글자처럼 묶음에 없는 글자는 그 글자만. 받지 못하면(오프라인 등) 그냥 기본 글꼴로 보인다.
const HAN_KNOWN = '一七三下丹主九二五京人仁代休依信修傳僧八六兵冬冰刀刃列別刺劍加勝北南印友史名吹呂告呪哭商四圖團坂城埠堂塔墓壤夏大天女妖子安宋官宴家寇富寶封射將屍山岩峽崎嵐州巨巫市帆平廉廟廣建弓弦弩影得忍怨應戈戟戰扇投拳掃救敗文斧斬新日昇明星春時暹會月朝本杭松林棒椒業槍樹止武毒氣水氷江沈河洋浦浪海淵渡湖湯溺漢澳濤灣火炎烏烽無熊燈燐爪牙犬狐狼猪猫猿獵獸玉珍珠球琉瑞璃瓷甲癒白皮直盾砲破祈祝神福秋突窟章竹符第策管簪米精糖紀紋紙級紫絹網羅義羽翼耳聞胡舟航船花茶草荷萬葦蔘藥蘇虎蛇蛛蛟蝮螺血覇見角討話謀謝讚象豪豹財貴買賊賣賤贈越足路蹄逃連道那都醫野金釜鈴銀銃錦鎖鐘鐵鑓長門閣關陞陵陽隕集難雪雲霧靈鞍頭風颱颶館馬騎鬼魄魔鮮鰐鱗鴨鵬鶴鷹鹽黑龍龜';
const HAN_RE = /[㐀-䶿一-鿿豈-﫿]/g, HAN_FAM = 'ZenA', HAN_N = 20;
const hanGot = new Set(), hanBusy = new Set();
const hanGroup = ch => { const i = HAN_KNOWN.indexOf(ch); return i < 0 ? null : Math.floor(i / HAN_N); };
async function hanLoad(chars) {
  const key = chars.join(''); if (hanBusy.has(key)) return; hanBusy.add(key);
  try {
    const css = await (await fetch('https://fonts.googleapis.com/css2?family=Zen+Antique&display=swap&text=' + encodeURIComponent(key))).text();
    const url = css.match(/url\((https:[^)]+)\)/)?.[1]; if (!url) return;
    const range = chars.map(c => 'U+' + c.codePointAt(0).toString(16)).join(',');
    const f = new FontFace(HAN_FAM, `url(${url})`, { unicodeRange: range, display: 'swap' });
    document.fonts.add(await f.load());
  } catch (e) { for (const c of chars) hanGot.delete(c); hanBusy.delete(key); }
}
function hanScan() {
  const found = new Set(document.body.textContent.match(HAN_RE) || []);
  const groups = new Set(), extra = [];
  for (const c of found) { if (hanGot.has(c)) continue; const g = hanGroup(c); if (g == null) extra.push(c); else groups.add(g); }
  for (const g of groups) { const cs = [...HAN_KNOWN.slice(g * HAN_N, g * HAN_N + HAN_N)]; cs.forEach(c => hanGot.add(c)); hanLoad(cs); }
  if (extra.length) { extra.forEach(c => hanGot.add(c)); hanLoad(extra.slice(0, 40)); }
}
export function hanjaFont() {
  if (!window.FontFace || !document.fonts || !window.MutationObserver) return;
  let t = 0; const later = () => { if (!t) t = setTimeout(() => { t = 0; hanScan(); }, 300); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true });
  later();
}
