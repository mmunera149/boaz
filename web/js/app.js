import * as db from './db.js';
import { icon, LOGO, esc, toast, closeOverlay } from './util.js';
import { pasarPendientes } from './tareas.js';
import { renderInicio } from './screens/inicio.js';
import { renderAgenda } from './screens/agenda.js';
import { renderLogin, renderNuevaClave, renderDosPasos } from './screens/login.js';
import * as Cd from './candado.js';
import { animarContenido } from './animar.js';
import { renderBuscar } from './screens/buscar.js';
import { renderRevisar } from './screens/revisar.js';
import { renderMas, renderPapelera, renderAjustes, renderConfiguracion, cerrarSesion, MODULOS } from './screens/mas.js';
import * as VD from './screens/vida.js';
import * as VD2 from './screens/vida2.js';
import { ajustesLocal, ajustes } from './cosas.js';
import { abrirRapido } from './screens/rapido.js';
import { renderFinanzas } from './screens/finanzas.js';
import { renderGym } from './screens/gym.js';
import { renderHabitos } from './screens/habitos.js';
import { renderJournal } from './screens/journal.js';
import { renderMetas } from './screens/metas.js';
import { renderViajes } from './screens/viajes.js';

const app = document.getElementById('app');

const NAV = [
  ['inicio', 'Inicio', '#/inicio'],
  ['agenda', 'Agenda', '#/agenda'],
  ['finanzas', 'Finanzas', '#/finanzas'],
  ['gym', 'Gym', '#/gym'],
  ['mas', 'Más', '#/mas'],
];

function shell(activa) {
  document.querySelector('.nav')?.remove();
  document.querySelector('.side')?.remove();
  const nav = document.createElement('nav');
  nav.className = 'nav'; nav.setAttribute('aria-label', 'Menú');
  const enMas = !NAV.some(n => n[0] === activa) && activa !== 'habitos';
  nav.innerHTML = NAV.map(([k, n, h]) => { const on = k === activa || (k === 'mas' && enMas); return `<a href="${h}" aria-label="${n}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${icon(k, 22)}</a>`; }).join('');
  const side = document.createElement('aside');
  side.className = 'side';
  const link = ([k, n, h, ic]) => `<a href="${h}" class="${k === activa ? 'on' : ''}" ${k === activa ? 'aria-current="page"' : ''}>${icon(ic || k, 18)}${n}</a>`;
  side.innerHTML = `
    <div class="brand">${LOGO(30)}Boaz</div>
    <button class="btn primary sm" data-rapido style="margin-top:22px;justify-content:space-between;height:44px;border-radius:22px;padding:0 14px"><span class="row" style="gap:8px">${icon('plus', 16, 2)}Agregar</span><span class="mono" style="color:#0A0A08;opacity:.7;font-size:11px;letter-spacing:0;text-transform:none">⌘K</span></button>
    <nav aria-label="Menú">${[...NAV.slice(0, 4), ['habitos', 'Hábitos', '#/habitos', 'habito']].map(link).join('')}</nav>
    <div class="mono sep">Accesos</div>
    <nav aria-label="Accesos" style="margin-top:0">${[...(ajustesLocal().accesos || []).map(k => MODULOS.find(m => m[0] === k)).filter(Boolean).map(([k, n, h, ic]) => [k, n, h, ic]), ['mas', 'Todo lo demás', '#/mas']].map(link).join('')}</nav>
    <nav aria-label="Cuenta" class="side-abajo">${link(['configuracion', 'Configuración', '#/configuracion', 'engrane'])}<button data-salir-menu>${icon('logout', 18)}Cerrar sesión</button></nav>`;
  side.querySelector('[data-salir-menu]').onclick = () => cerrarSesion(route);
  side.querySelector('[data-rapido]').onclick = () => abrirRapido(route);
  nav.insertAdjacentHTML('afterbegin', '<span class="nav-pill" aria-hidden="true"></span>');
  side.insertAdjacentHTML('afterbegin', '<span class="side-pill" aria-hidden="true"></span>');
  document.body.append(nav, side);
  deslizar(nav, '.nav-pill', 'a.on', 'nav');
  deslizar(side, '.side-pill', 'nav a.on', 'side');
}

// La marca verde del menú se desliza desde donde estaba hasta la sección nueva.
const antes = {};
function deslizar(cont, selPill, selOn, clave) {
  const pill = cont.querySelector(selPill), on = cont.querySelector(selOn);
  if (!pill) return;
  if (!on) { pill.style.opacity = 0; antes[clave] = null; return; }
  const pos = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
  if (!pos.w) return; // menú escondido en esta pantalla
  const poner = p => { pill.style.transform = `translate(${p.x}px, ${p.y}px)`; pill.style.width = p.w + 'px'; pill.style.height = p.h + 'px'; };
  const prev = antes[clave];
  pill.style.transition = 'none';
  if (prev) poner(prev); else { poner(pos); pill.style.opacity = 0; pill.style.scale = '.6'; }
  pill.getBoundingClientRect();
  pill.style.transition = '';
  requestAnimationFrame(() => { poner(pos); pill.style.opacity = 1; pill.style.scale = '1'; });
  antes[clave] = pos;
}

