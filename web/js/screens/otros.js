import * as db from '../db.js';
import { icon, esc, confirmar, toast } from '../util.js';
const LISTOS = { 'Hábitos': '#/habitos', Journal: '#/journal', Metas: '#/metas', Viajes: '#/viajes' };

export function renderPronto(el, titulo, ico) {
  el.innerHTML = `<div class="screen">
    <h1 class="title">${esc(titulo)}</h1>
    <div class="card empty mt24">
      <span class="chip-ico gold" style="margin:0 auto;width:56px;height:56px;border-radius:18px">${icon(ico, 26)}</span>
      <div style="font-size:18px;color:var(--text);margin-top:14px">En construcción</div>
      <p class="small" style="margin:8px 0 0">Esta parte ya está diseñada. La programamos en el siguiente paso.</p>
    </div>
  </div>`;
}

const GRUPOS = [
  ['Alma y mente', [['journal', 'Journal'], ['note', 'Notas'], ['heart', 'Versículos']]],
  ['Crecer', [['meta', 'Metas'], ['list', 'Estudios'], ['journal', 'Lecturas'], ['bolt', 'Logros']]],
  ['Cuerpo', [['habito', 'Hábitos'], ['sun', 'Nutrición'], ['clock', 'Sueño'], ['heart', 'Salud']]],
  ['Vida', [['viaje', 'Viajes'], ['user', 'Personas'], ['inicio', 'Hogar'], ['box', 'Documentos']]],
];

export function renderMas(el, refrescar) {
  el.innerHTML = `<div class="screen">
    <h1 class="title">Más</h1>
    ${GRUPOS.map(([g, items]) => `<div class="mono mt24">${g}</div>
      <div class="card tight list mt8">${items.map(([i, n]) => LISTOS[n] ? `<a class="field" href="${LISTOS[n]}" style="color:inherit"><span class="chip-ico">${icon(i, 18)}</span><span class="lbl">${n}</span>${icon('next', 16)}</a>` : `<button class="field" data-pronto="${n}" style="width:100%;text-align:left"><span class="chip-ico">${icon(i, 18)}</span><span class="lbl">${n}</span><span class="tag">Pronto</span></button>`).join('')}</div>`).join('')}
    <div class="mono mt24">Configuración</div>
    <div class="card tight list mt8">
      <a class="field" href="#/agenda/algun-dia" style="color:inherit"><span class="chip-ico">${icon('box', 18)}</span><span class="lbl">Algún día</span>${icon('next', 16)}</a>
      ${db.DEMO ? `<button class="field" data-reset style="width:100%;text-align:left"><span class="chip-ico">${icon('repeat', 18)}</span><span class="lbl">Reiniciar datos de prueba</span></button>` : ''}
      <button class="field" data-salir style="width:100%;text-align:left"><span class="chip-ico">${icon('logout', 18)}</span><span class="lbl">Cerrar sesión</span></button>
    </div>
    <p class="tiny faint mt24" style="text-align:center">Boaz · Strength in him.</p>
  </div>`;
  el.querySelectorAll('[data-pronto]').forEach(b => b.onclick = () => toast(b.dataset.pronto + ' llega en un próximo paso'));
  el.querySelector('[data-reset]')?.addEventListener('click', async () => {
    if (await confirmar('¿Borrar los datos de prueba y empezar de nuevo?', 'Reiniciar')) { db.resetDemo(); localStorage.removeItem('boaz-paso'); location.hash = '#/inicio'; location.reload(); }
  });
  el.querySelector('[data-salir]').onclick = async () => {
    if (!(await confirmar('¿Cerrar sesión?', 'Cerrar sesión'))) return;
    await db.signOut();
    if (db.DEMO) toast('En modo de prueba no hay sesión que cerrar'); else refrescar();
  };
}
