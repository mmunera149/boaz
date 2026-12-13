import * as db from './db.js';
import { icon, LOGO, esc, toast, closeOverlay } from './util.js';
import { pasarPendientes } from './tareas.js';
import { renderInicio } from './screens/inicio.js';
import { renderAgenda } from './screens/agenda.js';
import { renderLogin, renderNuevaClave } from './screens/login.js';
import { renderMas, renderBuscar, renderPapelera, renderAjustes, renderConfiguracion, cerrarSesion, MODULOS } from './screens/mas.js';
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
  document.body.append(nav, side);
}

const PANTALLAS = {
  notas: VD.renderNotas, versiculos: VD.renderVersiculos, lecturas: VD.renderLecturas, estudios: VD.renderEstudios, logros: VD.renderLogros,
  personas: VD2.renderPersonas, documentos: VD2.renderDocumentos, hogar: VD2.renderHogar, salud: VD2.renderSalud, sueno: VD2.renderSueno, nutricion: VD2.renderNutricion,
  buscar: renderBuscar, papelera: renderPapelera, ajustes: renderAjustes, configuracion: renderConfiguracion,
};
window.addEventListener('boaz-accesos', () => shell((location.hash.split('/')[1]) || 'inicio'));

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
    else if (PANTALLAS[seccion]) await PANTALLAS[seccion](app, resto, route);
    else if (seccion === 'finanzas') await renderFinanzas(app, resto, route);
    else if (seccion === 'gym') await renderGym(app, resto, route);
    else if (seccion === 'habitos') await renderHabitos(app, resto, route);
    else if (seccion === 'journal') await renderJournal(app, resto, route);
    else if (seccion === 'metas') await renderMetas(app, resto, route);
    else if (seccion === 'viajes') await renderViajes(app, resto, route);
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
    // Trae los ajustes de tu cuenta (accesos del menú, metas diarias) y redibuja el menú si cambiaron
    const antes = JSON.stringify(ajustesLocal());
    ajustes().then(a => { const { _id, ...x } = a; if (JSON.stringify({ ...ajustesLocal(), ...x }) !== antes) window.dispatchEvent(new Event('boaz-accesos')); }).catch(() => {});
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
// Service worker: siempre busca la versión nueva; cuando llega, recarga una vez para mostrarla.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const habia = !!navigator.serviceWorker.controller;
  let recargado = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargado) { recargado = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}

start();
