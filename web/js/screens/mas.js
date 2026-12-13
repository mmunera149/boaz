// Pantalla Más (todas las secciones con su resumen en vivo) y Configuración: Buscar en todo, Papelera, Exportar y Ajustes.
import * as db from '../db.js';
import * as C from '../cosas.js';
import { esc, icon, hoy, toast, confirmar, addDays, weekStart, diffDays } from '../util.js';
import { ACC, CARD, MONO, LINEA, h1, h2, nota } from './estilo.js';
import { cabeza, vacio, errorV, conScroll, abrirForm } from './vida-form.js';

// Todas las secciones de la app: [clave, nombre, ruta, ícono]
export const MODULOS = [
  ['journal', 'Journal', '#/journal', 'journal'], ['notas', 'Notas', '#/notas', 'note'], ['versiculos', 'Versículos', '#/versiculos', 'biblia'],
  ['metas', 'Metas', '#/metas', 'meta'], ['estudios', 'Estudios', '#/estudios', 'estudio'], ['lecturas', 'Lecturas', '#/lecturas', 'leer'], ['logros', 'Logros', '#/logros', 'trofeo'],
  ['habitos', 'Hábitos', '#/habitos', 'habito'], ['nutricion', 'Nutrición', '#/nutricion', 'comida'], ['sueno', 'Sueño', '#/sueno', 'luna'], ['salud', 'Salud', '#/salud', 'salud'],
  ['viajes', 'Viajes', '#/viajes', 'viaje'], ['personas', 'Personas', '#/personas', 'user'], ['hogar', 'Hogar', '#/hogar', 'hogar'], ['documentos', 'Documentos', '#/documentos', 'documento'],
];
const GRUPOS = [['ALMA Y MENTE', ['journal', 'notas', 'versiculos']], ['CRECER', ['metas', 'estudios', 'lecturas', 'logros']], ['CUERPO', ['habitos', 'nutricion', 'sueno', 'salud']], ['VIDA', ['viajes', 'personas', 'hogar', 'documentos']]];
const mod = k => MODULOS.find(m => m[0] === k);

