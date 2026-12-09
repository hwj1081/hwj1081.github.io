// 전투 화면
import { FACTIONS } from './data.js';
import { SKILLS, UNITS, MATS } from './data.js';
import { createBattle, step, useSkill, canSkill, runToEnd } from './battle.js';
import { partyUnits, resolveBattle, BATTLE_HOOKS } from './engine.js';
import { portrait, unitArtKey, cityArtUrl } from './art.js';
import * as XV from './visual.js';
import { HUNTS } from './data.js';
import { sfx } from './fx.js';
import { play as music } from './music.js';
import { $, esc, modal, won } from './kit.js';

let pref = { speed: 1, auto: false };
try { pref = { ...pref, ...JSON.parse(localStorage.getItem('cheonsang.battle') || '{}') }; } catch (e) { /* */ }
const savePref = () => { try { localStorage.setItem('cheonsang.battle', JSON.stringify(pref)); } catch (e) { /* */ } };

function card(s, f) {
  const key = f.side === 'a' ? unitArtKey(s, f.tid, f.tier || 0) : f.tid;
  const info = { nation: f.nation || 'enemy', cls: f.cls, mark: f.mark };
  return `<button class="ft ${f.side} ${f.boss ? 'boss' : ''} ${f.row === 'b' ? 'back' : ''}" data-id="${f.id}" ${f.side === 'e' ? 'tabindex="-1"' : ''}>
    ${portrait(key, info)}${f.side === 'a' ? `<span class="rowb">${f.row === 'b' ? '뒷줄' : '앞줄'}</span>` : ''}
    <div class="nm">${esc(f.name)}${f.lv ? ` <span class="dim2">Lv${f.lv}</span>` : ''}<div class="hp"><i></i></div>${f.side === 'a' ? '<div class="spb"><i></i></div>' : ''}</div>
  </button>`;
}

// 전투 기록: 최근 다섯 판의 피해량 (상단 탭 '지난 전투')
export function recordBattle(s, title, win, b) {
  const rec = { title, day: s.day, win, allies: b.allies.map(f => ({ name: f.name, dealt: Math.round(f.dealt || 0), taken: Math.round(f.taken || 0) })) };
  s.battleLog = [rec, ...(s.battleLog || [])].slice(0, 5);
  return rec;
}
export function rankHtml(rec) {
  const top = Math.max(1, ...rec.allies.map(a => a.dealt));
  const list = [...rec.allies].sort((x, y) => y.dealt - x.dealt);
  return `<div class="dmgrank">${list.map((a, i) => `<div class="dr"><span>${i === 0 && a.dealt ? '★ ' : ''}${esc(a.name)}</span><i style="width:${Math.round(100 * a.dealt / top)}%"></i><b class="num">${a.dealt.toLocaleString()}</b></div>`).join('')}</div>`;
}

