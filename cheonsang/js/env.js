// 새 시대(시대 2) 환경. 시험판(주소에 /next/)이면 지금 게임과 저장·온라인 기록이 섞이지 않게 나눈다.
// 초기화 날 next/를 본 주소로 옮기면 TEST가 저절로 false가 되어 그대로 진짜 게임이 된다.
export const ERA = 2;
// 배포 번호: 배포할 때마다 sw.js 캐시 번호와 같이 올린다. 관리자가 「모두 새로고침」을 누르면 이보다 낮은 창은 새 버전을 받으라는 안내를 띄운다
export const BUILD = 157;
export const TEST = typeof location !== 'undefined' && /\/next\//.test(location.pathname);
// Firestore 내 저장 문서(users/{uid})의 칸 이름: 시험판은 t_를 붙인다
export const uf = k => TEST ? 't_' + k : k;
// 주간 문서(레이드 모음) 이름: 시대마다 따로 (시험판은 t2_, 진짜는 e2_)
export const eraId = id => `${TEST ? 't' : 'e'}${ERA}_${id}`;
// 실시간 DB 방 이름
export const RT = TEST ? 'next' : 'world';

// 시험판: 이 기기 저장 키 cheonsang.* → cheonsang.next.* (지금 게임 저장을 건드리지 않음)
if (TEST && typeof Storage !== 'undefined' && !Storage.prototype.__nx) {
  const P = Storage.prototype, map = k => typeof k === 'string' && k.startsWith('cheonsang.') && !k.startsWith('cheonsang.next.') ? 'cheonsang.next.' + k.slice(10) : k;
  const g = P.getItem, s = P.setItem, r = P.removeItem;
  P.getItem = function (k) { return g.call(this, map(k)); };
  P.setItem = function (k, v) { return s.call(this, map(k), v); };
  P.removeItem = function (k) { return r.call(this, map(k)); };
  P.__nx = true;
}
// 그림·소리 경로: 시험판은 한 칸 위의 assets/를 같이 쓴다
export const AB = TEST ? '../assets/' : 'assets/';
