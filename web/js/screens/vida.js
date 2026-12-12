// Más · Alma, mente y crecer: Notas, Versículos, Lecturas, Estudios y Logros.
import * as C from '../cosas.js';
import { esc, icon, hoy, toast, parseISO } from '../util.js';
import { ACC, ORO, UP, CARD, MONO, LINEA, h2, nota } from './estilo.js';
import { cabeza, hero, TAG, barrita, lista, vacio, botonChico, errorV, conScroll, abrirForm } from './vida-form.js';

const err = (el, t, e) => { console.error(e); el.innerHTML = `<div class="screen">${cabeza(t, { nuevo: '' })}${nota(errorV(e) + '. Escríbeme y lo revisamos.')}</div>`; };
const fechaDe = c => (c.creado_en || '').slice(0, 10) || hoy();

// ===================== Notas =====================
let buscaNotas = '';
export async function renderNotas(el) {
  let xs;
  try { xs = await C.deTipo('nota'); } catch (e) { return err(el, 'Notas', e); }
  const re = conScroll(() => renderNotas(el));
  const q = buscaNotas.trim().toLowerCase();
  const filtradas = xs.filter(n => !q || `${n.titulo} ${n.texto || ''}`.toLowerCase().includes(q))
    .sort((a, b) => (b.fijada ? 1 : 0) - (a.fijada ? 1 : 0) || (b.creado_en || '').localeCompare(a.creado_en || ''));
  const titulo = n => n.titulo || (n.texto || '').split('\n')[0].slice(0, 60) || 'Nota';
  const cuerpo = n => n.titulo ? n.texto || '' : (n.texto || '').split('\n').slice(1).join('\n');
  const tarjeta = n => `<button data-nota="${n.id}" style="width: 100%; text-align: left; display: block; padding: 16px 18px; ${CARD}; border-radius: 22px; ${n.fijada ? 'border-color: rgba(201,162,74,0.35)' : ''}">
      <div style="display: flex; align-items: flex-start; gap: 8px"><span style="flex: 1; min-width: 0; font-size: 16px; line-height: 1.3">${esc(titulo(n))}</span>${n.fijada ? `<span style="color: #D3B36A">${icon('pin', 14)}</span>` : ''}</div>
      ${cuerpo(n) ? `<div style="margin-top: 6px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65); white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden">${esc(cuerpo(n))}</div>` : ''}
      <div style="margin-top: 10px; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: .06em; color: rgba(255,255,255,0.45)">${C.fechaConAnio(fechaDe(n)).toUpperCase()}</div></button>`;
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Notas', { nuevo: 'Nueva nota' })}
    <label style="margin-top: 16px; height: 48px; border-radius: 24px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 10px; padding: 0 18px; color: rgba(255,255,255,0.55)">${icon('search', 16)}<input data-busca value="${esc(buscaNotas)}" placeholder="Buscar en tus notas" style="flex: 1; border: 0; background: transparent; outline: none; color: #F2F2EE; font-size: 15px"></label>
    ${xs.length ? (filtradas.length ? `<div class="vd-notas">${filtradas.map(tarjeta).join('')}</div>` : nota('Ninguna nota tiene eso.'))
      : vacio('Tus notas sueltas', 'Ideas, listas, cosas para recordar… lo que no es un journal ni una tarea.', botonChico('data-nuevo', 'Escribir una nota'))}
  </div>`;
  const inp = el.querySelector('[data-busca]');
  inp.addEventListener('input', () => { buscaNotas = inp.value; const pos = inp.selectionStart; renderNotas(el).then(() => { const i = el.querySelector('[data-busca]'); i.focus(); i.setSelectionRange(pos, pos); }); });
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirNota(null, re)));
  el.querySelectorAll('[data-nota]').forEach(b => b.addEventListener('click', () => abrirNota(xs.find(n => n.id === b.dataset.nota), re)));
}
function abrirNota(n, re) {
  abrirForm({
    titulo: n ? 'NOTA' : 'NUEVA NOTA', v: n || {},
    campos: [{ k: 'titulo', tipo: 'grande', ph: 'Título (opcional)', size: 24, foco: false }, { k: 'texto', tipo: 'area', ph: 'Escribe aquí…', min: 200 }, { k: 'fijada', tipo: 'check', label: 'Fijarla arriba', ic: 'pin' }],
    alGuardar: async st => {
      if (!st.titulo && !st.texto) { toast('La nota está vacía'); return false; }
      await C.guardar({ ...(n ? { id: n.id } : { tipo: 'nota' }), titulo: st.titulo || '', texto: st.texto, fijada: !!st.fijada }); re(); return n ? 'Nota guardada' : 'Nota creada';
    },
    alBorrar: n ? async () => { await C.borrar(n.id); re(); } : null, borrarTxt: 'Borrar nota',
  });
  setTimeout(() => document.querySelector('.sheet textarea')?.focus(), 50);
}

// ===================== Versículos =====================
export async function renderVersiculos(el) {
  const J = await import('../journal.js'), { FRASES, fraseDelDia } = await import('../frases.js');
  let xs;
  try { xs = (await J.todas()).filter(e => J.tipoDe(e) === 'frase' && ((e.etiquetas || []).includes('Fe') || /\d+:\d+/.test(e.pregunta || ''))); } catch (e) { return err(el, 'Versículos', e); }
  J.olvidar();
  const re = conScroll(() => renderVersiculos(el));
  const h = hoy();
  const biblia = FRASES.filter(f => f.cita.includes('NVI'));
  const delDia = biblia[[...h].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0) % biblia.length];
  const guardado = f => xs.some(e => e.texto.trim() === f.texto.trim());
  const cita = f => f.cita.replace(' · NVI', '');
  const tarjeta = (e, i) => `<a href="#/journal/${e.id}" style="display: block; color: #F2F2EE; padding: 20px 20px 18px; margin-top: ${i ? 10 : 12}px; border-radius: 24px; background: linear-gradient(160deg, rgba(201,162,74,0.12), rgba(255,255,255,0.02)); border: 1px solid rgba(201,162,74,0.25)">
      <div style="font-weight: 300; font-size: 18px; line-height: 1.45; letter-spacing: -0.01em">“${esc(e.texto)}”</div>
      ${e.pregunta ? `<div style="margin-top: 10px; font-size: 13px; color: #D3B36A">${esc(e.pregunta)}</div>` : ''}</a>`;
  const porGuardar = biblia.filter(f => !guardado(f));
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Versículos', { nuevo: 'Guardar un versículo' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">VERSÍCULO DEL DÍA</div><div style="margin-top: 14px; font-weight: 300; font-size: 22px; line-height: 1.4; letter-spacing: -0.01em">“${esc(delDia.texto)}”</div>
      <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center"><span style="font-size: 13px; color: #D3B36A">${esc(cita(delDia))}</span>${guardado(delDia) ? `<span style="font-size: 12px; color: ${UP}">Guardado</span>` : `<button data-guardar="${esc(delDia.texto)}" style="height: 34px; padding: 0 14px; border-radius: 17px; background: rgba(201,162,74,0.18); color: #D3B36A; font-size: 13px; display: inline-flex; align-items: center; gap: 6px">${icon('heart', 14)}Guardar</button>`}</div>`, { a: 'rgba(201,162,74,0.35)', b: 'rgba(110,123,79,0.4)' })}
    ${porGuardar.length ? `${h2('Para guardar')}${lista(porGuardar.map((f, i) => `<div style="display: flex; align-items: flex-start; gap: 12px; padding: 14px 0; ${i ? LINEA : ''}"><div style="flex: 1; min-width: 0"><div style="font-size: 14px; line-height: 1.45">${esc(f.texto)}</div><div style="margin-top: 4px; font-size: 12px; color: #D3B36A">${esc(cita(f))}</div></div><button data-guardar="${esc(f.texto)}" aria-label="Guardar" style="width: 36px; height: 36px; flex: none; border-radius: 50%; background: rgba(255,255,255,0.06); color: #D3B36A; display: grid; place-items: center">${icon('heart', 16)}</button></div>`).join(''))}` : ''}
    </div><div>
    ${h2('Tus versículos', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${xs.length}</span>`)}
    ${xs.length ? xs.map(tarjeta).join('') : vacio('Aún no has guardado versículos', 'Toca el corazón en el versículo del día (aquí o en Inicio), o guarda uno tuyo con el +.')}
    ${nota('Se guardan en tu Journal como frases con la etiqueta Fe, así también los encuentras allá.')}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-guardar]').forEach(b => b.addEventListener('click', async () => {
    const f = biblia.find(x => x.texto === b.dataset.guardar);
    try { await J.guardar({ texto: f.texto, pregunta: cita(f), etiquetas: ['Frase', 'Fe'], animo: null, versiculo: null }); toast('Versículo guardado'); re(); } catch (e) { console.error(e); toast(errorV(e)); }
  }));
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirForm({
    titulo: 'GUARDAR UN VERSÍCULO',
    campos: [{ k: 'texto', tipo: 'area', ph: 'Escribe el versículo…', min: 120 }, { k: 'cita', tipo: 'texto', label: 'Cita', ic: 'biblia', ph: 'Romanos 8:28' }],
    alGuardar: async st => { if (!st.texto) { toast('Escribe el versículo'); return false; } await J.guardar({ texto: st.texto, pregunta: st.cita, etiquetas: ['Frase', 'Fe'], animo: null, versiculo: null }); re(); return 'Versículo guardado'; },
  })));
}

// ===================== Lecturas =====================
const ESTADO_LIBRO = [['leyendo', 'Leyendo'], ['por_leer', 'Por leer'], ['leido', 'Leído']];
export async function renderLecturas(el) {
  let xs, metaLibros = null;
  try { xs = await C.deTipo('libro'); } catch (e) { return err(el, 'Lecturas', e); }
  const h = hoy(), anio = h.slice(0, 4);
  try { const MT = await import('../metas.js'); const ms = (await MT.todas()).filter(m => +m.anio === +anio); metaLibros = ms.find(m => m.fuente === 'lecturas') || ms.find(m => !m.fuente && /libro/i.test(`${m.unidad} ${m.titulo}`)); } catch {}
  const re = conScroll(() => renderLecturas(el));
  const leyendo = xs.filter(x => x.estado === 'leyendo'), porLeer = xs.filter(x => x.estado === 'por_leer');
  const leidos = xs.filter(x => x.estado === 'leido').sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const esteAnio = leidos.filter(x => (x.fecha || '').startsWith(anio)).length;
  const obj = metaLibros ? Number(metaLibros.objetivo) : null;
  const tarjetaLeyendo = x => { const pct = Number(x.numero2) ? Number(x.numero) / Number(x.numero2) : 0; return `<button data-libro="${x.id}" style="width: 100%; text-align: left; display: block; margin-top: 10px; padding: 16px 18px; ${CARD}; border-radius: 22px">
      <div style="display: flex; gap: 12px; align-items: center"><span style="width: 40px; height: 52px; flex: none; border-radius: 6px; background: linear-gradient(160deg, rgba(201,162,74,0.4), rgba(110,123,79,0.4)); display: grid; place-items: center; color: #F2F2EE">${icon('leer', 18)}</span>
        <div style="flex: 1; min-width: 0"><div style="font-size: 16px">${esc(x.titulo)}</div>${x.texto ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.texto)}</div>` : ''}</div><span style="font-size: 16px">${Math.round(pct * 100)}%</span></div>
      <div style="margin-top: 12px">${barrita(pct, ORO)}</div><div style="margin-top: 6px; font-size: 11px; color: rgba(255,255,255,0.5)">${Number(x.numero2) ? `página ${Number(x.numero) || 0} de ${Number(x.numero2)}` : 'toca para anotar en qué página vas'}</div></button>`; };
  const fila = (x, i, sub) => `<button data-libro="${x.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 32px; height: 42px; flex: none; border-radius: 5px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(x.estado === 'leido' ? 'check' : 'leer', 15)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(x.titulo)}</div>${x.texto ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.texto)}</div>` : ''}</div><span style="font-size: 12px; color: rgba(255,255,255,0.5); text-align: right">${esc(sub)}</span></button>`;
  const porAnio = {}; for (const x of leidos) (porAnio[(x.fecha || '').slice(0, 4) || 'Antes'] ||= []).push(x);
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Lecturas', { nuevo: 'Agregar libro' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">LIBROS ${anio}</div><div style="margin-top: 14px; display: flex; align-items: baseline; gap: 10px"><span style="font-weight: 300; font-size: 64px; letter-spacing: -0.05em; line-height: 0.9">${esteAnio}</span><span style="font-size: 17px; color: rgba(255,255,255,0.75)">${obj ? `de ${obj} libros` : esteAnio === 1 ? 'libro leído' : 'libros leídos'}</span></div>
      ${obj ? `<div style="margin-top: 16px">${barrita(esteAnio / obj, esteAnio >= obj ? UP : ORO, 6)}</div><div style="margin-top: 8px; font-size: 12px; color: rgba(255,255,255,0.6)">${metaLibros.fuente === 'lecturas' ? `Tu meta “${esc(metaLibros.titulo)}” avanza sola con los libros que terminas` : `Tu meta “${esc(metaLibros.titulo)}” la actualizas en Metas; puedes conectarla a Lecturas para que avance sola`}</div>` : `<div style="margin-top: 10px; font-size: 13px; color: rgba(255,255,255,0.6)">${leyendo.length ? `Leyendo ${leyendo.length === 1 ? 'un libro' : leyendo.length + ' libros'}` : 'Agrega el libro que estás leyendo'}</div>`}`)}
    ${leyendo.length ? `${h2('Leyendo ahora')}${leyendo.map(tarjetaLeyendo).join('')}` : ''}
    ${porLeer.length ? `${h2('Por leer', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${porLeer.length}</span>`)}${lista(porLeer.map((x, i) => fila(x, i, '')).join(''))}` : ''}
    </div><div>
    ${Object.keys(porAnio).sort().reverse().map(a => `${h2(a === 'Antes' ? 'Leídos antes' : `Leídos en ${a}`, `<span style="font-size: 13px; color: #D3B36A">${porAnio[a].length}</span>`)}${lista(porAnio[a].map((x, i) => fila(x, i, x.fecha ? C.fechaMini(x.fecha) : '')).join(''))}`).join('')}
    ${!xs.length ? vacio('Tu biblioteca', 'Lo que estás leyendo, lo que quieres leer y lo que ya leíste.', botonChico('data-nuevo', 'Agregar un libro')) : ''}
    ${!metaLibros && xs.length ? nota('Si creas en Metas una meta que avance con “Libros leídos (Lecturas)”, aquí verás cómo vas.') : ''}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirLibro(null, re)));
  el.querySelectorAll('[data-libro]').forEach(b => b.addEventListener('click', () => abrirLibro(xs.find(x => x.id === b.dataset.libro), re)));
}
function abrirLibro(x, re) {
  abrirForm({
    titulo: x ? 'LIBRO' : 'NUEVO LIBRO', v: x ? { ...x } : { estado: 'leyendo' },
    campos: [
      { k: 'titulo', tipo: 'grande', ph: 'Título del libro', req: 'Escribe el título' },
      { k: 'texto', tipo: 'texto', label: 'Autor', ic: 'user', ph: 'Opcional' },
      { k: 'numero2', tipo: 'num', label: 'Páginas', ic: 'leer', ph: 'Opcional', si: st => st.estado !== 'por_leer' },
      { k: 'estado', tipo: 'chips', opciones: ESTADO_LIBRO },
      { k: 'numero', tipo: 'stepper', label: 'VAS EN LA PÁGINA', paso: 10, si: st => st.estado === 'leyendo', sub: '' },
      { k: 'fecha', tipo: 'fecha', label: 'Lo terminaste', si: st => st.estado === 'leido' },
    ],
    alGuardar: async st => {
      const fila = { titulo: st.titulo, texto: st.texto, estado: st.estado, numero: st.estado === 'leyendo' ? st.numero || 0 : st.numero, numero2: st.numero2, fecha: st.estado === 'leido' ? st.fecha || hoy() : null };
      if (st.estado === 'leyendo' && fila.numero2 && fila.numero >= fila.numero2) { fila.estado = 'leido'; fila.fecha = hoy(); }
      await C.guardar(x ? { id: x.id, ...fila } : { tipo: 'libro', ...fila }); re();
      return fila.estado === 'leido' && x?.estado !== 'leido' ? '¡Un libro más!' : x ? 'Libro guardado' : 'Libro agregado';
    },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar libro',
  });
}

// ===================== Estudios =====================
const ESTADO_CURSO = [['en_curso', 'En curso'], ['pausa', 'En pausa'], ['terminado', 'Terminado']];
export async function renderEstudios(el) {
  let xs;
  try { xs = await C.deTipo('curso'); } catch (e) { return err(el, 'Estudios', e); }
  const re = conScroll(() => renderEstudios(el));
  const h = hoy();
  const activos = xs.filter(x => x.estado !== 'terminado').sort((a, b) => (a.estado === 'pausa') - (b.estado === 'pausa'));
  const hechos = xs.filter(x => x.estado === 'terminado').sort((a, b) => (b.fecha2 || '').localeCompare(a.fecha2 || ''));
  const tarjeta = x => { const pct = (Number(x.numero) || 0) / 100; const dias = x.fecha ? Math.round((parseISO(x.fecha) - parseISO(h)) / 864e5) : null; return `<button data-curso="${x.id}" style="width: 100%; text-align: left; display: block; margin-top: 10px; padding: 16px 18px; ${CARD}; border-radius: 22px">
      <div style="display: flex; gap: 12px; align-items: center"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; background: rgba(140,154,85,0.2); color: #C6D08F; display: grid; place-items: center">${icon('estudio', 18)}</span>
        <div style="flex: 1; min-width: 0"><div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap"><span style="font-size: 16px">${esc(x.titulo)}</span>${x.estado === 'pausa' ? TAG('EN PAUSA') : ''}</div>${x.texto ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.texto)}</div>` : ''}</div><span style="font-size: 18px">${Math.round(pct * 100)}%</span></div>
      <div style="margin-top: 12px">${barrita(pct, x.estado === 'pausa' ? 'rgba(255,255,255,0.3)' : ACC)}</div>${dias !== null ? `<div style="margin-top: 6px; font-size: 11px; color: ${dias < 0 ? '#D3B36A' : 'rgba(255,255,255,0.5)'}">${dias < 0 ? `la meta era el ${C.fechaMedia(x.fecha)}` : `meta: ${C.fechaMedia(x.fecha)} · ${C.enDias(dias)}`}</div>` : ''}</button>`; };
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Estudios', { nuevo: 'Agregar curso' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">ESTUDIANDO</div><div style="margin-top: 14px; display: flex; align-items: baseline; gap: 10px"><span style="font-weight: 300; font-size: 64px; letter-spacing: -0.05em; line-height: 0.9">${activos.filter(x => x.estado === 'en_curso').length}</span><span style="font-size: 17px; color: rgba(255,255,255,0.75)">${activos.filter(x => x.estado === 'en_curso').length === 1 ? 'curso' : 'cursos'} en curso</span></div><div style="margin-top: 10px; font-size: 13px; color: rgba(255,255,255,0.6)">${hechos.length ? `${hechos.length} ${hechos.length === 1 ? 'terminado' : 'terminados'}` : 'Cursos, idiomas, certificaciones, la universidad…'}</div>`, { a: 'rgba(140,154,85,0.45)', b: 'rgba(201,162,74,0.3)' })}
    ${activos.map(tarjeta).join('') || vacio('¿Qué estás aprendiendo?', 'Agrega un curso y ve marcando tu avance.', botonChico('data-nuevo', 'Agregar un curso'))}
    </div><div>
    ${hechos.length ? `${h2('Terminados', `<span style="font-size: 13px; color: ${UP}">${hechos.length}</span>`)}${lista(hechos.map((x, i) => `<button data-curso="${x.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 28px; height: 28px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('check', 14, 2.2)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(x.titulo)}</div>${x.texto ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.texto)}</div>` : ''}</div><span style="font-size: 12px; color: rgba(255,255,255,0.5)">${x.fecha2 ? C.fechaConAnio(x.fecha2) : ''}</span></button>`).join(''))}` : ''}
    ${nota('Los cursos que terminas aparecen también en Logros.')}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirCurso(null, re)));
  el.querySelectorAll('[data-curso]').forEach(b => b.addEventListener('click', () => abrirCurso(xs.find(x => x.id === b.dataset.curso), re)));
}
function abrirCurso(x, re) {
  abrirForm({
    titulo: x ? 'CURSO' : 'NUEVO CURSO', v: x ? { ...x } : { estado: 'en_curso', numero: 0 },
    campos: [
      { k: 'titulo', tipo: 'grande', ph: 'Ej. Inglés B2', req: 'Ponle un nombre' },
      { k: 'texto', tipo: 'texto', label: 'Dónde', ic: 'estudio', ph: 'Plataforma, instituto…' },
      { k: 'fecha', tipo: 'fecha', label: 'Terminarlo antes de', ic: 'flag', si: st => st.estado !== 'terminado' },
      { k: 'estado', tipo: 'chips', opciones: ESTADO_CURSO },
      { k: 'numero', tipo: 'stepper', label: 'AVANCE (%)', paso: 5, max: 100, si: st => st.estado !== 'terminado' },
      { k: 'fecha2', tipo: 'fecha', label: 'Lo terminaste', si: st => st.estado === 'terminado' },
    ],
    alGuardar: async st => {
      let estado = st.estado; if (estado !== 'terminado' && Number(st.numero) >= 100) estado = 'terminado';
      const fila = { titulo: st.titulo, texto: st.texto, estado, numero: estado === 'terminado' ? 100 : Number(st.numero) || 0, fecha: st.fecha, fecha2: estado === 'terminado' ? st.fecha2 || hoy() : null };
      await C.guardar(x ? { id: x.id, ...fila } : { tipo: 'curso', ...fila }); re();
      return estado === 'terminado' && x?.estado !== 'terminado' ? '¡Curso terminado!' : x ? 'Curso guardado' : 'Curso agregado';
    },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar curso',
  });
}

