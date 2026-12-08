import { FACTIONS } from './data/factions.js';
import { newGame, saveGame, loadGame, hasSave, parseSave, dateLabel, DIFFICULTY } from './engine/state.js';
import { endTurn } from './engine/turn.js';
import { createMap } from './ui/map.js';
import { renderTopbar, renderSheet, showModal, reportHtml, overviewHtml, renderFactionSelect, amountDialog, fmt, esc,
         officerLine, officerDetailHtml, pendingRegions, helpHtml } from './ui/panels.js';
import { OFFICERS } from './data/officers.js';
import { officersAt, factionOfficers, hireTargets, hireChance, battleMods, release } from './engine/officers.js';
import { REGIONS, TERRAIN } from './data/regions.js';
import { factionInfo } from './data/factions.js';
import { issue, cancel, targets, recruitMax, RECRUIT_COST, MAX_ESCORT, blockReason } from './engine/orders.js';
import { estimateWin, defenseMult } from './engine/battle.js';
import { propose, relation } from './engine/diplomacy.js';
import { diplomacyHtml, ringHtml, endingHtml } from './ui/panels.js';
import { setPlan, joinQuest, leaveQuest, morale, playerSide } from './engine/ring.js';

const $ = sel => document.querySelector(sel);
let state = null, selected = null, map = null;

function show(screen) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== screen;
}

function refresh() {
  renderTopbar(state);
  map.render(state, selected);
  renderSheet(state, selected, { pick: select, command, officer: officerDetail,
    cancel: () => { cancel(state, selected); afterOrder(); },
    delegate: () => { state.delegate[selected] = !state.delegate[selected]; afterOrder(); } });
  $('#tb-next').onclick = nextPending;
}

// 명령을 기다리는 다음 거점으로 이동
function nextPending() {
  const list = pendingRegions(state);
  if (!list.length) return showModal('명령 완료', '<p>모든 거점에 명령을 내렸거나 위임했습니다. 턴을 종료하세요.</p>');
  const i = list.indexOf(selected);
  select(list[(i + 1) % list.length], true);
}

function afterOrder() {
  saveGame(state);
  refresh();
}

function targetButton(id) {
  const r = state.regions[id], f = factionInfo(r.owner);
  return { id, html: `<i style="background:${f.color}"></i>${esc(REGIONS[id].name)}<small>${fmt(r.troops)}</small>` };
}

function officerDetail(id) {
  const o = state.officers[id], rid = o.region;
  const buttons = [];
  if (o.status === 'captive' && o.faction === state.player) {
    if (hireTargets(state, rid, state.player).includes(id) && !blockReason(state, rid, 'hire')) {
      buttons.push({ label: `등용 시도 (성공률 ${Math.round(hireChance(state, rid, id) * 100)}%)`, primary: true,
        onClick: () => { issue(state, rid, 'hire', id); afterOrder(); } });
    }
    buttons.push({ label: '석방', onClick: () => {
      const home = release(state, id);
      afterOrder();
      showModal('석방', `<p>${esc(OFFICERS[id].name)}을(를) 풀어주었습니다.${home ? ` ${esc(REGIONS[home].name)}(으)로 돌아갔습니다.` : ''}</p>`);
    } });
    buttons.push({ label: '처형', onClick: () => showModal('처형', `<p>정말 ${esc(OFFICERS[id].name)}을(를) 처형하시겠습니까?</p>`, [
      { label: '처형한다', primary: true, onClick: () => { o.status = 'dead'; afterOrder(); } },
      { label: '그만둔다' }]) });
  }
  if (o.status === 'free' && state.regions[rid].owner === state.player && hireTargets(state, rid, state.player).includes(id)
      && !blockReason(state, rid, 'hire')) {
    buttons.push({ label: `등용 명령 (성공률 ${Math.round(hireChance(state, rid, id) * 100)}%)`, primary: true,
      onClick: () => { issue(state, rid, 'hire', id); afterOrder(); } });
  }
  buttons.push({ label: '닫기' });
  showModal(OFFICERS[id].name, officerDetailHtml(state, id), buttons);
}

