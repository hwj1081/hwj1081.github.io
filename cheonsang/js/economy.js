// 점포·창고·위탁 판매, 교역대. DOM에 의존하지 않는다.
import { CITIES, ROUTES, GOODS, SHOP, CARAVAN, FACTIONS, cvScale } from './data.js';
import { DAILY, priceAt, taxRate, cargoCount, cartCap, log, unlock, unitById, rankOf, perkVal, ferryFee, gLv, exB } from './engine.js';
// 교역대 규모는 상단 등급에 비례 (비용·짐칸·유지비 함께)
export const cvSize = s => { const k = cvScale(gLv(s)); return { cost: Math.round(CARAVAN.cost * k), cap: Math.round(CARAVAN.cap * k), upkeep: Math.round(CARAVAN.upkeep * k * (1 - exB(s, 'upkeep') / 100)) }; };

const won = n => `${Math.round(n).toLocaleString()}냥`;

// ---------------- 점포 ----------------
export const shopAt = (s, c) => s.shops[c] || null;
export const storeCount = sh => Object.values(sh.store).reduce((t, x) => t + x.q, 0);

export function buyShop(s) {
  const c = s.player.city;
  if (s.shops[c]) return '이미 점포가 있습니다';
  const p = SHOP.price[c];
  if (s.player.gold < p) return '돈이 모자랍니다';
  s.player.gold -= p;
  s.shops[c] = { lv: 1, store: {}, consign: {}, since: s.day };
  log(s, `${CITIES[c].name}에 점포를 열었다.`);
  unlock(s, 'shop');
  return null;
}
export function upgradeShop(s) {
  const sh = shopAt(s, s.player.city);
  if (!sh) return '점포가 없습니다';
  const cost = SHOP.upgrade[sh.lv];
  if (!cost) return '더 키울 수 없습니다';
  if (s.player.gold < cost) return '돈이 모자랍니다';
  s.player.gold -= cost; sh.lv++;
  return null;
}

// 수레 → 창고
export function deposit(s, g, q) {
  const sh = shopAt(s, s.player.city), it = s.player.cargo[g];
  if (!sh || !it) return '맡길 물건이 없습니다';
  q = Math.min(q, it.q, SHOP.store[sh.lv] - storeCount(sh));
  if (q <= 0) return '창고가 가득 찼습니다';
  const st = sh.store[g] || (sh.store[g] = { q: 0, cost: 0 });
  st.cost = Math.round((st.cost * st.q + it.cost * q) / (st.q + q)); st.q += q;
  it.q -= q; if (it.q <= 0) delete s.player.cargo[g];
  return null;
}
// 창고 → 수레
export function withdraw(s, g, q) {
  const sh = shopAt(s, s.player.city), st = sh?.store[g];
  if (!st) return '찾을 물건이 없습니다';
  q = Math.min(q, st.q, cartCap(s) - cargoCount(s));
  if (q <= 0) return '수레가 가득 찼습니다';
  const it = s.player.cargo[g] || (s.player.cargo[g] = { q: 0, cost: 0 });
  it.cost = Math.round((it.cost * it.q + st.cost * q) / (it.q + q)); it.q += q;
  st.q -= q; if (st.q <= 0) { delete sh.store[g]; delete sh.consign[g]; }
  return null;
}
export function toggleConsign(s, g) {
  const sh = shopAt(s, s.player.city);
  if (!sh || !sh.store[g]) return;
  if (sh.consign[g]) delete sh.consign[g]; else sh.consign[g] = true;
}

export function shopRent(s, c) {
  const sh = s.shops[c];
  if (!sh) return 0;
  let r = SHOP.rent[sh.lv];
  if (s.wars.some(w => w.city === c)) r *= 0.5;               // 전장이 된 도시
  if (s.cities[c].scarUntil > s.day) r *= 0.6;                // 함락 뒤 복구 중
  return Math.round(r * (1 - taxRate(s, c) * 2));   // 적대 도시면 세금만큼 깎인다
}

