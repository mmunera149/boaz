// Pantallas de Finanzas, copiadas de los diseños del lienzo (FinResumen, FinPresupuesto, FinInversiones, FinInversionDetalle).
import * as F from '../finanzas.js';
import { esc, icon, hoy, parseISO, cuando, fechaCorta, addDays, diffDays, toast } from '../util.js';
import { ACC, ORO, ROJO, UP, CARD, MONO, LINEA, h1, h2, volver, mas, chip, barra, stat, nota, linkOro, tagMoneda, colorPresupuesto, grafica, periodos } from './estilo.js';
import * as C from '../creditos.js';
import * as B from '../bienes.js';
import { renderBienes } from './fin-bienes.js';
import * as P from './fin-panel.js';
import * as PL from '../plan.js';
import { renderPlan, panelResumen, abrirCuadrar } from './fin-plan.js';
import { renderCreditos, renderCredito, abrirPagoCredito, filaCredito, abrirCredito } from './fin-creditos.js';
import { abrirMovimiento, abrirCuenta, abrirInversion, abrirAporte, abrirValor, abrirMeta, abrirPresupuestos, abrirTasas, abrirPagoTarjeta } from './fin-hojas.js';

// Achica la letra de los montos largos para que quepan en las tarjetas de cuentas.
const tamMonto = t => { const n = String(t).length; return n > 13 ? 15 : n > 11 ? 17 : 19; };
const ICONO_CUENTA = { ahorros: 'banco', efectivo: 'efectivo', tarjeta: 'tarjeta', inversion: 'invest' };
const ICONO_INV = { fondo: 'invest', cdt: 'cdt', pension: 'escudo', acciones: 'invest', divisas: 'efectivo', cripto: 'invest', otra: 'invest' };
let tarjetaElegida = null;
const TONOS = [
  'linear-gradient(135deg, #46502C 0%, #252A18 55%, #14160E 100%)',
  'linear-gradient(135deg, #5A4A24 0%, #2C2412 55%, #15120A 100%)',
  'linear-gradient(135deg, #34402F 0%, #1B2218 55%, #0F130D 100%)',
];
const marcaDe = n => /visa/i.test(n) ? '<span style="font-style: italic; font-weight: 800; font-size: 17px; letter-spacing: 0.02em; color: rgba(255,255,255,0.88)">VISA</span>'
  : /master/i.test(n) ? '<span style="display: inline-flex"><i style="width: 20px; height: 20px; border-radius: 50%; background: #C9A24A; opacity: 0.9"></i><i style="width: 20px; height: 20px; border-radius: 50%; background: #A9B677; opacity: 0.85; margin-left: -8px; mix-blend-mode: screen"></i></span>'
  : /amex|american/i.test(n) ? '<span style="font-weight: 800; font-size: 14px; letter-spacing: 0.08em; color: rgba(255,255,255,0.85)">AMEX</span>' : '';
const CHIP = '<svg width="38" height="30" viewBox="0 0 38 30" aria-hidden="true"><defs><linearGradient id="chp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EBDDB0"/><stop offset="0.5" stop-color="#C9A24A"/><stop offset="1" stop-color="#8E7434"/></linearGradient></defs><rect x="0.5" y="0.5" width="37" height="29" rx="6" fill="url(#chp)" stroke="rgba(0,0,0,0.25)"/><path d="M0 10h12M0 20h12M26 10h12M26 20h12M12 0v30M26 0v30M12 15h14" stroke="rgba(60,45,15,0.45)" stroke-width="1" fill="none"/></svg>';
const esMes = s => /^\d{4}-\d{2}$/.test(s || '');
const mesDeTexto = s => { const [y, m] = s.split('-').map(Number); return { y, m: m - 1 }; };
const textoMes = ({ y, m }) => `${y}-${String(m + 1).padStart(2, '0')}`;

export async function renderFinanzas(el, resto, refrescar) {
  if (resto[0] === 'plan') return renderPlan(el, resto[1], refrescar);
  if (resto[0] === 'bienes') return renderBienes(el, refrescar);
  if (resto[0] === 'creditos') return renderCreditos(el, refrescar);
  if (resto[0] === 'credito' && resto[1]) return renderCredito(el, resto[1], refrescar);
  if (resto[0] === 'presupuesto') return presupuesto(el, refrescar);
  if (resto[0] === 'movimientos') return movimientos(el, esMes(resto[1]) ? mesDeTexto(resto[1]) : F.mesDe(), refrescar);
  if (resto[0] === 'inversiones') return inversiones(el, resto[1] || '1A', refrescar);
  if (resto[0] === 'inversion' && resto[1]) return detalle(el, resto[1], resto[2] || '1A', refrescar);
  return resumen(el, esMes(resto[0]) ? mesDeTexto(resto[0]) : F.mesDe(), refrescar);
}

// Fila de movimiento (igual al diseño)
function filaMov(m, cats, ctas, primera) {
  const c = cats.find(x => x.id === m.categoria_id);
  const cta = ctas.find(x => x.id === m.cuenta_id);
  const ic = m.tipo === 'ingreso' ? 'ingreso' : m.tipo === 'transferencia' ? 'transfer' : (c?.icono || 'otros');
  const signo = m.tipo === 'ingreso' ? 1 : -1;
  const valor = m.tipo === 'transferencia' ? F.dinero(m.monto, m.moneda) : F.dinero(signo * m.monto, m.moneda, { signo: true });
  const nombre = m.descripcion || (m.tipo === 'transferencia' ? 'Transferencia' : c?.nombre || 'Movimiento');
  const sub = [cuando(m.fecha), m.tipo === 'transferencia' ? `${cta?.nombre || '?'} → ${ctas.find(x => x.id === m.cuenta_destino_id)?.nombre || '?'}` : cta?.nombre, m.cuotas > 1 ? `${m.cuotas} cuotas` : ''].filter(Boolean).join(' · ');
  return `<button data-mov="${m.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${primera ? '' : LINEA}">
    ${chip(ic)}
    <div style="flex: 1; min-width: 0"><div style="font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${esc(sub)}</div></div>
    <div style="text-align: right"><div style="font-size: 15px; color: ${m.tipo === 'ingreso' ? UP : '#F2F2EE'}">${valor}</div>${m.moneda !== 'COP' ? `<div style="font-size: 11px; color: rgba(255,255,255,0.55)">≈ ${F.cop(F.montoCop(m))}</div>` : ''}</div>
  </button>`;
}

function filaCategoria(c, gastado, primera, esAhorro) {
  const tope = Number(c.presupuesto_mensual) || 0;
  const pct = tope ? gastado / tope * 100 : 0;
  const { color, nota: n } = tope ? colorPresupuesto(pct, esAhorro) : { color: 'rgba(255,255,255,0.25)', nota: 'SIN LÍMITE' };
  const textoNota = n === 'TE PASASTE' ? `TE PASASTE ${F.cop(gastado - tope)}` : n;
  return `<div style="padding: 14px 0; ${primera ? '' : LINEA}">
    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px">
      ${chip(c.icono || 'otros', 34, 11)}
      <div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(c.nombre)}</div>${textoNota ? `<span style="font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; color: ${tope ? color : 'rgba(255,255,255,0.45)'}">${textoNota}</span>` : ''}</div>
      <div style="text-align: right"><div style="font-size: 14px">${F.cop(gastado)}</div>${tope ? `<div style="font-size: 11px; color: rgba(255,255,255,0.55)">de ${F.cop(tope)}</div>` : ''}</div>
    </div>${barra(tope ? pct : 0, color)}</div>`;
}

function enlazarMovs(el, movs, refrescar) {
  el.querySelectorAll('[data-mov]').forEach(b => b.onclick = () => abrirMovimiento({ mov: movs.find(m => m.id === b.dataset.mov), alGuardar: refrescar }));
}

