// Guarda los archivos de la app para que abra rápido y sin conexión.
// Los datos (Supabase) van por la red; la app los recuerda en el dispositivo (ver db.js).
const VERSION = 'boaz-v72';
const ARCHIVOS = ['./', 'index.html', 'js/vendor/supabase.js', 'js/candado.js', 'js/screens/seguridad.js', 'js/screens/revisar.js', 'css/boaz.css', 'manifest.webmanifest', 'icons/icon-192.png',
  'js/app.js', 'js/animar.js', 'js/config.js', 'js/db.js', 'js/util.js', 'js/demo.js', 'js/frases.js', 'js/tareas.js',
  'js/screens/inicio.js', 'js/screens/agenda.js', 'js/screens/tarea.js', 'js/screens/rapido.js', 'js/screens/login.js', 'js/screens/otros.js',
  'js/finanzas.js', 'js/screens/estilo.js', 'js/screens/fin-hojas.js', 'js/screens/finanzas.js',
  'js/creditos.js', 'js/screens/fin-creditos.js', 'js/bienes.js', 'js/screens/fin-bienes.js', 'js/screens/fin-panel.js', 'js/plan.js', 'js/gym.js', 'js/screens/gym.js', 'js/habitos.js', 'js/screens/habitos.js', 'js/journal.js', 'js/screens/journal.js', 'js/metas.js', 'js/screens/metas.js', 'js/viajes.js', 'js/mapa-datos.js', 'js/cosas.js', 'js/screens/vida-form.js', 'js/screens/vida.js', 'js/screens/vida2.js', 'js/screens/mas.js', 'js/screens/buscar.js', 'js/screens/viajes.js', 'js/screens/fin-plan.js'];

// Al instalar una versión nueva se baja todo fresco del servidor (sin usar lo guardado por el navegador).
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Los archivos de la app salen de lo guardado en el dispositivo: abre al instante, incluso sin conexión.
// Cuando publico una versión nueva, este archivo cambia, se instala todo de nuevo y la app se recarga sola una vez.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const guardado = await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (guardado) return guardado;
    const r = await fetch(e.request);
    if (r.ok) c.put(e.request, r.clone());
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
