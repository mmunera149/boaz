// Plan del mes: de dónde sale la plata (salario), a dónde va (fijos, suscripciones, cuotas, ahorro,
// el día a día) y cuánto queda libre para ocio. Con recordatorios y registro de pagos en un toque.
import * as F from '../finanzas.js';
import * as PL from '../plan.js';
import * as Cs from '../cosas.js';
import { esc, icon, hoy, toast, confirmar, openOverlay, fechaCorta, diffDays, parseISO } from '../util.js';
import { ACC, ORO, ROJO, UP, CARD, MONO, LINEA, h1, h2, volver, mas, chip, barra, nota, linkOro } from './estilo.js';
import { numero, fmtInput, encabezado, campo, sel, cerrarCon, abrirMovimiento } from './fin-hojas.js';

export const COLORES = { fijos: ORO, cuotas: '#8A7434', ahorro: '#5E6B3A', diaADia: ACC, ocio: '#CDD17E' };
const textoMes = ({ y, m }) => `${y}-${String(m + 1).padStart(2, '0')}`;
const pct = (a, b) => b > 0 ? Math.round(a / b * 100) : 0;
const corto = s => fechaCorta(s).replace(/ \S+$/, '');   // "Dom 6"
const cuandoDias = d => d < -1 ? `hace ${-d} días` : d === -1 ? 'ayer' : d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`;

// Barra apilada con la distribución del mes
export function distribucion(p, { alto = 14, leyenda = true, unaColumna = false } = {}) {
  const ocioLibre = Math.max(0, p.ocio.disponible);
  const partes = [
    ['fijos', 'Fijos y suscripciones', p.fijos.total],
    ['cuotas', 'Cuotas', p.cuotas.total],
    ['ahorro', 'Ahorro e inversión', p.ahorro.total],
    ['diaADia', 'Día a día', p.diaADia.total],
    ['ocio', 'Para ocio', ocioLibre],
  ].filter(x => x[2] > 0);
  const total = Math.max(p.ingresos.base, partes.reduce((s, x) => s + x[2], 0)) || 1;
  const falta = p.ocio.disponible < 0 ? -p.ocio.disponible : 0;
  return `<div style="display: flex; gap: 3px; height: ${alto}px">${partes.map(([k, n, v]) => `<span title="${n} · ${F.cop(v)}" style="flex: ${v / total}; min-width: 4px; border-radius: ${alto / 2}px; background: ${COLORES[k]}"></span>`).join('')}${falta ? `<span title="Te faltan ${F.cop(falta)}" style="flex: ${falta / total}; min-width: 4px; border-radius: ${alto / 2}px; background: repeating-linear-gradient(45deg, ${ROJO} 0 4px, transparent 4px 8px); border: 1px solid ${ROJO}"></span>` : ''}</div>
  ${leyenda ? `<div class="plan-leyenda${unaColumna ? ' uno' : ''}" style="margin-top: 14px">${partes.map(([k, n, v]) => `<div style="display: flex; align-items: center; gap: 8px; font-size: 13px; min-width: 0"><span style="width: 8px; height: 8px; flex: none; border-radius: 50%; background: ${COLORES[k]}"></span><span style="flex: 1; min-width: 0; color: rgba(255,255,255,0.75); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${n}</span><span>${F.cop(v)}</span><span style="width: 36px; text-align: right; font-size: 11px; color: rgba(255,255,255,0.5)">${pct(v, p.ingresos.base)}%</span></div>`).join('')}</div>` : ''}`;
}

