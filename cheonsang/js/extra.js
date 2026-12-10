// 상단 확장 화면: 점포·창고, 교역대, 대장간, 도박장, 독점 허가
import { CITIES, GOODS, UNITS, MATS, SHOP, CARAVAN, MONOPOLY, RANKS, PRICE_MULT, EQUIP, CHARMS, CHARM_STATS, CHARM_CRAFT, CHARM_MAX, BAG_MAX, roleOf } from './data.js';
import * as E from './engine.js';
import * as X from './economy.js';
import * as M from './smith.js';
import { SETS, SET_ORDER, defaultSet, itemSet, charmSet, weaponName, ROLE_STAT, STAT_FMT, SUB_NAME } from './gear.js';
import * as G from './gamble.js';
import * as Q_ from './quest.js';
import { FACTIONS } from './data.js';
const FACTIONS_NAME = f => FACTIONS[f]?.name || f;
import { portrait, unitArtKey } from './art.js';
import { sfx, jackpot, bigText, coinShower } from './fx.js';
import { play as music } from './music.js';
import { esc, won, toast, openSheet, closeSheet, modal } from './kit.js';

let H = null;   // main.js가 넘겨주는 { getS, render }
export function init(h) { H = h; }
const S = () => H.getS();

// ---------------- 점포 (시장 탭 위) ----------------
export function shopCard() {
  const s = S(), c = s.player.city, sh = X.shopAt(s, c);
  // 돈이 모자랄 땐 한 줄로 작게 (처음엔 장사에 집중)
  if (!sh && s.player.gold < SHOP.price[c]) return `<div class="shopmini dim2">점포 열기 ${won(SHOP.price[c])} — 매달 수입·창고·위탁 판매</div>`;
  if (!sh) return `<div class="card shopbar"><div class="row"><div class="sp"><b>점포 열기</b><div class="stat">매달 수입 ${won(SHOP.rent[1])}, 창고 ${SHOP.store[1]}칸, 맡긴 물건 자동 판매</div></div>
    <button class="sm pri" data-act="shop-buy">${won(SHOP.price[c])}</button></div></div>`;
  const consign = Object.keys(sh.consign).map(g => GOODS[g].name).join(', ');
  return `<button class="card shopbar" data-act="shop-open" style="width:calc(100% - 24px);text-align:left">
    <div class="row"><div class="sp"><b>내 점포</b> <span class="dim2">${sh.lv}단계</span>
      <div class="stat">창고 ${X.storeCount(sh)}/${SHOP.store[sh.lv]} · 이달 수입 예상 ${won(X.shopRent(s, c))}${consign ? ` · 위탁 판매 중: ${esc(consign)}` : ''}</div></div><span class="gold">관리 ›</span></div></button>`;
}

export function openShop() {
  const s = S(), c = s.player.city, sh = X.shopAt(s, c);
  if (!sh) return;
  const store = Object.entries(sh.store).map(([g, x]) => `<div class="good" style="width:100%;margin:0 0 6px">
      <div class="gico">${GOODS[g].icon}</div><div class="gname"><b>${GOODS[g].name}</b><small>${x.q}개 · 평균 ${won(x.cost)} · 지금 ${won(E.priceAt(s, c, g))}</small></div>
      <div style="display:grid;gap:4px"><button class="sm ${sh.consign[g] ? 'pri' : ''}" data-act="consign" data-g="${g}">${sh.consign[g] ? '위탁 판매 중' : '위탁 판매'}</button>
      <button class="sm" data-act="wd" data-g="${g}">수레로</button></div></div>`).join('');
  const cargo = Object.entries(s.player.cargo).map(([g, x]) => `<div class="good" style="width:100%;margin:0 0 6px">
      <div class="gico">${GOODS[g].icon}</div><div class="gname"><b>${GOODS[g].name}</b><small>수레에 ${x.q}개</small></div>
      <button class="sm" data-act="dep" data-g="${g}">창고에 맡기기</button></div>`).join('');
  const up = SHOP.upgrade[sh.lv];
  openSheet(`<h3>${esc(CITIES[c].name)} 점포 <span class="dim2">${sh.lv}단계</span></h3>
    <div class="stat">매달 1일 수입 ${won(X.shopRent(s, c))} · 창고 ${X.storeCount(sh)}/${SHOP.store[sh.lv]}칸 · 위탁 판매 하루 ${SHOP.consign[sh.lv]}개 (시세의 97%)</div>
    ${up ? `<button style="width:100%;margin-top:8px" data-act="shop-up">${sh.lv + 1}단계로 키우기 ${won(up)} · 수입 ${won(SHOP.rent[sh.lv + 1])}, 창고 ${SHOP.store[sh.lv + 1]}칸</button>` : ''}
    <div class="sec" style="margin:14px 0 6px">창고</div>${store || '<div class="empty">비어 있다. 수레의 물건을 맡겨 두면 다음에 와서 찾거나, 위탁 판매로 조금씩 팔 수 있다.</div>'}
    <div class="sec" style="margin:14px 0 6px">수레</div>${cargo || '<div class="empty">수레가 비었다.</div>'}
    <div class="dim2">위탁 판매는 비쌀 때 맡겨 두면 내가 없어도 매일 팔아 준다. 전쟁 중이거나 적대 도시면 수입이 줄어든다.</div>`);
}

// ---------------- 대장간 탭 ----------------
const matTxt = need => Object.entries(need).filter(([, n]) => n).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ');
const bagRow = (it, i, extra = '') => `<div class="bagit ${it.kind && CHARMS[it.kind].legend ? 'legend' : ''}">
    <b class="gico" style="width:34px;height:34px;font-size:16px">${it.kind ? CHARMS[it.kind].icon : it.slot === 'w' ? '武' : '甲'}</b>
    <div class="sp"><b>${esc(M.itemName(it))}</b><div class="stat">${M.itemBonus(it)}</div></div>${extra}</div>`;
