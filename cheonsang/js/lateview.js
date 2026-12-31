// v0.11 화면: 장터 › 상관(본거지·수레와 배·투자), 일행 › 용병의 특훈, 지도의 도전(탑·대요괴), 기록, 관청의 전쟁 작전
import { CITIES, UNITS, ENEMIES, HUNTS, FACTIONS, MATS, SKILLS, RANKS, MONOPOLY } from './data.js';
import * as E from './engine.js';
import * as L from './late.js';
import { portrait } from './art.js';
import { sfx, bigText, coinShower } from './fx.js';
import { esc, won, toast, modal, openSheet, closeSheet } from './kit.js';
import { rankHtml, itemsHtml } from './battleview.js';
import * as XT from './extra.js';
import { sceneArt } from './scenes.js';
import * as ST from './story.js';
import * as ON from './online.js';
import { shiftLv } from './data.js';
import { toNewLv } from './data.js';
import { MAX_LEVEL } from './data.js';
import { v1Lv } from './data.js';
import { fromV1 } from './data.js';
// ── dungeon.js를 합침 (아티팩트 파일 수 줄이기, 2026-12-31) ──
const DG = (() => {
// 갈림길 굴 (v0.24): 열 층짜리 굴. 층마다 문 두세 개 중 하나를 골라 내려간다.
// 戰 싸움 · 精 정예(세고 보상 두 배) · 寶 보물(가끔 매복) · 休 쉼터(체력 회복). 5층은 두목, 10층은 굴의 주인.
// 체력은 층을 넘어 이어진다. 지면 거기서 끝(돈은 잃지 않음). 하루에 한 번 들어가고, 나오면 하루가 지난다.
// 굴은 주마다 바뀐다: 도적·해적·짐승·요괴 — 그 무리의 약점 역할(자동 편성 「약점」)을 데려가면 쉽다.

const DUNGEON = { unlock: fromV1(20), floors: 10, chief: 5 };
const THEMES = {
  thief:  { name: '산적 소굴', hanja: '賊窟', boss: 'den_mazeok', chief: 'bandit_chief', tale: '버려진 광산 깊은 곳에 산적들이 진을 쳤다.' },
  pirate: { name: '해적 동굴', hanja: '海窟', boss: 'den_nanhai', chief: 'pirate_chief', tale: '바닷물이 드나드는 동굴에 해적들이 보물을 숨겼다.' },
  beast:  { name: '맹수 굴',   hanja: '獸窟', boss: 'sangun', chief: 'tiger', tale: '산짐승이 사람을 피하지 않는다. 굴 끝에 산군이 산다.' },
  yokai:  { name: '요괴 굴',   hanja: '妖窟', boss: 'gumiho', chief: 'oni', tale: '밤마다 도깨비불이 새어 나오는 굴. 끝에서 여우가 웃는다.' },
};
const ORDER = ['yokai', 'thief', 'beast', 'pirate'];
const FIT = { yokai: 1.0, thief: 1.25, beast: 0.97, pirate: 1.2 };
const BOSS_FIT = { yokai: 0.85, thief: 0.85, beast: 0.75, pirate: 0.78 };
const DOORS = {
  fight: { ic: '戰', name: '싸움', desc: '보통 적 무리' },
  elite: { ic: '精', name: '정예', desc: '센 적 · 보상 두 배' },
  chest: { ic: '寶', name: '보물', desc: '돈 상자 · 가끔 매복' },
  rest:  { ic: '休', name: '쉼터', desc: '일행 체력 35% 회복' },
  chief: { ic: '頭', name: '두목', desc: '두목과 졸개 · 쇠 상자' },
  boss:  { ic: '主', name: '굴의 주인', desc: '굴의 주인 · 금 상자' },
};

const weekOf = s => Math.floor(s.day / 7);
// 층마다 같은 문이 나오도록 (주차·층) 씨앗
const rng = (a, b) => { let x = ((a * 73856093) ^ (b * 19349663) ^ 0x9e3779b9) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

function ensure(s) {
  const wk = weekOf(s);
  if (!s.dungeon || s.dungeon.week !== wk) s.dungeon = { week: wk, theme: ORDER[wk % ORDER.length], best: 0, cleared: false, lastDay: s.dungeon?.lastDay ?? -1, run: null, runs: s.dungeon?.runs || 0 };
  return s.dungeon;
}
const heroLv = s => s.units.find(E.isHero)?.lv || 1;
const isOpen = s => heroLv(s) >= DUNGEON.unlock;
const theme = s => THEMES[ensure(s).theme];

// 층의 문들
function doorsAt(s, floor) {
  const D = ensure(s);
  if (floor === DUNGEON.chief) return ['chief'];
  if (floor === DUNGEON.floors) return ['boss'];
  const R = rng(D.week + 7, floor), rest = ['elite', 'chest', 'rest'];
  const two = [];
  if (floor === 4 || floor === 9) two.push('rest');
  while (two.length < 2) { const k = rest[Math.floor(R() * rest.length)]; if (!two.includes(k)) two.push(k); }
  return ['fight', ...two];
}

// 적: 굴에 들어갈 때 정한 레벨(run.lv) 기준
const POOL = fam => Object.keys(ENEMIES).filter(k => ENEMIES[k].fam === fam && !ENEMIES[k].boss && !ENEMIES[k].chief && !ENEMIES[k].bounty);
function foesFor(s, floor, kind) {
  const D = ensure(s), T = THEMES[D.theme], lv = D.run.lv, R = rng(D.week * 31 + floor, kind.length);
  const pool = POOL(D.theme), pk = () => pool[Math.floor(R() * pool.length)];
  // 세기: 층마다 조금씩 · 굴마다 맞춤(FIT) · 높은 레벨 보정(siege.js와 같은 식)
  const adj = Math.max(0.6, Math.min(1.05, 1 - 0.005 * (v1Lv(lv) - 30)));
  const m = (1 + 0.035 * floor) * (FIT[D.theme] || 1) * adj, L = d => Math.min(MAX_LEVEL + 5, shiftLv(lv, d));
  if (kind === 'boss') return [{ eid: T.boss, boss: true, lv: L(3), mult: BOSS_FIT[D.theme] * (FIT[D.theme] || 1) * adj * (UNITS[T.boss] ? 1 : Math.max(0.7, 1 - 0.005 * Math.max(0, lv - 40))) }, { eid: pk(), lv: L(1), mult: m }, { eid: pk(), lv: L(1), mult: m }];
  if (kind === 'chief') return [{ eid: T.chief, lv: L(2), mult: m * 1.25, hpm: 1.6 }, { eid: pk(), lv: L(0), mult: m }, { eid: pk(), lv: L(0), mult: m }];
  if (kind === 'elite') return [{ eid: pk(), lv: L(2), mult: m * 1.25 }, { eid: pk(), lv: L(2), mult: m * 1.25 }, { eid: pk(), lv: L(2), mult: m * 1.25 }];
  const n = floor >= 6 ? 4 : 3;
  return Array.from({ length: n }, () => ({ eid: pk(), lv: L(floor >= 6 ? 1 : 0), mult: m }));
}

function canEnter(s) {
  const D = ensure(s);
  if (!isOpen(s)) return `주인공이 Lv${DUNGEON.unlock} 이상이어야 들어갈 수 있습니다`;
  if (D.run) return null;   // 하던 길 이어 가기
  if (D.lastDay === s.day) return '오늘은 이미 굴에 다녀왔다. 내일 다시';
  return null;
}
function enter(s) {
  const D = ensure(s), err = canEnter(s); if (err) return err;
  if (!D.run) { D.run = { floor: 1, lv: Math.max(1, Math.round(E.avgLevel(s))), path: [], got: 0 }; D.lastDay = s.day; D.runs++; }
  return null;
}
const partyHpPct = s => { const P = E.partyUnits(s); return P.reduce((t, u) => t + u.hp, 0) / Math.max(1, P.reduce((t, u) => t + E.unitStats(s, u).hp, 0)); };

// 싸움 없는 문: 보물·쉼터. 매복이면 'ambush'를 돌려준다 (부른 쪽이 싸움을 연다)
function openDoor(s, kind) {
  const D = ensure(s), run = D.run, f = run.floor, lv = run.lv;
  if (kind === 'rest') {
    for (const u of E.partyUnits(s)) { const mx = E.unitStats(s, u).hp; u.hp = Math.min(mx, u.hp + Math.round(mx * 0.35)); }
    return { text: '샘물가에서 쉬었다. 일행 체력이 35% 돌아왔다.' };
  }
  if (kind === 'chest') {
    const R = rng(D.week * 13 + f, 3);
    if (R() < 0.3) return { ambush: true, text: '상자를 여는 순간 숨어 있던 무리가 덮쳤다!' };
    const g = Math.round(lv * 80 * (1 + f * 0.1)), out = {};
    s.player.gold += g; run.got += g;
    let txt = `상자에서 ${g.toLocaleString()}냥을 찾았다.`;
    if (R() < 0.3) { E.openBox(s, 1, out, { src: '굴의 보물 상자' }); txt += ' 장비도 하나 들어 있었다.'; }
    return { text: txt, items: out.items || [] };
  }
  return null;
}

// 한 층을 이기면 (BATTLE_HOOKS)
function afterFight(s, ctx, win, out) {
  const D = ensure(s), run = D.run; if (!run) return;
  const notes = (out.notes ??= []);
  if (!win) { notes.push(`${run.floor}층에서 밀려났다. 굴 밖으로 나왔다. (이번 주 최고 ${D.best}층)`); end(s); return; }
  const f = run.floor, lv = run.lv, k = ctx.door, mul = k === 'elite' ? 2 : k === 'chief' ? 2.5 : k === 'boss' ? 4 : k === 'ambush' ? 1.5 : 1;
  const g = Math.round(lv * 40 * mul * (1 + f * 0.1));
  s.player.gold += g; out.gold += g; run.got += g;
  const mats = out.mats ??= {};
  const addM = (m, n) => { s.player.mats[m] = (s.player.mats[m] || 0) + n; mats[m] = (mats[m] || 0) + n; };
  if (k === 'elite') addM('spirit', 1);
  if (k === 'chief') { addM('spirit', 2); E.openBox(s, 2, out, { ilv: lv, src: '두목의 궤짝' }); }
  if (k === 'boss') {
    addM('spirit', 3); addM('star', 1); E.openBox(s, 3, out, { ilv: lv, src: '굴의 주인의 보물' });
    if (!D.cleared) { const b = lv * 600; s.player.gold += b; out.gold += b; run.got += b; notes.push(`이번 주 처음으로 굴 끝까지 갔다! 첫 정복 보상 ${b.toLocaleString()}냥.`); }
    D.cleared = true;
  }
  notes.push(`${f}층 돌파 · 굴 보상 ${g.toLocaleString()}냥`);
  D.best = Math.max(D.best, f);
  run.floor++;
  if (run.floor > DUNGEON.floors) { notes.push(`굴을 끝까지 정복했다. 이번에 모두 ${run.got.toLocaleString()}냥.`); end(s); }
}
function end(s) { const D = ensure(s); if (!D.run) return; D.run = null; E.tick(s); }
E.BATTLE_HOOKS.push((s, ctx, win, out) => { if (ctx.kind === 'dungeon') afterFight(s, ctx, win, out); });
return { DUNGEON, THEMES, DOORS, ensure, heroLv, isOpen, theme, doorsAt, foesFor, canEnter, enter, partyHpPct, openDoor, afterFight, end };
})();

let H = null;   // { getS, render, runBattle, setTab, commit }
export function init(h) { H = h; }
const S = () => H.getS();
const fname = f => FACTIONS[f]?.name || f;
const matTxt = o => Object.entries(o).filter(([, n]) => n).map(([m, n]) => m === 'gold' ? won(n) : `${MATS[m].name} ${n}`).join(', ');

// ---------------- 할 일 ----------------
export const todoCount = () => L.todos(S()).length;
export const todoItems = () => L.todos(S());
export const todoHtml = () => todoList(L.todos(S()));
function todoList(list) {
  return list.length ? `<div class="todo-list">${list.map(x => `<button class="ti" data-act="todo-go" data-t="${x.go}"><b>${esc(x.k)}</b><span>${esc(x.t)}</span></button>`).join('')}</div>` : '<div class="empty">지금 급한 일은 없다.</div>';
}

// ---------------- 장터 › 상관: 점포·도시 투자·본거지·수레와 배 (v0.19에 한곳으로) ----------------
export function renderHouse() {
  const s = L.ensure(S()), here = s.player.city;
  return `<div class="sec">${esc(CITIES[here].name)} 점포</div>${XT.shopCard(true)}${investSection(s, here)}
    ${XT.shopsSection()}${baseSection(s, here)}${shipSection(s)}${luxSection(s)}`;
}
export const renderTrain = () => trainSection(L.ensure(S()));
export const renderChallenges = () => challengeSection(L.ensure(S()));
export const renderLog = () => logSection(S());
// 아래 탭 '상단'에 붉은 점: 전직할 용병이나 풀 봉인석이 있을 때
export function companyAlert() {
  const s = S();
  return s.player.seals.length > 0 || s.units.some(u => E.nextStep(s, u)?.ready);
}

// 갈림길 굴 (v0.24)
const FAM_NAME = { thief: '도적', pirate: '해적', beast: '짐승', yokai: '요괴' };
const WEAK_NAME = { thief: '돌격', pirate: '사격', beast: '사격', yokai: '책사' };
function dgTrack(s) {
  const D = DG.ensure(s), run = D.run;
  return `<div class="dgtrack">${Array.from({ length: DG.DUNGEON.floors }, (_, i) => { const f = i + 1, ic = run?.path[i];
    return `<span class="${run && f === run.floor ? 'cur' : ic ? 'done' : f <= D.best ? 'best' : ''} ${f === DG.DUNGEON.chief || f === DG.DUNGEON.floors ? 'key' : ''}">${ic || (f === DG.DUNGEON.floors ? '主' : f === DG.DUNGEON.chief ? '頭' : f)}</span>`; }).join('')}</div>`;
}
function dungeonCard(s) {
  const D = DG.ensure(s), T = DG.theme(s), open = DG.isOpen(s), why = DG.canEnter(s);
  return `<div class="sec">갈림길 굴 · 이번 주 「${T.name}」</div>
    <div class="card dgcard"><div class="row" style="gap:12px"><div class="dgh">${T.hanja}</div>
      <div class="sp"><h4>${T.name} <span class="dim2">${FAM_NAME[D.theme]} 무리</span></h4>
        <div class="stat">이번 주 최고 <b class="gold">${D.best}층</b>/10${D.cleared ? ' · <b class="gold">정복</b>' : ''} · 약점 <b>${WEAK_NAME[D.theme]}</b></div></div></div>
      ${dgTrack(s)}
      <div class="dim2 hint">${esc(T.tale)} 층마다 문 두세 개 중 하나를 골라 내려간다. 戰 싸움 · 精 정예(세고 보상 두 배) · 寶 보물(가끔 매복) · 休 쉼터(체력 35% 회복). 5층은 두목(쇠 상자), 10층은 굴의 주인(금 상자·천외운철, 주마다 첫 정복 보너스). 체력은 층을 넘어 이어지고, 지면 굴 밖으로 나온다(돈은 잃지 않음). 하루에 한 번 들어가고, 나오면 하루가 지난다. 굴은 이레마다 바뀐다.</div>
      <div class="two" style="margin-top:8px"><button data-act="autoparty" data-k="weak" data-fam="${D.theme}" ${open ? '' : 'disabled'}>약점 편성<small>${WEAK_NAME[D.theme]} 먼저</small></button>
        <button class="pri" data-act="delve" ${why ? 'disabled' : ''}>${!open ? `🔒 주인공 Lv${DG.DUNGEON.unlock}부터` : D.run ? `${D.run.floor}층부터 이어 가기` : why ? esc(why) : '굴에 들어가기'}</button></div></div>`;
}
async function delve() {
  const s = S();
  if (fail(DG.enter(s))) return;
  H.commit(); sfx.gong();
  for (;;) {
    const D = DG.ensure(s), run = D.run; if (!run) break;
    const f = run.floor, doors = DG.doorsAt(s, f), T = DG.theme(s), hp = Math.round(DG.partyHpPct(s) * 100);
    const k0 = await modal(`${sceneArt('dg_' + D.theme, { title: `${esc(T.name)} ${f}층`, sub: T.hanja })}${dgTrack(s)}
      <p class="dim2" style="text-align:center">일행 체력 <b class="${hp < 40 ? 'dn' : ''}">${hp}%</b> · 지금까지 ${won(run.got)}</p>
      <p style="text-align:center">${doors.length > 1 ? '어느 문으로 갈까?' : f === DG.DUNGEON.floors ? '굴 끝에서 무언가가 기다린다.' : '두목이 길을 막고 있다.'}</p>`,
      [...doors.map(k => ({ label: `${DG.DOORS[k].ic}  ${DG.DOORS[k].name} — ${DG.DOORS[k].desc}`, cls: k === 'boss' || k === 'chief' ? 'warn' : k === 'rest' ? '' : 'pri', value: k })), { label: '굴에서 나오기', value: false }]);
    if (!k0) { const got = run.got; DG.end(s); H.commit(); toast(`굴에서 나왔다. 이번에 ${won(got)}.`); break; }
    let k = k0;
    run.path.push(DG.DOORS[k].ic);
    if (k === 'rest' || k === 'chest') {
      const o = DG.openDoor(s, k);
      if (!o.ambush) { if (k === 'chest') sfx.bigcoin(); else sfx.tap(); run.floor++; H.commit(); await modal(`<h3>${DG.DOORS[k].ic} ${DG.DOORS[k].name}</h3><p>${esc(o.text)}</p>${itemsHtml(o.items)}`, [{ label: '더 내려간다', cls: 'pri', value: true }]); continue; }
      await modal(`<h3>매복!</h3><p>${esc(o.text)}</p>`, [{ label: '맞서 싸운다', cls: 'warn', value: true }]);
      k = 'ambush';
    }
    if (k === 'boss' || k === 'chief') sfx.gong();
    const out = await fight({ title: `${T.name} ${f}층 · ${k === 'ambush' ? '매복' : DG.DOORS[k].name}`, enemies: DG.foesFor(s, f, k === 'ambush' ? 'fight' : k), ctx: { kind: 'dungeon', door: k } });
    H.commit();
    if (out.won && k === 'boss') { coinShower(40); bigText('굴 정복', T.name); }
    if (!out.won) break;
  }
  H.render();
}

function challengeSection(s) {
  const T = s.tower, open = L.towerOpen(s), next = Math.floor(T.claimed / 10) * 10 + 10;
  const R = next <= L.TOWER.max ? L.towerReward(next) : null;
  let html = dungeonCard(s) + `<div class="sec">후반 도전 · 탑·대요괴</div>
    <div class="card"><div class="row"><div class="sp"><h4>시련의 탑</h4>
      <div class="stat">최고 <b class="gold">${T.best}층</b>${T.best ? ` <span class="dim2">(Lv${L.floorLv(T.best)})</span>` : ''} / ${L.TOWER.max}층 · 1층 Lv${L.floorLv(1)}부터 꼭대기 Lv${L.floorLv(L.TOWER.max)}까지 · 체력은 층마다 이어지고 ${L.TOWER.rest}층마다 쉼터에서 회복</div>
      <div class="dim2">${L.towerFrom(s) ? `다음엔 ${L.towerFrom(s) + 1}층(Lv${L.floorLv(L.towerFrom(s) + 1)})부터` : '1층부터'} 오른다. 한 번 오르는 데 하루. ${L.TOWER.milestone}층마다 큰 보상. ${R ? `${next}층 첫 돌파: ${matTxt({ gold: R.gold, spirit: R.spirit, star: R.star })}` : ''}</div></div>
      <div class="floor">${T.best}</div></div>
      <button class="pri" style="width:100%;margin-top:8px" data-act="tower" ${open ? '' : 'disabled'}>${open ? '탑 오르기' : `🔒 주인공 Lv${L.TOWER.unlock}부터`}</button></div>`;
  html += wtCard(s);
  const beaten = L.bossesBeaten(s);
  html += `<div class="card"><h4>대요괴</h4>
    <div class="dim2">${L.mythicOpen(s) ? '사방에 대요괴가 나타났다. 그 도시에 가면 이 지도 탭 위쪽에 도전 카드가 뜬다. 대요괴마다 한 주(월요일 시작)에 한 번 보상을 준다.' : `요괴 깊은 골의 보스를 ${L.MYTHIC_NEED}곳에서 쓰러뜨리면 나타난다 (지금 ${beaten}곳).`}</div>
    ${Object.entries(L.MYTHIC).map(([k, M]) => `<div class="row" style="margin-top:6px"><span class="sp">${L.mythicOpen(s) ? `<b>${esc(ENEMIES[k].name)}</b> · ${esc(HUNTS[M.hunt].name)}(${esc(CITIES[HUNTS[M.hunt].city].name)})` : '???'}</span><span class="dim2">${s.mythic[k] ? `${s.mythic[k]}번 이김` : ''}</span></div>`).join('')}
    <div class="dim2 hint" style="margin-top:6px">처음 이기면 대요괴의 장신구·천외운철·용린 2. 그 뒤로는 50%로 용린 1, 아주 드물게(${L.MYTH_GEAR_CHANCE * 100}%) 신화 장비. 용린은 신화 전직에 쓴다. 천외운철로 대장간에서 전설 장비를 만든다. 전설 무기·갑옷을 함께 끼면 공격·방어 +8%, 전설 장신구까지면 필살 게이지 +15%.</div></div>`;
  return html;
}

function baseSection(s, here) {
  const B = s.base;
  if (!B) return `<div class="sec">상단 본거지</div><div class="card"><div class="stat">원하는 도시 한 곳에 본거지를 세우고 건물을 올린다. 나중에 옮길 수 있다.</div>
    <button class="pri" style="width:100%;margin-top:8px" data-act="base-build">${esc(CITIES[here].name)}에 세우기 ${won(L.BASE.build)}</button></div>`;
  const at = L.atBase(s);
  const rows = Object.entries(L.BASE.b).map(([k, b]) => {
    const lv = L.bLv(s, k), cost = L.BASE.cost[lv + 1], noDock = k === 'dock' && !L.coastal(B.city);
    return `<div class="bld"><div><b>${b.name}</b> <span class="dim2">${lv}/${L.BASE_MAX}단계</span><div class="stat">${lv ? esc(b.desc(lv)) : '아직 없음'}</div>${cost ? `<div class="dim2">다음: ${esc(b.desc(lv + 1))}</div>` : ''}</div>
      ${cost ? `<button class="sm ${at && !noDock ? 'pri' : ''}" data-act="bld" data-k="${k}" ${at && !noDock ? '' : 'disabled'}>${noDock ? '바닷가 아님' : won(cost)}</button>` : '<span class="gold">완성</span>'}</div>`;
  }).join('');
  return `<div class="sec">상단 본거지 · ${esc(CITIES[B.city].name)}</div><div class="card">${rows}
    ${at ? '<div class="dim2" style="margin-top:6px">본거지 도시에서만 건물을 올린다.</div>' : `<button style="width:100%;margin-top:8px" data-act="base-build">본거지를 ${esc(CITIES[here].name)}${QJ(CITIES[here].name)} 옮기기 ${won(L.BASE.move)}</button><div class="dim2">건물은 그대로 옮겨 간다. 조선소는 바닷가 도시에서만 쓸모가 있다.</div>`}</div>`;
}
// 진귀각: 희귀품 상점(주마다 바뀜)·재료 묶음·주간 경매·사치 칭호. 힘과는 상관없다
function luxSection(s) {
  if (!L.luxOpen(s)) return `<div class="sec">진귀각(珍貴閣)</div><div class="card lockc"><div class="stat">🔒 주인공 Lv${L.LUX.open}부터. 큰돈을 쓸 곳 — 문장 테·무늬·칭호 같은 꾸밈과 귀한 재료, 동료들과 겨루는 주간 경매.</div></div>`;
  const X = L.luxEnsure(s), t = L.luxTier(s), next = L.LUX.tiers[t + 1], ttl = L.luxTitle(s);
  const shelf = L.luxShelf().map(k => { const it = L.LUX_ITEMS[k], own = !!X.own[k];
    return `<div class="luxrow"><span class="lxpv">${ON.luxPreview(s, it)}</span><span class="sp"><b>${esc(it.name)}</b> <span class="dim2">${ON.luxKind(it)}</span></span>
      ${own ? '<span class="gold">보유</span>' : `<button class="sm ${s.player.gold >= it.cost ? 'pri' : ''}" data-act="lux-buy" data-k="${k}">${won(it.cost)}</button>`}</div>`; }).join('');
  const lots = L.luxLots().map(k => { const o = L.LUX_LOTS[k], got = L.lotBought(s, k);
    return `<div class="luxrow"><span class="lxpv"><span class="mi">${MATS[o.m].icon}</span></span><span class="sp"><b>${esc(MATS[o.m].name)} ${o.n}개</b> <span class="dim2">한 주에 한 번 · 가진 것 ${s.player.mats[o.m] || 0}</span></span>
      ${got ? '<span class="dim2">이번 주 삼</span>' : `<button class="sm" data-act="lux-lot" data-k="${k}">${won(o.cost)}</button>`}</div>`; }).join('');
  return `<div class="sec">진귀각(珍貴閣) · 이번 주 진열</div><div class="card">
    <div class="row"><span class="sp"><b>쓴 돈 ${won(X.spent || 0)}</b>${ttl ? ` · 칭호 <span class="luxt">${esc(ttl)}</span>` : ''}
      <div class="dim2">${next ? `${won(next[0] - (X.spent || 0))} 더 쓰면 「${esc(next[1])}」` : '가장 높은 단계에 올랐다'} · 힘에는 영향이 없다 · 월요일마다 진열이 바뀐다</div></span>
      <button class="sm" data-act="lux-title">칭호</button></div>
    ${shelf}<div class="cr-sec">귀한 재료</div>${lots}</div>
    <div class="sec">주간 경매</div><div class="card">${ON.aucHtml(s, () => H.render())}</div>`;
}
const QJ = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return (c >= 0 && c % 28 && c % 28 !== 8) ? '으로' : '로'; };