// Resumen corto de cada sección (si algo falla, queda en blanco)
async function resumenes() {
  const h = hoy(), out = {};
  const intento = async (k, fn) => { try { out[k] = await fn(); } catch (e) { console.error(k, e); } };
  const cosas = await C.todas().catch(() => []);
  const de = t => cosas.filter(c => c.tipo === t);
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  await Promise.all([
    intento('journal', async () => { const J = await import('../journal.js'); const xs = await J.todas(); const sem = xs.filter(e => J.fechaDe(e) >= weekStart(h) && J.tipoDe(e) === 'diario').length; out.versiculos = plural(xs.filter(e => J.tipoDe(e) === 'frase' && ((e.etiquetas || []).includes('Fe') || /\d+:\d+/.test(e.pregunta || ''))).length, 'guardado', 'guardados'); return `${sem} esta semana`; }),
    intento('metas', async () => { const M = await import('../metas.js'); const ms = (await M.todas()).filter(m => m.anio === +h.slice(0, 4)); if (!ms.length) return 'sin metas aún'; const src = await M.fuentes(ms); const ps = Object.fromEntries(ms.map(m => [m.id, M.progreso(m, src, h)])); return `${Math.round(M.resumen(ms, ps, +h.slice(0, 4), h).pct * 100)}% del año`; }),
    intento('habitos', async () => { const H = await import('../habitos.js'); const d = await H.todo(); if (!d.activos.length) return 'sin hábitos aún'; const a = H.avanceDia(d, h); return a.total ? `${a.hechos} de ${a.total} hoy` : 'hoy no tocan'; }),
    intento('viajes', async () => { const V = await import('../viajes.js'); const p = V.proximo(await V.todos(), h); if (!p) return 'sin viajes aún'; const c = V.cuenta(p, h); return c?.tipo === 'falta' ? `${p.destino} en ${c.n} d` : c?.tipo === 'en' ? `en ${p.destino}` : p.destino; }),
    intento('logros', async () => { const { todosLogros } = await import('./vida.js'); const xs = await todosLogros(h); const n = xs.filter(x => !x.sinFecha && x.fecha >= addDays(h, -30)).length; return n ? plural(n, 'nuevo', 'nuevos') : plural(xs.length, 'logro', 'logros'); }),
  ]);
  out.notas = String(de('nota').length);
  const cursos = de('curso').filter(x => x.estado === 'en_curso').length; out.estudios = cursos ? plural(cursos, 'curso', 'cursos') : 'sin cursos';
  const libros = de('libro'), leidos = libros.filter(x => x.estado === 'leido' && (x.fecha || '').startsWith(h.slice(0, 4))).length, leyendo = libros.find(x => x.estado === 'leyendo');
  out.lecturas = leidos ? `${plural(leidos, 'libro', 'libros')} este año` : leyendo ? `leyendo ${leyendo.titulo}` : 'sin libros';
  const kcal = C.kcalDia(de('comida'), h); out.nutricion = kcal ? `${kcal.toLocaleString('es-CO')} kcal hoy` : 'nada anotado hoy';
  const s = C.promedioSueno(de('sueno'), 7, h); out.sueno = s ? `${C.horasTxt(s)} prom.` : 'sin datos';
  const cita = de('cita').filter(x => x.fecha >= h).sort((a, b) => a.fecha.localeCompare(b.fecha))[0]; out.salud = cita ? `cita ${C.fechaMini(cita.fecha)}` : 'sin citas';
  const cum = de('persona').map(p => C.cumple(p, h)).filter(c => c && c.dias <= 30).length; out.personas = cum ? plural(cum, 'cumpleaños', 'cumpleaños') + ' pronto' : plural(de('persona').length, 'persona', 'personas');
  const hog = de('hogar').filter(x => C.pagoHogar(x, h).toca).length; out.hogar = hog ? `${hog} por hacer pronto` : de('hogar').length ? 'todo al día' : 'sin pagos';
  const aviso = C.ajustesLocal().avisoCumple ?? 7;
  out._avisos = [
    de('persona').some(p => { const c = C.cumple(p, h); return c && c.dias <= aviso; }) && 'personas',
    hog && 'hogar',
    cita && diffDays(cita.fecha, h) <= 3 && 'salud',
  ];
  const docs = de('documento').filter(d => ['vencido', 'pronto'].includes(C.vence(d, h).estado)).length; out.documentos = docs ? `${docs} por vencer` : de('documento').length ? 'todo al día' : 'sin documentos';
  if (docs) out._avisos.push('documentos');
  return out;
}

export async function renderMas(el, refrescar) {
  const tile = (k, sub, ancho) => { const [, n, href, ic] = mod(k); return `<a href="${href}" style="position: relative; ${ancho ? 'grid-column: span 2; ' : ''}padding: 16px; ${CARD}; border-radius: 24px; color: #F2F2EE; display: flex; flex-direction: column; gap: 12px; min-width: 0"><span style="width: 38px; height: 38px; flex: none; border-radius: 13px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(ic, 18)}</span><span data-dot="${k}" hidden aria-label="Necesita atención" style="position: absolute; top: 18px; right: 18px; width: 9px; height: 9px; border-radius: 50%; background: #D3B36A; box-shadow: 0 0 0 4px rgba(211,179,106,0.15)"></span><div style="min-width: 0"><div style="font-size: 15px">${n}</div><div data-sub="${k}" style="font-size: 12px; color: rgba(255,255,255,0.55); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(sub || ' ')}</div></div></a>`; };
  const fila = (attr, ic, t, sub, i) => `<${attr.startsWith('href') ? 'a' : 'button'} ${attr} style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 13px 0; color: #F2F2EE; ${i ? LINEA : ''}"><span style="width: 36px; height: 36px; flex: none; border-radius: 12px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(ic, 17)}</span><span style="flex: 1; font-size: 15px">${t}</span>${sub ? `<span style="font-size: 12px; color: rgba(255,255,255,0.5)">${sub}</span>` : ''}<span style="opacity: .4">${icon('next', 14)}</span></${attr.startsWith('href') ? 'a' : 'button'}>`;
  const pintar = (subs = {}) => `<div class="screen mas">
    ${h1('Más')}
    <form data-buscar style="margin-top: 16px; height: 50px; border-radius: 25px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 10px; padding: 0 18px; color: rgba(255,255,255,0.55)">${icon('search', 17)}<input name="q" placeholder="Buscar tareas, gastos, notas…" autocomplete="off" enterkeyhint="search" style="flex: 1; border: 0; background: transparent; outline: none; color: #F2F2EE; font-size: 15px"></form>
    <div class="mas-grupos">${GRUPOS.map(([g, ks]) => `<div><div style="margin-top: 24px; ${MONO}">${g}</div><div style="margin-top: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">${ks.map((k, i) => tile(k, subs[k], ks.length % 2 && i === ks.length - 1)).join('')}</div></div>`).join('')}</div>
    <section style="margin-top: 24px; padding: 2px 18px; ${CARD}">
      ${fila('href="#/agenda/algun-dia"', 'box', 'Algún día', '', 0)}
      ${fila('href="#/configuracion"', 'engrane', 'Configuración', 'Ajustes y datos', 1)}
    </section>
    <button data-salir class="mas-salir">${icon('logout', 17)}Cerrar sesión</button>
    <p class="tiny faint mt24" style="text-align:center">Boaz · Strength in him.</p>
  </div>`;
  el.innerHTML = pintar();
  const enlazar = () => {
    el.querySelector('[data-buscar]').addEventListener('submit', e => { e.preventDefault(); const q = e.target.q.value.trim(); location.hash = '#/buscar' + (q ? '/' + encodeURIComponent(q) : ''); });
    el.querySelector('[data-buscar] input').addEventListener('focus', e => { if (innerWidth < 700) { e.target.blur(); location.hash = '#/buscar'; } });
    el.querySelector('[data-salir]').addEventListener('click', () => cerrarSesion(refrescar));
  };
  enlazar();
  const subs = await resumenes();
  if (!el.querySelector('.screen.mas')) return; // ya se fue a otra pantalla
  for (const k of subs._avisos || []) { const d = k && el.querySelector(`[data-dot="${k}"]`); if (d) d.hidden = false; }
  delete subs._avisos;
  for (const [k, v] of Object.entries(subs)) { const s = el.querySelector(`[data-sub="${k}"]`); if (s) s.textContent = v; }
}