export function renderSmith() {
  const s = S(), P = s.player;
  const mats = Object.entries(MATS).map(([m, x]) => `<div class="mat"><b class="gico" style="width:34px;height:34px;font-size:17px">${x.icon}</b>
    <div class="sp">${x.name} <b class="num">${P.mats[m] || 0}</b><div class="dim2">${x.price ? `개당 ${won(x.price)}` : (x.note || '요괴에게서만 얻음')}</div></div>
    ${x.price ? `<button class="sm" data-act="mat" data-m="${m}" data-n="5">5개 ${won(x.price * 5)}</button>` : ''}</div>`).join('');
  const list = [...E.partyUnits(s), ...s.units.filter(u => !s.party.includes(u.uid))];
  const rows = list.map(u => `<button class="eqrow" data-act="equip" data-u="${u.uid}">
      ${portrait(unitArtKey(s, u.tid, E.unitTier(u)), UNITS[u.tid])}
      <div class="sp"><b>${esc(E.unitName(s, u))}</b> <span class="dim2">Lv${u.lv}${s.party.includes(u.uid) ? ' · 출전' : ''}</span>
      <div class="stat">${esc(M.eqName(u, 'w'))} · ${esc(M.eqName(u, 'a'))}</div>
      <div class="stat ${u.eq?.r ? 'gold' : ''}">${esc(M.eqName(u, 'r'))}</div></div><span class="gold">›</span></button>`).join('');
  const bag = P.bag.map((it, i) => bagRow(it, i, `<button class="sm" data-act="salvage" data-i="${i}">분해</button>`)).join('');
  return `<div class="sec">재료</div><div class="card">${mats}</div>
    <div class="dim2" style="margin:0 12px 6px">철·가죽은 사냥과 전투에서도 떨어진다. 싸워서 영석이 떨어지는 것은 요괴뿐(잡귀는 가끔, 요괴 보스는 3개). 그 밖엔 시련의 탑 첫 돌파·주간 강적 보상과 장비 분해로 얻는다.</div>
    <div class="sec">장비 · 실패 없는 강화</div>${rows}
    <div class="sec">장비 가방 ${P.bag.length}/${BAG_MAX}</div>
    ${bag ? `<div class="card">${bag}</div>` : '<div class="empty">비어 있다. 장비를 빼거나 용병을 내보내면 여기로 온다. 보스를 이기면 전설 장신구가 나오기도 한다.</div>'}
    <div class="dim2" style="margin:0 12px 6px">가방의 장비는 용병 장비 창에서 바로 끼울 수 있다. 분해하면 재료를 절반쯤 돌려받는다.</div>`;
}

const diff = (a, b, label) => a === b ? '' : `<span class="${b > a ? 'up' : 'down'}">${label} ${a}→${b}</span>`;
function previewText(s, u, slot, item) {
  const { now, next } = M.preview(s, u, slot, item);
  const parts = [diff(now.hp, next.hp, '체력'), diff(now.atk, next.atk, '공격'), diff(now.def, next.def, '방어'), diff(now.spd, next.spd, '속도')];
  for (const k of ['crit', 'eva', now.rk]) if (Math.abs((now[k] || 0) - (next[k] || 0)) > 1e-6)
    parts.push(`<span class="${next[k] > now[k] ? 'up' : 'down'}">${SUB_NAME[k]} ${STAT_FMT[k](now[k])}→${STAT_FMT[k](next[k])}</span>`);
  if (slot === 'r') for (const k of ['sp', 'drain', 'ward', 'exp']) if (Math.abs((now[k] || 0) - (next[k] || 0)) > 1e-6)
    parts.push(`<span class="${next[k] > now[k] ? 'up' : 'down'}">${CHARM_STATS[k].name} ${Math.round(now[k] * 100)}→${Math.round(next[k] * 100)}%</span>`);
  return parts.filter(Boolean).join(' ') || '<span class="dim2">변화 없음</span>';
}