function shipSection(s) {
  const cur = L.SHIPS[s.player.ship || 0], next = L.SHIPS[(s.player.ship || 0) + 1];
  const n = E.cartNext(s);
  return `<div class="sec">수레와 배</div><div class="card">
    <div class="row"><span class="sp"><b>수레</b> <span class="dim2">${E.cargoCount(s)}/${E.cartCap(s)}칸${E.cartCap(s) > E.landCap(s) ? ` (육로 ${E.landCap(s)} · 배 +${E.cartCap(s) - E.landCap(s)})` : ''}</span></span>${n ? `<button class="sm" data-act="cart">늘리기 ${won(n.cost)}</button>` : '<span class="gold">가장 큰 수레</span>'}</div>
    <div class="row" style="margin-top:8px"><b class="sp">무역선</b></div>
    <div class="stat">${cur ? `<b>${esc(cur.name)}</b> · 뱃길 짐칸 +${cur.hold} · 뱃길 ${Math.round((1 - cur.speed) * 100)}% 빠름 · 뱃삯 없음 · 풍랑 ${Math.round((1 - cur.storm) * 100)}% 덜 만남` : `배가 없어 나룻배를 탄다 (뱃삯 ${won(E.ferryFee(s))}).`}</div>
    <div class="dim2 hint">배의 짐칸은 바닷가 도시와 뱃길에서만 쓴다. 짐이 수레보다 많으면 육로로는 못 간다.${(s.player.ship || 0) >= 2 ? ' 전쟁으로 봉쇄된 항구도 뚫고 간다.' : ' 대형 정크부터는 봉쇄된 항구도 뚫는다.'}</div>
    ${next ? `<button style="width:100%;margin-top:8px" class="${L.atBase(s) && L.bLv(s, 'dock') > (s.player.ship || 0) ? 'pri' : ''}" data-act="ship">「${esc(next.name)}」 짓기 ${won(next.cost)}<small style="display:block">짐칸 +${next.hold} · 본거지 조선소 ${(s.player.ship || 0) + 1}단계 필요</small></button>` : '<div class="gold" style="margin-top:6px">가장 큰 배를 가졌다.</div>'}</div>`;
}