// Panel compacto para el resumen de Finanzas
export function panelResumen(p) {
  const sinPlan = !p.ingresos.recs.length && !p.fijos.recs.length;
  const q = p.ocio.queda;
  return `<section class="panel" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><h3 style="margin: 0; font-weight: 400; font-size: 17px; letter-spacing: -0.01em">Plan del mes</h3><a href="#/finanzas/plan" style="font-size: 13px; color: #D3B36A">${sinPlan ? 'Armar' : 'Ver plan'}</a></div>
    ${sinPlan ? `<div style="margin-top: 12px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">Agrega tu salario, tus gastos fijos y tus suscripciones. Boaz calcula lo que normalmente gastas y te dice cuánto te queda libre para ocio.</div>
      <a href="#/finanzas/plan" style="margin-top: 14px; display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 16px; border-radius: 19px; background: ${ACC}; color: #10110C; font-size: 13px; font-weight: 600">${icon('plus', 14, 2)}Armar mi plan</a>` : `
    <div style="margin-top: 14px; ${MONO}">${p.caja ? 'LIBRE PARA OCIO · HASTA FIN DE MES' : 'LIBRE PARA OCIO'}</div>
    <div style="margin-top: 4px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap"><span style="font-weight: 300; font-size: 34px; letter-spacing: -0.04em; color: ${q < 0 ? ROJO : '#F2F2EE'}">${F.cop(q)}</span>${p.esActual && q > 0 ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">≈ ${F.cop(p.ocio.porDia)} por día</span>` : ''}</div>
    <div style="margin-top: 14px">${distribucion(p, { alto: 10, unaColumna: true })}</div>
    <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
      ${p.caja ? `${mini('Tienes hoy', millones(p.caja.tienes), p.caja.porEntrar ? `+ ${millones(p.caja.porEntrar)} por llegar` : 'en tus cuentas')}
      ${mini('Por pagar', millones(p.caja.porPagarFijos + p.caja.porPagarCuotas + p.caja.ahorroPend + p.caja.reserva), 'hasta fin de mes')}
      ${mini('Día a día', millones(p.caja.diaFalta), 'lo que falta normal')}` : `${mini('Entra', millones(p.ingresos.base), p.ingresos.recs.length ? `llegó ${pct(p.ingresos.llegado, p.ingresos.esperado)}%` : 'promedio')}
      ${mini('Fijos', millones(p.fijos.total + p.cuotas.total), `pagado ${pct(p.fijos.pagado + p.cuotas.creditos.filter(x => x.pagada).reduce((s, x) => s + x.valor, 0) + p.cuotas.compras, p.fijos.total + p.cuotas.total)}%`)}
      ${mini('Día a día', millones(p.diaADia.gastado), `de ${millones(p.diaADia.total)}`)}`}
    </div>`}
  </section>`;
}
const cuenta = (l, v, signo, sub, href) => `<${href ? `button type="button" data-cuadrar` : 'div'} style="width: 100%; text-align: left; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 0; color: #F2F2EE; border-top: 1px solid rgba(255,255,255,0.06)" class="pl-cta"><span style="min-width: 0"><span style="display: block; font-size: 13px">${l}</span>${sub ? `<span style="display: block; font-size: 11px; line-height: 1.35; color: rgba(255,255,255,0.5)">${esc(sub)}</span>` : ''}</span><span style="flex: none; font-size: 14px; color: ${signo === '+' ? UP : 'rgba(255,255,255,0.85)'}">${signo} ${F.cop(Math.abs(v))}</span></${href ? 'button' : 'div'}>`;
const millones = v => Math.abs(v) >= 1e6 ? `$${(v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M` : F.cop(v);
const mini = (l, v, s) => `<div style="padding: 10px 12px; border-radius: 16px; background: rgba(255,255,255,0.05); min-width: 0"><div style="font-size: 11px; color: rgba(255,255,255,0.6)">${l}</div><div style="margin-top: 2px; font-size: 15px; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${v}</div><div style="font-size: 10px; line-height: 1.3; color: rgba(255,255,255,0.5)">${s}</div></div>`;

// ===================== Pantalla =====================
export async function renderPlan(el, mesTxt, refrescar) {
  const mes = mesTxt && /^\d{4}-\d{2}$/.test(mesTxt) ? (([y, m]) => ({ y, m: m - 1 }))(mesTxt.split('-').map(Number)) : F.mesDe();
  const { recs, movs, t, cats, ctas, creds, pagosCred, invs, plan: p } = await PL.cargar(mes);
  const faltan = PL.faltanDatos({ creds, pagosCred, ctas, movs });
  const aj = await Cs.ajustes();
  const hoyF = hoy();
  const esActual = p.esActual;
  const sinPlan = !recs.length;

  // ----- Hero -----
  const q = p.ocio.queda;
  const k = p.caja;
  const usoOcio = p.ocio.disponible > 0 ? p.ocio.gastado / p.ocio.disponible * 100 : p.ocio.gastado ? 100 : 0;
  const estado = k ? (q < 0
      ? `<span style="color: ${ROJO}">No te alcanza: lo que falta pagar supera lo que tienes y lo que te falta recibir por ${F.cop(-q)}.</span>`
      : `${p.diasQuedan === 1 ? 'Queda 1 día' : `Quedan ${p.diasQuedan} días`}: puedes gastar unos <b style="font-weight: 500; color: #F2F2EE">${F.cop(p.ocio.porDia)}</b> por día en ocio sin descuadrarte.`)
    : p.ocio.disponible < 0
    ? `<span style="color: ${ROJO}">Tu plan no alcanza: los gastos esperados superan lo que entra por ${F.cop(-p.ocio.disponible)}.</span>`
    : q < 0 ? `<span style="color: ${ROJO}">Te pasaste ${F.cop(-q)} en ocio este mes.</span>`
    : esActual && p.ocio.ritmo > p.ocio.disponible * 1.05 && p.diaHoy >= 5 ? `<span style="color: #D3B36A">A este ritmo gastarías ${F.cop(p.ocio.ritmo)} en ocio, más de lo que tienes.</span>`
    : esActual ? `Vas bien. ${p.diasQuedan === 1 ? 'Queda 1 día' : `Quedan ${p.diasQuedan} días`}: puedes gastar unos <b style="font-weight: 500; color: #F2F2EE">${F.cop(p.ocio.porDia)}</b> por día en ocio.`
    : p.futuro ? 'Así se ve el mes si todo sigue igual.' : '';
  const nSal = p.ingresos.occ.length;
  const hero = `<section class="pl-hero" style="padding: 24px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
    <div aria-hidden="true" style="position: absolute; z-index: -1; right: -80px; top: -90px; width: 260px; height: 260px; border-radius: 50%; background: #CDD17E; opacity: 0.12; filter: blur(70px)"></div>
    <div style="${MONO}">LIBRE PARA OCIO · ${k ? `HASTA EL ${p.diasMes} DE ${F.nombreMes(mes).split(' ')[0].toUpperCase()}` : F.nombreMes(mes).toUpperCase()}</div>
    <div style="margin-top: 8px; font-weight: 300; font-size: 52px; line-height: 1; letter-spacing: -0.05em; color: ${q < 0 ? ROJO : '#F2F2EE'}">${F.cop(q)}</div>
    ${k ? `<div style="margin-top: 12px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">${estado}</div>
    <div style="margin-top: 16px; padding: 4px 16px; border-radius: 20px; background: rgba(255,255,255,0.04)">
      ${cuenta('Tienes hoy para gastar', k.tienes, '+', `${k.detalle.map(x => `${x.c.nombre} ${F.cop(x.v)}`).join(' + ')}${k.guardadas.length ? ` · no cuento lo guardado (${F.cop(k.guardadas.reduce((s, x) => s + x.v, 0))})` : ''}`, 'cuadrar')}
      ${k.porEntrar ? cuenta('Te falta recibir', k.porEntrar, '+', `${k.nEntrar} ${k.nEntrar === 1 ? 'pago' : 'pagos'} de tu salario este mes`) : ''}
      ${k.porPagarFijos ? cuenta('Falta pagar de fijos y suscripciones', k.porPagarFijos, '−', `${k.nFijos} ${k.nFijos === 1 ? 'pago' : 'pagos'}`) : ''}
      ${k.porPagarCuotas ? cuenta('Cuotas y tarjetas que vencen este mes', k.porPagarCuotas, '−', [...k.cuotasPend.map(x => x.c.nombre), ...k.tarjetas.map(x => `Tarjeta ${x.c.nombre}`)].join(', ')) : ''}
      ${k.reserva ? cuenta(`Guardar para el inicio de ${PL.MESES[p.sig.m]}`, k.reserva, '−', `${k.reservaItems.map(x => `${x.nombre} (${corto(x.fecha).toLowerCase()})`).join(', ')} · antes de tu primer salario${k.primerSig ? ` del ${corto(k.primerSig).toLowerCase()}` : ''}`) : ''}
      ${k.ahorroPend ? cuenta('Ahorro que falta', k.ahorroPend, '−', 'aportes del mes') : ''}
      ${k.diaFalta ? cuenta('Día a día que falta', k.diaFalta, '−', 'comida, transporte… lo normal hasta fin de mes') : ''}
      <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 12px 0; border-top: 1px solid rgba(255,255,255,0.18)"><span style="font-size: 14px">Queda para ocio</span><span style="font-size: 16px; color: ${q < 0 ? ROJO : '#CDD17E'}">${F.cop(q)}</span></div>
    </div>
    <div style="margin-top: 10px; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.55)">Si gastas en ocio, baja tu saldo y baja esto. Si gastas de más en lo necesario, también. Lo que tocaba antes de que lo agregaras al plan se da por pagado.</div>` : `
    <div style="margin-top: 8px; font-size: 13px; color: rgba(255,255,255,0.6)">${p.ocio.disponible > 0 ? `de ${F.cop(p.ocio.disponible)} que te deja tu plan · llevas ${F.cop(p.ocio.gastado)}` : 'después de fijos, cuotas, ahorro y el día a día'}</div>
    ${p.ocio.disponible > 0 ? `<div style="margin-top: 12px">${barra(usoOcio, usoOcio > 100 ? ROJO : usoOcio > 80 ? ORO : '#CDD17E')}</div>` : ''}
    <div style="margin-top: 12px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.7)">${estado}</div>`}
    <div style="margin-top: 22px; display: flex; justify-content: space-between; align-items: baseline; gap: 10px"><span style="${MONO}">${k ? 'CÓMO SE REPARTE EL MES COMPLETO' : 'CÓMO SE REPARTE LO QUE ENTRA'}</span><span style="font-size: 13px">${F.cop(p.ingresos.base)}</span></div>
    <div style="margin-top: 10px">${distribucion(p)}</div>
    <div style="margin-top: 12px; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.55)">${p.ingresos.recs.length ? `Entra ${F.cop(p.ingresos.esperado)} de tus ingresos fijos${nSal ? ` (${nSal} ${nSal === 1 ? 'pago' : 'pagos'} este mes)` : ''}${p.ingresos.extra ? ` + ${F.cop(p.ingresos.extra)} extra` : ''}.` : p.ingresos.promIng ? `Sin salario registrado: uso tu promedio de ingresos de los últimos meses.` : 'Agrega tu salario para que el plan sea exacto.'} El día a día usa lo que normalmente gastas${p.diaADia.mesesCon ? ` (promedio de ${p.diaADia.mesesCon} ${p.diaADia.mesesCon === 1 ? 'mes' : 'meses'})` : ''} o tu tope si lo definiste.</div>
  </section>`;


  // ----- Cada pago de tu salario -----
  const semana = await seccionPorPago({ recs, movs, creds, pagosCred, ctas, invs, t, p, aj, hoyF, faltan });

  // ----- Ingresos -----
  const pillSalario = o => {
    const d = diffDays(o.fecha, hoyF);
    if (o.mov) return `<span title="Llegó ${F.cop(o.valor)}" style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(140,154,85,0.22); border: 1px solid rgba(140,154,85,0.5); font-size: 12px">${icon('check', 13, 2.2)}${corto(o.fecha)}</span>`;
    if (o.pagado) return `<button data-registrar="${o.r.id}|${o.fecha}" style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; border: 1px solid ${ORO}; color: #D3B36A; font-size: 12px">${corto(o.fecha)} · llegó ${millones(o.pagado)}</button>`;
    if (d <= 0) return `<button data-registrar="${o.r.id}|${o.fecha}" style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; border: 1px solid ${ORO}; color: #D3B36A; font-size: 12px">${corto(o.fecha)} · ¿Llegó?</button>`;
    return `<span style="display: inline-flex; align-items: center; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.55); font-size: 12px">${corto(o.fecha)}</span>`;
  };
  const ingresos = `<section class="pl-ing" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center"><h3 style="margin: 0; font-weight: 400; font-size: 17px">Lo que entra</h3>${linkOro('data-nuevo="salario"', '+ Ingreso fijo')}</div>
    ${p.ingresos.recs.length ? p.ingresos.recs.map((r, k) => {
      const occ = p.ingresos.occ.filter(o => o.r.id === r.id);
      const total = occ.reduce((s, o) => s + o.valor, 0), llego = occ.filter(o => o.mov).reduce((s, o) => s + o.valor, 0);
      return `<div style="padding: 14px 0 4px; ${k ? LINEA : ''}">
        <button data-editar="${r.id}" style="width: 100%; display: flex; align-items: center; gap: 12px; text-align: left; color: #F2F2EE">${chip('ingreso', 38, 12, `color: ${UP}`)}<div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(r.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${PL.cadaCuanto(r)} · ${F.dinero(r.monto, r.moneda)}</div></div><div style="text-align: right"><div style="font-size: 15px; color: ${UP}">${F.cop(total)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.5)">llegó ${F.cop(llego)}</div></div></button>
        ${occ.length ? `<div style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px">${occ.map(pillSalario).join('')}</div>` : `<div style="margin-top: 8px; font-size: 12px; color: rgba(255,255,255,0.5)">No toca este mes.</div>`}
      </div>`;
    }).join('') : `<div style="margin-top: 12px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.65)">¿Cada cuánto te pagan? Agrégalo (por ejemplo, cada domingo) y Boaz calcula cuánto entra cada mes, contando cuántos domingos trae.</div>
      <button data-nuevo="salario" style="margin-top: 14px; height: 40px; padding: 0 18px; border-radius: 20px; background: ${ACC}; color: #10110C; font-size: 13px; font-weight: 600">Agregar mi salario</button>`}
    ${p.ingresos.extra ? `<div style="margin-top: 10px; padding-top: 10px; ${LINEA} display: flex; justify-content: space-between; font-size: 13px"><span style="color: rgba(255,255,255,0.6)">Ingresos extra este mes</span><span style="color: ${UP}">${F.cop(p.ingresos.extra)}</span></div>` : ''}
    ${calendario(p, hoyF)}
  </section>`;

  // ----- Fijos y suscripciones -----
  const filaFijo = (r, k) => {
    const occ = p.fijos.occ.filter(o => o.r.id === r.id);
    const pend = occ.find(o => !o.mov);
    const pagado = occ.length && !pend;
    const d = pend ? diffDays(pend.fecha, hoyF) : null;
    const tono = pend && d < 0 ? ORO : pend && d <= 3 ? ORO : null;
    const antesPlan = !occ.length && esActual ? PL.fechasEnMes(r, p.mes).filter(f => f < PL.desdeDia(r)) : [];
    const sub = PL.esRepartido(r) ? (pend ? `Se va gastando · llevas ${F.cop(pend.pagado)} de ${F.cop(pend.esperado)}` : `<span style="color: ${UP}">Completo este mes</span>`)
      : antesPlan.length ? `Tocaba el ${corto(antesPlan[0]).toLowerCase()}, antes de agregarlo · <span style="color: ${UP}">se dio por pagado</span>`
      : !occ.length ? `${PL.cadaCuanto(r)} · no toca este mes`
      : pagado ? `<span style="color: ${UP}">Pagado</span> · ${PL.cadaCuanto(r).toLowerCase()}`
      : pend.anterior && d >= 0 ? `<span style="color: #D3B36A">Toca ${cuandoDias(d)}</span> · se cubre con la plata del mes anterior`
      : pend.pagado ? `<span style="color: #D3B36A" title="Pagaste ${F.cop(pend.pagado)}">Faltan ${F.cop(pend.falta)}</span>`
      : d < 0 ? `<span style="color: #D3B36A">Tocaba ${cuandoDias(d)} · ¿ya lo pagaste?</span>`
      : `<span style="${tono ? 'color: #D3B36A' : ''}">${d <= 7 ? `Toca ${cuandoDias(d)}` : `Toca el ${corto(pend.fecha).toLowerCase()}`}</span> · ${PL.cadaCuanto(r).toLowerCase()}`;
    return `<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; ${k ? LINEA : ''}">
      <button data-editar="${r.id}" style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; text-align: left; color: #F2F2EE">${chip(pagado ? 'check' : PL.iconoClase(r), 38, 12, pagado ? `color: ${UP}` : tono ? 'color: #D3B36A' : '')}<div style="flex: 1; min-width: 0"><div style="font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(r.nombre)}</div><div style="font-size: 12px; line-height: 1.35; color: rgba(255,255,255,0.55)">${sub}</div></div></button>
      <div style="text-align: right; flex: none"><div style="font-size: 15px">${F.dinero(r.monto, r.moneda)}</div>${pend?.pagado ? `<div style="margin-top: 5px; width: 64px; margin-left: auto">${barra(pct(pend.pagado, pend.esperado), ACC)}</div>` : r.moneda !== 'COP' ? `<div style="font-size: 11px; color: rgba(255,255,255,0.5)">≈ ${F.cop(Number(r.monto) * F.tasaDe(t, r.moneda))}</div>` : ''}</div>
      ${antesPlan.length ? `<button data-nopague="${r.id}|${antesPlan[0]}" style="flex: none; height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(255,255,255,0.08); color: #F2F2EE; font-size: 12px">No lo he pagado</button>` : ''}
      ${pend ? `<button data-registrar="${r.id}|${pend.fecha}" style="flex: none; height: 32px; padding: 0 14px; border-radius: 16px; ${tono ? `background: ${ACC}; color: #10110C; font-weight: 600` : 'background: rgba(255,255,255,0.08); color: #F2F2EE'}; font-size: 12px">${PL.esRepartido(r) ? 'Anotar' : pend.pagado ? 'Abonar' : 'Pagar'}</button>` : ''}
    </div>`;
  };
  const fijosR = p.fijos.recs.filter(r => r.clase !== 'suscripcion');
  const subsR = p.fijos.recs.filter(r => r.clase === 'suscripcion');
  const subsMes = subsR.reduce((s, r) => s + PL.alMes(r, t), 0);
  const fijos = `<section class="pl-fijos" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center"><h3 style="margin: 0; font-weight: 400; font-size: 17px">Fijos y suscripciones</h3><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${F.cop(p.fijos.pagado)} de ${F.cop(p.fijos.total)}</span></div>
    <div style="margin-top: 12px">${barra(pct(p.fijos.pagado, p.fijos.total), ACC)}</div>
    <div style="margin-top: 16px; display: flex; justify-content: space-between; align-items: baseline"><span style="${MONO}">GASTOS FIJOS</span>${linkOro('data-nuevo="fijo"', '+ Agregar')}</div>
    ${fijosR.length ? fijosR.map(filaFijo).join('') : `<div style="padding: 12px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Casa, arriendo, servicios, internet, celular, gimnasio…</div>`}
    <div style="margin-top: 10px; display: flex; justify-content: space-between; align-items: baseline"><span style="${MONO}">SUSCRIPCIONES</span>${linkOro('data-nuevo="suscripcion"', '+ Agregar')}</div>
    ${subsR.length ? subsR.map(filaFijo).join('') + `<div style="margin-top: 4px; padding: 10px 14px; border-radius: 16px; background: rgba(255,255,255,0.05); font-size: 12px; color: rgba(255,255,255,0.7)">Tus suscripciones te cuestan <b style="font-weight: 500; color: #F2F2EE">${F.cop(subsMes)}</b> al mes · <b style="font-weight: 500; color: #F2F2EE">${F.cop(subsMes * 12)}</b> al año</div>` : `<div style="padding: 12px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">iCloud, Spotify, Netflix, apps…</div>`}
  </section>`;

  // ----- Cuotas y ahorro -----
  const cuotasHtml = [
    ...p.cuotas.creditos.map(x => `<a href="#/finanzas/credito/${x.c.id}" style="display: flex; align-items: center; gap: 12px; padding: 12px 0; color: #F2F2EE">${chip(x.pagada ? 'check' : 'banco', 36, 12, x.pagada ? `color: ${UP}` : '')}<div style="flex: 1; min-width: 0"><div style="font-size: 14px">Cuota ${esc(x.c.nombre)}</div><div style="font-size: 12px; color: ${x.pagada ? UP : 'rgba(255,255,255,0.55)'}">${x.pagada ? 'Pagada' : `Toca el ${corto(x.fecha).toLowerCase()}`}${x.anterior ? ' · sale de la plata del mes anterior' : ''}</div></div><span style="font-size: 14px">${F.cop(x.valor)}</span></a>`),
    ...(p.cuotas.compras ? [`<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0">${chip('cuotas', 36, 12)}<div style="flex: 1; min-width: 0"><div style="font-size: 14px">Compras a cuotas</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${p.cuotas.nCompras} ${p.cuotas.nCompras === 1 ? 'compra' : 'compras'} con tarjeta</div></div><span style="font-size: 14px">${F.cop(p.cuotas.compras)}</span></div>`] : []),
    ...(p.fijos.reserva.length || p.cuotas.reserva.length ? [`<div style="padding: 12px 0"><div style="${MONO}">PARA EL INICIO DE ${PL.MESES[p.sig.m].toUpperCase()}</div><div style="margin-top: 4px; font-size: 12px; line-height: 1.45; color: rgba(255,255,255,0.55)">Se pagan antes de tu primer salario${p.primerIngresoSig ? ` (${corto(p.primerIngresoSig).toLowerCase()})` : ''}, así que se guardan de este mes.</div>${[...p.cuotas.reserva.map(x => [`Cuota ${x.c.nombre}`, x.fecha, x.valor, x.pagada]), ...p.fijos.reserva.map(o => [o.r.nombre, o.fecha, o.valor, !!o.mov])].map(([n, f, v, ok]) => `<div style="margin-top: 8px; display: flex; justify-content: space-between; gap: 10px; font-size: 13px"><span>${esc(n)} <span style="color: rgba(255,255,255,0.5)">· ${corto(f).toLowerCase()}</span>${ok ? ` <span style="color: ${UP}">· listo</span>` : ''}</span><span>${F.cop(v)}</span></div>`).join('')}</div>`] : []),
    ...ctas.filter(c => c.tipo === 'tarjeta').map(c => ({ c, e: F.estadoTarjeta(c, movs, t, hoyF) })).filter(x => x.e && (x.e.faltaTotal > 0 || x.e.vencida)).map(({ c, e }) => `<a href="#/finanzas" style="display: flex; align-items: center; gap: 12px; padding: 12px 0; color: #F2F2EE">${chip('tarjeta', 36, 12, e.vencida ? `color: ${ROJO}` : '')}<div style="flex: 1; min-width: 0"><div style="font-size: 14px">Tarjeta ${esc(c.nombre)}</div><div style="font-size: 12px; color: ${e.vencida ? ROJO : 'rgba(255,255,255,0.55)'}">${e.vencida ? 'Pago vencido' : `Paga el ${corto(e.pago).toLowerCase()}`} · mínimo ${F.dinero(e.faltaMinimo, c.moneda)}</div></div><div style="text-align: right"><div style="font-size: 14px">${F.dinero(e.faltaTotal, c.moneda)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.5)">total</div></div></a>`),
    ...p.ahorro.items.map(x => `<a href="#/finanzas/inversion/${x.i.id}" style="display: flex; align-items: center; gap: 12px; padding: 12px 0; color: #F2F2EE">${chip(x.hecho ? 'check' : 'invest', 36, 12, x.hecho ? `color: ${UP}` : '')}<div style="flex: 1; min-width: 0"><div style="font-size: 14px">Aporte ${esc(x.i.nombre)}</div><div style="font-size: 12px; color: ${x.hecho ? UP : 'rgba(255,255,255,0.55)'}">${x.hecho ? 'Hecho' : 'Ahorro del mes'}</div></div><span style="font-size: 14px">${F.cop(x.valor)}</span></a>`),
  ];
  const cuotas = `<section class="pl-cuotas" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center"><h3 style="margin: 0; font-weight: 400; font-size: 17px">Cuotas, tarjetas y ahorro</h3><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${F.cop(p.cuotas.total + p.ahorro.total)}</span></div>
    ${semana.html ? '' : avisoFaltan(faltan)}
    ${cuotasHtml.length ? `<div style="margin-top: 4px">${cuotasHtml.map((h, i) => i ? h.replace('padding: 12px 0', `padding: 12px 0; ${LINEA}`) : h).join('')}</div>` : `<div style="margin-top: 12px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Aquí aparecen las cuotas de tus créditos, las compras a cuotas y los aportes de tus inversiones.</div>`}
  </section>`;

  // ----- Día a día -----
  const filaVar = (x, i) => {
    const ref = x.proy || x.gastado;
    const pc = ref ? x.gastado / ref * 100 : 0;
    const color = !x.proy ? 'rgba(255,255,255,0.25)' : pc > 100 ? ROJO : pc > 85 ? ORO : ACC;
    const marca = esActual && x.proy ? Math.min(100, p.diaHoy / p.diasMes * 100) : null;
    const pasa = esActual && p.diaHoy >= 5 && x.proy && x.ritmo > x.proy * 1.1;
    const n = x.gastado > x.proy && x.proy ? `<span style="color: ${ROJO}">Te pasaste ${F.cop(x.gastado - x.proy)} · sale del ocio</span>`
      : pasa ? `<span style="color: #D3B36A">A este ritmo llegarías a ${F.cop(Math.round(x.ritmo / 1000) * 1000)}</span>`
      : x.fuente === 'tope' ? `Tu tope ${F.cop(x.tope)}${x.normal ? ` · normalmente ${F.cop(x.normal)}` : ''}`
      : x.fuente === 'historial' ? `Normalmente ${F.cop(x.normal)} al mes` : 'Sin historial todavía';
    return `<div style="padding: 13px 0; ${i ? LINEA : ''}">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px">${chip(x.c.icono || 'otros', 34, 11)}
        <div style="flex: 1; min-width: 0"><div style="font-size: 14px">${esc(x.c.nombre)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.55)">${n}</div></div>
        <div style="text-align: right"><div style="font-size: 14px">${F.cop(x.gastado)}</div>${x.proy ? `<div style="font-size: 11px; color: rgba(255,255,255,0.5)">de ${F.cop(x.proy)}</div>` : ''}</div></div>
      <div style="position: relative">${barra(pc, color)}${marca !== null ? `<span title="Hoy" style="position: absolute; left: ${marca}%; top: -3px; width: 2px; height: 12px; border-radius: 1px; background: rgba(255,255,255,0.5)"></span>` : ''}</div>
    </div>`;
  };
  const diaADia = `<section class="pl-dia" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><h3 style="margin: 0; font-weight: 400; font-size: 17px">Día a día</h3><span style="display: flex; gap: 14px; align-items: baseline">${linkOro('data-grupos', 'Qué es ocio')}<a href="#/finanzas/presupuesto" style="font-size: 13px; color: #D3B36A">Topes</a></span></div>
    <div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.55)">Comida, transporte, salud… lo necesario que no es fijo. La rayita blanca marca hasta dónde va el mes.</div>
    ${p.diaADia.filas.length ? `<div style="margin-top: 6px">${p.diaADia.filas.map(filaVar).join('')}</div>` : `<div style="margin-top: 12px; font-size: 13px; color: rgba(255,255,255,0.6)">A medida que registres gastos, aquí verás cuánto llevas frente a lo normal.</div>`}
  </section>`;

  // ----- Ocio -----
  const ocio = `<section class="pl-ocio" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center"><h3 style="margin: 0; font-weight: 400; font-size: 17px">Ocio y gustos</h3><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${F.cop(p.ocio.gastado)} de ${F.cop(Math.max(0, p.ocio.disponible))}</span></div>
    ${p.ocio.normal ? `<div style="margin-top: 6px; font-size: 12px; color: rgba(255,255,255,0.55)">Normalmente gastas ${F.cop(p.ocio.normal)} al mes en ocio${p.ocio.disponible > 0 ? (p.ocio.normal > p.ocio.disponible ? ` · <span style="color: #D3B36A">más de lo que te deja el plan</span>` : ` · <span style="color: ${UP}">te alcanza</span>`) : ''}</div>` : ''}
    ${p.ocio.filas.length ? `<div style="margin-top: 6px">${p.ocio.filas.map((x, i) => `<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}">${chip(x.c.icono || 'ocio', 34, 11)}<div style="flex: 1; min-width: 0"><div style="font-size: 14px">${esc(x.c.nombre)}</div>${x.normal ? `<div style="font-size: 11px; color: rgba(255,255,255,0.5)">normalmente ${F.cop(x.normal)}</div>` : ''}</div><span style="font-size: 14px">${F.cop(x.gastado)}</span></div>`).join('')}</div>`
      : `<div style="margin-top: 12px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">Marca cuáles categorías son de ocio (salidas, restaurantes, compras por gusto…) con “Qué es ocio”.</div>`}
  </section>`;

  el.innerHTML = `<div class="screen fin fin-res">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/finanzas')}${h1('Plan del mes')}${mas('data-nuevo-menu', 'Agregar ingreso o gasto fijo')}</div>
    <div style="margin-top: 14px; display: flex; align-items: center; gap: 10px; font-size: 14px; color: rgba(255,255,255,0.75)">
      <a href="#/finanzas/plan/${textoMes(F.sumarMes(mes, -1))}" aria-label="Mes anterior" style="opacity: .6; color: inherit; display: grid">${icon('back', 16)}</a><span>${F.nombreMes(mes)}</span><a href="#/finanzas/plan/${textoMes(F.sumarMes(mes, 1))}" aria-label="Mes siguiente" style="opacity: .6; color: inherit; display: grid">${icon('next', 16)}</a>
      ${esActual ? '' : `<a href="#/finanzas/plan" style="margin-left: auto; font-size: 13px; color: #D3B36A">Volver a este mes</a>`}
    </div>
    ${PL.sinTabla() ? `<section role="alert" style="margin-top: 14px; padding: 14px 16px; border-radius: 22px; background: rgba(201,162,74,0.12); border: 1px solid rgba(201,162,74,0.45); font-size: 13px; line-height: 1.5">Falta un paso en Supabase para guardar tu salario y tus gastos fijos. Ejecuta el código del plan del mes en el SQL Editor.</section>` : ''}
    ${sinPlan ? `<section style="margin-top: 14px; padding: 18px; border-radius: 24px; border: 1px dashed rgba(255,255,255,0.2); font-size: 14px; line-height: 1.55; color: rgba(255,255,255,0.75)"><b style="font-weight: 500; color: #F2F2EE">Así funciona:</b> agrega lo que entra (tu salario) y lo que sale fijo cada mes (casa, gimnasio, suscripciones). Boaz suma tus cuotas y ahorros, calcula lo que normalmente gastas en el día a día, y lo que sobra es tu plata libre para ocio. Cuando un pago se acerque te lo recuerda, y lo registras con un toque.</section>` : ''}
    <div class="plan-grid">
      ${hero}${ingresos}${semana.html}${fijos}${cuotas}${diaADia}${ocio}
    </div>
    ${nota('Un pago fijo se marca como pagado cuando registras un gasto con el mismo nombre cerca de su fecha. Con “Pagar” lo registras en un toque, todo o una parte: los abonos se suman hasta completar.')}
  </div>`;

  const nuevo = clase => abrirRecurrente({ clase, alGuardar: refrescar });
  el.querySelectorAll('[data-nuevo]').forEach(b => b.onclick = () => nuevo(b.dataset.nuevo));
  el.querySelector('[data-nuevo-menu]').onclick = () => elegirClase(nuevo);
  el.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => abrirRecurrente({ rec: recs.find(r => r.id === b.dataset.editar), occ: p.fijos.occ.filter(o => o.r.id === b.dataset.editar), alGuardar: refrescar }));
  // Algo que tocaba antes de armar el plan y que en realidad no has pagado: el plan lo empieza a contar desde esa fecha
  el.querySelectorAll('[data-nopague]').forEach(b => b.onclick = async () => {
    const [id, fecha] = b.dataset.nopague.split('|');
    b.disabled = true;
    try { await PL.guardarRecurrente({ id, creado_en: `${fecha}T00:00:00Z` }); toast('Listo: queda pendiente'); refrescar(); }
    catch (e) { console.error(e); toast('No se pudo cambiar'); b.disabled = false; }
  });
  el.querySelectorAll('[data-registrar]').forEach(b => b.onclick = async () => {
    const [id, fecha] = b.dataset.registrar.split('|');
    const o = [...p.ingresos.occ, ...p.fijos.occ].find(x => x.r.id === id && x.fecha === fecha);
    if (o) abrirPago({ o, t, alGuardar: refrescar });
  });
  enlazarCalendario(el, p, hoyF);
  semana.enlazar(el, refrescar);
  enlazarFaltan(el, { creds, ctas, refrescar });
  el.querySelectorAll('[data-cuadrar]').forEach(b => b.addEventListener('click', async () => { const ctas = await F.cuentas(); abrirCuadrar({ ctas, saldos: await F.saldos(ctas, t), t, alGuardar: refrescar }); }));
  el.querySelector('[data-grupos]')?.addEventListener('click', () => abrirGrupos({ cats, alGuardar: refrescar }));
}

// Aviso: créditos y tarjetas que no se pueden contar porque les falta un dato
const avisoFaltan = faltan => faltan.length ? `<div role="alert" style="margin-top: 14px; padding: 14px 16px; border-radius: 20px; background: rgba(201,162,74,0.12); border: 1px solid rgba(201,162,74,0.45)">
  <div style="font-size: 14px; line-height: 1.45">${faltan.length === 1 ? 'Esto no se está contando' : 'Estos no se están contando'} porque les falta un dato:</div>
  ${faltan.map(x => `<div style="margin-top: 10px; display: flex; align-items: center; gap: 10px"><div style="flex: 1; min-width: 0; font-size: 13px; line-height: 1.4"><b style="font-weight: 500">${x.tipo === 'tarjeta' ? 'Tarjeta ' : ''}${esc(x.nombre)}</b><span style="color: rgba(255,255,255,0.65)"> · falta ${x.falta.join(' y ')}</span></div><button type="button" data-completar="${x.tipo}|${x.id}" style="flex: none; height: 32px; padding: 0 14px; border-radius: 16px; background: ${ACC}; color: #10110C; font-size: 12px; font-weight: 600">Completar</button></div>`).join('')}
  <a href="#/revisar" style="display: inline-block; margin-top: 12px; font-size: 13px; color: #D3B36A">Revisar todos mis datos →</a>
