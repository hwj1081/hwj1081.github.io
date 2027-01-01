// 전투 화면
import { FACTIONS } from './data.js';
import { SKILLS, UNITS, MATS, ROLES } from './data.js';
import { createBattle, step, useSkill, canSkill, runToEnd, WEAK_OF, CHAIN_WIN } from './battle.js';
import { partyUnits, resolveBattle, BATTLE_HOOKS, artTier } from './engine.js';
import { portrait, unitArtKey, cityArtUrl, faceY } from './art.js';
import * as XV from './visual.js';
import { skillTheme } from './visual.js';
import { HUNTS, ENEMIES } from './data.js';
import { sfx, levelUpFx } from './fx.js';
import { itemIcon, gradeName } from './itemart.js';
import { gradeOf } from './items.js';
import { banter } from './egg.js';
import { play as music } from './music.js';
import { $, esc, modal, won } from './kit.js';

let pref = { speed: 1, auto: false, next: false, chain: false };   // chain: 이긴 뒤 5초 지나면 다음 판 (2026-12-23, 기본 끔)
try { pref = { ...pref, ...JSON.parse(localStorage.getItem('cheonsang.battle') || '{}') }; } catch (e) { /* */ }
const savePref = () => { try { localStorage.setItem('cheonsang.battle', JSON.stringify(pref)); } catch (e) { /* */ } };