// 도시 깃발: 순위 한 줄 (상관 투자 카드)과 자세히 보기 창 (도시 이름 칸 칩)
function flagStat(s, c) {
  const rank = ON.flagRank(c, s), top = rank[0], my = s.invest?.[c] || 0, me = rank.find(x => x.mine);
  const step = L.INVEST.step, max = L.INVEST.max;
  if (ON.flagBannedMe(c) && my) return { rank, top, my, text: '관리에서 깃발 자격이 빠져 있다', bad: true };
  if (top?.mine) { const nx = rank[1]; return { rank, top, my, mine: true, text: nx ? `2위 ${esc(nx.name)}와 ${won(top.v - nx.v)} 차이` : '경쟁자 없음' }; }
  if (!top) return { rank, top, my, text: `${won(step)}만 넣어도 깃발을 꽂는다` };
  const need = Math.ceil((top.v - my + 1) / step) * step;
  return { rank, top, my, me, text: my + need > max ? `1위가 상한(${won(max)})에 가까워 넘을 수 없다` : `1위까지 ${won(need)} 더` };
}
export function flagRankLine(s, c) {
  const F = flagStat(s, c), off = Math.round((1 - MONOPOLY.discount) * 100);
  return `<div class="flagrank${F.mine ? ' mine' : ''}"><b>⚑ ${F.top ? (F.mine ? '내 깃발' : `깃발 주인 ${esc(F.top.name)} ${won(F.top.v)}`) : '깃발 주인 없음'}</b> · <span class="${F.bad ? 'dn' : ''}">${F.text}</span>${F.rank.length > 1 ? ` <button class="sm lnk" data-act="flag-info" data-c="${c}">순위 ${F.rank.length}</button>` : ''}<div class="dim2">깃발 주인은 이 도시 특산품을 ${off}% 싸게 산다</div></div>`;
}
export function flagSheet(s, c) {
  const F = flagStat(s, c), off = Math.round((1 - MONOPOLY.discount) * 100), here = s.player.city === c;
  openSheet(`<h3>⚑ ${esc(CITIES[c].name)} 깃발</h3>
    ${F.rank.length ? `<div class="mem">${F.rank.slice(0, 5).map((x, i) => `<span>${i + 1}위 ${i ? '' : '⚑ '}${x.mine ? '<b class="gold">' + esc(x.name) + ' (나)</b>' : esc(x.name)}</span><span class="num">${won(x.v)}</span>`).join('')}</div>` : '<p class="dim2">아직 아무도 투자하지 않았다.</p>'}
    ${F.rank.length > 5 && F.me && F.rank.indexOf(F.me) >= 5 ? `<div class="dim2">내 순위 ${F.rank.indexOf(F.me) + 1}위 · ${won(F.my)}</div>` : ''}
    <p style="margin-top:8px">내 투자 <b>${won(F.my)}</b> · <span class="${F.bad ? 'dn' : ''}">${F.text}</span></p>
    <p class="dim2">도시마다 투자 1위(같으면 먼저 채운 사람)가 깃발 주인이다. 깃발 주인은 이 도시 특산품을 ${off}% 싸게 산다.${here ? '' : ' 투자는 그 도시에 가서 장터 › 상관에서 한다.'}</p>
    <div class="row" style="gap:6px;margin-top:8px">${here ? '<button class="pri" data-act="flag-go">투자하러 가기</button>' : ''}<button data-act="close-sheet">닫기</button></div>`);
}
function investSection(s, here) {
  const v = s.invest[here] || 0, list = Object.entries(s.invest);
  return `<div class="card"><b>도시 투자</b>
    <div class="stat">투자 ${won(v)} / ${won(L.INVEST.max)} · 매달 배당 ${won(L.dividend(s, here))} (${L.INVEST.div * 100}%) · 세금 −${Math.round(L.investTax(s, here) * 100)}%p</div>
    ${flagRankLine(s, here)}
    <div class="dim2 hint">투자한 만큼 이 도시 특산품이 더 많이 나고(값이 싸짐), 1만·3만·10만 냥이면 세금이 1·2·3%p 준다. 배당은 ${won(L.INVEST.divMax)}까지. <b>이 도시 투자 1위가 도시 깃발</b>을 꽂고 특산품을 10% 싸게 산다(같은 금액이면 먼저 채운 사람). 되찾으면 80%만 돌아온다.</div>
    <div class="row" style="margin-top:8px;gap:6px">${[1, 5, 50].map((n, i) => `<button class="sm ${i ? '' : 'pri'} sp" data-act="invest" data-n="${n}" ${s.player.gold >= n * L.INVEST.step && v + n * L.INVEST.step <= L.INVEST.max ? '' : 'disabled'}>+${n}만</button>`).join('')}<button class="sm sp" data-act="divest" ${v ? '' : 'disabled'} style="white-space:nowrap">되찾기</button></div>
    ${list.length > 1 || (list.length && !v) ? `<div class="mem" style="margin-top:8px">${list.map(([c, x]) => `<span>${esc(CITIES[c].name)}</span><span class="num">${won(x)}</span><span class="dim2">월 ${won(L.dividend(s, c))}</span>`).join('')}</div>` : ''}
    ${s.investLog?.length ? `<details style="margin-top:8px"><summary class="dim2">투자 내역 ${s.investLog.length}건</summary><div class="mem">${[...s.investLog].reverse().map(x => `<span>${esc(E.dateText(x.day))} ${esc(CITIES[x.c]?.name || x.c)}</span><span class="num">${x.d > 0 ? '+' : '−'}${won(Math.abs(x.d))}</span><span class="dim2">${esc(x.why)} · 남음 ${won(x.v)}</span>`).join('')}</div></details>` : ''}</div>`;
}

