// Viajes: lista (próximo viaje, metas de viaje por año, cumplidos) y detalle (presupuesto, ahorro, itinerario, pendientes, recuerdos).
import * as V from '../viajes.js';
import * as F from '../finanzas.js';
import { esc, icon, hoy, toast, confirmar, openOverlay, parseISO, DIAS_LARGOS, weekday, diffDays } from '../util.js';
import { ACC, ORO, UP, ROJO, CARD, MONO, LINEA, h1, h2, volver, nota } from './estilo.js';
import { numero, fmtInput, encabezado, cerrarCon, abrirMeta as abrirAhorroFin, abrirMovimiento } from './fin-hojas.js';

const errorV = e => /relation|does not exist|schema cache/i.test(e?.message || '') ? 'Falta un paso en Supabase para los viajes' : 'No se pudo guardar';
const TAG = (t, c = 'rgba(255,255,255,0.6)') => `<span style="height: 24px; padding: 0 9px; flex: none; white-space: nowrap; border-radius: 12px; display: inline-flex; align-items: center; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; background: rgba(255,255,255,0.06); color: ${c}">${esc(t)}</span>`;
const fondo = (a, b) => `<div aria-hidden="true" style="position: absolute; z-index: -1; inset: 0; background: radial-gradient(120% 90% at 85% 10%, ${a}, transparent 60%), radial-gradient(90% 80% at 0% 100%, ${b}, transparent 60%)"></div>`;
const barrita = (pct, color, w = '140px', h = 4) => `<div style="width: ${w}; height: ${h}px; border-radius: ${h / 2}px; background: rgba(255,255,255,0.08)"><div style="width: ${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%; height: 100%; border-radius: ${h / 2}px; background: ${color}"></div></div>`;
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaMini = f => { const d = parseISO(f); return `${d.getDate()} ${MES3[d.getMonth()]}`; };
const boton = (attr, t, extra = '') => `<button ${attr} style="width: 100%; height: 52px; border-radius: 26px; background: ${ACC}; color: #10110C; font-size: 15px; font-weight: 600; ${extra}">${t}</button>`;
const botonSuave = (attr, t, ic = 'trash') => `<button ${attr} style="margin-top: 12px; width: 100%; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 13px; color: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; gap: 6px">${icon(ic, 14)}${t}</button>`;
const pestanas = {}; // pestaña abierta por viaje

export async function renderViajes(el, resto, refrescar) {
  if (resto[0] === 'mapa') return pantallaMapa(el);
  if (resto[0]) return detalle(el, resto[0], refrescar);
  return lista(el, refrescar);
}

const cargarMapa = () => import('../mapa-datos.js');
async function cargarAhorros() { try { return await F.metasAhorro(); } catch { return []; } }

// ===================== Lista =====================
async function lista(el) {
  const h = hoy();
  let vs, items, ahorros, MD;
  try { [vs, items, ahorros, MD] = await Promise.all([V.todos(), V.todosItems(), cargarAhorros(), cargarMapa().catch(() => null)]); }
  catch (e) { console.error(e); el.innerHTML = `<div class="screen">${h1('Viajes')}${nota(errorV(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  const re = () => lista(el);
  const itemsDe = v => items.filter(i => i.viaje_id === v.id);
  const prox = V.proximo(vs, h);
  const cabeza = `<div style="display: flex; align-items: center; gap: 12px">${volver('#/mas')}${h1('Viajes')}<button data-nuevo aria-label="Nuevo viaje" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('plus', 18, 2)}</button></div>`;

  let hero;
  if (prox) {
    const it = itemsDe(prox), c = V.cuenta(prox, h), pe = V.pendientes(it);
    const lbl = c?.tipo === 'en' ? 'ESTÁS DE VIAJE' : prox.estado === 'plan' ? 'PRÓXIMO VIAJE' : 'PRÓXIMA IDEA';
    const dato = c?.tipo === 'falta' ? [c.n, c.n === 1 ? 'día falta' : 'días faltan'] : c?.tipo === 'en' ? [`Día ${c.n}`, 'del viaje'] : ['—', 'sin fecha'];
    hero = `<a href="#/viajes/${prox.id}" class="vj-hero" style="display: block; color: #F2F2EE; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden; min-height: 250px; box-sizing: border-box">
      ${fondo('rgba(201,162,74,0.45)', 'rgba(110,123,79,0.55)')}
      <div style="${MONO}">${lbl}</div>
      <div style="margin-top: 50px; font-weight: 300; font-size: ${prox.destino.length > 11 ? 46 : 64}px; letter-spacing: -0.055em; line-height: 0.95; overflow-wrap: anywhere">${esc(prox.destino)}</div>
      <div style="margin-top: 10px; font-size: 14px; color: rgba(255,255,255,0.75)">${esc([V.rango(prox), V.duracionTxt(prox)].filter(Boolean).join(' · '))}</div>
      <div style="margin-top: 18px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px">
        <div><div style="font-size: 22px; letter-spacing: -0.02em">${dato[0]}</div><div style="font-size: 11px; color: rgba(255,255,255,0.6)">${dato[1]}</div></div>
        <div><div style="font-size: 22px; letter-spacing: -0.02em; color: #D3B36A">${Math.round(V.pctAhorro(prox, it, ahorros) * 100)}%</div><div style="font-size: 11px; color: rgba(255,255,255,0.6)">${V.ahorroDe(prox, ahorros) ? 'ahorrado' : 'pagado'}</div></div>
        <div><div style="font-size: 22px; letter-spacing: -0.02em">${pe.total ? `${pe.hechos}/${pe.total}` : '—'}</div><div style="font-size: 11px; color: rgba(255,255,255,0.6)">pendientes</div></div>
      </div>
    </a>`;
  } else {
    hero = `<section class="vj-hero" style="padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
      ${fondo('rgba(201,162,74,0.4)', 'rgba(110,123,79,0.5)')}
      <div style="${MONO}">TU PRÓXIMO VIAJE</div>
      <div style="margin-top: 40px; font-weight: 300; font-size: 48px; letter-spacing: -0.05em; line-height: 0.95">¿A dónde?</div>
      <p style="margin: 12px 0 0; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.75)">Anota los lugares que sueñas conocer como ideas, y cuando le pongas fechas arma el presupuesto, el itinerario y los pendientes.</p>
      ${boton('data-nuevo', 'Agregar mi primer viaje', 'margin-top: 18px')}
    </section>`;
  }

  // Por hacer, agrupados por año (meta de viaje), y las ideas sin año
  const vivos = vs.filter(v => V.estadoDe(v, h) !== 'hecho');
  const hechos = vs.filter(v => V.estadoDe(v, h) === 'hecho' && !V.soloPais(v));
  const filaViaje = (v, i) => {
    const plan = v.estado === 'plan', pct = V.avance(v, itemsDe(v), ahorros, h);
    return `<a href="#/viajes/${v.id}" style="display: flex; align-items: center; gap: 12px; padding: 14px 0; color: #F2F2EE; ${i ? LINEA : ''}"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; ${plan ? 'background: rgba(201,162,74,0.16); color: #D3B36A' : 'background: rgba(255,255,255,0.07)'}; display: grid; place-items: center">${icon('viaje', 18)}</span>
      <div style="flex: 1; min-width: 0"><div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><span style="font-size: 16px">${esc(v.destino)}</span>${plan ? TAG('EN PLAN', ORO) : TAG('IDEA')}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc([v.pais, V.rangoCorto(v)].filter(Boolean).join(' · '))}</div><div style="margin-top: 8px">${barrita(pct, plan ? ORO : 'rgba(255,255,255,0.3)')}</div></div>
      <span style="opacity: .5">${icon('next', 16)}</span></a>`;
  };
  const anios = [...new Set(vivos.map(V.anioDe).filter(Boolean))].sort();
  let porHacer = anios.map(a => {
    const xs = vivos.filter(v => V.anioDe(v) === a).sort((x, y) => (x.estado === 'plan' ? 0 : 1) - (y.estado === 'plan' ? 0 : 1) || (x.inicio || '9').localeCompare(y.inicio || '9'));
    const hY = hechos.filter(v => V.anioDe(v) === a).length;
    return `<div>${h2(`Metas de viaje ${a}`, `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${hY} de ${hY + xs.length}</span>`)}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${xs.map(filaViaje).join('')}</section></div>`;
  }).join('');
  const sinAnio = vivos.filter(v => !V.anioDe(v));
  if (sinAnio.length) porHacer += `<div>${h2('Ideas', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">sin fecha</span>`)}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${sinAnio.map(filaViaje).join('')}</section></div>`;

  const aniosH = [...new Set(hechos.map(v => V.anioDe(v) || 0))].sort((a, b) => b - a);
  const cumplidos = aniosH.map(a => {
    const xs = hechos.filter(v => (V.anioDe(v) || 0) === a).sort((x, y) => (y.inicio || '').localeCompare(x.inicio || ''));
    const tot = xs.length + vivos.filter(v => V.anioDe(v) === a).length;
    return `<div>${h2(a ? `${a} · cumplidos` : 'Viajes hechos', a ? `<span style="font-size: 13px; color: #D3B36A">${xs.length} de ${tot}</span>` : '')}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${xs.map((v, i) => `<a href="#/viajes/${v.id}" style="display: flex; align-items: center; gap: 12px; padding: 12px 0; color: #F2F2EE; ${i ? LINEA : ''}"><span style="width: 28px; height: 28px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('check', 14, 2.2)}</span><span style="flex: 1; min-width: 0; font-size: 15px">${esc(v.destino)}</span><span style="font-size: 12px; color: rgba(255,255,255,0.55); text-align: right">${esc([V.mesDe(v), V.duracionTxt(v)].filter(Boolean).join(' · '))}</span></a>`).join('')}</section></div>`;
  }).join('');
  const t = V.totales(vs, h);
  const stat = (l, v, s) => `<div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><div style="font-size: 11px; color: rgba(255,255,255,0.65)">${l}</div><div style="margin-top: 4px; font-size: 20px; color: #F2F2EE">${v}</div><div style="font-size: 10px; color: rgba(255,255,255,0.5)">${s}</div></div>`;
  let mapaCard = '';
  if (MD) {
    const mp = V.mapa(vs, MD.PAISES, h);
    mapaCard = `<a href="#/viajes/mapa" class="vj-mapa" style="margin-top: 12px; display: block; color: #F2F2EE; padding: 16px 16px 14px; ${CARD}">
      <div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 15px">Mi mapa</span><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${mp.visitados.size} ${mp.visitados.size === 1 ? 'país' : 'países'} · <span style="color: #D3B36A">${pctTxt(mp.pct)} del mundo</span> ›</span></div>
      <div style="margin-top: 10px">${svgMapa(MD, mp)}</div></a>`;
  }
  const stats = hechos.length ? `<div style="margin-top: 12px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px">${stat('Países', MD ? V.mapa(vs, MD.PAISES, h).visitados.size : t.paises, 'en total')}${stat('Ciudades', t.ciudades, 'en total')}${stat('Noches fuera', t.noches, `en ${t.anio}`)}</div>` : '';

  el.innerHTML = `<div class="screen vj">
    ${cabeza}
    <div class="vj-grid">
      <div class="vj-izq">${hero}${mapaCard}${stats}</div>
      <div class="vj-der">${porHacer}${cumplidos}</div>
    </div>
    ${vs.length ? nota('Toca un viaje para ver su presupuesto, el itinerario y los pendientes. Los viajes en plan pasan solos a cumplidos cuando termina la fecha.') : ''}
  </div>`;
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirViaje({ alGuardar: (v, nuevo) => { if (nuevo) location.hash = `#/viajes/${v.id}`; else re(); } })));
}

