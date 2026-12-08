import { FACTIONS } from './data/factions.js';
import { newGame, saveGame, loadGame, hasSave, parseSave, dateLabel } from './engine/state.js';
import { endTurn } from './engine/turn.js';
import { createMap } from './ui/map.js';
import { renderTopbar, renderSheet, showModal, reportHtml, overviewHtml, renderFactionSelect, amountDialog, fmt, esc } from './ui/panels.js';
import { REGIONS, TERRAIN } from './data/regions.js';
import { factionInfo } from './data/factions.js';
import { issue, cancel, targets, recruitMax, RECRUIT_COST } from './engine/orders.js';
import { estimateWin, defenseMult } from './engine/battle.js';

const $ = sel => document.querySelector(sel);
let state = null, selected = null, map = null;

function show(screen) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== screen;
}

function refresh() {
  renderTopbar(state);
  map.render(state, selected);
  renderSheet(state, selected, { pick: select, command, cancel: () => { cancel(state, selected); afterOrder(); } });
}

function afterOrder() {
  saveGame(state);
  refresh();
}

function targetButton(id) {
  const r = state.regions[id], f = factionInfo(r.owner);
  return { id, html: `<i style="background:${f.color}"></i>${esc(REGIONS[id].name)}<small>${fmt(r.troops)}</small>` };
}

function command(type) {
  const rid = selected, r = state.regions[rid];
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
    return amountDialog({
      title: `${REGIONS[rid].name} ${type === 'move' ? '이동' : '출진'}`,
      targets: ts.map(targetButton), max: r.troops,
      info: (t, n) => {
        if (type === 'move') return `<p>${esc(REGIONS[t].name)}(으)로 ${fmt(n)}명 이동</p>`;
        const d = state.regions[t], R = REGIONS[t], f = factionInfo(d.owner);
        const p = estimateWin({ atk: n, atkTrain: r.train, def: d.troops, defTrain: d.train, terrain: R.terrain, wall: d.wall });
        const cls = p >= 0.7 ? 'good' : p >= 0.35 ? 'mid' : 'bad';
        return `<p>${f.emblem} ${esc(f.name)} · 병력 ${fmt(d.troops)} · 훈련 ${d.train}<br>
          ${TERRAIN[R.terrain].name} · 성벽 ${d.wall} · 방어 배율 ×${defenseMult(R.terrain, d.wall).toFixed(2)}</p>
          <p class="odds ${cls}">예상 승률 ${Math.round(p * 100)}%</p>`;
      },
      onConfirm: (t, n) => { issue(state, rid, type, t, n); afterOrder(); },
    });
  }
  issue(state, rid, type);
  afterOrder();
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
  renderFactionSelect(id => startGame(newGame(id)));
  show('select');
};
$('#btn-continue').onclick = () => {
  const s = loadGame();
  if (s) startGame(s);
  else showModal('이어하기 실패', '<p>저장 데이터를 읽을 수 없습니다.</p>');
};
$('#btn-import').onclick = importSave;
$('#btn-back').onclick = title;

// 게임 화면
$('#btn-end').onclick = () => {
  const rep = endTurn(state);
  saveGame(state);
  refresh();
  if (!state.factions[state.player].alive) {
    return showModal('패망', `${reportHtml(rep.lines)}<p>${esc(FACTIONS[state.player].name)}의 마지막 거점이 함락되었습니다.</p>`,
      [{ label: '타이틀로', primary: true, onClick: title }]);
  }
  showModal(rep.title, reportHtml(rep.lines));
};
$('#btn-menu').onclick = () => {
  showModal('메뉴', `<p>${dateLabel(state)} · 자동 저장됨</p>`, [
    { label: '세력 현황', onClick: () => showModal('세력 현황', overviewHtml(state)) },
    { label: '지난 보고', onClick: () => showModal('지난 보고', state.log.length
        ? state.log.slice(0, 6).map(l => `<h4>${l.title}</h4>${reportHtml(l.lines)}`).join('') : '<p>아직 보고가 없습니다.</p>') },
    { label: '전체 지도', onClick: () => map.fit() },
    { label: '저장 파일 내보내기', onClick: exportSave },
    { label: '타이틀로', onClick: () => { saveGame(state); title(); } },
    { label: '닫기', primary: true },
  ]);
};

title();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js');
}
