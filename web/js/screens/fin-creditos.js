// Pantallas y hojas de Créditos: lista, detalle con simulador de abonos, nuevo crédito y registrar pago.
import * as F from '../finanzas.js';
import * as C from '../creditos.js';
import * as B from '../bienes.js';
import { openOverlay, esc, icon, hoy, toast, confirmar, fechaCorta } from '../util.js';
import { ACC, ORO, ROJO, UP, CARD, MONO, LINEA, h1, h2, volver, mas, chip, barra, stat, nota, linkOro, tagMoneda } from './estilo.js';
import { numero, fmtInput, encabezado, campo, sel, cerrarCon } from './fin-hojas.js';

const pct = v => `${Math.round(v * 100)}%`;
const textoPago = (pp, corto = false) => {
  if (!pp) return '';
  if (pp.vencida) return `<span style="color: ${ROJO}">Venció el ${fechaCorta(pp.fecha)}</span>`;
  if (pp.pagadaEsteMes) return `<span style="color: ${UP}">Pagada este mes</span>${corto ? '' : ` · la próxima el ${fechaCorta(pp.fecha)}`}`;
  if (pp.dias === 0) return '<span style="color: #D3B36A">Paga hoy</span>';
  if (pp.dias === 1) return '<span style="color: #D3B36A">Paga mañana</span>';
  return pp.dias <= 5 ? `<span style="color: #D3B36A">Paga el ${fechaCorta(pp.fecha)} · en ${pp.dias} días</span>` : `Paga el ${fechaCorta(pp.fecha)}`;
};

// Fila de crédito (lista y resumen)
export function filaCredito(c, pagos, primera) {
  const s = C.saldo(c, pagos), b = Number(c.monto) || 0;
  const pagado = b ? Math.max(0, Math.min(1, 1 - s / b)) : 0;
  const pp = C.proximoPago(c, pagos);
  const sub = [c.entidad, c.cerrado ? 'Pagado por completo' : ''].filter(Boolean).map(esc).join(' · ');
  return `<a href="#/finanzas/credito/${c.id}" style="display: block; padding: 14px 0; color: #F2F2EE; ${primera ? '' : LINEA}">
    <div style="display: flex; align-items: center; gap: 12px">
      ${chip(pp?.vencida ? 'alerta' : C.iconoTipo(c), 40, 13, pp?.vencida ? `color: ${ROJO}` : '')}
      <div style="flex: 1; min-width: 0"><div style="font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(c.nombre)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${sub}${sub && pp ? ' · ' : ''}${textoPago(pp, true)}</div></div>
      <div style="text-align: right"><div style="font-size: 15px">${F.dinero(s, c.moneda)}</div><div style="font-size: 11px; color: rgba(255,255,255,0.55)">${c.sentido === 'me_deben' ? 'te devolvió' : 'pagado'} ${pct(pagado)}</div></div>
    </div>
    <div style="margin-top: 10px">${barra(pagado * 100, c.sentido === 'me_deben' ? ORO : ACC)}</div>
  </a>`;
}

