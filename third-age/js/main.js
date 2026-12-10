import { initArt, setVariants, artFiles } from './art.js';
import { initPwa, canInstall, install, installLabel, fsOn, setFs, fsSupported, standalone, onInstallChange, exportSave, importSave, cacheArt } from './pwa.js';
import { sfx, music, settings, toggle, setMusicTheme, musicWant, musicPlaying } from './audio.js';
import { h, fill, modal, toast } from './ui/dom.js';
import { titleScreen, selectScreen, showArtStatus } from './ui/screens.js';
import { mapScreen } from './ui/map.js';
import { banner, fxLevel, setFxLevel } from './fx.js';
import { season } from './engine/state.js';
import { newGame, save, load, dateText, SLOTS, slotInfo, DIFFICULTY, activate } from './engine/state.js';
import { lordScreen } from './ui/lord.js';
import { showEnding, chronicleScreen, codexScreen, galleryScreen } from './ui/codex.js';
import { tip, situationTips, tipsOn, toggleTips, closeTips } from './ui/advisor.js';
import { recordMeta } from './engine/meta.js';
import { officerById as OBI } from './data/officers.js';
import { fillRecommended } from './ui/domestic.js';
import { endTurn as runTurn, idleOfficers } from './engine/turn.js';
import { showReport } from './ui/domestic.js';
import { officerById } from './data/officers.js';
import { showCard } from './ui/card.js';
import { fac } from './data/factions.js';
import { j } from './josa.js';
import { playBattles } from './ui/battle.js';
import { showEvents, ringPanel } from './ui/events.js';

const root = document.getElementById('app');
let st = null, view = null;

function toTitle() {
  view?.destroy?.(); view = null;
  closeTips(); document.querySelectorAll('.modal-back').forEach(e => e.remove()); // 남은 말풍선·창을 닫는다
  activate(null);
  setMusicTheme(null); music('title');
  titleScreen(root, {
    onNew: () => selectScreen(root, { onStart: (fid, diff) => (fid === 'lord' ? lordScreen(root, { onStart: lord => start('lord', diff, lord), onBack: toTitle }) : start(fid, diff)), onBack: toTitle }),
    onContinue: () => { st = activate(load()); if (st) { toMap(); pendingEvents(); } else toast('저장된 연대기가 없습니다.'); },
    onCodex: codexScreen, onGallery: galleryScreen,
    onImport: () => importSave(loaded),
    install: { can: canInstall, run: install, watch: onInstallChange, label: installLabel },
  });
}

// 가져온 저장으로 바로 이어 한다
function loaded(s) {
  st = activate(s); save(st); toMap(); toast(`${dateText(st.date)}의 연대기를 가져왔습니다.`); pendingEvents();
}

function start(fid, diff, lord = null) {
  st = newGame(fid, diff, lord);
  save(st);
  toMap();
  const F = fac(fid);
  modal(h('div', { class: 'scroll' },
    h('h2', {}, dateText(st.date)),
    h('p', {}, fid === 'lord' ? `동쪽 하늘에 그림자가 짙어지는 해, ${j(st.lord.name, '이/가')} 작은 영지의 주인이 되었다. 아직 아무도 그 이름을 모른다.` : `동쪽 하늘에 그림자가 짙어지는 해, ${F.name}의 연대기가 시작되었다.`),
    h('p', {}, '잃어버린 반지가 샤이어 어딘가에 잠들어 있다는 소문이 바람결에 떠돈다. 서른세 성의 운명이 그대의 손에 달렸도다.'),
    h('p', { class: 'note' }, '도시를 누르고 명령 탭에서 장수마다 할 일을 정한 뒤 턴 종료를 누르십시오. 아래쪽 "명령" 버튼은 명령이 남은 도시로 차례로 데려갑니다. 손이 많이 가는 도시는 태수에게 위임할 수 있습니다.')));
}

function toMap() {
  view?.destroy?.();
  setVariants(st); setMusicTheme(st.player, st.lord); music('map');
  view = mapScreen(root, st, { onEndTurn: endTurn, onMenu: openMenu });
  setTimeout(() => tip(st, 'map'), 900);
}