let craftSet = {};   // 제작할 계열 고르기 (uid-slot → set)
export function openEquip(uid) {
  const s = S(), u = E.unitById(s, uid);
  if (!u) return;
  const T = UNITS[u.tid];
  const swaps = k => s.player.bag.map((it, i) => it.slot === k ? bagRow(it, i,
    `<button class="sm pri" data-act="bag-eq" data-u="${uid}" data-i="${i}">끼우기</button>`) + `<div class="pv">${previewText(s, u, k, (({ slot, ...r }) => r)(it))}</div>` : '').join('');
  const slot = k => {
    const cr = M.craftInfo(u, k), en = M.enhanceInfo(u, k), it = u.eq?.[k], rr = M.rerollInfo(u, k);
    const cs = craftSet[uid + k] || it?.set || defaultSet(T);
    let craftBtn = '', setPick = '';
    if (k !== 'r') {
      craftBtn = `<button data-act="craft" data-u="${uid}" data-k="${k}" data-s="${cs}" ${cr ? '' : 'disabled'}>${cr ? `${SETS[cs].icon} ${cr.name}${k === 'w' ? ' ' + weaponName(T) : ' 갑옷'} 제작<small>${won(cr.cost)} · ${matTxt(cr.mats)}</small>` : '최고 등급'}</button>`;
      if (cr) setPick = `<div class="setpick"><span class="dim2">만들 계열</span>${SET_ORDER.map(x => `<button class="sm ${x === cs ? 'pri' : ''}" data-act="cset" data-u="${uid}" data-k="${k}" data-s="${x}">${SETS[x].icon} ${SETS[x].name}</button>`).join('')}</div>`;
      if (cr) {   // 고른 계열이 무엇을 올리는지, 만들면 몇 벌이 되는지
        const after = ['w', 'a', 'r'].filter(sl => sl === k || itemSet(u.eq?.[sl], sl) === cs).length, S2 = SETS[cs];
        setPick += `<div class="setinfo"><b>${S2.icon} ${S2.name}</b> <span class="${after >= 2 ? 'gold' : ''}">2개: ${S2.desc2}</span> · <span class="${after >= 3 ? 'gold' : ''}">3개: ${S2.desc3}</span><br><span class="dim2">이걸로 만들면 ${S2.name} ${after}/3${after >= 2 ? ' — 효과가 켜진다' : ''}</span></div>`;
      }
    }
    const enhBtn = `<button class="pri" data-act="enh" data-u="${uid}" data-k="${k}" ${en ? '' : 'disabled'}>${en ? `+${en.next} 강화<small>${won(en.cost)} · ${MATS[en.mat].name} 1</small>` : (it ? '최대 강화' : '장비 없음')}</button>`;
    const pv = (cr ? `<div class="pv">제작하면 ${previewText(s, u, k, { tier: cr.tier, plus: Math.floor((it?.plus || 0) / 2), set: cs, ax: it?.ax })} <span class="dim2">(부가 옵션은 새로 1~2개)</span></div>` : '')
      + (en ? `<div class="pv">강화하면 ${previewText(s, u, k, { ...it, plus: en.next })}</div>` : '');
    const ax = M.affixLine(u, k);
    const sw = swaps(k);
    return `<div class="card" style="margin:8px 0">
      <div class="row"><b class="sp">${esc(M.eqName(u, k))}</b>${it ? `<button class="sm" data-act="unequip" data-u="${uid}" data-k="${k}">빼기</button>` : ''}</div>
      <div class="stat">${M.bonusText(u, k) || '보너스 없음'}</div>
      ${ax ? `<div class="stat axl">옵션: ${ax}</div>` : ''}
      ${rr ? `<button class="sm" style="margin:4px 0" data-act="reroll" data-u="${uid}" data-k="${k}">옵션 다시 뽑기 · ${won(rr.cost)} · ${MATS[rr.mat].name} 1</button>` : ''}
      ${k === 'r' ? charmMaker(s, u) : setPick}
      <div class="${k === 'r' ? '' : 'two'}">${craftBtn}${enhBtn}</div>${pv}
      ${sw ? `<div class="dim2" style="margin-top:8px">가방에서 바꾸기</div>${sw}` : ''}</div>`;
  };
  const st = E.unitStats(s, u);
  openSheet(`<div class="row"><div class="ucard" style="width:72px;flex:none">${portrait(unitArtKey(s, u.tid, E.unitTier(u)), T)}</div>
      <div class="sp"><h3>${esc(E.unitName(s, u))}</h3><div class="stat">Lv${u.lv} · 체력 ${st.hp} · 공격 ${st.atk} · 방어 ${st.def} · 속도 ${st.spd}</div>
      <div class="dim2">가진 재료: ${Object.entries(MATS).map(([m, x]) => `${x.name} ${s.player.mats[m] || 0}`).join(' · ')} · ${won(s.player.gold)}</div></div></div>
    ${setCard(u)}
    <div class="sec" style="margin:12px 0 0">무기 · ${esc(weaponName(T))}</div>${slot('w')}<div class="sec" style="margin:12px 0 0">갑옷</div>${slot('a')}
    <div class="sec" style="margin:12px 0 0">장신구</div>${slot('r')}
    <div class="dim2">새 등급을 만들면 지금 강화 수치의 절반을 이어받고, 부가 옵션은 새로 붙는다. 무기는 역할 능력치(${ROLE_STAT[roleOf(T)].name})를 올린다. 무기·갑옷은 +${EQUIP.maxPlus}, 장신구는 +${CHARM_MAX}까지, 실패하지 않는다. 뺀 장비는 가방으로 간다.</div>`);
}
// 세트 현황: 무기·갑옷·장신구의 계열이 같으면 2개·3개 효과
export function setCard(u) {
  const L = M.setLines(u);
  const rows = SET_ORDER.map(k => { const c = L.find(x => x.k === k)?.c || 0, S2 = SETS[k];
    return `<div class="setrow ${c >= 2 ? 'on' : ''}"><b>${S2.icon} ${S2.name} ${c}/3</b><span class="${c >= 2 ? 'gold' : 'dim2'}">2개: ${S2.desc2}</span><span class="${c >= 3 ? 'gold' : 'dim2'}">3개: ${S2.desc3}</span></div>`; }).join('');
  return `<div class="card setcard">${rows}<div class="dim2" style="font-size:11px">무기·갑옷은 만들 때 계열을 고른다. 장신구는 종류마다 계열이 정해져 있다.</div></div>`;
}
function charmMaker(s, u) {
  const ok = s.player.gold >= CHARM_CRAFT.cost && Object.entries(CHARM_CRAFT.mats).every(([m, n]) => (s.player.mats[m] || 0) >= n);
  return `<div class="dim2" style="margin:6px 0 4px">장신구 만들기 · ${won(CHARM_CRAFT.cost)} · ${matTxt(CHARM_CRAFT.mats)}${u.eq.r ? ' (지금 것은 가방으로)' : ''}</div>
    <div class="charms">${M.CRAFTABLE_CHARMS.map(k => `<button class="charm" data-act="charm-make" data-u="${u.uid}" data-c="${k}" ${ok ? '' : 'disabled'}>
      <b>${CHARMS[k].icon}</b>${esc(CHARMS[k].name)}<small>${M.itemBonus({ slot: 'r', kind: k, plus: 0 })}</small><small class="dim2">${SETS[charmSet(k)].icon} ${SETS[charmSet(k)].name} 계열</small></button>`).join('')}</div>`;
}

export function equipLines(u) {
  return `<div class="stat">장비: ${esc(M.eqName(u, 'w'))}${u.eq?.w ? ` (${M.bonusText(u, 'w')})` : ''} · ${esc(M.eqName(u, 'a'))}${u.eq?.a ? ` (${M.bonusText(u, 'a')})` : ''}${u.eq?.r ? ` · ${esc(M.eqName(u, 'r'))} (${M.bonusText(u, 'r')})` : ''}</div>`;
}