function command(type) {
  const rid = selected, r = state.regions[rid];
  if (type === 'hire') {
    const ts = hireTargets(state, rid, state.player);
    return showModal('등용', '<p>누구를 등용하시겠습니까? 이 거점에서 매력이 가장 높은 장수가 설득합니다.</p>', [
      ...ts.map(id => ({ label: `${OFFICERS[id].name}${state.officers[id].status === 'captive' ? ' (포로)' : ''} · 성공률 ${Math.round(hireChance(state, rid, id) * 100)}%`,
        onClick: () => { issue(state, rid, 'hire', id); afterOrder(); } })),
      { label: '취소', primary: true }]);
  }
  if (type === 'recruit') {
    const max = recruitMax(state, rid);
    return amountDialog({
      title: `${REGIONS[rid].name} 징병`, max,
      info: (_, n) => `<p>비용 💰${fmt(Math.ceil(n * RECRUIT_COST))} · 민심 -${Math.ceil(n / 500)} · 신병 훈련도 20</p>`,
      onConfirm: (_, n) => { issue(state, rid, 'recruit', null, n); afterOrder(); },
    });
  }
  if (type === 'move' || type === 'attack') {
    const ts = targets(state, rid, type);
    const mine = officersAt(state, rid, 'serving', state.player).sort((a, b) => OFFICERS[b].lead - OFFICERS[a].lead);
    const move = type === 'move';
    return amountDialog({
      title: `${REGIONS[rid].name} ${move ? '이동' : '출진'}`, state,
      targets: ts.map(targetButton), max: r.troops, min: move ? 0 : 100,
      officers: mine, maxOfficers: move ? 99 : MAX_ESCORT, preset: move ? [] : mine.slice(0, 1),
      valid: (n, offs) => n > 0 || offs.length > 0,
      info: (t, n, offs) => {
        if (move) return `<p>${esc(REGIONS[t].name)}(으)로 병력 ${fmt(n)}명${offs.length ? `, 장수 ${offs.length}명` : ''} 이동</p>`;
        const d = state.regions[t], R = REGIONS[t], f = factionInfo(d.owner);
        const defIds = officersAt(state, t, 'serving', d.owner);
        const p = estimateWin({ atk: n, atkTrain: r.train, def: d.troops, defTrain: d.train, terrain: R.terrain, wall: d.wall,
                                atkMods: battleMods(offs), defMods: battleMods(defIds),
                                atkMorale: morale(state, state.player), defMorale: morale(state, d.owner) });
        const cls = p >= 0.7 ? 'good' : p >= 0.35 ? 'mid' : 'bad';
        const dm = battleMods(defIds);
        return `<p>${f.emblem} ${esc(f.name)} · 병력 ${fmt(d.troops)} · 훈련 ${d.train}<br>
          ${TERRAIN[R.terrain].name} · 성벽 ${d.wall} · 방어 배율 ×${defenseMult(R.terrain, d.wall, dm).toFixed(2)}<br>
          방어 장수: ${defIds.length ? defIds.map(id => esc(OFFICERS[id].name)).join(', ') : '없음'}</p>
          <p class="odds ${cls}">예상 승률 ${Math.round(p * 100)}%</p>
          ${d.owner !== 'neutral' && relation(state, state.player, d.owner) === 'peace' ? `<p class="warn">⚠️ ${esc(f.name)}과(와)는 평화 상태입니다. 출진하면 선전포고가 됩니다.</p>` : ''}`;
      },
      onConfirm: (t, n, offs) => { issue(state, rid, type, t, n, offs); afterOrder(); },
    });
  }
  issue(state, rid, type);
  afterOrder();
}

function diplomacy() {
  showModal('외교', diplomacyHtml(state), [{ label: '닫기', primary: true }]);
  document.querySelectorAll('#modal [data-dip]').forEach(b => b.onclick = () => {
    const act = () => {
      const res = propose(state, state.player, b.dataset.f, b.dataset.dip);
      afterOrder();
      showModal('외교 결과', `<p>${esc(res.msg)}</p>`, [{ label: '외교로', onClick: diplomacy }, { label: '닫기', primary: true }]);
    };
    if (b.dataset.dip !== 'war') return act();
    showModal('선전포고', `<p>정말 ${esc(FACTIONS[b.dataset.f].name)}에 선전포고하시겠습니까?</p>`,
      [{ label: '선전포고', primary: true, onClick: act }, { label: '그만둔다', onClick: diplomacy }]);
  });
}

function ringPanel() {
  showModal('💍 절대반지', ringHtml(state), [{ label: '닫기', primary: true }]);
  const m = document.querySelector('#modal');
  const reopen = () => { afterOrder(); ringPanel(); };
  m.querySelectorAll('[data-ring]').forEach(b => b.onclick = () => { setPlan(state, b.dataset.ring || null, b.dataset.hide === '1'); reopen(); });
  m.querySelectorAll('[data-join]').forEach(b => b.onclick = () => { joinQuest(state, b.dataset.join); reopen(); });
  m.querySelectorAll('[data-leave]').forEach(b => b.onclick = () => { leaveQuest(state, b.dataset.leave); reopen(); });
  m.querySelector('[data-auto]')?.addEventListener('click', () => { state.ringAuto = !state.ringAuto; reopen(); });
}