</div>` : '';
function enlazarFaltan(root, { creds, ctas, refrescar }) {
  root.querySelectorAll('[data-completar]').forEach(b => b.addEventListener('click', async () => {
    const [tipo, id] = b.dataset.completar.split('|');
    if (tipo === 'tarjeta') { const { abrirCuenta } = await import('./fin-hojas.js'); abrirCuenta({ cuenta: ctas.find(c => c.id === id), alGuardar: refrescar }); }
    else { const { abrirCredito } = await import('./fin-creditos.js'); abrirCredito({ credito: creds.find(c => c.id === id), alGuardar: refrescar }); }
  }));
}

// ===================== Cada pago de tu salario =====================
// Reparte los pagos del mes entre todos tus salarios: ahorro, lo que apartas para cada pago que viene,
// el día a día y lo que queda libre. Así ninguna semana se queda en cero por una cuota grande.
// Aviso con tiempo: qué pagos que vienen te quedarían con el "Libre" en negativo, y qué hacer desde ya
function avisoSemanasNegativas(sems, ahorro, fc) {
  const malas = sems.filter(w => w.libre < 0);
  if (!malas.length) return '';
  const caja = t => `<div role="alert" style="margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: rgba(201,162,74,0.12); font-size: 13px; line-height: 1.5; color: #E6D3A3">${t}</div>`;
  const mil = v => Math.ceil(v / 1000) * 1000;
  if (malas.length >= 3) {
    // No es una semana pesada: el plan entero no cabe en el salario
    const prom = mil(malas.reduce((s, w) => s - w.libre, 0) / malas.length);
    return caja(`<b style="font-weight: 600; color: #D3B36A">Ojo: ${malas.length} de los próximos ${sems.length} pagos te quedan en negativo</b>, desde el del ${fc(malas[0].fecha)}. En promedio faltan ${F.cop(prom)} por pago: lo que apartas para pagos, el día a día y el ahorro juntos son más de lo que te llega. ${ahorro > prom ? `Si bajas el ahorro a unos ${F.cop(Math.max(0, ahorro - prom))} por pago, cuadra.` : 'Revisa el día a día o los pagos fijos del plan: el ahorro solo no alcanza para cuadrarlo.'}`);
  }
  const peor = malas.reduce((a, w) => w.libre < a.libre ? w : a);
  const pesado = [...peor.items].sort((a, b) => b.parte - a.parte)[0];
  const antes = sems.indexOf(peor) + 1; // pagos que te quedan antes de esa semana, contando el actual
  const falta = mil(malas.reduce((s, w) => s - w.libre, 0));
  const consejo = antes > 1
    ? `Para que no te coja de sorpresa, guarda unos ${F.cop(mil(falta / antes))} más en cada pago desde hoy${ahorro >= -peor.libre ? ', o baja el ahorro solo esa semana' : ''}.`
    : ahorro >= -peor.libre ? 'Puedes bajar el ahorro solo esa semana.' : 'Usa algo de lo que ya tienes guardado para cubrir esa semana.';
  return caja(`<b style="font-weight: 600; color: #D3B36A">Ojo con ${malas.length === 1 ? 'un pago que viene' : 'dos pagos que vienen'}:</b> ${malas.map(w => `el del ${fc(w.fecha)} te queda en ${F.cop(w.libre)}`).join(' y ')}${pesado ? ` (lo que más pesa: ${esc(pesado.nombre)})` : ''}. ${consejo}`);
}
const COL_PAGO = { ahorro: '#5E6B3A', apartar: ORO, dia: ACC, libre: '#CDD17E' };
async function seccionPorPago({ recs, movs, creds, pagosCred, ctas, invs, t, p, aj, hoyF, faltan }) {
  const sal = PL.salarioPrincipal(recs, t);
  if (!sal) return { html: '', enlazar() {} };
  const pagosMes = PL.alMes(sal, t) / (Number(sal.monto) * F.tasaDe(t, sal.moneda)) || 1;
  const ahorroDef = Math.round(invs.reduce((s2, i) => s2 + (Number(i.aporte_mensual) || 0) * F.tasaDe(t, i.moneda), 0) / pagosMes / 1000) * 1000;
  const ahorroPago = aj.ahorroPago ?? ahorroDef;
  const conDia = aj.diaEnPago !== false;
  // Desde cuándo apartas: el primer salario desde que abriste esto (los de antes no cuentan)
  let desde = aj.apartarDesde;
  const r0 = PL.porPago({ recs, movs, creds, pagosCred, ctas, t, ahorroPago, diaADiaMes: conDia ? p.diaADia.total : 0, desde: desde || hoyF, hoyF });
  if (!r0) return { html: '', enlazar() {} };
  if (!desde) { desde = r0.semanas[0]?.fecha || hoyF; aj.apartarDesde = desde; await Cs.guardarAjustes(aj); }
  const r = desde === r0.desde ? r0 : PL.porPago({ recs, movs, creds, pagosCred, ctas, t, ahorroPago, diaADiaMes: conDia ? p.diaADia.total : 0, desde, hoyF });
  const [esta, ...siguientes] = r.semanas;
  if (!esta) return { html: '', enlazar() {} };
  const fc = f => corto(f).toLowerCase();
  const fila = (l, v, signo, col, sub = '', attr = '') => `<${attr ? `button type="button" ${attr}` : 'div'} style="width: 100%; text-align: left; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 0; ${LINEA}; color: #F2F2EE"><span style="display: flex; gap: 10px; align-items: center; min-width: 0"><i style="width: 8px; height: 8px; flex: none; border-radius: 50%; background: ${col}"></i><span style="min-width: 0"><span style="font-size: 14px">${l}</span>${sub ? `<span style="display: block; font-size: 11px; color: rgba(255,255,255,0.5)">${sub}</span>` : ''}</span></span><span style="font-size: 15px; flex: none">${signo}${F.cop(v)}</span></${attr ? 'button' : 'div'}>`;
  const barraPago = w => {
    const tot = w.llega || 1, seg = (v, c) => v > 0 ? `<i style="display: block; flex: none; height: 100%; width: ${v / tot * 100}%; background: ${c}"></i>` : '';
    return `<div style="display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: rgba(255,255,255,0.06)">${seg(w.ahorro, COL_PAGO.ahorro)}${seg(w.apartar, COL_PAGO.apartar)}${seg(w.diaADia, COL_PAGO.dia)}${seg(Math.max(0, w.libre), COL_PAGO.libre)}</div>`;
  };
  const items = w => w.items.length ? w.items.map(x => `<div style="display: flex; justify-content: space-between; gap: 10px; padding: 6px 0 6px 18px; font-size: 12px; color: rgba(255,255,255,0.7)"><span style="min-width: 0">${esc(x.nombre)} <span style="color: rgba(255,255,255,0.45)">· ${x.durante ? (x.gastado ? `llevas ${F.cop(x.gastado)} de ${F.cop(x.total)} este mes` : `se va gastando · ${F.cop(x.total)} al mes`) : `vence ${fc(x.vence)} · ${x.abonado ? `ya abonaste ${F.cop(x.abonado)} · ` : ''}${x.n === 1 ? 'todo en este pago' : `1 de ${x.n} partes`}`}</span></span><span style="flex: none">${F.cop(x.parte)}</span></div>`).join('') : `<div style="padding: 4px 0 6px 18px; font-size: 12px; color: rgba(255,255,255,0.5)">Nada que apartar en este pago.</div>`;
  const yaLlego = esta.fecha <= hoyF;
  const libreCol = esta.libre < 0 ? ROJO : '#CDD17E';
  const grandes = r.proximos.filter(x => x.ventana.length > 1).sort((a, b) => b.total - a.total).slice(0, 4);
  const html = `<section class="pl-semana" style="padding: 20px; ${CARD}">
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><h3 style="margin: 0; font-weight: 400; font-size: 17px">Cada pago de tu salario</h3>${linkOro('data-ahorro-pago', 'Ajustar')}</div>
    <div style="margin-top: 6px; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.6)">Tu salario de ${F.cop(r.valorSal)} (${PL.cadaCuanto(sal).toLowerCase()}) se reparte igual siempre: primero el ahorro, luego un pedacito para cada pago que viene, y lo demás es tuyo. Así ninguna semana se queda en cero por una cuota grande.</div>
    ${avisoFaltan(faltan)}
    <div class="pl-sem-grid">
      <div>
        <div style="margin-top: 18px; ${MONO}">${yaLlego ? 'ESTE PAGO' : 'TU PRÓXIMO PAGO'} · ${corto(esta.fecha).toUpperCase()}</div>
        <div style="margin-top: 8px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap"><span style="font-weight: 300; font-size: 44px; line-height: 1; letter-spacing: -0.04em; color: ${libreCol}">${F.cop(esta.libre)}</span><span style="font-size: 13px; color: rgba(255,255,255,0.6)">libre para gastar hasta el siguiente pago</span></div>
        <div style="margin-top: 14px">${barraPago(esta)}</div>
        <div style="margin-top: 8px">
          <div style="display: flex; justify-content: space-between; padding: 11px 0; font-size: 14px"><span>Te llega</span><span style="color: ${UP}">+${F.cop(esta.llega)}</span></div>
          ${fila('Ahorro', esta.ahorro, '−', COL_PAGO.ahorro, esta.ahorro ? 'siempre, apenas llega' : 'toca “Ajustar” para poner cuánto', 'data-ahorro-pago')}
          ${fila('Apartar para pagos', esta.apartar, '−', COL_PAGO.apartar, `${esta.items.length} ${esta.items.length === 1 ? 'pago' : 'pagos'} que vienen`)}
          ${items(esta)}
          ${conDia ? fila('Día a día', esta.diaADia, '−', COL_PAGO.dia, 'comida, transporte… lo normal de una semana') : ''}
          <div style="display: flex; justify-content: space-between; padding: 12px 0; border-top: 1px solid rgba(255,255,255,0.18); font-size: 14px"><span>Libre</span><span style="font-size: 16px; color: ${libreCol}">${F.cop(esta.libre)}</span></div>
        </div>
        ${esta.libre < 0 ? (esta.fecha === desde && esta.items.some(x => x.n === 1)
          ? `<div role="alert" style="margin-top: 6px; font-size: 13px; line-height: 1.5; color: #D3B36A">Esta primera semana pesa más porque empiezas a apartar con pagos ya encima (${esc(esta.items.filter(x => x.n === 1).map(x => `${x.nombre} el ${fc(x.vence)}`).join(', '))}). Cúbrelos con lo que ya tienes en tus cuentas: desde el siguiente pago todo queda parejo.</div>`
          : `<div role="alert" style="margin-top: 6px; font-size: 13px; line-height: 1.5; color: ${ROJO}">Este pago no alcanza para todo: faltan ${F.cop(-esta.libre)}. Baja el ahorro de esta semana o usa algo de lo que ya tienes guardado.</div>`) : ''}
        ${avisoSemanasNegativas(siguientes, ahorroPago, fc)}
      </div>
      <div>
        <div style="margin-top: 18px; ${MONO}">LOS PRÓXIMOS PAGOS</div>
        <div style="margin-top: 4px">${siguientes.map((w, i) => `<details class="pl-sem-sig" style="${i ? LINEA : ''}"><summary style="list-style: none; cursor: pointer; padding: 11px 0"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px"><span style="font-size: 14px">${corto(w.fecha)}</span><span style="font-size: 12px; color: rgba(255,255,255,0.55)">apartas ${F.cop(w.apartar)} · <span style="color: ${w.libre < 0 ? ROJO : '#CDD17E'}">libre ${F.cop(w.libre)}</span></span></div><div style="margin-top: 7px">${barraPago(w)}</div></summary>${items(w)}</details>`).join('')}</div>
        ${grandes.length ? `<div style="margin-top: 18px; ${MONO}">ASÍ SE CUBREN LOS PAGOS QUE VIENEN</div>
        <div style="margin-top: 4px">${grandes.map((x, i) => `<div style="padding: 10px 0; ${i ? LINEA : ''}"><div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px"><span>${esc(x.nombre)}</span><span>${F.cop(x.total)}</span></div><div style="margin-top: 2px; font-size: 12px; line-height: 1.45; color: rgba(255,255,255,0.55)">Vence el ${fc(x.vence)} · ${x.ventana.length} partes de ${F.cop(x.parte)} (pagos del ${x.ventana.map(f => parseISO(f).getDate()).join(', ').replace(/, (\d+)$/, ' y $1')})</div></div>`).join('')}</div>` : ''}
      </div>
    </div>
    ${nota('Lo que apartas, pásalo a otra cuenta o bolsillo apenas llega el salario y úsalo solo para esos pagos. Las primeras semanas puede ser un poco más, porque empezaste a apartar con los pagos ya cerca.')}
  </section>`;
  const enlazar = (root, refrescar) => root.querySelectorAll('[data-ahorro-pago]').forEach(b => b.addEventListener('click', () => {
    const { el, close } = openOverlay(`
      ${encabezado('CADA PAGO', 'Guardar')}
      <div class="group mt16">${campo('invest', 'Ahorro de cada pago', `<input name="ahorro" inputmode="decimal" value="${fmtInput(ahorroPago)}" placeholder="0">`)}</div>
      <p class="tiny faint" style="margin: 8px 4px 0; line-height: 1.5">Lo que guardas sí o sí cada vez que te llega el salario. ${ahorroDef ? `Tus aportes de inversión equivalen a unos ${F.cop(ahorroDef)} por pago.` : ''}</p>
      <label style="margin-top: 16px; display: flex; align-items: center; gap: 12px; font-size: 14px"><input type="checkbox" name="dia" ${conDia ? 'checked' : ''} style="width: 20px; height: 20px; accent-color: ${ACC}">Restar también el día a día (comida, transporte…)</label>
      <button type="button" data-reiniciar style="margin-top: 18px; font-size: 13px; color: #D3B36A">Empezar a apartar desde este pago</button>
      <p class="tiny faint" style="margin: 6px 4px 0; line-height: 1.5">Úsalo si no apartaste en los pagos anteriores: Boaz reparte lo que falta entre los pagos que quedan.</p>`);
    const sheet = el.querySelector('.sheet');
    const guardar = async extra => { Object.assign(aj, { ahorroPago: numero(sheet.querySelector('[name=ahorro]').value) || 0, diaEnPago: sheet.querySelector('[name=dia]').checked, ...extra }); await Cs.guardarAjustes(aj); close(); toast('Listo'); refrescar(); };
    sheet.querySelector('[data-reiniciar]').onclick = () => guardar({ apartarDesde: esta.fecha });
    cerrarCon(sheet, close, () => guardar({}));
  }));
  return { html, enlazar };
}

// Calendario del mes con los días de pago (verde: entra plata, oro: sale)
function eventos(p) {
  const ev = {};
  const add = (fecha, x) => (ev[fecha] ||= []).push(x);
  for (const o of p.ingresos.occ) add(o.fecha, { n: o.r.nombre, v: o.valor, ing: true, ok: !!o.mov });
  for (const o of p.fijos.occ.filter(o => !PL.esRepartido(o.r))) add(o.fecha, { n: o.r.nombre, v: o.valor, ok: !!o.mov });
  for (const x of p.cuotas.creditos) add(x.fecha, { n: `Cuota ${x.c.nombre}`, v: x.valor, ok: x.pagada });
  return ev;
}
function calendario(p, hoyF) {
  const { y, m } = p.mes, ev = eventos(p);
  const primero = (new Date(y, m, 1).getDay() + 6) % 7, ult = p.diasMes;
  const celdas = [];
  for (let i = 0; i < primero; i++) celdas.push('<span></span>');
  for (let d = 1; d <= ult; d++) {
    const f = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, es = ev[f] || [], hoyD = f === hoyF;
    const puntos = es.slice(0, 3).map(x => `<i style="width: 5px; height: 5px; border-radius: 50%; background: ${x.ing ? UP : ORO}; opacity: ${x.ok ? 0.45 : 1}"></i>`).join('');
    celdas.push(`<button data-dia="${f}" ${es.length ? '' : 'tabindex="-1"'} aria-label="${d}${es.length ? ': ' + esc(es.map(x => x.n).join(', ')) : ''}" style="height: 40px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 12px; ${hoyD ? `background: rgba(140,154,85,0.25); border: 1px solid ${ACC}` : es.length ? 'background: rgba(255,255,255,0.05); border: 1px solid transparent' : 'border: 1px solid transparent; color: rgba(255,255,255,0.45)'}; cursor: ${es.length ? 'pointer' : 'default'}"><span>${d}</span><span style="display: flex; gap: 2px; height: 5px">${puntos}</span></button>`);
  }
  return `<div style="margin-top: 18px; padding-top: 16px; ${LINEA}">
    <div style="display: flex; justify-content: space-between; align-items: baseline"><span style="${MONO}">CALENDARIO DE PAGOS</span><span style="display: flex; gap: 12px; font-size: 11px; color: rgba(255,255,255,0.55)"><span><i style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${UP}; margin-right: 5px"></i>Entra</span><span><i style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${ORO}; margin-right: 5px"></i>Sale</span></span></div>
    <div style="margin-top: 10px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; text-align: center">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span style="font-size: 10px; color: rgba(255,255,255,0.45); padding-bottom: 2px">${x}</span>`).join('')}${celdas.join('')}</div>
    <div data-dia-detalle style="margin-top: 10px; min-height: 20px"></div>
  </div>`;
}
function enlazarCalendario(root, p, hoyF) {
  const ev = eventos(p), det = root.querySelector('[data-dia-detalle]');
  if (!det) return;
  const mostrar = f => {
    root.querySelectorAll('[data-dia]').forEach(b => b.style.outline = b.dataset.dia === f && f !== hoyF ? '1px solid rgba(255,255,255,0.35)' : '');
    const es = ev[f] || [];
    det.innerHTML = `<div style="font-size: 12px; color: rgba(255,255,255,0.55); margin-bottom: 4px">${f === hoyF ? 'Hoy' : fechaCorta(f)}</div>` + (es.length ? es.map(x => `<div style="display: flex; justify-content: space-between; gap: 10px; padding: 5px 0; font-size: 13px"><span>${esc(x.n)}${x.ok ? ` <span style="color: ${UP}; font-size: 11px">· ${x.ing ? 'llegó' : 'pagado'}</span>` : ''}</span><span style="color: ${x.ing ? UP : '#F2F2EE'}">${x.ing ? '+' : ''}${F.cop(x.v)}</span></div>`).join('') : '<div style="font-size: 13px; color: rgba(255,255,255,0.5)">Nada para este día.</div>');
  };
  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => mostrar(b.dataset.dia));
  const prox = Object.keys(ev).sort().find(f => f >= hoyF);
  mostrar(ev[hoyF] ? hoyF : prox || hoyF);
}