function endTurn() {
  const idle = idleOfficers(st).length;
  if (idle) {
    const close = modal(h('div', { class: 'confirm' },
      h('h2', {}, '턴을 넘길까요?'),
      h('p', {}, `아직 명령하지 않은 장수가 ${idle}명 있습니다. 그대로 넘기면 그 장수들은 이번 달 쉽니다.`),
      h('div', { class: 'row2' },
        h('button', { class: 'btn', onclick: () => close() }, '돌아가기'),
        h('button', { class: 'btn gold', onclick: () => { close(); doTurn(); } }, '그래도 넘기기')),
      h('button', { class: 'btn wide', style: { marginTop: '8px' }, onclick: () => { fillRecommended(st, idleOfficers(st)); close(); doTurn(); } }, '추천 명령을 맡기고 넘기기')));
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
      for (const a of recordMeta(st, { officerById: OBI })) setTimeout(() => toast(`업적 달성 — ${a.name}`, 2600), 400);
      const closeRep = showReport(st, rep, { onFound: id => showCard(st, id, { onChange: () => view.refresh() }) });
      tip(st, 'report');
      situationTips(st);
      if (rep.ending) { closeRep?.(); showEnding(st, rep.ending, { onContinue: () => { save(st); view.refresh(); }, onTitle: () => { save(st); toTitle(); } }); }
    });
  };
  if (!st.over) banner(`${dateText(st.date)}`, `${season(st.date.m)} · ${fac(st.player).name}`);
  setTimeout(() => { if (rep.battles?.length) playBattles(st, rep.battles, after); else after(); }, 900);
}

// 불러온 연대기에 남은 사건
function pendingEvents() {
  if (st.pending?.length) showEvents(st, () => { save(st); view.refresh(); });
}

function gameOver() {
  recordMeta(st, { officerById: OBI });
  showEnding(st, 'fallen', { onTitle: () => { document.querySelectorAll('.modal-back').forEach(m => m.remove()); toTitle(); } });
}

const slotLabel = k => {
  const s = slotInfo(k);
  return s ? `${s.lord ? s.lord + '의 영지' : fac(s.player).name} · ${s.date.y}년 ${s.date.m}월 · ${DIFFICULTY[s.difficulty]?.name || ''}` : '비어 있음';
};

function openMenu() {
  const close = modal(h('div', { class: 'menu' },
    h('h2', {}, '메뉴'),
    h('button', { class: 'btn wide', onclick: () => { close(); openSlots(); } }, '저장 · 불러오기'),
    st.reports.length ? h('button', { class: 'btn wide', onclick: () => { close(); showReport(st, st.reports[0], { onFound: id => showCard(st, id, { onChange: () => view.refresh() }) }); } }, '지난달 보고 다시 보기') : null,
    h('button', { class: 'btn wide', onclick: () => { close(); chronicleScreen(st); } }, '연대기'),
    h('button', { class: 'btn wide', onclick: () => { close(); modal(ringPanel(st, { onChange: () => { save(st); view.refresh(); } })); } }, '절대반지'),
    h('div', { class: 'row2' },
      soundBtn('sfx', '효과음'), soundBtn('music', '음악')),
    h('div', { class: 'row2' },
      advBtn(), h('button', { class: 'btn', onclick: () => { close(); codexScreen(); } }, '도감')),
    h('div', { class: 'row2' },
      h('button', { class: 'btn', onclick: () => { close(); showArtStatus(); } }, '그림 현황'),
      artBtn()),
    h('button', { class: 'btn wide', onclick: () => { close(); musicRoom(); } }, '음악실'),
    fxBtn(),
    fsSupported() && !standalone() ? fsBtn() : null,
    canInstall() ? h('button', { class: 'btn wide', onclick: () => { close(); install(); } }, installLabel()) : null,
    h('button', { class: 'btn wide ghost', onclick: () => { save(st); close(); toTitle(); } }, '저장하고 표지로')));
}