// ===================== Detalle =====================
async function detalle(el, id, refrescar) {
  const h = hoy();
  let v, items, ahorros, tasas;
  try { [v, items, ahorros, tasas] = await Promise.all([V.uno(id), V.itemsDe(id), cargarAhorros(), F.tasas().catch(() => ({}))]); }
  catch (e) { console.error(e); el.innerHTML = `<div class="screen">${h1('Viajes')}${nota(errorV(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  if (!v) { location.hash = '#/viajes'; return; }
  const re = async () => { const y = window.scrollY; await detalle(el, id, refrescar); window.scrollTo(0, y); };
  const tab = pestanas[id] || 'plan';
  const est = V.estadoDe(v, h), c = V.cuenta(v, h);
  const mon = v.moneda || 'COP';
  const $ = n => F.dinero(n, mon);
  const sup = [v.pais, est === 'hecho' ? 'VIAJE HECHO' : v.anio_meta ? `META DE VIAJE ${v.anio_meta}` : est === 'idea' ? 'IDEA' : 'EN PLAN'].filter(Boolean).join(' · ').toUpperCase();
  const cuando = c ? (c.tipo === 'falta' ? ` · faltan <span style="color: #D3B36A">${c.n} ${c.n === 1 ? 'día' : 'días'}</span>` : c.tipo === 'en' ? ` · <span style="color: #A9B677">estás de viaje, día ${c.n}</span>` : ` · ${c.txt}`) : '';

  // --- Presupuesto ---
  const p = V.presupuesto(v, items);
  const conv = mon !== 'COP' && p.total ? `<span style="font-size: 13px; color: #D3B36A">≈ ${F.cop(p.total * (F.tasaDe(tasas, mon) || 0))}</span>` : '';
  const seg = p.total ? `<div style="margin-top: 12px; display: flex; gap: 3px; height: 10px">${p.pagado ? `<span style="flex: ${p.pagado}; border-radius: 5px; background: ${UP}"></span>` : ''}${p.reservado ? `<span style="flex: ${p.reservado}; border-radius: 5px; background: ${ORO}"></span>` : ''}${p.porPagar ? `<span style="flex: ${p.porPagar}; border-radius: 5px; background: rgba(255,255,255,0.12)"></span>` : ''}</div>
      <div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12px; color: rgba(255,255,255,0.6)"><span>● <span style="color: ${UP}">Pagado ${$(p.pagado)}</span></span><span>● <span style="color: #D3B36A">Reservado ${$(p.reservado)}</span></span><span>Por pagar ${$(p.porPagar)}</span></div>` : '';
  const pasado = p.total && Number(v.presupuesto) && p.suma > Number(v.presupuesto) ? `<div style="margin-top: 8px; font-size: 12px; color: ${ROJO}">Los rubros suman ${$(p.suma)}, más de lo que presupuestaste.</div>` : '';
  const rubros = p.rubros.map((r, i) => `<button data-rubro="${r.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 36px; height: 36px; flex: none; border-radius: 13px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(V.icoRubro(r.titulo), 17)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(r.titulo)}</div>${r.estado === 'pagado' ? `<span style="font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: .06em; color: ${UP}">PAGADO</span>` : r.estado === 'reservado' ? `<span style="font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: .06em; color: #D3B36A">RESERVADO</span>` : ''}</div><span style="font-size: 15px">${$(r.monto)}</span></button>`).join('');
  const presupuestoHtml = `<div>${h2('Presupuesto', `<button data-rubro-nuevo style="font-size: 13px; color: #D3B36A">+ Gasto</button>`)}
    <section style="margin-top: 12px; padding: 20px 18px ${p.rubros.length ? 6 : 18}px; ${CARD}">
      ${p.total ? `<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px"><span style="font-weight: 300; font-size: 38px; letter-spacing: -0.04em">${$(p.total)}</span>${conv}</div>${seg}${pasado}`
        : `<div style="font-size: 15px">¿Cuánto vas a gastar?</div><div style="margin-top: 4px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Agrega los gastos: vuelos, hotel, comida, planes… y marca lo que ya pagaste o reservaste.</div>`}
      ${p.rubros.length ? `<div style="margin-top: 10px">${rubros}</div>` : `<button data-rubro-nuevo style="margin-top: 14px; height: 40px; padding: 0 16px; border-radius: 20px; background: rgba(255,255,255,0.07); font-size: 13px; display: inline-flex; align-items: center; gap: 6px">${icon('plus', 14, 2)}Agregar un gasto</button>`}
    </section>
    ${est !== 'hecho' ? ahorroHtml() : ''}</div>`;
  function ahorroHtml() {
    const a = V.ahorroDe(v, ahorros);
    if (!a) return `<button data-ahorro style="margin-top: 12px; width: 100%; text-align: left; padding: 14px 18px; ${CARD}; display: flex; align-items: center; gap: 12px"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; background: rgba(201,162,74,0.16); color: #D3B36A; display: grid; place-items: center">${icon('escudo', 18)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">Ahorrar para este viaje</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">Crea una meta de ahorro en Finanzas, conectada</div></div><span style="opacity: .5">${icon('next', 16)}</span></button>`;
    const pct = Number(a.objetivo) ? Number(a.ahorrado) / Number(a.objetivo) : 0;
    const d = n => F.dinero(n, a.moneda);
    return `<button data-ahorro style="margin-top: 12px; width: 100%; text-align: left; padding: 14px 18px; ${CARD}; display: flex; align-items: center; gap: 12px"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; background: rgba(201,162,74,0.16); color: #D3B36A; display: grid; place-items: center">${icon('escudo', 18)}</span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">Ahorro para el viaje</div><div style="margin-top: 6px">${barrita(pct, pct >= 1 ? UP : '#CDD17E', '100%', 5)}</div></div><span style="font-size: 14px; white-space: nowrap">${d(a.ahorrado)} <span style="color: rgba(255,255,255,0.5)">/ ${Number(a.objetivo).toLocaleString('es-CO')}</span></span></button>`;
  }

  // --- Itinerario ---
  const ds = V.dias(items);
  const numDia = (d, i) => v.inicio && d.fecha ? diffDays(d.fecha, v.inicio) + 1 : i + 1;
  const itinerarioHtml = `<div>${h2('Itinerario', `<button data-dia-nuevo style="font-size: 13px; color: #D3B36A">+ Día</button>`)}
    <section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${ds.length ? ds.map((d, i) => `<button data-dia="${d.id}" style="width: 100%; text-align: left; display: flex; gap: 14px; padding: 13px 0; ${i ? LINEA : ''}"><div style="width: 46px; flex: none"><div style="font-weight: 300; font-size: 24px; letter-spacing: -0.03em">${numDia(d, i)}</div>${d.fecha ? `<div style="font-family: 'Geist Mono', monospace; font-size: 9px; color: rgba(255,255,255,0.5)">${DIAS_LARGOS[weekday(d.fecha)].slice(0, 3).toUpperCase()} ${parseISO(d.fecha).getDate()}</div>` : ''}</div><div style="min-width: 0"><div style="font-size: 15px">${esc(d.titulo)}</div>${d.detalle ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(d.detalle)}</div>` : ''}</div></button>`).join('')
      : `<div style="padding: 16px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Arma el viaje día por día: a dónde vas, qué reservaste, a qué hora sale el tren.</div>`}</section></div>`;

  // --- Pendientes ---
  const pe = V.pendientes(items);
  const tagPend = x => {
    if (!x.hecho && x.fecha) return x.fecha < h ? TAG(`VENCIÓ ${fechaMini(x.fecha).toUpperCase()}`, ROJO) : TAG(`VENCE PLAZO ${fechaMini(x.fecha).toUpperCase()}`, '#D3B36A');
    return x.detalle ? TAG(x.detalle.toUpperCase()) : '';
  };
  const SUG = ['Pasaporte vigente', 'Comprar vuelos', 'Reservar hotel', 'Seguro de viaje'].filter(s => !pe.lista.some(x => x.titulo.toLowerCase() === s.toLowerCase()));
  const pendientesHtml = `<div>${h2('Pendientes', `<span style="display: flex; gap: 14px; align-items: baseline">${pe.total ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${pe.hechos} de ${pe.total}</span>` : ''}<button data-pend-nuevo style="font-size: 13px; color: #D3B36A">+ Pendiente</button></span>`)}
    <section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${pe.lista.map((x, i) => `<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; ${i ? LINEA : ''}"><button data-check="${x.id}" aria-label="${x.hecho ? 'Desmarcar' : 'Marcar hecho'}" style="width: 24px; height: 24px; flex: none; border-radius: 8px; ${x.hecho ? `background: ${ACC}; color: #0A0A08` : 'border: 1.5px solid rgba(255,255,255,0.35)'}; display: grid; place-items: center">${x.hecho ? icon('check', 14, 2.4) : ''}</button><button data-pend="${x.id}" style="flex: 1; min-width: 0; text-align: left; display: flex; align-items: center; gap: 10px"><span style="flex: 1; min-width: 0; font-size: 15px; ${x.hecho ? 'color: rgba(255,255,255,0.5); text-decoration: line-through' : ''}">${esc(x.titulo)}</span>${tagPend(x)}</button></div>`).join('')}
      ${SUG.length && pe.total < 3 ? `<div style="padding: 12px 0 14px; ${pe.total ? LINEA : ''}"><div style="${MONO}">IDEAS RÁPIDAS</div><div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px">${SUG.map(s => `<button data-sug="${esc(s)}" style="height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(255,255,255,0.06); font-size: 13px; display: inline-flex; align-items: center; gap: 5px">${icon('plus', 12, 2)}${esc(s)}</button>`).join('')}</div></div>` : ''}
    </section></div>`;

  // --- Recuerdos (del Journal) ---
  let recuerdosHtml = '';
  if (tab === 'recuerdos') {
    let xs = [];
    try {
      const J = await import('../journal.js');
      const dest = v.destino.toLowerCase();
      xs = (await J.todas()).filter(e => {
        const f = J.fechaDe(e);
        const enFechas = v.inicio && f >= v.inicio && f <= (v.fin || v.inicio);
        const etiqueta = (e.etiquetas || []).some(t => t.toLowerCase() === dest);
        const menciona = (e.etiquetas || []).includes('Viajes') && (e.texto || '').toLowerCase().includes(dest);
        return enFechas || etiqueta || menciona;
      });
      xs.sort((a, b) => b.creado_en.localeCompare(a.creado_en));
    } catch (e) { console.error(e); }
    recuerdosHtml = `<div>${h2('Recuerdos', `<a href="#/journal/nueva" style="font-size: 13px; color: #D3B36A">+ Escribir</a>`)}
      ${xs.length ? xs.map((e, i) => `<a href="#/journal/${e.id}" style="display: block; color: #F2F2EE; margin-top: ${i ? 10 : 12}px; padding: 18px; ${CARD}; border-radius: 24px"><div style="${MONO}">${esc(new Date(e.creado_en).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').toUpperCase())}</div><div style="margin-top: 8px; font-size: 15px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden">${esc(e.texto)}</div></a>`).join('')
        : `<section style="margin-top: 12px; padding: 20px; ${CARD}"><div style="font-size: 15px">${est === 'hecho' ? '¿Qué te quedó de este viaje?' : 'Aquí aparecerá lo que escribas durante el viaje'}</div><div style="margin-top: 6px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Las entradas del Journal escritas entre ${v.inicio ? 'las fechas del viaje' : 'las fechas del viaje (cuando las pongas)'}, o con la etiqueta "${esc(v.destino)}", se guardan aquí solas.</div><a href="#/journal/nueva" style="margin-top: 14px; height: 40px; padding: 0 16px; border-radius: 20px; background: rgba(255,255,255,0.07); font-size: 13px; color: #F2F2EE; display: inline-flex; align-items: center; gap: 6px">${icon('journal', 14)}Escribir un recuerdo</a></section>`}</div>`;
  }

  const TABS = [['plan', 'Plan'], ['presupuesto', 'Presupuesto'], ['pendientes', 'Pendientes'], ['recuerdos', 'Recuerdos']];
  const cuerpo = tab === 'plan' ? `<div class="vj-det"><div class="vj-col">${presupuestoHtml}</div><div class="vj-col">${itinerarioHtml}${pendientesHtml}</div></div>`
    : tab === 'presupuesto' ? presupuestoHtml : tab === 'pendientes' ? pendientesHtml : recuerdosHtml;

  el.innerHTML = `<div class="screen vj vj-d">
    <div aria-hidden="true" style="position: absolute; z-index: -1; left: -120px; top: -140px; width: 460px; height: 420px; border-radius: 50%; background: ${ORO}; opacity: 0.22; filter: blur(110px); pointer-events: none"></div>
    <div style="display: flex; justify-content: space-between; align-items: center">${volver('#/viajes')}<button data-editar style="font-size: 14px; color: #D3B36A">Editar</button></div>
    <div style="margin-top: 40px; ${MONO}">${esc(sup)}</div>
    <h1 style="margin: 8px 0 0; font-weight: 300; font-size: ${v.destino.length > 10 ? 52 : 76}px; letter-spacing: -0.06em; line-height: 0.95; overflow-wrap: anywhere">${esc(v.destino)}</h1>
    <div style="margin-top: 12px; font-size: 15px; color: rgba(255,255,255,0.75)">${esc(V.rango(v))}${cuando}</div>
    ${est === 'idea' && !v.inicio ? `<button data-editar style="margin-top: 14px; height: 40px; padding: 0 16px; border-radius: 20px; background: rgba(201,162,74,0.16); color: #D3B36A; font-size: 13px; display: inline-flex; align-items: center; gap: 6px">${icon('cal', 14)}Ponerle fechas y pasarlo a plan</button>` : ''}
    <div style="margin-top: 18px; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none">${TABS.map(([k, n]) => `<button data-tab="${k}" style="height: 32px; padding: 0 14px; flex: none; white-space: nowrap; border-radius: 16px; display: inline-flex; align-items: center; font-size: 13px; ${k === tab ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); border: 1px solid transparent; color: rgba(255,255,255,0.75)'}">${n}</button>`).join('')}</div>
    ${cuerpo}
    ${tab === 'plan' || tab === 'presupuesto' ? nota(`Los montos van en ${mon === 'EUR' ? 'euros' : mon === 'USD' ? 'dólares' : 'pesos'}. Cuando pagues algo, tócalo y anótalo también en Finanzas con un toque.`) : ''}
  </div>`;

  // --- eventos ---
  const sigOrden = () => items.reduce((m, i) => Math.max(m, i.orden || 0), 0) + 1;
  el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { pestanas[id] = b.dataset.tab; re(); }));
  el.querySelectorAll('[data-editar]').forEach(b => b.addEventListener('click', () => abrirViaje({ v, alGuardar: (_, __, borrado) => { if (borrado) location.hash = '#/viajes'; else re(); } })));
  el.querySelectorAll('[data-rubro-nuevo]').forEach(b => b.addEventListener('click', () => abrirRubro({ v, orden: sigOrden(), alGuardar: re })));
  el.querySelectorAll('[data-rubro]').forEach(b => b.addEventListener('click', () => abrirRubro({ v, it: items.find(x => x.id === b.dataset.rubro), alGuardar: re })));
  el.querySelector('[data-ahorro]')?.addEventListener('click', () => {
    const a = V.ahorroDe(v, ahorros);
    if (a) abrirAhorroFin({ meta: a, alGuardar: re });
    else abrirAhorroNuevo({ v, total: p.total, ahorros, alGuardar: re });
  });
  el.querySelectorAll('[data-dia-nuevo]').forEach(b => b.addEventListener('click', () => abrirDia({ v, fecha: V.siguienteFecha(v, items), orden: sigOrden(), alGuardar: re })));
  el.querySelectorAll('[data-dia]').forEach(b => b.addEventListener('click', () => abrirDia({ v, it: items.find(x => x.id === b.dataset.dia), alGuardar: re })));
  el.querySelectorAll('[data-pend-nuevo]').forEach(b => b.addEventListener('click', () => abrirPendiente({ v, orden: sigOrden(), alGuardar: re })));
  el.querySelectorAll('[data-pend]').forEach(b => b.addEventListener('click', () => abrirPendiente({ v, it: items.find(x => x.id === b.dataset.pend), alGuardar: re })));
  el.querySelectorAll('[data-check]').forEach(b => b.addEventListener('click', async () => {
    const x = items.find(i => i.id === b.dataset.check);
    try { await V.guardarItem({ id: x.id, hecho: !x.hecho }); if (!x.hecho && pe.hechos + 1 === pe.total) toast('¡Todo listo para el viaje!'); re(); } catch (e) { console.error(e); toast(errorV(e)); }
  }));
  el.querySelectorAll('[data-sug]').forEach(b => b.addEventListener('click', async () => {
    try { await V.guardarItem({ viaje_id: v.id, tipo: 'pendiente', titulo: b.dataset.sug, hecho: false, orden: sigOrden(), detalle: /pasaporte|seguro/i.test(b.dataset.sug) ? 'Documentos' : 'Reservas' }); re(); } catch (e) { console.error(e); toast(errorV(e)); }
  }));
}

// ===================== Hojas =====================
function abrirViaje({ v = null, pre = {}, alGuardar }) {
  const esteAnio = +hoy().slice(0, 4);
  const st = { destino: v?.destino || pre.destino || '', pais: v?.pais || pre.pais || '', estado: v?.estado || 'idea', inicio: v?.inicio || '', fin: v?.fin || '', anio_meta: v?.anio_meta || '', presupuesto: v?.presupuesto ?? '', moneda: v?.moneda || 'COP' };
  const html = () => `${encabezado(v ? 'EDITAR VIAJE' : 'NUEVO VIAJE', v ? 'Guardar' : 'Crear')}
    <input name="destino" value="${esc(st.destino)}" placeholder="¿A dónde? Ej. Madrid" ${v ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: 32px; letter-spacing: -0.04em; color: #F2F2EE; outline: none">
    <div class="seg mt16">${V.ESTADOS.map(([k, n]) => `<button type="button" data-estado="${k}" class="${st.estado === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="group mt16">
      <div class="field">${icon('inicio')}<label class="lbl">País</label><input name="pais" value="${esc(st.pais)}" placeholder="España" autocomplete="off" style="text-align:right"></div>
      <div class="field">${icon('cal')}<label class="lbl">Sales</label><input type="date" name="inicio" value="${st.inicio}"></div>
      <div class="field">${icon('cal')}<label class="lbl">Regresas</label><input type="date" name="fin" value="${st.fin}"></div>
      <div class="field">${icon('meta')}<label class="lbl">Meta de viaje</label><select name="anio_meta"><option value="">Sin año</option>${[esteAnio, esteAnio + 1, esteAnio + 2, esteAnio + 3].map(a => `<option value="${a}" ${Number(st.anio_meta) === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
    </div>
    <div class="group mt16">
      <div class="field">${icon('finanzas')}<label class="lbl">Moneda</label><select name="moneda">${V.MONEDAS.map(m => `<option value="${m}" ${st.moneda === m ? 'selected' : ''}>${{ COP: 'Pesos (COP)', USD: 'Dólares (USD)', EUR: 'Euros (EUR)' }[m]}</option>`).join('')}</select></div>
      <div class="field">${icon('flag')}<label class="lbl">Presupuesto total</label><input name="presupuesto" inputmode="decimal" value="${fmtInput(st.presupuesto)}" placeholder="Opcional" style="text-align:right"></div>
    </div>
    <div style="margin: 8px 4px 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5)">${st.estado === 'idea' ? 'Una idea es un lugar que quieres conocer algún día. Cuando le pongas fechas, pásalo a "En plan".' : st.estado === 'plan' ? 'Si no pones presupuesto total, se usa la suma de los gastos que agregues.' : 'Los viajes hechos suman a tus países, ciudades y noches fuera.'}</div>
    ${boton('data-ok2', v ? 'Guardar cambios' : 'Crear viaje', 'margin-top: 20px; height: 56px; border-radius: 28px; font-size: 16px')}
    ${v ? botonSuave('data-borrar', 'Borrar viaje') : ''}`;
  const { el, close } = openOverlay(html());
  const sh = el.querySelector('.sheet');
  const q = n => sh.querySelector(`[name=${n}]`);
  const leer = () => { for (const k of ['destino', 'pais', 'inicio', 'fin', 'anio_meta', 'moneda', 'presupuesto']) st[k] = q(k).value.trim(); };
  const pintar = () => { leer(); const y = sh.scrollTop; sh.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); sh.scrollTop = y; enlazar(); };
  const guardar = async () => {
    leer();
    if (!st.destino) { toast('Escribe a dónde vas'); q('destino').focus(); return; }
    if (st.inicio && st.fin && st.fin < st.inicio) return toast('La fecha de regreso es antes de la salida');
    let estado = st.estado;
    if (estado === 'idea' && st.inicio) estado = 'plan'; // con fechas ya es un plan
    const fila = { destino: st.destino, pais: st.pais || null, estado, inicio: st.inicio || null, fin: st.fin || st.inicio || null, anio_meta: st.anio_meta ? Number(st.anio_meta) : (st.inicio ? Number(st.inicio.slice(0, 4)) : null), presupuesto: numero(st.presupuesto) || null, moneda: st.moneda };
    try { const r = await V.guardar(v ? { id: v.id, ...fila } : fila); close(); toast(v ? 'Viaje guardado' : estado === 'idea' ? 'Idea guardada' : 'Viaje creado'); alGuardar?.(r || { ...v, ...fila }, !v); }
    catch (e) { console.error(e); toast(errorV(e)); }
  };
  function enlazar() {
    cerrarCon(sh, close, guardar);
    sh.querySelector('[data-ok2]').addEventListener('click', guardar);
    sh.querySelectorAll('[data-estado]').forEach(b => b.addEventListener('click', () => { leer(); st.estado = b.dataset.estado; pintar(); }));
    sh.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!await confirmar(`¿Borrar el viaje a ${v.destino}? Se borran también su presupuesto, itinerario y pendientes.`, 'Borrar')) return;
      try { await V.borrar(v.id); close(); toast('Viaje borrado'); alGuardar?.(v, false, true); } catch (e) { console.error(e); toast(errorV(e)); }
    });
  }
  enlazar();
}

function abrirRubro({ v, it = null, orden = 0, alGuardar }) {
  const mon = v.moneda || 'COP';
  let estado = it?.estado || '';
  const html = () => `${encabezado(it ? 'GASTO DEL VIAJE' : 'NUEVO GASTO')}
    <input name="titulo" value="${esc(it?.titulo || '')}" placeholder="Vuelos, hotel, comida…" ${it ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: 28px; letter-spacing: -0.03em; color: #F2F2EE; outline: none">
    <div class="group mt16"><div class="field">${icon('finanzas')}<label class="lbl">Cuánto (${mon})</label><input name="monto" inputmode="decimal" value="${fmtInput(it?.monto ?? '')}" placeholder="0" style="text-align:right"></div></div>
    <div class="seg mt16">${[['', 'Por pagar'], ['reservado', 'Reservado'], ['pagado', 'Pagado']].map(([k, n]) => `<button type="button" data-est="${k}" class="${estado === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${boton('data-ok2', it ? 'Guardar' : 'Agregar gasto', 'margin-top: 20px')}
    ${it && it.estado === 'pagado' ? botonSuave('data-fin', 'Anotar este pago en Finanzas', 'finanzas') : ''}
    ${it ? botonSuave('data-borrar', 'Borrar gasto') : ''}`;
  const { el, close } = openOverlay(html());
  const sh = el.querySelector('.sheet');
  const guardar = async () => {
    const titulo = sh.querySelector('[name=titulo]').value.trim(), monto = numero(sh.querySelector('[name=monto]').value);
    if (!titulo) return toast('Ponle un nombre al gasto');
    const fila = { titulo, monto: monto || 0, estado: estado || null };
    try {
      await V.guardarItem(it ? { id: it.id, ...fila } : { viaje_id: v.id, tipo: 'presupuesto', orden, hecho: false, ...fila });
      close(); alGuardar?.();
      if (estado === 'pagado' && it?.estado !== 'pagado' && monto > 0) {
        if (await confirmar('¿Lo anotas también como gasto en Finanzas?', 'Anotar')) abrirMovimiento({ prefill: { monto, moneda: mon, descripcion: `${v.destino} · ${titulo}`, categoria: 'Viajes' }, alGuardar });
      } else toast(it ? 'Gasto guardado' : 'Gasto agregado');
    } catch (e) { console.error(e); toast(errorV(e)); }
  };
  const enlazar = () => {
    cerrarCon(sh, close, guardar);
    sh.querySelector('[data-ok2]').addEventListener('click', guardar);
    sh.querySelectorAll('[data-est]').forEach(b => b.addEventListener('click', () => { estado = b.dataset.est; sh.querySelectorAll('[data-est]').forEach(x => x.classList.toggle('on', x === b)); }));
    sh.querySelector('[data-fin]')?.addEventListener('click', () => { close(); abrirMovimiento({ prefill: { monto: Number(it.monto), moneda: mon, descripcion: `${v.destino} · ${it.titulo}`, categoria: 'Viajes' }, alGuardar }); });
    sh.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!await confirmar(`¿Borrar "${it.titulo}"?`, 'Borrar')) return;
      try { await V.borrarItem(it.id); close(); toast('Gasto borrado'); alGuardar?.(); } catch (e) { console.error(e); toast(errorV(e)); }
    });
  };
  enlazar();
}

function abrirDia({ v, it = null, fecha = '', orden = 0, alGuardar }) {
  const { el, close } = openOverlay(`${encabezado(it ? 'DÍA DEL VIAJE' : 'NUEVO DÍA')}
    <input name="titulo" value="${esc(it?.titulo || '')}" placeholder="Ej. Museo del Prado y El Retiro" ${it ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: 26px; letter-spacing: -0.03em; color: #F2F2EE; outline: none">
    <div class="group mt16">
      <div class="field">${icon('cal')}<label class="lbl">Fecha</label><input type="date" name="fecha" value="${it?.fecha || fecha || ''}"></div>
      <div class="field">${icon('note')}<label class="lbl">Detalle</label><input name="detalle" value="${esc(it?.detalle || '')}" placeholder="Entradas a las 10:00" autocomplete="off" style="text-align:right"></div>
    </div>
    ${boton('data-ok2', it ? 'Guardar' : 'Agregar día', 'margin-top: 20px')}
    ${it ? botonSuave('data-borrar', 'Borrar día') : ''}`);
  const sh = el.querySelector('.sheet');
  const guardar = async () => {
    const titulo = sh.querySelector('[name=titulo]').value.trim();
    if (!titulo) return toast('¿Qué harás ese día?');
    const f = sh.querySelector('[name=fecha]').value || null;
    if (f && v.inicio && v.fin && (f < v.inicio || f > v.fin) && !await confirmar('Esa fecha queda fuera del viaje. ¿Guardarla igual?', 'Guardar')) return;
    const fila = { titulo, fecha: f, detalle: sh.querySelector('[name=detalle]').value.trim() || null };
    try { await V.guardarItem(it ? { id: it.id, ...fila } : { viaje_id: v.id, tipo: 'dia', orden, hecho: false, ...fila }); close(); toast(it ? 'Día guardado' : 'Día agregado'); alGuardar?.(); }
    catch (e) { console.error(e); toast(errorV(e)); }
  };
  cerrarCon(sh, close, guardar);
  sh.querySelector('[data-ok2]').addEventListener('click', guardar);
  sh.querySelector('[data-borrar]')?.addEventListener('click', async () => {
    if (!await confirmar(`¿Borrar "${it.titulo}" del itinerario?`, 'Borrar')) return;
    try { await V.borrarItem(it.id); close(); toast('Día borrado'); alGuardar?.(); } catch (e) { console.error(e); toast(errorV(e)); }
  });
}

const CATS_PEND = ['Documentos', 'Reservas', 'Compras', 'Salud', 'Maleta'];
function abrirPendiente({ v, it = null, orden = 0, alGuardar }) {
  let cat = it?.detalle || '';
  const { el, close } = openOverlay(`${encabezado(it ? 'PENDIENTE' : 'NUEVO PENDIENTE')}
    <input name="titulo" value="${esc(it?.titulo || '')}" placeholder="Ej. Seguro de viaje" ${it ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: 26px; letter-spacing: -0.03em; color: #F2F2EE; outline: none">
    <div style="margin-top: 14px; display: flex; flex-wrap: wrap; gap: 6px">${CATS_PEND.map(c => `<button type="button" data-cat="${c}" style="height: 34px; padding: 0 12px; border-radius: 17px; font-size: 13px; ${cat === c ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); border: 1px solid transparent'}">${c}</button>`).join('')}</div>
    <div class="group mt16"><div class="field">${icon('clock')}<label class="lbl">Hacerlo antes de</label><input type="date" name="fecha" value="${it?.fecha || ''}"></div></div>
    <div style="margin: 8px 4px 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5)">Con fecha, te avisa aquí cuando se acerca el plazo.</div>
    ${boton('data-ok2', it ? 'Guardar' : 'Agregar pendiente', 'margin-top: 20px')}
    ${it ? botonSuave('data-borrar', 'Borrar pendiente') : ''}`);
  const sh = el.querySelector('.sheet');
  sh.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => {
    cat = cat === b.dataset.cat ? '' : b.dataset.cat;
    sh.querySelectorAll('[data-cat]').forEach(x => { const on = x.dataset.cat === cat; x.style.background = on ? 'rgba(140,154,85,0.3)' : 'rgba(255,255,255,0.06)'; x.style.borderColor = on ? ACC : 'transparent'; });
  }));
  const guardar = async () => {
    const titulo = sh.querySelector('[name=titulo]').value.trim();
    if (!titulo) return toast('Escribe el pendiente');
    const fila = { titulo, detalle: cat || null, fecha: sh.querySelector('[name=fecha]').value || null };
    try { await V.guardarItem(it ? { id: it.id, ...fila } : { viaje_id: v.id, tipo: 'pendiente', orden, hecho: false, ...fila }); close(); toast(it ? 'Pendiente guardado' : 'Pendiente agregado'); alGuardar?.(); }
    catch (e) { console.error(e); toast(errorV(e)); }
  };
  cerrarCon(sh, close, guardar);
  sh.querySelector('[data-ok2]').addEventListener('click', guardar);
  sh.querySelector('[data-borrar]')?.addEventListener('click', async () => {
    if (!await confirmar(`¿Borrar "${it.titulo}"?`, 'Borrar')) return;
    try { await V.borrarItem(it.id); close(); toast('Pendiente borrado'); alGuardar?.(); } catch (e) { console.error(e); toast(errorV(e)); }
  });
}

// Meta de ahorro conectada: crear una nueva o conectar una que ya existe en Finanzas
function abrirAhorroNuevo({ v, total, ahorros, alGuardar }) {
  const libres = (ahorros || []).filter(a => !a.viaje_id);
  const mon = v.moneda || 'COP';
  let usar = '';
  const { el, close } = openOverlay(`${encabezado('AHORRO PARA EL VIAJE', 'Crear')}
    <div style="margin-top: 18px; font-weight: 300; font-size: 26px; letter-spacing: -0.03em">${esc(v.destino)}${v.anio_meta ? ' ' + v.anio_meta : ''}</div>
    ${libres.length ? `<div class="group mt16"><div class="field">${icon('escudo')}<label class="lbl">Meta</label><select name="usar"><option value="">Crear una nueva</option>${libres.map(a => `<option value="${a.id}">Usar "${esc(a.nombre)}"</option>`).join('')}</select></div></div>` : ''}
    <div class="group mt16" data-nueva-g>
      <div class="field">${icon('flag')}<label class="lbl">Meta (${mon})</label><input name="objetivo" inputmode="decimal" value="${fmtInput(total || '')}" placeholder="0" style="text-align:right"></div>
      <div class="field">${icon('efectivo')}<label class="lbl">Ya tienes</label><input name="ahorrado" inputmode="decimal" placeholder="0" style="text-align:right"></div>
    </div>
    <div style="margin: 8px 4px 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5)">Queda en Finanzas, en tus metas de ahorro, y desde ahí le vas abonando. Aquí verás cuánto llevas.</div>
    ${boton('data-ok2', 'Listo', 'margin-top: 20px')}`);
  const sh = el.querySelector('.sheet');
  sh.querySelector('[name=usar]')?.addEventListener('change', e => { usar = e.target.value; sh.querySelector('[data-nueva-g]').style.display = usar ? 'none' : ''; });
  const guardar = async () => {
    try {
      if (usar) await F.guardarMeta({ id: usar, viaje_id: v.id });
      else {
        const objetivo = numero(sh.querySelector('[name=objetivo]').value);
        if (!(objetivo > 0)) return toast('Escribe cuánto quieres ahorrar');
        await F.guardarMeta({ nombre: `${v.destino}${v.anio_meta ? ' ' + v.anio_meta : ''}`, moneda: mon, objetivo, ahorrado: numero(sh.querySelector('[name=ahorrado]').value), fecha_meta: v.inicio || null, viaje_id: v.id });
      }
      close(); toast('Ahorro conectado'); alGuardar?.();
    } catch (e) { console.error(e); toast(errorV(e)); }
  };
  cerrarCon(sh, close, guardar);
  sh.querySelector('[data-ok2]').addEventListener('click', guardar);
}

// ===================== Mi mapa =====================
const pctTxt = p => { const x = p * 100; return (x > 0 && x < 1 ? x.toFixed(1).replace('.', ',') : Math.round(x)) + '%'; };
const COLOR_CASA = '#E2DD8E', COLOR_VISITADO = '#A9B677', COLOR_PLAN = 'rgba(201,162,74,0.75)', COLOR_TIERRA = '#2A2A25';
function svgMapa(MD, mp, { interactivo = false } = {}) {
  const color = c => c === mp.casa ? COLOR_CASA : mp.visitados.has(c) ? COLOR_VISITADO : mp.planes.has(c) ? COLOR_PLAN : COLOR_TIERRA;
  const formas = MD.PAISES.map(p => p[3] ? `<path d="${p[3]}" fill="${color(p[0])}" ${interactivo ? `data-pais="${p[0]}"` : ''} stroke="#0B0B09" stroke-width="0.5" vector-effect="non-scaling-stroke"/>` : '').join('');
  // Los países pequeños (islas) se ven como un punto; los grises solo en el mapa grande
  const puntos = MD.PAISES.filter(p => p[6] && (interactivo || color(p[0]) !== COLOR_TIERRA)).map(p => `<circle cx="${p[4]}" cy="${p[5]}" r="${interactivo ? 3 : 4}" fill="${color(p[0]) === COLOR_TIERRA ? '#3A3A33' : color(p[0])}" ${interactivo ? `data-pais="${p[0]}"` : ''}/>`).join('');
  return `<svg class="px-mapa" viewBox="0 0 ${MD.ANCHO} ${MD.ALTO}" width="100%" style="display: block; aspect-ratio: 2 / 1" aria-label="Mapa de los países donde has estado" role="img">${formas}${puntos}</svg>`;
}

async function pantallaMapa(el) {
  const h = hoy();
  let vs, MD;
  try { [vs, MD] = await Promise.all([V.todos(), cargarMapa()]); }
  catch (e) { console.error(e); el.innerHTML = `<div class="screen">${h1('Mi mapa')}${nota(errorV(e) + '. Escríbeme y lo revisamos.')}</div>`; return; }
  const re = async () => { const y = window.scrollY; await pantallaMapa(el); window.scrollTo(0, y); };
  const mp = V.mapa(vs, MD.PAISES, h);
  const nombre = c => mp.info[c]?.[1] || c;
  const filaPais = (c, i, sub) => `<button data-pais-fila="${c}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="font-size: 24px; line-height: 1; width: 30px; text-align: center">${V.bandera(c)}</span><span style="flex: 1; min-width: 0; font-size: 15px">${esc(nombre(c))}</span><span style="font-size: 12px; color: rgba(255,255,255,0.55); text-align: right">${esc(sub)}</span></button>`;
  const subVis = c => { const xs = mp.visitados.get(c).filter(v => !V.soloPais(v)); return xs.length ? xs.map(v => v.destino).filter(d => V.codigoDe(d, MD.PAISES) !== c).slice(0, 2).join(', ') || `${xs.length} ${xs.length === 1 ? 'viaje' : 'viajes'}` : 'marcado'; };
  const visitados = [...mp.visitados.keys()].filter(c => c !== mp.casa).sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'));
  const viajesEn = c => (mp.visitados.get(c) || []).filter(v => !V.soloPais(v));
  const casaHtml = mp.casa ? `<button data-pais-fila="${mp.casa}" style="margin-top: 18px; width: 100%; text-align: left; padding: 16px 18px; border-radius: 26px; background: linear-gradient(160deg, rgba(226,221,142,0.16), rgba(226,221,142,0.03)); border: 1px solid rgba(226,221,142,0.3); display: flex; align-items: center; gap: 14px">
      <span style="font-size: 34px; line-height: 1">${V.bandera(mp.casa)}</span>
      <div style="flex: 1; min-width: 0"><div style="${MONO}; color: ${COLOR_CASA}">VIVES EN</div><div style="margin-top: 2px; font-size: 20px; letter-spacing: -0.02em">${esc(nombre(mp.casa))}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${viajesEn(mp.casa).length ? `${viajesEn(mp.casa).length} ${viajesEn(mp.casa).length === 1 ? 'viaje' : 'viajes'} dentro del país` : 'Tu país de residencia'}</div></div>
      <span style="color: ${COLOR_CASA}">${icon('inicio', 18)}</span></button>`
    : `<button data-buscar-casa style="margin-top: 18px; width: 100%; text-align: left; padding: 14px 18px; ${CARD}; border-radius: 22px; display: flex; align-items: center; gap: 12px"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; background: rgba(226,221,142,0.12); color: ${COLOR_CASA}; display: grid; place-items: center">${icon('inicio', 18)}</span><div style="flex: 1"><div style="font-size: 15px">¿Dónde vives?</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">Marca tu país de residencia</div></div><span style="opacity: .5">${icon('next', 16)}</span></button>`;
  const porCont = Object.entries(V.CONTINENTES).map(([k, nm]) => { const xs = visitados.filter(c => mp.info[c]?.[2] === k); return xs.length ? `<div style="margin-top: 20px; display: flex; justify-content: space-between; align-items: baseline"><span style="${MONO}">${nm.toUpperCase()}</span><span style="font-size: 12px; color: rgba(255,255,255,0.5)">${xs.length + (mp.info[mp.casa]?.[2] === k ? 1 : 0)} de ${mp.cont[k].total}</span></div><section style="margin-top: 8px; padding: 2px 18px; ${CARD}">${xs.map((c, i) => filaPais(c, i, subVis(c))).join('')}</section>` : ''; }).join('');
  const planes = [...mp.planes.keys()].sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'));
  const n = mp.visitados.size;

  el.innerHTML = `<div class="screen vj vj-m">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/viajes')}${h1('Mi mapa')}<button data-buscar aria-label="Marcar un país" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('plus', 18, 2)}</button></div>
    <div class="vj-m-grid">
      <div class="vj-m-izq">
        <section style="margin-top: 18px; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
          ${fondo('rgba(201,162,74,0.35)', 'rgba(110,123,79,0.45)')}
          <div style="${MONO}">DONDE HAS ESTADO</div>
          <div style="margin-top: 14px; display: flex; align-items: baseline; gap: 10px"><span style="font-weight: 300; font-size: 64px; letter-spacing: -0.05em; line-height: 0.9">${n}</span><span style="font-size: 17px; color: rgba(255,255,255,0.75)">${n === 1 ? 'país' : 'países'}</span></div>
          <div style="margin-top: 16px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px">
            <div><div style="font-size: 22px; letter-spacing: -0.02em; color: #D3B36A">${pctTxt(mp.pct)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.6)">del mundo</div></div>
            <div><div style="font-size: 22px; letter-spacing: -0.02em">${mp.continentes}<span style="font-size: 14px; color: rgba(255,255,255,0.5)"> / 6</span></div><div style="font-size: 11px; color: rgba(255,255,255,0.6)">continentes</div></div>
            <div><div style="font-size: 22px; letter-spacing: -0.02em">${planes.length}</div><div style="font-size: 11px; color: rgba(255,255,255,0.6)">en tus planes</div></div>
          </div>
        </section>
        <section style="margin-top: 12px; padding: 12px; ${CARD}; border-radius: 26px">
          <div data-mapa style="position: relative; border-radius: 18px; overflow: hidden; background: #0B0B09; touch-action: none; cursor: grab">${svgMapa(MD, mp, { interactivo: true })}
            <div style="position: absolute; right: 8px; bottom: 8px; display: flex; flex-direction: column; gap: 6px">${[['+', 'Acercar', 'zin'], ['−', 'Alejar', 'zout']].map(([t, l, k]) => `<button data-${k} aria-label="${l}" style="width: 34px; height: 34px; border-radius: 50%; background: rgba(20,20,18,0.85); border: 1px solid rgba(255,255,255,0.14); font-size: 18px; display: grid; place-items: center">${t}</button>`).join('')}</div>
          </div>
          <div style="margin: 10px 6px 2px; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12px; color: rgba(255,255,255,0.6)">${mp.casa ? `<span><span style="color: ${COLOR_CASA}">●</span> Tu casa</span>` : ''}<span><span style="color: ${COLOR_VISITADO}">●</span> Visitados</span><span><span style="color: #C9A24A">●</span> En tus planes</span><span style="margin-left: auto">Toca un país para marcarlo</span></div>
        </section>
      </div>
      <div class="vj-m-der">
        ${casaHtml}
        ${h2(mp.casa ? 'Otros países' : 'Países visitados', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${visitados.length}</span>`)}
        ${visitados.length ? porCont : `<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">`}${visitados.length ? '' : `<div style="padding: 16px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Toca en el mapa los países donde ya has estado, o usa el +. Los viajes que marques como hechos también se pintan solos.</div></section>`}
        ${planes.length ? `${h2('En tus planes', `<span style="font-size: 13px; color: #D3B36A">${planes.length}</span>`)}<section style="margin-top: 12px; padding: 2px 18px; ${CARD}">${planes.map((c, i) => filaPais(c, i, mp.planes.get(c).map(v => v.destino).filter(d => V.codigoDe(d, MD.PAISES) !== c).slice(0, 2).join(', ') || (mp.planes.get(c).some(v => v.estado === 'plan') ? 'en plan' : 'idea'))).join('')}</section>` : ''}
        ${nota('Se cuentan 195 países en el mundo. Los países se toman del campo "País" de cada viaje.')}
      </div>
    </div>
  </div>`;

  const abrir = c => abrirPais({ c, MD, mp, alCambiar: re });
  el.querySelectorAll('[data-pais-fila]').forEach(b => b.addEventListener('click', () => abrir(b.dataset.paisFila)));
  el.querySelector('[data-buscar]').addEventListener('click', () => abrirBuscar({ MD, mp, alElegir: abrir }));
  el.querySelector('[data-buscar-casa]')?.addEventListener('click', () => abrirBuscar({ MD, mp, alElegir: abrir, titulo: '¿EN QUÉ PAÍS VIVES?' }));
  activarMapa(el.querySelector('[data-mapa]'), MD, abrir);
}

// Arrastrar, pellizcar, rueda y botones para moverse por el mapa; un toque abre el país
function activarMapa(caja, MD, alTocar) {
  const svg = caja.querySelector('svg');
  const W = MD.ANCHO, H = MD.ALTO;
  const vb = { x: 0, y: 0, w: W, h: H };
  const puntos = [...svg.querySelectorAll('circle')];
  const poner = () => {
    vb.w = Math.max(W / 12, Math.min(W, vb.w)); vb.h = vb.w * H / W;
    vb.x = Math.max(0, Math.min(W - vb.w, vb.x)); vb.y = Math.max(0, Math.min(H - vb.h, vb.y));
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    const r = Math.max(0.6, 3 * vb.w / W + 0.4);
    puntos.forEach(p => p.setAttribute('r', r.toFixed(2)));
  };
  const zoom = (f, px = 0.5, py = 0.5) => { const cx = vb.x + vb.w * px, cy = vb.y + vb.h * py; const nw = Math.max(W / 12, Math.min(W, vb.w * f)); vb.x = cx - nw * px; vb.y = cy - (nw * H / W) * py; vb.w = nw; poner(); };
  caja.querySelector('[data-zin]').addEventListener('click', e => { e.stopPropagation(); zoom(0.6); });
  caja.querySelector('[data-zout]').addEventListener('click', e => { e.stopPropagation(); zoom(1 / 0.6); });
  caja.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(e.deltaY < 0 ? 0.85 : 1 / 0.85, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: false });
  const ptrs = new Map(); let movido = 0, inicioDist = 0, inicioW = 0;
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) movido = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; inicioDist = Math.hypot(a.x - b.x, a.y - b.y); inicioW = vb.w; } });
  svg.addEventListener('pointermove', e => {
    const prev = ptrs.get(e.pointerId); if (!prev) return;
    const r = svg.getBoundingClientRect();
    if (ptrs.size === 1) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y; movido += Math.abs(dx) + Math.abs(dy);
      vb.x -= dx * vb.w / r.width; vb.y -= dy * vb.h / r.height; poner();
    }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      movido = 99;
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (inicioDist) { const mx = ((a.x + b.x) / 2 - r.left) / r.width, my = ((a.y + b.y) / 2 - r.top) / r.height; zoom((inicioW * inicioDist / d) / vb.w, mx, my); }
    }
  });
  const soltar = e => {
    const estaba = ptrs.has(e.pointerId); ptrs.delete(e.pointerId);
    if (estaba && e.type === 'pointerup' && ptrs.size === 0 && movido < 8) {
      const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-pais]');
      if (t) alTocar(t.dataset.pais);
    }
  };
  svg.addEventListener('pointerup', soltar); svg.addEventListener('pointercancel', soltar);
  poner();
}

function abrirPais({ c, MD, mp, alCambiar }) {
  const p = mp.info[c]; if (!p) return;
  const vis = mp.visitados.get(c) || [], pl = mp.planes.get(c) || [];
  const reales = vis.filter(v => !V.soloPais(v)), marcas = vis.filter(V.soloPais), esCasa = mp.casa === c;
  const viajes = [...reales, ...pl];
  const { el, close } = openOverlay(`
    <div style="margin-top: 16px; text-align: center"><div style="font-size: 56px; line-height: 1">${V.bandera(c)}</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 32px; letter-spacing: -0.04em">${esc(p[1])}</div>
      <div style="margin-top: 4px; font-size: 13px; color: ${esCasa ? COLOR_CASA : vis.length ? COLOR_VISITADO : pl.length ? '#D3B36A' : 'rgba(255,255,255,0.55)'}">${esCasa ? 'Tu país de residencia' : vis.length ? 'Ya estuviste aquí' : pl.length ? 'Está en tus planes' : esc(V.CONTINENTES[p[2]] || '')}</div></div>
    ${viajes.length ? `<section style="margin-top: 18px; padding: 2px 16px; ${CARD}; border-radius: 22px">${viajes.map((v, i) => `<a href="#/viajes/${v.id}" data-ir style="display: flex; align-items: center; gap: 12px; padding: 12px 0; color: #F2F2EE; ${i ? LINEA : ''}"><span style="flex: 1; min-width: 0; font-size: 15px">${esc(v.destino)}</span><span style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(V.estadoDe(v) === 'hecho' ? [V.mesDe(v), v.inicio?.slice(0, 4)].filter(Boolean).join(' ') || 'hecho' : v.estado === 'plan' ? 'en plan' : 'idea')}</span><span style="opacity: .5">${icon('next', 14)}</span></a>`).join('')}</section>` : ''}
    <div style="margin-top: 18px; display: flex; flex-direction: column; gap: 10px">
      ${!vis.length ? boton('data-estuve', 'Ya estuve aquí') : ''}
      ${!reales.length && marcas.length && !esCasa ? `<div style="font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5); text-align: center">Lo marcaste en el mapa, sin un viaje.</div>` : ''}
      <button data-planear style="width: 100%; height: 48px; border-radius: 24px; background: rgba(201,162,74,0.16); color: #D3B36A; font-size: 14px; display: flex; align-items: center; justify-content: center; gap: 6px">${icon('viaje', 15)}${reales.length ? 'Planear otro viaje aquí' : 'Planear un viaje aquí'}</button>
      ${esCasa ? botonSuave('data-nocasa', 'Ya no vivo aquí', 'close') : `<button data-casa style="width: 100%; height: 44px; border-radius: 22px; background: rgba(226,221,142,0.1); color: ${COLOR_CASA}; font-size: 13px; display: flex; align-items: center; justify-content: center; gap: 6px">${icon('inicio', 14)}Vivo en ${esc(p[1])}</button>`}
      ${marcas.length && !esCasa ? botonSuave('data-quitar', 'Quitar del mapa', 'close') : ''}
    </div>`);
  const sh = el.querySelector('.sheet');
  sh.querySelectorAll('[data-ir]').forEach(a => a.addEventListener('click', () => close()));
  sh.querySelector('[data-estuve]')?.addEventListener('click', async () => {
    try { await V.guardar({ destino: p[1], pais: p[1], estado: 'hecho', moneda: 'COP' }); close(); toast(`${p[1]} marcado en tu mapa`); alCambiar(); } catch (e) { console.error(e); toast(errorV(e)); }
  });
  sh.querySelector('[data-casa]')?.addEventListener('click', async () => {
    try {
      if (mp.filaCasa) await V.guardar({ id: mp.filaCasa.id, anio_meta: null }); // la anterior queda como visitada
      if (marcas[0]) await V.guardar({ id: marcas[0].id, anio_meta: 0 });
      else await V.guardar({ destino: p[1], pais: p[1], estado: 'hecho', moneda: 'COP', anio_meta: 0 });
      close(); toast(`Vives en ${p[1]}`); alCambiar();
    } catch (e) { console.error(e); toast(errorV(e)); }
  });
  sh.querySelector('[data-nocasa]')?.addEventListener('click', async () => {
    try { await V.guardar({ id: mp.filaCasa.id, anio_meta: null }); close(); toast('Listo, sigue en tu mapa como visitado'); alCambiar(); } catch (e) { console.error(e); toast(errorV(e)); }
  });
  sh.querySelector('[data-quitar]')?.addEventListener('click', async () => {
    try { for (const v of marcas) await V.borrar(v.id); close(); toast(`${p[1]} quitado del mapa`); alCambiar(); } catch (e) { console.error(e); toast(errorV(e)); }
  });
  sh.querySelector('[data-planear]').addEventListener('click', () => { close(); abrirViaje({ pre: { pais: p[1] }, alGuardar: (v, nuevo) => { if (nuevo) location.hash = `#/viajes/${v.id}`; else alCambiar(); } }); });
}

