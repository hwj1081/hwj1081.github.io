// 도박장: 투전과 윷놀이. 집(도박장)이 조금 유리하다.
import { unlock } from './engine.js';

export const BET_MAX = 2000;
export function betOk(s, bet) {
  if (bet < 10) return '판돈은 10냥부터';
  if (bet > BET_MAX) return `판돈은 ${BET_MAX.toLocaleString()}냥까지`;
  if (bet > s.player.gold) return '돈이 모자랍니다';
  return null;
}

// 투전: 각자 패 두 장(1~10). 같은 숫자 두 장(땡)이 가장 세고, 아니면 합의 끝자리(끗). 비기면 집이 이긴다.
const card = () => 1 + Math.floor(Math.random() * 10);
function hand() {
  const c = [card(), card()];
  const ttaeng = c[0] === c[1];
  return { c, ttaeng, score: ttaeng ? 100 + c[0] : (c[0] + c[1]) % 10, label: ttaeng ? `${c[0]}땡` : `${(c[0] + c[1]) % 10}끗` };
}
export function tujeon(s, bet) {
  const err = betOk(s, bet); if (err) return { err };
  const me = hand(), house = hand();
  const win = me.score > house.score;
  const delta = win ? bet : -bet;
  s.player.gold += delta;
  return { me, house, win, delta };
}

// 윷놀이: 윷가락 네 개. 젖혀진 수로 도·개·걸·윷, 하나도 안 젖혀지면 모. 맞히면 배당.
export const YUT = {
  do:  { name: '도', flats: 1, pay: 3.5 },
  gae: { name: '개', flats: 2, pay: 2.4 },
  geol:{ name: '걸', flats: 3, pay: 3.5 },
  yut: { name: '윷', flats: 4, pay: 14 },
  mo:  { name: '모', flats: 0, pay: 14 },
};
export function yut(s, bet, guess) {
  const err = betOk(s, bet); if (err) return { err };
  const sticks = Array.from({ length: 4 }, () => Math.random() < 0.5);
  const flats = sticks.filter(Boolean).length;
  const result = Object.keys(YUT).find(k => YUT[k].flats === flats);
  const win = result === guess;
  const delta = win ? Math.round(bet * YUT[guess].pay) - bet : -bet;
  s.player.gold += delta;
  if (win && (guess === 'yut' || guess === 'mo')) unlock(s, 'yut');
  return { sticks, result, win, delta };
}