// ===================== Resumen =====================
async function resumen(el, mes, refrescar) {
  const [cats, ctas, t, invs, todos, creds, pagosCred, bienes, recs, aportes] = await Promise.all([F.categorias(), F.cuentas(), F.tasas(), F.inversiones(), F.todosMovimientos(), C.creditos(), C.todosPagos(), B.bienes(), PL.recurrentes(), F.todosAportes()]);
  const salPlan = await F.saldos(ctas, t);
  const plan = PL.calcular({ mes, recs, movs: todos, creds, pagosCred, invs, aportes, cats, t, ctas, saldos: salPlan });
  const totCred = C.totales(creds, pagosCred, t);
  const totalBienes = B.total(bienes, t);
  const pagosProximos = creds.map(c => ({ c, pp: C.proximoPago(c, pagosCred) })).filter(x => x.pp && !x.pp.pagadaEsteMes && (x.pp.vencida || x.pp.dias <= 7)).sort((a, b) => a.pp.fecha.localeCompare(b.pp.fecha));
  const r = await F.resumenMes(mes);
  const sal = await F.saldos(ctas, t);
  const normales = ctas.filter(c => c.tipo !== 'tarjeta');
  const enCuentas = normales.reduce((s, c) => s + sal[c.id] * F.tasaDe(t, c.moneda), 0);
  const deudaTarjetas = ctas.filter(c => c.tipo === 'tarjeta').reduce((s, c) => s + Math.max(0, -sal[c.id]) * F.tasaDe(t, c.moneda), 0);
  const deudas = deudaTarjetas + totCred.debes;
  const credsActivos = creds.filter(c => !c.cerrado && c.sentido !== 'me_deben');
  const prestados = creds.filter(c => !c.cerrado && c.sentido === 'me_deben');
  const esActual = textoMes(mes) === textoMes(F.mesDe());
  const disponible = r.ingresos - r.gasto;
  const fin = F.finMes(mes);
  const diasQuedan = esActual ? diffDays(fin, hoy()) + 1 : 0;
  const totalInv = invs.reduce((s, i) => s + Number(i.valor_actual) * F.tasaDe(t, i.moneda), 0);
  const patrimonio = ctas.reduce((s, c) => s + sal[c.id] * F.tasaDe(t, c.moneda), 0) + totalInv - totCred.debes + totCred.teDeben + totalBienes;

  // Barras por semana (S1..S4, y S5 si el mes la tiene)
  const nSem = parseISO(fin).getDate() > 28 ? 5 : 4;
  const semanaHoy = esActual ? Math.floor((parseISO(hoy()).getDate() - 1) / 7) : nSem;
  const maxSem = Math.max(...r.semanas.slice(0, nSem), 1);
  const barras = r.semanas.slice(0, nSem).map((v, i) => `<div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px"><div style="width: 100%; height: 70px; display: flex; align-items: flex-end"><div style="width: 100%; height: ${Math.max(8, v / maxSem * 100)}%; border-radius: 8px; background: ${i === semanaHoy ? 'linear-gradient(180deg,#A9B677,#6E7B4F)' : ACC}; opacity: ${i <= semanaHoy ? 1 : 0.35}" title="${F.cop(v)}"></div></div><span style="font-family: 'Geist Mono', monospace; font-size: 10px; color: rgba(255,255,255,0.6)">S${i + 1}</span></div>`).join('');

  const conTope = cats.filter(c => c.tipo === 'gasto' && Number(c.presupuesto_mensual) > 0)
    .map(c => ({ c, g: r.porCat[c.id] || 0, pct: (r.porCat[c.id] || 0) / c.presupuesto_mensual }))
    .sort((a, b) => b.pct - a.pct).slice(0, 3);
  const cuotas = F.proximasCuotas(todos);
  const tarjetas = ctas.filter(c => c.tipo === 'tarjeta').map(c => ({ c, e: F.estadoTarjeta(c, todos, t), deuda: -sal[c.id] }));
  const movsMes = r.movimientos.slice(0, 4);

  const cuentaCard = c => {
    const s = sal[c.id];
    const deuda = c.tipo === 'tarjeta' && s < 0;
    return `<button data-cuenta="${c.id}" title="${esc(c.nombre)}" style="flex: none; width: 156px; height: 156px; padding: 16px; box-sizing: border-box; display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; text-align: left; ${CARD}; border-radius: 24px; color: #F2F2EE">
      <span style="width: 36px; height: 36px; border-radius: 12px; background: rgba(255,255,255,0.07); display: grid; place-items: center">${icon(ICONO_CUENTA[c.tipo] || 'banco', 18)}</span>
      <div class="cta-nombre" style="margin-top: auto; font-size: 13px; color: rgba(255,255,255,0.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(c.nombre)}</div>
      <div class="cta-monto" style="--n: ${F.dinero(s, c.moneda).length}; margin-top: 4px; line-height: 26px; font-size: ${tamMonto(F.dinero(s, c.moneda))}px; letter-spacing: -0.02em; color: ${deuda ? '#D3B36A' : '#F2F2EE'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${F.dinero(s, c.moneda)}</div>
      <div style="margin-top: 2px; ${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${deuda ? 'DEUDA' : c.moneda}</div></button>`;
  };

  // Billetera de tarjetas: plásticos apilados (la elegida al frente) + detalle de la elegida.
  const plastico = ({ c, e, deuda }, k) => {
    const usoCupo = c.cupo ? Math.max(0, deuda) / c.cupo : null;
    const pill = !e ? 'SIN FECHAS' : e.vencida ? 'VENCIDA' : e.estado === 'pagada' ? 'PAGADA' : e.diasParaPagar <= 5 && e.faltaMinimo > 0 ? `PAGA EN ${e.diasParaPagar} D` : usoCupo !== null ? `CUPO ${Math.round(usoCupo * 100)}%` : c.moneda;
    const pillColor = e?.vencida ? ROJO : e?.estado === 'pagada' ? UP : '#E4CF8F';
    return `<button class="plastico" data-plast="${c.id}" style="background: ${TONOS[k % TONOS.length]}">
      <span class="pl-brillo" aria-hidden="true"></span>
      <span class="pl-arriba"><span class="pl-nombre">${esc(c.nombre)}</span><span class="pl-mini">${F.dinero(Math.max(0, deuda), c.moneda)}</span></span>
      <span class="pl-medio">${marcaDe(c.nombre) || `<span style="${MONO}">TARJETA</span>`}${CHIP}</span>
      <span class="pl-abajo"><span><span class="pl-etq">${deuda > 0 ? 'Debes' : 'Saldo a favor'}</span><span class="pl-monto" style="--n: ${F.dinero(Math.abs(deuda), c.moneda).length}">${F.dinero(Math.abs(deuda), c.moneda)}</span></span>
        <span class="pl-pill" style="color: ${pillColor}">${pill}</span></span>
    </button>`;
  };

  const tarjetaCard = ({ c, e, deuda }) => {
    const din = v => F.dinero(v, c.moneda);
    const usoCupo = c.cupo ? Math.max(0, deuda) / c.cupo : null;
    const editar = `<button data-cuenta="${c.id}" class="bt-sec">${icon('pencil', 15)}Editar</button>`;
    const ultimos = todos.filter(m => m.cuenta_id === c.id || m.cuenta_destino_id === c.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3);
    const recientes = ultimos.length ? `<div style="margin-top: 16px; display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 15px">Últimos movimientos</span></div><div>${ultimos.map((m, i) => filaMov(m, cats, ctas, i === 0)).join('')}</div>` : '';
    if (!e) return `<div style="margin-top: 16px; font-size: 13px; line-height: 1.45; color: rgba(255,255,255,0.65)">Agrega la fecha de corte y de pago para saber cuándo y cuánto pagar.</div>
      <div class="bt-fila"><button data-cuenta="${c.id}" class="bt-pri">${icon('cal', 15)}Agregar fechas</button>${editar}</div>${recientes}`;
    const urgente = !e.vencida && e.estado === 'pendiente' && e.diasParaPagar <= 5 && e.faltaMinimo > 0;
    const cuandoPago = e.vencida ? `<span style="color: ${ROJO}">Venció el ${fechaCorta(e.pago)}</span>` : e.diasParaPagar === 0 ? '<span style="color: #D3B36A">Paga hoy</span>' : e.diasParaPagar === 1 ? '<span style="color: #D3B36A">Paga mañana</span>' : `Paga antes del ${fechaCorta(e.pago)}${urgente ? ` · <span style="color: #D3B36A">en ${e.diasParaPagar} días</span>` : ''}`;
    const etiqueta = e.estado === 'pagada' ? `<span style="${MONO}; color: ${UP}">PAGADA</span>` : e.estado === 'minimo' ? `<span style="${MONO}; color: ${UP}">MÍNIMO PAGADO</span>` : e.vencida ? `<span style="${MONO}; color: ${ROJO}">PAGO VENCIDO</span>` : e.proyectado ? `<span style="${MONO}">CORTE ${fechaCorta(e.corte).toUpperCase()} · ESTIMADO</span>` : `<span style="${MONO}">CORTÓ EL ${fechaCorta(e.corte).toUpperCase()}</span>`;
    const puedePagar = e.estado !== 'pagada' && (e.faltaMinimo > 0 || e.faltaTotal > 0);
    return `<div class="bt-fila">${puedePagar ? `<button data-pagar="${c.id}" class="bt-pri">${icon('check', 15)}Pagar</button>` : ''}${editar}</div>
      <div style="margin-top: 16px; display: flex; justify-content: space-between; gap: 10px; align-items: baseline; flex-wrap: wrap"><span style="font-size: 13px; color: rgba(255,255,255,0.7)">${cuandoPago}</span>${etiqueta}</div>
      <div style="margin-top: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
        <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); min-width: 0"><div style="font-size: 12px; color: rgba(255,255,255,0.6)">Pago mínimo</div><div style="margin-top: 4px; font-size: 19px; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${din(e.faltaMinimo)}</div>${e.intereses && e.faltaMinimo > 0 ? `<div style="font-size: 11px; color: rgba(255,255,255,0.5)">incluye ${din(e.intereses)} de interés</div>` : ''}</div>
        <div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); min-width: 0"><div style="font-size: 12px; color: rgba(255,255,255,0.6)">Pago total</div><div style="margin-top: 4px; font-size: 19px; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${din(e.faltaTotal)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.5)">sin intereses nuevos</div></div>
      </div>
      ${usoCupo !== null ? `<div style="margin-top: 14px; display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.6)"><span>Cupo usado ${Math.round(usoCupo * 100)}%</span><span>Disponible ${din(Math.max(0, c.cupo - Math.max(0, deuda)))}</span></div><div style="margin-top: 6px">${barra(Math.min(usoCupo, 1) * 100, usoCupo > 0.8 ? ORO : ACC)}</div>` : ''}
      ${e.detalle.length ? `<details style="margin-top: 12px"><summary style="font-size: 12px; color: #D3B36A; cursor: pointer">Ver de dónde sale el mínimo</summary><div style="margin-top: 8px">${[
        ...(e.compras ? [[`Compras a 1 cuota`, e.compras, 0]] : []),
        ...e.detalle.map(x => [`${x.mov.descripcion || 'Compra'} · cuota ${x.numero} de ${x.mov.cuotas}`, x.capital, x.interes])
      ].map(([n, cap, int]) => `<div style="display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; font-size: 12px; color: rgba(255,255,255,0.75)"><span>${esc(n)}</span><span style="text-align: right; white-space: nowrap">${din(cap)}${int ? `<br><span style="color: rgba(255,255,255,0.5)">+ ${din(int)} interés</span>` : ''}</span></div>`).join('')}</div></details>` : ''}
      ${recientes}`;
  };

  if (!tarjetas.some(x => x.c.id === tarjetaElegida)) tarjetaElegida = tarjetas[0]?.c.id || null;
  const billetera = () => `<section class="billetera" style="margin-top: 12px; ${CARD}">
    <div aria-hidden="true" class="bl-luz"></div>
    <div class="bl-pila" data-pila style="--n: ${tarjetas.length}">${tarjetas.map(plastico).join('')}</div>
    <div class="bl-det">${tarjetas.map(x => `<div data-det="${x.c.id}"${x.c.id === tarjetaElegida ? '' : ' hidden'}>${tarjetaCard(x)}</div>`).join('')}</div>
  </section>`;

  // ----- datos para los recuadros interactivos -----
  const vista = localStorage.getItem('boaz-fin-vista') || '6';
  const serie12 = F.serieMensual(todos, mes, 12);
  const gastoProm = (() => { const xs = serie12.slice(-4, -1).filter(x => x.gasto > 0); return xs.length ? xs.reduce((a, x) => a + x.gasto, 0) / xs.length : r.gasto; })();
  const todasConTope = cats.filter(c => c.tipo === 'gasto' && Number(c.presupuesto_mensual) > 0).map(c => ({ c, g: r.porCat[c.id] || 0, pct: (r.porCat[c.id] || 0) / c.presupuesto_mensual }));
  const minimosTarjetas = tarjetas.reduce((a, x) => a + (x.e ? x.e.minimo * F.tasaDe(t, x.c.moneda) : 0), 0);
  const sal_ = P.calcularSalud({ a: recs.length && esActual ? { ingresos: plan.ingresos.base, gasto: plan.comprometido + plan.ocio.gastado } : { ingresos: r.ingresos, gasto: r.gasto }, conTope: todasConTope, cuotasCreditos: totCred.cuotasMes, minimosTarjetas, enCuentas, gastoProm });
  const cuando = d => d < 0 ? `Venció hace ${-d} ${d === -1 ? 'día' : 'días'}` : d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `En ${d} días`;
  const proxPagos = [];
  for (const { c, e } of tarjetas) if (e && e.estado !== 'pagada' && e.faltaMinimo > 0) { const d = diffDays(e.pago, hoy()); if (d <= 30) proxPagos.push({ nombre: `Tarjeta ${c.nombre}`, dias: d, vencida: !!e.vencida, cuando: `${cuando(d)} · mínimo`, monto: e.faltaMinimo, moneda: c.moneda, montoCop: e.faltaMinimo * F.tasaDe(t, c.moneda), icono: 'tarjeta', accion: `data-pagar="${c.id}"` }); }
  for (const c of creds) { const pp = C.proximoPago(c, pagosCred); if (!pp || pp.pagadaEsteMes || pp.dias > 30) continue; const v = Math.min(C.cuota(c), C.saldo(c, pagosCred) * 1.05); proxPagos.push({ nombre: c.sentido === 'me_deben' ? `Te paga ${c.entidad || c.nombre}` : `Cuota ${c.nombre}`, dias: pp.dias, vencida: !!pp.vencida, cuando: cuando(pp.dias), monto: v, moneda: c.moneda, montoCop: c.sentido === 'me_deben' ? 0 : v * F.tasaDe(t, c.moneda), icono: C.iconoTipo(c), href: `#/finanzas/credito/${c.id}` }); }
  for (const q of cuotas) { const cta = ctas.find(x => x.id === q.mov.cuenta_id); if (cta?.tipo === 'tarjeta' && cta.dia_pago) continue; const d = diffDays(q.fecha, hoy()); if (d <= 30) proxPagos.push({ nombre: `${q.mov.descripcion || 'Cuota'} · ${q.numero} de ${q.mov.cuotas}`, dias: d, cuando: cuando(d), monto: q.valor, montoCop: q.valor, icono: 'cuotas', href: '#/finanzas' }); }
  for (const i of invs) { const f = F.proximoAporte(i); if (!f) continue; const d = diffDays(f, hoy()); if (d <= 30) proxPagos.push({ nombre: `Aporte ${i.nombre}`, dias: d, cuando: cuando(d), monto: Number(i.aporte_mensual), moneda: i.moneda, montoCop: Number(i.aporte_mensual) * F.tasaDe(t, i.moneda), icono: 'invest', href: `#/finanzas/inversion/${i.id}` }); }
  { let salario = false;
    for (const o of PL.pendientes(recs, todos, t)) {
      const ing = o.r.tipo === 'ingreso';
      if (ing && (salario || o.dias < 0)) continue;
      if (ing) salario = true;
      proxPagos.push({ nombre: ing ? `Llega: ${o.r.nombre}` : o.r.nombre, dias: Math.max(0, o.dias), cuando: o.pagado && !ing ? `Pagaste ${F.cop(o.pagado)} · falta el resto` : o.dias < 0 ? `Tocaba ${o.dias === -1 ? 'ayer' : `hace ${-o.dias} días`} · ¿ya lo pagaste?` : cuando(o.dias), monto: ing || !o.pagado ? Number(o.r.monto) : o.falta, moneda: ing || !o.pagado ? o.r.moneda : 'COP', montoCop: ing ? 0 : o.falta, ingreso: ing, icono: ing ? 'ingreso' : o.r.clase === 'suscripcion' ? 'repeat' : 'hogar', href: '#/finanzas/plan' });
    } }
  proxPagos.sort((a, b) => a.dias - b.dias);
  const tips = [];
  for (const x of proxPagos.filter(x => x.vencida)) tips.push({ tono: 'mal', icono: 'alerta', texto: `<b style="font-weight: 500">${esc(x.nombre)}</b>: el pago está vencido`, href: x.href });
  for (const x of todasConTope.filter(x => x.pct > 1).sort((a, b) => b.pct - a.pct)) tips.push({ tono: 'mal', icono: x.c.icono || 'otros', texto: `Te pasaste <b style="font-weight: 500">${F.cop(x.g - x.c.presupuesto_mensual)}</b> en ${esc(x.c.nombre)}`, href: '#/finanzas/presupuesto' });
  if (esActual && !recs.length && r.ingresos && r.gasto) { const dia = parseISO(hoy()).getDate(), nDias = parseISO(F.finMes(mes)).getDate(); const proy = r.gasto / dia * nDias; if (dia >= 5 && proy > r.ingresos * 1.02) tips.push({ tono: 'ojo', icono: 'gasto', texto: `A este ritmo gastarías unos <b style="font-weight: 500">${F.cop(Math.round(proy / 1000) * 1000)}</b> este mes, más de lo que entró`, href: '#/finanzas/presupuesto' }); }
  { const prev = F.porCategoriaMes(todos, F.sumarMes(mes, -1)); let mejor = null, peor = null;
    for (const [id, v] of Object.entries(r.porCat)) { const a = prev[id] || 0; if (!a || Math.abs(v - a) < 50000) continue; const c = (v - a) / a; if (c > 0.15 && (!peor || c > peor.c)) peor = { id, c }; if (c < -0.15 && (!mejor || c < mejor.c)) mejor = { id, c }; }
    const nom = id => esc(cats.find(c => c.id === id)?.nombre || 'otras cosas');
    if (peor) tips.push({ tono: 'ojo', icono: cats.find(c => c.id === peor.id)?.icono || 'otros', texto: `Gastaste <b style="font-weight: 500">${Math.round(peor.c * 100)}% más</b> en ${nom(peor.id)} que el mes pasado`, href: `#/finanzas/movimientos/${textoMes(mes)}` });
    if (mejor && !esActual) tips.push({ tono: 'bien', icono: cats.find(c => c.id === mejor.id)?.icono || 'otros', texto: `Bien: gastaste <b style="font-weight: 500">${Math.round(-mejor.c * 100)}% menos</b> en ${nom(mejor.id)} que el mes pasado`, href: `#/finanzas/movimientos/${textoMes(mes)}` }); }
  if (esActual && (recs.length)) {
    if (plan.caja && plan.caja.libre < 0) tips.unshift({ tono: 'mal', icono: 'alerta', texto: `Con la plata que tienes y la que te falta recibir no alcanzas a cubrir lo que falta pagar este mes: faltan <b style="font-weight: 500">${F.cop(-plan.caja.libre)}</b>`, href: '#/finanzas/plan' });
    else if (plan.ocio.disponible < 0) tips.unshift({ tono: 'mal', icono: 'alerta', texto: `Tu plan del mes no alcanza: faltan <b style="font-weight: 500">${F.cop(-plan.ocio.disponible)}</b>`, href: '#/finanzas/plan' });
    else if (plan.ocio.quedaMes < 0) tips.unshift({ tono: 'mal', icono: 'ocio', texto: `Te pasaste <b style="font-weight: 500">${F.cop(-plan.ocio.quedaMes)}</b> en ocio este mes`, href: '#/finanzas/plan' });
    else if (plan.diaHoy >= 5 && plan.ocio.ritmo > plan.ocio.disponible * 1.05) tips.push({ tono: 'ojo', icono: 'ocio', texto: `A este ritmo gastarías <b style="font-weight: 500">${F.cop(Math.round(plan.ocio.ritmo / 1000) * 1000)}</b> en ocio; tu plan deja ${F.cop(plan.ocio.disponible)}`, href: '#/finanzas/plan' });
    for (const x of plan.diaADia.sobreRitmo.slice(0, 2)) tips.push({ tono: 'ojo', icono: x.c.icono || 'otros', texto: `En ${esc(x.c.nombre)} vas a ritmo de <b style="font-weight: 500">${F.cop(Math.round(x.ritmo / 1000) * 1000)}</b>; normalmente son ${F.cop(x.proy)}`, href: '#/finanzas/plan' });
    const salPend = plan.ingresos.occ.filter(o => !o.mov && o.fecha <= hoy()).length;
    if (salPend) tips.push({ tono: 'ojo', icono: 'ingreso', texto: `Tienes <b style="font-weight: 500">${salPend} ${salPend === 1 ? 'pago' : 'pagos'}</b> de tu salario sin registrar`, href: '#/finanzas/plan' });
  }
  for (const { c, deuda } of tarjetas) if (c.cupo && deuda / c.cupo > 0.8) tips.push({ tono: 'ojo', icono: 'tarjeta', texto: `Usas el <b style="font-weight: 500">${Math.round(deuda / c.cupo * 100)}%</b> del cupo de ${esc(c.nombre)}`, href: '#/finanzas' });
  if (r.ingresos) { const a = (r.ingresos - r.gasto) / r.ingresos; if (a >= 0.2) tips.push({ tono: 'bien', icono: 'escudo', texto: `Llevas ahorrado el <b style="font-weight: 500">${Math.round(a * 100)}%</b> de lo que entró este mes`, href: '#/finanzas' }); }
  if (gastoProm > 0) { const m = enCuentas / gastoProm; if (m < 3) tips.push({ tono: 'ojo', icono: 'escudo', texto: `Tu plata en cuentas alcanza para <b style="font-weight: 500">${m.toFixed(1).replace('.', ',')} meses</b> de gastos. Lo ideal son 6`, href: '#/finanzas/inversiones' }); }
  const bienesSinValor = creds.filter(c => !c.cerrado && ['hipotecario', 'leasing', 'vehiculo'].includes(c.tipo) && !bienes.some(b => b.credito_id === c.id));
  if (bienesSinValor.length) tips.push({ tono: 'bien', icono: 'hogar', texto: `Agrega ${bienesSinValor[0].tipo === 'vehiculo' ? 'el carro' : 'el inmueble'} de “${esc(bienesSinValor[0].nombre)}” como bien para ver tu patrimonio real`, href: '#/finanzas/bienes' });

  el.innerHTML = `<div class="screen fin fin-res">
    <div style="display: flex; justify-content: space-between; align-items: center">${h1('Finanzas')}${mas('data-nuevo', 'Nuevo movimiento')}</div>
    <div style="margin-top: 14px; display: flex; align-items: center; gap: 10px; font-size: 14px; color: rgba(255,255,255,0.75)">
      <a href="#/finanzas/${textoMes(F.sumarMes(mes, -1))}" aria-label="Mes anterior" style="opacity: .6; color: inherit; display: grid">${icon('back', 16)}</a><span>${F.nombreMes(mes)}</span><a href="#/finanzas/${textoMes(F.sumarMes(mes, 1))}" aria-label="Mes siguiente" style="opacity: .6; color: inherit; display: grid">${icon('next', 16)}</a>
      ${esActual ? '' : `<a href="#/finanzas" style="margin-left: auto; font-size: 13px; color: #D3B36A">Volver a este mes</a>`}
    </div>

    <div class="bento">
      <div class="b-hero">${P.flujo({ r, mes, esActual, disponible, diasQuedan, serie: serie12, vista, tienes: normales.length ? normales.filter(F.paraGastar).reduce((s, c) => s + sal[c.id] * F.tasaDe(t, c.moneda), 0) : null, caja: plan.caja, detalle: normales.map(c => ({ c, v: sal[c.id] * F.tasaDe(t, c.moneda), guardada: F.esGuardada(c) })) })}</div>
      <div class="b-pres">${panelResumen(plan)}</div>
      <div class="b-ind">${P.indicadores({ serie: serie12.slice(-6), patrimonio, deudas })}</div>
      <div class="b-pagos">${P.pagos(proxPagos)}</div>
      <div class="b-tips">${P.recomendaciones(tips)}</div>
      <div class="b-salud">${P.salud(sal_)}</div>
      <div class="b-dona">${P.dona(r.porCat, cats, r.gasto)}</div>
      <div class="b-movs">${P.movimientosPanel(`#/finanzas/movimientos/${textoMes(mes)}`)}</div>
      <div class="b-patri">
    <section style="margin-top: 0; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
      <div aria-hidden="true" style="position: absolute; z-index: -1; left: -60px; bottom: -80px; width: 220px; height: 220px; border-radius: 50%; background: ${ORO}; opacity: 0.16; filter: blur(60px)"></div>
      <div style="${MONO}">PATRIMONIO · LO QUE TIENES MENOS LO QUE DEBES</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 40px; letter-spacing: -0.045em; color: ${patrimonio < 0 ? ROJO : '#F2F2EE'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${F.cop(patrimonio)}</div>
      <div style="margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
        <div style="display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); color: #F2F2EE; text-align: left; min-width: 0"><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.65)">${icon('banco', 14)}Cuentas</span><span style="font-size: 17px; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${F.cop(enCuentas)}</span><span style="${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${normales.length} ${normales.length === 1 ? 'CUENTA' : 'CUENTAS'}</span></div>
        <a href="#/finanzas/inversiones" style="display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); color: #F2F2EE; text-align: left; min-width: 0"><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.65)">${icon('invest', 14)}Inversiones</span><span style="font-size: 17px; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${F.cop(totalInv)}</span><span style="${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${invs.length ? `${invs.length} ${invs.length === 1 ? 'ACTIVA' : 'ACTIVAS'} ›` : 'AGREGAR ›'}</span></a>
        <a href="#/finanzas/bienes" style="display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); color: #F2F2EE; text-align: left; min-width: 0"><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.65)">${icon('hogar', 14)}Bienes</span><span style="font-size: 17px; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${F.cop(totalBienes)}</span><span style="${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${bienes.length ? `${bienes.length} ${bienes.length === 1 ? 'BIEN' : 'BIENES'} ›` : 'AGREGAR ›'}</span></a>
        <a href="#/finanzas/creditos" style="display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); color: #F2F2EE; text-align: left; min-width: 0"><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,0.65)">${icon('alerta', 14)}Deudas</span><span style="font-size: 17px; letter-spacing: -0.02em; color: ${deudas ? '#D3B36A' : '#F2F2EE'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${F.cop(-deudas)}</span><span style="${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">TARJETAS + CRÉDITOS ›</span></a>
      </div>
      ${totCred.teDeben ? `<a href="#/finanzas/creditos" style="margin-top: 10px; display: block; font-size: 12px; color: rgba(255,255,255,0.6)">Además te deben <span style="color: ${UP}">${F.cop(totCred.teDeben)}</span> ›</a>` : ''}
    </section>
    ${h2('Cuentas', '<button data-nueva-cuenta style="font-size: 13px; color: #D3B36A">+ Agregar</button>')}
    <div class="grid-cuentas">${normales.map(cuentaCard).join('')}</div>
      </div>
      <div class="b-deudas">
    ${h2('Tarjetas', `<span style="display: flex; align-items: baseline; gap: 14px">${tarjetas.length ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">Debes ${F.cop(tarjetas.reduce((s, x) => s + Math.max(0, x.deuda) * F.tasaDe(t, x.c.moneda), 0))}</span>` : ''}<button data-nueva-tarjeta style="font-size: 13px; color: #D3B36A">+ Agregar</button></span>`)}
    ${tarjetas.length ? billetera() : `<button data-nueva-tarjeta style="margin-top: 12px; width: 100%; display: flex; align-items: center; gap: 12px; padding: 16px 18px; border-radius: 24px; border: 1px dashed rgba(255,255,255,0.18); color: rgba(255,255,255,0.7); font-size: 13px; line-height: 1.4; text-align: left">${icon('tarjeta', 18)}<span>Agrega tus tarjetas de crédito para saber cuánto debes, cuándo pagar y el pago mínimo.</span></button>`}
    ${h2('Créditos', `<span style="display: flex; gap: 14px"><button data-nuevo-credito style="font-size: 13px; color: #D3B36A">+ Agregar</button>${creds.length ? '<a href="#/finanzas/creditos" style="font-size: 13px; color: rgba(255,255,255,0.6)">Ver todo</a>' : ''}</span>`)}
    ${credsActivos.length ? `<section style="margin-top: 12px; padding: 0 18px; ${CARD}">${credsActivos.slice(0, 3).map((c, k) => filaCredito(c, pagosCred, k === 0)).join('')}${credsActivos.length > 3 ? `<a href="#/finanzas/creditos" style="display: block; padding: 12px 0; ${LINEA} font-size: 13px; color: #D3B36A">Ver los ${credsActivos.length}</a>` : ''}</section>`
      : `<button data-nuevo-credito style="margin-top: 12px; width: 100%; display: flex; align-items: center; gap: 12px; padding: 16px 18px; border-radius: 24px; border: 1px dashed rgba(255,255,255,0.18); color: rgba(255,255,255,0.7); font-size: 13px; line-height: 1.4; text-align: left">${icon('banco', 18)}<span>Agrega tus créditos (hipotecario, vehículo, libre inversión, con personas…) para saber cuánto debes y cuándo pagar.</span></button>`}
    ${h2('Te deben', `<span style="display: flex; gap: 14px; align-items: baseline">${prestados.length ? `<span style="font-size: 13px; color: ${UP}">${F.cop(totCred.teDeben)}</span>` : ''}<button data-nuevo-prestamo style="font-size: 13px; color: #D3B36A">+ Agregar</button></span>`)}
    ${prestados.length ? `<section style="margin-top: 12px; padding: 0 18px; ${CARD}">${prestados.slice(0, 4).map((c, k) => filaCredito(c, pagosCred, k === 0)).join('')}${prestados.length > 4 ? `<a href="#/finanzas/creditos" style="display: block; padding: 12px 0; ${LINEA} font-size: 13px; color: #D3B36A">Ver los ${prestados.length}</a>` : ''}</section>`
      : `<button data-nuevo-prestamo style="margin-top: 12px; width: 100%; display: flex; align-items: center; gap: 12px; padding: 16px 18px; border-radius: 24px; border: 1px dashed rgba(255,255,255,0.18); color: rgba(255,255,255,0.7); font-size: 13px; line-height: 1.4; text-align: left">${icon('user', 18)}<span>¿Le prestaste plata a alguien? Agrégalo para llevar la cuenta de lo que te deben y de lo que te han devuelto.</span></button>`}
      </div>
    </div>
    ${nota(`Lo que pagas en dólares o euros se guarda en su moneda y se muestra también en pesos con la tasa del día. <button data-tasas style="color: #D3B36A; font-size: 12px">Tasa hoy · US$ ${t.USD.toLocaleString('es-CO')} · € ${t.EUR.toLocaleString('es-CO')}</button>`)}
  </div>`;

  el.querySelector('[data-nuevo]').onclick = () => abrirMovimiento({ alGuardar: refrescar });
  el.querySelector('[data-nuevo-gasto]')?.addEventListener('click', () => abrirMovimiento({ tipo: 'gasto', alGuardar: refrescar }));
  el.querySelector('[data-nuevo-ingreso]')?.addEventListener('click', () => abrirMovimiento({ tipo: 'ingreso', alGuardar: refrescar }));
  el.querySelector('[data-editar-presupuesto]')?.addEventListener('click', () => abrirPresupuestos({ alGuardar: refrescar }));
  el.querySelector('[data-nueva-cuenta]').onclick = () => abrirCuenta({ alGuardar: refrescar });
  el.querySelectorAll('[data-nuevo-credito]').forEach(b => b.onclick = () => abrirCredito({ alGuardar: refrescar }));
  el.querySelectorAll('[data-nuevo-prestamo]').forEach(b => b.onclick = () => abrirCredito({ sentido: 'me_deben', alGuardar: refrescar }));
  el.querySelectorAll('[data-nueva-tarjeta]').forEach(b => b.onclick = () => abrirCuenta({ tipo: 'tarjeta', alGuardar: refrescar }));
  el.querySelectorAll('[data-cuenta]').forEach(b => b.onclick = () => abrirCuenta({ cuenta: ctas.find(c => c.id === b.dataset.cuenta), alGuardar: refrescar }));
  el.querySelector('[data-tasas]').onclick = () => abrirTasas({ alGuardar: refrescar });
  el.querySelectorAll('[data-pagar-credito]').forEach(b => b.onclick = () => { const c = creds.find(x => x.id === b.dataset.pagarCredito); abrirPagoCredito({ credito: c, saldoHoy: C.saldo(c, pagosCred), alGuardar: refrescar }); });
  el.querySelectorAll('[data-pagar]').forEach(b => b.onclick = () => { const x = tarjetas.find(x => x.c.id === b.dataset.pagar); abrirPagoTarjeta({ tarjeta: x.c, estado: x.e, alGuardar: refrescar }); });
  const pila = el.querySelector('[data-pila]');
  const acomodar = () => {
    if (!pila) return;
    const ps = [...pila.children], n = ps.length;
    const orden = [...ps.filter(p => p.dataset.plast !== tarjetaElegida), ...ps.filter(p => p.dataset.plast === tarjetaElegida)];
    orden.forEach((p, k) => {
      const atras = n - 1 - k;
      p.style.transform = `translateY(${k * 42}px) scale(${1 - atras * 0.05})`;
      p.style.zIndex = k + 1;
      p.classList.toggle('frente', atras === 0);
    });
    el.querySelectorAll('[data-det]').forEach(d => d.hidden = d.dataset.det !== tarjetaElegida);
  };
  acomodar();
  pila?.querySelectorAll('[data-plast]').forEach(p => p.onclick = () => {
    if (p.dataset.plast === tarjetaElegida) return abrirCuenta({ cuenta: ctas.find(c => c.id === p.dataset.plast), alGuardar: refrescar });
    tarjetaElegida = p.dataset.plast; acomodar();
  });
  el.querySelectorAll('.bl-det [data-mov]').forEach(b => b.onclick = () => abrirMovimiento({ mov: todos.find(m => m.id === b.dataset.mov), alGuardar: refrescar }));
  P.enlazarFlujo(el);
  el.querySelectorAll('[data-vista]').forEach(b => b.onclick = () => { localStorage.setItem('boaz-fin-vista', b.dataset.vista); refrescar(); });
  el.querySelectorAll('[data-cuadrar]').forEach(b => b.addEventListener('click', () => abrirCuadrar({ ctas, saldos: sal, t, alGuardar: refrescar })));
  P.enlazarPagos(el);
  el.querySelector('[data-salud-info]').onclick = () => { const t = el.querySelector('[data-salud-texto]'); t.hidden = !t.hidden; };
  const api = P.enlazarMovimientos(el.querySelector('.b-movs'), { movs: r.movimientos, cats, filaMov: (m, primera) => filaMov(m, cats, ctas, primera), alAbrir: id => abrirMovimiento({ mov: r.movimientos.find(m => m.id === id), alGuardar: refrescar }) });
  P.enlazarDona(el.querySelector('.b-dona'), {
    filtrarCategoria: id => { api.filtrarCategoria(id); if (id && innerWidth < 1100) el.querySelector('.b-movs').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    set alFiltrar(f) { api.alFiltrar = f; },
  });
}

// ===================== Presupuesto =====================
async function presupuesto(el, refrescar) {
  const mes = F.mesDe();
  const [cats, r] = await Promise.all([F.categorias(), F.resumenMes(mes)]);
  const gastoCats = cats.filter(c => c.tipo === 'gasto');
  const conTope = gastoCats.filter(c => Number(c.presupuesto_mensual) > 0);
  const total = conTope.reduce((s, c) => s + Number(c.presupuesto_mensual), 0);
  const usado = conTope.reduce((s, c) => s + (r.porCat[c.id] || 0), 0);
  const pct = total ? usado / total * 100 : 0;
  const dia = parseISO(hoy()).getDate(), diasMes = parseISO(F.finMes(mes)).getDate();
  const queda = total - usado;
  const pasadas = conTope.filter(c => (r.porCat[c.id] || 0) > Number(c.presupuesto_mensual));

  let ticks = '';
  for (let i = 0; i < 40; i++) {
    const a = Math.PI * (1 - i / 39), r1 = 110, r2 = 124;
    const on = i < Math.round(40 * Math.min(pct, 100) / 100);
    const col = !on ? 'rgba(255,255,255,0.15)' : pct > 100 ? ROJO : (i >= 32 ? ORO : ACC);
    ticks += `<line x1="${(150 + r1 * Math.cos(a)).toFixed(1)}" y1="${(140 - r1 * Math.sin(a)).toFixed(1)}" x2="${(150 + r2 * Math.cos(a)).toFixed(1)}" y2="${(140 - r2 * Math.sin(a)).toFixed(1)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`;
  }
  const lista = [...conTope.sort((a, b) => (r.porCat[b.id] || 0) / b.presupuesto_mensual - (r.porCat[a.id] || 0) / a.presupuesto_mensual),
    ...gastoCats.filter(c => !(Number(c.presupuesto_mensual) > 0) && r.porCat[c.id])];

  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/finanzas')}${h1('Presupuesto')}</div>
    <div style="margin-top: 14px; font-size: 14px; color: rgba(255,255,255,0.75)">${F.nombreMes(mes)} · día ${dia} de ${diasMes}</div>
    <section style="margin-top: 16px; padding: 22px 22px 20px; ${CARD}; text-align: center">
      <svg width="300" height="150" viewBox="0 0 300 150" aria-hidden="true" style="display: block; margin: 0 auto; max-width: 100%">${ticks}</svg>
      <div style="margin-top: -84px; font-weight: 300; font-size: 46px; letter-spacing: -0.045em">${Math.round(pct)}%</div>
      <div style="font-size: 13px; color: rgba(255,255,255,0.65)">${total ? `usado de ${F.cop(total)}` : 'aún sin presupuesto'}</div>
      <div style="margin-top: 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: left">
        ${stat('Te queda', F.cop(queda), '', queda < 0 ? ROJO : '#F2F2EE')}
        ${stat('Por día', F.cop(Math.max(0, Math.floor(queda / (diasMes - dia + 1) / 100) * 100)))}
      </div>
    </section>
    ${pasadas.map(c => `<section role="alert" style="margin-top: 12px; padding: 14px 16px; border-radius: 22px; background: rgba(210,105,79,0.12); border: 1px solid rgba(210,105,79,0.45); display: flex; gap: 12px; align-items: center">
      <span style="color: ${ROJO}">${icon('alerta', 20)}</span>
      <span style="flex: 1; font-size: 14px; line-height: 1.4">Te pasaste en <b style="font-weight: 500">${esc(c.nombre)}</b>. ¿Lo tomas de otra categoría?</span>
      ${linkOro('data-editar', 'Mover')}</section>`).join('')}
    ${h2('Por categoría', linkOro('data-editar', 'Editar'))}
    ${lista.length ? `<section style="margin-top: 12px; padding: 4px 18px; ${CARD}">${lista.map((c, i) => filaCategoria(c, r.porCat[c.id] || 0, i === 0, /ahorro/i.test(c.nombre))).join('')}</section>`
      : `<section style="margin-top: 12px; padding: 22px 18px; ${CARD}; text-align: center; font-size: 14px; color: rgba(255,255,255,0.65)">Define un límite para cada categoría.<div class="mt12"><button class="btn primary sm" data-editar>Definir presupuesto</button></div></section>`}
    ${nota('Verde va bien · oro viejo pasa del 80% · rojo solo cuando te pasas.')}
  </div>`;
  el.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => abrirPresupuestos({ alGuardar: refrescar }));
}

// ===================== Todos los movimientos =====================
async function movimientos(el, mes, refrescar) {
  const [cats, ctas, movs] = await Promise.all([F.categorias(), F.cuentas(), F.movimientosEntre(F.inicioMes(mes), F.finMes(mes))]);
  const dias = [...new Set(movs.map(m => m.fecha))];
  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/finanzas')}${h1('Movimientos')}${mas('data-nuevo', 'Nuevo movimiento')}</div>
    <div style="margin-top: 14px; display: flex; align-items: center; gap: 10px; font-size: 14px; color: rgba(255,255,255,0.75)">
      <a href="#/finanzas/movimientos/${textoMes(F.sumarMes(mes, -1))}" aria-label="Mes anterior" style="opacity: .6; color: inherit; display: grid">${icon('back', 16)}</a><span>${F.nombreMes(mes)}</span><a href="#/finanzas/movimientos/${textoMes(F.sumarMes(mes, 1))}" aria-label="Mes siguiente" style="opacity: .6; color: inherit; display: grid">${icon('next', 16)}</a>
    </div>
    ${dias.length ? dias.map(d => `<div style="margin-top: 22px; ${MONO}">${cuando(d).toUpperCase()}</div><section style="margin-top: 8px; padding: 4px 18px; ${CARD}">${movs.filter(m => m.fecha === d).map((m, i) => filaMov(m, cats, ctas, i === 0)).join('')}</section>`).join('')
      : `<section style="margin-top: 16px; padding: 22px 18px; ${CARD}; text-align: center; font-size: 14px; color: rgba(255,255,255,0.65)">No hay movimientos en este mes.</section>`}
  </div>`;
  el.querySelector('[data-nuevo]').onclick = () => abrirMovimiento({ alGuardar: refrescar });
  enlazarMovs(el, movs, refrescar);
}

// ===================== Inversiones =====================
function desdePeriodo(p) { return p === '1M' ? addDays(hoy(), -31) : p === '6M' ? addDays(hoy(), -183) : p === '1A' ? addDays(hoy(), -365) : '0000-01-01'; }
// Serie del valor total (en pesos de hoy) a partir del historial de valores.
function serie(invs, valores, t, desde) {
  const fechas = [...new Set(valores.map(v => v.fecha))].sort();
  const ultimo = {};
  const puntos = [];
  let inicio = null;
  for (const f of fechas) {
    for (const v of valores.filter(x => x.fecha === f)) ultimo[v.inversion_id] = Number(v.valor);
    const total = invs.reduce((s, i) => s + (ultimo[i.id] ?? 0) * F.tasaDe(t, i.moneda), 0);
    if (f < desde) { inicio = total; continue; }
    puntos.push(total);
  }
  if (inicio !== null) puntos.unshift(inicio);
  const hoyTotal = invs.reduce((s, i) => s + Number(i.valor_actual) * F.tasaDe(t, i.moneda), 0);
  if (!puntos.length || puntos[puntos.length - 1] !== hoyTotal) puntos.push(hoyTotal);
  return puntos;
}
const etiquetasEje = (p) => {
  if (p === '1M') return ['HACE 4 SEM', '', '', 'HOY'];
  const n = p === '6M' ? 6 : 12, out = [];
  for (let k = n - 1; k >= 0; k -= Math.ceil(n / 5)) { const d = parseISO(hoy()); d.setMonth(d.getMonth() - k); out.push(d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '').toUpperCase()); }
  return p === 'TODO' ? ['INICIO', 'HOY'] : out;
};

async function inversiones(el, periodo, refrescar) {
  const [invs, aportes, valores, t, metas] = await Promise.all([F.inversiones(), F.todosAportes(), F.todosValores(), F.tasas(), F.metasAhorro()]);
  const enCop = i => Number(i.valor_actual) * F.tasaDe(t, i.moneda);
  const total = invs.reduce((s, i) => s + enCop(i), 0);
  const puestoCop = aportes.reduce((s, a) => s + Number(a.monto) * Number(a.tasa), 0);
  const ganancia = total - puestoCop;
  const porMoneda = F.MONEDAS.map(m => ({ m, v: invs.filter(i => i.moneda === m).reduce((s, i) => s + enCop(i), 0) })).filter(x => x.v > 0);
  const proximos = invs.map(i => ({ i, f: F.proximoAporte(i) })).filter(x => x.f && diffDays(x.f, hoy()) <= 7).sort((a, b) => a.f.localeCompare(b.f));

  const fila = (i, k) => {
    const ap = aportes.filter(a => a.inversion_id === i.id);
    const puesto = ap.reduce((s, a) => s + Number(a.monto), 0);
    const g = puesto ? (Number(i.valor_actual) - puesto) / puesto * 100 : 0;
    return `<a href="#/finanzas/inversion/${i.id}" style="display: flex; align-items: center; gap: 12px; padding: 14px 0; color: #F2F2EE; ${k ? LINEA : ''}">
      ${chip(ICONO_INV[i.tipo] || 'invest', 40, 13)}
      <div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(i.nombre)}</div><div style="margin-top: 3px">${tagMoneda(i.moneda, F.COLOR_MONEDA[i.moneda])}</div></div>
      <div style="text-align: right"><div style="font-size: 15px">${F.dinero(i.valor_actual, i.moneda)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.55)">${i.moneda !== 'COP' ? '≈ ' + F.cop(enCop(i)) : i.aporte_mensual ? 'aporte mensual ' + F.cop(i.aporte_mensual) : ''}</div>${puesto ? `<div style="font-size: 12px; color: ${g >= 0 ? UP : ROJO}">${g >= 0 ? '+' : ''}${g.toFixed(1).replace('.', ',')}%</div>` : ''}</div></a>`;
  };
  const meta = (m) => {
    const p = m.objetivo ? Math.round(m.ahorrado / m.objetivo * 100) : 0;
    return `<button data-meta="${m.id}" style="flex: 1; min-width: 150px; text-align: left; padding: 16px; ${CARD}; border-radius: 24px; color: #F2F2EE">
      ${chip(/viaj|madrid|europa|paris|viaje/i.test(m.nombre) ? 'viajes' : 'escudo', 36, 12)}
      <div style="margin-top: 12px; font-size: 14px">${esc(m.nombre)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.55)">${m.fecha_meta ? fechaCorta(m.fecha_meta).toLowerCase() + ' · ' : ''}en ${m.moneda === 'COP' ? 'pesos' : m.moneda === 'USD' ? 'dólares' : 'euros'}</div>
      <div style="margin-top: 12px; font-weight: 300; font-size: 28px; letter-spacing: -0.04em">${p}%</div>
      <div style="margin-top: 8px">${barra(p, F.COLOR_MONEDA[m.moneda])}</div>
      <div style="margin-top: 8px; font-size: 12px; color: rgba(255,255,255,0.65)">${F.dinero(m.ahorrado, m.moneda)} <span style="opacity: .7">de ${F.dinero(m.objetivo, m.moneda)}</span></div></button>`;
  };
  const puntos = serie(invs, valores, t, desdePeriodo(periodo));

  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/finanzas')}${h1('Inversiones')}${mas('data-nueva', 'Agregar inversión')}</div>
    <section style="margin-top: 18px; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -60px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: ${ORO}; opacity: 0.2; filter: blur(60px)"></div>
      <div style="${MONO}">TOTAL INVERTIDO · EN PESOS</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 46px; letter-spacing: -0.045em">${F.cop(total)}</div>
      ${puestoCop ? `<div style="margin-top: 6px; display: flex; align-items: center; gap: 8px; font-size: 14px"><span style="color: ${ganancia >= 0 ? UP : ROJO}">${ganancia >= 0 ? '▲' : '▼'} ${F.cop(Math.abs(ganancia))} · ${(Math.abs(ganancia) / puestoCop * 100).toFixed(1).replace('.', ',')}%</span><span style="color: rgba(255,255,255,0.55)">sobre lo que has puesto</span></div>` : ''}
      ${invs.length ? `<div style="margin-top: 18px">${grafica(puntos)}</div>
      <div style="margin-top: 6px; display: flex; justify-content: space-between; font-family: 'Geist Mono', monospace; font-size: 10px; color: rgba(255,255,255,0.5)">${etiquetasEje(periodo).map(e => `<span>${e}</span>`).join('')}</div>
      <div style="margin-top: 16px">${periodos(periodo)}</div>` : `<div style="margin-top: 14px; font-size: 14px; color: rgba(255,255,255,0.65)">Agrega tu primera inversión con el botón +.</div>`}
    </section>

    <section style="margin-top: 12px; padding: 18px; ${CARD}">
      <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px"><span style="${MONO}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">POR MONEDA</span><button data-tasas style="font-size: 12px; color: rgba(255,255,255,0.55)">Tasa hoy · US$ ${t.USD.toLocaleString('es-CO')} · € ${t.EUR.toLocaleString('es-CO')}</button></div>
      ${total ? `<div style="margin-top: 14px; display: flex; gap: 3px; height: 12px">${porMoneda.map(x => `<span style="flex: ${x.v}; border-radius: 6px; background: ${F.COLOR_MONEDA[x.m]}"></span>`).join('')}</div>
      <div style="margin-top: 14px; display: flex; flex-direction: column; gap: 10px">${porMoneda.map(x => `<div style="display: flex; align-items: center; gap: 8px; font-size: 13px"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${F.COLOR_MONEDA[x.m]}"></span><span style="flex: 1">${x.m} · ${Math.round(x.v / total * 100)}%</span><span style="color: rgba(255,255,255,0.65)">${F.cop(x.v)}</span></div>`).join('')}</div>` : '<div style="margin-top: 12px; height: 12px; border-radius: 6px; background: rgba(255,255,255,0.08)"></div>'}
    </section>

    ${h2('Mis inversiones', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${invs.length}</span>`)}
    ${invs.length ? `<section style="margin-top: 12px; padding: 4px 18px; ${CARD}">${invs.map(fila).join('')}</section>`
      : `<section style="margin-top: 12px; padding: 22px 18px; ${CARD}; text-align: center; font-size: 14px; color: rgba(255,255,255,0.65)">Fondos, CDT, pensión, divisas… cada una en su moneda.<div class="mt12"><button class="btn primary sm" data-nueva>Agregar inversión</button></div></section>`}

    ${proximos.map(({ i, f }) => `<section style="margin-top: 12px; padding: 16px 18px; ${CARD}; border-color: rgba(201,162,74,0.3); display: flex; align-items: center; gap: 14px">
      <span style="width: 42px; height: 42px; flex: none; border-radius: 14px; background: rgba(201,162,74,0.16); color: #D3B36A; display: grid; place-items: center">${icon('cal', 18)}</span>
      <div style="flex: 1; min-width: 0"><div style="font-size: 15px">Aporte a ${esc(i.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.6)">Toca ${cuando(f) === 'Hoy' ? 'hoy' : 'el ' + fechaCorta(f).toLowerCase()} · ${F.dinero(i.aporte_mensual, i.moneda)}</div></div>
      ${linkOro(`data-aporte="${i.id}"`, 'Registrar')}</section>`).join('')}

    ${h2('Metas de ahorro', linkOro('data-nueva-meta', 'Nueva'))}
    ${metas.length ? `<div style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 10px">${metas.map(meta).join('')}</div>`
      : `<section style="margin-top: 12px; padding: 22px 18px; ${CARD}; text-align: center; font-size: 14px; color: rgba(255,255,255,0.65)">Un viaje, un fondo de emergencia, algo que quieres comprar.<div class="mt12"><button class="btn glass sm" data-nueva-meta>Crear meta</button></div></section>`}
    ${nota('Cada inversión se guarda en su moneda. El total en pesos se recalcula con la tasa del día.')}
  </div>`;

  el.querySelectorAll('[data-nueva]').forEach(b => b.onclick = () => abrirInversion({ alGuardar: refrescar }));
  el.querySelectorAll('[data-nueva-meta]').forEach(b => b.onclick = () => abrirMeta({ alGuardar: refrescar }));
  el.querySelectorAll('[data-meta]').forEach(b => b.onclick = () => abrirMeta({ meta: metas.find(m => m.id === b.dataset.meta), alGuardar: refrescar }));
  el.querySelectorAll('[data-aporte]').forEach(b => b.onclick = () => abrirAporte({ inv: invs.find(i => i.id === b.dataset.aporte), alGuardar: refrescar }));
  el.querySelectorAll('[data-periodo]').forEach(b => b.onclick = () => { location.hash = '#/finanzas/inversiones/' + b.dataset.periodo; });
  el.querySelector('[data-tasas]').onclick = () => abrirTasas({ alGuardar: refrescar });
}

// ===================== Detalle de inversión =====================
async function detalle(el, id, periodo, refrescar) {
  const [inv, t] = await Promise.all([F.inversion(id), F.tasas()]);
  if (!inv) { location.hash = '#/finanzas/inversiones'; return; }
  const [aportes, valores] = await Promise.all([F.aportesDe(id), F.valoresDe(id)]);
  const tasa = F.tasaDe(t, inv.moneda);
  const valor = Number(inv.valor_actual);
  const puesto = aportes.reduce((s, a) => s + Number(a.monto), 0);
  const gan = valor - puesto;
  const ganPct = puesto ? gan / puesto * 100 : 0;
  const puestoCop = aportes.reduce((s, a) => s + Number(a.monto) * Number(a.tasa), 0);
  const ganCop = valor * tasa - puestoCop;
  const porInversion = gan * tasa;
  const porMoneda = ganCop - porInversion;
  const desde = desdePeriodo(periodo);
  const vs = valores.filter(v => v.fecha >= desde).map(v => Number(v.valor));
  const previo = valores.filter(v => v.fecha < desde).pop();
  const puntos = [...(previo ? [Number(previo.valor)] : []), ...vs];
  if (!puntos.length || puntos[puntos.length - 1] !== valor) puntos.push(valor);

  const partes = inv.moneda !== 'COP' && puestoCop ? (() => {
    const a = Math.abs(porInversion), b = Math.abs(porMoneda);
    return `${h2('¿De dónde sale la ganancia?')}
    <section style="margin-top: 12px; padding: 18px; ${CARD}">
      <div style="font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.7)">En pesos ${ganCop >= 0 ? 'ganaste' : 'perdiste'} <b style="color: #F2F2EE; font-weight: 500">${F.cop(Math.abs(ganCop))}</b>. Una parte es la inversión y otra es que ${inv.moneda === 'USD' ? 'el dólar' : 'el euro'} cambió.</div>
      <div style="margin-top: 16px; display: flex; gap: 3px; height: 12px"><span style="flex: ${a || 0.0001}; border-radius: 6px; background: ${UP}"></span><span style="flex: ${b || 0.0001}; border-radius: 6px; background: ${ORO}"></span></div>
      <div style="margin-top: 12px; display: flex; flex-direction: column; gap: 8px; font-size: 13px">
        <div style="display: flex; align-items: center; gap: 8px"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${UP}"></span><span style="flex: 1">Por la inversión</span><span>${F.cop(porInversion)}</span></div>
        <div style="display: flex; align-items: center; gap: 8px"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${ORO}"></span><span style="flex: 1">Porque ${inv.moneda === 'USD' ? 'el dólar' : 'el euro'} cambió</span><span>${F.cop(porMoneda)}</span></div>
      </div>
    </section>`;
  })() : '';

  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; justify-content: space-between">${volver('#/finanzas/inversiones')}${linkOro('data-editar', 'Editar').replace('font-size: 13px', 'font-size: 14px')}</div>
    <div style="margin-top: 18px">${tagMoneda(inv.moneda, F.COLOR_MONEDA[inv.moneda])}</div>
    <h1 style="margin: 6px 0 0; font-weight: 300; font-size: 34px; line-height: 1.05; letter-spacing: -0.04em">${esc(inv.nombre)}</h1>
    <section style="margin-top: 18px; padding: 22px; ${CARD}">
      <div style="${MONO}">VALOR HOY</div>
      <div style="margin-top: 8px; font-weight: 300; font-size: 46px; letter-spacing: -0.045em">${F.dinero(valor, inv.moneda)}</div>
      ${inv.moneda !== 'COP' ? `<div style="font-size: 14px; color: #D3B36A">≈ ${F.cop(valor * tasa)} COP</div>` : ''}
      <div style="margin-top: 18px">${grafica(puntos, { color: ORO })}</div>
      <div style="margin-top: 16px">${periodos(periodo)}</div>
    </section>
    <div style="margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
      ${stat('Has puesto', F.dinero(puesto, inv.moneda), `en ${aportes.length} ${aportes.length === 1 ? 'aporte' : 'aportes'}`)}
      ${stat('Ganancia', F.dinero(gan, inv.moneda, { signo: true }), `${ganPct >= 0 ? '+' : ''}${ganPct.toFixed(1).replace('.', ',')}%`, gan >= 0 ? UP : ROJO)}
    </div>
    ${partes}
    ${h2('Aportes', inv.aporte_mensual ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${F.dinero(inv.aporte_mensual, inv.moneda)} cada mes</span>` : '')}
    ${aportes.length ? `<section style="margin-top: 12px; padding: 4px 18px; ${CARD}">${aportes.map((a, i) => `<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${ORO}"></span><div style="flex: 1"><div style="font-size: 15px">Aporte · ${fechaCorta(a.fecha).replace(/^\S+ /, '')}</div>${inv.moneda !== 'COP' ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">tasa ${Number(a.tasa).toLocaleString('es-CO')}</div>` : ''}</div><div style="text-align: right"><div style="font-size: 15px">${F.dinero(a.monto, inv.moneda)}</div>${inv.moneda !== 'COP' ? `<div style="font-size: 11px; color: rgba(255,255,255,0.55)">${F.cop(a.monto * a.tasa)}</div>` : ''}</div></div>`).join('')}</section>`
      : `<section style="margin-top: 12px; padding: 18px; ${CARD}; font-size: 14px; color: rgba(255,255,255,0.65)">Aún no hay aportes.</section>`}
    <div style="margin-top: 18px; display: flex; gap: 10px">
      <button data-valor style="flex: 1; height: 54px; border-radius: 27px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px">${icon('repeat', 16)}Actualizar valor</button>
      <button data-aporte style="flex: 1; height: 54px; border-radius: 27px; background: ${ACC}; color: #0A0A08; font-size: 15px; font-weight: 600">Registrar aporte</button>
    </div>
  </div>`;
  el.querySelector('[data-editar]').onclick = () => abrirInversion({ inv, alGuardar: refrescar });
  el.querySelector('[data-valor]').onclick = () => abrirValor({ inv, alGuardar: refrescar });
  el.querySelector('[data-aporte]').onclick = () => abrirAporte({ inv, alGuardar: refrescar });
  el.querySelectorAll('[data-periodo]').forEach(b => b.onclick = () => { location.hash = `#/finanzas/inversion/${id}/${b.dataset.periodo}`; });
}