// ===================== Hoja: pagar (todo o una parte) =====================
export async function abrirPago({ o, t, alGuardar }) {
  const r = o.r, ing = r.tipo === 'ingreso';
  const ctas = await F.cuentas();
  const tasa = F.tasaDe(t, r.moneda || 'COP');
  const falta = Math.round(o.falta / tasa * 100) / 100;
  const def = r.cuenta_id || ctas.find(c => c.tipo === 'ahorros' && F.paraGastar(c))?.id || ctas.find(F.paraGastar)?.id || ctas[0]?.id || '';
  const { el, close } = openOverlay(`
    ${encabezado(ing ? 'REGISTRAR INGRESO' : o.pagado ? 'ABONAR' : 'PAGAR', ing ? 'Registrar' : 'Pagar')}
    <div style="margin-top: 18px; text-align: center">
      <div style="font-size: 15px">${esc(r.nombre)}</div>
      <div style="margin-top: 4px; font-size: 12px; color: rgba(255,255,255,0.55)">${o.pagado ? `${ing ? 'Ya llegó' : 'Ya pagaste'} ${F.cop(o.pagado)} de ${F.cop(o.esperado)} · ${ing ? 'faltan' : 'falta'} ${F.cop(o.falta)}` : `${F.dinero(r.monto, r.moneda)} · ${ing ? 'tocaba' : 'toca'} el ${fechaCorta(o.fecha).toLowerCase()}`}</div>
    </div>
    <div style="margin-top: 16px; text-align: center; font-size: 12px; color: rgba(255,255,255,0.55)">Escribe cuánto vas a ${ing ? 'registrar' : 'pagar'}, o elige un valor</div>
    <label style="margin: 8px auto 0; max-width: 320px; display: flex; align-items: baseline; justify-content: center; gap: 6px; padding: 6px 16px; border-radius: 20px; border: 1px solid rgba(201,162,74,0.45); background: rgba(255,255,255,0.04); cursor: text"><span style="font-size: 22px; color: rgba(255,255,255,0.5)">${r.moneda === 'USD' ? 'US$' : r.moneda === 'EUR' ? '€' : '$'}</span><input name="monto" inputmode="decimal" value="${fmtInput(falta)}" style="width: 6ch; max-width: 80%; border: 0; background: transparent; font-size: 40px; font-weight: 300; letter-spacing: -0.04em; text-align: center; outline: none; color: #F2F2EE"></label>
    <div style="margin-top: 12px; display: flex; justify-content: center; gap: 6px; flex-wrap: wrap">
      ${[[falta, ing ? 'Todo' : o.pagado ? 'Lo que falta' : 'Todo'], ...(r.moneda === 'COP' ? [20000, 50000, 100000, 200000, 300000].filter(v => v < falta * 0.9).slice(-3).map(v => [v, '']) : [])].map(([v, n]) => `<button type="button" data-rapido="${v}" style="height: 30px; padding: 0 14px; border-radius: 15px; font-size: 12px; background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.8)">${n ? `${n} · ` : ''}${F.dinero(v, r.moneda)}</button>`).join('')}
    </div>
    <div class="group mt16">${campo('banco', ing ? 'Llega a' : 'Sale de', sel('cuenta_id', ctas.map(c => [c.id, c.nombre]), def))}</div>
    <p class="tiny faint" style="margin: 10px 4px 0; line-height: 1.5">${ing ? 'Si te llegó menos (o por partes), escribe lo que llegó: lo que falte queda pendiente.' : 'Puedes pagar una parte ahora y el resto después: Boaz suma los abonos y te sigue recordando lo que falta.'}</p>`);
  const sheet = el.querySelector('.sheet');
  const inp = sheet.querySelector('[name=monto]');
  const ancho = () => { inp.style.width = `${Math.max(2, inp.value.length) * 0.62 + 0.4}em`; };
  inp.oninput = ancho;
  inp.onblur = () => { inp.value = fmtInput(inp.value); ancho(); };
  inp.onfocus = () => inp.select();
  if (matchMedia('(pointer: fine)').matches) setTimeout(() => { inp.focus(); inp.select(); }, 60);
  sheet.querySelectorAll('[data-rapido]').forEach(b => b.onclick = () => { inp.value = fmtInput(b.dataset.rapido); ancho(); });
  ancho();
  cerrarCon(sheet, close, async () => {
    const monto = numero(inp.value);
    if (!(monto > 0)) return toast('Escribe cuánto');
    try {
      await PL.registrar(r, o.fecha, t, { monto, cuenta_id: sheet.querySelector('[name=cuenta_id]').value || null });
      close();
      const completo = monto * tasa >= o.falta * 0.97;
      toast(ing ? `${r.nombre} registrado` : completo ? `${r.nombre} pagado` : `Abonaste ${F.dinero(monto, r.moneda)} a ${r.nombre}`);
      alGuardar?.();
    } catch (e) { console.error(e); toast('No se pudo registrar'); }
  });
}