// Animación al cambiar de pantalla: más adentro entra desde la derecha, al volver desde la izquierda,
// y entre secciones sube desde un desenfoque. Al refrescar la misma pantalla no se anima.
let rutaPrevia = null;
function tipoTransicion() {
  const r = (location.hash || '#/inicio').split('?')[0];
  const prev = rutaPrevia; rutaPrevia = r;
  if (prev === null || prev === r) return null;
  const a = prev.split('/').filter(Boolean), b = r.split('/').filter(Boolean);
  if (a[1] !== b[1]) return 'cambio';
  return b.length >= a.length ? 'adelante' : 'atras';
}
function animarEntrada() {
  const primera = rutaPrevia === null;
  const t = tipoTransicion();
  animarEntrada.contenido = primera || !!t;
  if (!t || matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('entrando')) return;
  app.classList.remove('tr-cambio', 'tr-adelante', 'tr-atras');
  void app.offsetWidth;
  app.classList.add('tr-' + t);
  clearTimeout(animarEntrada.t);
  animarEntrada.t = setTimeout(() => app.classList.remove('tr-' + t), 1200);
}

const PANTALLAS = {
  notas: VD.renderNotas, versiculos: VD.renderVersiculos, lecturas: VD.renderLecturas, estudios: VD.renderEstudios, logros: VD.renderLogros,
  personas: VD2.renderPersonas, documentos: VD2.renderDocumentos, hogar: VD2.renderHogar, salud: VD2.renderSalud, sueno: VD2.renderSueno, nutricion: VD2.renderNutricion,
  buscar: renderBuscar, papelera: renderPapelera, ajustes: renderAjustes, configuracion: renderConfiguracion, revisar: renderRevisar,
};
window.addEventListener('boaz-accesos', () => shell((location.hash.split('/')[1]) || 'inicio'));

