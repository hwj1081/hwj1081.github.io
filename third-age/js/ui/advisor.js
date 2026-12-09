// 조언자 안내: 처음 겪는 일마다 한 번씩 짧게 일러 준다. 메뉴에서 끌 수 있다.
import { h } from './dom.js';
import { portrait } from '../art.js';
import { officerById } from '../data/officers.js';
import { factionById } from '../data/factions.js';
import { meta, saveMeta } from '../engine/meta.js';
import { upkeep } from '../engine/domestic.js';

export const TIPS = {
  map: '지도 위 깃발을 누르면 그 성의 정보와 명령 탭이 열린다. 장수마다 한 가지 명령을 내리고, 다 했으면 아래 "턴 종료"를 누르시오. 손이 많이 가는 성은 태수에게 위임해도 된다.',
  report: '달이 끝나면 보고가 올라온다. 노란 글은 우리 나라의 일, 아래 기울어진 글은 세상 소식이다. 지난 보고는 메뉴에서 다시 볼 수 있다.',
  battle: '출정할 때는 선봉·중군·후위 세 칸에 장수를 넣는다. 기병은 궁병에, 궁병은 보병에, 보병은 기병에 강하다. 예상 승률이 낮으면 한 달 더 병사를 모으는 것이 낫다.',
  diplomacy: '같은 진영이라도 저절로 친구는 아니다. 선물로 관계를 올리고, 55를 넘으면 동맹을 청할 수 있다. 동맹과 휴전 중인 상대의 성은 칠 수 없다.',
  event: '사건이 일어나면 선택지마다 효과가 적혀 있다. 고른 일은 연대기에 남고, 뒤에 이어지는 사건이 달라진다.',
  equip: '장비는 무기·방어구·보물 세 칸이다. 대장간을 지으면 장비를 만들 수 있고, 보물은 탐색이나 전투, 포로에게서 얻는다.',
  food: '창고의 식량이 석 달을 버티지 못한다. 농지를 짓거나 병사를 줄이지 않으면 병사들이 흩어진다.',
  gold: '금고에 금이 쌓여 있다. 건물을 짓거나, 장수를 포상하거나, 장비를 만들거나, 싸움터에 맞닿은 성의 수비대를 늘리시오(도시 정보 탭).',
  morale: '민심이 낮은 성이 있다. 25 아래로 떨어지면 민란이 일어난다. "순찰" 명령이나 매력 높은 태수가 민심을 올린다.',
  captive: '우리 손에 포로가 있다. 장수 목록 아래 포로 칸에서 설득하면 우리 편이 될 수도 있다.',
  ring: '반지 원정이 시작되었다. 메뉴의 "절대반지 · 연대기"에서 원정의 위치와 위험을 볼 수 있고, 금을 들여 돕거나 수색할 수 있다.',
  heir: '군주도 늙고 쓰러진다. 장수 카드에서 "후계자 지정"을 해 두면 군주가 떠나도 그 장수가 나라를 잇는다.',
};

const ADVISOR = { free: 'gandalf', shadow: 'mouth', indep: 'aragorn' };
const who = st => (st?.player === 'isengard' ? 'grima' : ADVISOR[factionById[st?.player]?.side] || 'gandalf');

let queue = [], open = false;
// 아직 보지 않은 안내면 띄운다
export function tip(st, key) {
  const m = meta();
  if (m.tipsOff || m.tips.includes(key) || !TIPS[key] || queue.includes(key)) return;
  queue.push(key);
  if (!open) next(st);
}
function next(st) {
  const key = queue.shift();
  if (!key) { open = false; return; }
  open = true;
  const m = meta();
  m.tips.push(key); saveMeta();
  const id = who(st), o = officerById[id];
  const el = h('div', { class: 'advisor' },
    h('img', { src: portrait({ id, faction: null }, true), alt: '' }),
    h('div', { class: 'adv-body' }, h('b', {}, o?.name || '조언자'), h('p', {}, TIPS[key]),
      h('div', { class: 'adv-btns' },
        h('button', { class: 'btn small ghost', onclick: () => { m.tipsOff = true; saveMeta(); queue = []; done(); } }, '안내 끄기'),
        h('button', { class: 'btn small gold', onclick: () => done() }, '알겠다'))));
  let closed = false;
  const outside = e => { if (!el.contains(e.target)) done(); }; // 말풍선 밖을 누르면 닫히고, 누른 것은 그대로 동작한다
  const done = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('pointerdown', outside, true);
    el.classList.add('out'); setTimeout(() => { el.remove(); if (el.isConnected === false && open) next(st); }, 200);
  };
  document.body.append(el);
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 300);
  shut = () => { closed = true; document.removeEventListener('pointerdown', outside, true); el.remove(); };
}
let shut = null;
// 화면을 떠날 때: 말풍선과 남은 안내를 모두 거둔다
export function closeTips() {
  queue = []; open = false;
  shut?.(); shut = null;
}

// 달이 끝난 뒤 상황을 보고 안내한다
export function situationTips(st) {
  const F = st.factions[st.player];
  if (!F) return;
  const up = upkeep(st, st.player);
  if (up.food > 0 && F.food < up.food * 3) tip(st, 'food');
  if (F.gold > 3500) tip(st, 'gold');
  if (Object.values(st.cities).some(c => c.owner === st.player && c.morale < 35)) tip(st, 'morale');
  if (Object.values(st.officers).some(o => o.status === 'captive' && o.heldBy === st.player)) tip(st, 'captive');
  if (st.ring && st.ring.stage !== 'waiting') tip(st, 'ring');
  if (st.date.y >= 3019) tip(st, 'heir');
}
export const tipsOn = () => !meta().tipsOff;
export function toggleTips() { const m = meta(); m.tipsOff = !m.tipsOff; if (!m.tipsOff) m.tips = []; saveMeta(); return !m.tipsOff; }