// ===================== Lista =====================
export async function renderCreditos(el, refrescar) {
  const [lista, pagos, t] = await Promise.all([C.creditos(), C.todosPagos(), F.tasas()]);
  const tot = C.totales(lista, pagos, t);
  const debo = lista.filter(c => c.sentido !== 'me_deben' && !c.cerrado);
  const meDeben = lista.filter(c => c.sentido === 'me_deben' && !c.cerrado);
  const cerrados = lista.filter(c => c.cerrado);
  const seccion = (xs) => `<section style="margin-top: 12px; padding: 0 18px; ${CARD}">${xs.map((c, k) => filaCredito(c, pagos, k === 0)).join('')}</section>`;
  const proy = debo.map(c => C.proyeccion(c, C.saldo(c, pagos))).filter(Boolean);
  const intereses = proy.reduce((s, p) => s + p.interes, 0);

  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; gap: 12px">${volver('#/finanzas')}${h1('Créditos')}${mas('data-nuevo', 'Agregar crédito o préstamo')}</div>
    ${lista.length ? `
    <section style="margin-top: 18px; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">
      <div aria-hidden="true" style="position: absolute; z-index: -1; right: -60px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: ${ORO}; opacity: 0.18; filter: blur(60px)"></div>
      <div style="${MONO}">LO QUE DEBES · EN PESOS</div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 46px; letter-spacing: -0.045em">${F.cop(tot.debes)}</div>
      <div style="margin-top: 4px; font-size: 13px; color: rgba(255,255,255,0.65)">${tot.cuotasMes ? `Pagas unos ${F.cop(tot.cuotasMes)} al mes en cuotas` : 'Sin cuotas fijas'}</div>
      <div style="margin-top: 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
        ${stat('Te deben', F.cop(tot.teDeben), meDeben.length ? `${meDeben.length} ${meDeben.length === 1 ? 'préstamo' : 'préstamos'}` : 'nadie', tot.teDeben ? UP : '#F2F2EE')}
        ${stat('Intereses por pagar', F.cop(intereses), 'estimado, si pagas la cuota normal')}
      </div>
    </section>
    ${debo.length ? h2('Lo que debes') + seccion(debo) : ''}
    ${h2('Lo que te deben', '<button data-nuevo-prestamo style="font-size: 13px; color: #D3B36A">+ Agregar</button>')}${meDeben.length ? seccion(meDeben) : `<button data-nuevo-prestamo style="margin-top: 12px; width: 100%; padding: 16px 18px; border-radius: 24px; border: 1px dashed rgba(255,255,255,0.18); color: rgba(255,255,255,0.7); font-size: 13px; text-align: left">Nadie te debe por ahora. Toca para agregar un préstamo que hiciste.</button>`}
    ${cerrados.length ? `<details style="margin-top: 22px"><summary style="font-size: 14px; color: #D3B36A; cursor: pointer">Ya pagados (${cerrados.length})</summary>${seccion(cerrados)}</details>` : ''}
    ${nota('Los valores de intereses y fechas de fin son un estimado con la cuota y la tasa que escribiste. El valor exacto está en el extracto de tu banco.')}`
    : `<section style="margin-top: 18px; padding: 24px 22px; ${CARD}">
      ${chip('banco', 44, 14)}
      <div style="margin-top: 14px; font-size: 18px; letter-spacing: -0.02em">Lleva el control de tus deudas</div>
      <div style="margin-top: 6px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.65)">Agrega créditos de libre inversión, hipotecario, de vehículo, educativo, libranza, préstamos con personas… y también la plata que tú prestaste. Verás cuánto debes, cuándo pagar, cuánto pagas en intereses y cuánto te ahorras si abonas a capital.</div>
      <button data-nuevo2 class="btn primary block mt16">Agregar crédito o préstamo</button>
    </section>`}
  </div>`;
  const nuevo = () => abrirCredito({ alGuardar: refrescar });
  el.querySelector('[data-nuevo]').onclick = nuevo;
  el.querySelectorAll('[data-nuevo-prestamo]').forEach(b => b.onclick = () => abrirCredito({ sentido: 'me_deben', alGuardar: refrescar }));
  el.querySelector('[data-nuevo2]')?.addEventListener('click', nuevo);
}

// ===================== Detalle =====================
export async function renderCredito(el, id, refrescar) {
  const c = await C.credito(id).catch(() => null);
  if (!c) { location.hash = '#/finanzas/creditos'; return; }
  const [pagos, bienes] = await Promise.all([C.pagosDe(id), B.bienes()]);
  const bien = bienes.find(b => b.credito_id === id);
  const part = bien ? B.participacion(bien, [c], pagos) : null;
  const s = C.saldo(c, pagos), monto = Number(c.monto) || 0;
  const pagado = monto ? Math.max(0, Math.min(1, 1 - s / monto)) : 0;
  const pp = C.proximoPago(c, pagos);
  const cuota = C.cuota(c);
  const proy = C.proyeccion(c, s);
  const r = C.tasaMensual(c);
  const meDeben = c.sentido === 'me_deben';
  const sinCuota = !meDeben && ['persona', 'otro'].includes(c.tipo) && !(cuota > 0) && !c.dia_pago;
  const din = v => F.dinero(v, c.moneda);
  const totalPagado = pagos.reduce((x, p) => x + Number(p.monto), 0);
  const interesPagado = pagos.reduce((x, p) => x + Number(p.interes || 0) + Number(p.seguro || 0), 0);

  el.innerHTML = `<div class="screen fin">
    <div style="display: flex; align-items: center; justify-content: space-between">${volver('#/finanzas/creditos')}${linkOro('data-editar', 'Editar').replace('font-size: 13px', 'font-size: 14px')}</div>
    <div style="margin-top: 18px; display: flex; gap: 10px; align-items: center">${tagMoneda(C.nombreTipo(c).toUpperCase(), meDeben ? ORO : ACC)}${c.moneda !== 'COP' ? tagMoneda(c.moneda, F.COLOR_MONEDA[c.moneda]) : ''}</div>
    <h1 style="margin: 6px 0 0; font-weight: 300; font-size: 34px; line-height: 1.05; letter-spacing: -0.04em">${esc(c.nombre)}</h1>
    ${c.entidad ? `<div style="margin-top: 4px; font-size: 14px; color: rgba(255,255,255,0.6)">${meDeben ? 'Te debe ' : ''}${esc(c.entidad)}</div>` : ''}

    ${part ? `<a href="#/finanzas/bienes" style="margin-top: 14px; padding: 14px 16px; border-radius: 20px; background: rgba(255,255,255,0.05); display: flex; align-items: center; gap: 12px; color: #F2F2EE">${chip(B.iconoTipo(bien), 34, 11)}<div style="flex: 1; min-width: 0"><div style="font-size: 14px">${esc(bien.nombre)} vale ${F.dinero(part.valor, bien.moneda)}</div><div style="font-size: 12px; color: ${UP}">${pct(part.pct)} ya es tuyo · ${F.dinero(part.tuyo, bien.moneda)}</div></div><span style="opacity: .5">›</span></a>` : !meDeben && ['hipotecario', 'leasing', 'vehiculo'].includes(c.tipo) ? `<button data-agregar-bien style="margin-top: 14px; width: 100%; padding: 14px 16px; border-radius: 20px; border: 1px dashed rgba(255,255,255,0.2); text-align: left; font-size: 13px; color: rgba(255,255,255,0.7)">${icon('plus', 14)} Agrega ${c.tipo === 'vehiculo' ? 'el carro' : 'el inmueble'} como bien para ver cuánto ya es tuyo</button>` : ''}

    <section style="margin-top: 18px; padding: 22px; ${CARD}; ${pp?.vencida ? 'border-color: rgba(210,105,79,0.5)' : ''}">
      <div style="${MONO}">${c.cerrado ? (meDeben ? 'YA TE PAGÓ TODO' : 'PAGADO POR COMPLETO') : meDeben ? 'TE FALTA COBRAR' : 'TE FALTA PAGAR'}</div>
      <div style="margin-top: 8px; font-weight: 300; font-size: 46px; letter-spacing: -0.045em">${din(s)}</div>
      ${c.moneda !== 'COP' ? `<div style="font-size: 14px; color: #D3B36A">≈ ${F.cop(s * F.tasaDe(await F.tasas(), c.moneda))} COP</div>` : ''}
      <div style="margin-top: 16px">${barra(pagado * 100, meDeben ? ORO : ACC)}</div>
      <div style="margin-top: 8px; display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.6)"><span>${meDeben ? 'Te ha devuelto' : 'Llevas'} ${pct(pagado)} de ${din(monto)}</span>${pp ? `<span>${textoPago(pp)}</span>` : ''}</div>
    </section>

    <div style="margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
      ${stat('Cuota mensual', cuota ? din(cuota) : '—', Number(c.seguro_mensual) ? `incluye ${din(c.seguro_mensual)} de seguros` : c.dia_pago ? `el día ${c.dia_pago} de cada mes` : 'sin fecha fija')}
      ${stat('Interés', Number(c.interes_ea) ? `${String(c.interes_ea).replace('.', ',')}% E.A.` : 'Sin interés', r ? `${(r * 100).toLocaleString('es-CO', { maximumFractionDigits: 2 })}% al mes` : '')}
      ${proy && !c.cerrado ? stat('Terminas', fechaCorta(proy.fin).replace(/^\S+ \d+ /, '').replace(/^./, x => x.toUpperCase()) + ' ' + proy.fin.slice(0, 4), `faltan ${proy.cuotas} ${proy.cuotas === 1 ? 'cuota' : 'cuotas'}`) : stat('Plazo', c.plazo_meses ? `${c.plazo_meses} meses` : 'Libre', c.fecha_inicio ? `desde ${fechaCorta(c.fecha_inicio).replace(/^\S+ /, '')} ${c.fecha_inicio.slice(0, 4)}` : '')}
      ${proy && !c.cerrado && r ? stat(meDeben ? 'Intereses por cobrar' : 'Intereses por pagar', din(proy.interes), 'estimado', meDeben ? UP : ORO) : stat(meDeben ? 'Te ha pagado' : 'Has pagado', din(totalPagado), interesPagado ? `${din(interesPagado)} en intereses y seguros` : `${pagos.length} ${pagos.length === 1 ? 'pago' : 'pagos'}`)}
    </div>

    ${!meDeben && !c.cerrado && proy && r ? `${h2('¿Y si abonas a capital?')}
    <section style="margin-top: 12px; padding: 18px; ${CARD}">
      <div style="font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.7)">Escribe cuánto podrías abonar y mira cuánto te ahorras.</div>
      <div class="field" style="margin-top: 12px; border-radius: 18px; background: rgba(255,255,255,0.05); padding: 0 14px">${icon('efectivo')}<label class="lbl">Abono extra</label><input data-sim inputmode="decimal" placeholder="Ej: 1.000.000"></div>
      <div data-sim-res style="margin-top: 12px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.6)">Con la cuota normal pagarías unos <b style="color: #F2F2EE; font-weight: 500">${din(proy.interes)}</b> más en intereses.</div>
    </section>` : ''}

    ${h2(meDeben ? 'Pagos recibidos' : 'Pagos', pagos.length ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${din(totalPagado)}</span>` : '')}
    ${pagos.length ? `<section style="margin-top: 12px; padding: 4px 18px; ${CARD}">${pagos.map((p, k) => `<button data-pago="${p.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${k ? LINEA : ''}">
        <span style="width: 8px; height: 8px; flex: none; border-radius: 50%; background: ${p.extra ? ORO : meDeben ? ORO : ACC}"></span>
        <div style="flex: 1; min-width: 0"><div style="font-size: 14px">${p.extra ? 'Abono a capital' : meDeben ? 'Pago recibido' : sinCuota ? 'Pago' : 'Cuota'} · ${fechaCorta(p.fecha).replace(/^\S+ /, '')}</div><div style="font-size: 11px; color: rgba(255,255,255,0.55)">${[`capital ${din(p.capital)}`, Number(p.interes) ? `interés ${din(p.interes)}` : '', Number(p.seguro) ? `seguro ${din(p.seguro)}` : ''].filter(Boolean).join(' · ')}</div></div>
        <div style="font-size: 14px">${din(p.monto)}</div></button>`).join('')}</section>`
      : `<section style="margin-top: 12px; padding: 18px; ${CARD}; font-size: 14px; color: rgba(255,255,255,0.65)">Aún no hay pagos registrados.</section>`}

    ${c.cerrado ? '' : `<div style="margin-top: 18px; display: flex; gap: 10px">
      ${meDeben || sinCuota ? '' : `<button data-abono style="flex: 1; height: 54px; border-radius: 27px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); font-size: 15px">Abonar a capital</button>`}
      <button data-pagar style="flex: 1; height: 54px; border-radius: 27px; background: ${ACC}; color: #0A0A08; font-size: 15px; font-weight: 600">${meDeben ? 'Registrar pago recibido' : sinCuota ? 'Registrar un pago' : 'Pagar cuota'}</button>
    </div>`}
    ${c.notas ? nota(esc(c.notas)) : ''}
  </div>`;

  el.querySelector('[data-editar]').onclick = () => abrirCredito({ credito: c, alGuardar: refrescar });
  el.querySelector('[data-agregar-bien]')?.addEventListener('click', async () => { const { abrirBien } = await import('./fin-bienes.js'); abrirBien({ inicial: { nombre: c.nombre, tipo: c.tipo === 'vehiculo' ? 'vehiculo' : 'inmueble', moneda: c.moneda, credito_id: c.id, fecha_compra: c.fecha_inicio || '' }, alGuardar: refrescar }); });
  el.querySelector('[data-pagar]')?.addEventListener('click', () => abrirPagoCredito({ credito: c, saldoHoy: s, modo: 'cuota', alGuardar: refrescar }));
  el.querySelector('[data-abono]')?.addEventListener('click', () => abrirPagoCredito({ credito: c, saldoHoy: s, modo: 'extra', alGuardar: refrescar }));
  el.querySelectorAll('[data-pago]').forEach(b => b.onclick = async () => {
    const p = pagos.find(x => x.id === b.dataset.pago);
    if (await confirmar(`¿Borrar este pago de ${din(p.monto)}? ${p.movimiento_id ? 'También se borra el movimiento de la cuenta.' : ''}`, 'Borrar')) { await C.borrarPago(p); toast('Pago borrado'); refrescar(); }
  });
  const sim = el.querySelector('[data-sim]');
  if (sim) sim.oninput = () => {
    const a = numero(sim.value), res = el.querySelector('[data-sim-res]');
    if (!(a > 0)) { res.innerHTML = `Con la cuota normal pagarías unos <b style="color: #F2F2EE; font-weight: 500">${din(proy.interes)}</b> más en intereses.`; return; }
    if (a >= s) { res.innerHTML = `<span style="color: ${UP}">Con eso terminas de pagar el crédito</span> y te ahorras unos <b style="color: #F2F2EE; font-weight: 500">${din(proy.interes)}</b> en intereses.`; return; }
    const x = C.simularAbono(c, s, a);
    res.innerHTML = x ? `Terminarías <b style="color: #F2F2EE; font-weight: 500">${x.cuotasMenos} ${x.cuotasMenos === 1 ? 'cuota' : 'cuotas'} antes</b> y te ahorrarías unos <b style="color: ${UP}; font-weight: 500">${din(x.ahorro)}</b> en intereses.` : '';
  };
}

// ===================== Hoja: crédito =====================
const DIAS = [['', 'Sin fecha fija'], ...Array.from({ length: 31 }, (_, k) => [k + 1, `Día ${k + 1}`])];
export async function abrirCredito({ credito = null, sentido = 'debo', alGuardar } = {}) {
  const c = credito ? { ...credito, tasa_tipo: 'EA' } : { sentido, tipo: sentido === 'me_deben' ? 'persona' : 'libre_inversion', moneda: 'COP', fecha_inicio: hoy(), tasa_tipo: 'EA' };
  const leer = root => root.querySelectorAll('[name]').forEach(i => { c[i.name] = i.value; });
  const html = () => {
    const meDeben = c.sentido === 'me_deben';
    const tipos = meDeben ? C.TIPOS_ME_DEBEN : C.TIPOS_DEBO;
    if (!tipos.some(t => t[0] === c.tipo)) c.tipo = tipos[0][0];
    const conBanco = !meDeben && c.tipo !== 'persona' && c.tipo !== 'otro';
    // Préstamos entre personas: pueden no tener cuota, ni fecha, ni intereses
    if (c.libre === undefined) c.libre = !conBanco && !(Number(c.cuota) > 0) && !c.dia_pago && !Number(c.plazo_meses);
    if (c.conInteres === undefined) c.conInteres = conBanco || Number(c.interes_ea) > 0;
    const libre = !conBanco && c.libre, conInteres = conBanco || c.conInteres;
    const ea = c.tasa_tipo === 'MV' ? (Math.pow(1 + numero(c.interes_ea) / 100, 12) - 1) * 100 : numero(c.interes_ea);
    const calc = C.cuota({ ...c, cuota: 0, interes_ea: ea, monto: numero(c.monto), plazo_meses: Number(c.plazo_meses), seguro_mensual: numero(c.seguro_mensual) });
    return `
    ${encabezado(credito ? 'EDITAR' : meDeben ? 'NUEVO PRÉSTAMO' : 'NUEVO CRÉDITO')}
    ${credito ? '' : `<div class="seg mt16">${[['debo', 'Yo debo'], ['me_deben', 'Me deben']].map(([k, n]) => `<button type="button" data-sentido="${k}" class="${c.sentido === k ? 'on' : ''}">${n}</button>`).join('')}</div>`}
    <input name="nombre" value="${esc(c.nombre || '')}" placeholder="${meDeben ? 'Ej: Préstamo a Juan' : c.tipo === 'persona' ? 'Ej: Préstamo de mi mamá' : c.tipo === 'hipotecario' ? 'Ej: Apartamento' : c.tipo === 'vehiculo' ? 'Ej: Carro' : 'Ej: Crédito Bancolombia'}" ${credito ? '' : 'autofocus'} style="width:100%;margin-top:16px;border:0;background:transparent;font-size:24px;letter-spacing:-0.03em;outline:none;padding:0;color:#F2F2EE">
    <div class="group mt16">
      ${campo('banco', 'Tipo', sel('tipo', tipos.map(t => [t[0], t[1]]), c.tipo))}
      ${campo('user', meDeben ? 'A quién' : conBanco ? 'Banco o entidad' : 'Quién te prestó', `<input name="entidad" value="${esc(c.entidad || '')}" placeholder="${meDeben || !conBanco ? 'Nombre' : 'Ej: Davivienda'}">`)}
      ${campo('finanzas', 'Moneda', sel('moneda', F.MONEDAS.map(m => [m, m]), c.moneda))}
      ${campo('efectivo', 'Monto prestado', `<input name="monto" inputmode="decimal" value="${fmtInput(c.monto)}" placeholder="0">`)}
      ${campo('alerta', meDeben ? 'Te debe hoy' : 'Debes hoy', `<input name="saldo_inicial" inputmode="decimal" value="${fmtInput(c.saldo_inicial)}" placeholder="Igual al monto">`)}
      ${campo('cal', 'Fecha del préstamo', `<input type="date" name="fecha_inicio" value="${esc(c.fecha_inicio || '')}">`)}
    </div>
    <div style="margin: 18px 4px 8px; ${MONO}">${conBanco ? 'CUOTAS E INTERÉS' : 'CÓMO SE PAGA'}</div>
    ${conBanco ? '' : `<div class="seg">${[[1, 'Cuando pueda'], [0, 'Cuota cada mes']].map(([k, n]) => `<button type="button" data-libre="${k}" class="${+libre === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="seg mt8" style="margin-top: 8px">${[[0, 'Sin intereses'], [1, 'Con intereses']].map(([k, n]) => `<button type="button" data-interes="${k}" class="${+conInteres === k ? 'on' : ''}">${n}</button>`).join('')}</div>`}
    ${libre && !conInteres ? '' : `<div class="group" style="margin-top: ${conBanco ? 0 : 10}px">
      ${libre ? '' : campo('cuotas', 'Plazo (meses)', `<input name="plazo_meses" inputmode="numeric" value="${esc(c.plazo_meses || '')}" placeholder="${conBanco ? 'Ej: 60' : 'Libre'}">`)}
      ${conInteres ? campo('repeat', 'Interés', `<span style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><input name="interes_ea" inputmode="decimal" value="${fmtInput(c.interes_ea)}" placeholder="0" style="width:70px">${sel('tasa_tipo', [['EA', '% E.A.'], ['MV', '% mes']], c.tasa_tipo)}</span>`) : ''}
      ${conBanco ? campo('escudo', 'Seguros al mes', `<input name="seguro_mensual" inputmode="decimal" value="${fmtInput(c.seguro_mensual)}" placeholder="0">`) : ''}
      ${libre ? '' : campo('efectivo', 'Cuota mensual', `<input name="cuota" inputmode="decimal" value="${fmtInput(c.cuota)}" placeholder="${calc ? 'Calculada: ' + fmtInput(Math.round(calc)) : 'Opcional'}">`)}
      ${libre ? '' : campo('clock', 'Día de pago', sel('dia_pago', conBanco ? DIAS : DIAS.slice(1), c.dia_pago || (conBanco ? '' : 1)))}
    </div>`}
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">${conBanco
      ? `Encuentras la tasa, la cuota y los seguros en el extracto o en la app del banco. Si dejas la cuota vacía, Boaz la calcula con el monto, el plazo y la tasa.${c.tipo === 'hipotecario' || c.tipo === 'leasing' ? ' Si tu crédito está en UVR, escribe la cuota que te cobran hoy y actualízala cuando cambie.' : ''}`
      : libre ? (meDeben ? 'Sin fecha fija: cada vez que te pague, regístralo en el préstamo.' : 'Sin fecha fija: no se aparta nada en tu plan. Cada vez que le pagues, regístralo en el préstamo.')
      : meDeben ? 'Escribe cuánto te paga cada mes y qué día.' : 'Escribe cuánto le pagas cada mes y qué día; Boaz lo aparta en tu plan.'}</p>
    <div class="group mt16">${campo('note', 'Notas', `<input name="notas" value="${esc(c.notas || '')}" placeholder="Opcional">`)}</div>
    ${credito ? `<button class="btn glass block mt16" data-borrar style="color:var(--text-2)">${icon('trash', 16)} Eliminar</button>` : ''}`;
  };
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const repintar = () => { leer(sheet); sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
  const guardar = async () => {
    leer(sheet);
    if (!String(c.nombre || '').trim()) return toast('Ponle un nombre');
    const monto = numero(c.monto);
    if (!(monto > 0)) return toast('Escribe el monto prestado');
    const conBanco = c.sentido !== 'me_deben' && c.tipo !== 'persona' && c.tipo !== 'otro';
    const libre = !conBanco && c.libre;
    if (!conBanco && !c.conInteres) c.interes_ea = '';
    if (libre) Object.assign(c, { plazo_meses: '', cuota: '', dia_pago: '' });
    const tasa = numero(c.interes_ea);
    const datos = {
      ...(credito ? { id: credito.id } : {}),
      nombre: c.nombre.trim(), tipo: c.tipo, sentido: c.sentido, entidad: (c.entidad || '').trim() || null, moneda: c.moneda,
      monto, saldo_inicial: numero(c.saldo_inicial) || null, fecha_inicio: c.fecha_inicio || null,
      plazo_meses: Number(c.plazo_meses) || null,
      interes_ea: tasa ? (c.tasa_tipo === 'MV' ? Math.round((Math.pow(1 + tasa / 100, 12) - 1) * 10000) / 100 : tasa) : null,
      cuota: numero(c.cuota) || null, seguro_mensual: conBanco ? numero(c.seguro_mensual) || null : null, dia_pago: Number(c.dia_pago) || null, notas: (c.notas || '').trim() || null,
    };
    try { await C.guardarCredito(datos); close(); toast(credito ? 'Guardado' : c.sentido === 'me_deben' ? 'Préstamo guardado' : 'Crédito guardado'); alGuardar?.(); }
    catch (e) { console.error(e); toast(/creditos|relation|schema cache/i.test(e.message || '') ? 'Falta un paso en Supabase para los créditos' : 'No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-sentido]').forEach(b => b.onclick = () => { leer(sheet); c.sentido = b.dataset.sentido; delete c.libre; delete c.conInteres; repintar(); });
    sheet.querySelectorAll('[data-libre]').forEach(b => b.onclick = () => { leer(sheet); c.libre = b.dataset.libre === '1'; repintar(); });
    sheet.querySelectorAll('[data-interes]').forEach(b => b.onclick = () => { leer(sheet); c.conInteres = b.dataset.interes === '1'; repintar(); });
    const tipo = sheet.querySelector('[name=tipo]'); if (tipo) tipo.onchange = () => { if (!credito) { delete c.libre; delete c.conInteres; } repintar(); };
    const tt = sheet.querySelector('[name=tasa_tipo]'); if (tt) tt.onchange = repintar;
    ['monto', 'plazo_meses', 'interes_ea', 'seguro_mensual'].forEach(n => { const s = sheet.querySelector(`[name=${n}]`); if (s) s.onchange = repintar; });
    sheet.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (await confirmar('¿Eliminar este crédito y sus pagos? Los movimientos de tus cuentas se conservan.', 'Eliminar')) { await C.borrarCredito(credito.id); close(); toast('Eliminado'); location.hash = '#/finanzas/creditos'; }
    });
  }
  enlazar();
}

// ===================== Hoja: pago =====================
export async function abrirPagoCredito({ credito: c, saldoHoy, modo = 'cuota', alGuardar }) {
  const ctas = (await F.cuentas()).filter(x => x.tipo !== 'tarjeta' || c.sentido !== 'me_deben');
  const meDeben = c.sentido === 'me_deben';
  const cuota = Math.min(C.cuota(c), saldoHoy + Math.round(saldoHoy * C.tasaMensual(c)) + (Number(c.seguro_mensual) || 0));
  const todo = saldoHoy + Math.round(saldoHoy * C.tasaMensual(c)) + (Number(c.seguro_mensual) || 0);
  const opciones = meDeben || (['persona', 'otro'].includes(c.tipo) && !(C.cuota(c) > 0) && !c.dia_pago) ? [['cuota', 'Abono'], ['total', 'Todo']] : [['cuota', 'Cuota'], ['extra', 'Abono a capital'], ['total', 'Pagar todo']];
  const m = { modo, monto: '', cuenta_id: ctas.find(x => x.tipo === 'ahorros')?.id || '', fecha: hoy() };
  const montoDe = k => k === 'total' ? todo : k === 'cuota' && cuota ? cuota : 0;
  m.monto = fmtInput(Math.round(montoDe(modo)));
  let rep = null;
  const calcular = () => {
    const monto = numero(m.monto);
    const r = C.repartir(c, saldoHoy, monto, m.modo === 'extra' ? 'extra' : 'cuota');
    if (m.interes !== undefined && m.modo !== 'extra') { r.interes = Math.min(numero(m.interes), monto); r.capital = Math.max(0, Math.min(monto - r.interes - r.seguro, saldoHoy)); }
    return r;
  };
  const din = v => F.dinero(v, c.moneda);
  const html = () => {
    rep = calcular();
    return `
    ${encabezado(meDeben ? 'PAGO RECIBIDO' : m.modo === 'extra' ? 'ABONO A CAPITAL' : 'PAGAR', 'Guardar')}
    <div style="margin-top: 14px; font-size: 22px; letter-spacing: -0.03em">${esc(c.nombre)}</div>
    <div style="font-size: 13px; color: rgba(255,255,255,0.6)">${meDeben ? 'Te debe' : 'Debes'} ${din(saldoHoy)}</div>
    <div class="seg mt16">${opciones.map(([k, n]) => `<button type="button" data-modo="${k}" class="${m.modo === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="group mt16">
      ${campo('efectivo', `Monto (${c.moneda})`, `<input name="monto" inputmode="decimal" value="${esc(m.monto)}" placeholder="0" ${m.monto ? '' : 'autofocus'}>`)}
      ${campo('banco', meDeben ? 'Entró a' : 'Desde', sel('cuenta_id', [['', 'No registrar en una cuenta'], ...ctas.map(x => [x.id, x.nombre])], m.cuenta_id))}
      ${campo('cal', 'Fecha', `<input type="date" name="fecha" value="${m.fecha}">`)}
      ${m.modo !== 'extra' && C.tasaMensual(c) ? campo('repeat', 'De eso, intereses', `<input name="interes" inputmode="decimal" value="${fmtInput(Math.round(rep.interes))}" placeholder="0">`) : ''}
    </div>
    <section style="margin-top: 14px; padding: 14px 16px; border-radius: 20px; background: rgba(255,255,255,0.05); font-size: 13px; display: flex; flex-direction: column; gap: 6px">
      ${rep.interes ? `<div style="display: flex; justify-content: space-between"><span style="color: rgba(255,255,255,0.65)">Intereses</span><span>${din(rep.interes)}</span></div>` : ''}
      ${rep.seguro ? `<div style="display: flex; justify-content: space-between"><span style="color: rgba(255,255,255,0.65)">Seguros</span><span>${din(rep.seguro)}</span></div>` : ''}
      <div style="display: flex; justify-content: space-between"><span style="color: rgba(255,255,255,0.65)">${meDeben ? 'Baja lo que te debe' : 'Baja tu deuda'}</span><span style="color: ${UP}">${din(rep.capital)}</span></div>
      <div style="display: flex; justify-content: space-between; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.08)"><span style="color: rgba(255,255,255,0.65)">${meDeben ? 'Te quedará debiendo' : 'Quedarás debiendo'}</span><span>${din(Math.max(0, saldoHoy - rep.capital))}</span></div>
    </section>
    <p class="tiny faint" style="margin:10px 4px 0;line-height:1.5">${m.modo === 'extra' ? 'Todo el abono va a capital: baja la deuda y los intereses de los próximos meses. Pídele al banco que lo aplique a reducir el plazo para ahorrar más.' : meDeben ? 'Si eliges una cuenta, el pago queda como ingreso en esa cuenta.' : 'Si eliges una cuenta, el pago queda como gasto de esa cuenta en la categoría Créditos. Revisa el interés exacto en tu extracto.'}</p>`;
  };
  const { el, close } = openOverlay(html());
  const sheet = el.querySelector('.sheet');
  const leer = () => sheet.querySelectorAll('[name]').forEach(i => { m[i.name] = i.value; });
  const repintar = () => { sheet.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); enlazar(); };
  const guardar = async () => {
    leer(); rep = calcular();
    const monto = numero(m.monto);
    if (!(monto > 0)) return toast('Escribe el monto');
    try {
      const queda = await C.registrarPago(c, { monto, ...rep, fecha: m.fecha || hoy(), cuenta_id: m.cuenta_id || null, extra: m.modo === 'extra' }, saldoHoy);
      close(); toast(queda <= 0.5 ? (meDeben ? '¡Ya te pagó todo!' : '¡Crédito pagado por completo!') : 'Pago registrado'); alGuardar?.();
    } catch (e) { console.error(e); toast('No se pudo guardar'); }
  };
  function enlazar() {
    cerrarCon(sheet, close, guardar);
    sheet.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => { leer(); m.modo = b.dataset.modo; delete m.interes; m.monto = fmtInput(Math.round(montoDe(m.modo))); repintar(); if (!m.monto) sheet.querySelector('[name=monto]').focus(); });
    sheet.querySelector('[name=monto]').onchange = () => { leer(); delete m.interes; repintar(); };
    const it = sheet.querySelector('[name=interes]'); if (it) it.onchange = () => { leer(); repintar(); };
  }
  enlazar();
}