// Lo que se agregó desde la última vez aparece con un destello suave
const claves = raiz => {
  const s = new Set();
  for (const e of raiz.querySelectorAll('*')) for (const a of e.attributes) if (a.name.startsWith('data-') && /^(demo-|[0-9a-f]{8}-[0-9a-f]{4}-)/i.test(a.value)) s.add(a.name + '=' + a.value);
  return s;
};
function marcarNuevos(raiz, previas) {
  if (!previas?.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const nuevos = [];
  for (const e of raiz.querySelectorAll('*')) {
    if (nuevos.some(n => n.contains(e))) continue;
    for (const a of e.attributes) if (a.name.startsWith('data-') && /^(demo-|[0-9a-f]{8}-[0-9a-f]{4}-)/i.test(a.value) && !previas.has(a.name + '=' + a.value)) { nuevos.push(e); break; }
  }
  if (nuevos.length > 8) return; // cambió todo (otro mes, otro filtro): no se marca
  for (const n of nuevos) { n.classList.add('item-nuevo'); setTimeout(() => n.classList.remove('item-nuevo'), 1500); }
}

async function route() {
  closeOverlay();
  const user = await db.currentUser();
  if (!user) {
    document.querySelector('.nav')?.remove(); document.querySelector('.side')?.remove();
    rutaPrevia = null; Cd.sinSesion();
    return renderLogin(app, () => { location.hash = '#/inicio'; start(true); });
  }
  // Sesión abierta solo con contraseña pero la cuenta tiene verificación en dos pasos: falta el código
  if ((await db.dosPasos().catch(() => ({}))).falta) {
    document.querySelector('.nav')?.remove(); document.querySelector('.side')?.remove();
    rutaPrevia = null;
    return renderDosPasos(app, () => { location.hash = '#/inicio'; start(true); });
  }
  if (db.estado.recuperando) {
    document.querySelector('.nav')?.remove(); document.querySelector('.side')?.remove();
    return renderNuevaClave(app, () => { location.hash = '#/inicio'; route(); });
  }
  const [, seccion = 'inicio', ...resto] = (location.hash || '#/inicio').split('/');
  // Si es la misma pantalla (después de guardar o borrar algo), se actualiza en su lugar:
  // sin ponerse en blanco, sin volver arriba y sin redibujar el menú.
  const refresco = rutaPrevia === (location.hash || '#/inicio').split('?')[0] && app.childElementCount > 0;
  if (!refresco) shell(seccion);
  animarEntrada();
  const animar = animarEntrada.contenido;
  let y = 0, previas = null;
  if (refresco) { y = window.scrollY; previas = claves(app); app.style.minHeight = app.offsetHeight + 'px'; }
  else { app.innerHTML = ''; window.scrollTo(0, 0); }
  try {
    if (seccion === 'inicio') await renderInicio(app, route);
    else if (seccion === 'agenda') await renderAgenda(app, resto, route);
    else if (seccion === 'mas') await renderMas(app, route);
    else if (PANTALLAS[seccion]) await PANTALLAS[seccion](app, resto, route);
    else if (seccion === 'finanzas') await renderFinanzas(app, resto, route);
    else if (seccion === 'gym') await renderGym(app, resto, route);
    else if (seccion === 'habitos') await renderHabitos(app, resto, route);
    else if (seccion === 'journal') await renderJournal(app, resto, route);
    else if (seccion === 'metas') await renderMetas(app, resto, route);
    else if (seccion === 'viajes') await renderViajes(app, resto, route);
    else location.hash = '#/inicio';
    if (refresco) { app.style.minHeight = ''; window.scrollTo(0, y); marcarNuevos(app, previas); }
    if (animar) animarContenido(app, document.getElementById('splash') ? 1400 : document.body.classList.contains('entrando') ? 750 : 220);
  } catch (e) {
    console.error(e);
    app.style.minHeight = '';
    app.innerHTML = `<div class="screen"><div class="card"><b>Algo salió mal</b><p class="muted small">${esc(e.message || e)}</p><button class="btn glass sm" data-reintentar>Reintentar</button></div></div>`;
    app.querySelector('[data-reintentar]').addEventListener('click', () => location.reload());
  }
}

async function start(recienEntro = false) {
  if (await db.currentUser()) {
    // Bloqueo con código / Face ID en este dispositivo (si lo activaste en Configuración)
    Cd.vigilar({ sesion: true, salir: () => db.signOut(), bloquearYa: !recienEntro });
    // Trae los ajustes de tu cuenta (accesos del menú, metas diarias) y redibuja el menú si cambiaron
    const antes = JSON.stringify(ajustesLocal());
    ajustes().then(a => { const { _id, ...x } = a; if (JSON.stringify({ ...ajustesLocal(), ...x }) !== antes) window.dispatchEvent(new Event('boaz-accesos')); }).catch(() => {});
  }
  await route();
  // Lo que quedó pendiente de días anteriores pasa a hoy, sin hacer esperar la pantalla
  if (await db.currentUser()) pasarPendientes().then(n => {
    if (!n) return;
    toast(n === 1 ? '1 tarea pendiente pasó a hoy' : `${n} tareas pendientes pasaron a hoy`);
    window.dispatchEvent(new Event('boaz-datos'));
  }).catch(console.error);
}

window.addEventListener('hashchange', () => { if (!location.hash.includes('access_token')) route(); });
// Llegaron datos más nuevos que los que se mostraron (otro dispositivo, o cambios recientes):
// se actualiza la pantalla en su sitio, pero nunca mientras escribes o tienes una hoja abierta.
let pendienteDatos = false;
const puedeRefrescar = () => !document.body.classList.contains('entrando') && !document.querySelector('.overlay, .candado, #splash') && !document.activeElement?.matches?.('input, textarea, select, [contenteditable]') && document.visibilityState === 'visible';
window.addEventListener('boaz-datos', () => { if (puedeRefrescar()) route(); else pendienteDatos = true; });
setInterval(() => { if (pendienteDatos && puedeRefrescar()) { pendienteDatos = false; route(); } }, 1200);
// Al volver a la app después de un rato, se muestra lo guardado y se trae lo nuevo por detrás
let ocultaDesde = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { ocultaDesde = Date.now(); return; }
  if (ocultaDesde && Date.now() - ocultaDesde > 20000 && puedeRefrescar()) route();
  ocultaDesde = 0;
});
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && localStorage.getItem('boaz-paso') !== new Date().toLocaleDateString('sv')) {
    await pasarPendientes().catch(console.error); route();
  }
});
document.addEventListener('keydown', e => {
  if (Cd.estaBloqueado()) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirRapido(route); }
});
// Service worker: siempre busca la versión nueva; cuando llega, recarga una vez para mostrarla.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const habia = !!navigator.serviceWorker.controller;
  let recargado = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargado) { recargado = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  // Cada vez que vuelves a la app, revisa si hay una versión nueva (no solo al abrirla)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {}); });
}

// Pantalla de apertura: el logo se arma y se desvanece cuando la primera pantalla ya está lista.
const t0 = performance.now();
// La app aparece por partes (al abrir, y también al desbloquear con el código o Face ID)
function entrada() {
  if (document.querySelector('.lg') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.body.classList.remove('entrando'); void document.body.offsetWidth;
  document.body.classList.add('entrando');
  clearTimeout(entrada.t); entrada.t = setTimeout(() => document.body.classList.remove('entrando'), 2200);
}
Cd.cuandoDesbloquee(entrada);
function quitarSplash() {
  const sp = document.getElementById('splash');
  if (!sp || sp.classList.contains('fuera')) return;
  // Si está bloqueada, la pantalla del código ya tiene el logo: el de carga se quita de una
  if (Cd.estaBloqueado()) return sp.remove();
  setTimeout(() => {
    sp.classList.add('fuera'); setTimeout(() => sp.remove(), 420);
    entrada();
  }, Math.max(0, 600 - (performance.now() - t0)));
}
start().catch(console.error).finally(quitarSplash);
setTimeout(quitarSplash, 3000);