// 문장 표시: 제목 옆에 내 상단 문장, 협동에서는 카드마다 주인의 문장 (main.js가 BV_HOOK.crest를 채움)
// 얻은 장비 (전리품·상자) 한 줄씩
const jo = (w, a, b) => { w = String(w); const c = w.charCodeAt(w.length - 1) - 0xac00; return w + ((c >= 0 && c % 28) ? a : b); };
export function itemsHtml(items) {
  if (!items?.length) return '';
  return `<div class="loot">${items.map(({ it, how, src, who }, i) => `<div class="lootrow g${it.box ? 0 : Math.max(0, gradeOf(it))}${it.uq ? ' uq' : ''}" style="--i:${Math.min(i, 12)}">${itemIcon(it, 'sm')}<span class="sp">${gradeName(it)}${src ? ` <small class="dim2">${esc(src)}</small>` : ''}</span>${how === 'bag' ? '' : how === 'worn' ? `<small class="ok-w">${esc(who || '')} 착용</small>` : `<small class="dim2">${how === 'full' ? '가방이 차서 분해' : '자동 분해'}</small>`}</div>`).join('')}</div>`;
}
export const BV_HOOK = { crest: null };
// ── v0.35 타격감 도우미 ──
const rnd = (a, b) => a + Math.random() * (b - a);
function ctr(root, el) { const r = el.getBoundingClientRect(), R = root.getBoundingClientRect(); return [r.left - R.left + r.width / 2, r.top - R.top + r.height * .42, r.width]; }
function tfx(root, cls, x, y, html = '', ms = 900) { const d = document.createElement('div'); d.className = 'tfx ' + cls; d.style.left = x + 'px'; d.style.top = y + 'px'; d.innerHTML = html; root.appendChild(d); setTimeout(() => d.remove(), ms); return d; }
function inkDots(root, el, big, col = '#0a0705') {
  const [x, y, w] = ctr(root, el), n = big ? 16 : 9;
  for (let i = 0; i < n; i++) { const d = tfx(root, 'dot', x, y, '', 800), s = rnd(3, 9) * (big ? 1.3 : 1); d.style.cssText += `;width:${s}px;height:${s}px;margin:${-s / 2}px;background:${col}`;
    const a = rnd(0, 6.3), r = rnd(.25, .75) * w * (big ? 1.3 : 1); d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 20}px) scale(.5)`, opacity: 0 }], { duration: rnd(380, 700), easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' }); }
  const b = tfx(root, 'blot', x, y, '', 900), s = w * (big ? 1 : .7); b.style.cssText += `;width:${s}px;height:${s}px;margin:${-s / 2}px`;
}
function lunge(el, up, big) {   // A: 때리는 쪽이 상대 쪽으로 움찔
  if (!el.animate) return; const d = (up ? -1 : 1) * (big ? 16 : 9);
  el.animate([{ transform: 'none' }, { transform: `translateY(${d}px) scale(${big ? 1.06 : 1.03})`, offset: .35 }, { transform: 'none' }], { duration: big ? 260 : 190, easing: 'ease-out' });
}
// 2026-12-15 필살기 띠는 적 줄과 아군 줄 사이 빈 칸 가운데(조금 위), 연계 숫자는 그 바로 아래에 동시에
const BAND_H = 76;   // 2026-12-15 56→76: 얼굴이 잘리지 않게 위아래를 넓힘
function bandTop(root) {
  const m = root.querySelector('.bt-mid'); if (!m) return null;
  const r = m.getBoundingClientRect(), R = root.getBoundingClientRect();
  return Math.round(Math.max(r.top - R.top - 8, r.top - R.top + r.height / 2 - BAND_H / 2 - 8));
}
function brushCut(root, ptHtml, skName, who, enemy, theme) {   // B: 붓 띠가 화면을 가로지르며 장수 그림이 크게
  const c = document.createElement('div'); c.className = 'bcut' + (enemy ? ' e' : '') + (theme ? ' t-' + theme : '');
  const t = bandTop(root); if (t != null) c.style.top = t + 'px';
  c.innerHTML = `<div class="bc-band"></div><div class="bc-pt">${ptHtml}</div><div class="bc-tx"><small>${who}</small><b>${skName}</b></div>`;
  root.appendChild(c); setTimeout(() => c.remove(), 620);
  // 그림마다 얼굴 높이에 맞춰 자른다: 얼굴은 띠 위쪽 1/3에, 아래로 가슴까지 보이게 (그림은 2:3, 띠 칸 너비에 맞춰 늘어남)
  const pt = c.querySelector('.bc-pt .pt'), m = pt?.style.backgroundImage.match(/portraits\/([\w-]+)\.webp/);
  if (m) { const w = pt.clientWidth, h = pt.clientHeight, H = w * 1.5;
    if (w && H > h) { const off = Math.max(0, Math.min(H - h, faceY(m[1]) * H - h * 0.32)); pt.style.backgroundSize = `${w}px ${H}px`; pt.style.backgroundPosition = `center ${-off}px`; } }
}
function inkOut(root, el) {   // C: 쓰러진 카드 위로 먹물이 번진다
  const [x, y, w] = ctr(root, el); const d = tfx(root, 'inkout', x, y, '', 1000); const s = w * 1.5; d.style.cssText += `;width:${s}px;height:${s}px;margin:${-s / 2}px`;
  el.classList.add('inkfade');
}
function chainBig(root, n, pct) {   // E: 연계 숫자를 붓글씨로 크게
  const d = document.createElement('div'); d.className = 'bt-chainbig c' + Math.min(8, n);
  d.innerHTML = `<b>${n}</b><span>연계!</span>`;   // 2026-12-15 「필살기 +N%」는 뺌
  const t = bandTop(root); if (t != null) d.style.top = (t + BAND_H + 20) + 'px'; d.classList.add('under');
  root.appendChild(d); setTimeout(() => d.remove(), 1200);
}
function claw(root, el) { const [x, y, w] = ctr(root, el); for (let i = 0; i < 3; i++) { const d = tfx(root, 'claw', x + (i - 1) * w * .16, y, '', 520); d.style.width = w * .95 + 'px'; d.style.marginLeft = -w * .47 + 'px'; d.style.animationDelay = i * 40 + 'ms'; } }
function shot(root, a, t, kind) { const [x1, y1] = ctr(root, a), [x2, y2] = ctr(root, t), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const d = tfx(root, 'shot ' + kind, x1, y1, '', 300);
  d.animate([{ transform: `rotate(${ang}deg)` }, { transform: `translate(${x2 - x1}px,${y2 - y1}px) rotate(${ang}deg)` }], { duration: 220, easing: 'linear', fill: 'forwards' }); }
function stampAt(root, el, ch) { const [x, y] = ctr(root, el); tfx(root, 'stamp', x + 14, y - 10, ch, 950); }
function kindOf(f) { if (f.side === 'e') { const fam = ENEMIES[f.tid]?.fam || f.fam; if (fam === 'beast') return 'claw'; if (fam === 'yokai') return 'fire'; } return f.cls === 'rng' ? 'arrow' : f.cls === 'mag' ? 'fire' : 'slash'; }

let CRESTS = {};
function card(s, f) {
  const key = f.art || (f.side === 'a' ? unitArtKey(s, f.tid, f.atier ?? f.tier ?? 0) : f.tid);
  const info = { nation: f.nation || 'enemy', cls: f.cls, mark: f.mark };
  const r = f.side === 'a' ? `r${f.rarity || 1}` : f.boss ? 'r4' : f.chief ? 'r3' : '';
  return `<button class="ft ${f.side} ${r} ${f.boss ? 'boss' : ''}" data-id="${f.id}" ${f.side === 'e' ? 'tabindex="-1"' : ''}>
    <div class="ftp">${portrait(key, info)}${f.lv ? `<span class="flv">Lv${Math.round(f.lv)}</span>` : ''}<span class="rowb">${f.row === 'b' ? '뒤' : '앞'}</span>${f.side === 'a' && f.owner && CRESTS[f.owner] ? `<span class="ftcr">${CRESTS[f.owner]}</span>` : ''}${ROLES[f.role] ? `<b class="rl ftrl rl-${f.role}">${ROLES[f.role].name}</b>` : ''}${f.side === 'e' && WEAK_OF[f.fam] ? `<span class="fwk" title="${ROLES[WEAK_OF[f.fam]].name}에 약하다 (피해 1.3배)">약 ${ROLES[WEAK_OF[f.fam]].icon}</span>` : ''}</div>
    <div class="fti"><div class="fnm${f.name.length > 7 ? ' long' : ''}" title="${esc(f.name)}">${esc(f.name)}</div><div class="hp"><b class="hpg"></b><i></i><span class="hpn num"></span></div>${f.skill ? '<div class="spb"><i></i></div>' : ''}</div>
  </button>`;
}
// 공격한 카드는 테두리만 빛나고, 맞은 카드는 붉게 번쩍인다 (자리는 그대로)
function blink(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el['_' + cls]); el['_' + cls] = setTimeout(() => el.classList.remove(cls), ms); }

// 전투 기록: 최근 다섯 판의 피해량 (관아 › 명성 '지난 전투')
export function recordBattle(s, title, win, b) {
  const rec = { title, day: s.day, win, allies: b.allies.map(f => ({ name: f.name, role: f.role, dealt: Math.round(f.dealt || 0), taken: Math.round(f.taken || 0), healed: Math.round(f.healed || 0) })) };
  s.battleLog = [rec, ...(s.battleLog || [])].slice(0, 5);
  return rec;
}
// 레벨 업 결과: 출전 용병은 오른 능력치와 다음 목표까지, 대기 용병은 한 줄로
export function upsHtml(ups) {
  const main = ups.filter(u => !u.bench && u.gain), bench = ups.filter(u => u.bench || !u.gain);
  const g = (k, v) => v > 0 ? `<span>${k} <b>+${v}</b></span>` : '';
  return `<div class="lvups">${main.map(u => `<div class="lvu"><div class="row"><b class="sp">${esc(u.name)}</b><span class="gold">Lv${u.from} → <b>Lv${u.lv}</b></span></div>
    <div class="lvg">${g('체력', u.gain.hp)}${g('공격', u.gain.atk)}${g('방어', u.gain.def)}${g('속도', u.gain.spd)}</div>
    ${u.next ? `<div class="dim2">다음 목표: ${esc(u.next)}</div>` : ''}</div>`).join('')}
    ${bench.length ? `<div class="dim2">대기 중 레벨 업: ${bench.map(u => `${esc(u.name)} Lv${u.lv}`).join(', ')}</div>` : ''}</div>`;
}
// 전투 기록: 준 피해 막대 + 받은 피해(맞아 줌)·치료량. 역할별 으뜸에 표시
export function rankHtml(rec) {
  const top = Math.max(1, ...rec.allies.map(a => a.dealt));
  const list = [...rec.allies].sort((x, y) => y.dealt - x.dealt);
  const best = k => { const m = Math.max(0, ...rec.allies.map(a => a[k] || 0)); return m ? rec.allies.find(a => a[k] === m) : null; };
  const tank = best('taken'), healer = best('healed');
  const n = v => (v || 0).toLocaleString();
  const mvp = [list[0]?.dealt ? `가장 센 피해 ★ ${esc(list[0].name)}` : '', tank ? `가장 많이 맞아 줌 ${esc(tank.name)}` : '', healer ? `가장 많이 치료 ${esc(healer.name)}` : ''].filter(Boolean).join(' · ');
  return `<div class="dmgrank">${mvp ? `<div class="drmvp">${mvp}</div>` : ''}${list.map(a => `<div class="dr"><span>${a.role && ROLES[a.role] ? `<b class="rl rl-${a.role}">${ROLES[a.role].name}</b>` : ''}${esc(a.name)}</span><i style="width:${Math.round(100 * a.dealt / top)}%"></i><b class="num">${n(a.dealt)}</b>
    <small class="drsub">받음 ${n(a.taken)}${a.healed ? ` · 치료 ${n(a.healed)}` : ''}</small></div>`).join('')}</div>`;
}

// 실시간 협동: host = 방장(계산하고 사건을 보냄), mirror = 다른 사람(받은 사건을 재생). me = 내 uid (내 용병만 누를 수 있다)
// 이어 싸우기 (v0.24): next가 있으면 이긴 결과 창에 「다음 판」을 둔다. 자동 이어하기는 v0.36에 뺐다 (직접 누른다)
// nextWhy(out)가 글을 돌려주면(멈출 까닭) 이어 가지 않는다. 결과의 out.next가 참이면 부른 쪽이 다음 싸움을 연다
// bossBtn: 사냥에서 이겨 우두머리·두령·보스가 나와 있으면 빨간 「도전」 버튼을 함께 둔다 (2026-12-16)
// 자동 다음 판 (2026-12-23): 켜 두면 「다음 판」 단추에 5초를 세고 저절로 누른다. 창 안을 누르면 세기를 멈춘다
// hold(out)가 글을 돌려주면(전직 가능·전설 장비·봉인석) 단추는 두되 세지 않는다
export const CHAIN_SEC = 5;
const GR_NAME = { 4: '전설', 5: '신화' };
function chainHold(s, out) {
  const r = out.ups?.find(u => !u.bench && u.ready); if (r) return `${r.name} — ${r.ready} 가능`;
  if (out.seal) return '봉인석을 얻었다';
  const g = out.items?.find(x => !x.it.box && gradeOf(x.it) >= 4); if (g) return `${GR_NAME[gradeOf(g.it)] || '좋은'} 장비 「${gradeName(g.it).replace(/<[^>]+>/g, '')}」을(를) 얻었다`;
  return null;
}
async function resultModal(html, next, why, bossBtn, hold) {
  const bb = bossBtn ? [{ label: bossBtn, cls: 'warn', value: 'boss' }] : [];
  if (!next || why) return modal(html + (next && why ? `<p class="dim2 nxstop">이어 싸우기 멈춤: ${esc(why)}</p>` : ''), bb.length ? [...bb, { label: '그만', value: false }] : undefined);
  const p = modal(html + (pref.chain && hold ? `<p class="dim2 nxstop">연속 사냥 멈춤: ${esc(hold)}</p>` : ''), [...bb, { label: next, cls: 'pri', value: 'next' }, { label: '그만', value: false }]);
  if (pref.chain && !hold) {
    const m = document.querySelector('#modal'), btn = m?.querySelector(`.btns button[data-i="${bb.length}"]`);
    if (btn) {
      let n = CHAIN_SEC; const show = () => { btn.textContent = `${next} ${n}초`; }; show(); btn.classList.add('chaincd');
      const t = setInterval(() => { if (--n <= 0) { stop(); btn.click(); } else show(); }, 1000);
      const stop = () => { clearInterval(t); btn.textContent = next; btn.classList.remove('chaincd'); m.removeEventListener('pointerdown', onTap, true); };
      const onTap = ev => { if (!btn.contains(ev.target)) stop(); };
      m.addEventListener('pointerdown', onTap, true);
      p.then(stop);
    }
  }
  return p;
}
export function runBattle(s, { title, enemies, ctx, build, custom, host, mirror, me, crests, next, nextWhy, bossBtn }) {
  CRESTS = crests || {};
  const k = ctx?.kind;
  music(k === 'tower' || k === 'wtower' ? 'tower' : k === 'mythic' ? 'mythic' : k === 'trial' ? 'battle_legend' : ['war', 'siege', 'big'].includes(k) ? 'battle_war'
    : (k === 'weekly' || ctx?.boss || enemies.some(e => ENEMIES[e.eid]?.boss || UNITS[e.tid || e.eid]?.rarity === 4)) ? 'battle_boss' : 'battle');
  return new Promise(resolve => {
    const b = mirror ? mirror.b : build ? build() : createBattle(s, partyUnits(s), enemies);
    const mine = f => f.owner == null || f.owner === me;
    b.autoSkill = host || mirror ? false : pref.auto;
    if (host) for (const f of b.allies) if (f.owner === me) f.auto = pref.auto;
    const root = $('#battle');
    const bgCity = ctx?.hunt ? HUNTS[ctx.hunt]?.city : (s.player.travel ? s.player.travel.to : s.player.city);
    const bgUrl = cityArtUrl(bgCity);
    root.innerHTML = `<div class="bt-shk">${bgUrl ? `<div class="bt-bg" style="background-image:url(${bgUrl})"></div>` : ''}</div>
      <div class="bt-top"><span class="ttl">${BV_HOOK.crest ? BV_HOOK.crest(s) + ' ' : ''}${esc(title)}</span><span class="dim2">${b.forms?.length ? b.forms.map(F => esc(F.name)).join(' · ') : ''}</span></div>
      ${(() => { const F = b.enemies.filter(f => f.row !== 'b'), Bk = b.enemies.filter(f => f.row === 'b');
        return F.length && Bk.length   // 2026-12-16 적도 뒷줄(위)·앞줄(가운데 쪽)로 따로 세운다
          ? `<div class="side foes rows2"><div class="frow" data-r="b">${Bk.map(f => card(s, f)).join('')}</div><div class="frow" data-r="f">${F.map(f => card(s, f)).join('')}</div></div>`
          : `<div class="side foes">${b.enemies.map(f => card(s, f)).join('')}</div>`; })()}
      <div class="bt-mid"><div class="bt-emb">戰</div><div class="bt-fx"></div><div class="bt-log"></div></div>
      ${(() => { const F = b.allies.filter(f => f.row !== 'b'), Bk = b.allies.filter(f => f.row === 'b');
        return F.length && Bk.length   // 앞줄(적 쪽)과 뒷줄을 따로 줄 세운다 (v0.35.2)
          ? `<div class="side allies rows2"><div class="arow">${F.map(f => card(s, f)).join('')}</div><div class="arow">${Bk.map(f => card(s, f)).join('')}</div></div>`
          : `<div class="side allies">${[...F, ...Bk].map(f => card(s, f)).join('')}</div>`; })()}
      <div class="hint">금빛 카드 = 필살기 · 2초 안에 이어 쓰면 <b>연계</b>(단계마다 +15%, 최대 8연계)${b.enemies.some(f => WEAK_OF[f.fam]) ? ' · 「약」 역할 1.3배' : ''}</div>
      <div class="bt-ctl">
        ${mirror ? '' : `<button data-c="speed" class="${pref.speed > 1 ? 'on' : ''}">${pref.speed}배속</button>`}
        ${ctx?.live ? '<span class="dim2">필살기 자동 · 함께 보는 중</span>' : `<button data-c="auto" class="${pref.auto ? 'on' : ''}">자동 필살 ${pref.auto ? '켬' : '끔'}</button>`}
        ${next && !host && !mirror ? `<button data-c="chain" class="${pref.chain ? 'on' : ''}">연속 사냥 ${pref.chain ? '켬' : '끔'}</button>` : ''}
        ${host || mirror ? '' : '<button data-c="skip">건너뛰기</button>'}
      </div>`;
    root.hidden = false;
    // 떠돌이 장수와 견문 장수가 함께면 가끔 한마디씩 (이스터에그)
    const bt = !host && !mirror && Math.random() < 0.5 ? banter(b.allies.map(f => f.tid)) : null;
    if (bt) {
      const d = document.createElement('div'); d.className = 'bt-banter';
      d.innerHTML = bt.map(([n, t], i) => `<p style="animation-delay:${i * 1.4}s"><b>${esc(n)}</b> ${esc(t)}</p>`).join('');
      root.append(d); setTimeout(() => d.remove(), 5200);
    }
    { const bf = b.enemies.find(f => f.boss); if (bf && !mirror) { const d = document.createElement('div'); d.className = 'bt-intro'; d.innerHTML = `<b>${esc(bf.name)}</b><small>${esc(title)}</small>`; d.firstChild.style.fontSize = Math.min(52, (root.clientWidth || 360) * .88 / (bf.name.length * 1.15)) + 'px'; root.append(d); setTimeout(() => d.remove(), 2100); } }
    const els = {};
    const reg = f => { const el = root.querySelector(`[data-id="${f.id}"]`); els[f.id] = { el, hp: el.querySelector('.hp i'), hpg: el.querySelector('.hpg'), hpn: el.querySelector('.hpn'), sp: el.querySelector('.spb i'), f, shown: -1 }; };
    for (const f of [...b.allies, ...b.enemies]) reg(f);
    const foesEl = root.querySelector('.side.foes'), shk = root.querySelector('.bt-shk');
    // v0.22: 카드(인물 그림)를 화면에 들어가는 만큼 크게. 적은 셋까지 한 줄(넷 이상이면 두 줄), 아군은 앞·뒷줄
    // 2027-01-01 이름이 칸보다 길면(「정예 여진 기마궁수」) 칸에 맞을 때까지 글씨를 줄인다 (최소 7px)
    const fitNames = () => requestAnimationFrame(() => root.querySelectorAll('.ft .fnm').forEach(n => {
      n.style.fontSize = ''; let px = parseFloat(getComputedStyle(n).fontSize);
      while (n.scrollWidth > n.clientWidth + 1 && px > 7) { px -= 0.5; n.style.fontSize = px + 'px'; }
    }));
    function fit() {
      fitNames();
      // v0.35.3: 화면을 적·아군 반반으로 나누고, 두 쪽 카드는 같은 크기, 한 장은 화면 폭의 1/4까지
      // 2026-12-15: 일부 폰에서 보이는 폭(visualViewport)이 전투 화면 폭보다 좁아 뒷줄 카드가 화면 밖으로 밀리던 것 → 더 좁은 쪽에 맞춘다
      const W = Math.min(root.clientWidth, Math.round(window.visualViewport?.width || 1e4), document.documentElement.clientWidth || 1e4) - 8, H = root.clientHeight, GAP = 4, INFO = 30;
      const MAXW = Math.min(W > 700 ? 230 : 999, (W - GAP * 2) / 3);
      const fixed = [...root.querySelectorAll('.bt-top, .hint, .bt-ctl')].reduce((t, e) => t + e.offsetHeight, 0) + 40 + 56;   // 여백 + 가운데 최소
      const aEl = root.querySelector('.side.allies');
      const vis = e => getComputedStyle(e).display !== 'none', fN = [...foesEl.querySelectorAll('.ft')].filter(vis).length || 1, fRows = [...foesEl.querySelectorAll('.frow')].map(r => [...r.querySelectorAll('.ft')].filter(vis).length).filter(n => n > 0), fM = fRows.length ? Math.max(...fRows) : fN, fRn = fp => fRows.length ? fRows.reduce((t, n) => t + Math.ceil(n / fp), 0) : Math.ceil(fN / fp), aN = aEl.querySelectorAll('.ft').length || 1;
      const per = n => Math.min(MAXW, (W - GAP * (n - 1)) / Math.max(1, n));
      const aRows = [...aEl.querySelectorAll('.arow')].map(r => r.children.length), aM = aRows.length ? Math.max(...aRows) : aN;
      const calc = (RF, RA) => {
        let best = null;
        // 적·아군 각각 한 줄 또는 두 줄 중 카드가 가장 크게 나오는 짝 (같으면 줄이 적은 쪽)
        for (const fp of [...new Set([fM, Math.ceil(fM / 2)])]) for (const ap of [...new Set([aM, Math.ceil(aM / 2)])]) {
          const fr = fRn(fp), ar = aRows.length ? aRows.reduce((t, n) => t + Math.ceil(n / ap), 0) : Math.ceil(aN / ap);
          // v131: 높이를 반반이 아니라 줄 수만큼 나눈다 (아군 두 줄·적 한 줄이면 아군에 더)
          const wH = (H - fixed - (fr + ar) * INFO - GAP * (fr + ar - 2)) / (fr * RF + ar * RA);
          const w = Math.max(40, Math.min(per(fp), per(ap), wH));
          if (!best || w > best.wF + .5) best = { wF: w, wA: w, fp, ap, fr, ar };
        }
        // v131: 아군이 많아 폭에 묶이면 적 카드는 남는 높이만큼 따로 키운다 (적이 적을 때 가운데가 텅 비지 않게)
        { const aH = best.ar * (best.wA * RA + INFO) + GAP * (best.ar - 1), room = H - fixed - aH - 28;   // 가운데 안내 두 줄 자리는 남긴다
          let bw = best.wF;
          for (const fp of [...new Set([fM, Math.ceil(fM / 2)])]) {
            const cap = fN === 1 && foesEl.querySelector('.ft.boss') ? Math.min(W > 700 ? 300 : 999, W * 0.46) : per(fp);   // 보스 혼자면 화면 폭의 46%까지
          const fr = fRn(fp), w = Math.min(cap, (room - fr * INFO - GAP * (fr - 1)) / (fr * RF));
            if (w > bw + .5) { bw = w; best.fp = fp; }
          }
          best.wF = bw; }
        return best;
      };
      // v132: 낮은 화면에서 카드가 높이에 막히면 그림을 덜 세로로(얼굴 위주) 잘라 카드를 넓힌다
      let best = calc(1.2, 1.25), short = false;
      if (H < 760) { const s2 = calc(0.95, 0.92); if (Math.min(s2.wF, s2.wA) > Math.min(best.wF, best.wA) * 1.08) { best = s2; short = true; } }
      root.classList.toggle('short', short);
      root.style.setProperty('--fw', Math.floor(best.wF) + 'px'); root.style.setProperty('--aw', Math.floor(best.wA) + 'px');
      foesEl.style.maxWidth = (Math.floor(best.wF) * best.fp + GAP * (best.fp - 1) + 4) + 'px';
      aEl.style.maxWidth = (Math.floor(best.wA) * best.ap + GAP * (best.ap - 1) + 2) + 'px';
      root.classList.add('fit');
      // 계산이 어긋나 아래 버튼이 화면 밖으로 밀리면 카드를 조금씩 줄인다
      const ctl = root.querySelector('.bt-ctl');
      const vw = Math.min(innerWidth, window.visualViewport?.width || 1e4), sideOut = () => [...root.querySelectorAll('.ft')].some(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > vw + 1); });
      for (let i = 0, wF = best.wF, wA = best.wA; i < 10 && ctl && (ctl.getBoundingClientRect().bottom > root.getBoundingClientRect().bottom - 2 || sideOut()); i++) {
        wF *= 0.93; wA *= 0.93;
        root.style.setProperty('--fw', Math.floor(wF) + 'px'); root.style.setProperty('--aw', Math.floor(wA) + 'px');
        foesEl.style.maxWidth = (Math.floor(wF) * best.fp + GAP * (best.fp - 1) + 4) + 'px';
        aEl.style.maxWidth = (Math.floor(wA) * best.ap + GAP * (best.ap - 1) + 2) + 'px';
      }
    }
    let theme = null, themeUntil = 0;
    const fxBox = root.querySelector('.bt-fx'), logEl = root.querySelector('.bt-log');
    { const bd = b.bond, parts = [];   // 인연 알림
      if (bd?.nation) parts.push(`${FACTIONS[bd.nation.f]?.name || ''} ${bd.nation.n}명 · 공방 +${Math.round(bd.nation.pct * 100)}%`);
      for (const x of bd?.bonds || []) parts.push(`인연 「${x.name}」 ${x.desc}`);
      for (const F of b.forms || []) parts.push(`편성 「${F.name}」 ${F.desc}`);
      if (b.weather) parts.push(`날씨 — ${b.weather.text}`);
      if (parts.length) logEl.innerHTML = parts.map(t => `<div class="bondline">${esc(t)}</div>`).join(''); }
    let last = performance.now(), done = false, lastSound = 0, lastShake = 0, chainAt = -99, chainN = 0;

    const float = (id, text, cls, big) => {
      const d = document.createElement('div'); d.className = 'dmg ' + cls; d.textContent = text;
      if (big) d.style.setProperty('--k', big.toFixed(2));
      d.style.marginLeft = `${Math.round(Math.random() * 24 - 12)}px`;   // 겹치지 않게 조금씩 흩는다
      els[id].el.appendChild(d); setTimeout(() => d.remove(), 900);
    };
    let freezeUntil = 0, slowUntil = 0;
    if (!mirror && b.enemies.some(f => f.boss)) freezeUntil = performance.now() + 1700;   // 우두머리 이름이 써지는 동안 잠깐 멈춘다   // 히트 스톱: 치명타·처치 순간 아주 잠깐 멈춘다
    const hitStop = ms => { if (!XV.reducedFx()) freezeUntil = Math.max(freezeUntil, performance.now() + ms); };
    const handle = evs => {
      for (const e of evs) {
        if (e.type === 'hit') {
          const t = els[e.to]; blink(t.el, 'hurt', 260); blink(els[e.from].el, 'atk', 300); lunge(els[e.from].el, els[e.from].f.side === 'a', e.skill || e.crit);
          const ratio = e.dmg / Math.max(1, t.f.maxHp);
          const big = e.crit || e.skill || ratio > .18, K = kindOf(els[e.from].f);
          const land = () => {
            float(e.to, e.crit ? `${e.adv > 1 ? '약점 ' : ''}${e.dmg}!` : e.block ? `막음 ${e.dmg}` : e.adv > 1 ? `약점 ${e.dmg}` : e.dmg, e.crit ? 'crit' : e.block ? 'weak' : e.adv > 1 ? 'adv' : e.adv < 1 ? 'weak' : '', (1 + Math.min(0.6, ratio * 1.6)) * (e.crit || e.skill ? 1.45 : 1.12));
            if (K === 'claw') claw(root, t.el); inkDots(root, t.el, big, K === 'fire' ? '#4fb8ff' : '#0a0705');
            if (e.crit) stampAt(root, t.el, '斬');
            if (big && !e.skill) XV.shake(shk, false);
          };
          if (K === 'arrow' || K === 'fire') { shot(root, els[e.from].el, t.el, K); setTimeout(land, 200); } else land();
          hitStop(e.crit || e.skill ? 110 : 55);
          if (e.crit) XV.critFlash(root, t.f.side === 'a');
          { const now = performance.now(); if ((e.crit || (e.skill && els[e.from].f.side === 'a')) && now - lastShake > 350) { XV.shake(shk, false); lastShake = now; } }
          if (e.skill && theme && b.t <= themeUntil) XV.hitFx(t.el, theme);
          else XV.slash(t.el, e.adv > 1 || e.crit);
          if (e.skill && els[e.from].f.side === 'e' && els[e.from].f.boss) XV.shake(shk, true);
          if (e.tag) float(e.from, e.tag, 'heal');
          const now = performance.now();
          if (now - lastSound > 70) { (e.adv > 1 || e.crit ? sfx.crit : sfx.hit)(); lastSound = now; }
        } else if (e.type === 'heal') { float(e.id, '+' + e.amt, 'heal'); if (theme === 'heal' && b.t <= themeUntil) XV.hitFx(els[e.id].el, 'heal'); }
        else if (e.type === 'dot') { float(e.id, e.dmg, 'poison'); }
        else if (e.type === 'spawn') {
          const f = b.enemies.find(x => x.id === e.id);
          (foesEl.querySelector(`.frow[data-r="${f.row === 'b' ? 'b' : 'f'}"]`) || foesEl).insertAdjacentHTML('beforeend', card(s, f)); reg(f);
          foesEl.classList.toggle('many', b.enemies.length > 4); fit();
          els[e.id].el.classList.add('spawned'); logEl.textContent = `${jo(f.name, '이', '가')} 나타났다!`;
        }
        else if (e.type === 'buff' || e.type === 'tag') { float(e.id, e.text, 'heal'); if (e.type === 'buff' && b.t <= themeUntil) XV.hitFx(els[e.id].el, 'guard'); }
        else if (e.type === 'charge') {
          els[e.id].el.classList.add('charging'); sfx.gong(); root.classList.add('danger');
          fxBox.innerHTML = '<div class="bt-warn">큰 공격 준비!<small>필살기로 끊어라</small></div>';
          logEl.textContent = `${jo(els[e.id].f.name, '이', '가')} 힘을 모은다`;
        } else if (e.type === 'stagger') {
          els[e.id].el.classList.remove('charging'); root.classList.remove('danger'); float(e.id, '끊었다!', 'adv'); stampAt(root, els[e.id].el, '止'); sfx.crit(); XV.shake(shk, true);
          fxBox.innerHTML = '<div class="bt-skill">끊었다!</div>'; logEl.textContent = '큰 공격을 막아냈다';
        } else if (e.type === 'heavy') {
          els[e.id].el.classList.remove('charging'); root.classList.remove('danger'); XV.shake(shk, true);
          fxBox.innerHTML = '<div class="bt-skill e">일격</div>'; logEl.textContent = `${els[e.id].f.name}의 일격!`;
        } else if (e.type === 'enrage') {
          els[e.id].el.classList.add('enraged'); float(e.id, '분노', 'weak'); root.classList.add('rage'); XV.shake(shk, true); logEl.textContent = `${jo(els[e.id].f.name, '이', '가')} 분노했다`;
        }
        else if (e.type === 'die') {
          const o = els[e.id]; if (!e.fled) inkOut(root, o.el); o.el.classList.add('dead');
          if (!e.fled) { XV.shake(shk, o.f.boss); XV.inkBurst(o.el, o.f.side === 'e', o.f.boss); hitStop(o.f.boss ? 220 : 90); if (o.f.boss) XV.bossDown(root, o.f.name);
            const lastFoe = o.f.side === 'e' && b.enemies.every(x => x.hp <= 0);
            if (o.f.boss || lastFoe) slowUntil = performance.now() + 1400; }   // 마지막 일격: 느린 화면만 (확대는 2026-12-16에 뺌)
          logEl.textContent = `${o.f.name} ${e.fled ? '달아남' : '쓰러짐'}`;
        }
        else if (e.type === 'chain') {
          chainN = e.n; root.classList.remove('chained'); void root.offsetWidth; root.classList.add('chained');
          root.dataset.chain = Math.min(8, e.n);
          chainBig(root, e.n, e.pct); if (e.n >= 3) XV.shake(shk, e.n >= 4);
          if (e.n >= 6) setTimeout(() => XV.shake(shk, true), 260);   // 6연계부터 두 번 흔든다
          sfx.crit(); logEl.textContent = '';   // 연계 큰 글씨가 같은 자리에 뜬다
        }
        else if (e.type === 'skill') {
          const F = els[e.id].f, SK = SKILLS[F.skill];
          if (F.side === 'a') { if (b.t - chainAt > CHAIN_WIN) chainN = 0; chainAt = b.t; }
          theme = skillTheme(F.skill, SK); themeUntil = b.t + 0.05;
          sfx.theme(theme);
          brushCut(root, portrait(F.art || (F.side === 'a' ? unitArtKey(s, F.tid, F.atier ?? F.tier ?? 0) : F.tid), { nation: F.nation || 'enemy', cls: F.cls, mark: F.mark }), esc(SK.name), esc(F.name), F.side === 'e', theme);
          XV.skillFx(root, theme, F.side === 'e');
          blink(els[e.id].el, 'atk', 700); blink(els[e.id].el, 'skl', 650);
          fxBox.innerHTML = '';
          logEl.textContent = `${F.name} — 필살기`;
        } else if (e.type === 'end') finish(e.result);
      }
    };
    let coach = host || mirror || s.player.tutSkill ? 2 : 0;   // 0 기다림, 1 짚는 중, 2 끝
    const paint = () => {
      for (const id in els) {
        const o = els[id], { f, hp, sp, el } = o;
        if (o.shown !== f.hp) { o.shown = f.hp; hp.style.width = (100 * f.hp / f.maxHp) + '%'; if (o.hpg) o.hpg.style.width = (100 * Math.max(0, f.hp) / f.maxHp) + '%'; o.hpn.textContent = Math.max(0, Math.round(f.hp)); el.classList.toggle('low', f.hp > 0 && f.hp < f.maxHp * 0.3); }
        if (sp) { sp.style.width = f.sp + '%'; el.classList.toggle('ready', f.side === 'a' && mine(f) && canSkill(f) && !b.over); }
        if (coach === 0 && el.classList.contains('ready') && !b.autoSkill) {   // 첫 전투: 처음 금빛이 된 카드를 짚어 준다 (한 번만)
          coach = 1; el.classList.add('coach');
          const d = document.createElement('div'); d.className = 'bt-coach'; d.textContent = '▼ 금빛으로 빛나는 내 카드를 눌러 필살기!';
          root.querySelector('.bt-mid')?.append(d);
        }
      }
      const cw = !b.over && b.t - chainAt <= CHAIN_WIN;   // 연계 창: 지금 쓰면 이어진다
      root.classList.toggle('chainwin', cw);
      if (cw) root.style.setProperty('--cw', Math.max(0, 1 - (b.t - chainAt) / CHAIN_WIN));
    };
    const loop = now => {
      if (done) return;
      let dt = Math.min(0.1, (now - last) / 1000) * pref.speed; last = now;
      if (now < freezeUntil) dt = 0; else if (now < slowUntil) dt *= .3;
      if (mirror) {   // 방장이 보낸 사건을 그대로 재생하고 체력·기력을 맞춘다
        for (const fr of mirror.take()) {
          for (const e of fr.ev || []) if (e.type === 'spawn' && e.f && !b.enemies.some(x => x.id === e.id)) b.enemies.push(e.f);
          for (const [id, hp, sp] of fr.st || []) { const f = b.allies.find(x => x.id === id) || b.enemies.find(x => x.id === id); if (f) { f.hp = hp; f.sp = sp; } }
          b.t = fr.t || b.t;
          const fid = id => b.allies.find(x => x.id === id) || b.enemies.find(x => x.id === id);
          for (const e of fr.ev || []) {   // 전투 기록(준 피해·받은 피해·치료)도 따라 쌓는다
            if (e.type === 'hit') { const a = fid(e.from), t = fid(e.to); if (a) a.dealt = (a.dealt || 0) + e.dmg; if (t) t.taken = (t.taken || 0) + e.dmg; }
            if (e.type === 'heal' && e.from) { const a = fid(e.from); if (a) a.healed = (a.healed || 0) + e.amt; }
          }
          handle(fr.ev || []);
          if (done) return;
        }
        if (mirror.gone()) { finish('lose'); return; }
      } else {
        if (host) for (const fid of host.poll()) { const ev = useSkill(b, fid); handle(ev); host.push(ev); }
        while (dt > 0 && !b.over) { const d = Math.min(0.05, dt); const ev = step(b, d); handle(ev); host?.push(ev); dt -= d; }
        host?.flush(b);
      }
      paint();
      if (!done) requestAnimationFrame(loop);
    };
    root.querySelectorAll('.ft.a').forEach(el => el.onclick = () => {
      const f = b.allies.find(x => x.id === el.dataset.id);
      if (!f || !mine(f)) return;
      if (!canSkill(f)) { blink(el, 'nope', 320); return; }
      blink(el, 'tapd', 260); navigator.vibrate?.(18);
      if (coach === 1) { coach = 2; s.player.tutSkill = 1; root.querySelectorAll('.coach').forEach(x => x.classList.remove('coach')); root.querySelector('.bt-coach')?.remove(); }
      if (mirror) { if (canSkill(f)) mirror.skill(f.id); return; }
      const ev = useSkill(b, el.dataset.id); handle(ev); host?.push(ev);
    });
    if (!mirror) root.querySelector('[data-c="speed"]').onclick = ev => { pref.speed = pref.speed % 3 + 1; ev.target.textContent = pref.speed + '배속'; ev.target.classList.toggle('on', pref.speed > 1); savePref(); };
    if (!ctx?.live) root.querySelector('[data-c="auto"]').onclick = ev => { pref.auto = !pref.auto; if (host || mirror) { for (const f of b.allies) if (f.owner === me) f.auto = pref.auto; mirror?.auto(pref.auto); } else b.autoSkill = pref.auto; ev.target.textContent = `자동 필살 ${pref.auto ? '켬' : '끔'}`; ev.target.classList.toggle('on', pref.auto); savePref(); };
    root.querySelector('[data-c="chain"]')?.addEventListener('click', ev => { pref.chain = !pref.chain; ev.target.textContent = `연속 사냥 ${pref.chain ? '켬' : '끔'}`; ev.target.classList.toggle('on', pref.chain); savePref(); });
    root.querySelector('[data-c="skip"]')?.addEventListener('click', () => { if (!done) finish(runToEnd(b)); });

    async function finish(result) {
      if (done) return;
      done = true; paint();
      const win = result === 'win';
      root.classList.add(win ? 'won' : 'lost');   // 이긴 쪽 카드가 뛰어오른다 (v0.25)
      await new Promise(r => setTimeout(r, 450));
      root.classList.remove('danger'); XV.stamp(root, win);
      win ? sfx.victory() : sfx.lose();
      await new Promise(r => setTimeout(r, 1100));
      if (custom) {   // 온라인 대전·원정: 보통 보상·부상 정산 없이 결과만
        const rec = recordBattle(s, title, win, b);
        root.hidden = true; root.innerHTML = ''; root.className = '';
        const out = await custom(win, b);
        await modal((out?.html || `<h3>${win ? '승리' : '패배'}</h3>`) + rankHtml(rec));
        resolve(out); return;
      }
      const survivors = b.allies.filter(f => f.uid != null).map(f => ({ uid: f.uid, hp: f.hp }));
      if (ctx) ctx.foeHp = b.enemies.map(f => ({ max: f.maxHp, hp: f.hp, boss: f.boss }));   // 주간 강적: 깎은 체력
      const rec = recordBattle(s, title, win, b);
      const out = resolveBattle(s, ctx, win, enemies.concat(b.extra), survivors);
      for (const h of BATTLE_HOOKS) h(s, ctx, win, out);
      root.hidden = true; root.innerHTML = ''; root.className = '';
      let html;
      if (win) {
        html = `<h3>승리</h3><p>경험치 +${out.exp}${out.bonus ? ` <small class="gold">(${out.bonus.join(' · ')})</small>` : ''} · ${won(out.gold)} 획득</p>`;
        { const bf = b.enemies.find(f => f.boss && f.hp <= 0); if (bf) html = `<div class="vboss"><div class="vpt">${portrait(bf.art || bf.tid, { nation: 'enemy', cls: bf.cls })}</div><i class="vstamp">討</i><b>${esc(bf.name)} 토벌</b></div>` + html; }
        if (out.merit) html += `<p class="gold">전공 +${out.merit}</p>`;
        if (out.ups.length) html += upsHtml(out.ups);
        if (out.mats && Object.keys(out.mats).length) html += `<p>재료: ${Object.entries(out.mats).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ')}</p>`;
        if (out.notes?.length) html += out.notes.map(n => `<p class="gold">${esc(n)}</p>`).join('');
        html += itemsHtml(out.items);
        html += rankHtml(rec);
        if (out.seal) html += `<p class="gold">「${esc(UNITS[out.seal].name)}의 봉인석」을 얻었다! 일행 › 치료에서 해봉하면 용병이 된다.</p>`;
      } else {
        html = `<h3>패배</h3><p>일행이 부상을 입고 물러났다.${out.lost ? ` 노자 ${won(out.lost)}을 잃었다.` : ''}</p>${out.stageDown ? '<p class="dim2">사냥터 단계가 하나 내려갔다. 적이 조금 약해진다.</p>' : ''}<p class="muted">의원이나 여관에서 몸을 추스르자.</p>`;
        if (out.notes?.length) html += out.notes.map(n => `<p class="gold">${esc(n)}</p>`).join('');
        html += rankHtml(rec);
      }
      const big = win && out.ups.filter(u => !u.bench);
      if (big?.length) {
        const h = big.find(u => u.hero) || big[0];
        const order = [...big].sort((a, b) => (b.hero ? 1 : 0) - (a.hero ? 1 : 0));
        const cards = order.map(x => { const u = s.units.find(v => v.uid === x.uid); const key = u ? unitArtKey(s, u.tid, artTier(u)) : x.tid;
          return `<div class="lvc">${portrait(key, UNITS[x.tid] || {})}<b>${esc(x.name)}</b><span>Lv${x.from}→<em>Lv${x.lv}</em></span></div>`; }).join('');
        levelUpFx('레벨 업!', `${h.name} Lv${h.lv}${big.length > 1 ? ` 외 ${big.length - 1}명` : ''}`, cards);
        await new Promise(r => setTimeout(r, 1800));
      }
      const v = await resultModal(html, win && next, win && next && nextWhy ? nextWhy(out) : null, win && bossBtn ? bossBtn(out) : null, win && next ? chainHold(s, out) : null);
      out.next = v === 'next'; out.boss = v === 'boss';
      resolve(out);
    }
    fit(); setTimeout(fit, 60);
    const onRz = () => { if (done) removeEventListener('resize', onRz); else fit(); }; addEventListener('resize', onRz);
    requestAnimationFrame(loop);
  });
}
