// Service worker do AgonTimer. O vite.config.ts troca __FILES__ e __VERSION__ no build e grava em dist/sw.js.
// Uma versão nova espera todas as abas da antiga fecharem (sem skipWaiting): trocar os arquivos no meio de uma solve quebraria os pedaços carregados sob demanda.
const CACHE = 'cubing-__VERSION__', FONTS = 'cubing-fonts', FILES = __FILES__;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cubing-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const { request: r } = e, url = new URL(r.url); if (r.method !== 'GET') return;
  // ignoreVary: um módulo é pedido com Origin, e a cópia foi guardada sem; com "Vary: Origin" na resposta, ela não seria achada.
  // Página: a rede primeiro, para receber versões novas; sem rede, a cópia guardada.
  if (r.mode === 'navigate' && url.origin === location.origin) return e.respondWith(fetch(r).catch(() => caches.match('/')));
  if (url.origin === location.origin && FILES.includes(url.pathname)) return e.respondWith(caches.match(r, { ignoreSearch: true, ignoreVary: true }).then((x) => x || fetch(r)));
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(caches.open(FONTS).then(async (c) => (await c.match(r)) || fetch(r).then((x) => { c.put(r, x.clone()); return x; })));
});