// 음악실: 모든 곡을 골라 듣는다. 닫으면 원래 곡으로 돌아간다
const SONG_LIST = [
  ['title', '표지', '제3시대의 서곡'], ['realm', '인간의 왕국', '곤도르·너른골'], ['rohan', '말의 나라', '로한'],
  ['elves', '요정의 숲', '깊은골·로리엔·어둠숲'], ['dwarf', '산 아래', '에레보르'], ['shire', '샤이어', '호빗의 마을'],
  ['shadow', '그림자', '모르도르·아이센가드'], ['south', '남쪽과 동쪽', '하라드·룬'], ['battle', '전투', '빛의 편'],
  ['battleDark', '어둠의 전투', '그림자의 편'], ['event', '사건', '이야기가 일어날 때'], ['lament', '애가', '성을 잃었을 때'],
];
function musicRoom() {
  const back = musicWant();
  if (!settings().music) toast('음악이 꺼져 있습니다. 메뉴에서 음악을 켜 주세요.');
  const list = h('div', { class: 'song-list' });
  const draw = () => fill(list, SONG_LIST.map(([k, name, sub]) => h('button', { class: 'song' + (musicPlaying() === k ? ' on' : ''), onclick: () => { music(k); setTimeout(draw, 50); } },
    h('span', { class: 'song-ic' }, musicPlaying() === k ? '♫' : '▶'), h('span', { class: 'song-t' }, h('b', {}, name), h('small', {}, sub)))));
  draw();
  modal(h('div', { class: 'menu' }, h('h2', {}, '음악실'), list), { onClose: () => { if (back) music(back); } });
}

// 그림을 모두 받아 두어 인터넷 없이도 보이게 한다
function artBtn() {
  const files = artFiles();
  const b = h('button', { class: 'btn', disabled: !files.length, onclick: async () => {
    b.disabled = true;
    const r = await cacheArt(files, (d, n) => { b.textContent = `받는 중 ${Math.round(d / n * 100)}%`; });
    b.textContent = r.fail ? `${r.fail}장 실패` : '그림 받아 둠';
    toast(r.fail ? `그림 ${r.done - r.fail}장을 받아 두었습니다 (${r.fail}장 실패).` : `그림 ${r.done}장을 모두 받아 두었습니다.`);
  } }, files.length ? '그림 받아 두기' : '받을 그림 없음');
  return b;
}

function fxBtn() {
  const names = { full: '화려하게', low: '가볍게', off: '끔' }, order = ['full', 'low', 'off'];
  const b = h('button', { class: 'btn wide', onclick: () => { const v = order[(order.indexOf(fxLevel()) + 1) % 3]; setFxLevel(v); b.textContent = `화면 효과: ${names[v]}`; } }, `화면 효과: ${names[fxLevel()]}`);
  return b;
}

function fsBtn() {
  const b = h('button', { class: 'btn wide' + (fsOn() ? ' on' : ''), onclick: () => { const on = !fsOn(); setFs(on); b.classList.toggle('on', on); b.textContent = `전체 화면 ${on ? '켬' : '끔'}`; } }, `전체 화면 ${fsOn() ? '켬' : '끔'}`);
  return b;
}

function advBtn() {
  const b = h('button', { class: 'btn' + (tipsOn() ? ' on' : ''), onclick: () => { const on = toggleTips(); b.classList.toggle('on', on); b.textContent = `조언자 ${on ? '켬' : '끔'}`; } }, `조언자 ${tipsOn() ? '켬' : '끔'}`);
  return b;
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
        st = activate(s); save(st); close(); toMap(); toast(`슬롯 ${i + 1}을 불러왔습니다.`); pendingEvents();
      } }, '불러오기'))),
    h('h4', { class: 'sec-h' }, '파일로 옮기기'),
    h('p', { class: 'note' }, '기기를 바꾸거나 브라우저 기록을 지울 때 지금 연대기를 파일로 남겨 두십시오.'),
    h('div', { class: 'row2' },
      h('button', { class: 'btn', onclick: () => { save(st); exportSave(st); } }, '파일 내보내기'),
      h('button', { class: 'btn', onclick: () => importSave(s => { close(); loaded(s); }) }, '파일 가져오기'))));
}

initPwa();

initArt().then(toTitle);
