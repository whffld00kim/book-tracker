// book-tracker — 저장된 사본으로 먼저 열고, 뒤에서 새 파일을 받아 캐시를 바꿔 둔다 (2026-09-29, 투자 트래커와 같은 방식).
// ⚠ index.html을 고치면 CACHE 버전을 올린다(index.html 의 APP_VER 도). 고친 뒤 첫 실행은 옛 화면, 두 번째 실행부터 새 화면이다.
// ⚠ index.html이 부르는 파일을 바꾸면 OWN 목록도 같이 고친다 (한 글자라도 다르면 미리 받아 둔 의미가 없다 — test/sw.test.js 가 본다).
// v18 (2026-12-11): Firebase 라이브러리를 gstatic 대신 앱과 같이 배포(vendor/) — 이 앱 주소의 파일만 다루고, 내용을 볼 수 없는 응답(opaque)은
//   저장하지 않는다 · 옛 주소(github.io)에서는 스스로 물러난다 · 아이콘 네 개 다 미리 받기
const CACHE = 'book-tracker-v18';

// 이 앱의 파일
const OWN = [
  "./",
  "./index.html",
  "./manifest.json",
  "./manifest-tab.json",
  "./vendor/firebase-app-compat.js",
  "./vendor/firebase-auth-compat.js",
  "./vendor/firebase-database-compat.js",
  "./icons/app-any-192.png",
  "./icons/app-any-512.png",
  "./icons/app-maskable-192.png",
  "./icons/app-maskable-512.png"
];

// 옛 주소(github.io): 2026-12-11 부터 index.html 맨 앞 스크립트가 새 주소(minsung-books.web.app)로 바로 넘긴다.
// 그런데 옛 판이 깔린 기기는 이 서비스워커가 간직해 둔 옛 index.html 을 먼저 열어 넘기는 코드를 만나지 못한다 → 여기서 이 앱의
// 캐시를 지우고 등록을 풀고 열려 있는 창을 한 번 다시 불러 준다. 다시 불러온 index.html 이 새 주소로 넘긴다.
const RETIRED = /(^|\.)github\.io$/.test(self.location.hostname);

self.addEventListener('install', e => {
  if (!RETIRED) {
    // 브라우저 HTTP 캐시를 거치지 않고 새로 받는다
    e.waitUntil(caches.open(CACHE).then(cache => Promise.all(OWN.map(u => cache.add(new Request(u, { cache: 'reload' }))))));
  }
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  if (RETIRED) {
    e.waitUntil((async () => {
      // 이 앱의 캐시만 지운다 (github.io 한 주소를 여러 페이지가 나눠 써서 캐시 저장소가 하나다)
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k.startsWith('book-tracker-')).map(k => caches.delete(k)));
      await self.clients.claim();
      const wins = await self.clients.matchAll({ type: 'window' });
      await self.registration.unregister();
      // 다시 부르는 것은 창마다 한 번뿐 — 주소에 moved= 가 이미 있으면 그만둔다(끝없는 새로고침 방지)
      wins.forEach(c => {
        if (/[?&]moved=/.test(c.url)) return;
        try { c.navigate(c.url + (c.url.indexOf('?') < 0 ? '?' : '&') + 'moved=' + Date.now()).catch(() => {}); } catch (err) {}
      });
    })());
    return;
  }
  e.waitUntil(
    caches.keys()
      // 이 앱의 옛 캐시만 지운다 — 접두사를 안 가리면 같은 주소를 쓰는 다른 앱의 캐시까지 지운다
      .then(keys => Promise.all(keys.filter(k => k.startsWith('book-tracker-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (RETIRED) return;   // 옛 주소: 아무것도 저장하지 않고 그대로 통신에 맡긴다
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  // 이 앱 주소의 파일만 다룬다. 로그인(identitytoolkit)·DB(firebasedatabase) 같은 바깥 요청은 손대지 않는다
  if (url.origin !== self.location.origin || !req.url.startsWith(self.registration.scope)) return;

  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req);
    const fresh = fetch(req.url, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    });
    if (cached) { e.waitUntil(fresh.catch(() => {})); return cached; }
    return fresh.catch(() => req.destination === 'document' ? cache.match('./index.html') : Response.error());
  }));
});
