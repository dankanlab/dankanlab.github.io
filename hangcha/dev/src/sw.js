// 앱 껍데기(화면 파일·글꼴·아이콘)만 저장해 두는 작은 일꾼. 자료는 여기 안 거쳐.
var C = 'hc-shell-v__BUILD__';
var FILES = ['./', 'index.html', 'app.js?v=__BUILD__', 'app.css?v=__BUILD__', 'manifest.webmanifest', 'fonts/PretendardVariable.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  // 같은 주소를 쓰는 다른 앱의 저장분은 건드리지 않고, 이 앱의 옛 것만 지움
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('hc-shell-') === 0 && k !== C; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;
  var page = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  e.respondWith(fetch(page ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request).then(function (r) {
    if (r && r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(e.request, cp); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: page }).then(function (m) { return m || caches.match('index.html'); }); }));
});
