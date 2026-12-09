import { initArt } from './art.js';
import { h, modal, toast } from './ui/dom.js';
import { titleScreen, selectScreen, showArtStatus } from './ui/screens.js';
import { mapScreen } from './ui/map.js';
import { newGame, save, load, dateText } from './engine/state.js';
import { fac } from './data/factions.js';

const root = document.getElementById('app');
let st = null, view = null;

function toTitle() {
  view?.destroy?.(); view = null;
  titleScreen(root, {
    onNew: () => selectScreen(root, { onStart: start, onBack: toTitle }),
    onContinue: () => { st = load(); if (st) toMap(); else toast('저장된 연대기가 없습니다.'); },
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
    h('p', { class: 'note' }, '지도에서 도시를 누르면 정보와 장수를 볼 수 있습니다. 내정·명령은 M2부터 열립니다.')));
}

function toMap() {
  view?.destroy?.();
  view = mapScreen(root, st, { onEndTurn: endTurn, onMenu: openMenu });
}

// M1: 날짜만 넘긴다. 수입·명령 처리는 M2에서.
function endTurn() {
  st.date.m++;
  if (st.date.m > 12) { st.date.m = 1; st.date.y++; }
  save(st);
  view.refresh();
  toast(`${dateText(st.date)} — 자동 저장`);
}

function openMenu() {
  const close = modal(h('div', { class: 'menu' },
    h('h2', {}, '메뉴'),
    h('button', { class: 'btn wide', onclick: () => { save(st); toast('저장했습니다.'); close(); } }, '저장하기'),
    h('button', { class: 'btn wide', onclick: () => { close(); showArtStatus(); } }, '그림 현황'),
    h('button', { class: 'btn wide ghost', onclick: () => { save(st); close(); toTitle(); } }, '저장하고 표지로')));
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

initArt().then(toTitle);
