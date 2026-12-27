/* Macht Wortlaut offline nutzbar und setzt die Kopfzeilen, mit denen der Browser mehrere
   Rechenkerne freigibt (GitHub Pages kann sie nicht selbst senden).
   Die Seite kommt immer zuerst aus dem Netz, damit neue Fassungen sofort da sind. */
const STAND = '20261227-133605', LAGER = 'wortlaut-seite-' + STAND;
const SEITE = ['./', 'app.js', 'stil.css', 'manifest.webmanifest', 'motor/arbeiter.js', 'motor/dokument.js', 'motor/eigen.js', 'motor/fertig.js', 'motor/klang.js', 'motor/laden.js', 'motor/mp3.js', 'motor/pult.js', 'motor/quellen.js', 'motor/qwen.js', 'motor/regie.js', 'motor/stimmen.js', 'motor/stueck.js', 'motor/text.js', 'motor/untertitel.js', 'motor/woerter.js', 'motor/zip.js', 'motor/zufall.js', 'teile/aufnahmen.js', 'teile/ausgabe.js', 'teile/bandspieler.js', 'teile/blatt.js', 'teile/einstellungen.js', 'teile/helfer.js', 'teile/kern.js', 'teile/klonen.js', 'teile/lager.js', 'teile/leiste.js', 'teile/mikro.js', 'teile/motoren.js', 'teile/pult.js', 'teile/rechner.js', 'teile/regiebuch.js', 'teile/schnitt.js', 'teile/sicherung.js', 'teile/spieler.js', 'teile/sprechen.js', 'teile/stimmseite.js', 'teile/stuecke.js', 'teile/vertoner.js', 'teile/vorbild.js', 'teile/welle.js', 'fremd/lame.min.js', 'fremd/ort/ort.wasm.min.mjs', 'fremd/ort/ort-wasm-simd-threaded.mjs', 'fremd/ort/ort-wasm-simd-threaded.wasm', 'fremd/qwen/protocol.js', 'fremd/qwen/thread-host.js', 'fremd/pdf/pdf.min.mjs', 'fremd/pdf/pdf.worker.min.mjs', 'schrift/jost.woff2', 'schrift/inter.woff2', 'icons/icon.svg', 'icons/apple-touch-icon.png', 'icons/icon-512.png'];
const mitStand = u => /^(app|motor|teile|stil)[\w/.]*\.(js|css)$/.test(u) ? u + '?v=' + STAND : u;
const FEST = /\/fremd\/|\/schrift\//, FREMD = 'wortlaut-fremd-2';

/* Fremde Bausteine und Schriften ändern sich nie, sie bleiben über neue Fassungen hinweg liegen */
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(LAGER), f = await caches.open(FREMD); await Promise.allSettled(SEITE.map(async u => { const fest = FEST.test('/' + u), ziel = new URL(mitStand(u), self.registration.scope).href; if (!fest) return c.add(new Request(ziel, { cache: 'reload' })); if (!await f.match(ziel)) await f.add(ziel); })); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if ((k.startsWith('wortlaut-seite-') && k !== LAGER) || (k.startsWith('wortlaut-fremd-') && k !== FREMD)) await caches.delete(k); await self.clients.claim(); })()));

const mitKopf = r => { if (!r || r.type === 'opaque' || r.status === 0) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Cross-Origin-Resource-Policy', 'cross-origin'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
const ohneFrage = u => { const x = new URL(u); if (!/arbeiter\.js$/.test(x.pathname)) return u; x.search = '?v=' + x.searchParams.get('v'); return x.href; };

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const fest = FEST.test(u.pathname), c = await caches.open(fest ? FREMD : LAGER), k = ohneFrage(u.origin + u.pathname + (fest ? '' : u.search));
    /* Dateien mit Standangabe ändern sich nie, die Seite selbst schon */
    if (fest || u.searchParams.has('v')) { const da = await c.match(k); if (da) return mitKopf(da); }
    try {
      const n = await Promise.race([fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }), new Promise((_, x) => setTimeout(x, fest ? 120000 : 6000, new Error('langsam')))]);
      if (n.ok && n.status === 200) { const kopie = n.clone(); e.waitUntil(c.put(k, kopie).catch(() => {})); } return mitKopf(n);
    } catch (f) { const da = await c.match(k) || await caches.match(k) || (r.mode === 'navigate' && await c.match(new URL('./', self.registration.scope).href)); if (da) return mitKopf(da); throw f; }
  })());
});
