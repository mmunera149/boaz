// Agregar rápido: una línea de texto que se entiende sola.
import * as T from '../tareas.js';
import { openOverlay, esc, icon, cuando, toast, hora } from '../util.js';
import { abrirTarea } from './tarea.js';

export async function abrirRapido(refrescar) {
  const areas = await T.areas();
  const personal = areas.find(a => a.nombre.toLowerCase() === 'personal') || areas[0];
  let areaElegida = null;

  const { el, close } = openOverlay(`
    <div class="mono mt12" style="font-size:11px">Agregar rápido</div>
    <input data-texto autofocus enterkeyhint="done" autocomplete="off" placeholder="Ej: llamar a mamá mañana 8pm"
      style="width:100%;margin-top:10px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0">
    <div data-vista class="row mt12" style="flex-wrap:wrap;gap:6px;min-height:22px"></div>
    <div class="pills mt16" data-areas>${areas.map(a => `<button class="pill" data-area="${a.id}"><span class="dot" style="background:${a.color}"></span>${esc(a.nombre)}</button>`).join('')}</div>
    <p class="tiny faint" style="margin:14px 0 0;line-height:1.5">Puedes escribir: hoy, mañana, el viernes, el 20, 5 de enero, en 3 días, algún día, 8pm, a las 3, 7 de la mañana, ! para urgente o #Trabajo.</p>
    <div class="row mt16">
      <button class="btn glass grow" data-mas>Más detalles</button>
      <button class="btn primary grow" data-crear>Agregar</button>
    </div>`);
  const input = el.querySelector('[data-texto]');
  const vista = el.querySelector('[data-vista]');

  const leer = () => {
    const r = T.leerRapido(input.value, areas);
    if (areaElegida) r.area_id = areaElegida;
    if (!r.area_id) r.area_id = personal?.id;
    return r;
  };
  const pintar = () => {
    const r = leer();
    const a = T.areaDe(areas, r.area_id);
    vista.innerHTML = input.value.trim() ? [
      `<span class="tag"><span style="width:6px;height:6px;border-radius:50%;background:${a.color}"></span>${esc(a.nombre)}</span>`,
      `<span class="tag">${icon('cal', 11, 2)}${r.fecha ? cuando(r.fecha) : 'Algún día'}</span>`,
      r.hora ? `<span class="tag">${icon('clock', 11, 2)}${hora(r.hora)}</span>` : '',
      r.prioridad === 3 ? '<span class="tag gold">Urgente</span>' : '',
    ].join('') : '';
    el.querySelectorAll('[data-area]').forEach(b => {
      const on = b.dataset.area === r.area_id;
      const ar = T.areaDe(areas, b.dataset.area);
      b.classList.toggle('on', on);
      b.style.cssText = on ? `background:${ar.color}33;border-color:${ar.color}` : '';
    });
  };
  input.addEventListener('input', pintar);
  el.querySelectorAll('[data-area]').forEach(b => b.onclick = () => { areaElegida = b.dataset.area; pintar(); input.focus(); });

  const crear = async () => {
    const r = leer();
    if (!r.titulo) { toast('Escribe qué hay que hacer'); input.focus(); return; }
    await T.guardar({ titulo: r.titulo, area_id: r.area_id, fecha: r.fecha, hora: r.hora, prioridad: r.prioridad });
    close();
    toast(`Agregada a ${r.fecha ? cuando(r.fecha).toLowerCase() : 'algún día'}`);
    refrescar?.();
  };
  el.querySelector('[data-crear]').onclick = crear;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); crear(); } });
  el.querySelector('[data-mas]').onclick = () => {
    const r = leer();
    close();
    abrirTarea({ tarea: null, fecha: r.fecha, alGuardar: refrescar, borrador: { titulo: r.titulo, area_id: r.area_id, hora: r.hora, prioridad: r.prioridad } });
  };
  pintar();
}
