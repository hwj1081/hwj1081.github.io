// 네트워크 우선, 실패 시 캐시 사용 (오프라인 지원). 파일을 추가하면 FILES와 VERSION을 갱신한다.
// 캐시 이름에 게임 접두어를 붙여, 같은 사이트의 다른 게임 캐시는 건드리지 않는다
const PREFIX = 'me3a-';
const VERSION = PREFIX + 'm10-2';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/main.js', 'js/ui/battle.js', 'js/engine/state.js', 'js/engine/turn.js', 'js/engine/orders.js', 'js/engine/battle.js', 'js/engine/officers.js', 'js/engine/ai.js', 'js/engine/diplomacy.js', 'js/engine/ring.js', 'js/engine/lifecycle.js', 'js/engine/events.js', 'js/engine/special.js',
  'js/ui/map.js', 'js/ui/panels.js', 'js/data/regions.js', 'js/data/factions.js', 'js/data/officers.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== VERSION || /^m\d+-\d+$/.test(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(VERSION).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
