// Hoja para crear o editar una tarea, y el aviso de tarea estancada.
import * as T from '../tareas.js';
import { openOverlay, closeOverlay, esc, icon, hoy, addDays, toast, confirmar, fechaCorta } from '../util.js';

const DURACIONES = [[null, 'Sin estimar'], [15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h'], [180, '3 h']];

export async function abrirTarea({ tarea = null, fecha = hoy(), alGuardar, enfocarSubtareas = false, borrador = null } = {}) {
  const areas = await T.areas();
  const t = tarea ? { ...tarea } : { titulo: '', notas: '', area_id: areas[0]?.id, fecha, fecha_limite: null, hora: null, duracion_min: null, prioridad: 2, repetir: null, ...(borrador || {}) };
  let subs = tarea ? (await T.subtareasDe(tarea.id)).map(s => ({ ...s })) : [];

  const cuandoSel = () => t.fecha === null ? 'algun' : t.fecha === hoy() ? 'hoy' : t.fecha === addDays(hoy(), 1) ? 'manana' : 'otro';

  const html = () => `
    <div class="between mt12">
      <button class="muted" data-cancel style="font-size:15px">Cancelar</button>
      <span class="mono" style="font-size:11px">${tarea ? 'Editar tarea' : 'Nueva tarea'}</span>
      <button class="link" data-guardar style="font-size:15px;font-weight:600">Guardar</button>
    </div>
    <label class="mt16" style="display:block"><span class="hidden">Título</span>
      <input data-k="titulo" value="${esc(t.titulo)}" placeholder="¿Qué hay que hacer?" ${tarea ? '' : 'autofocus'} enterkeyhint="done"
        style="width:100%;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0"></label>
    <textarea data-k="notas" placeholder="Notas" rows="1" style="width:100%;margin-top:6px;border:0;background:transparent;font-size:14px;color:var(--text-2);outline:none;resize:none;padding:0">${esc(t.notas || '')}</textarea>

    <div class="pills mt12">${areas.map(a => `<button class="pill ${t.area_id === a.id ? 'on' : ''}" data-area="${a.id}" style="${t.area_id === a.id ? `background:${a.color}33;border-color:${a.color}` : ''}"><span class="dot" style="background:${a.color}"></span>${esc(a.nombre)}</button>`).join('')}</div>

    <div class="group mt16">
      <div class="field" style="flex-wrap:wrap;padding:12px 0;row-gap:10px">${icon('cal')}<span class="lbl">Hacerla</span>
        <div class="pills" style="width:100%">
          ${[['hoy', 'Hoy'], ['manana', 'Mañana'], ['otro', t.fecha && cuandoSel() === 'otro' ? fechaCorta(t.fecha) : 'Elegir'], ['algun', 'Algún día']].map(([k, n]) => `<button class="pill ${cuandoSel() === k ? 'on' : ''}" data-cuando="${k}" style="height:34px;padding:0 14px;font-size:13px;flex:1;justify-content:center">${n}</button>`).join('')}
        </div>
      </div>
      <div class="field ${cuandoSel() === 'otro' ? '' : 'hidden'}" data-otro>${icon('cal')}<label class="lbl" for="f-fecha">Día</label><input id="f-fecha" type="date" data-k="fecha" value="${t.fecha || ''}"></div>
      <div class="field">${icon('flag')}<label class="lbl" for="f-lim">Fecha límite</label><input id="f-lim" type="date" data-k="fecha_limite" value="${t.fecha_limite || ''}"></div>
      <div class="field">${icon('clock')}<label class="lbl" for="f-hora">Hora</label><input id="f-hora" type="time" data-k="hora" value="${t.hora ? t.hora.slice(0, 5) : ''}"></div>
      <div class="field">${icon('clock')}<label class="lbl" for="f-dur">Tiempo estimado</label>
        <select id="f-dur" data-k="duracion_min">${DURACIONES.map(([v, n]) => `<option value="${v ?? ''}" ${String(t.duracion_min ?? '') === String(v ?? '') ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field">${icon('repeat')}<label class="lbl" for="f-rep">Repetir</label>
        <select id="f-rep" data-k="repetir">${[['', 'Nunca'], ['diaria', 'Cada día'], ['semanal', 'Cada semana'], ['mensual', 'Cada mes']].map(([v, n]) => `<option value="${v}" ${(t.repetir || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field">${icon('list')}<span class="lbl">Prioridad</span>
        <div class="pills">${[[1, 'Baja'], [2, 'Media'], [3, 'Alta']].map(([v, n]) => `<button class="pill ${t.prioridad === v ? 'on' : ''}" data-prio="${v}" style="height:30px;padding:0 12px;font-size:12px;${t.prioridad === v && v === 3 ? 'background:rgba(201,162,74,.22);border-color:var(--gold)' : ''}">${n}</button>`).join('')}</div></div>
    </div>

    <div class="group mt12" style="padding:6px 16px">
      <div class="mono" style="padding:8px 0 4px">Pasos · ${subs.filter(s => s.hecha).length}/${subs.length}</div>
      ${subs.map((s, i) => `<div class="row" style="min-height:42px">
          <button class="check ${s.hecha ? 'on' : ''}" data-subcheck="${i}" aria-label="Marcar paso" style="width:22px;height:22px">${s.hecha ? icon('check', 13, 2.4) : ''}</button>
          <input data-sub="${i}" value="${esc(s.titulo)}" placeholder="Paso" style="flex:1;border:0;background:transparent;font-size:14px;outline:none;${s.hecha ? 'color:var(--text-3);text-decoration:line-through' : ''}">
          <button data-subdel="${i}" aria-label="Quitar paso" class="faint">${icon('close', 14)}</button></div>`).join('')}
      <button class="link" data-subadd style="display:block;padding:10px 0;font-size:14px">+ Añadir paso</button>
    </div>

    <button class="btn primary block mt16" data-guardar>Guardar tarea</button>
    ${tarea ? `<button class="btn glass block mt8" data-eliminar style="color:var(--text-2)">${icon('trash', 16)} Eliminar</button>` : ''}`;

  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');

  function leerCampos() {
    sheet.querySelectorAll('[data-k]').forEach(i => {
      const k = i.dataset.k; let v = i.value;
      if (k === 'duracion_min') v = v ? Number(v) : null;
      else if (k === 'repetir' || k === 'fecha_limite' || k === 'hora') v = v || null;
      else if (k === 'fecha') { if (i.closest('[data-otro]').classList.contains('hidden')) return; v = v || t.fecha; }
      t[k] = v;
    });
    sheet.querySelectorAll('[data-sub]').forEach(i => { subs[Number(i.dataset.sub)].titulo = i.value; });
  }
  function pintar(focusSub) {
    leerCampos();
    const y = sheet.scrollTop;
    sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html();
    sheet.scrollTop = y;
    if (focusSub != null) sheet.querySelector(`[data-sub="${focusSub}"]`)?.focus();
  }

  sheet.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cancel !== undefined) return close();
    if (b.dataset.area) { t.area_id = b.dataset.area; return pintar(); }
    if (b.dataset.prio) { t.prioridad = Number(b.dataset.prio); return pintar(); }
    if (b.dataset.cuando) {
      const k = b.dataset.cuando;
      leerCampos();
      if (k === 'hoy') t.fecha = hoy(); else if (k === 'manana') t.fecha = addDays(hoy(), 1);
      else if (k === 'algun') t.fecha = null;
      else if (cuandoSel() !== 'otro') t.fecha = addDays(hoy(), 2);
      return pintar();
    }
    if (b.dataset.subcheck) { leerCampos(); const s = subs[Number(b.dataset.subcheck)]; s.hecha = !s.hecha; return pintar(); }
    if (b.dataset.subdel) { leerCampos(); subs.splice(Number(b.dataset.subdel), 1); return pintar(); }
    if (b.dataset.subadd !== undefined) { leerCampos(); subs.push({ titulo: '', hecha: false }); return pintar(subs.length - 1); }
    if (b.dataset.eliminar !== undefined) {
      if (await confirmar('¿Eliminar esta tarea?', 'Eliminar')) { await T.eliminar(tarea); toast('Tarea eliminada'); alGuardar?.(); }
      return;
    }
    if (b.dataset.guardar !== undefined) {
      leerCampos();
      if (!t.titulo.trim()) { toast('Escribe qué hay que hacer'); sheet.querySelector('[data-k=titulo]').focus(); return; }
      b.disabled = true;
      const datos = { titulo: t.titulo.trim(), notas: t.notas?.trim() || null, area_id: t.area_id, fecha: t.fecha, fecha_limite: t.fecha_limite, hora: t.hora, duracion_min: t.duracion_min, prioridad: t.prioridad, repetir: t.repetir };
      if (tarea) { datos.id = tarea.id; if (tarea.fecha !== t.fecha) datos.dias_arrastrada = 0; }
      try { await T.guardar(datos, subs); close(); toast(tarea ? 'Tarea guardada' : 'Tarea creada'); alGuardar?.(); }
      catch (err) { console.error(err); toast('No se pudo guardar'); b.disabled = false; }
    }
  });
  sheet.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.dataset.sub !== undefined) { e.preventDefault(); leerCampos(); const i = Number(e.target.dataset.sub) + 1; subs.splice(i, 0, { titulo: '', hecha: false }); pintar(i); }
  });
  if (enfocarSubtareas) { subs.push({ titulo: '', hecha: false }); pintar(subs.length - 1); }
}

