// 범위: third-age/ . ta- 캐시만 다룬다.
// 코드: 설치할 때 모두 받아 두고, 평소에는 네트워크를 먼저 쓰되 3초 안에 안 오면 받아 둔 것을 쓴다.
// 그림·글꼴: 한 번 받으면 캐시에서 꺼내 쓴다.
// CORE 목록은 tools/build_sw.py가 채운다.
const PREFIX = 'ta-';
const VERSION = PREFIX + 'ui-5';
const ART = PREFIX + 'art';
const FONT = PREFIX + 'font';
const CORE = [
  './',
  'index.html',
  'manifest.json',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  'apple-touch-icon.png',
  'css/style.css',
  'art/manifest.json',
  'js/art.js',
  'js/audio.js',
  'js/data/ages.js',
  'js/data/buildings.js',
  'js/data/cities.js',
  'js/data/factions.js',
  'js/data/goods.js',
  'js/data/items.js',
  'js/data/lord.js',
  'js/data/officers.js',
  'js/data/skills.js',
  'js/data/talents.js',
  'js/engine/advise.js',
  'js/engine/battle.js',
  'js/engine/chronicle.js',
  'js/engine/delegate.js',
  'js/engine/diplomacy.js',
  'js/engine/domestic.js',
  'js/engine/endings.js',
  'js/engine/events.js',
  'js/engine/growth.js',
  'js/engine/items.js',
  'js/engine/meta.js',
  'js/engine/officers.js',
  'js/engine/realm.js',
  'js/engine/realm_events.js',
  'js/engine/ring.js',
  'js/engine/state.js',
  'js/engine/stories.js',
  'js/engine/troops.js',
  'js/engine/turn.js',
  'js/fx.js',
  'js/josa.js',
  'js/main.js',
  'js/pwa.js',
  'js/songs.js',
  'js/ui/advisor.js',
  'js/ui/battle.js',
  'js/ui/card.js',
  'js/ui/codex.js',
  'js/ui/diplomacy.js',
  'js/ui/dom.js',
  'js/ui/domestic.js',
  'js/ui/events.js',
  'js/ui/lord.js',
  'js/ui/map.js',
  'js/ui/mapbg.js',
  'js/ui/roster.js',
  'js/ui/screens.js',
  'js/ui/troops.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && ![VERSION, ART, FONT].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'version') e.source?.postMessage({ version: VERSION }); });

const cacheFirst = (name, req) => caches.open(name).then(async c => {
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') c.put(req, res.clone());
  return res;
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { e.respondWith(cacheFirst(FONT, req)); return; }
  if (url.origin !== location.origin) return;
  if (/\/art\/.+\.(webp|png|jpg)$/.test(url.pathname)) { e.respondWith(cacheFirst(ART, req)); return; }
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
    const late = new Promise(r => setTimeout(r, 3000));
    try {
      const res = await Promise.race([net, late]);
      if (res) return res;
    } catch { /* 네트워크 없음 */ }
    const hit = await cache.match(req, { ignoreSearch: true });
    return hit || net;
  })());
});