// v0.28: 일행 화면에는 한꺼번에 특훈 한 줄만. 한 명씩은 용병 창(trainButton)에서
export function trainButton(u) {
  const s = S(), cap = L.trainCap(s);
  if (u.away) return `<button style="width:100%;margin-top:8px" data-act="train-back" data-u="${u.uid}">훈련소에서 데려오기<small>${L.awayDone(u) ? `다 되었다 · 경험치 +${u.away.exp}` : `${awayLeft(u)} 남음 · 지금 데려오면 경험치 없음`}</small></button>`;
  const away = E.isHero(u) || u.lv >= E.lvCap(s, u) || !ST.isOpen(s, 'train') ? '' : `<button style="width:100%;margin-top:8px" data-act="train-away" data-u="${u.uid}">훈련소에 맡기기<small>${won(L.trainAwayCost(s, u))} · ${L.TRAIN_AWAY.hours}시간 뒤 경험치 +${L.trainAwayExp(u)} · 자리 ${L.awayList(s).length}/${L.trainSlots(s)}</small></button>`;
  return away + (u.lv < cap ? `<button style="width:100%;margin-top:8px" data-act="train" data-u="${u.uid}">특훈 Lv${u.lv} → ${u.lv + 1}<small>${won(L.trainCost(s, u))} · Lv${cap}까지</small></button>` : '');
}
const awayLeft = u => { const m = Math.max(0, Math.ceil((u.away.until - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };
function trainSection(s) {
  const A = L.awayList(s);
  const camp = `<div class="card" style="margin-top:10px"><div class="row"><b class="sp">훈련소</b><span class="dim2">자리 ${A.length}/${L.trainSlots(s)}</span></div>
    ${A.length ? A.map(u => `<div class="row" style="margin-top:6px"><span class="sp">${esc(E.unitName(s, u))} <span class="dim2">Lv${u.lv} · ${L.awayDone(u) ? '<b class="gold">다 되었다</b>' : `${awayLeft(u)} 남음`}</span></span>
      <button class="sm ${L.awayDone(u) ? 'pri' : ''}" data-act="train-back" data-u="${u.uid}">데려오기</button></div>`).join('')
      : `<div class="dim2 hint">대기 용병을 맡기면 ${L.TRAIN_AWAY.hours}시간 뒤 반나절 사냥만큼 경험치를 얻는다. 용병 창에서 맡긴다. 본거지 훈련장 단계마다 자리가 늘어난다.</div>`}</div>`;
  const cap = L.trainCap(s), lag = s.units.filter(u => u.lv < cap);
  if (!lag.length) return camp;
  const sum = lag.reduce((t, u) => t + L.trainCost(s, u), 0), tl = L.bLv(s, 'train');
  return camp + `<div class="card row" style="margin-top:10px"><span class="sp"><b>특훈</b> <span class="dim2">뒤처진 용병 ${lag.length}명 · Lv${cap}까지${tl ? ` · 훈련장 ${tl * 10}% 할인` : ''}</span></span>
    <button class="sm" data-act="train-all" ${s.player.gold < sum ? 'disabled' : ''}>모두 +1 ${won(sum)}</button></div>`;
}

function logSection(s) {
  const lg = s.battleLog || [];
  if (!lg.length) return '';
  return `<div class="sec">지난 전투</div>${lg.slice(0, 3).map(r => `<div class="card"><div class="row"><b class="sp">${esc(r.title)}</b><span class="${r.win ? 'gold' : 'up'}">${r.win ? '승리' : '패배'}</span></div><div class="dim2">${E.dateText(r.day)}</div>${rankHtml(r)}</div>`).join('')}`;
}

// ---------------- 지도 탭: 대요괴 카드 ----------------
export function mapCards() {
  const s = L.ensure(S()), here = s.player.city;
  let html = '';
  for (const k of L.mythicHere(s)) html += `<div class="card war"><div class="row"><div class="sp"><h4>대요괴 · ${esc(ENEMIES[k].name)} Lv${L.MYTHIC[k].lv}${L.mythicDoneWeek(s, k) ? ' <span class="tag">이번 주 끝</span>' : ''}</h4><div class="dim2">${esc(HUNTS[L.MYTHIC[k].hunt].name)} · ${s.mythic[k] ? `${s.mythic[k]}번 이김` : '아직 아무도 이기지 못했다'}</div></div>
    <button class="warn sm" data-act="mythic" data-k="${k}">도전</button></div></div>`;
  return html ? `<div class="sec">강적</div>${html}` : '';
}

// ---------------- 관청: 출정 건의, 작전, 용병 계약, 큰 전투 ----------------
export const mercButton = (w, owner) => `<button data-act="merc" data-w="${w.id}">용병 계약<small>계약금 ${won(L.MERC.upfront)}, 이길 때마다 ${won(L.MERC.perWin)} · 상대 나라와 덜 틀어짐</small></button>`;
// 결전 준비: 높은 관직(장수)의 작전 회의 — 보급로 강화·기습
export function warPlan(w, owner) {
  const s = S();
  if (!L.canCommand(s, owner)) return '';
  const ready = L.orderReady(s, w);
  return `<div class="dim2" style="margin-top:8px">결전 준비 · 작전 회의 (장수 · 열흘에 한 번${ready ? '' : ` · ${L.GENERAL.orderGap - (s.day - w.orderDay)}일 뒤`})</div>
    <div class="two"><button data-act="w-supply" data-w="${w.id}" ${ready ? '' : 'disabled'}>보급로 강화<small>${won(L.GENERAL.supply)} · 전세 +10</small></button>
    <button data-act="w-raid" data-w="${w.id}" ${ready ? '' : 'disabled'}>기습<small>전투 · 이기면 전세 +20</small></button></div>`;
}
export function bigButton(w) {
  if (w.bigDone) return '';
  return `<button class="warn" style="width:100%;margin-top:8px" data-act="bigwar" data-w="${w.id}" ${w.warMerit >= L.BIG.merit ? '' : 'disabled'}>큰 전투: 대회전${w.warMerit >= L.BIG.merit ? '' : ` (이번 전쟁 공적 ${L.BIG.merit} 필요)`}<small style="display:block">출전 파티, 이어서 대기 용병들이 다섯씩 차례로 세 판. 이긴 판마다 전세가 크게 기운다</small></button>`;
}
export function officeExtra(owner) {
  const s = S();
  if (!L.canCommand(s, owner)) return FACTIONS[owner].neutral ? '' : `<div class="dim2" style="margin:6px 12px">관직이 「${esc(RANKS[owner][L.GENERAL.rank])}」에 오르면 장수의 특권: 출정 건의와 결전 전 작전 회의.</div>`;
  if (s.wars.length || s.plannedWar) return '';
  const t = L.warTargets(s, owner);
  return `<div class="card"><h4>장수 · 출정 건의</h4><div class="dim2">${esc(fname(owner))}의 장수로 이웃 나라 도시를 치자고 건의한다. 공적 ${L.GENERAL.merit}, 군자금 ${won(L.GENERAL.gold)}. 이레 뒤 출정하고 저절로 참전한다.</div>
    <button style="width:100%;margin-top:8px" data-act="w-propose" data-f="${owner}" ${t.length ? '' : 'disabled'}>${t.length ? '칠 도시 고르기' : '칠 수 있는 이웃 도시가 없다'}</button></div>`;
}

// ---------------- 조작 ----------------
const fight = (opts) => H.runBattle(S(), opts);
// 2026-12-15 이번 주 탑: 200층 뒤 기록 경쟁
function wtCard(s) {
  if (!L.wtOpen(s)) return (s.tower?.best || 0) >= 150 ? `<div class="card"><h4>이번 주 탑 <span class="dim2">🔒</span></h4><div class="dim2">시련의 탑 ${L.WTOWER.needBest}층을 다 오르면 열린다. 한 주마다 새 꼬리표가 붙는 탑을 1층부터 올라 동료와 높이를 겨룬다.</div></div>` : '';
  const W = L.wtState(s), tw = L.wtTwist(), next = Math.floor(W.claimed / 10) * 10 + 10, R = L.wtReward(next);
  const rk = ON.wtRank(s, W.k), mine = rk.findIndex(x => x.me);
  const rows = rk.slice(0, 5).map((x, i) => `<span>${i + 1}. ${x.me ? '<b>나</b>' : esc(x.name)}</span><span class="num">${x.f}층</span>`).join('');
  return `<div class="card"><div class="row"><div class="sp"><h4>이번 주 탑 · <span class="gold">${esc(tw.name)}</span></h4>
      <div class="stat">${esc(tw.text)}${tw.rest ? '' : ` · 쉼터 ${L.wtRest(tw)}층마다`} · 끝이 없다</div>
      <div class="dim2">월요일마다 새로 1층부터. 40층쯤이 시련의 탑 꼭대기만큼 세고, 그 위로 층마다 더 세진다. 한 번 오르는 데 하루. 이번 주 처음 ${next}층: ${matTxt({ gold: R.gold, spirit: R.spirit, star: R.star })}${R.dragon ? ' · 용린 1' : ''} · 금 상자</div></div>
      <div class="floor">${W.best}</div></div>
    ${rk.length > 1 ? `<div class="mem" style="margin-top:6px">${rows}</div>${mine >= 5 ? `<div class="dim2">나는 ${mine + 1}위 · ${W.best}층</div>` : ''}` : ''}
    <button class="pri" style="width:100%;margin-top:8px" data-act="wtower">${W.tries ? '다시 오르기 (1층부터)' : '이번 주 탑 오르기'}</button></div>`;
}
async function climbW() {
  const s = S();
  if (fail(L.wtStart(s))) return;
  sfx.gong();
  const tw = L.wtTwist();
  for (;;) {
    const W = L.wtState(s), n = W.cur + 1, foes = L.wtFoes(n, tw);
    const hp = E.partyUnits(s).reduce((t, u) => t + u.hp, 0), max = E.partyUnits(s).reduce((t, u) => t + E.unitStats(s, u).hp, 0), rest = L.wtRest(tw);
    const go = await modal(`<h3>이번 주 탑 ${n}층 <small class="dim2">${esc(tw.name)}</small></h3><p>${foes.map(f => esc(E.foeName(f.eid))).join(' · ')}</p>
      <p class="dim2">일행 체력 ${Math.round(100 * hp / max)}% · ${n % rest === 0 ? '이 층을 넘으면 쉼터' : `${rest - (n % rest)}층 위에 쉼터`} · 이번 주 최고 ${W.best}층</p>`,
      [{ label: n === 1 ? '오른다' : '계속 오른다', cls: 'pri', value: true }, { label: '내려간다', value: false }]);
    if (!go) break;
    const out = await fight({ title: `이번 주 탑 ${n}층`, enemies: foes, ctx: { kind: 'wtower', floor: n } });
    H.commit();
    if (!out.won) break;
  }
  const best = L.wtState(s).best;
  L.wtEnd(s); H.commit(); H.render();
  toast(`이번 주 탑에서 내려왔다. 이번 주 최고 ${best}층.`);
}
async function climb() {
  const s = S();
  if (fail(L.towerStart(s))) return;
  sfx.gong();
  for (;;) {
    const n = s.tower.cur + 1;
    if (n > L.TOWER.max) { await modal('<h3>탑 꼭대기</h3><p>더 오를 층이 없다. 천하에 이 탑을 다 오른 이는 당신뿐이다.</p>'); break; }
    const foes = L.towerFoes(n), hp = E.partyUnits(s).reduce((t, u) => t + u.hp, 0), max = E.partyUnits(s).reduce((t, u) => t + E.unitStats(s, u).hp, 0);
    const go = await modal(`<h3>시련의 탑 ${n}층</h3><p>${foes.map(f => esc(E.foeName(f.eid))).join(' · ')} <span class="dim2">Lv${Math.round(foes[0].lv)}</span></p>
      <p class="dim2">일행 체력 ${Math.round(100 * hp / max)}% · ${n % L.TOWER.rest === 0 ? '이 층을 넘으면 쉼터' : `${L.TOWER.rest - (n % L.TOWER.rest)}층 위에 쉼터`} · 최고 ${s.tower.best}층</p>`,
      [{ label: n === L.towerFrom(s) + 1 ? '오른다' : '계속 오른다', cls: 'pri', value: true }, { label: '내려간다', value: false }]);
    if (!go) break;
    const out = await fight({ title: `시련의 탑 ${n}층`, enemies: foes, ctx: { kind: 'tower', floor: n } });
    H.commit();
    if (!out.won) break;
  }
  const best = s.tower.best;
  L.towerEnd(s); H.commit(); H.render();
  toast(`탑에서 내려왔다. 최고 ${best}층.`);
}
function luxAfter(s, t0, name, cost) {
  sfx.bigcoin(); H.commit();
  const t = L.luxTier(s), up = t > t0 ? L.LUX.tiers[t][1] : null;
  if (up) { coinShower(24); bigText('새 칭호', up); }
  else toast(`「${name}」을(를) 손에 넣었다.`);
  if (up || cost >= L.LUX.newsAt) ON.news(`진귀각에서 「${name}」을(를) ${won(cost)}에 들였다.${up ? ` 칭호 「${up}」` : ''}`);
  H.render();
}
function fail(msg) { if (msg) { toast(msg); return true; } return false; }

export async function handle(a, el) {
  const s = S();
  switch (a) {
    case 'todo': openSheet(`<h3>할 일</h3>${todoList(L.todos(s))}`); return true;
    case 'todo-go': closeSheet(); H.setTab(el.dataset.t); return true;
    case 'tower': await climb(); return true;
    case 'wtower': await climbW(); return true;
    case 'delve': await delve(); return true;
    case 'mythic': {
      const k = el.dataset.k, M = L.MYTHIC[k];
      const go = await modal(`<h3>${esc(ENEMIES[k].name)}</h3><p class="serif">${esc(M.tale)}</p><p class="dim2">Lv${M.lv} · 필살기 「${esc(SKILLS[ENEMIES[k].skill].name)}」</p>`, [{ label: '맞선다', cls: 'warn', value: true }, { label: '물러서기', value: false }]);
      if (!go) return true;
      if (L.mythicDoneWeek(s, k)) { toast('이번 주에는 이미 물리쳤다. 다음 주 월요일에 다시 나타난다.'); return true; }
      sfx.gong();
      const out = await fight({ title: `대요괴 · ${ENEMIES[k].name}`, enemies: L.mythicFoes(k), ctx: { kind: 'mythic', mythic: k, hunt: M.hunt } });
      H.render(); if (out.won) { coinShower(30); bigText('대요괴를 베다', ENEMIES[k].name); }
      return true;
    }
    case 'base-build': {
      const moving = !!s.base;
      if (!moving || await modal(`<h3>본거지 옮기기</h3><p>${won(L.BASE.move)}을 들여 본거지를 ${esc(CITIES[s.player.city].name)}${QJ(CITIES[s.player.city].name)} 옮길까?</p>`, [{ label: '옮긴다', cls: 'pri', value: true }, { label: '그만두기', value: false }])) {
        if (fail(L.buildBase(s))) return true;
        sfx.bigcoin(); bigText(moving ? '본거지 이전' : '본거지', CITIES[s.player.city].name); H.render();
      }
      return true;
    }
    case 'lux-buy': {
      const k = el.dataset.k, it = L.LUX_ITEMS[k], t0 = L.luxTier(s);
      if (!it || !await modal(`<h3>진귀각 · ${esc(it.name)}</h3><p style="text-align:center">${ON.luxPreview(s, it)}</p><p>${ON.luxKind(it)}. ${won(it.cost)}에 살까? 힘에는 영향이 없다.</p>`, [{ label: '그만두기', value: false }, { label: `${won(it.cost)}에 사기`, cls: 'pri', value: true }])) return true;
      if (fail(L.buyLux(s, k))) return true;
      luxAfter(s, t0, it.name, it.cost); return true;
    }
    case 'lux-lot': {
      const k = el.dataset.k, o = L.LUX_LOTS[k], t0 = L.luxTier(s);
      if (fail(L.buyLot(s, k))) return true;
      luxAfter(s, t0, `${MATS[o.m].name} ${o.n}개`, o.cost); return true;
    }
    case 'lux-title': {
      const list = L.luxTitles(s), cur = s.lux?.ttl ?? 'auto';
      if (!list.length) { toast(`진귀각에서 ${won(L.LUX.tiers[0][0])}을 쓰거나 칭호를 사면 생긴다.`); return true; }
      const v = await modal('<h3>칭호 고르기</h3><p class="dim2">이름 옆에 붙어 동료 목록·대화·소식판에 보인다.</p>',
        [{ label: `쓴 돈 단계 따라 (자동)${cur === 'auto' ? ' ✓' : ''}`, value: 'auto' }, ...list.map(x => ({ label: `${x.name}${cur === x.k ? ' ✓' : ''}`, value: x.k })), { label: `안 보이기${cur === '' ? ' ✓' : ''}`, value: '-' }, { label: '닫기', value: false }]);
      if (!v) return true;
      L.setLuxTitle(s, v === '-' ? '' : v); H.commit(); H.render(); toast(L.luxTitle(s) ? `칭호 「${L.luxTitle(s)}」` : '칭호를 감췄다'); return true;
    }
    case 'bld': { const k = el.dataset.k; if (fail(L.upgradeBuilding(s, k))) return true; sfx.bigcoin(); toast(`${L.BASE.b[k].name} ${L.bLv(s, k)}단계`); H.render(); return true; }
    case 'ship': { if (fail(L.buyShip(s))) return true; sfx.bigcoin(); coinShower(16); bigText('진수', L.SHIPS[s.player.ship].name); H.render(); return true; }
    case 'invest': { if (fail(L.invest(s, s.player.city, +el.dataset.n))) return true; sfx.coin(); H.render(); return true; }
    case 'divest': {   // 2026-12-15 잘못 눌러 깃발을 잃지 않게 확인한다
      const c = s.player.city, v = s.invest[c] || 0, amt = Math.min(v, L.INVEST.step), left = v - amt;
      const flag = E.HOOK.flag(s, c);
      if (!await modal(`<h3>투자 되찾기</h3><p>${esc(CITIES[c].name)}에 넣은 ${won(v)} 가운데 ${won(amt)}을 빼서 ${won(Math.round(amt * L.INVEST.back))}을 돌려받는다.</p>${left ? `<p class="dim2">남는 투자 ${won(left)}</p>` : `<p class="warn">이 도시 투자가 모두 없어진다.${flag ? ' <b>도시 깃발도 내려간다.</b>' : ''}</p>`}`,
        [{ label: '그만두기', value: false }, { label: '되찾기', cls: 'warn', value: true }])) return true;
      if (fail(L.divest(s, c))) return true; sfx.coin(); H.render(); return true; }
    case 'train-away': { const u = E.unitById(s, +el.dataset.u); if (fail(L.trainAway(s, u.uid))) return true; sfx.coin(); toast(`${E.unitName(s, u)}을(를) 훈련소에 맡겼다.`); H.render(); if (el.closest('#sheet')) H.openUnit?.(u.uid); return true; }
    case 'train-back': { const u = E.unitById(s, +el.dataset.u);
      if (!L.awayDone(u) && !await modal('<h3>훈련소에서 데려오기</h3><p>아직 훈련이 끝나지 않았다. 지금 데려오면 경험치를 받지 못하고 맡긴 값도 돌려받지 못한다.</p>', [{ label: '그대로 두기', value: false }, { label: '데려오기', cls: 'warn', value: true }])) return true;
      const r = L.trainBack(s, u.uid); if (r.err) { toast(r.err); return true; }
      if (r.exp) { sfx.coin(); toast(`${E.unitName(s, u)} 경험치 +${r.exp}${r.ups.length ? ` · Lv${u.lv}` : ''}`); }
      H.render(); if (el.closest('#sheet')) H.openUnit?.(u.uid); return true; }
    case 'train': { const u = E.unitById(s, +el.dataset.u); if (fail(L.train(s, u.uid))) return true; sfx.coin(); toast(`${E.unitName(s, u)} Lv${u.lv}`); H.render(); if (el.closest('#sheet')) H.openUnit?.(u.uid); return true; }
    case 'train-all': { let n = 0; for (const u of [...s.units].sort((a, b) => a.lv - b.lv)) if (!L.train(s, u.uid)) n++; if (!n) { toast('돈이 모자라거나 특훈할 용병이 없다'); return true; } sfx.coin(); toast(`${n}명이 한 레벨씩 올랐다`); H.render(); return true; }
    case 'heal':
      if (el.dataset.i === '0' && L.freeInn(s) && E.healCost(s, false)) { for (const u of s.units) u.hp = E.unitStats(s, u).hp; E.tick(s); sfx.heal(); toast('본거지 객사에서 공짜로 쉬었다.'); H.render(); return true; }
      return false;
    case 'merc': { const w = s.wars.find(x => x.id === +el.dataset.w); if (fail(L.mercJoin(s, w, s.cities[s.player.city].owner))) return true; sfx.coin(); H.render(); return true; }
    case 'w-supply': { const w = s.wars.find(x => x.id === +el.dataset.w); if (fail(L.orderSupply(s, w))) return true; sfx.coin(); toast('보급로를 넓혔다. 전세 +10'); H.render(); return true; }
    case 'w-raid': {
      const w = s.wars.find(x => x.id === +el.dataset.w);
      if (!L.orderReady(s, w)) return true;
      w.orderDay = s.day; sfx.gong();
      const foes = E.warSquad(s, w, false).map(f => ({ ...f, lv: f.lv + 2, mult: 1.15 }));
      const out = await fight({ title: '기습', enemies: foes, ctx: { kind: 'war', war: w } });
      if (out.won) E.warContribute(s, w, 11, 6);
      H.render(); if (out.won) toast('기습 성공! 전세가 크게 기울었다.');
      return true;
    }
    case 'w-propose': {
      const f = el.dataset.f, t = L.warTargets(s, f);
      openSheet(`<h3>출정 건의 · ${esc(fname(f))}</h3><div class="dim2">공적 ${L.GENERAL.merit}, 군자금 ${won(L.GENERAL.gold)}. 이레 뒤 출정한다.</div>
        ${t.map(c => `<button style="width:100%;margin-top:6px" data-act="w-target" data-f="${f}" data-c="${c}">${esc(CITIES[c].name)} <span class="dim2">(${esc(fname(s.cities[c].owner))} · 국력 ${E.factionPower(s, s.cities[c].owner)})</span></button>`).join('')}`);
      return true;
    }
    case 'w-target': { if (fail(L.proposeWar(s, el.dataset.f, el.dataset.c))) return true; closeSheet(); sfx.gong(); bigText('출정', CITIES[el.dataset.c].name); H.render(); return true; }
    case 'bigwar': {
      const w = s.wars.find(x => x.id === +el.dataset.w);
      if (w.bigDone || w.warMerit < L.BIG.merit) return true;
      const parties = L.bigParties(s);
      const names = parties.map((p, i) => `${i + 1}진: ${p.map(id => E.unitName(s, E.unitById(s, id))).join(', ')}`);
      const go = await modal(`<h3>대회전</h3><p>세 판을 차례로 싸운다. 져도 돈은 잃지 않는다.</p><p class="dim2">${names.map(esc).join('<br>')}${parties.length < L.BIG.waves ? `<br>${parties.length + 1}진부터는 우군이 싸운다 (반반)` : ''}</p>`, [{ label: '출진', cls: 'warn', value: true }, { label: '물러서기', value: false }]);
      if (!go) return true;
      const keep = [...s.party];
      let wins = 0;
      try {
        for (let i = 0; i < L.BIG.waves; i++) {
          if (parties[i]) {
            s.party = parties[i];
            for (const u of E.partyUnits(s)) u.hp = Math.max(u.hp, Math.round(E.unitStats(s, u).hp * 0.6));
            const out = await fight({ title: `대회전 ${i + 1}진`, enemies: L.bigFoes(s, w, i), ctx: { kind: 'big', war: w } });
            if (out.won) wins++;
          } else if (Math.random() < 0.5) { wins++; toast(`${i + 1}진: 우군이 이겼다`); } else toast(`${i + 1}진: 우군이 밀렸다`);
        }
      } finally { s.party = keep; }
      const msg = L.bigResult(s, w, wins, L.BIG.waves);
      H.commit(); H.render();
      if (wins >= L.BIG.waves) { coinShower(24); bigText('대승', '대회전'); }
      await modal(`<h3>대회전 결과</h3><p>${esc(msg)}</p>`);
      return true;
    }
  }
  return false;
}
