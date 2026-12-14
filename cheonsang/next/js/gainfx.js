// v0.37 장수 획득 연출: 먹 카드가 떨어져 뒤집히며 장수가 나타난다. 등급이 높을수록 크게.
// 엔진의 addUnit이 E.GAINED에 쌓으면, 화면을 그린 뒤 하나씩 보여 준다 (전투 중이면 끝난 뒤에).
import { UNITS, FACTIONS, RARITY, ROLES, roleOf } from './data.js';
import * as E from './engine.js';
import { portrait, unitArtKey } from './art.js';
import { sfx, coinShower } from './fx.js';
import { $, esc } from './kit.js';
import { taleFor } from './quest.js';

const ROLE_LINE = {
  grd: ['내 방패 뒤로 오시오. 아무도 지나가지 못하오.', '상단의 짐은 내가 지키겠소.'],
  asl: ['앞장서겠소. 길은 내가 뚫지.', '칼이 녹슬던 참이었소. 잘 만났소.'],
  sht: ['백 걸음 밖이라도 놓치지 않소.', '멀리서 지켜보겠소. 화살은 넉넉하오.'],
  med: ['다치면 내게 오시오. 살려 보내리다.', '약상자는 늘 채워 두겠소.'],
  tac: ['싸움은 머리로 이기는 법이오.', '내 꾀를 빌려 드리지. 값은 나중에.'],
};
const RCLS = ['hero', 'c1', 'c2', 'c3', 'c4'];
const pick = a => a[Math.floor(Math.random() * a.length)];

let busy = false;
export function pump(getS, onDone) {
  if (busy || !E.GAINED.length) return;
  busy = true;
  const next = async () => {
    // 전투 화면이 떠 있으면 끝날 때까지 기다린다
    if (!$('#battle')?.hidden) { setTimeout(next, 400); return; }
    const S = getS(), uid = E.GAINED.shift();
    const u = S?.units.find(x => x.uid === uid);
    if (u) await show(S, u, onDone);
    if (E.GAINED.length) setTimeout(next, 150); else busy = false;
  };
  setTimeout(next, 250);
}

function show(S, u, onDone) {
  return new Promise(res => {
    const T = UNITS[u.tid] || {}, r = Math.max(1, Math.min(4, T.rarity || 1)), role = roleOf(T);
    const name = E.unitName(S, u), nat = FACTIONS[T.nation]?.name || '';
    const q = (taleFor(u.tid) || '').match(/["“]([^"”]{4,40})["”]/);   // 사연 첫머리의 말을 대사로
    const line = T.line || q?.[1] || (T.hero || r >= 4 ? `${name}, 오늘부터 그대의 상단과 함께하겠소.` : pick(ROLE_LINE[role] || ROLE_LINE.asl));
    const inParty = S.party.includes(u.uid), room = S.party.length < E.partyCap(S);
    const w = document.createElement('div');
    w.className = `gainfx r${r}`;
    w.innerHTML = `<div class="gf-rays"></div>
      <div class="gf-card"><div class="gf-in">
        <div class="gf-back"><b>得</b></div>
        <div class="gf-front">${portrait(unitArtKey(S, u.tid, E.unitTier(u)), T)}
          <div class="gf-tag">${esc(RARITY[r] || '')}${'★'.repeat(r)}</div></div>
      </div></div>
      <div class="gf-info">
        <div class="gf-head">새 장수 합류</div>
        <div class="gf-name">${esc(name)} <small>Lv${Math.round(u.lv)}</small></div>
        <div class="gf-sub">${ROLES[role] ? `<span class="gf-role">${esc(ROLES[role].icon)} ${esc(ROLES[role].name)}</span>` : ''}${nat ? `<span>${esc(nat)}</span>` : ''}</div>
        <div class="gf-line">「${esc(line)}」</div>
        <div class="gf-btns">${inParty ? '<span class="gf-ok">출전 파티에 들어갔다</span>'
          : room ? '<button class="pri" data-gf="party">출전 파티에 넣기</button>' : `<span class="dim2">출전 파티가 가득 찼다 (일행 탭에서 바꾸기)</span>`}</div>
        <div class="gf-tap">화면을 누르면 닫힌다</div>
      </div>`;
    document.body.appendChild(w);
    // 소리와 등급별 효과
    try { sfx.gong(); } catch (e) { /* */ }
    setTimeout(() => { w.classList.add('gf-on'); try { r >= 3 ? sfx.levelup() : sfx.win(); } catch (e) { /* */ }
      if (r >= 3) { w.classList.add('gf-shake'); coinShower(r >= 4 ? 40 : 22); } }, r >= 3 ? 900 : 550);
    const close = () => { w.classList.add('gf-out'); setTimeout(() => { w.remove(); res(); }, 260); };
    let ready = false; setTimeout(() => { ready = true; }, r >= 3 ? 1300 : 800);   // 뒤집히기 전 실수로 닫히지 않게
    w.addEventListener('click', ev => {
      const b = ev.target.closest('[data-gf=party]');
      if (b) {
        ev.stopPropagation();
        if (!S.party.includes(u.uid) && S.party.length < E.partyCap(S)) { S.party.push(u.uid); E.fixRows(S); E.save(S); onDone?.(); }
        b.outerHTML = '<span class="gf-ok">출전 파티에 들어갔다</span>';
        return;
      }
      if (ready) close();
    });
  });
}
