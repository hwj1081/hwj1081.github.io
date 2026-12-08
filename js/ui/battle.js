import { factionInfo } from '../data/factions.js';
import { REGIONS, TERRAIN } from '../data/regions.js';
import { OFFICERS } from '../data/officers.js';
import { fmt, esc, josa } from './panels.js';

// ─── 전투 연출 ─────────────────────────────────────────────────
// 턴 종료 후 플레이어가 관련된 전투를 차례로 보여준다: 일기토 5합 → 3합 공방 → 결과.
// 모든 수치는 엔진이 이미 계산한 결과(battles)를 다시 보여줄 뿐이다.

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const MAX_SHOWN = 4; // 한 턴에 연출할 최대 전투 수 (나머지는 보고서로)
const PREF = 'me3a-battle-anim'; // 기기별 설정: 'off'면 연출을 건너뛴다
export const animOn = () => localStorage.getItem(PREF) !== 'off';
export const setAnim = on => localStorage.setItem(PREF, on ? 'on' : 'off');

export function playBattles(battles, onDone) {
  // 빈 거점(방어 병력 0)을 그냥 차지한 경우는 연출하지 않는다
  const real = battles.filter(b => b.def0 > 0);
  const list = real.slice(0, MAX_SHOWN);
  if (!list.length || !animOn()) return onDone();
  const m = document.querySelector('#modal');
  let idx = 0, skipAll = false, fast = false, timer = null, wake = null;
  const wait = ms => new Promise(res => {
    if (skipAll || fast || reduced()) return res();
    wake = res; timer = setTimeout(res, ms);
  });
  const hurry = () => { clearTimeout(timer); wake?.(); };
  const stop = async ms => { await wait(ms); return skipAll; }; // true면 연출 중단

  const finish = () => { skipAll = true; hurry(); m.classList.remove('open'); onDone(); };

  async function show(b) {
    fast = false;
    const A = factionInfo(b.attacker), D = factionInfo(b.defender);
    const name = id => id ? esc(OFFICERS[id].name) : '<small>장수 없음</small>';
    const side = (cls, f, chief, n) => `<div class="bside ${cls}">
        <div class="bhead"><span class="chip" style="background:${f.color}">${f.emblem}</span><b>${esc(f.name)}</b><span class="bchief">${name(chief)}</span></div>
        <div class="bbar"><i style="width:100%;background:${f.color}"></i></div>
        <div class="bnum"><b>${fmt(n)}</b><span class="bploy" hidden>🔥 계략!</span></div></div>`;
    const T = TERRAIN[REGIONS[b.to].terrain];
    m.innerHTML = `<div class="box battle">
      <h2>⚔️ ${esc(REGIONS[b.from].name)} → ${esc(REGIONS[b.to].name)}</h2>
      <p class="bsub">${T.icon} ${T.name}${b.wall0 ? ` · 성벽 ${b.wall0}` : ''} · ${idx + 1}/${list.length}${real.length > list.length ? ` (외 ${real.length - list.length}건은 보고서에)` : ''}</p>
      ${side('atk', A, b.atkChief, b.atk0)}
      <div class="bmid"><span class="bround">대치</span></div>
      ${side('def', D, b.defChief, b.def0)}
      <div class="bduel" hidden></div>
      <p class="bres" hidden></p>
      <div class="btns"><button class="primary" data-next>건너뛰기 ▶</button><button data-skip>전투 연출 모두 넘기기</button></div></div>`;
    m.classList.add('open');
    const q = s => m.querySelector(s);
    const next = q('[data-next]');
    next.onclick = () => { fast = true; hurry(); };
    q('[data-skip]').onclick = finish;
    const bar = (cls, n, max) => { q(`.bside.${cls} .bbar i`).style.width = `${Math.max(0, n / max * 100)}%`; q(`.bside.${cls} .bnum b`).textContent = fmt(n); };
    const max = Math.max(b.atk0, b.def0, 1);
    bar('atk', b.atk0, max); bar('def', b.def0, max);
    if (await stop(500)) return;

    // 일기토
    if (b.duel) {
      const du = b.duel, box = q('.bduel');
      box.hidden = false;
      box.innerHTML = `<p>🗡️ <b>일기토!</b> ${esc(OFFICERS[du.a].name)} vs ${esc(OFFICERS[du.d].name)}</p><div class="pips">${du.strikes.map(() => '<i></i>').join('')}</div>`;
      const pips = box.querySelectorAll('.pips i');
      for (let i = 0; i < du.strikes.length; i++) {
        if (await stop(380)) return;
        pips[i].className = du.strikes[i] ? 'a' : 'd';
        pips[i].textContent = OFFICERS[du.strikes[i] ? du.a : du.d].name[0]; // 그 합을 이긴 장수
      }
      if (await stop(300)) return;
      box.insertAdjacentHTML('beforeend', `<p class="dres">${esc(josa(`${OFFICERS[du.winner].name}이(가) 이겼습니다!`))}${du.killed ? ` <b>${esc(OFFICERS[du.loser].name)} 전사</b>` : ''}
        <small>(${du.atkWon ? '공격' : '방어'} 측 사기↑)</small></p>`);
      if (await stop(900)) return;
    }

    // 3합 공방
    for (let r = 0; r < b.rounds.length; r++) {
      const rd = b.rounds[r];
      q('.bround').textContent = `${r + 1}합`;
      q('.bmid').classList.remove('clash'); void q('.bmid').offsetWidth; q('.bmid').classList.add('clash');
      q('.bside.atk .bploy').hidden = !rd.pa;
      q('.bside.def .bploy').hidden = !rd.pd;
      bar('atk', rd.a, max); bar('def', rd.d, max);
      if (await stop(800)) return;
    }
    q('.bside.atk .bploy').hidden = true; q('.bside.def .bploy').hidden = true;
    q('.bround').textContent = '결과';

    const good = b.mine ? b.win : !b.win;
    const txt = b.win ? (b.mine ? '승리! 점령했습니다' : `${REGIONS[b.to].name} 함락`) : (b.mine ? '공략 실패, 퇴각' : '방어 성공!');
    const res = q('.bres');
    res.hidden = false; res.className = `bres ${good ? 'good' : 'bad'}`;
    res.textContent = `${good ? '🏆' : '💀'} ${txt}`;
    if (b.wall0 !== b.wall) res.insertAdjacentHTML('beforeend', ` <small>성벽 ${b.wall0}→${b.wall}</small>`);
    next.textContent = idx + 1 < list.length ? '다음 전투 ▶' : '보고서 보기';
    await new Promise(res2 => { next.onclick = res2; if (skipAll) res2(); });
  }

  (async () => {
    for (; idx < list.length && !skipAll; idx++) await show(list[idx]);
    if (!skipAll) { m.classList.remove('open'); onDone(); }
  })();
}