// ---------------- 도박장 (주점 탭 안) ----------------
let bet = 100, game = null, last = null, guess = 'gae';
export function gambleCard() {
  return `<div class="sec">도박판</div><div class="card"><div class="row">
    <div class="sp"><b>투전과 윷놀이</b><div class="stat">판돈 10~${G.BET_MAX.toLocaleString()}냥. 집이 조금 유리하다.</div></div>
    <button class="sm" data-act="gamble" data-g="tujeon">투전</button><button class="sm" data-act="gamble" data-g="yut">윷놀이</button></div></div>`;
}
const cardSvg = n => `<span class="tcard">${n}</span>`;
const sticks = arr => `<div class="sticks">${arr.map(f => `<i class="${f ? 'flat' : ''}"></i>`).join('')}</div>`;
export function openGamble(kind) {
  if (kind) { game = kind; last = null; }
  const s = S();
  const bets = [100, 500, 1000, 2000].map(b => `<button class="sm ${bet === b ? 'pri' : ''}" data-act="bet" data-b="${b}">${b.toLocaleString()}</button>`).join('');
  let body = '';
  if (game === 'tujeon') {
    body = `<p class="muted">패 두 장씩. 같은 숫자(땡)가 가장 세고, 아니면 두 장 합의 끝자리(끗)가 높으면 이긴다. 비기면 집이 이긴다. 이기면 판돈만큼 번다.</p>
      ${last ? `<div class="tj"><div><div class="dim2">집</div>${last.house.c.map(cardSvg).join('')}<b>${last.house.label}</b></div><div><div class="dim2">나</div>${last.me.c.map(cardSvg).join('')}<b>${last.me.label}</b></div></div>
      <p class="${last.win ? 'gold' : 'up'}" style="text-align:center;font-weight:700">${last.win ? `이겼다! +${won(last.delta)}` : `졌다. ${won(-last.delta)}을 잃었다`}</p>` : ''}
      <button class="pri" style="width:100%" data-act="tj-play">패 받기 (${won(bet)})</button>`;
  } else {
    const opts = Object.entries(G.YUT).map(([k, y]) => `<button class="sm ${guess === k ? 'pri' : ''}" data-act="guess" data-k="${k}">${y.name} ×${y.pay}</button>`).join('');
    body = `<p class="muted">윷가락 넷을 던져 나올 결과를 맞힌다. 맞히면 판돈의 배당만큼 받는다.</p>
      <div class="row" style="flex-wrap:wrap;gap:6px">${opts}</div>
      ${last ? `${sticks(last.sticks)}<p class="${last.win ? 'gold' : 'up'}" style="text-align:center;font-weight:700">${G.YUT[last.result].name}! ${last.win ? `맞혔다 +${won(last.delta)}` : `틀렸다 ${won(-last.delta)}`}</p>` : ''}
      <button class="pri" style="width:100%;margin-top:10px" data-act="yut-play">던지기 (${won(bet)}, ${G.YUT[guess].name})</button>`;
  }
  openSheet(`<h3>${game === 'tujeon' ? '투전' : '윷놀이'}</h3><div class="stat">가진 돈 ${won(s.player.gold)}</div>
    <div class="row" style="margin:10px 0;gap:6px"><span class="dim2">판돈</span>${bets}</div>${body}`);
}

// ---------------- 교역대 (상단 탭 안) ----------------
export function caravanSection() {
  const s = S();
  const list = s.caravans.map(cv => {
    const where = cv.at === 'road' ? `${CITIES[cv.dest].name}로 가는 중 (${Math.max(0, cv.arrive - s.day)}일)` : `${CITIES[cv.at].name}에 머무는 중`;
    const g = k => cv[k] ? GOODS[cv[k]].name : '빈 수레';
    const guard = cv.escort && E.unitById(s, cv.escort);
    return `<div class="card"><div class="row"><b class="sp">${esc(CITIES[cv.a].name)} ⇄ ${esc(CITIES[cv.b].name)}</b><button class="sm warn" data-act="cv-stop" data-id="${cv.id}">${cv.stopping ? '해산 대기' : '해산'}</button></div>
      <div class="stat">가는 길 ${g('ga')} · 오는 길 ${g('gb')} · 한 번에 ${won(cv.budget)}까지 · 호위 ${guard ? esc(E.unitName(s, guard)) : '없음'}</div>
      <div class="stat">${where} · ${cv.trips}번 거래 · 누적 <b class="${cv.profit >= 0 ? 'gold' : 'up'}">${cv.profit >= 0 ? '+' : ''}${won(cv.profit)}</b></div>
      ${cv.note ? `<div class="dim2">${esc(cv.note)}</div>` : ''}</div>`;
  }).join('');
  return `<div class="sec">교역대 ${s.caravans.length}/${X.caravanSlots(s)}</div>${list || '<div class="empty">교역대를 꾸리면 두 도시를 오가며 알아서 장사한다.</div>'}
    <div style="margin:0 12px"><button style="width:100%" data-act="cv-new" ${s.caravans.length >= X.caravanSlots(s) ? 'disabled' : ''}>교역대 꾸리기 ${won(CARAVAN.cost)}</button>
    <div class="dim2" style="margin-top:4px">짐 ${CARAVAN.cap}개 · 시세의 ${CARAVAN.sell * 100}%에 판다 · 매달 유지비 ${won(CARAVAN.upkeep)} · 관직이 오르면 더 꾸릴 수 있다</div></div>`;
}

export function shopsSection() {
  const s = S();
  const rows = Object.entries(s.shops).map(([c, sh]) => `<div class="rank-row"><span class="sp">${esc(CITIES[c].name)} 점포 ${sh.lv}단계</span><span class="dim2">창고 ${X.storeCount(sh)} · 월 ${won(X.shopRent(s, c))}</span></div>`).join('');
  return rows ? `<div class="sec">점포</div><div class="card">${rows}</div>` : '';
}

