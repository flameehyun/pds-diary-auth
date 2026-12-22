// 폰에 설치했을 때 화면 껍데기(HTML·JS·CSS·아이콘)만 저장해 빠르게 열고, 오프라인이면 마지막 화면을 보여 줍니다.
// 내 기록(Supabase 요청)과 로그인 정보는 저장하지 않습니다: 다른 주소로 가는 요청은 손대지 않습니다.
const CACHE = 'pds-shell-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // 늘 새 버전을 먼저 받고, 안 되면 저장해 둔 것으로
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/'))),
  );
});

// 알림을 누르면 열려 있는 앱 창으로, 없으면 새로 엽니다.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      const c = cs.find((x) => x.url.startsWith(self.location.origin));
      return c ? c.focus() : self.clients.openWindow('/');
    }),
  );
});
