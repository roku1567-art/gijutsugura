// 電波がなくても開けるように、画面の部品をこの端末にしまっておく。
// 中身を変えたら VERSION を上げる（古いしまい物を入れ替えるため）。
var PREFIX = 'gijutsugura-'; // 同じ住所の SOLVIA などと分けるための頭
var VERSION = PREFIX + 'v52';
var FILES = ['./', 'index.html', 'css/app.css', 'js/icons.js', 'js/anim.js', 'js/anim-megger.js', 'js/anim-tools-a.js', 'js/anim-tools-b.js', 'js/anim-relays.js', 'js/anim-comm.js', 'js/figs.js', 'js/fig-relay.js', 'js/fig-zukan.js', 'js/fig-pic.js', 'js/fig-cal.js', 'js/amida.js', 'js/plans.js', 'js/seed.js', 'js/store.js', 'js/tools.js', 'js/hakoniwa.js', 'js/import-md.js', 'js/files.js', 'js/learn.js', 'js/drill.js', 'js/order.js', 'js/packs.js', 'js/tree.js', 'js/editor.js', 'js/app.js', 'img/hakoniwa.webp', 'img/town-site.webp', 'img/pcs-closeup.webp', 'img/comm-closeup.webp', 'img/trans-closeup.webp', 'img/bat-closeup.webp', 'img/gate-closeup.webp', 'img/bat-ctrl.webp', 'img/kanjo-breaker.webp', 'img/kanjo-meter.webp', 'img/comm-stick.webp', 'img/guide-1.webp', 'img/ocr-section.webp', 'img/dgr-room.webp', 'img/megger-bench.webp', 'img/elb-bench.webp',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // 技術蔵のしまい物だけを入れ替える（ほかのアプリの物には触らない）
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// まずネットから取り、つながらなければしまっておいた物を出す。
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
  }));
});
