// 장비 아이콘 (v0.18). 그림 파일이 있으면 assets/items/<이름>.webp, 없으면 붓선 SVG로 그린다.
import { AB } from './env.js';
// 그림을 넣는 법: python3 tools/add_art.py <그림 파일> item_w_sword  (ITEM_ART.md 참고, 256x256)
import { ITEM_ARTS } from './art-list.js';
import { CHARMS } from './data.js';
import { GRADES, UNIQUE, gradeOf, itemName } from './items.js';

const HAS = new Set(ITEM_ARTS || []);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// 그림 이름(키): 명품 item_u_<명품>, 무기 item_w_<종류>(_<나라>), 투구 item_h_<나라>, 갑옷 item_a_<나라>, 장신구 item_r_<종류>, 상자 item_box_<1~3>
export function itemKeys(it) {
  if (!it) return [];
  if (it.box) return [`item_box_${it.box}`];
  const k = [];
  if (it.uq) k.push(`item_u_${it.uq}`);
  if (it.slot === 'r' || it.kind) return [...k, `item_r_${it.kind}`];
  const nat = it.nat || '_';
  if (it.slot === 'w') k.push(`item_w_${it.wk || 'sword'}_${nat}`, `item_w_${it.wk || 'sword'}`);
  else k.push(`item_${it.slot}_${nat}`, `item_${it.slot}`);
  return k;
}