let draft = null;
export function openCaravanForm() {
  const s = S();
  draft ??= { a: s.player.city, b: Object.keys(CITIES).find(c => c !== s.player.city), ga: '', gb: '', budget: 5000, escort: '' };
  const d = draft;
  const opt = (v, label, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
  const cities = cur => Object.keys(CITIES).map(c => opt(c, CITIES[c].name, cur)).join('');
  const goods = (cur, from) => opt('', '빈 수레', cur) + Object.keys(GOODS).map(g => opt(g, `${GOODS[g].name}${PRICE_MULT[from][g] < 0.9 ? ' (특산)' : ''}`, cur)).join('');
  const bench = s.units.filter(u => !E.isHero(u) && !s.caravans.some(c => c.escort === u.uid));
  const p = X.path(d.a, d.b);
  const est = k => { const v = X.estimate(s, k === 'ga' ? d.a : d.b, k === 'ga' ? d.b : d.a, d[k]); return d[k] ? (v == null ? `${[d.a, d.b].filter(c => c !== s.player.city && !s.memory[c]).map(c => CITIES[c].name).join('·')} 시세를 몰라 예상 불가 (한 번 가 보면 안다)` : `한 번에 약 ${v >= 0 ? '+' : ''}${won(v)}`) : ''; };
  openSheet(`<h3>교역대 꾸리기</h3>
    <div class="sec" style="margin:8px 0 6px">추천 경로 (아는 시세 기준)</div>${recommendHtml()}
    <div class="form">
      <label>출발 도시<select data-f="a">${cities(d.a)}</select></label>
      <label>도착 도시<select data-f="b">${cities(d.b)}</select></label>
      <div class="dim2">${p ? `편도 ${p.days}일${p.seaLegs ? ` · 뱃길 ${p.seaLegs}번(뱃삯 ${won(p.seaLegs * 40)})` : ''}${p.land ? ' · 육로에 도적 위험' : ''}` : ''}</div>
      <label>가는 길에 실을 물건<select data-f="ga">${goods(d.ga, d.a)}</select></label><div class="dim2">${est('ga')}</div>
      <label>오는 길에 실을 물건<select data-f="gb">${goods(d.gb, d.b)}</select></label><div class="dim2">${est('gb')}</div>
      <label>한 번에 쓸 돈<select data-f="budget">${[1000, 3000, 5000, 10000, 20000].map(b => opt(b, won(b), d.budget)).join('')}</select></label>
      <label>호위 (도적 위험 12% → 3%)<select data-f="escort">${opt('', '없음', d.escort)}${bench.map(u => opt(u.uid, `${E.unitName(s, u)} Lv${u.lv}${s.party.includes(u.uid) ? ' (파티에서 빠짐)' : ''}`, d.escort)).join('')}</select></label>
    </div>
    <div class="dim2" style="margin:6px 0">예상 이문은 내가 기억하는 시세 기준이다. 물건값은 출발할 때 내 돈에서 나간다.</div>
    <button class="pri" style="width:100%" data-act="cv-create">꾸리기 ${won(CARAVAN.cost)}</button>`);
  document.querySelectorAll('#sheet select').forEach(sel => sel.onchange = () => {
    const f = sel.dataset.f;
    d[f] = f === 'budget' ? +sel.value : f === 'escort' ? (sel.value ? +sel.value : '') : sel.value;
    openCaravanForm();
  });
}

// ---------------- 독점 허가 (관청 탭 안) ----------------
export function monopolyCard() {
  const s = S(), c = s.player.city, f = s.cities[c].owner;
  const mono = s.player.monopoly;
  const opts = E.monopolyOptions(s, c);
  if (!RANKS[f]) return '';
  const ok = E.rankOf(s, f) >= MONOPOLY.rank;
  return `<div class="sec">특산품 독점</div><div class="card">
    ${mono ? `<div class="gold">지금 독점: ${esc(CITIES[mono.city].name)}의 ${esc(GOODS[mono.good].name)}</div>` : ''}
    <div class="stat">관직 ${esc(RANKS[f][MONOPOLY.rank])} 이상이면 이 도시 특산품 하나를 독점할 수 있다. 다른 상단은 못 사고, 나는 ${Math.round((1 - MONOPOLY.discount) * 100)}% 싸게 산다. 독점은 한 번에 하나.</div>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">${opts.map(g => `<button class="sm" data-act="mono" data-g="${g}" ${ok ? '' : 'disabled'}>${GOODS[g].name} ${won(MONOPOLY.cost)}</button>`).join('')}</div></div>`;
}

// ---------------- 조작 ----------------
export async function handle(a, el) {
  const s = S();
  const fail = m => { if (m) { toast(m); return true; } return false; };
  switch (a) {
    case 'shop-buy': if (fail(X.buyShop(s))) break; sfx.bigcoin(); coinShower(16); bigText('개업!', `${CITIES[s.player.city].name} 점포`); H.render(); break;
    case 'shop-open': openShop(); break;
    case 'shop-up': if (fail(X.upgradeShop(s))) break; sfx.coin(); H.render(); openShop(); break;
    case 'dep': if (fail(X.deposit(s, el.dataset.g, Infinity))) break; sfx.tap(); H.render(); openShop(); break;
    case 'wd': if (fail(X.withdraw(s, el.dataset.g, Infinity))) break; sfx.tap(); H.render(); openShop(); break;
    case 'consign': X.toggleConsign(s, el.dataset.g); sfx.tap(); H.render(); openShop(); break;
    case 'mat': if (fail(M.buyMat(s, el.dataset.m, +el.dataset.n))) break; sfx.coin(); H.render(); break;
    case 'equip': openEquip(+el.dataset.u); break;
    case 'unequip': if (fail(M.unequip(s, +el.dataset.u, el.dataset.k))) break; sfx.tap(); H.render(); openEquip(+el.dataset.u); break;
    case 'bag-eq': {
      const uid = +el.dataset.u; if (fail(M.equipFromBag(s, uid, +el.dataset.i))) break;
      sfx.skill(); H.render(); openEquip(uid); break;
    }
    case 'charm-make': {
      const uid = +el.dataset.u; if (fail(M.craftCharm(s, uid, el.dataset.c))) break;
      sfx.skill(); H.render(); openEquip(uid); toast(`${CHARMS[el.dataset.c].name} 완성!`); break;
    }
    case 'salvage': {
      const it = s.player.bag[+el.dataset.i]; if (!it) break;
      const v = M.salvageValue(it), txt = Object.entries(v).filter(([, n]) => n).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ') || '없음';
      const ok = await modal(`<h3>분해</h3><p>${esc(M.itemName(it))}을(를) 분해할까?</p><p class="stat">돌려받는 재료: ${txt}</p>`, [{ label: '분해한다', cls: 'warn', value: true }, { label: '그만두기', value: false }]);
      if (!ok || fail(M.salvage(s, +el.dataset.i))) break;
      sfx.coin(); H.render(); break;
    }
    case 'cset': craftSet[el.dataset.u + el.dataset.k] = el.dataset.s; sfx.tap(); openEquip(+el.dataset.u); break;
    case 'reroll': {
      const uid = +el.dataset.u, k = el.dataset.k; if (fail(M.reroll(s, uid, k))) break;
      sfx.skill(); H.render(); openEquip(uid); toast(`새 옵션: ${M.affixLine(E.unitById(s, uid), k)}`); break;
    }
    case 'craft': case 'enh': {
      const uid = +el.dataset.u, k = el.dataset.k;
      if (fail(a === 'craft' ? M.craft(s, uid, k, el.dataset.s) : M.enhance(s, uid, k))) break;
      const u = E.unitById(s, uid);
      sfx.skill(); H.render(); openEquip(uid);
      toast(`${M.eqName(u, k)} 완성!`);
      break;
    }
    case 'gamble': openGamble(el.dataset.g); break;
    case 'bet': bet = +el.dataset.b; openGamble(); break;
    case 'guess': guess = el.dataset.k; openGamble(); break;
    case 'tj-play': case 'yut-play': {
      const r = a === 'tj-play' ? G.tujeon(s, bet) : G.yut(s, bet, guess);
      if (fail(r.err)) break;
      last = r; H.render(); openGamble();
      if (r.win && r.delta >= 3000) jackpot(r.delta); else (r.win ? sfx.coin : sfx.hit)();
      break;
    }
    case 'cv-new': draft = null; openCaravanForm(); break;
    case 'cv-create': {
      if (fail(X.createCaravan(s, draft))) break;
      sfx.gong(); closeSheet(); H.render(); toast('교역대가 길을 나섰다.'); break;
    }
    case 'cv-stop': {
      const ok = await modal('<h3>교역대 해산</h3><p>길 위에 있으면 짐을 판 뒤 해산한다.</p>', [{ label: '해산', cls: 'warn', value: true }, { label: '그만두기', value: false }]);
      if (!ok) break;
      const m = X.stopCaravan(s, +el.dataset.id); if (m) toast(m);
      H.render(); break;
    }
    case 'mono': {
      const g = el.dataset.g;
      const ok = await modal(`<h3>독점 허가</h3><p>${esc(GOODS[g].name)} 독점에 ${won(MONOPOLY.cost)}을 낼까?${s.player.monopoly ? ' 지금 가진 독점은 사라진다.' : ''}</p>`, [{ label: '허가 받기', cls: 'pri', value: true }, { label: '그만두기', value: false }]);
      if (!ok) break;
      if (fail(E.buyMonopoly(s, g))) break;
      sfx.gong(); H.render(); break;
    }
    case 'cv-rec': {
      const r = recommendRoutes(s)[+el.dataset.i]; if (!r) break;
      Object.assign(draft, { a: r.a, b: r.b, ga: r.ga, gb: r.gb }); sfx.tap(); openCaravanForm(); break;
    }
    case 'sell-all': sellAll(); break;
    case 'q-take': if (fail(Q_.accept(s, +el.dataset.id))) break; sfx.tap(); toast('의뢰를 맡았다.'); H.render(); break;
    case 'q-hand': if (fail(Q_.handIn(s, +el.dataset.id))) break; sfx.bigcoin(); toast('의뢰를 마쳤다!'); H.render(); break;
    case 'q-drop': {
      const ok = await modal('<h3>의뢰 포기</h3><p>포기하면 보상은 없다. 공적이 깎이지는 않는다.</p>', [{ label: '포기', cls: 'warn', value: true }, { label: '그만두기', value: false }]);
      if (ok) { Q_.abandon(s, +el.dataset.id); H.render(); } break;
    }
    case 'price-table': openPriceTable(); break;
    case 'dest': s.player.dest = el.dataset.c; sfx.tap(); closeSheet(); H.render(); toast(`${CITIES[el.dataset.c].name}까지 길을 안내한다.`); break;
    case 'dest-off': { s.player.dest = null; sfx.tap(); const inPt = !!document.querySelector('#sheet .ptab'); H.render(); if (inPt) openPriceTable(); break; }
    default: return false;
  }
  return true;
}

// ---------------- 천상의 길 (장기 목표와 엔딩) ----------------
export const GOAL = { assets: 300000, legends: 2 };
export function goalProgress(s) {
  const val = E.assets(s);
  const topRank = Math.max(...Object.keys(RANKS).map(f => E.rankOf(s, f)));
  const legends = s.units.filter(u => UNITS[u.tid].rarity === 4).length;
  const first = E.ranking(s)[0].me;
  return [
    { label: `자산 ${won(GOAL.assets)}`, done: val >= GOAL.assets, now: `${Math.min(100, Math.floor(val / GOAL.assets * 100))}%` },
    { label: '어느 나라에서든 최고 관직', done: topRank >= 4, now: `${topRank}/4단계` },
    { label: `전설 요괴 용병 ${GOAL.legends}명`, done: legends >= GOAL.legends, now: `${legends}명` },
    { label: '천하 상단 순위 1위', done: first, now: first ? '1위' : `${E.ranking(s).findIndex(x => x.me) + 1}위` },
  ];
}
export function goalCard() {
  const s = S(), list = goalProgress(s);
  const done = s.player.ending != null;
  return `<div class="sec">천상(天商)의 길</div><div class="card goal ${done ? 'won' : ''}">
    ${done ? `<div class="gold" style="margin-bottom:6px">${E.dateText(s.player.ending)}, 천상에 올랐다. 이제부터는 마음 가는 대로.</div>` : '<div class="dim2" style="margin-bottom:6px">네 가지를 모두 이루면 천하가 그대를 천상이라 부른다.</div>'}
    ${list.map(x => `<div class="row"><span class="ck ${x.done ? 'on' : ''}">${x.done ? '✓' : ''}</span><span class="sp">${x.label}</span><span class="dim2">${x.now}</span></div>`).join('')}</div>`;
}
// 렌더할 때마다 확인. 처음 다 이뤘을 때 한 번 엔딩을 보여 준다.
export async function checkEnding() {
  const s = S();
  if (!s || s.player.ending != null || !goalProgress(s).every(x => x.done)) return;
  s.player.ending = s.day;
  E.log(s, `${s.player.name} 상단이 천하제일이 되어 천상(天商)이라 불리게 되었다.`);
  sfx.bigcoin(); coinShower(60); bigText('天商', '천하제일 상단'); music('ending');
  const R = E.ranking(s);
  await modal(`<h3>천상(天商)</h3>
    <p>${E.dateText(0)}에 3,000냥으로 시작한 상단이, ${E.dateText(s.day)} 천하의 돈줄을 쥐었다.</p>
    <p class="muted">걸린 날 ${s.day.toLocaleString()}일 · 자산 ${won(E.assets(s))} · 용병 ${s.units.length}명 · 2위 ${esc(R[1]?.name || '')}와의 차이 ${won(R[0].value - (R[1]?.value || 0))}</p>
    <p class="dim2">이야기는 끝났지만 장사는 계속된다. 그대로 이어서 즐길 수 있다.</p>`, [{ label: '계속하기', cls: 'pri', value: true }]);
  H.render();
}

// ---------------- 이문 남는 물건 모두 팔기 (시장) ----------------
function profitableHere(s) {
  const c = s.player.city;
  return Object.entries(s.player.cargo).map(([g, it]) => ({ g, q: it.q, rev: E.quoteSell(s, c, g, it.q), cost: it.cost * it.q }))
    .filter(x => x.rev > x.cost);
}
export function sellAllButton() {
  const list = profitableHere(S());
  if (!list.length) return '';
  const p = list.reduce((t, x) => t + x.rev - x.cost, 0);
  return `<div style="margin:0 12px"><button class="pri" style="width:100%" data-act="sell-all">이문 남는 것 모두 팔기 (${list.length}가지, +${won(p)})</button></div>`;
}
function sellAll() {
  const s = S(); let rev = 0, profit = 0; const names = [];
  for (const x of profitableHere(s)) {
    const r = E.sell(s, x.g, x.q);
    if (!r.err) { rev += r.rev; profit += r.profit; names.push(GOODS[x.g].name); }
  }
  H.render();
  if (profit >= 1500) jackpot(profit); else sfx.coin();
  toast(`모두 팔았다: ${names.join(', ')} · ${won(rev)} (이익 ${won(profit)})`);
}

// ---------------- 시세 비교표 (지도) ----------------
function knownPrices(s) {
  const out = {};
  for (const c of Object.keys(CITIES)) {
    if (c === s.player.city) out[c] = { day: s.day, prices: Object.fromEntries(Object.keys(GOODS).map(g => [g, E.priceAt(s, c, g)])) };
    else if (s.memory[c]) out[c] = s.memory[c];
  }
  return out;
}
// 지도 위 길 안내 카드: 목적지까지 가장 빠른 길과 다음에 갈 도시
// 지금 도시에서 d까지의 길 (막힌 길은 돌아간다)
export function routeTo(d) { const s = S(), here = s.player.city; return X.route(here, d, (a, b) => a === here && !!E.routeInfo(s, b)?.blocked); }
export function destCard() {
  const s = S(), d = s.player.dest, here = s.player.city;
  if (!d || s.player.travel) return '';
  if (d === here) { s.player.dest = null; return `<div class="card dest"><b>목적지 ${esc(CITIES[d].name)}에 닿았다.</b> <span class="dim2">길 안내를 마쳤다.</span></div>`; }
  const r = X.route(here, d, (a, b) => a === here && !!E.routeInfo(s, b)?.blocked);
  if (!r) return `<div class="card dest"><div class="row"><span class="sp">${esc(CITIES[d].name)}까지 갈 길이 막혔다.</span><button class="sm" data-act="dest-off">안내 끄기</button></div></div>`;
  return `<div class="card dest"><div class="row"><div class="sp"><b>길 안내 · ${esc(CITIES[d].name)}</b> <span class="dim2">약 ${r.days}일</span>
    <div class="stat">${r.hops.map(c => esc(CITIES[c].name)).join(' → ')}</div></div><button class="sm" data-act="dest-off">끄기</button></div>
    <button class="pri" style="width:100%;margin-top:6px" data-act="go" data-c="${r.next}">${esc(CITIES[r.next].name)}(으)로 출발</button></div>`;
}

export function openPriceTable() {
  const s = S(), K = knownPrices(s), cs = Object.keys(K);
  if (cs.length < 2) { toast('두 도시 이상 가 봐야 비교할 수 있다.'); return; }
  const rows = Object.keys(GOODS).map(g => {
    const sorted = cs.map(c => ({ c, p: K[c].prices[g] })).sort((a, b) => a.p - b.p);
    const lo = sorted[0], hi = sorted[sorted.length - 1], m = Math.round((hi.p / lo.p - 1) * 100);
    return { g, lo, hi, m };
  }).sort((a, b) => b.m - a.m);
  const age = c => c === s.player.city ? '지금' : `${s.day - K[c].day}일 전`;
  // 지금 이 도시에서 사서 다른 곳에 팔면 남는 것 (재고가 있는 것만)
  const here = s.player.city, stock = s.cities[here].stock;
  const buyHere = Object.keys(GOODS).filter(g => (stock[g] || 0) >= 1).map(g => {
    const p = K[here].prices[g], best = cs.filter(c => c !== here).map(c => ({ c, p: K[c].prices[g] })).sort((a, b) => b.p - a.p)[0];
    return { g, p, best, m: best ? Math.round((best.p / p - 1) * 100) : 0 };
  }).filter(x => x.m > 0).sort((a, b) => b.m - a.m).slice(0, 6);
  const hereHtml = buyHere.length ? `<div class="sec" style="margin:10px 0 2px;padding:0">지금 ${esc(CITIES[here].name)}에서 사면 좋은 것</div>
    <div class="ptab here">${buyHere.map(x => `<div class="prow"><b class="gico" style="width:30px;height:30px;font-size:15px">${GOODS[x.g].icon}</b>
      <div class="sp"><b>${GOODS[x.g].name}</b> <span class="buyhere">여기서 살 수 있음</span><div class="stat">여기 ${won(x.p)} (재고 ${Math.round(stock[x.g])}) → ${esc(CITIES[x.best.c].name)} ${won(x.best.p)}</div></div>
      <b class="${x.m >= 60 ? 'gold' : 'dim2'}">+${x.m}%</b></div>
      <div class="pgo"><button class="sm" data-act="good" data-g="${x.g}">여기서 사기</button><button class="sm" data-act="dest" data-c="${x.best.c}">${esc(CITIES[x.best.c].name)}(팔기) 길 안내</button></div>`).join('')}</div>`
    : `<div class="dim2" style="margin-top:8px">아는 시세로는 ${esc(CITIES[here].name)}에서 사서 남길 만한 물건이 없다.</div>`;
  // 수레에 실은 짐: 어디서 팔면 가장 남는지 (산 값 평균과 비교). 사고 나서 다시 열어도 길 안내가 남는다
  const cargo = Object.entries(s.player.cargo).filter(([, x]) => x.q > 0).map(([g, x]) => {
    const avg = x.cost, best = cs.filter(c => c !== here).map(c => ({ c, p: K[c].prices[g] })).sort((a, b) => b.p - a.p)[0];
    return { g, q: x.q, avg, best, gain: best ? Math.round((best.p - avg) * x.q) : 0, m: best ? Math.round((best.p / avg - 1) * 100) : 0 };
  }).sort((a, b) => b.gain - a.gain);
  const dest = s.player.dest;
  const cargoHtml = cargo.length ? `<div class="sec" style="margin:10px 0 2px;padding:0">수레 짐 · 팔 곳</div>
    <div class="ptab here">${cargo.map(x => `<div class="prow"><b class="gico" style="width:30px;height:30px;font-size:15px">${GOODS[x.g].icon}</b>
      <div class="sp"><b>${GOODS[x.g].name}</b> <span class="dim2">${x.q}개 · 산 값 ${won(Math.round(x.avg))}</span>
      <div class="stat">${x.best ? `${esc(CITIES[x.best.c].name)} ${won(x.best.p)} · 다 팔면 ${x.gain >= 0 ? '+' : ''}${won(x.gain)}` : '비교할 도시 시세가 없다'}</div></div>
      ${x.best ? `<b class="${x.m >= 30 ? 'gold' : x.m < 0 ? 'down' : 'dim2'}">${x.m >= 0 ? '+' : ''}${x.m}%</b>` : ''}</div>
      ${x.best && x.best.c !== here ? `<div class="pgo"><button class="sm ${dest === x.best.c ? 'pri' : ''}" data-act="dest" data-c="${x.best.c}">${dest === x.best.c ? '안내 중 · ' : ''}${esc(CITIES[x.best.c].name)}(팔기) 길 안내</button></div>` : ''}`).join('')}</div>` : '';
  const destHtml = dest && CITIES[dest] ? `<div class="card dest" style="margin:8px 0"><b>길 안내 중:</b> ${esc(CITIES[dest].name)} <button class="sm" data-act="dest-off">안내 끄기</button></div>` : '';
  openSheet(`<h3>시세 비교표</h3><div class="dim2">내가 아는 ${cs.length}개 도시 시세. 오래된 시세는 달라졌을 수 있다.</div>${destHtml}${cargoHtml}${hereHtml}
    <div class="sec" style="margin:12px 0 2px;padding:0">모든 물건 · 도시 사이 차이가 큰 순</div>
    <div class="ptab">${rows.map(r => `<div class="prow"><b class="gico" style="width:30px;height:30px;font-size:15px">${GOODS[r.g].icon}</b>
      <div class="sp"><b>${GOODS[r.g].name}</b>${r.lo.c === here ? ' <span class="buyhere">여기가 가장 쌈</span>' : ''}<div class="stat">${esc(CITIES[r.lo.c].name)} ${won(r.lo.p)} → ${esc(CITIES[r.hi.c].name)} ${won(r.hi.p)}</div></div>
      <b class="${r.m >= 60 ? 'gold' : 'dim2'}">+${r.m}%</b></div>
      <div class="pgo">${[r.lo.c, r.hi.c].filter(c => c !== s.player.city).map(c => `<button class="sm" data-act="dest" data-c="${c}">${esc(CITIES[c].name)}${c === r.lo.c ? '(사기)' : '(팔기)'} 길 안내</button>`).join('')}</div>`).join('')}</div>
    <div class="dim2" style="margin-top:8px">기준: ${cs.map(c => `${CITIES[c].name}(${age(c)})`).join(' · ')}</div>`);
}

// ---------------- 교역대 추천 경로 ----------------
export function recommendRoutes(s, n = 3) {
  const K = knownPrices(s), cs = Object.keys(K), out = [];
  const best = (a, b) => {
    let g = '', v = 0;
    for (const x of Object.keys(GOODS)) { const e = X.estimate(s, a, b, x); if (e != null && e > v) { v = e; g = x; } }
    return { g, v };
  };
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j], p = X.path(a, b);
    if (!p) continue;
    const go = best(a, b), back = best(b, a);
    if (!go.g && !back.g) continue;
    out.push({ a, b, ga: go.g, gb: back.g, trip: go.v + back.v, perDay: Math.round((go.v + back.v) / (p.days * 2)), days: p.days, land: p.land });
  }
  return out.sort((x, y) => y.perDay - x.perDay).slice(0, n);
}
function recommendHtml() {
  const list = recommendRoutes(S());
  if (!list.length) return '<div class="dim2">시세를 아는 도시가 늘면 추천 경로가 나온다.</div>';
  return list.map((r, i) => `<button class="rec" data-act="cv-rec" data-i="${i}">
    <b>${esc(CITIES[r.a].name)} ⇄ ${esc(CITIES[r.b].name)}</b> <span class="dim2">편도 ${r.days}일${r.land ? ' · 육로 포함' : ' · 뱃길'}</span>
    <div class="stat">${r.ga ? GOODS[r.ga].name : '빈 수레'} / ${r.gb ? GOODS[r.gb].name : '빈 수레'} · 하루 약 ${won(r.perDay)}</div></button>`).join('');
}

