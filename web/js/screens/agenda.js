import * as T from '../tareas.js';
import { esc, icon, hoy, addDays, weekStart, DIAS, DIAS_LARGOS, fechaLarga, fechaCorta, cuando, hora, duracion, diffDays, parseISO, toast } from '../util.js';
import { abrirTarea, abrirEstancada } from './tarea.js';

// ---------- fila de tarea (también se usa en Inicio) ----------
export function filaTarea(t, area, subs = [], { mostrarFecha = false, mostrarArea = false } = {}) {
  const meta = [];
  if (mostrarArea) meta.push(`<span class="tag"><span style="width:6px;height:6px;border-radius:50%;background:${area.color}"></span>${esc(area.nombre)}</span>`);
  if (mostrarFecha && t.fecha) meta.push(`<span class="tag">${cuando(t.fecha)}</span>`);
  if (t.hora) meta.push(`<span class="tag">${icon('clock', 11, 2)}${hora(t.hora)}</span>`);
  if (t.duracion_min) meta.push(`<span class="tag">${duracion(t.duracion_min)}</span>`);
  if (!t.hecha && t.dias_arrastrada > 0) meta.push(`<span class="tag gold">↻ ${t.dias_arrastrada} ${t.dias_arrastrada === 1 ? 'día' : 'días'}</span>`);
  if (t.fecha_limite && !t.hecha) {
    const n = diffDays(t.fecha_limite, hoy());
    const txt = n < 0 ? 'Vencida' : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : 'Vence ' + fechaCorta(t.fecha_limite);
    meta.push(`<span class="tag ${n <= 0 ? 'alert' : 'gold'}">${icon('flag', 11, 2)}${txt}</span>`);
  }
  if (t.repetir) meta.push(`<span class="tag">${icon('repeat', 11, 2)}${{ diaria: 'Diaria', semanal: 'Semanal', mensual: 'Mensual' }[t.repetir]}</span>`);
  if (subs.length) meta.push(`<span class="tag">${icon('list', 11, 2)}${subs.filter(s => s.hecha).length}/${subs.length}</span>`);
  return `<div class="task ${t.hecha ? 'done' : ''}" data-tarea="${t.id}">
    <button class="check ${t.hecha ? 'on' : ''}" data-marcar aria-label="${t.hecha ? 'Desmarcar' : 'Marcar como hecha'}: ${esc(t.titulo)}" style="${!t.hecha && t.prioridad === 3 ? 'border-color:var(--gold)' : ''}">${t.hecha ? icon('check', 15, 2.4) : ''}</button>
    <div class="body" data-abrir role="button" tabindex="0">
      <div class="t">${!t.hecha && t.prioridad === 3 ? '<span class="prio" aria-label="Prioridad alta">!</span>' : ''}${esc(t.titulo)}</div>
      ${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}
    </div>
  </div>`;
}

// Conecta los clics de las filas de una zona con sus acciones.
export function enlazarFilas(zona, tareas, refrescar) {
  const porId = Object.fromEntries(tareas.map(t => [t.id, t]));
  zona.addEventListener('click', async e => {
    const fila = e.target.closest('[data-tarea]'); if (!fila) return;
    const t = porId[fila.dataset.tarea]; if (!t) return;
    if (e.target.closest('[data-marcar]')) {
      const hecha = !t.hecha;
      fila.classList.toggle('done', hecha);
      await T.marcar(t, hecha);
      if (hecha) toast(t.repetir ? 'Hecha. La siguiente ya está en la agenda' : 'Hecha');
      refrescar();
    } else if (e.target.closest('[data-abrir]')) {
      if (!t.hecha && t.fecha === hoy() && t.dias_arrastrada >= T.DIAS_ESTANCADA) abrirEstancada(t, refrescar);
      else abrirTarea({ tarea: t, alGuardar: refrescar });
    }
  });
  zona.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-abrir]')) e.target.click(); });
}

function cabecera(vista, fecha) {
  const sub = vista === 'dia' ? fechaLarga(fecha) : vista === 'semana' ? 'Semana del ' + fechaCorta(weekStart(fecha)) : 'Sin fecha, para cuando haya tiempo';
  return `
    <div class="between">
      <div><h1 class="title">Agenda</h1><div class="muted small" style="margin-top:6px">${sub}</div></div>
      <button class="icon-btn primary" data-nueva aria-label="Nueva tarea">${icon('plus', 20, 2)}</button>
    </div>
    <div class="seg mt16" role="tablist">
      <a href="#/agenda${fecha !== hoy() && vista === 'dia' ? '/' + fecha : ''}" class="${vista === 'dia' ? 'on' : ''}" role="tab">Día</a>
      <a href="#/agenda/semana${fecha !== hoy() ? '/' + fecha : ''}" class="${vista === 'semana' ? 'on' : ''}" role="tab">Semana</a>
      <a href="#/agenda/algun-dia" class="${vista === 'algun' ? 'on' : ''}" role="tab">Algún día</a>
    </div>`;
}

