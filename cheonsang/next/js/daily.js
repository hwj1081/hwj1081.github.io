// 출석 도장: 실제 날짜로 하루 한 번. 7일을 한 바퀴로 보상이 커진다. 새 시대: 하루를 걸러도 처음으로 돌아가지 않고 멈췄던 자리에서 이어 간다.
// 돈은 주인공 레벨에 맞춰 커진다 (초반에도 후반에도 '하루 장사 반나절' 정도).
import { toOldLv } from './data.js';
import * as E from './engine.js';
import { won } from './kit.js';
import { BOX } from './items.js';
import { itemsHtml } from './battleview.js';

const today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);   // 한국 날짜 (00:00에 바뀜)
const dayNum = d => Math.floor(new Date(d + 'T00:00:00').getTime() / 86400000);
export const DAILY = [
  { k: 1 }, { k: 1, spirit: 1 }, { k: 1.5 }, { k: 1.5, spirit: 2, box: 1 }, { k: 2 }, { k: 2, spirit: 2 }, { k: 3, spirit: 3, star: 1, box: 2 },
];
const heroLv = s => s.units.find(E.isHero)?.lv || 1, heroOld = s => toOldLv(heroLv(s));
export const DRAGON_LV = 160;
export const dailyGold = (s, i) => Math.round((500 + heroOld(s) * 60) * DAILY[i].k / 10) * 10;
export function dailyState(s) {
  const D = s.daily || { last: '', streak: 0 };
  const t = today();
  if (D.last === t) return { done: true, i: (D.streak - 1) % 7, streak: D.streak };
  const streak = D.last ? D.streak + 1 : 1;   // 거른 날은 그냥 쉬어 가고, 다음 칸에서 이어 간다
  return { done: false, i: (streak - 1) % 7, streak };
}
// 받기. 받았으면 보상 글, 이미 받았으면 null
export function claimDaily(s) {
  const st = dailyState(s);
  if (st.done) return null;
  const R = DAILY[st.i], g = dailyGold(s, st.i);
  s.player.gold += g;
  if (R.spirit) s.player.mats.spirit = (s.player.mats.spirit || 0) + R.spirit;
  if (R.star) s.player.mats.star = (s.player.mats.star || 0) + R.star;
  const dragon = st.i === 6 && heroLv(s) >= DRAGON_LV ? 1 : 0;   // 신화 무렵부터 7일째에 용린 하나
  if (dragon) s.player.mats.dragon = (s.player.mats.dragon || 0) + 1;
  const out = {};
  if (R.box) E.openBox(s, R.box, out, { src: `출석 ${BOX[R.box].name}` });
  s.daily = { last: today(), streak: st.streak };
  if (st.streak >= 7) E.unlock?.(s, 'daily7');
  return { streak: st.streak, i: st.i, items: out.items, text: `${won(g)}${R.spirit ? ` · 영석 ${R.spirit}` : ''}${R.star ? ` · 천외운철 ${R.star}` : ''}${dragon ? ' · 용린 1' : ''}` };
}
export function dailyHtml(s, got) {
  const st = dailyState(s);
  const cells = DAILY.map((R, i) => {
    const on = i === st.i, past = i < st.i || (st.done && i === st.i);
    return `<div class="dd ${on ? 'on' : ''} ${past ? 'got' : ''}"><b>${i + 1}일</b><span>${won(dailyGold(s, i))}</span>${R.spirit ? `<span>영석 ${R.spirit}</span>` : ''}${R.star ? `<span>천외운철 ${R.star}</span>` : ''}${R.box ? `<span>${BOX[R.box].name}</span>` : ''}${past ? '<i>✓</i>' : ''}</div>`;
  }).join('');
  return `<h3>출석 도장 · 모두 ${st.streak}일</h3>
    ${got ? `<p>오늘 보상: <b class="gold">${got.text}</b></p>${itemsHtml(got.items)}` : ''}
    <div class="dgrid">${cells}</div>
    <p class="dim2">하루에 한 번(실제 날짜), 이어서 들어오면 보상이 커진다. 하루를 걸러도 처음으로 돌아가지 않고 다음 칸에서 이어 간다. 4일째엔 나무 상자, 7일째엔 천외운철과 쇠 상자${heroLv(s) >= DRAGON_LV ? ', 용린 하나' : ` (주인공 Lv${DRAGON_LV}부터 용린 하나 더)`}.</p>`;
}