// ===================== Logros =====================
// Se juntan solos (metas cumplidas, libros, cursos, viajes, rachas) y además puedes anotar los tuyos.
export async function todosLogros(h = hoy()) {
  const out = [];
  const xs = await C.todas().catch(() => []);
  for (const x of xs) {
    if (x.tipo === 'logro') out.push({ id: x.id, fecha: x.fecha || (x.creado_en || '').slice(0, 10), titulo: x.titulo, sub: x.texto || 'Logro', ic: 'trofeo', manual: x });
    if (x.tipo === 'libro' && x.estado === 'leido' && x.fecha) out.push({ fecha: x.fecha, titulo: `Leíste “${x.titulo}”`, sub: 'Lecturas', ic: 'leer', href: '#/lecturas' });
    if (x.tipo === 'curso' && x.estado === 'terminado' && x.fecha2) out.push({ fecha: x.fecha2, titulo: `Terminaste ${x.titulo}`, sub: 'Estudios', ic: 'estudio', href: '#/estudios' });
  }
  try {
    const MT = await import('../metas.js'); const ms = (await MT.todas()).filter(m => m.anio !== MT.LARGO && +m.anio <= +h.slice(0, 4)); const src = await MT.fuentes(ms);
    for (const m of ms) { const p = MT.progreso(m, src, h); if (p.cumplida) out.push({ fecha: +m.anio === +h.slice(0, 4) ? h : `${m.anio}-12-31`, titulo: m.titulo, sub: `Meta ${m.anio} cumplida`, ic: 'meta', href: '#/metas', sinFecha: true }); }
  } catch (e) { console.error(e); }
  try {
    const V = await import('../viajes.js');
    for (const v of await V.todos()) if (V.estadoDe(v, h) === 'hecho' && !V.soloPais(v) && v.inicio) out.push({ fecha: v.fin || v.inicio, titulo: `Viajaste a ${v.destino}`, sub: 'Viajes', ic: 'viaje', href: `#/viajes/${v.id}` });
  } catch (e) { console.error(e); }
  try {
    const HB = await import('../habitos.js'); const d = await HB.todo();
    for (const x of d.activos) { const r = HB.racha(d, x, h); if (r.n >= (r.unidad.startsWith('semana') ? 4 : 21)) out.push({ fecha: h, titulo: `${r.n} ${r.unidad} seguidos: ${x.nombre}`, sub: 'Tu mejor racha', ic: 'llama', href: '#/habitos', sinFecha: true }); }
  } catch (e) { console.error(e); }
  return out.sort((a, b) => b.fecha.localeCompare(a.fecha));
}
export async function renderLogros(el) {
  let xs;
  try { xs = await todosLogros(); } catch (e) { return err(el, 'Logros', e); }
  const re = conScroll(() => renderLogros(el));
  const h = hoy(), anio = h.slice(0, 4);
  const desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const nuevos = xs.filter(x => x.fecha >= desde && !x.sinFecha);
  const porAnio = {}; for (const x of xs) (porAnio[x.fecha.slice(0, 4)] ||= []).push(x);
  const fila = (x, i) => { const tag = x.manual ? `data-logro="${x.id}"` : `data-href="${x.href}"`; return `<button ${tag} style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 38px; height: 38px; flex: none; border-radius: 13px; background: rgba(201,162,74,0.16); color: #D3B36A; display: grid; place-items: center">${icon(x.ic, 17)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(x.titulo)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(x.sub)}</div></div><span style="font-size: 12px; color: rgba(255,255,255,0.5)">${x.sinFecha ? '' : C.fechaMini(x.fecha)}</span></button>`; };
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Logros', { nuevo: 'Anotar un logro' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">LOGROS ${anio}</div><div style="margin-top: 14px; display: flex; align-items: baseline; gap: 10px"><span style="font-weight: 300; font-size: 64px; letter-spacing: -0.05em; line-height: 0.9">${(porAnio[anio] || []).length}</span><span style="font-size: 17px; color: rgba(255,255,255,0.75)">este año</span></div><div style="margin-top: 10px; font-size: 13px; color: rgba(255,255,255,0.6)">${nuevos.length ? `${nuevos.length} ${nuevos.length === 1 ? 'nuevo' : 'nuevos'} en el último mes` : 'Todo lo que vas logrando, en un solo lugar'}</div>`)}
    ${nota('Se juntan solos: metas cumplidas, libros leídos, cursos terminados, viajes hechos y rachas largas de hábitos. También puedes anotar los tuyos (un ascenso, una carrera, algo que te costó).')}
    </div><div>
    ${xs.length ? Object.keys(porAnio).sort().reverse().map(a => `${h2(a, `<span style="font-size: 13px; color: #D3B36A">${porAnio[a].length}</span>`)}${lista(porAnio[a].map(fila).join(''))}`).join('') : vacio('Aún no hay logros', 'Cumple una meta, termina un libro o anota algo que lograste.', botonChico('data-nuevo', 'Anotar un logro'))}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-href]').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.href; }));
  const abrir = x => abrirForm({
    titulo: x ? 'LOGRO' : 'NUEVO LOGRO', v: x ? { ...x } : { fecha: h },
    campos: [{ k: 'titulo', tipo: 'grande', ph: '¿Qué lograste?', req: 'Escribe el logro' }, { k: 'texto', tipo: 'texto', label: 'Detalle', ic: 'note', ph: 'Opcional' }, { k: 'fecha', tipo: 'fecha', label: 'Cuándo' }],
    alGuardar: async st => { await C.guardar({ ...(x ? { id: x.id } : { tipo: 'logro' }), titulo: st.titulo, texto: st.texto, fecha: st.fecha || h }); re(); return x ? 'Logro guardado' : '¡Bien hecho!'; },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar logro',
  });
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrir(null)));
  el.querySelectorAll('[data-logro]').forEach(b => b.addEventListener('click', () => abrir(xs.find(x => x.id === b.dataset.logro)?.manual)));
}
