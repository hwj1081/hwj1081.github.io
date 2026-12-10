// 출전 편성 화면과 전투 재생 화면
import { h, icon, fmt, modal, toast, fill } from './dom.js';
import { officerById, UNITS, STAT_NAMES } from '../data/officers.js';
import { cityById, TERRAIN, neighbors as neighborsOf } from '../data/cities.js';
import { fac } from '../data/factions.js';
import { SKILLS } from '../data/skills.js';
import { burst, shake, flash, buzz, particles } from '../fx.js';
import { portrait, battleArt, emblem, cityArt } from '../art.js';
import { ROWS, FORMATIONS, formationOk, attackers, defenseOf, predict, unitMul, UNIT_NOTE, battleTitle, bestPlan } from '../engine/battle.js';
import { cityFx } from '../engine/domestic.js';
import { j } from '../josa.js';
import { level, levelName } from '../engine/diplomacy.js';
import { sfx, music } from '../audio.js';
import { tip } from './advisor.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
// 전투 재생 빠르기: normal | fast | result(결과만). 기기에 기억한다
const PLAY_KEY = 'ta-battle-play';
const playMode = () => { try { return localStorage.getItem(PLAY_KEY) || 'normal'; } catch { return 'normal'; } };
const setPlayMode = v => { try { localStorage.setItem(PLAY_KEY, v); } catch { /* 저장 못 함 */ } };
const PLAY_NAME = { normal: '보통', fast: '빠르게', result: '결과만' };
let skipAll = false;

// 출정할 수 있는 아군 성 (이 적 성과 이어진 곳)
export function attackSources(st, target) {
  return Object.keys(st.cities).filter(id => st.cities[id].owner === st.player
    && cityById[id] && neighborsOf(id).includes(target) && attackers(st, id, st.player).length);
}