// ===================== Hoja: cuadrar saldos con la realidad =====================
// Escribes cuánto tienes de verdad en cada cuenta y Boaz ajusta el saldo inicial; los movimientos no se tocan.
export function abrirCuadrar({ ctas, saldos, t = {}, alGuardar }) {
  const lista = ctas.filter(c => c.tipo !== 'tarjeta');
  const tipo = Object.fromEntries(lista.map(c => [c.id, c.tipo === 'efectivo' ? 'efectivo' : F.esGuardada(c) ? 'inversion' : 'ahorros']));
  const valor = Object.fromEntries(lista.map(c => [c.id, fmtInput(Math.round((saldos[c.id] || 0) * 100) / 100) || '0']));
  const fila = c => {
    const guardada = tipo[c.id] === 'inversion';
    return `<div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05); ${guardada ? 'opacity: .75' : ''}">
      <div style="display: flex; align-items: center; gap: 12px">${chip(c.tipo === 'efectivo' ? 'efectivo' : guardada ? 'escudo' : 'banco', 34, 11)}<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(c.nombre)}</span><span style="display: block; font-size: 11px; color: rgba(255,255,255,0.5)">Boaz tiene ${F.dinero(saldos[c.id] || 0, c.moneda)}</span></span><input data-cta="${c.id}" inputmode="decimal" value="${esc(valor[c.id])}" placeholder="0" aria-label="Saldo real de ${esc(c.nombre)}" style="width: 130px; border: 0; background: transparent; text-align: right; font-size: 17px; outline: none; color: #F2F2EE"></div>
      ${c.tipo === 'efectivo' ? '' : `<div class="seg" style="margin: 10px 0 0; font-size: 12px">${[['ahorros', 'Para gastar'], ['inversion', 'Guardada, no la cuento']].map(([k, n]) => `<button type="button" data-tipo="${c.id}|${k}" class="${tipo[c.id] === k ? 'on' : ''}">${n}</button>`).join('')}</div>`}
    </div>`;
  };
  const html = () => `${encabezado('¿CON CUÁNTO CUENTAS HOY?')}
    <p style="margin: 16px 4px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65)">Escribe lo que tienes de verdad en cada cuenta. Si una cuenta es plata guardada (un bolsillo, ahorro programado, CDT…), márcala como <b style="font-weight: 500; color: #F2F2EE">guardada</b> y no se suma a lo que tienes para gastar. Las tarjetas de crédito nunca cuentan.</p>
    <div style="margin-top: 14px; display: grid; gap: 8px">${lista.map(fila).join('')}</div>
    <div data-total style="margin-top: 12px; padding: 0 4px; display: flex; justify-content: space-between; font-size: 14px"></div>`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const total = () => {
    const v = lista.filter(c => tipo[c.id] !== 'inversion').reduce((s, c) => s + numero(valor[c.id]) * (F.tasaDe(t, c.moneda) || 0), 0);
    sheet.querySelector('[data-total]').innerHTML = `<span style="color: rgba(255,255,255,0.6)">Para gastar hoy</span><b style="font-weight: 500">${F.cop(v)}</b>`;
  };
  const enlazar = () => {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-cta]').forEach(i => { i.onfocus = () => i.select(); i.oninput = () => { valor[i.dataset.cta] = i.value; total(); }; i.onblur = () => { i.value = valor[i.dataset.cta] = fmtInput(i.value) || '0'; }; });
    sheet.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.tipo.split('|'); tipo[id] = k; sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); });
    total();
  };
  const guardar = async () => {
    try {
      for (const c of lista) {
        const real = numero(valor[c.id]), antes = saldos[c.id] || 0, cambio = {};
        if (Math.abs(real - antes) >= 0.005) cambio.saldo_inicial = Math.round(((Number(c.saldo_inicial) || 0) + real - antes) * 100) / 100;
        if (c.tipo !== 'efectivo' && tipo[c.id] !== c.tipo) cambio.tipo = tipo[c.id];
        if (cambio.saldo_inicial !== undefined) await F.guardarCuenta({ id: c.id, saldo_inicial: cambio.saldo_inicial });
        if (cambio.tipo) {
          // Si la base no deja cambiar el tipo, se recuerda en este equipo
          try { await F.guardarCuenta({ id: c.id, tipo: cambio.tipo }); F.marcarGuardadaLocal(c.id, false); }
          catch (e) { console.warn(e); F.marcarGuardadaLocal(c.id, cambio.tipo === 'inversion'); }
        }
      }
      close(); toast('Listo, cuadrado'); alGuardar?.();
    } catch (e) { console.error(e); toast('No se pudo guardar'); }
  };
  enlazar();
}