// ===================== Cerrar sesión (Más en iPhone y menú lateral en Mac) =====================
export async function cerrarSesion(refrescar) {
  if (!(await confirmar('¿Cerrar sesión?', 'Cerrar sesión'))) return;
  await db.signOut();
  if (db.DEMO) return toast('En modo de prueba no hay sesión que cerrar');
  // La app se aleja y se desvanece; luego aparece la pantalla de entrada.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return refrescar();
  document.body.classList.add('saliendo');
  setTimeout(async () => { scrollTo(0, 0); await refrescar(); document.body.classList.remove('saliendo'); }, 650);
}

// ===================== Configuración (apartado propio) =====================
export async function renderConfiguracion(el, resto, refrescar) {
  const fila = (attr, ic, t, sub, i) => `<${attr.startsWith('href') ? 'a' : 'button'} ${attr} style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 13px 0; color: #F2F2EE; ${i ? LINEA : ''}"><span style="width: 36px; height: 36px; flex: none; border-radius: 12px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(ic, 17)}</span><span style="flex: 1; font-size: 15px">${t}</span>${sub ? `<span style="font-size: 12px; color: rgba(255,255,255,0.5); text-align: right">${sub}</span>` : ''}<span style="opacity: .4">${icon('next', 14)}</span></${attr.startsWith('href') ? 'a' : 'button'}>`;
  el.innerHTML = `<div class="screen vd mas-cfg">
    ${cabeza('Configuración', { nuevo: '' })}
    <div style="margin-top: 22px; ${MONO}">PREFERENCIAS</div>
    <section style="margin-top: 10px; padding: 2px 18px; ${CARD}">
      ${fila('href="#/ajustes"', 'engrane', 'Ajustes', 'Monedas, metas, menú, Inicio', 0)}
    </section>
    <div style="margin-top: 22px; ${MONO}">TUS DATOS</div>
    <section style="margin-top: 10px; padding: 2px 18px; ${CARD}">
      ${fila('href="#/buscar"', 'search', 'Buscar en todo', '', 0)}
      ${fila('href="#/papelera"', 'trash', 'Papelera', '30 días', 1)}
      ${fila('data-exportar', 'descargar', 'Exportar mis datos', 'Copia en un archivo', 1)}
      ${db.DEMO ? fila('data-reset', 'repeat', 'Reiniciar datos de prueba', '', 1) : ''}
    </section>
    <div style="margin-top: 22px; ${MONO}">CUENTA</div>
    <section style="margin-top: 10px; padding: 2px 18px; ${CARD}">
      ${fila('data-salir', 'logout', 'Cerrar sesión', db.DEMO ? 'Modo de prueba' : '', 0)}
    </section>
    <p class="tiny faint mt24" style="text-align:center">Boaz · Strength in him.</p>
  </div>`;
  el.querySelector('[data-exportar]').addEventListener('click', exportar);
  el.querySelector('[data-reset]')?.addEventListener('click', async () => {
    if (await confirmar('¿Borrar los datos de prueba y empezar de nuevo?', 'Reiniciar')) { db.resetDemo(); localStorage.removeItem('boaz-paso'); location.hash = '#/inicio'; location.reload(); }
  });
  el.querySelector('[data-salir]').addEventListener('click', () => cerrarSesion(refrescar));
}