function shopsTick(s) {
  for (const [c, sh] of Object.entries(s.shops)) {
    // 위탁 판매: 하루에 몇 개씩 그 도시 시세의 97%로 판다
    let left = SHOP.consign[sh.lv];
    for (const g of Object.keys(sh.consign)) {
      const st = sh.store[g];
      if (!st) { delete sh.consign[g]; continue; }
      while (left > 0 && st.q > 0) {
        const p = Math.round(priceAt(s, c, g) * 0.97 * (1 + perkVal(s, 'haggle') / 100) * (1 - taxRate(s, c)));
        s.player.gold += p; s.ledger.consign += p - st.cost;
        s.cities[c].stock[g] += 1; st.q--; left--;
      }
      if (st.q <= 0) { delete sh.store[g]; delete sh.consign[g]; }
    }
  }
  if (s.day % 30 === 0) {
    let rent = 0;
    for (const c in s.shops) rent += shopRent(s, c);
    s.player.gold += rent; s.ledger.rent += rent;
    const upkeep = s.caravans.length * cvSize(s).upkeep;
    if (upkeep) { s.player.gold = Math.max(0, s.player.gold - upkeep); s.ledger.caravan -= upkeep; }
    const L = s.ledger;
    if (Object.keys(s.shops).length || s.caravans.length)
      log(s, `[장부] 이달 점포 수입 ${won(L.rent)} · 위탁 판매 이문 ${won(L.consign)} · 교역대 이문 ${won(L.caravan)}`);
    s.ledger = { rent: 0, consign: 0, caravan: 0 };
  }
}

// ---------------- 교역대 ----------------
// 가장 짧은 길 (일수, 뱃길 수)
export function path(a, b) {
  const dist = { [a]: 0 }, sea = { [a]: 0 }, land = { [a]: false }, done = new Set();
  while (true) {
    let cur = null;
    for (const c in dist) if (!done.has(c) && (cur === null || dist[c] < dist[cur])) cur = c;
    if (cur === null) return null;
    if (cur === b) return { days: dist[b], seaLegs: sea[b], land: land[b] };
    done.add(cur);
    for (const [x, y, d, isSea] of ROUTES) {
      const n = x === cur ? y : y === cur ? x : null;
      if (!n || done.has(n)) continue;
      if (dist[n] === undefined || dist[cur] + d < dist[n]) {
        dist[n] = dist[cur] + d; sea[n] = sea[cur] + (isSea ? 1 : 0); land[n] = land[cur] || !isSea;
      }
    }
  }
}

// 길 안내: a에서 b까지 가장 빠른 길의 다음 도시와 거쳐 갈 도시들 (막힌 길은 피함)
export function route(a, b, blocked = () => false) {
  const dist = { [a]: 0 }, prev = {}, done = new Set();
  while (true) {
    let cur = null;
    for (const c in dist) if (!done.has(c) && (cur === null || dist[c] < dist[cur])) cur = c;
    if (cur === null) return null;
    if (cur === b) break;
    done.add(cur);
    for (const [x, y, d] of ROUTES) {
      const n = x === cur ? y : y === cur ? x : null;
      if (!n || done.has(n) || blocked(cur, n)) continue;
      if (dist[n] === undefined || dist[cur] + d < dist[n]) { dist[n] = dist[cur] + d; prev[n] = cur; }
    }
  }
  const hops = [b];
  while (hops[0] !== a) hops.unshift(prev[hops[0]]);
  return { days: dist[b], hops, next: hops[1] };
}

export const caravanSlots = s => Math.min(4, 1 + Math.max(...Object.keys(FACTIONS).map(f => rankOf(s, f))));

export function createCaravan(s, { a, b, ga, gb, budget, escort }) {
  if (s.caravans.length >= caravanSlots(s)) return `교역대는 ${caravanSlots(s)}개까지 꾸릴 수 있습니다 (관직이 오르면 늘어남)`;
  if (a === b) return '출발지와 도착지가 같습니다';
  if (!ga && !gb) return '실어 나를 물건을 정하세요';
  if (s.player.gold < cvSize(s).cost) return '돈이 모자랍니다';
  if (escort) {
    if (s.caravans.some(c => c.escort === escort)) return '그 용병은 이미 다른 교역대를 호위합니다';
    s.party = s.party.filter(x => x !== escort);
  }
  s.player.gold -= cvSize(s).cost;
  const cv = { id: s.nextId++, a, b, ga: ga || null, gb: gb || null, budget, escort: escort || null, at: a, arrive: 0, cargo: null, trips: 0, profit: 0, stopping: false, note: '' };
  s.caravans.push(cv);
  log(s, `교역대를 꾸렸다: ${CITIES[a].name} ⇄ ${CITIES[b].name}`);
  unlock(s, 'caravan');
  return null;
}
export function stopCaravan(s, id) {
  const cv = s.caravans.find(c => c.id === id);
  if (!cv) return;
  if (cv.at === 'road') { cv.stopping = true; return '짐을 팔고 나면 해산합니다'; }
  s.caravans = s.caravans.filter(c => c !== cv);
  return null;
}

