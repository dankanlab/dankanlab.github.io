// 앱이 새 주소로 옮겨 가서 이 주소의 일꾼은 스스로 물러남 (저장해 둔 옛 화면도 지움)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('hc-shell-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.registration.unregister(); }).then(function () { return self.clients.matchAll(); }).then(function (cs) { cs.forEach(function (c) { try { c.navigate(c.url); } catch (x) {} }); }));
});