// 출전 편성 -----------------------------------------------------------
// preset: 미리 선봉에 둘 장수
export function planBattle(st, from, target, { preset, plan, onDone } = {}) {
  tip(st, 'battle');
  const tc = cityById[target], ts = st.cities[target];
  const def = defenseOf(st, target);
  // 이미 이 성으로 가는 출정 명령이 있으면 그 편성을 불러온다
  // 이 성과 이어진 내 성 모두에서 장수를 모을 수 있다
  const cur = Object.entries(st.orders).filter(([id, o]) => o.cmd === 'attack' && o.target === target);
  const ids = [null, null, null];
  let form = cur[0]?.[1].form || 'atk';
  for (const [id, o] of cur) ids[o.row] = id;
  if (preset && !ids.includes(preset)) ids[ids.indexOf(null) >= 0 ? ids.indexOf(null) : 0] = preset;
  if (plan && !cur.length) { plan.ids.forEach((id, i) => { ids[i] = id; }); form = plan.form; } // 추천이 미리 짠 편성
  const sources = attackSources(st, target);
  const pool = () => sources.flatMap(c => attackers(st, c, st.player));
  const multi = sources.length > 1;
  const cityOf = id => cityById[st.officers[id].city].name;
  const odds = (list, f = form, n = 24) => list.some(Boolean) ? predict(st, { atk: { fid: st.player, from: st.officers[list.find(Boolean)].city, ids: list, form: f }, def }, n) : 0;
  let lastP = null;
  let close;
  const box = h('div', { class: 'plan' });
  const frontUnit = def.ids.length ? officerById[def.ids[0]].unit : 'inf';

  function enemyRow() {
    const cells = def.ids.map((id, i) => h('div', { class: 'pc foe' },
      h('img', { src: portrait(officerById[id], true), alt: '' }),
      h('b', {}, officerById[id].name), h('small', {}, `${ROWS[i]} · ${UNITS[officerById[id].unit]} ${fmt(st.officers[id].troops)}`)));
    cells.push(h('div', { class: 'pc foe gar' }, h('img', { src: emblem(def.fid), alt: '' }),
      h('b', {}, def.fid ? '수비대' : '민병대'), h('small', {}, `보병 ${fmt(def.ids.length < 3 ? def.garrison : Math.round(def.garrison / 2))}`)));
    return h('div', { class: 'prow' }, cells);
  }
  function slot(i) {
    const id = ids[i];
    if (!id) return h('div', { class: 'pc slot empty', role: 'button', tabindex: '0', onclick: () => choose(i) }, h('span', { class: 'plus' }, '+'), h('b', {}, ROWS[i]), h('small', {}, '장수를 고른다'));
    const o = officerById[id], live = st.officers[id];
    const m = unitMul(o.unit, frontUnit);
    return h('div', { class: 'pc slot', role: 'button', tabindex: '0', onclick: () => choose(i) },
      h('img', { src: portrait(o, true), alt: '' }),
      h('b', {}, o.name), h('small', {}, `${ROWS[i]} · ${UNITS[o.unit]} ${fmt(live.troops)}`),
      multi ? h('small', { class: 'from' }, cityOf(id)) : null,
      m !== 1 ? h('em', { class: m > 1 ? 'good' : 'bad' }, m > 1 ? '상성 유리' : '상성 불리') : null);
  }
  function choose(i) {
    let c2;
    // 넣었을 때의 이길 확률을 미리 셈해 높은 순서로
    const withP = pool().map(id => { const t = [...ids], k = t.indexOf(id); if (k >= 0) t[k] = t[i]; t[i] = id; return [id, odds(t, form, 10)]; });
    withP.sort((a, b) => b[1] - a[1] || st.officers[b[0]].troops - st.officers[a[0]].troops);
    const pOf = Object.fromEntries(withP);
    const list = withP.map(x => x[0]);
    c2 = modal(h('div', {}, h('h2', {}, `${ROWS[i]}에 누구를`),
      ids[i] ? h('button', { class: 'cmd', onclick: () => { ids[i] = null; c2(); draw(); } }, h('span', { class: 'cn' }, '비우기')) : null,
      list.map(id => {
        const o = officerById[id], live = st.officers[id], k = ids.indexOf(id);
        const ord = st.orders[id];
        return h('button', { class: 'cmd' + (k === i ? ' cur' : ''), onclick: () => { if (k >= 0) ids[k] = ids[i]; ids[i] = id; c2(); draw(); } },
          h('span', { class: 'cn' }, h('img', { class: 'face-s', src: portrait(o, true), alt: '' }), o.name, h('em', {}, `Lv${live.level}`)),
          h('span', { class: 'cs' }, h('b', { class: 'pp ' + (pOf[id] >= 0.65 ? 'hi' : pOf[id] >= 0.4 ? 'mid' : 'lo') }, Math.round(pOf[id] * 100) + '%'), icon(o.unit, 14), fmt(live.troops)),
          h('small', {}, (multi ? `${cityOf(id)} · ` : '') + `무용 ${live.s[0]} · 통솔 ${live.s[1]} · 훈련 ${live.train} · ${UNIT_NOTE[o.unit]}`
            + (k >= 0 && k !== i ? ` · 지금 ${ROWS[k]}` : '') + (ord && ord.cmd !== 'attack' ? ' · 다른 명령을 취소한다' : '')));
      })));
  }
  function draw() {
    const chosen = ids.filter(Boolean);
    const p = odds(ids);
    const dp = lastP == null || !chosen.length ? 0 : Math.round(p * 100) - Math.round(lastP * 100);
    lastP = chosen.length ? p : null;
    const froms = [...new Set(chosen.map(id => st.officers[id].city))];
    const fx = cityFx(st, target);
    fill(box, 
      h('div', { class: 'plan-head', style: { backgroundImage: `url(${battleArt(tc.terrain, (fx.def || 0) > 0 || tc.def >= 4)})` } },
        h('div', {}, h('small', {}, `${(froms.length ? froms : [from]).map(c => cityById[c].name).join(' · ')}에서 출정`), h('h2', {}, `${tc.name} 공략`),
          h('span', {}, `${fac(ts.owner).name} · ${TERRAIN[tc.terrain]} · 방어 ${'■'.repeat(tc.def)}${fx.def ? ` · 성벽 +${fx.def}` : ''}`))),
      ts.owner && level(st, st.player, ts.owner) !== 'hostile' ? h('p', { class: 'warn' }, `${j(fac(ts.owner).name, '과/와')}는 지금 ${levelName(level(st, st.player, ts.owner))} 관계다. 출정하면 전쟁이 된다.`) : null,
      h('h4', { class: 'sec-h' }, '적의 수비'),
      enemyRow(),
      h('h4', { class: 'sec-h' }, '우리 편성', multi ? h('span', { class: 'tag free' }, `이웃 성 ${sources.length}곳에서 모을 수 있다`) : null),
      h('div', { class: 'prow' }, [0, 1, 2].map(slot)),
      h('h4', { class: 'sec-h' }, '진형'),
      h('div', { class: 'seg forms' }, Object.entries(FORMATIONS).map(([k, f]) => h('button', {
        class: k === form ? 'on' : '', disabled: !formationOk(k, tc.terrain), onclick: () => { form = k; draw(); },
      }, f.name))),
      h('p', { class: 'note' }, FORMATIONS[form].desc),
      h('button', { class: 'btn wide auto-form', onclick: autoForm }, '자동 편성 — 이길 확률이 가장 높게'),
      h('p', { class: 'note' }, '선봉이 먼저 맞고, 궁병은 아무 열이나 쏜다. 보병은 기병에, 기병은 궁병에, 궁병은 보병에 강하다. 5합 안에 적을 무너뜨리거나 두 배 넘게 남아야 성을 얻는다. 지면 대개 다치거나 사로잡히고, 드물게 전사한다.'),
      h('div', { class: 'plan-foot' },
      h('div', { class: 'odds' }, h('span', {}, '이길 확률'), h('span', { class: 'meter big ' + (p >= 0.65 ? 'hi' : p >= 0.4 ? 'mid' : 'lo') }, h('i', { style: { width: Math.round(p * 100) + '%' } })),
        h('b', {}, chosen.length ? Math.round(p * 100) + '%' : '-'), dp ? h('em', { class: 'dp ' + (dp > 0 ? 'up' : 'down') }, (dp > 0 ? '+' : '') + dp) : null),
      h('div', { class: 'row2' },
        cur.length ? h('button', { class: 'btn', onclick: () => { for (const [id] of cur) delete st.orders[id]; close(); onDone?.(); } }, '출정 취소') : h('button', { class: 'btn', onclick: () => close() }, '닫기'),
        h('button', { class: 'btn gold', disabled: !chosen.length, onclick: () => {
          for (const [id] of cur) delete st.orders[id];
          ids.forEach((id, row) => { if (id) st.orders[id] = { cmd: 'attack', target, row, form }; });
          toast(`${j(tc.name, '으로/로')} 출정을 명했다. 턴을 넘기면 싸운다.`);
          close(); onDone?.();
        } }, '출정 명령'))));
  }
  function autoForm() {
    const pl = pool();
    if (!pl.length) return;
    const r = bestPlan(st, pl, target);
    if (!r) return;
    ids.splice(0, 3, ...r.ids); form = r.form;
    sfx('coin'); draw();
    toast(r.p >= 0.5 ? `가장 나은 편성: 이길 확률 ${Math.round(r.p * 100)}%` : `가장 나은 편성도 이길 확률이 ${Math.round(r.p * 100)}%뿐이다.`);
  }
  draw();
  close = modal(box, { cls: 'tall' });
}