// ===================== Buscar en todo =====================
export async function renderBuscar(el, resto) {
  let q = decodeURIComponent(resto[0] || '');
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Buscar', { nuevo: '' })}
    <label style="margin-top: 16px; height: 50px; border-radius: 25px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 10px; padding: 0 18px; color: rgba(255,255,255,0.55)">${icon('search', 17)}<input data-q value="${esc(q)}" placeholder="Tareas, gastos, notas, journal, personas…" autocomplete="off" enterkeyhint="search" style="flex: 1; border: 0; background: transparent; outline: none; color: #F2F2EE; font-size: 16px"></label>
    <div data-res></div>
  </div>`;
  const inp = el.querySelector('[data-q]'), res = el.querySelector('[data-res]');
  setTimeout(() => inp.focus(), 50);
  // Se carga todo una vez y se filtra mientras escribes
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fuentes = [];
  const add = (grupo, ic, xs) => fuentes.push([grupo, ic, xs]);
  await Promise.all([
    db.select('tareas', { where: [['eliminada_en', 'is', null]] }).then(xs => add('Tareas', 'check', xs.map(t => ({ t: t.titulo, s: [t.hecha ? 'hecha' : t.fecha ? C.fechaMini(t.fecha) : 'algún día', t.notas].filter(Boolean).join(' · '), txt: `${t.titulo} ${t.notas || ''}`, tarea: t })))).catch(() => {}),
    import('../finanzas.js').then(async F => { const [ms, cats] = await Promise.all([F.todosMovimientos(), F.categorias()]); add('Finanzas', 'finanzas', ms.filter(m => m.descripcion || m.tipo !== 'transferencia').map(m => { const c = cats.find(x => x.id === m.categoria_id); return { t: m.descripcion || c?.nombre || 'Movimiento', s: `${F.dinero(m.monto, m.moneda)} · ${C.fechaConAnio(m.fecha)}${c && m.descripcion ? ' · ' + c.nombre : ''}`, txt: `${m.descripcion || ''} ${c?.nombre || ''}`, href: `#/finanzas/movimientos/${m.fecha.slice(0, 7)}` }; })); }).catch(() => {}),
    import('../journal.js').then(async J => add('Journal', 'journal', (await J.todas()).map(e => ({ t: (e.texto || '').slice(0, 80), s: `${C.fechaConAnio(J.fechaDe(e))}${(e.etiquetas || []).length ? ' · ' + e.etiquetas.join(', ') : ''}`, txt: `${e.texto} ${e.pregunta || ''} ${(e.etiquetas || []).join(' ')}`, href: `#/journal/${e.id}` })))).catch(() => {}),
    C.todas().then(xs => { const RUTA = { nota: '#/notas', libro: '#/lecturas', curso: '#/estudios', logro: '#/logros', persona: '#/personas', documento: '#/documentos', hogar: '#/hogar', cita: '#/salud', comida: '#/nutricion' }; const N = { nota: 'Nota', libro: 'Libro', curso: 'Curso', logro: 'Logro', persona: 'Persona', documento: 'Documento', hogar: 'Hogar', cita: 'Cita', comida: 'Comida' }; add('Más', 'mas', xs.filter(x => RUTA[x.tipo]).map(x => ({ t: x.titulo || (x.texto || '').slice(0, 60) || N[x.tipo], s: [N[x.tipo], x.texto && x.titulo ? x.texto.slice(0, 60) : ''].filter(Boolean).join(' · '), txt: `${x.titulo} ${x.texto || ''} ${x.estado || ''}`, href: RUTA[x.tipo] }))); }).catch(() => {}),
    import('../viajes.js').then(async V => add('Viajes', 'viaje', (await V.todos()).map(v => ({ t: v.destino, s: [v.pais, V.rangoCorto(v)].filter(Boolean).join(' · '), txt: `${v.destino} ${v.pais || ''}`, href: V.soloPais(v) ? '#/viajes/mapa' : `#/viajes/${v.id}` })))).catch(() => {}),
    import('../metas.js').then(async M => add('Metas', 'meta', (await M.todas()).map(m => ({ t: m.titulo, s: `${m.anio === M.LARGO ? 'Largo plazo' : m.anio}${m.grupo ? ' · ' + m.grupo : ''}`, txt: `${m.titulo} ${m.grupo || ''}`, href: '#/metas' })))).catch(() => {}),
    import('../habitos.js').then(async H => add('Hábitos', 'habito', (await H.todo()).habitos.map(x => ({ t: x.nombre, s: 'Hábito', txt: x.nombre, href: '#/habitos' })))).catch(() => {}),
  ]);
  const pintar = () => {
    const t = norm(q.trim());
    if (t.length < 2) { res.innerHTML = nota('Escribe al menos dos letras. Busca en tareas, gastos, journal, notas, personas, documentos, viajes, metas y hábitos.'); return; }
    const partes = t.split(/\s+/);
    let total = 0;
    const html = fuentes.map(([g, ic, xs]) => {
      const ys = xs.filter(x => { const n = norm(x.txt); return partes.every(p => n.includes(p)); });
      total += ys.length;
      return ys.length ? `${h2(g, `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${ys.length}</span>`)}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${ys.slice(0, 15).map((x, i) => `<button data-i="${g}|${xs.indexOf(x)}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 34px; height: 34px; flex: none; border-radius: 11px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(ic, 16)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.t)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.s)}</div></div></button>`).join('')}${ys.length > 15 ? `<div style="padding: 10px 0; ${LINEA} font-size: 12px; color: rgba(255,255,255,0.5)">y ${ys.length - 15} más… escribe algo más preciso</div>` : ''}</section>` : '';
    }).join('');
    res.innerHTML = total ? html : vacio(`Nada con “${esc(q)}”`, 'Prueba con otra palabra.');
    res.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', async () => {
      const [g, i] = b.dataset.i.split('|'); const x = fuentes.find(f => f[0] === g)[2][+i];
      if (x.tarea) { const { abrirTarea } = await import('./tarea.js'); abrirTarea({ tarea: x.tarea, alGuardar: pintar }); }
      else location.hash = x.href;
    }));
  };
  inp.addEventListener('input', () => { q = inp.value; history.replaceState(null, '', '#/buscar' + (q ? '/' + encodeURIComponent(q) : '')); pintar(); });
  pintar();
}