// Menú: qué quieres agregar
function elegirClase(alElegir) {
  const { el, close } = openOverlay(`
    <div style="margin-top: 10px; ${MONO}; text-align: center; font-size: 11px">¿QUÉ QUIERES AGREGAR?</div>
    <div style="margin-top: 16px; display: grid; gap: 8px">${PL.CLASES.map(([k, n, , ic]) => `<button data-c="${k}" style="display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 20px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); text-align: left; color: #F2F2EE">${chip(ic, 38, 12)}<div><div style="font-size: 15px">${n}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${{ salario: 'Lo que te pagan cada semana, quincena o mes', ingreso: 'Arriendos que cobras, mesadas, otros pagos fijos', fijo: 'Casa, servicios, internet, gimnasio…', suscripcion: 'iCloud, Spotify, Netflix, apps…' }[k]}</div></div></button>`).join('')}</div>
    <button class="btn glass block mt16" data-cancel>Cancelar</button>`);
  el.querySelector('[data-cancel]').onclick = () => close();
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { close(); alElegir(b.dataset.c); });
}

// ===================== Hoja: ingreso o gasto fijo =====================
const DIAS_MES = Array.from({ length: 31 }, (_, i) => [i + 1, String(i + 1)]);
export async function abrirRecurrente({ rec = null, clase = 'fijo', occ = [], alGuardar } = {}) {
  const pagosMes = occ.flatMap(o => o.pagos || []);
  const [cats, ctas] = await Promise.all([F.categorias(), F.cuentas()]);
  const def = { salario: { nombre: 'Salario', frecuencia: 'semanal', dia: 0 }, ingreso: { frecuencia: 'mensual', dia: 1 }, fijo: { frecuencia: 'mensual', dia: 1 }, suscripcion: { frecuencia: 'mensual', dia: Number(hoy().slice(8)) } };
  const r = rec ? { ...rec, monto: fmtInput(rec.monto) } : { clase, moneda: 'COP', monto: '', nombre: '', categoria_id: '', cuenta_id: '', ...def[clase] };
  const leer = root => root.querySelectorAll('[name]').forEach(i => { r[i.name] = i.value; });
  const html = () => {
    const tipo = (PL.CLASES.find(c => c[0] === r.clase) || PL.CLASES[2])[2];
    const catsTipo = cats.filter(c => c.tipo === tipo);
    const ph = { salario: 'Salario', ingreso: 'Ej: Arriendo del local', fijo: 'Ej: Casa, Internet, Gimnasio', suscripcion: 'Ej: Spotify, iCloud' }[r.clase];
    const diaCampo = r.frecuencia === 'semanal' ? campo('cal', 'Día', sel('dia', PL.DIAS_SEMANA.map((d, i) => [i, d.charAt(0).toUpperCase() + d.slice(1)]), r.dia ?? 0))
      : r.frecuencia === 'quincenal' ? campo('cal', 'Días', `<span style="display:flex;gap:8px;align-items:center;justify-content:flex-end">${sel('dia', DIAS_MES, r.dia || 15)}<span class="faint">y</span>${sel('dia2', DIAS_MES, r.dia2 || 30)}</span>`)
      : r.frecuencia === 'anual' ? campo('cal', 'Fecha', `<span style="display:flex;gap:8px;align-items:center;justify-content:flex-end">${sel('dia', DIAS_MES, r.dia || 1)}${sel('mes', PL.MESES.map((m, i) => [i + 1, m]), r.mes || 1)}</span>`)
      : r.frecuencia === 'repartido' ? ''
      : campo('cal', 'Día del mes', sel('dia', DIAS_MES, r.dia || 1));
    return `
    ${encabezado(rec ? 'EDITAR' : (PL.CLASES.find(c => c[0] === r.clase) || [])[1]?.toUpperCase() || 'NUEVO')}
    <div class="seg mt16" style="font-size: 12px">${PL.CLASES.map(([k, n]) => `<button type="button" data-clase="${k}" class="${r.clase === k ? 'on' : ''}">${{ salario: 'Salario', ingreso: 'Ingreso', fijo: 'Fijo', suscripcion: 'Suscripción' }[k]}</button>`).join('')}</div>
    <input name="nombre" value="${esc(r.nombre || '')}" placeholder="${ph}" ${rec ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">
      ${campo('efectivo', r.clase === 'salario' && r.frecuencia === 'semanal' ? 'Cuánto, cada semana' : r.frecuencia === 'quincenal' ? 'Cuánto, cada quincena' : r.frecuencia === 'repartido' ? 'Cuánto, en todo el mes' : 'Cuánto', `<input name="monto" inputmode="decimal" value="${esc(r.monto)}" placeholder="0">`)}
      ${campo('finanzas', 'Moneda', sel('moneda', F.MONEDAS.map(m => [m, m]), r.moneda))}
      ${campo('repeat', 'Cada cuánto', sel('frecuencia', PL.FRECUENCIAS, r.frecuencia))}
      ${diaCampo}
    </div>
    <div class="group mt16">
      ${campo(tipo === 'ingreso' ? 'ingreso' : 'otros', 'Categoría', sel('categoria_id', [['', r.clase === 'suscripcion' ? 'Suscripciones' : 'Automática'], ...catsTipo.map(c => [c.id, c.nombre])], r.categoria_id))}
      ${campo('banco', tipo === 'ingreso' ? 'Llega a' : 'Sale de', sel('cuenta_id', [['', 'La principal'], ...ctas.map(c => [c.id, c.nombre])], r.cuenta_id))}
    </div>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">${r.frecuencia === 'repartido' ? 'Para lo que se va gastando en el mes (gasolina, mercado…): en cada salario se aparta una parte igual. Elige su categoría para que Boaz sume lo que vas gastando.' : r.clase === 'salario' ? 'Si te pagan cada semana, Boaz cuenta cuántos de ese día trae cada mes (hay meses con 5 domingos). Cuando llegue, márcalo con un toque.' : tipo === 'gasto' ? 'Te lo recuerda unos días antes en Finanzas y en Inicio. Cuando lo pagues, tócalo y queda registrado.' : 'Cuando llegue, márcalo con un toque y queda registrado.'}</p>
    ${rec && pagosMes.length ? `<div style="margin-top: 18px; ${MONO}; font-size: 11px; padding: 0 4px">PAGOS REGISTRADOS ESTE MES</div>
    <div class="group mt8">${pagosMes.map(m => `<button type="button" data-mov="${m.id}" class="field" style="width: 100%; text-align: left">${icon('gasto')}<label class="lbl">${esc(m.descripcion || r.nombre)} · ${fechaCorta(m.fecha).toLowerCase()}</label><span style="font-size: 15px">${F.dinero(m.monto, m.moneda)}</span></button>`).join('')}</div>
    <p class="tiny faint" style="margin: 8px 4px 0; line-height: 1.5">¿Uno de estos no era el pago? Tócalo para cambiarle el nombre o eliminarlo.</p>` : ''}
    ${rec ? `<button class="btn glass block mt16" data-pausar style="color:var(--text-2)">${icon(rec.activo === false ? 'repeat' : 'clock', 16)} ${rec.activo === false ? 'Volver a activar' : 'Pausar (ya no lo pago)'}</button>
    <button class="btn glass block mt8" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar</button>` : ''}`;
  };
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const repintar = () => { leer(sheet); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
  const guardar = async () => {
    leer(sheet);
    const tipo = (PL.CLASES.find(c => c[0] === r.clase) || PL.CLASES[2])[2];
    const nombre = String(r.nombre || '').trim() || (r.clase === 'salario' ? 'Salario' : '');
    if (!nombre) return toast('Ponle un nombre');
    const monto = numero(r.monto);
    if (!(monto > 0)) return toast('Escribe cuánto es');
    const datos = {
      ...(rec ? { id: rec.id } : {}), nombre, tipo, clase: r.clase, monto, moneda: r.moneda, frecuencia: r.frecuencia,
      dia: r.dia === '' || r.dia == null ? null : Number(r.dia), dia2: r.frecuencia === 'quincenal' ? Number(r.dia2) || 30 : null, mes: r.frecuencia === 'anual' ? Number(r.mes) || 1 : null,
      categoria_id: r.categoria_id || null, cuenta_id: r.cuenta_id || null,
    };
    // Un gasto que se va dando en el mes se reconoce por su categoría: solo se usa una que se llame parecido (Gasolina, Mercado…)
    const nn = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if (!datos.categoria_id && datos.frecuencia === 'repartido') datos.categoria_id = cats.find(c => c.tipo === 'gasto' && (nn(c.nombre) === nn(nombre) || nn(c.nombre).includes(nn(nombre)) || nn(nombre).includes(nn(c.nombre))))?.id || null;
    else if (!datos.categoria_id) datos.categoria_id = (await PL.categoriaPara(datos).catch(() => null))?.id || null;
    try { await PL.guardarRecurrente(datos); close(); toast(rec ? 'Guardado' : tipo === 'ingreso' ? 'Ingreso fijo agregado' : 'Agregado a tu plan'); alGuardar?.(); }
    catch (e) { console.error(e); toast(/recurrentes|relation|schema cache/i.test(e.message || '') ? 'Falta un paso en Supabase para el plan del mes' : 'No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-clase]').forEach(b => b.onclick = () => {
      leer(sheet); const antes = r.clase; r.clase = b.dataset.clase;
      if (!rec && antes !== r.clase) { Object.assign(r, def[r.clase]); if (r.clase !== 'salario' && r.nombre === 'Salario') r.nombre = ''; r.categoria_id = ''; }
      repintar();
    });
    sheet.querySelector('[name=frecuencia]').onchange = repintar;
    const m = sheet.querySelector('[name=monto]'); m.onblur = () => { m.value = fmtInput(m.value); };
    sheet.querySelector('[data-pausar]')?.addEventListener('click', async () => { await PL.guardarRecurrente({ id: rec.id, activo: rec.activo === false }); close(); toast(rec.activo === false ? 'Activado' : 'Pausado'); alGuardar?.(); });
    sheet.querySelectorAll('[data-mov]').forEach(b => b.onclick = () => { const mov = pagosMes.find(m => m.id === b.dataset.mov); close(); abrirMovimiento({ mov, alGuardar }); });
    sheet.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (await confirmar(`¿Eliminar “${rec.nombre}” de tu plan? Los movimientos que ya registraste se conservan.`, 'Eliminar')) { await PL.borrarRecurrente(rec.id); close(); toast('Eliminado'); alGuardar?.(); }
    });
  }
  enlazar();
}