export function runBattle(s, { title, enemies, ctx }) {
  music('battle');
  return new Promise(resolve => {
    const b = createBattle(s, partyUnits(s), enemies);
    b.autoSkill = pref.auto;
    const root = $('#battle');
    const bgCity = ctx?.hunt ? HUNTS[ctx.hunt]?.city : (s.player.travel ? s.player.travel.to : s.player.city);
    const bgUrl = cityArtUrl(bgCity);
    root.innerHTML = `${bgUrl ? `<div class="bt-bg" style="background-image:url(${bgUrl})"></div>` : ''}
      <div class="bt-top"><span class="ttl">${esc(title)}</span><span class="dim2">상성 보병›기병›원거리›보병</span></div>
      <div class="side foes">${b.enemies.map(f => card(s, f)).join('')}</div>
      <div class="bt-mid"><div class="bt-emb">戰</div><div class="bt-fx"></div><div class="bt-log"></div></div>
      <div class="side allies">${b.allies.map(f => card(s, f)).join('')}</div>
      <div class="hint">금빛으로 빛나는 아군 카드를 누르면 필살기!</div>
      <div class="bt-ctl">
        <button data-c="speed" class="${pref.speed > 1 ? 'on' : ''}">${pref.speed}배속</button>
        <button data-c="auto" class="${pref.auto ? 'on' : ''}">자동 필살 ${pref.auto ? '켬' : '끔'}</button>
        <button data-c="skip">건너뛰기</button>
      </div>`;
    root.hidden = false;
    const els = {};
    const reg = f => { const el = root.querySelector(`[data-id="${f.id}"]`); els[f.id] = { el, hp: el.querySelector('.hp i'), sp: el.querySelector('.spb i'), f }; };
    for (const f of [...b.allies, ...b.enemies]) reg(f);
    const foesEl = root.querySelector('.side.foes');
    const fxBox = root.querySelector('.bt-fx'), logEl = root.querySelector('.bt-log');
    { const bd = b.bond, parts = [];   // 인연 알림
      if (bd?.nation) parts.push(`${FACTIONS[bd.nation.f]?.name || ''} ${bd.nation.n}명 · 공방 +${Math.round(bd.nation.pct * 100)}%`);
      for (const x of bd?.bonds || []) parts.push(`인연 「${x.name}」 ${x.desc}`);
      if (parts.length) logEl.innerHTML = parts.map(t => `<div class="bondline">${esc(t)}</div>`).join(''); }
    let last = performance.now(), done = false, lastSound = 0;

    const float = (id, text, cls) => {
      const d = document.createElement('div'); d.className = 'dmg ' + cls; d.textContent = text;
      els[id].el.appendChild(d); setTimeout(() => d.remove(), 800);
    };
    const handle = evs => {
      for (const e of evs) {
        if (e.type === 'hit') {
          const t = els[e.to]; t.el.classList.remove('hitme'); void t.el.offsetWidth; t.el.classList.add('hitme');
          const a = els[e.from].el; a.classList.add('act'); setTimeout(() => a.classList.remove('act'), 180);
          float(e.to, e.crit ? `${e.dmg}!` : e.dmg, e.crit ? 'crit' : e.adv > 1 ? 'adv' : e.adv < 1 ? 'weak' : '');
          XV.slash(t.el, e.adv > 1 || e.skill || e.crit);
          if (e.skill && els[e.from].f.side === 'e' && els[e.from].f.boss) XV.shake(root, true);
          else if (e.adv > 1 && Math.random() < 0.5) XV.shake(root, false);
          if (e.tag) float(e.from, e.tag, 'heal');
          const now = performance.now();
          if (now - lastSound > 70) { (e.adv > 1 || e.skill ? sfx.crit : sfx.hit)(); lastSound = now; }
        } else if (e.type === 'heal') float(e.id, '+' + e.amt, 'heal');
        else if (e.type === 'dot') { float(e.id, e.dmg, 'poison'); }
        else if (e.type === 'spawn') {
          const f = b.enemies.find(x => x.id === e.id);
          foesEl.insertAdjacentHTML('beforeend', card(s, f)); reg(f);
          foesEl.classList.toggle('many', b.enemies.length > 4);
          els[e.id].el.classList.add('spawned'); logEl.textContent = `${f.name}이(가) 나타났다!`;
        }
        else if (e.type === 'buff' || e.type === 'tag') float(e.id, e.text, 'heal');
        else if (e.type === 'charge') {
          els[e.id].el.classList.add('charging'); sfx.gong(); root.classList.add('danger');
          fxBox.innerHTML = '<div class="bt-warn">큰 공격 준비!<small>필살기로 끊어라</small></div>';
          logEl.textContent = `${els[e.id].f.name}이(가) 힘을 모은다`;
        } else if (e.type === 'stagger') {
          els[e.id].el.classList.remove('charging'); root.classList.remove('danger'); float(e.id, '끊었다!', 'adv'); sfx.crit(); XV.shake(root, true);
          fxBox.innerHTML = '<div class="bt-skill">끊었다!</div>'; logEl.textContent = '큰 공격을 막아냈다';
        } else if (e.type === 'heavy') {
          els[e.id].el.classList.remove('charging'); root.classList.remove('danger'); XV.shake(root, true);
          fxBox.innerHTML = '<div class="bt-skill e">일격</div>'; logEl.textContent = `${els[e.id].f.name}의 일격!`;
        } else if (e.type === 'enrage') {
          els[e.id].el.classList.add('enraged'); float(e.id, '분노', 'weak'); logEl.textContent = `${els[e.id].f.name}이(가) 분노했다`;
        }
        else if (e.type === 'die') { els[e.id].el.classList.add('dead'); if (!e.fled) XV.shake(root, false); logEl.textContent = `${els[e.id].f.name} ${e.fled ? '달아남' : '쓰러짐'}`; }
        else if (e.type === 'skill') {
          sfx.skill();
          { const F = els[e.id].f; XV.cutin(root, portrait(F.side === 'a' ? unitArtKey(s, F.tid, F.tier || 0) : F.tid, { nation: F.nation || 'enemy', cls: F.cls, mark: F.mark }), esc(SKILLS[F.skill].name), F.side === 'e'); }
          fxBox.innerHTML = `<div class="bt-skill ${e.side === 'e' ? 'e' : ''}">${esc(SKILLS[els[e.id].f.skill].name)}</div>`;
          logEl.textContent = `${els[e.id].f.name}의 필살기!`;
        } else if (e.type === 'end') finish(e.result);
      }
    };
    const paint = () => {
      for (const id in els) {
        const { f, hp, sp, el } = els[id];
        hp.style.width = (100 * f.hp / f.maxHp) + '%';
        if (sp) { sp.style.width = f.sp + '%'; el.classList.toggle('ready', canSkill(f) && !b.over); }
      }
    };
    const loop = now => {
      if (done) return;
      let dt = Math.min(0.1, (now - last) / 1000) * pref.speed; last = now;
      while (dt > 0 && !b.over) { const d = Math.min(0.05, dt); handle(step(b, d)); dt -= d; }
      paint();
      if (!done) requestAnimationFrame(loop);
    };
    root.querySelectorAll('.ft.a').forEach(el => el.onclick = () => handle(useSkill(b, el.dataset.id)));
    root.querySelector('[data-c="speed"]').onclick = ev => { pref.speed = pref.speed % 3 + 1; ev.target.textContent = pref.speed + '배속'; ev.target.classList.toggle('on', pref.speed > 1); savePref(); };
    root.querySelector('[data-c="auto"]').onclick = ev => { pref.auto = !pref.auto; b.autoSkill = pref.auto; ev.target.textContent = `자동 필살 ${pref.auto ? '켬' : '끔'}`; ev.target.classList.toggle('on', pref.auto); savePref(); };
    root.querySelector('[data-c="skip"]').onclick = () => { if (!done) finish(runToEnd(b)); };

    async function finish(result) {
      if (done) return;
      done = true; paint();
      const win = result === 'win';
      await new Promise(r => setTimeout(r, 450));
      root.classList.remove('danger'); XV.stamp(root, win);
      win ? sfx.win() : sfx.lose();
      await new Promise(r => setTimeout(r, 1100));
      const survivors = b.allies.map(f => ({ uid: f.uid, hp: f.hp }));
      if (ctx) ctx.foeHp = b.enemies.map(f => ({ max: f.maxHp, hp: f.hp, boss: f.boss }));   // 주간 강적: 깎은 체력
      const rec = recordBattle(s, title, win, b);
      const out = resolveBattle(s, ctx, win, enemies.concat(b.extra), survivors);
      for (const h of BATTLE_HOOKS) h(s, ctx, win, out);
      root.hidden = true; root.innerHTML = ''; root.className = '';
      let html;
      if (win) {
        html = `<h3>승리</h3><p>경험치 +${out.exp} · ${won(out.gold)} 획득</p>`;
        if (out.merit) html += `<p class="gold">전공 +${out.merit}</p>`;
        if (out.ups.length) html += `<p>${out.ups.map(u => `${esc(u.name)} Lv${u.lv}`).join(', ')} 레벨 업!</p>`;
        if (out.mats && Object.keys(out.mats).length) html += `<p>재료: ${Object.entries(out.mats).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ')}</p>`;
        if (out.notes?.length) html += out.notes.map(n => `<p class="gold">${esc(n)}</p>`).join('');
        html += rankHtml(rec);
        if (out.seal) html += `<p class="gold">「${esc(UNITS[out.seal].name)}의 봉인석」을 얻었다! 의원·절에서 해봉하면 용병이 된다.</p>`;
      } else {
        html = `<h3>패배</h3><p>일행이 부상을 입고 물러났다.${out.lost ? ` 노자 ${won(out.lost)}을 잃었다.` : ''}</p><p class="muted">의원이나 여관에서 몸을 추스르자.</p>`;
        if (out.notes?.length) html += out.notes.map(n => `<p class="gold">${esc(n)}</p>`).join('');
        html += rankHtml(rec);
      }
      await modal(html);
      resolve(out);
    }
    requestAnimationFrame(loop);
  });
}