// ---------------- 의뢰 (주점) ----------------
export function questSection() {
  const s = S(), c = s.player.city, Q = Q_.ensureQuests(s);
  const offers = Q_.board(s, c);
  const kindTag = { deliver: '배달', letter: '서찰', supply: '납품', hunt: '토벌' };
  const active = Q.active.map(q => `<div class="card quest"><div class="row"><span class="tag ev">${kindTag[q.kind]}</span><b class="sp">${esc(q.title)}</b>
      ${Q_.canHandIn(s, q) ? `<button class="sm pri" data-act="q-hand" data-id="${q.id}">건네기</button>` : `<button class="sm" data-act="q-drop" data-id="${q.id}">포기</button>`}</div>
      <div class="stat">${esc(Q_.progressText(s, q))} · 보상 ${won(q.reward)}, ${esc(FACTIONS_NAME(q.faction))} 공적 +${q.merit}</div></div>`).join('');
  const list = offers.map(o => `<div class="card quest"><div class="row"><span class="tag ev">${kindTag[o.kind]}</span><b class="sp">${esc(o.title)}</b>
      <button class="sm ${Q.active.length < Q_.QUEST_MAX ? 'pri' : ''}" data-act="q-take" data-id="${o.id}" ${Q.active.length < Q_.QUEST_MAX ? '' : 'disabled'}>맡기</button></div>
      <div class="stat">${esc(o.desc)}</div><div class="dim2">기한 ${o.days}일 · 보상 ${won(o.reward)}, 공적 +${o.merit}${o.mats ? ` · ${Object.entries(o.mats).map(([m, n]) => `${MATS[m].name} ${n}`).join(', ')}` : ''}</div></div>`).join('');
  return `<div class="sec">맡은 의뢰 ${Q.active.length}/${Q_.QUEST_MAX}</div>${active || '<div class="empty">맡은 의뢰가 없다.</div>'}
    <div class="sec">의뢰판 · 열흘마다 바뀜</div>${list || '<div class="empty">오늘은 의뢰가 없다.</div>'}`;
}