// 전투 재생 -----------------------------------------------------------
// 플레이어 편이 아래, 상대가 위
export function playBattle(st, b, { onEnd, left: more = 0 } = {}) {
  const mine = b.def === st.player ? 1 : 0;
  const els = [], bars = [], nums = [];
  music('battle');
  const mode = playMode();
  let speed = mode === 'fast' ? 2.5 : 1, skip = mode === 'result' || skipAll;
  const cardEl = (c, i) => {
    const o = c.id && officerById[c.id];
    const img = o ? portrait(o, true) : emblem(c.side === 0 ? b.atk : b.def);
    const bar = h('i', { style: { width: '100%' } }), num = h('small', {}, fmt(c.start));
    const el = h('div', { class: 'bc r-' + c.rank + (o ? '' : ' gar') },
      h('div', { class: 'bc-pt' }, h('img', { src: img, alt: '' }), h('span', { class: 'bc-u' }, icon(c.unit, 12))),
      h('b', {}, c.name), h('span', { class: 'meter tr' }, bar), num);
    els[i] = el; bars[i] = bar; nums[i] = num;
    return el;
  };
  const rows = [0, 1].map(s => h('div', { class: 'bf-row ' + (s === mine ? 'me' : 'foe') },
    b.cards.map((c, i) => c.side === s ? cardEl(c, i) : null).filter(Boolean)));
  const fxLayer = h('div', { class: 'bf-fx' });
  const roundEl = h('div', { class: 'bf-round' });
  const mor = [0, 1].map(() => h('i', { style: { width: '100%' } }));
  const sideHead = s => h('div', { class: 'bf-side' }, h('img', { src: emblem(s === 0 ? b.atk : b.def), alt: '' }),
    h('span', {}, fac(s === 0 ? b.atk : b.def).name), h('span', { class: 'meter mor' }, mor[s]));
  const speedBtn = h('button', { class: 'btn small', onclick: () => { const m = speed === 1 ? 'fast' : 'normal'; speed = m === 'fast' ? 2.5 : 1; setPlayMode(m); speedBtn.textContent = '속도: ' + PLAY_NAME[m]; } }, '속도: ' + PLAY_NAME[speed === 1 ? 'normal' : 'fast']);
  const scr = h('section', { class: 'battle', style: { backgroundImage: `url(${battleArt(b.terrain, b.siege)})` } },
    h('header', { class: 'bf-top' }, h('b', {}, battleTitle(b)), roundEl),
    sideHead(1 - mine), rows[1 - mine], fxLayer, rows[mine], sideHead(mine),
    h('footer', { class: 'bf-ctl' }, speedBtn, h('button', { class: 'btn small', onclick: () => { skip = true; } }, '건너뛰기'),
      more ? h('button', { class: 'btn small', onclick: () => { skip = true; skipAll = true; } }, `모두 건너뛰기 (${more + 1})`) : null));
  document.body.append(scr);
  requestAnimationFrame(() => scr.classList.add('in'));

  const wait = ms => skip ? Promise.resolve() : sleep(ms / speed);
  const setTroops = (i, n) => { bars[i].style.width = Math.max(0, n / b.cards[i].start * 100) + '%'; nums[i].textContent = fmt(Math.max(0, n)); };
  function float(i, text, cls = '') {
    if (skip) return;
    const r = els[i].getBoundingClientRect(), R = scr.getBoundingClientRect();
    const f = h('span', { class: 'float ' + cls, style: { left: (r.left - R.left + r.width / 2) + 'px', top: (r.top - R.top + r.height * 0.35) + 'px' } }, text);
    scr.append(f); setTimeout(() => f.remove(), 1100 / speed);
  }
  function ribbon(text, sub) {
    if (skip) return;
    const rb = h('div', { class: 'ribbon' }, h('b', {}, text), sub ? h('small', {}, sub) : null);
    fxLayer.replaceChildren(rb); setTimeout(() => rb.remove(), 1100 / speed);
  }
  async function lunge(a, t) {
    if (skip) return;
    const A = els[a].getBoundingClientRect(), T = els[t].getBoundingClientRect();
    const dx = (T.left - A.left) * 0.45, dy = (T.top - A.top) * 0.45;
    els[a].style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`; els[a].classList.add('act');
    await wait(220);
    els[t].classList.add('hurt');
    els[a].style.transform = '';
    setTimeout(() => { els[t].classList.remove('hurt'); els[a].classList.remove('act'); }, 260 / speed);
  }
  // 기술 컷인: 장수 초상이 비스듬한 띠를 타고 들어오고 기술 이름이 크게 찍힌다
  async function cutin(e) {
    const c = b.cards[e.a], o = c.id && officerById[c.id];
    if (skip) return;
    if (!o || document.documentElement.dataset.fx === 'off') { ribbon(SKILLS[e.skill]?.name || e.skill, c.name); await wait(750); return; }
    const foe = c.side !== mine;
    const el = h('div', { class: 'cutin' + (foe ? ' foe' : '') },
      h('div', { class: 'ci-band' }, h('img', { src: portrait(o), alt: '' }), h('div', { class: 'ci-lines' })),
      h('div', { class: 'ci-text' }, h('small', {}, c.name), h('b', {}, SKILLS[e.skill]?.name || e.skill)));
    scr.append(el);
    sfx('skill'); buzz(foe ? 15 : [10, 30, 25]);
    flash(scr, foe ? 'rgba(255,80,40,.5)' : 'rgba(255,220,140,.6)', 600);
    setTimeout(() => shake(scr, 7, 320), 380 / speed);
    await wait(1150);
    el.classList.add('out');
    setTimeout(() => el.remove(), 300);
  }
  async function duel(e) {
    const A = b.cards[e.a], B = b.cards[e.t], W = e.win;
    if (skip) { setTroops(e.lose, b.cards[e.lose].start); return; }
    const big = c => h('div', { class: 'dz' }, h('img', { src: portrait(officerById[c.id]), alt: '' }), h('b', {}, c.name), h('small', {}, `무용 ${c.s[0]}`));
    const ov = h('div', { class: 'duel' }, h('h3', {}, '일기토!'), h('div', { class: 'dz-row' }, big(A), h('span', { class: 'vs' }, '對'), big(B)));
    scr.append(ov);
    sfx('whoosh');
    await wait(900);
    // 맞부딪힘
    const R0 = scr.getBoundingClientRect(), vs = ov.querySelector('.vs').getBoundingClientRect();
    ov.classList.add('clash'); sfx('sword'); setTimeout(() => sfx('sword'), 160 / speed);
    burst(scr, vs.left - R0.left + vs.width / 2, vs.top - R0.top + vs.height / 2, { n: 40, speed: 7, life: 40, size: 3 });
    flash(scr, 'rgba(255,240,210,.7)', 400); shake(scr, 10, 380); buzz([20, 40, 20]);
    await wait(700);
    ov.querySelectorAll('.dz')[e.win === e.a ? 1 : 0].classList.add('lost');
    ov.querySelector('h3').textContent = `${b.cards[W].name} 승리!`;
    await wait(1100);
    ov.remove();
  }
  const left = b.cards.map(c => c.start);
  (async () => {
    await wait(500);
    for (const e of b.events) {
      if (e.k === 'round') { if (!skip) sfx('drum'); roundEl.textContent = `제 ${e.r} 합 / ${5}`; ribbon(`제 ${e.r} 합`); await wait(650); }
      else if (e.k === 'skill') { els[e.a].classList.add('cast'); await cutin(e); els[e.a].classList.remove('cast'); }
      else if (e.k === 'hit') {
        await lunge(e.a, e.t);
        if (!skip) sfx('sword');
        left[e.t] = e.left; setTroops(e.t, e.left);
        float(e.t, '−' + fmt(e.dmg), e.skill ? 'crit' : '');
        if (!skip) {
          const r = els[e.t].getBoundingClientRect(), Rr = scr.getBoundingClientRect();
          burst(scr, r.left - Rr.left + r.width / 2, r.top - Rr.top + r.height * 0.4, e.skill ? { n: 26, speed: 5.5 } : { n: 12, speed: 3.5 });
          shake(e.skill || e.down ? scr : els[e.t], e.skill ? 9 : 5);
          if (b.cards[e.t].side === mine) buzz(e.skill ? [20, 30, 20] : 10);
        }
        if (e.down) { els[e.t].classList.add('down'); float(e.t, '패주', 'down'); }
        await wait(380);
      } else if (e.k === 'dodge') { float(e.t, '회피', 'dodge'); await wait(350); }
      else if (e.k === 'rally') { left[e.a] += e.dmg; setTroops(e.a, left[e.a]); float(e.a, '+' + fmt(e.dmg), 'heal'); await wait(400); }
      else if (e.k === 'duel') { await duel(e); left[e.lose] -= e.dmg; setTroops(e.lose, left[e.lose]); }
      else if (e.k === 'end') { e.morale.forEach((m, s) => { mor[s].style.width = Math.max(0, m) + '%'; }); await wait(300); }
    }
    b.cards.forEach((c, i) => { setTroops(i, c.troops); if (!c.alive) els[i].classList.add('down'); });
    await (skip ? Promise.resolve() : sleep(400));
    result();
  })();

  // 성이 넘어갈 때: 도시 그림 위로 이긴 쪽 문장이 내려찍힌다. 누르면 넘어간다
  function conquest(next) {
    if (skipAll || (skip && document.documentElement.dataset.fx === 'off')) return next();
    const city = cityById[b.city], mineWon = b.win === mine;
    const ov = h('div', { class: 'conquest' + (mineWon ? ' win' : ' lose') },
      h('img', { class: 'cq-city', src: cityArt(city), alt: '' }),
      h('img', { class: 'cq-emb', src: emblem(b.atk), alt: '' }),
      h('div', { class: 'cq-text' }, h('b', {}, `${city.name} 함락`), h('small', {}, `${fac(b.atk).name}의 깃발이 올랐다`)));
    scr.append(ov);
    sfx('fall'); if (mineWon) setTimeout(() => sfx('fanfare'), 700);
    const stop = particles(ov, mineWon ? 'gold' : 'embers', { density: 1.2 });
    setTimeout(() => { shake(scr, 12, 450); flash(ov, mineWon ? 'rgba(255,230,160,.7)' : 'rgba(255,90,40,.6)', 600); buzz([40, 60, 80]); }, 560);
    let done = false;
    const end = () => { if (done) return; done = true; ov.classList.add('out'); setTimeout(() => { stop(); ov.remove(); }, 400); next(); };
    ov.addEventListener('click', end);
    setTimeout(end, 2600);
  }
  function result() {
    const won = b.win === mine;
    const taken = b.win === 0;
    if (taken && !result.shown) { result.shown = true; scr.querySelector('.bf-ctl')?.remove(); return conquest(result); }
    sfx(won ? 'shout' : 'drum'); if (won) setTimeout(() => sfx('fanfare'), 300);
    buzz(won ? [30, 60, 30] : 80);
    const fateTxt = { injured: '부상', captured: '포로', dead: '전사', ok: '무사' };
    const people = b.cards.filter(c => c.id).map(c => h('div', { class: 'fate f-' + (b.fates?.[c.id] || 'ok') },
      h('img', { class: 'face-s', src: portrait(officerById[c.id], true), alt: '' }),
      h('span', {}, c.name), h('small', {}, `${fmt(c.start)} → ${fmt(c.troops)}`), h('b', {}, fateTxt[b.fates?.[c.id] || 'ok'])));
    const scroll = h('div', { class: 'scroll-res' },
      h('h2', { class: won ? 'win' : 'lose' }, won ? '승리' : '패배'),
      h('p', { class: 'sub' }, taken ? `${cityById[b.city].name}에 ${fac(b.atk).name}의 깃발이 올랐다.` : `${cityById[b.city].name}의 성문은 굳게 닫혀 있었다.`),
      h('div', { class: 'fates' }, people),
      b.lines?.length ? h('ul', { class: 'rep' }, b.lines.map(t => h('li', {}, t))) : null,
      h('p', { class: 'note' }, '싸운 장수는 모두 경험치를 얻었다.'),
      (() => { const t = h('button', { class: 'btn small ghost play-mode', onclick: () => { const m = playMode() === 'result' ? 'normal' : 'result'; setPlayMode(m); t.textContent = playLabel(); } }, playLabel()); return t; })(),
      h('button', { class: 'btn gold wide', onclick: () => { scr.classList.remove('in'); setTimeout(() => scr.remove(), 250); music('map'); onEnd?.(); } }, '확인'));
    scr.querySelector('.bf-ctl')?.remove();
    const back = h('div', { class: 'res-back' }, scroll);
    scr.append(back);
    particles(back, won ? 'gold' : 'ash', { density: 0.7 });
  }
}

const playLabel = () => playMode() === 'result' ? '다음 전투부터 재생 보기' : '다음 전투부터 결과만 보기';

// 여러 전투를 차례로 재생
export async function playBattles(st, list, done) {
  skipAll = false;
  for (let i = 0; i < list.length; i++) await new Promise(r => playBattle(st, list[i], { onEnd: r, left: list.length - 1 - i }));
  skipAll = false;
  done?.();
}
