// 천상 오프라인 지원. 범위는 이 폴더(cheonsang/)뿐이다.
// 캐시 이름은 모두 'cheonsang-'로 시작하고, 정리할 때도 이 접두어가 붙은 캐시만 지운다.
// (같은 사이트의 다른 게임 캐시는 건드리지 않는다)
const PREFIX = 'cheonsang-';
const CACHE = PREFIX + 'v132';
const SHELL = [
  './', 'index.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'css/style.css',
  'js/main.js', 'js/env.js', 'js/admin.js', 'js/art-list.js', 'js/art.js', 'js/battle.js', 'js/battleview.js', 'js/bgm-list.js', 'js/daily.js', 'js/data.js', 'js/dungeon.js', 'js/economy.js', 'js/egg.js', 'js/engine.js', 'js/explore-data.js', 'js/explore.js', 'js/exploreview.js', 'js/extra.js', 'js/fx.js', 'js/gainfx.js', 'js/gear.js', 'js/grade.js', 'js/itemart.js', 'js/items.js', 'js/kit.js', 'js/late.js', 'js/lateview.js', 'js/music.js', 'js/online.js', 'js/quest.js', 'js/retro.js', 'js/road.js', 'js/scenes.js', 'js/season.js', 'js/siege.js', 'js/smith.js', 'js/social.js', 'js/storage.js', 'js/story.js', 'js/visual.js', 'assets/ui/inksplat.svg', 'assets/ui/inksplat2.svg', 'assets/ui/inkstroke.svg',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

// 설치할 때는 브라우저에 남은 옛 파일을 섞지 않게 늘 새로 받는다 (cache: 'reload')
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 내 파일: 네트워크 먼저(새 버전이 바로 보이게), 안 되면 캐시. 그림과 글꼴: 캐시 먼저.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  const mine = url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
  const font = FONT_HOSTS.includes(url.hostname);
  if (!mine && !font) return;
  if (url.pathname.includes('/assets/bgm/')) return;   // 음악은 큰 파일이고 구간 요청을 써서 브라우저에 맡긴다
  if (font || url.pathname.includes('/assets/')) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetchWithTimeout(req, 4000);
    if (res.ok) c.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await c.match('index.html'));
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') c.put(req, res.clone());
  return res;
}

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req, { cache: 'no-cache' }).then(r =>   // 옛 파일과 새 파일이 섞이면 화면이 멈춘다: 매번 서버에 바뀌었는지 묻는다
      { clearTimeout(t); resolve(r); }, err => { clearTimeout(t); reject(err); });
  });
}
