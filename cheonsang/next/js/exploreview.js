// 견문(見聞) v0.29 화면: 장터 › 견문, 처음 도착한 도시 소개 카드, 명소·사건·숨은 장소 진행 창
import { CITIES, GOODS, UNITS } from './data.js';
import * as E from './engine.js';
import * as X from './explore.js';
import { portrait, cityArtUrl } from './art.js';
import { sfx } from './fx.js';
import { esc, won, toast, modal, modalFree } from './kit.js';
import { itemsHtml } from './battleview.js';
import { sceneArt } from './scenes.js';
import * as EG from './egg.js';
import { needHtml, guideHtml } from './extra.js';

let H = null;   // { getS, render, runBattle, commit, showNews }
export function init(h) { H = h; }
const S = () => H.getS();
const art = (c, title, sub) => sceneArt('city_' + c, { title: esc(title), sub: esc(sub || CITIES[c].name), fallbackUrl: cityArtUrl(c) });
const gotHtml = (got, items) => `${got?.length ? `<div class="exgot">${got.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${itemsHtml(items)}`;
const bonusName = f => X.NATION_BONUS[f]?.text || '';

// ---------------- 처음 도착: 도시 소개 카드 (한 번) ----------------
export async function introCard() {
  const s = S(), c = s.player.city, x = X.ex(s);
  if (s.player.travel || x.intro[c] || !X.INTRO[c]) return;
  x.intro[c] = s.day || 1; H.commit();
  const list = X.sightsHere(c).map(sg => `<li>${esc(sg.name)}${sg.req ? ` <small class="dim2">(${esc(X.reqText(s, c, sg.req) || '열림')})</small>` : ''}</li>`).join('');
  const go = await modalFree(`${art(c, CITIES[c].name, CITIES[c].hanja)}<p class="serif">${esc(X.INTRO[c])}</p>
    <div class="dim2">볼거리</div><ul class="exlist">${list}</ul><p class="dim2">장터 › 견문에서 둘러볼 수 있다. 명소를 보면 이 도시의 사건과 숨은 장소 단서가 생긴다.</p>`,
    [{ label: '견문 보러 가기', cls: 'pri', value: true }, { label: '나중에', value: false }]);
  if (go) { H.setTab('market', 'explore'); H.render(); }
}

// 사건 단계 도우미: 물건이 모자라면 사기, 가야 할 도시가 다르면 길 안내 (v0.33.1)
function helpHtml(c, st) {
  const s = S(), here = s.player.city;
  if (!st || s.player.travel) return '';
  if (st.k === 'visit') return guideHtml(st.c, '마무리하러');
  const goods = st.k === 'goods' ? needHtml(st.g, st.q) : '';
  return goods + (c !== here ? guideHtml(c, st.k === 'goods' ? '챙겨서 바치러' : st.k === 'fight' ? '싸우러' : st.k === 'gold' ? '돈을 보태러' : '') : '');
}
// ---------------- 장터 › 견문 ----------------
export function render() {
  const s = S(), c = s.player.city, x = X.ex(s);
  if (!X.SIGHTS[c]) return '<div class="empty">이 도시에는 볼거리가 없다.</div>';
  let h = `${art(c, CITIES[c].name, '견문')}<p class="serif exintro">${esc(X.INTRO[c])}</p>`;
  // 임진년 사월 부산포 (한 번만)
  if (EG.imjinOpen(s)) h += `<div class="card exev hot"><b>임진년 사월의 포구</b><p>수평선이 이상하게 하얗다. 포구 사람들이 술렁인다.</p><button class="pri" data-act="ex-imjin">바다를 본다</button></div>`;
  // 다른 도시 사건 중 여기서 마무리할 것
  for (const k of X.visitsHere(s, c)) {
    const st = X.eventState(s, k);
    h += `<div class="card exev hot"><b>${esc(st.EV.name)}</b> <small class="dim2">${esc(CITIES[k].name)} 사건</small><p>${esc(X.stepText(s, st.step))}</p>
      <button class="pri" data-act="ex-step" data-c="${k}">마무리하기</button></div>`;
  }
  // 명소
  h += `<div class="sec">명소 ${X.sightsHere(c).filter(sg => x.seen[sg.id]).length}/${X.sightsHere(c).length}</div>`;
  for (const sg of X.sightsHere(c)) {
    const st = X.sightState(s, c, sg);
    h += `<div class="card exsight ${st.done ? 'done' : ''}"><div class="row"><b>${esc(sg.name)}</b>${st.done ? '<span class="tag sp">둘러봄</span>' : ''}</div>
      <p class="dim2">${esc(st.done ? sg.text : sg.text.split('.')[0] + '.')}</p>
      ${st.done ? '' : st.ok ? `<button class="pri" data-act="ex-sight" data-id="${sg.id}">둘러보기 (하루)</button>` : `<button disabled>${esc(st.lock)}</button>`}</div>`;
  }
  // 도시 사건
  const ev = X.eventState(s, c);
  if (ev) {
    h += `<div class="sec">도시 사건</div>`;
    if (!ev.opened) h += `<div class="card dim2">명소를 하나 둘러보면 이 도시의 사건이 생긴다.</div>`;
    else if (ev.done) h += `<div class="card exev done"><b>${esc(ev.EV.name)}</b> <span class="tag sp">해결</span>${X.exAgainDay(s, c) ? `<p class="dim2">장수는 따라나서지 않았다. ${Math.max(0, X.exAgainDay(s, c) - s.day)}일 뒤 사건이 다시 열린다.</p>` : !ev.EV.r.unit || s.units.some(u => u.tid === ev.EV.r.unit) ? `<p class="dim2">${esc(ev.EV.done)}</p>` : ''}</div>`;
    else {
      const err = X.stepCheck(s, c, ev.step);
      const rw = ev.EV.r.unit ? `보상: 공적·돈, 아주 드물게 장수 「${UNITS[ev.EV.r.unit].name}」 합류 (${Math.round(X.EX_JOIN_CHANCE * 100)}% · 일행 최고 Lv${X.EX_JOIN_LV}부터)` : '보상: 돈·상자·공적';
      h += `<div class="card exev"><div class="row"><b>${esc(ev.EV.name)}</b><small class="dim2">${ev.k + 1}/${ev.EV.steps.length}단계</small></div>
        <p>${esc(X.stepText(s, ev.step))}</p><div class="dim2">${esc(rw)}</div>
        ${err ? `<button disabled>${esc(err)}</button>` : `<button class="pri" data-act="ex-step" data-c="${c}">${esc(X.stepLabel(s, ev.step))}</button>`}${helpHtml(c, ev.step)}</div>`;
    }
  }
  // 다른 도시에서 진행 중인 사건: 어디로 가야 하는지·무엇을 챙길지
  const away = Object.keys(X.EVENTS).filter(k => k !== c).map(k => ({ k, st: X.eventState(s, k) }))
    .filter(({ st }) => st.opened && !st.done && !(st.step.k === 'visit' && st.step.c === c));
  if (away.length) h += `<div class="sec">다른 도시 사건 ${away.length}</div>` + away.map(({ k, st }) => `<div class="card exev"><div class="row"><b>${esc(st.EV.name)}</b><small class="dim2">${esc(CITIES[k].name)} · ${st.k + 1}/${st.EV.steps.length}단계</small></div>
      <div class="dim2">${esc(X.stepLabel(s, st.step))}</div>${helpHtml(k, st.step)}</div>`).join('');
  // 숨은 장소
  const hd = X.hiddenState(s, c);
  h += `<div class="sec">숨은 장소</div>`;
  if (hd.done) h += `<div class="card exhid done"><b>${esc(hd.H.name)}</b> <span class="tag sp">탐사함</span></div>`;
  else if (hd.clue) h += `<div class="card exhid"><b>${esc(hd.H.name)}</b><p class="dim2">단서를 얻었다. 세 갈림길을 지나야 한다. 함정·보물·싸움이 섞여 있다.</p>
      <button class="pri" data-act="ex-hid" data-c="${c}">${hd.run ? '탐사 이어 가기' : '탐사하러 가기 (하루)'}</button></div>`;
  else {
    const all = X.sightsHere(c).every(sg => x.seen[sg.id]);
    h += `<div class="card exhid dim2">??? — 명소나 사건에서 단서를 얻으면 열린다.${all ? `<br><button data-act="ex-clue" data-c="${c}">주점에서 단서 사기 (${won(X.clueCost(s))})</button>` : ''}</div>`;
  }
  // 나라 견문
  const np = X.nationProgress(s);
  h += `<div class="sec">나라 견문 ${np.filter(n => n.done).length}/${np.length}</div><p class="hint">한 나라 도시들의 명소를 모두 보면 그 나라의 견문 보너스가 영구히 켜진다.</p><div class="exnat">`;
  h += np.map(n => `<div class="${n.done ? 'on' : ''}"><b>${esc(n.name)}</b><small>${n.seen}/${n.total}</small><span>${esc(n.text)}</span></div>`).join('') + '</div>';
  h += `<p class="dim2" style="text-align:center">명소 ${X.seenCount(s)}/${X.allSights().length} · 사건 ${X.eventsDone(s)}/${Object.keys(X.EVENTS).length} · 숨은 장소 ${X.hiddenDone(s)}/${Object.keys(X.HIDDEN).length}</p>`;
  return h;
}
export const dot = () => X.hasNew(S());

// ---------------- 조작 ----------------
export async function handle(a, el) {
  const s = S();
  switch (a) {
    case 'ex-sight': await sight(el.dataset.id); return true;
    case 'ex-step': await step(el.dataset.c); return true;
    case 'ex-clue': {
      const r = X.buyClue(s, el.dataset.c);
      if (r.err) { toast(r.err); return true; }
      sfx.coin?.(); H.commit(); toast(r.got.join(' · ')); H.render(); return true;
    }
    case 'ex-hid': await hidden(el.dataset.c); return true;
    case 'ex-imjin': {
      if (!EG.imjinOpen(s)) return true;
      const help = await modal(`${art('busanpo', '임진년 사월의 포구', '부산포')}<p class="serif">수평선 가득 돛이 들어찬다. 셀 수 없이 많다. 늙은 어부가 그물을 떨어뜨렸다. "저게… 다 배란 말이오?"</p>`,
        [{ label: '사람들을 뒷산으로 이끈다', cls: 'pri', value: true }, { label: '서둘러 짐을 꾸린다', value: false }]);
      const t = EG.imjinDone(s, help); H.commit();
      if (t) await modal(`<h3>임진년 사월</h3><p class="serif">${esc(t)}</p><p class="dim2">이날의 포구는 다시 볼 수 없다.</p>`);
      H.render(); return true;
    }
  }
  return false;
}

async function sight(id) {
  const s = S(), c = s.player.city, sg = X.sightsHere(c).find(x => x.id === id);
  if (!sg) return;
  sfx.tap();
  const btns = sg.ch.map((ch, i) => {
    const st = X.choiceState(s, c, ch);
    return { label: ch.t + (st.cost ? ` (${won(st.cost)})` : '') + (st.ok ? '' : ` — ${st.lock}`), cls: i === 0 && st.ok ? 'pri' : '', value: st.ok ? i : -1 };
  });
  btns.push({ label: '그만두기', value: null });
  let i;
  for (;;) {
    i = await modal(`${art(c, sg.name)}<p class="serif">${esc(sg.text)}</p><p class="dim2">하나를 고르면 하루가 지난다.</p>`, btns);
    if (i !== -1) break;
    toast('조건이 모자라 고를 수 없다');
  }
  if (i == null) return;
  const r = X.visitSight(s, c, id, i);
  if (r.err) { toast(r.err); return; }
  sfx.coin?.(); H.commit();
  await modal(`<h3>${esc(sg.name)}</h3><p class="serif">${esc(r.say)}</p>${gotHtml(r.got, r.items)}${r.extra.map(t => `<p class="gold"><b>${esc(t)}</b></p>`).join('')}`);
  if (r.news?.length) H.showNews(r.news);
  H.render();
}

async function step(c) {
  const s = S(), st = X.eventState(s, c);
  if (!st?.step) return;
  const sp = st.step;
  if (sp.k === 'fight') {
    sfx.gong?.();
    const out = await H.runBattle(s, { title: st.EV.name, enemies: X.stepFoes(s, sp), ctx: { kind: 'road' } });
    H.commit();
    if (!out?.won) { toast('물러났다. 채비를 갖춰 다시 오자.'); H.render(); return; }
  }
  const r = X.advanceEvent(s, c, true);
  if (r.err) { toast(r.err); return; }
  H.commit();
  if (r.done) {
    sfx.coin?.();
    const u = r.left ? null : st.EV.r.unit;
    await modal(`${art(c, st.EV.name, '사건 해결')}${u ? `<div class="exunit">${portrait(u, UNITS[u])}<b>${esc(UNITS[u].name)}</b></div>` : ''}<p class="serif">${esc(r.say)}</p>${gotHtml(r.got, r.items)}`);
  } else {
    const go = r.next.k === 'visit' && r.next.c !== s.player.city ? r.next.c : null;
    if (go) { s.player.dest = go; H.commit(); }
    await modal(`<h3>${esc(st.EV.name)}</h3><p class="dim2">${st.k + 1}단계를 마쳤다.</p><p class="serif">${esc(X.stepText(s, r.next))}</p>${go ? `<p class="gold">${esc(CITIES[go].name)}까지 길 안내를 켰다. 장터 위 안내 카드를 따라가면 된다.</p>` : ''}`);
  }
  H.render();
}

async function hidden(c) {
  const s = S();
  let hd = X.hiddenState(s, c);
  if (!hd.run) {
    const ok = await modal(`${art(c, hd.H.name, '숨은 장소')}<p>하루를 들여 탐사한다. 갈림길마다 하나를 고른다. 싸움에서 지면 탐사는 끝나고, 다음에 처음부터 다시 할 수 있다.</p>`,
      [{ label: '들어간다', cls: 'pri', value: true }, { label: '그만두기', value: false }]);
    if (!ok) return;
    const r = X.startHidden(s, c);
    if (r.err) { toast(r.err); return; }
    H.commit();
    if (r.news?.length) H.showNews(r.news);
  }
  for (;;) {
    const g = X.stageOf(s); if (!g) break;
    const i = await modal(`<h3>${esc(hd.H.name)} <small class="dim2">${g.i + 1}/${g.n}</small></h3><p class="serif">${esc(g.text)}</p>`,
      [...g.gs.map((x, k) => ({ label: x.t, cls: k === 0 ? 'pri' : '', value: k })), { label: '물러나기', value: -1 }]);
    if (i === -1) { const cat = X.quitHidden(s); H.commit(); toast('탐사를 접고 돌아왔다.'); if (cat) setTimeout(() => modal(`<h3>야옹</h3><p class="serif">${esc(cat)}</p>`), 500); break; }
    let r = X.chooseStage(s, i);
    if (r.err) { toast(r.err); break; }
    if (r.fight) {
      await modal(`<h3>${esc(hd.H.name)}</h3><p class="serif">${esc(r.say)}</p>`, [{ label: '싸운다', cls: 'pri', value: true }]);
      sfx.gong?.();
      const out = await H.runBattle(s, { title: hd.H.name, enemies: r.foes, ctx: { kind: 'road' } });
      r = X.afterFight(s, !!out?.won);
    }
    H.commit();
    if (r.good) sfx.coin?.();
    await modal(`<p class="serif">${esc(r.say)}</p>${gotHtml(r.got, r.items)}`);
    if (r.fin) { sfx.coin?.(); await modal(`${art(c, hd.H.name, '탐사 완료')}<p class="serif">${esc(r.fin.say)}</p>${gotHtml(r.fin.got, r.fin.items)}`); }
    if (r.end) break;
    hd = X.hiddenState(s, c);
  }
  H.commit(); H.render();
}
