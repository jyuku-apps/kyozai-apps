/* 教材アプリ service worker
   ・このサイトのページは「ネット優先」：開くたびに最新版を取りに行き、つながらないとき・とてもおそいときだけ保存しておいた版を出す
   ・外部の部品（PDF作成ライブラリ・フォント）は保存した物を使い、裏で新しくする
   VERSION は build で自動で書きかわる */
const VERSION = '2027-01-02-1430';
const CACHE = 'kyozai-' + VERSION;
const CORE = ['./', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './apps/eigo-map/', './apps/sansu-sugaku-map/', './apps/rika-map/', './apps/kanji-goku/', './apps/koten/', './apps/kanji50/', './apps/chikyugi/', './apps/benkyokku/', './apps/juken-print/', './apps/kondan/', './apps/kondan-minami/', './apps/kondan-renshu/'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const net = fetch(req, { cache: 'no-cache' }).then(res => {
        if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})); }
        return res;
      });
      try {
        // ネットがおそいとき（4秒たっても返事がない）は、保存してある版を先に出す。新しい版は裏で受け取り、次に開いたときに出る
        const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match(req, { ignoreSearch: true }));
        return (await Promise.race([net, slow])) || (await net);
      } catch (err) {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') return (await caches.match(new URL('./', self.registration.scope).href)) || Response.error();
        throw err;
      }
    })());
    return;
  }
  if (/^(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })());
  }
});