// ===================== Hoja: qué categorías son ocio =====================
export function abrirGrupos({ cats, alGuardar }) {
  const lista = cats.filter(c => c.tipo === 'gasto' && !/^cr[eé]ditos$/i.test(c.nombre));
  const grupo = Object.fromEntries(lista.map(c => [c.id, PL.esOcio(c) ? 'ocio' : 'necesario']));
  const html = () => `${encabezado('QUÉ ES OCIO')}
    <p style="margin: 16px 4px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65)">Lo <b style="font-weight: 500; color: #F2F2EE">necesario</b> se proyecta con lo que normalmente gastas. El <b style="font-weight: 500; color: #F2F2EE">ocio</b> se paga con lo que sobra al final.</p>
    <div style="margin-top: 14px; display: grid; gap: 8px">${lista.map(c => `<div style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 18px; background: rgba(255,255,255,0.04)">${chip(c.icono || 'otros', 34, 11)}<span style="flex: 1; font-size: 14px">${esc(c.nombre)}</span>
      <div class="seg" style="width: 190px; margin: 0">${[['necesario', 'Necesario'], ['ocio', 'Ocio']].map(([k, n]) => `<button type="button" data-g="${c.id}|${k}" class="${grupo[c.id] === k ? 'on' : ''}" style="font-size: 12px">${n}</button>`).join('')}</div></div>`).join('')}</div>`;
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const guardar = async () => {
    let ok = true;
    for (const c of lista) if ((PL.esOcio(c) ? 'ocio' : 'necesario') !== grupo[c.id] || !c.grupo) ok = (await PL.guardarGrupo(c, grupo[c.id])) && ok;
    close(); toast(ok ? 'Listo' : 'Falta un paso en Supabase para guardar esto'); alGuardar?.();
  };
  const enlazar = () => {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const [id, g] = b.dataset.g.split('|'); grupo[id] = g; sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); });
  };
  enlazar();
}