function caravanTick(s) {
  for (const cv of [...s.caravans]) {
    if (cv.at === 'road') {
      if (s.day < cv.arrive) continue;
      const city = cv.dest;
      cv.at = city;
      if (cv.cargo) {
        const { g, q, cost } = cv.cargo;
        let rev = 0;
        for (let i = 0; i < q; i++) { rev += Math.round(priceAt(s, city, g)); s.cities[city].stock[g] += 1; }
        rev = Math.round(rev * CARAVAN.sell * (1 - taxRate(s, city)));   // 중간 상인 몫을 뗀다
        const gain = rev - cost;
        s.player.gold += rev; cv.profit += gain; s.ledger.caravan += gain; cv.trips++;
        cv.note = `${CITIES[city].name}에서 ${GOODS[g].name} ${q}개를 팔아 ${gain >= 0 ? '+' : ''}${won(gain)}`;
        cv.cargo = null;
      }
      if (cv.stopping) { s.caravans = s.caravans.filter(c => c !== cv); log(s, `교역대가 ${CITIES[city].name}에서 해산했다.`); continue; }
    }
    // 도시에 있으면 짐을 싣고 떠난다
    const from = cv.at, to = from === cv.a ? cv.b : cv.a;
    const g = from === cv.a ? cv.ga : cv.gb;
    const p = path(from, to);
    if (!p) continue;
    const fee = p.seaLegs * ferryFee(s);
    if (g) {
      let q = 0, cost = 0;
      const budget = Math.min(cv.budget, s.player.gold - fee);
      while (q < cvSize(s).cap && s.cities[from].stock[g] > 5) {
        const pr = priceAt(s, from, g);
        if (cost + pr > budget) break;
        cost += pr; q++; s.cities[from].stock[g] -= 1;
      }
      if (q === 0) { cv.note = '돈이 모자라 짐을 싣지 못하고 기다리는 중'; continue; }
      s.player.gold -= cost;
      cv.cargo = { g, q, cost };
    }
    if (s.player.gold < fee) { cv.note = '뱃삯이 없어 기다리는 중'; continue; }
    s.player.gold -= fee;
    cv.at = 'road'; cv.dest = to; cv.arrive = s.day + p.days;
    // 도적: 육로가 있으면 위험, 호위가 있으면 크게 줄어든다
    const guard = cv.escort && unitById(s, cv.escort);
    if (cv.cargo && p.land && Math.random() < (guard ? CARAVAN.escortRisk : CARAVAN.risk)) {
      const lost = cv.cargo;
      s.ledger.caravan -= lost.cost; cv.profit -= lost.cost;
      cv.cargo = null;
      cv.note = `도적에게 ${GOODS[lost.g].name} ${lost.q}개를 빼앗겼다`;
      log(s, `[교역대] ${CITIES[from].name}→${CITIES[to].name} 길에서 도적에게 ${GOODS[lost.g].name} ${lost.q}개를 빼앗겼다.${guard ? '' : ' 호위를 붙이면 위험이 줄어든다.'}`);
    }
  }
}

// 기억하는 시세로 한 번 오갈 때 예상 이문 (모르면 null)
export function estimate(s, a, b, g) {
  if (!g) return 0;
  const pa = a === s.player.city ? priceAt(s, a, g) : s.memory[a]?.prices[g];
  const pb = b === s.player.city ? priceAt(s, b, g) : s.memory[b]?.prices[g];
  if (pa == null || pb == null) return null;
  return Math.round((pb * CARAVAN.sell * 0.95 - pa * 1.05) * cvSize(s).cap);
}

DAILY.push(shopsTick, caravanTick);
