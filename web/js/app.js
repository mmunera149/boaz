import * as db from './db.js';
import { icon, LOGO, esc, toast, closeOverlay } from './util.js';
import { pasarPendientes } from './tareas.js';
import { renderInicio } from './screens/inicio.js';
import { renderAgenda } from './screens/agenda.js';
import { renderLogin, renderNuevaClave } from './screens/login.js';
import { renderPronto, renderMas } from './screens/otros.js';
import { abrirRapido } from './screens/rapido.js';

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
  nav.innerHTML = NAV.map(([k, n, h]) => `<a href="${h}" aria-label="${n}" class="${k === activa ? 'on' : ''}" ${k === activa ? 'aria-current="page"' : ''}>${icon(k, 22)}</a>`).join('');
  const side = document.createElement('aside');
  side.className = 'side';
  side.innerHTML = `
    <div class="brand">${LOGO(30)}Boaz</div>
    <button class="btn primary sm mt16" data-rapido style="justify-content:space-between;height:44px">${icon('plus', 16, 2)} Agregar <span class="mono" style="color:#0A0A08;opacity:.6">⌘K</span></button>
    <nav aria-label="Menú">${NAV.map(([k, n, h]) => `<a href="${h}" class="${k === activa ? 'on' : ''}">${icon(k, 18)}${n}</a>`).join('')}</nav>
    <div style="margin-top:auto" class="tiny faint">${db.DEMO ? 'Modo de prueba' : ''}</div>`;
  side.querySelector('[data-rapido]').onclick = () => abrirRapido(route);
  document.body.append(nav, side);
}

async function route() {
  closeOverlay();
  const user = await db.currentUser();
  if (!user) {
    document.querySelector('.nav')?.remove(); document.querySelector('.side')?.remove();
    return renderLogin(app, () => { location.hash = '#/inicio'; start(); });
  }
  if (db.estado.recuperando) {
    document.querySelector('.nav')?.remove(); document.querySelector('.side')?.remove();
    return renderNuevaClave(app, () => { location.hash = '#/inicio'; route(); });
  }
  const [, seccion = 'inicio', ...resto] = (location.hash || '#/inicio').split('/');
  shell(seccion);
  app.innerHTML = '';
  window.scrollTo(0, 0);
  try {
    if (seccion === 'inicio') await renderInicio(app, route);
    else if (seccion === 'agenda') await renderAgenda(app, resto, route);
    else if (seccion === 'mas') await renderMas(app, route);
    else if (seccion === 'finanzas') renderPronto(app, 'Finanzas', 'finanzas');
    else if (seccion === 'gym') renderPronto(app, 'Gym', 'gym');
    else location.hash = '#/inicio';
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="screen"><div class="card"><b>Algo salió mal</b><p class="muted small">${esc(e.message || e)}</p><button class="btn glass sm" onclick="location.reload()">Reintentar</button></div></div>`;
  }
}

async function start() {
  if (await db.currentUser()) {
    try {
      const n = await pasarPendientes();
      if (n) toast(n === 1 ? '1 tarea pendiente pasó a hoy' : `${n} tareas pendientes pasaron a hoy`);
    } catch (e) { console.error(e); }
  }
  route();
}

window.addEventListener('hashchange', () => { if (!location.hash.includes('access_token')) route(); });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && localStorage.getItem('boaz-paso') !== new Date().toLocaleDateString('sv')) {
    await pasarPendientes().catch(console.error); route();
  }
});
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirRapido(route); }
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

start();
