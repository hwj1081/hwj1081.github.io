// 한 주 회고 (새 시대): 월요일 00:00(한국)이 지나고 처음 들어오면 지난주를 한 장으로 돌아본다.
// 저장: s.wk = 이번 주 시작 때 센 값 { k, a 자산, lv 주인공 레벨, w 이긴 수, best 가장 좋은 장비 }, s.retro = 보여 줄 지난주 회고
import * as E from './engine.js';
import { estateValue } from './late.js';
import { gradeOf, itemName, GRADES } from './items.js';
import { esc, won } from './kit.js';

const KST = 9 * 3600e3, DAY = 86400e3;
export const weekKeyOf = (t = Date.now()) => 'w' + Math.floor((Math.floor((t + KST) / DAY) + 3) / 7);   // online.js weekKey와 같은 눈금
const heroLv = s => Math.round(s.units.find(E.isHero)?.lv || 1);
const wins = s => s.storyEv?.win || 0;
const snap = (s, k) => ({ k, a: Math.round(E.assets(s)), v: estateValue(s), lv: heroLv(s), w: wins(s), best: null });

// 화면을 열 때마다 부른다. 주가 바뀌었으면 회고를 만들고 새 주를 센다
export function weekTick(s, now = Date.now()) {
  const k = weekKeyOf(now);
  if (!s.wk) { s.wk = snap(s, k); return false; }
  if (s.wk.k === k) return false;
  const W = s.wk;
  s.retro = { k: W.k, gain: Math.round(E.assets(s)) - W.a, lv0: W.lv, lv1: heroLv(s), wins: wins(s) - W.w, best: W.best, shown: false };
  s.wkPrev = { k: W.k, gain: s.retro.gain };
  s.wk = snap(s, k);
  return true;
}
// 장비를 얻을 때 (가방에 들어올 때) 이번 주 가장 좋은 것을 기억한다
E.HOOK.loot = (s, it) => {
  if (!s.wk || !it) return;
  const g = gradeOf(it);
  if (!s.wk.best || g > s.wk.best.g) s.wk.best = { g, name: itemName(it) || '장비' };
};
export const pending = s => s.retro && !s.retro.shown ? s.retro : null;

// 내 성과 부분 (온라인 부분은 online.js의 retroOnline이 덧붙인다)
export function retroMine(R) {
  const lv = R.lv1 > R.lv0 ? `Lv${R.lv0} → <b>Lv${R.lv1}</b> (+${R.lv1 - R.lv0})` : `Lv${R.lv1} (그대로)`;
  const best = R.best ? `<span style="color:${GRADES[R.best.g]?.color || '#fff'}">${esc(R.best.name)}</span> <span class="dim2">${GRADES[R.best.g]?.name || ''}</span>` : '<span class="dim2">없음</span>';
  return `<div class="rt-sec"><div class="rt-h">내 성과</div>
    <div class="rt-grid"><div><small>번 돈(재산)</small><b class="${R.gain >= 0 ? 'gold' : 'warn'}">${R.gain >= 0 ? '+' : '−'}${won(Math.abs(R.gain))}</b></div>
    <div><small>주인공</small><b>${lv}</b></div><div><small>이긴 싸움</small><b>${R.wins.toLocaleString()}번</b></div><div><small>가장 좋은 장비</small><b>${best}</b></div></div></div>`;
}