export async function renderAgenda(el, resto, refrescar) {
  const esFecha = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
  if (resto[0] === 'semana') return vistaSemana(el, esFecha(resto[1]) ? resto[1] : hoy(), refrescar);
  if (resto[0] === 'algun-dia') return vistaAlgunDia(el, refrescar);
  return vistaDia(el, esFecha(resto[0]) ? resto[0] : hoy(), refrescar);
}

// ---------- Día ----------
async function vistaDia(el, fecha, refrescar) {
  const ini = weekStart(fecha), fin = addDays(ini, 6);
  const [areas, delDia, semana, estancadas] = await Promise.all([
    T.areas(), T.delDia(fecha), T.entre(ini, fin), fecha === hoy() ? T.estancadas() : [],
  ]);
  const subs = await T.subtareasDeVarias(delDia.map(t => t.id));
  const hechas = delDia.filter(t => t.hecha).length;
  const minutos = delDia.filter(t => !t.hecha).reduce((s, t) => s + (t.duracion_min || 0), 0);

  const dias = Array.from({ length: 7 }, (_, i) => addDays(ini, i));
  const pend = d => semana.filter(t => t.fecha === d && !t.hecha).length;

  const grupos = areas.map(a => {
    const ts = T.ordenar(delDia.filter(t => t.area_id === a.id));
    if (!ts.length) return '';
    const h = ts.filter(t => t.hecha).length;
    return `<section class="mt16">
      <div class="area-head"><span class="dot" style="background:${a.color}"></span><h2 class="sec grow" style="font-size:17px">${esc(a.nombre)}</h2><span class="mono">${h}/${ts.length}</span></div>
      <div class="card tight list">${ts.map(t => filaTarea(t, a, subs.filter(s => s.tarea_id === t.id))).join('')}</div>
    </section>`;
  }).join('');
  const sinArea = delDia.filter(t => !areas.some(a => a.id === t.area_id));

  el.innerHTML = `<div class="screen">
    ${cabecera('dia', fecha)}
    <div class="row mt16" style="gap:4px">
      <a class="icon-btn" href="#/agenda/${addDays(ini, -7)}" aria-label="Semana anterior" style="width:32px;height:32px;background:none;border:0">${icon('back', 16)}</a>
      <nav class="week grow" aria-label="Días de la semana">${dias.map((d, i) => `<a href="#/agenda/${d}" class="${d === fecha ? 'on' : ''} ${d === hoy() ? 'today' : ''}" ${d === fecha ? 'aria-current="date"' : ''} >
          <span class="d" aria-hidden="true">${DIAS[i]}</span><span class="sr">${DIAS_LARGOS[i]} </span><span class="n">${parseISO(d).getDate()}</span><span class="dots">${'<i></i>'.repeat(Math.min(pend(d), 3))}</span></a>`).join('')}</nav>
      <a class="icon-btn" href="#/agenda/${addDays(ini, 7)}" aria-label="Semana siguiente" style="width:32px;height:32px;background:none;border:0">${icon('next', 16)}</a>
    </div>
    ${fecha !== hoy() ? `<div class="row mt8" style="justify-content:center"><a href="#/agenda" class="link small">Volver a hoy</a></div>` : ''}

    ${delDia.length ? `<div class="card mt16">
      <div class="between"><div><span class="big" style="font-size:34px">${hechas}</span><span class="muted"> de ${delDia.length} hechas</span></div>
        ${minutos ? `<span class="tag">${icon('clock', 11, 2)}${duracion(minutos)} por hacer</span>` : ''}</div>
      <div class="bar mt12"><i style="width:${Math.round(hechas / delDia.length * 100)}%"></i></div>
    </div>` : ''}

    ${estancadas.length ? `<button class="banner mt12" data-estancadas style="width:100%;text-align:left">
      <span class="chip-ico gold">${icon('repeat', 18)}</span>
      <span class="grow"><b style="font-weight:600">${estancadas.length === 1 ? 'Una tarea lleva días esperando' : estancadas.length + ' tareas llevan días esperando'}</b>
      <span class="small muted" style="display:block;margin-top:2px">${esc(estancadas[0].titulo)} · ↻ ${estancadas[0].dias_arrastrada} días</span></span>${icon('next', 16)}</button>` : ''}

    <div data-lista>
      ${grupos}
      ${sinArea.length ? `<section class="mt16"><div class="area-head"><h2 class="sec grow" style="font-size:17px">Sin área</h2></div><div class="card tight list">${sinArea.map(t => filaTarea(t, T.areaDe(areas, null), subs.filter(s => s.tarea_id === t.id))).join('')}</div></section>` : ''}
    </div>
    ${delDia.length ? '' : `<div class="empty card mt16"><div style="font-size:18px;color:var(--text)">${fecha < hoy() ? 'Nada quedó en este día' : 'Día libre'}</div>
      <p class="small" style="margin:8px 0 16px">${fecha < hoy() ? 'Lo que no se hizo pasó solo al día siguiente.' : 'No hay tareas para este día.'}</p>
      ${fecha >= hoy() ? '<button class="btn glass sm" data-nueva>Agregar una tarea</button>' : ''}</div>`}
  </div>`;

  enlazarFilas(el.querySelector('[data-lista]'), delDia, refrescar);
  el.querySelectorAll('[data-nueva]').forEach(b => b.onclick = () => abrirTarea({ fecha: fecha < hoy() ? hoy() : fecha, alGuardar: refrescar }));
  el.querySelector('[data-estancadas]')?.addEventListener('click', () => abrirEstancada(estancadas[0], refrescar));
}