export async function abrirEstancada(tarea, alCambiar) {
  const areas = await T.areas();
  const a = T.areaDe(areas, tarea.area_id);
  const { el, close } = openOverlay(`
    <div class="between">
      <span class="chip-ico gold" style="width:52px;height:52px;border-radius:18px">${icon('repeat', 24)}</span>
      <button class="icon-btn" data-x aria-label="Cerrar" style="width:36px;height:36px">${icon('close', 14, 2)}</button>
    </div>
    <div class="mono gold mt16" style="font-size:11px;color:var(--gold-light)">↻ ${tarea.dias_arrastrada} días esperando</div>
    <div style="margin-top:8px;font-weight:300;font-size:28px;line-height:1.1;letter-spacing:-0.04em">${esc(tarea.titulo)}</div>
    <div class="row mt12 small muted"><span class="pill" style="height:28px;background:${a.color}29"><span class="dot" style="background:${a.color}"></span>${esc(a.nombre)}</span></div>
    <p class="small muted" style="line-height:1.5;margin:14px 0 0">Se ha pasado sola a mañana varias veces. ¿Qué quieres hacer con ella?</p>
    <div class="stack mt16" style="gap:8px">
      <button class="btn primary block" data-a="hoy">La hago hoy</button>
      <div class="group list" style="padding:0 16px">
        <div class="field" style="cursor:pointer" data-a="fecha">${icon('cal')}<span class="lbl">Darle una nueva fecha</span><input type="date" data-nueva aria-label="Nueva fecha" min="${addDays(hoy(), 1)}" style="max-width:140px"></div>
        <button class="field" data-a="dividir" style="width:100%;text-align:left">${icon('list')}<span class="lbl">Dividirla en pasos pequeños</span>${icon('next', 16)}</button>
        <button class="field" data-a="algun" style="width:100%;text-align:left">${icon('box')}<span class="lbl">Mover a Algún día</span>${icon('next', 16)}</button>
      </div>
      <button class="small muted" data-a="eliminar" style="height:44px">Ya no hace falta · eliminar</button>
    </div>`, { center: true });
  const listo = msg => { close(); if (msg) toast(msg); alCambiar?.(); };
  el.querySelector('[data-x]').onclick = () => close();
  el.querySelector('[data-nueva]').onchange = async e => { if (e.target.value) { await T.moverA(tarea, e.target.value); listo('Nueva fecha: ' + fechaCorta(e.target.value)); } };
  el.querySelectorAll('button[data-a]').forEach(b => b.onclick = async () => {
    const k = b.dataset.a;
    if (k === 'hoy') { await T.moverA(tarea, hoy()); listo('Perfecto, es para hoy'); }
    if (k === 'algun') { await T.moverA(tarea, null); listo('Movida a Algún día'); }
    if (k === 'eliminar') { await T.eliminar(tarea); listo('Tarea eliminada'); }
    if (k === 'dividir') { await T.moverA(tarea, hoy()); close(); abrirTarea({ tarea: { ...tarea, dias_arrastrada: 0 }, alGuardar: alCambiar, enfocarSubtareas: true }); }
  });
}

export { closeOverlay };