function abrirBuscar({ MD, mp, alElegir, titulo = 'MARCAR UN PAÍS' }) {
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fila = p => `<button data-c="${p[0]}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 11px 4px; border-top: 1px solid rgba(255,255,255,0.07)"><span style="font-size: 22px; width: 28px; text-align: center">${V.bandera(p[0])}</span><span style="flex: 1; font-size: 15px">${esc(p[1])}</span>${mp.visitados.has(p[0]) ? `<span style="color: ${COLOR_VISITADO}">${icon('check', 16, 2)}</span>` : mp.planes.has(p[0]) ? `<span style="font-size: 11px; color: #D3B36A">EN PLANES</span>` : ''}</button>`;
  const { el, close } = openOverlay(`<div style="margin-top: 12px; ${MONO}; text-align: center">${titulo}</div>
    <div class="group mt16"><div class="field">${icon('search')}<input name="q" placeholder="Busca un país" autocomplete="off" autofocus style="text-align: left"></div></div>
    <div data-res style="margin-top: 8px; max-height: 52vh; overflow-y: auto"></div>`);
  const sh = el.querySelector('.sheet'), res = sh.querySelector('[data-res]'), q = sh.querySelector('[name=q]');
  const pintar = () => {
    const t = norm(q.value.trim());
    const xs = MD.PAISES.filter(p => !t || norm(p[1]).includes(t) || p[7].includes(t.replace(/[^a-z]/g, '')));
    res.innerHTML = xs.slice(0, 60).map(fila).join('') || `<div style="padding: 16px; font-size: 13px; color: rgba(255,255,255,0.6); text-align: center">No encontré ese país</div>`;
    res.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { close(); alElegir(b.dataset.c); }));
  };
  q.addEventListener('input', pintar); pintar();
}