// ---------- Semana ----------
async function vistaSemana(el, fecha, refrescar) {
  const ini = weekStart(fecha);
  const [areas, ts] = await Promise.all([T.areas(), T.entre(ini, addDays(ini, 6))]);
  const total = ts.length, hechas = ts.filter(t => t.hecha).length;
  const porArea = areas.map(a => ({ a, n: ts.filter(t => t.area_id === a.id).length })).filter(x => x.n);
  const dias = Array.from({ length: 7 }, (_, i) => addDays(ini, i));

  el.innerHTML = `<div class="screen">
    ${cabecera('semana', fecha)}
    <div class="between mt16">
      <a class="icon-btn" href="#/agenda/semana/${addDays(ini, -7)}" aria-label="Semana anterior">${icon('back', 18)}</a>
      <div class="small muted">${fechaCorta(ini)} – ${fechaCorta(addDays(ini, 6))}</div>
      <a class="icon-btn" href="#/agenda/semana/${addDays(ini, 7)}" aria-label="Semana siguiente">${icon('next', 18)}</a>
    </div>
    <div class="card mt16">
      <div class="between"><div><span class="big" style="font-size:34px">${hechas}</span><span class="muted"> de ${total} hechas</span></div><span class="mono">Esta semana</span></div>
      ${total ? `<div class="stack-bar mt12">${porArea.map(({ a, n }) => `<i style="flex:${n};background:${a.color}"></i>`).join('')}</div>
      <div class="row mt12" style="flex-wrap:wrap;gap:12px">${porArea.map(({ a, n }) => `<span class="small muted row" style="gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${a.color}"></span>${esc(a.nombre)} · ${n}</span>`).join('')}</div>` : ''}
    </div>
    <div data-lista>
    ${dias.map((d, i) => {
      const del = T.ordenar(ts.filter(t => t.fecha === d));
      const subs = [];
      return `<section class="mt16">
        <a class="area-head" href="#/agenda/${d}" style="color:inherit">
          <h2 class="sec grow" style="font-size:17px;${d === hoy() ? 'color:var(--gold-light)' : ''}">${DIAS_LARGOS[i]} ${parseISO(d).getDate()}${d === hoy() ? ' · Hoy' : ''}</h2>
          <span class="mono">${del.filter(t => t.hecha).length}/${del.length}</span>${icon('next', 14)}</a>
        ${del.length ? `<div class="card tight list">${del.map(t => filaTarea(t, T.areaDe(areas, t.area_id), subs, { mostrarArea: true })).join('')}</div>`
          : `<div class="small faint" style="padding:4px 0 0">Sin tareas</div>`}
      </section>`;
    }).join('')}
    </div>
  </div>`;
  enlazarFilas(el.querySelector('[data-lista]'), ts, refrescar);
  el.querySelector('[data-nueva]').onclick = () => abrirTarea({ fecha: fecha < hoy() ? hoy() : fecha, alGuardar: refrescar });
}

// ---------- Algún día ----------
async function vistaAlgunDia(el, refrescar) {
  const [areas, ts] = await Promise.all([T.areas(), T.algunDia()]);
  el.innerHTML = `<div class="screen">
    ${cabecera('algun', hoy())}
    ${ts.length ? `<div class="card tight list mt16" data-lista>${ts.map(t => `<div class="row">
        <div class="grow">${filaTarea(t, T.areaDe(areas, t.area_id), [], { mostrarArea: true })}</div>
        <button class="btn glass sm" data-hoy="${t.id}" style="height:32px;padding:0 12px;font-size:13px">Hoy</button></div>`).join('')}</div>
      <p class="small faint mt12" style="text-align:center">Toca «Hoy» para pasarla a la agenda de hoy.</p>`
    : `<div class="empty card mt16"><div style="font-size:18px;color:var(--text)">Nada guardado para después</div><p class="small" style="margin:8px 0 16px">Aquí van las ideas y tareas sin fecha.</p><button class="btn glass sm" data-nueva2>Agregar una</button></div>`}
  </div>`;
  const lista = el.querySelector('[data-lista]');
  if (lista) {
    enlazarFilas(lista, ts, refrescar);
    lista.querySelectorAll('[data-hoy]').forEach(b => b.onclick = async e => {
      e.stopPropagation();
      await T.moverA(ts.find(t => t.id === b.dataset.hoy), hoy()); toast('Pasada a hoy'); refrescar();
    });
  }
  const nueva = () => abrirTarea({ fecha: null, alGuardar: refrescar });
  el.querySelector('[data-nueva]').onclick = nueva;
  el.querySelector('[data-nueva2]')?.addEventListener('click', nueva);
}
