import { initArt, setVariants } from './art.js';
import { sfx, music, settings, toggle } from './audio.js';
import { h, modal, toast } from './ui/dom.js';
import { titleScreen, selectScreen, showArtStatus } from './ui/screens.js';
import { mapScreen } from './ui/map.js';
import { newGame, save, load, dateText, SLOTS, slotInfo, DIFFICULTY } from './engine/state.js';
import { endTurn as runTurn, idleOfficers } from './engine/turn.js';
import { showReport } from './ui/domestic.js';
import { officerById } from './data/officers.js';
import { showCard } from './ui/card.js';
import { fac } from './data/factions.js';
import { playBattles } from './ui/battle.js';
import { showEvents, ringPanel } from './ui/events.js';

const root = document.getElementById('app');
let st = null, view = null;

function toTitle() {
  view?.destroy?.(); view = null;
  music('map');
  titleScreen(root, {
    onNew: () => selectScreen(root, { onStart: start, onBack: toTitle }),
    onContinue: () => { st = load(); if (st) { toMap(); pendingEvents(); } else toast('저장된 연대기가 없습니다.'); },
  });
}

function start(fid, diff) {
  st = newGame(fid, diff);
  save(st);
  toMap();
  const F = fac(fid);
  modal(h('div', { class: 'scroll' },
    h('h2', {}, dateText(st.date)),
    h('p', {}, `동쪽 하늘에 그림자가 짙어지는 해, ${F.name}의 연대기가 시작되었다.`),
    h('p', {}, '잃어버린 반지가 샤이어 어딘가에 잠들어 있다는 소문이 바람결에 떠돈다. 서른세 성의 운명이 그대의 손에 달렸도다.'),
    h('p', { class: 'note' }, '도시를 누르고 명령 탭에서 장수마다 할 일을 정한 뒤 턴 종료를 누르십시오. 아래쪽 "명령" 버튼은 명령이 남은 도시로 차례로 데려갑니다. 손이 많이 가는 도시는 태수에게 위임할 수 있습니다.')));
}

function toMap() {
  view?.destroy?.();
  setVariants(st); music('map');
  view = mapScreen(root, st, { onEndTurn: endTurn, onMenu: openMenu });
}

function endTurn() {
  const idle = idleOfficers(st).length;
  if (idle) {
    const close = modal(h('div', { class: 'confirm' },
      h('h2', {}, '턴을 넘길까요?'),
      h('p', {}, `아직 명령하지 않은 장수가 ${idle}명 있습니다. 그대로 넘기면 그 장수들은 이번 달 쉽니다.`),
      h('div', { class: 'row2' },
        h('button', { class: 'btn', onclick: () => close() }, '돌아가기'),
        h('button', { class: 'btn gold', onclick: () => { close(); doTurn(); } }, '그래도 넘기기'))));
    return;
  }
  doTurn();
}

function doTurn() {
  sfx('drum');
  const rep = runTurn(st);
  setVariants(st);
  if (st.over) localStorage.removeItem('ta-save'); else save(st);
  view.refresh();
  const after = () => {
    if (st.over) return gameOver();
    showEvents(st, res => {
      if (res.length) { rep.mine.push(...res); save(st); view.refresh(); }
      showReport(st, rep, { onFound: id => showCard(st, id, { onChange: () => view.refresh() }) });
    });
  };
  if (rep.battles?.length) playBattles(st, rep.battles, after); else after();
}

// 불러온 연대기에 남은 사건
function pendingEvents() {
  if (st.pending?.length) showEvents(st, () => { save(st); view.refresh(); });
}

function gameOver() {
  const F = fac(st.player);
  modal(h('div', { class: 'scroll over' },
    h('h2', {}, '연대기의 끝'),
    h('p', {}, `${dateText(st.date)}, ${F.name}의 마지막 성이 무너졌다. 남은 이들은 뿔뿔이 흩어져 옛 영광을 노래할 뿐이다.`),
    h('p', { class: 'note' }, '자동 저장은 지워졌습니다. 슬롯에 남겨 둔 저장이 있으면 불러올 수 있습니다.'),
    h('button', { class: 'btn gold wide', onclick: () => { document.querySelectorAll('.modal-back').forEach(m => m.remove()); toTitle(); } }, '표지로')));
}

const slotLabel = k => {
  const s = slotInfo(k);
  return s ? `${fac(s.player).name} · ${s.date.y}년 ${s.date.m}월 · ${DIFFICULTY[s.difficulty]?.name || ''}` : '비어 있음';
};

function openMenu() {
  const close = modal(h('div', { class: 'menu' },
    h('h2', {}, '메뉴'),
    h('button', { class: 'btn wide', onclick: () => { close(); openSlots(); } }, '저장 · 불러오기'),
    st.reports.length ? h('button', { class: 'btn wide', onclick: () => { close(); showReport(st, st.reports[0], { onFound: id => showCard(st, id, { onChange: () => view.refresh() }) }); } }, '지난달 보고 다시 보기') : null,
    h('button', { class: 'btn wide', onclick: () => { close(); modal(ringPanel(st, { onChange: () => { save(st); view.refresh(); } })); } }, '절대반지 · 연대기'),
    h('div', { class: 'row2' },
      soundBtn('sfx', '효과음'), soundBtn('music', '음악')),
    h('button', { class: 'btn wide', onclick: () => { close(); showArtStatus(); } }, '그림 현황'),
    h('button', { class: 'btn wide ghost', onclick: () => { save(st); close(); toTitle(); } }, '저장하고 표지로')));
}

function soundBtn(k, label) {
  const b = h('button', { class: 'btn' + (settings()[k] ? ' on' : ''), onclick: () => { const on = toggle(k); b.classList.toggle('on', on); b.textContent = `${label} ${on ? '켬' : '끔'}`; if (on && k === 'sfx') sfx('coin'); } },
    `${label} ${settings()[k] ? '켬' : '끔'}`);
  return b;
}

function openSlots() {
  const close = modal(h('div', { class: 'slots-menu' },
    h('h2', {}, '저장 · 불러오기'),
    h('p', { class: 'note' }, '매 턴 자동 저장됩니다. 슬롯은 따로 남겨 두고 싶을 때 씁니다.'),
    SLOTS.map((k, i) => h('div', { class: 'slotrow' },
      h('div', {}, h('b', {}, `슬롯 ${i + 1}`), h('small', {}, slotLabel(k))),
      h('button', { class: 'btn small', onclick: () => { save(st, k); toast(`슬롯 ${i + 1}에 저장했습니다.`); close(); } }, '저장'),
      h('button', { class: 'btn small ghost', disabled: !slotInfo(k), onclick: () => {
        const s = load(k); if (!s) return;
        st = s; save(st); close(); toMap(); toast(`슬롯 ${i + 1}을 불러왔습니다.`); pendingEvents();
      } }, '불러오기')))));
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

initArt().then(toTitle);
