import * as T from '../tareas.js';
import { esc, icon, hoy, fechaLarga, saludo, LOGO } from '../util.js';
import { fraseDelDia } from '../frases.js';
import { filaTarea, enlazarFilas } from './agenda.js';
import { abrirRapido } from './rapido.js';

export async function renderInicio(el, refrescar) {
  const [areas, delDia, estancadas] = await Promise.all([T.areas(), T.delDia(hoy()), T.estancadas()]);
  const frase = fraseDelDia(hoy());
  const pendientes = T.ordenar(delDia.filter(t => !t.hecha));
  const hechas = delDia.length - pendientes.length;
  const proximas = pendientes.slice(0, 5);
  const subs = await T.subtareasDeVarias(proximas.map(t => t.id));
  const pct = delDia.length ? Math.round(hechas / delDia.length * 100) : 0;

  el.innerHTML = `<div class="screen">
    <div class="between">
      <div class="row" style="gap:8px">${LOGO(30)}<span class="mono">${fechaLarga(hoy())}</span></div>
      <button class="icon-btn" data-rapido aria-label="Agregar rápido">${icon('plus', 20, 2)}</button>
    </div>
    <h1 class="title mt24" style="font-size:44px">${saludo()}</h1>

    <div class="verse mt16">
      <div class="a"></div><div class="b"></div><div class="c"></div>
      <div class="top between"><span class="mono" style="color:rgba(255,255,255,.75)">${frase.cita.includes('NVI') ? 'Versículo del día' : 'Frase del día'}</span></div>
      <p>${esc(frase.texto)}<span class="mono" style="display:block;margin-top:10px;color:var(--gold-light)">${esc(frase.cita)}</span></p>
    </div>

    <a class="card mt16" href="#/agenda" style="display:block;color:inherit">
      <div class="between"><span class="mono">Hoy</span>${icon('next', 16)}</div>
      <div class="row mt8" style="align-items:flex-end;gap:8px"><span class="big" style="font-size:52px">${hechas}</span><span class="muted" style="padding-bottom:6px">de ${delDia.length} tareas hechas</span></div>
      <div class="bar mt12"><i style="width:${pct}%"></i></div>
      <div class="row mt12" style="flex-wrap:wrap;gap:12px">${areas.map(a => {
        const n = delDia.filter(t => t.area_id === a.id && !t.hecha).length;
        return n ? `<span class="small muted row" style="gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${a.color}"></span>${esc(a.nombre)} · ${n}</span>` : '';
      }).join('')}</div>
    </a>

    ${estancadas.length ? `<a class="banner mt12" href="#/agenda"><span class="chip-ico gold">${icon('repeat', 18)}</span>
      <span class="grow"><b style="font-weight:600">${estancadas.length === 1 ? 'Una tarea lleva días esperando' : estancadas.length + ' tareas llevan días esperando'}</b>
      <span class="small muted" style="display:block;margin-top:2px">${esc(estancadas[0].titulo)}</span></span>${icon('next', 16)}</a>` : ''}

    <div class="between mt24"><h2 class="sec">Lo que sigue</h2><a href="#/agenda" class="link">Ver agenda</a></div>
    ${proximas.length ? `<div class="card tight list mt12" data-lista>${proximas.map(t => filaTarea(t, T.areaDe(areas, t.area_id), subs.filter(s => s.tarea_id === t.id), { mostrarArea: true })).join('')}</div>`
      : `<div class="card empty mt12"><div style="font-size:18px;color:var(--text)">${delDia.length ? 'Todo hecho por hoy' : 'Nada pendiente hoy'}</div><p class="small" style="margin:8px 0 0">${delDia.length ? 'Buen trabajo. Descansa.' : 'Usa + para agregar algo.'}</p></div>`}
    ${pendientes.length > proximas.length ? `<a href="#/agenda" class="small muted" style="display:block;text-align:center;margin-top:10px">y ${pendientes.length - proximas.length} más</a>` : ''}

    <h2 class="sec mt24">Pronto aquí</h2>
    <div class="row mt12" style="gap:10px">
      ${[['finanzas', 'Finanzas', '#/finanzas'], ['gym', 'Gym', '#/gym'], ['habito', 'Hábitos', '#/mas']].map(([i, n, h]) => `<a href="${h}" class="card grow" style="padding:14px;color:inherit"><span class="chip-ico">${icon(i, 18)}</span><div class="small mt8">${n}</div></a>`).join('')}
    </div>
  </div>`;
  const lista = el.querySelector('[data-lista]');
  if (lista) enlazarFilas(lista, proximas, refrescar);
  el.querySelector('[data-rapido]').onclick = () => abrirRapido(refrescar);
}
