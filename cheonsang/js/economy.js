// 점포·창고·위탁 판매, 길 찾기. DOM에 의존하지 않는다.
import { CITIES, ROUTES, GOODS, SHOP } from './data.js';
import { DAILY, priceAt, taxRate, cargoCount, cartCap, log, unlock, unitById, rankOf, perkVal, ferryFee, gLv, exB, tradeDK } from './engine.js';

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
        s.cities[c].stock[g] += 1 / tradeDK(s); st.q--; left--;
      }
      if (st.q <= 0) { delete sh.store[g]; delete sh.consign[g]; }
    }
  }
  if (s.day % 30 === 0) {
    let rent = 0;
    for (const c in s.shops) rent += shopRent(s, c);
    s.player.gold += rent; s.ledger.rent += rent;
    const L = s.ledger;
    if (Object.keys(s.shops).length)
      log(s, `[장부] 이달 점포 수입 ${won(L.rent)} · 위탁 판매 이문 ${won(L.consign)}`);
    s.ledger = { rent: 0, consign: 0 };
  }
}

// ---------------- 길 찾기 ----------------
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

DAILY.push(shopsTick);