function officerList() {
  const lord = state.factions[state.player].leader;
  const ids = factionOfficers(state, state.player).sort((a, b) => (b === lord) - (a === lord) || OFFICERS[b].lead - OFFICERS[a].lead);
  const caps = Object.keys(state.officers).filter(id => state.officers[id].status === 'captive' && state.officers[id].faction === state.player);
  const row = id => `<li><button data-go="${state.officers[id].region}">${officerLine(state, id, { short: true })}
    <span class="where">📍${esc(REGIONS[state.officers[id].region].name)}</span></button></li>`;
  showModal(`장수 목록 (${ids.length}명)`, `<ul class="olist2">${ids.map(row).join('')}</ul>
    ${caps.length ? `<h4>포로 (${caps.length}명)</h4><ul class="olist2">${caps.map(row).join('')}</ul>` : ''}`);
  document.querySelectorAll('#modal [data-go]').forEach(b => b.onclick = () => {
    document.querySelector('#modal').classList.remove('open');
    select(b.dataset.go, true);
  });
}

function select(id, center) {
  selected = id;
  if (id && center) map.centerOn(id);
  refresh();
}

function startGame(s) {
  state = s;
  selected = null;
  show('game');
  if (!map) map = createMap($('#map'), id => select(id));
  map.centerOn(FACTIONS[state.player].capital);
  refresh();
  saveGame(state);
}

function title() {
  show('title');
  $('#btn-continue').hidden = !hasSave();
}

function exportSave() {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `middle-earth-${state.year}-${state.month}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function importSave() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    const file = inp.files[0];
    if (!file) return;
    let s = null;
    try { s = parseSave(await file.text()); } catch { /* 잘못된 파일 */ }
    if (s) startGame(s);
    else showModal('불러오기 실패', '<p>올바른 저장 파일이 아닙니다.</p>');
  };
  inp.click();
}

// 타이틀
$('#btn-new').onclick = () => {
  renderFactionSelect((id, mode, diff) => startGame(newGame(id, mode, diff)));
  show('select');
};
$('#btn-continue').onclick = () => {
  const s = loadGame();
  if (s) startGame(s);
  else showModal('이어하기 실패', '<p>저장 데이터를 읽을 수 없습니다.</p>');
};
$('#btn-import').onclick = importSave;
$('#btn-help').onclick = () => showModal('도움말', helpHtml());
$('#btn-back').onclick = title;

// 게임 화면
$('#btn-end').onclick = () => {
  const rep = endTurn(state);
  saveGame(state);
  refresh();
  if (rep.ended && !state.endShown) {
    state.endShown = true;
    saveGame(state);
    return showModal('전쟁의 끝', `${endingHtml(state)}<h4>마지막 보고</h4>${reportHtml(rep.lines)}`, [
      { label: '계속 플레이', primary: true }, { label: '타이틀로', onClick: title }]);
  }
  if (!state.factions[state.player].alive) {
    return showModal('패망', `${reportHtml(rep.lines)}<p>${esc(FACTIONS[state.player].name)}의 마지막 거점이 함락되었습니다.</p>`,
      [{ label: '타이틀로', primary: true, onClick: title }]);
  }
  showModal(rep.title, reportHtml(rep.lines));
};
$('#btn-ring').onclick = ringPanel;
$('#btn-menu').onclick = () => {
  const mine = Object.keys(state.regions).filter(id => state.regions[id].owner === state.player);
  const allDel = mine.every(id => state.delegate[id]);
  showModal('메뉴', `<p>${dateLabel(state)} · 난이도 ${DIFFICULTY[state.difficulty].name} · 자동 저장됨</p>`, [
    { label: '세력 현황', onClick: () => showModal('세력 현황', overviewHtml(state)) },
    { label: '외교', onClick: diplomacy },
    { label: '장수 목록', onClick: officerList },
    { label: '지난 보고', onClick: () => showModal('지난 보고', state.log.length
        ? state.log.slice(0, 6).map(l => `<h4>${l.title}</h4>${reportHtml(l.lines)}`).join('') : '<p>아직 보고가 없습니다.</p>') },
    { label: '전체 지도', onClick: () => map.fit() },
    { label: allDel ? '🤖 모든 거점 위임 해제' : '🤖 모든 거점 위임', onClick: () => { for (const id of mine) state.delegate[id] = !allDel; afterOrder(); } },
    { label: '도움말', onClick: () => showModal('도움말', helpHtml()) },
    { label: '저장 파일 내보내기', onClick: exportSave },
    { label: '타이틀로', onClick: () => { saveGame(state); title(); } },
    { label: '닫기', primary: true },
  ]);
};

title();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js');
}