// ===================== Papelera =====================
export async function renderPapelera(el) {
  const re = conScroll(() => renderPapelera(el));
  let cosas = [], tareas = [];
  const limite = new Date(Date.now() - 30 * 864e5).toISOString();
  try {
    [cosas, tareas] = await Promise.all([C.enPapelera(), db.select('tareas', { where: [['eliminada_en', 'not.is', null]], order: ['eliminada_en', 'desc'] })]);
    // Lo que lleva más de 30 días se borra para siempre
    for (const x of cosas.filter(c => c.eliminada_en < limite)) await C.borrarDeVerdad(x.id);
    for (const t of tareas.filter(c => c.eliminada_en < limite)) await db.remove('tareas', t.id);
    cosas = cosas.filter(c => c.eliminada_en >= limite); tareas = tareas.filter(c => c.eliminada_en >= limite);
  } catch (e) { console.error(e); el.innerHTML = `<div class="screen">${cabeza('Papelera', { nuevo: '', atras: '#/configuracion' })}${nota(errorV(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  const N = { nota: 'Nota', libro: 'Libro', curso: 'Curso', logro: 'Logro', persona: 'Persona', documento: 'Documento', hogar: 'Hogar', cita: 'Cita', sueno: 'Sueño', comida: 'Comida' };
  const items = [...tareas.map(t => ({ id: t.id, tabla: 'tareas', t: t.titulo, s: 'Tarea', cuando: t.eliminada_en })), ...cosas.map(c => ({ id: c.id, tabla: 'cosas', t: c.titulo || (c.texto || '').slice(0, 60) || N[c.tipo], s: N[c.tipo] || 'Elemento', cuando: c.eliminada_en }))].sort((a, b) => b.cuando.localeCompare(a.cuando));
  const quedan = c => Math.max(0, 30 - Math.floor((Date.now() - new Date(c)) / 864e5));
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Papelera', { nuevo: '', atras: '#/configuracion' })}
    ${items.length ? `<section style="margin-top: 18px; padding: 2px 18px; ${CARD}">${items.map((x, i) => `<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><div style="flex: 1; min-width: 0"><div style="font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(x.t)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.5)">${x.s} · se borra en ${quedan(x.cuando)} días</div></div><button data-restaurar="${x.tabla}|${x.id}" style="height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(140,154,85,0.25); font-size: 12px; display: inline-flex; align-items: center; gap: 5px">${icon('restaurar', 13)}Recuperar</button><button data-borrar="${x.tabla}|${x.id}" aria-label="Borrar para siempre" style="width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,0.06); display: grid; place-items: center">${icon('trash', 14)}</button></div>`).join('')}</section>
      <button data-vaciar style="margin-top: 12px; width: 100%; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 13px; color: rgba(255,255,255,0.7)">Vaciar papelera</button>` : vacio('La papelera está vacía', 'Las tareas y lo que borres en Notas, Lecturas, Personas, Documentos y las demás secciones de Más se queda aquí 30 días.')}
    ${nota('Lo borrado en Finanzas, Gym, Hábitos, Journal, Metas y Viajes se borra de una vez (siempre te pregunto antes).')}
  </div>`;
  const quitar = async (tabla, id, siempre) => {
    if (tabla === 'tareas') return siempre ? db.remove('tareas', id) : db.update('tareas', id, { eliminada_en: null });
    return siempre ? C.borrarDeVerdad(id) : C.restaurar(id);
  };
  el.querySelectorAll('[data-restaurar]').forEach(b => b.addEventListener('click', async () => { const [t, id] = b.dataset.restaurar.split('|'); try { await quitar(t, id, false); toast('Recuperado'); re(); } catch (e) { console.error(e); toast(errorV(e)); } }));
  el.querySelectorAll('[data-borrar]').forEach(b => b.addEventListener('click', async () => { if (!await confirmar('¿Borrarlo para siempre?', 'Borrar')) return; const [t, id] = b.dataset.borrar.split('|'); try { await quitar(t, id, true); re(); } catch (e) { console.error(e); toast(errorV(e)); } }));
  el.querySelector('[data-vaciar]')?.addEventListener('click', async () => { if (!await confirmar(`¿Borrar para siempre ${items.length === 1 ? 'lo que hay' : `los ${items.length} elementos`} de la papelera?`, 'Vaciar')) return; try { for (const x of items) await quitar(x.tabla, x.id, true); toast('Papelera vacía'); re(); } catch (e) { console.error(e); toast(errorV(e)); } });
}

// ===================== Exportar =====================
const TABLAS = ['areas', 'tareas', 'subtareas', 'cuentas', 'categorias', 'movimientos', 'recurrentes', 'inversiones', 'aportes', 'inversion_valores', 'metas_ahorro', 'creditos', 'pagos_credito', 'bienes', 'ejercicios', 'rutinas', 'rutina_ejercicios', 'entrenos', 'series', 'peso_corporal', 'habitos', 'habito_registros', 'journal', 'metas', 'palabra_anio', 'viajes', 'viaje_items', 'cosas'];
export async function exportar() {
  toast('Preparando tu copia…');
  const datos = {}; let filas = 0;
  for (const t of TABLAS) { try { datos[t] = await db.select(t); filas += datos[t].length; } catch { /* tabla que aún no existe */ } }
  const blob = new Blob([JSON.stringify({ app: 'Boaz', fecha: new Date().toISOString(), tablas: datos }, null, 1)], { type: 'application/json' });
  const nombre = `boaz-copia-${hoy()}.json`;
  const archivo = new File([blob], nombre, { type: 'application/json' });
  // En el iPhone se abre el menú de compartir (Guardar en Archivos); en el computador se descarga
  if (navigator.canShare?.({ files: [archivo] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) { try { await navigator.share({ files: [archivo], title: 'Copia de Boaz' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(`Copia lista: ${filas.toLocaleString('es-CO')} registros`);
}

// ===================== Ajustes =====================
export async function renderAjustes(el, resto = []) {
  const a = await C.ajustes();
  const re = () => renderAjustes(el);
  const ordenIni = C.ordenInicio();
  const F = await import('../finanzas.js');
  const t = await F.tasas().catch(() => ({}));
  const fila = (attr, ic, titulo, valor, i) => `<button ${attr} style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 13px 0; ${i ? LINEA : ''}"><span style="width: 36px; height: 36px; flex: none; border-radius: 12px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(ic, 17)}</span><span style="flex: 1; font-size: 15px">${titulo}</span><span style="font-size: 13px; color: rgba(255,255,255,0.6); text-align: right">${valor}</span><span style="opacity: .4">${icon('next', 14)}</span></button>`;
  const accesos = (a.accesos || []).map(k => mod(k)?.[1]).filter(Boolean);
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Ajustes', { nuevo: '', atras: '#/configuracion' })}
    <div class="vd-cols"><div>
    ${h2('Dinero')}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">
      ${fila('data-tasas', 'finanzas', 'Tasas de cambio', `US$ ${Math.round(t.USD || 0).toLocaleString('es-CO')} · € ${Math.round(t.EUR || 0).toLocaleString('es-CO')}`, 0)}
    </section>
    ${h2('Tus metas diarias')}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">
      ${fila('data-aj="kcal"', 'comida', 'Calorías al día', `${Number(a.kcal).toLocaleString('es-CO')} kcal`, 0)}
      ${fila('data-aj="sueno"', 'luna', 'Horas de sueño', `${a.sueno} h`, 1)}
      ${fila('data-aj="avisoCumple"', 'pastel', 'Aviso de cumpleaños', `${a.avisoCumple} días antes`, 1)}
    </section>
    </div><div>
    ${h2('Menú')}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">
      ${fila('data-inicio', 'inicio', 'Tarjetas de Inicio', `${ordenIni.length} de ${C.TARJETAS_INICIO.length}`, 0)}
      ${fila('data-accesos', 'mas', 'Accesos en el Mac y iPad', esc(accesos.join(', ') || 'ninguno'), 1)}
      ${fila('data-ir="#/viajes/mapa"', 'viajes', 'País donde vives', 'en Mi mapa', 1)}
    </section>
    ${nota('Estos ajustes se guardan en tu cuenta, así que sirven igual en el iPhone y en el Mac. Los recordatorios con notificación en el iPhone llegarán en una próxima versión.')}
    </div></div>
  </div>`;
  el.querySelector('[data-tasas]').addEventListener('click', async () => { const { abrirTasas } = await import('./fin-hojas.js'); abrirTasas({ alGuardar: re }); });
  el.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.ir; }));
  const CFG = { kcal: ['CALORÍAS AL DÍA', 50, 'kcal'], sueno: ['HORAS DE SUEÑO', 0.5, 'horas por noche'], avisoCumple: ['AVISO DE CUMPLEAÑOS', 1, 'días antes'] };
  el.querySelectorAll('[data-aj]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.aj, [tit, paso, sub] = CFG[k]; abrirForm({
    titulo: tit, v: { [k]: a[k] }, campos: [{ k, tipo: 'stepper', label: '', paso, sub }],
    alGuardar: async st => { if (!(st[k] > 0)) { toast('Escribe un número'); return false; } await C.guardarAjustes({ ...a, [k]: st[k] }); re(); return 'Guardado'; },
  }); }));
  const abrirInicio = () => {
    let vis = [...ordenIni];
    const todas = () => [...vis, ...C.TARJETAS_INICIO.map(t => t[0]).filter(k => !vis.includes(k))];
    const nombre = k => C.TARJETAS_INICIO.find(t => t[0] === k)[1];
    const btn = 'width: 36px; height: 36px; flex: none; border-radius: 50%; background: rgba(255,255,255,0.07); display: grid; place-items: center';
    const pintar = () => todas().map((k, i) => { const on = vis.includes(k), j = vis.indexOf(k); return `<div style="display: flex; align-items: center; gap: 10px; padding: 10px 0; ${i ? LINEA : ''}">
        <button type="button" data-t="${k}" role="switch" aria-checked="${on}" style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; text-align: left; color: ${on ? '#F2F2EE' : 'rgba(255,255,255,0.45)'}">
          <span style="width: 24px; height: 24px; flex: none; border-radius: 8px; display: grid; place-items: center; ${on ? `background: ${ACC}; color: #0A0A08` : 'border: 1.5px solid rgba(255,255,255,0.3)'}">${on ? icon('check', 14, 2.4) : ''}</span>
          <span style="font-size: 15px">${esc(nombre(k))}</span></button>
        ${on ? `<button type="button" data-sube="${k}" aria-label="Subir ${esc(nombre(k))}" ${j === 0 ? 'disabled' : ''} style="${btn}; opacity: ${j === 0 ? 0.3 : 1}"><span style="display: grid; transform: rotate(-90deg)">${icon('next', 15)}</span></button>
        <button type="button" data-baja="${k}" aria-label="Bajar ${esc(nombre(k))}" ${j === vis.length - 1 ? 'disabled' : ''} style="${btn}; opacity: ${j === vis.length - 1 ? 0.3 : 1}"><span style="display: grid; transform: rotate(90deg)">${icon('next', 15)}</span></button>` : ''}
      </div>`; }).join('');
    const { el: ov } = abrirForm({
      titulo: 'INICIO', okTxt: 'Guardar',
      campos: [{ k: '_', tipo: 'html', html: () => `<div style="margin-top: 14px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Marca las tarjetas que quieres ver y ordénalas con las flechas. En el Mac se ocultan las que desmarques; el orden aplica en el iPhone y el iPad.</div><div data-ini style="margin-top: 8px">${pintar()}</div>` }],
      alGuardar: async () => { if (!vis.length) { toast('Deja al menos una tarjeta'); return false; } await C.guardarAjustes({ ...a, inicio: vis }); re(); return 'Inicio organizado'; },
    });
    const caja = ov.querySelector('[data-ini]');
    caja.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'), su = e.target.closest('[data-sube]'), ba = e.target.closest('[data-baja]');
      if (t) { const k = t.dataset.t; vis = vis.includes(k) ? vis.filter(x => x !== k) : [...vis, k]; }
      else if (su || ba) { const k = (su || ba).dataset[su ? 'sube' : 'baja'], i = vis.indexOf(k), j = i + (su ? -1 : 1); if (j < 0 || j >= vis.length) return; [vis[i], vis[j]] = [vis[j], vis[i]]; }
      else return;
      caja.innerHTML = pintar();
    });
  };
  el.querySelector('[data-inicio]').addEventListener('click', abrirInicio);
  if (resto[0] === 'inicio') { history.replaceState(null, '', '#/ajustes'); abrirInicio(); }
  el.querySelector('[data-accesos]').addEventListener('click', () => {
    let sel = [...(a.accesos || [])];
    const { el: ov, close } = abrirForm({
      titulo: 'ACCESOS', campos: [{ k: '_', tipo: 'html', html: () => `<div style="margin-top: 14px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Elige hasta 4 secciones para tenerlas a un clic en el menú lateral del Mac y el iPad.</div><div data-lista style="margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px">${MODULOS.filter(m => m[0] !== 'habitos').map(([k, n, , ic]) => `<button type="button" data-acc="${k}" style="height: 44px; padding: 0 12px; border-radius: 14px; display: flex; align-items: center; gap: 8px; font-size: 14px; ${sel.includes(k) ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.05); border: 1px solid transparent'}">${icon(ic, 16)}${n}</button>`).join('')}</div>` }],
      alGuardar: async () => { await C.guardarAjustes({ ...a, accesos: sel }); window.dispatchEvent(new Event('boaz-accesos')); re(); return 'Menú actualizado'; },
    });
    const enlazar = () => ov.querySelectorAll('[data-acc]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.acc;
      if (sel.includes(k)) sel = sel.filter(x => x !== k); else if (sel.length >= 4) return toast('Máximo 4'); else sel.push(k);
      ov.querySelectorAll('[data-acc]').forEach(x => { const on = sel.includes(x.dataset.acc); x.style.background = on ? 'rgba(140,154,85,0.3)' : 'rgba(255,255,255,0.05)'; x.style.borderColor = on ? ACC : 'transparent'; });
    }));
    enlazar();
  });
}