// ---------- 붓선 SVG ----------
const S = (d, w = 3.2, extra = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const F = (d, op = 0.18) => `<path d="${d}" fill="currentColor" fill-opacity="${op}" stroke="none"/>`;
const RED = '#c8553b';
const WEAPON = {
  sword: () => S('M15 49 L47 14', 4.2) + S('M47 14 L50 11', 2) + S('M17 37 L27 47', 3.4) + S('M9 55 L17 47', 5.2) + `<circle cx="8" cy="56" r="2.2" fill="${RED}"/>`,
  spear: () => S('M10 56 L44 20', 3) + F('M44 20 L54 8 L50 22 Z', 0.85) + S('M44 20 L54 8 L50 22 Z', 1.6) + S('M42 22 L38 30 M40 24 L34 28', 1.6, ` stroke="${RED}"`),
  bow:   () => S('M22 7 Q55 32 22 57', 4) + S('M22 7 L22 57', 1.3) + S('M9 32 L52 32', 2.2) + S('M52 32 L46 28 M52 32 L46 36', 2) + S('M9 32 L13 28 M9 32 L13 36', 1.6, ` stroke="${RED}"`),
  gun:   () => F('M7 45 L22 33 L27 40 L13 51 Z', 0.55) + S('M7 45 L22 33 L27 40 L13 51 Z', 2) + S('M22 36 L58 24', 4) + S('M30 39 Q31 46 27 49', 1.6) + S('M50 24 Q52 18 56 18', 1.2, ` stroke="${RED}"`),
  shield:() => F('M32 7 C46 11 52 13 52 26 C52 42 42 52 32 58 C22 52 12 42 12 26 C12 13 18 11 32 7 Z') + S('M32 7 C46 11 52 13 52 26 C52 42 42 52 32 58 C22 52 12 42 12 26 C12 13 18 11 32 7 Z', 3.4) + `<circle cx="32" cy="29" r="7" fill="none" stroke="${RED}" stroke-width="2.4"/>`,
  book:  () => F('M15 9 L49 9 L49 55 L15 55 Z', 0.14) + S('M15 9 L49 9 L49 55 L15 55 Z', 3) + S('M21 9 L21 55', 1.6) + `<g fill="currentColor"><circle cx="18" cy="16" r="1.3"/><circle cx="18" cy="27" r="1.3"/><circle cx="18" cy="38" r="1.3"/><circle cx="18" cy="49" r="1.3"/></g>` + `<rect x="29" y="14" width="12" height="24" fill="none" stroke="${RED}" stroke-width="1.8"/>`,
  med:   () => F('M11 24 L53 24 L53 53 L11 53 Z', 0.16) + S('M11 24 L53 24 L53 53 L11 53 Z', 3) + S('M9 24 L32 13 L55 24', 2.6) + S('M32 31 L32 47 M24 39 L40 39', 3.4, ` stroke="${RED}"`),
};
const HELM = nat => F('M14 40 Q14 15 32 13 Q50 15 50 40 Z') + S('M14 40 Q14 15 32 13 Q50 15 50 40', 3.6) + S('M7 40 L57 40', 3.2) + S('M14 41 L11 55 M50 41 L53 55 M22 42 L22 56 M42 42 L42 56', 2) +
  ({ joseon: S('M32 13 L32 4', 2.4) + `<circle cx="32" cy="5" r="3" fill="${RED}"/>`,
     ming: S('M32 13 L32 2', 2.8) + S('M27 9 L37 9', 1.6, ` stroke="${RED}"`),
     japan: S('M26 17 Q20 8 15 3 M38 17 Q44 8 49 3', 2.6) + `<circle cx="32" cy="22" r="3" fill="${RED}"/>`,
     _: S('M24 22 Q32 18 40 22', 1.6) })[nat] || '';
const ARMOR = nat => F('M18 11 L46 11 L53 24 L48 57 L16 57 L11 24 Z') + S('M18 11 L46 11 L53 24 L48 57 L16 57 L11 24 Z', 3.2) + S('M24 11 Q32 19 40 11', 2) +
  ({ joseon: `<g fill="currentColor">${[22, 30, 38, 46].flatMap(y => [20, 27, 34, 41].map(x => `<circle cx="${x + (y % 16 ? 2 : 0)}" cy="${y}" r="1.4"/>`)).join('')}</g>` + S('M11 24 L53 24', 1.6, ` stroke="${RED}"`),
     ming: S('M16 25 L48 25 M15 33 L49 33 M15 41 L49 41 M16 49 L48 49', 1.5) + `<circle cx="32" cy="29" r="4" fill="none" stroke="${RED}" stroke-width="1.8"/>`,
     japan: S('M13 27 L51 27 M14 35 L50 35 M15 43 L49 43 M16 51 L48 51', 2.4) + S('M32 12 L32 57', 1.2, ` stroke="${RED}"`),
     _: S('M32 18 L32 54', 1.4) })[nat] || '';
const CHARM = ch => `<circle cx="32" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="2.6"/>` + S('M32 17 L32 26', 2) +
  F('M24 26 L40 26 L42 38 L22 38 Z', 0.3) + S('M24 26 L40 26 L42 38 L22 38 Z', 2.2) + S('M24 39 L21 58 M28 39 L27 59 M32 39 L32 60 M36 39 L37 59 M40 39 L43 58', 1.6, ` stroke="${RED}"`) +
  `<text x="32" y="35.5" text-anchor="middle" font-size="10" font-family="ZenA, Hahmlet, serif" fill="currentColor">${esc(ch || '')}</text>`;
const BOXC = { 1: '#9a6b3f', 2: '#8d97a1', 3: '#e2b64e' };
const BOXS = n => `<g style="color:${BOXC[n]}">` + F('M9 26 L55 26 L55 54 L9 54 Z', 0.35) + S('M9 26 L55 26 L55 54 L9 54 Z', 3.2) + S('M9 26 Q32 8 55 26', 3) + S('M9 38 L55 38', 2) +
  (n >= 2 ? S('M20 18 L20 54 M44 18 L44 54', 2.4) : '') + `<rect x="28" y="34" width="8" height="9" fill="${RED}"/></g>` + (n === 3 ? S('M32 4 L32 9 M46 7 L43 11 M18 7 L21 11', 1.6, ` stroke="${BOXC[3]}"`) : '');

function svgOf(it) {
  let body;
  if (it.box) body = BOXS(it.box);
  else if (it.slot === 'r' || it.kind) body = CHARM(CHARMS[it.kind]?.icon);
  else if (it.slot === 'w') body = (WEAPON[it.wk] || WEAPON.sword)();
  else if (it.slot === 'h') body = HELM(it.nat || '_');
  else body = ARMOR(it.nat || '_');
  if (it.uq) body += `<rect x="42" y="44" width="18" height="18" rx="2" fill="${RED}"/><text x="51" y="58" text-anchor="middle" font-size="12" font-family="ZenA, Hahmlet, serif" fill="#fff4dc">${esc(UNIQUE[it.uq]?.name?.[0] || '名')}</text>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
}

// 아이콘 한 칸. sz: 'sm'(작게) | ''(보통) | 'lg'(크게)
export function itemIcon(it, sz = '') {
  if (!it) return `<span class="ico empty ${sz}"></span>`;
  const g = it.box ? Math.min(4, it.box + 1) : gradeOf(it), G = GRADES[Math.max(0, g)];
  const key = itemKeys(it).find(k => HAS.has(k));
  const inner = key ? `<img src="${AB}items/${key}.webp" alt="" loading="lazy">` : svgOf(it);
  const plus = it.plus ? `<i class="pl">+${it.plus}</i>` : '';
  const lock = it.lock ? '<i class="lk">鎖</i>' : '';
  return `<span class="ico g${g} ${sz}${it.uq ? ' uq' : ''}" style="--gc:${G.color}" title="${esc(it.box ? '상자' : itemName(it))}">${inner}${plus}${lock}</span>`;
}
// 이름을 등급 색으로
export const gradeName = it => it ? `<b class="gname" style="color:${GRADES[Math.max(0, gradeOf(it))].color}">${esc(it.kind ? CHARMS[it.kind]?.name || '' : itemName(it))}${it.plus ? ` +${it.plus}` : ''}</b>` : '';
