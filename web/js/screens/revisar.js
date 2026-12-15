// Revisar mis datos: una lista guiada de lo que Boaz necesita saber para que el plan, las tarjetas,
// los créditos y los avisos funcionen bien. Cada punto dice qué falta y abre el formulario para completarlo.
// Lo que solo tú puedes confirmar (que los saldos y las deudas coinciden con el banco) se confirma con un toque
// y se vuelve a preguntar cada 30 días.
import * as db from '../db.js';
import * as F from '../finanzas.js';
import * as PL from '../plan.js';
import * as Cr from '../creditos.js';
import * as Cs from '../cosas.js';
import * as Cd from '../candado.js';
import { esc, icon, hoy, addDays, toast } from '../util.js';
import { ACC, ORO, UP, CARD, MONO, LINEA, nota } from './estilo.js';
import { cabeza } from './vida-form.js';
import { abrirCuenta, abrirInversion, abrirTasas } from './fin-hojas.js';
import { abrirRecurrente, abrirCuadrar } from './fin-plan.js';
import { abrirCredito } from './fin-creditos.js';
import { abrirSeguridad, abrirDosPasos, estadoDosPasos } from './seguridad.js';

const VIGENCIA = 30; // días que dura una confirmación
const fechaCorta = f => new Date(f + 'T12:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });

// Junta todo lo que hay que revisar. Cada punto: { grupo, id, titulo, detalle, estado, boton, hacer, boton2, hacer2 }
// estado: 'ok' (listo), 'falta' (falta un dato), 'confirmar' (solo tú sabes si está bien), 'extra' (opcional)
export async function revisar() {
  const h = hoy();
  const [t, recs, ctas, creds, pagosCred, invs, aj, movs] = await Promise.all([
    F.tasas(), PL.recurrentes().catch(() => []), F.cuentas(), Cr.creditos(), Cr.todosPagos(),
    F.inversiones().catch(() => []), Cs.ajustes(), F.todosMovimientos().catch(() => []),
  ]);
  const saldos = await F.saldos(ctas, t);
  const rev = aj.revisado || {};
  const vigente = k => rev[k] && addDays(rev[k], VIGENCIA) >= h;
  const out = [];
  const p = (grupo, x) => out.push({ grupo, ...x });

  // ---------- Tu dinero ----------
  const sal = PL.salarioPrincipal(recs, t);
  if (!sal) p('dinero', { id: 'salario', titulo: 'Tu salario', estado: 'falta', detalle: 'Dime cuánto te llega y cada cuánto. Con eso se reparte el plan de cada pago.', boton: 'Agregar', hacer: r => abrirRecurrente({ clase: 'salario', alGuardar: r }) });
  else {
    const sinDia = ['semanal', 'mensual', 'quincenal', 'anual'].includes(sal.frecuencia) && (sal.dia === null || sal.dia === undefined || sal.dia === '');
    p('dinero', { id: 'salario', titulo: 'Tu salario', estado: sinDia ? 'falta' : 'ok', detalle: sinDia ? 'Falta el día en que te llega.' : `${F.dinero(sal.monto, sal.moneda)} · ${PL.cadaCuanto(sal).toLowerCase()}`, boton: sinDia ? 'Completar' : 'Ver', hacer: r => abrirRecurrente({ rec: sal, alGuardar: r }) });
  }

  const paraGastar = ctas.filter(F.paraGastar);
  if (!paraGastar.length) p('dinero', { id: 'cuentas', titulo: 'Tus cuentas', estado: 'falta', detalle: 'Agrega la cuenta donde te llega el salario (y el efectivo, si manejas).', boton: 'Agregar', hacer: r => abrirCuenta({ tipo: 'ahorros', alGuardar: r }) });
  else {
    const total = paraGastar.reduce((s, c) => s + (saldos[c.id] || 0) * F.tasaDe(t, c.moneda), 0);
    p('dinero', vigente('saldos')
      ? { id: 'saldos', titulo: 'Saldos de tus cuentas', estado: 'ok', detalle: `Confirmados el ${fechaCorta(rev.saldos)} · ${F.cop(total)} para gastar`, boton: 'Revisar', hacer: r => abrirCuadrar({ ctas, saldos, t, alGuardar: async () => { await marcar('saldos'); r(); } }) }
      : { id: 'saldos', titulo: 'Saldos de tus cuentas', estado: 'confirmar', detalle: `Boaz calcula ${F.cop(total)} entre ${paraGastar.map(c => c.nombre).join(', ')}. Compáralo con tu banco y corrige lo que no cuadre.`, boton: 'Revisar', hacer: r => abrirCuadrar({ ctas, saldos, t, alGuardar: async () => { await marcar('saldos'); r(); } }) });
  }

  // Una cuenta de débito o el efectivo no pueden quedar en negativo: casi siempre falta registrar algo
  for (const c of paraGastar.filter(c => (saldos[c.id] || 0) < -0.5)) p('dinero', { id: 'neg-' + c.id, titulo: `${c.nombre} en negativo`, estado: 'falta', detalle: `Boaz calcula ${F.dinero(saldos[c.id], c.moneda)}. Seguramente falta registrar un ingreso o el saldo con el que empezaste. Escribe cuánto tienes de verdad.`, boton: 'Corregir', hacer: r => abrirCuadrar({ ctas, saldos, t, alGuardar: async () => { await marcar('saldos'); r(); } }) });

  const faltan = PL.faltanDatos({ creds, pagosCred, ctas, movs });
  for (const c of ctas.filter(c => c.tipo === 'tarjeta')) {
    const f = faltan.find(x => x.tipo === 'tarjeta' && x.id === c.id);
    const deuda = Math.max(0, -(saldos[c.id] || 0));
    if (f) p('tarjetas', { id: 'tj-' + c.id, titulo: c.nombre, estado: 'falta', detalle: `Falta ${unir(f.falta)}.${['persona', 'otro'].includes(c.tipo) ? '' : ' Si es un préstamo de un familiar o amigo sin cuota fija, toca Completar y cambia el tipo a “Préstamo de una persona”.'}`, boton: 'Completar', hacer: r => abrirCuenta({ cuenta: c, alGuardar: r }) });
    else if (!vigente('tj-' + c.id)) p('tarjetas', { id: 'tj-' + c.id, titulo: c.nombre, estado: 'confirmar', detalle: `¿Debes ${F.dinero(deuda, c.moneda)} en esta tarjeta?${!Number(c.cupo) ? ' Tampoco tiene cupo: agrégalo para ver cuánto te queda disponible.' : ''}`, boton: 'Sí, es eso', hacer: async r => { await marcar('tj-' + c.id); r(); }, boton2: 'Corregir', hacer2: r => abrirCuenta({ cuenta: c, alGuardar: r }) });
    else p('tarjetas', { id: 'tj-' + c.id, titulo: c.nombre, estado: 'ok', detalle: `Debes ${F.dinero(deuda, c.moneda)} · confirmado el ${fechaCorta(rev['tj-' + c.id])}`, boton: 'Ver', hacer: r => abrirCuenta({ cuenta: c, alGuardar: r }) });
  }

  for (const c of creds.filter(c => !c.cerrado && c.sentido !== 'me_deben')) {
    const s = Cr.saldo(c, pagosCred);
    const f = faltan.find(x => x.tipo === 'credito' && x.id === c.id);
    if (s <= 0) p('creditos', { id: 'cr-' + c.id, titulo: c.nombre, estado: 'confirmar', detalle: 'Según lo registrado ya no debes nada. ¿Lo terminaste de pagar?', boton: 'Sí, cerrarlo', hacer: async r => { await Cr.guardarCredito({ id: c.id, cerrado: true }); toast('Crédito cerrado'); r(); }, boton2: 'Corregir', hacer2: r => abrirCredito({ credito: c, alGuardar: r }) });
    else if (f) p('creditos', { id: 'cr-' + c.id, titulo: c.nombre, estado: 'falta', detalle: `Falta ${unir(f.falta)}.${['persona', 'otro'].includes(c.tipo) ? '' : ' Si es un préstamo de un familiar o amigo sin cuota fija, toca Completar y cambia el tipo a “Préstamo de una persona”.'}`, boton: 'Completar', hacer: r => abrirCredito({ credito: c, alGuardar: r }) });
    else if (!vigente('cr-' + c.id)) p('creditos', { id: 'cr-' + c.id, titulo: c.nombre, estado: 'confirmar', detalle: `${c.tipo === 'persona' ? `¿Le debes ${F.dinero(s, c.moneda)}${c.entidad ? ' a ' + c.entidad : ''}?` : `¿Debes ${F.dinero(s, c.moneda)}? Compáralo con tu extracto.`}${!['persona', 'otro'].includes(c.tipo) && !Number(c.interes_ea) ? ' Falta el interés: sin él no se sabe cuánto de cada cuota es interés.' : ''}`, boton: 'Sí, es eso', hacer: async r => { await marcar('cr-' + c.id); r(); }, boton2: 'Corregir', hacer2: r => abrirCredito({ credito: c, alGuardar: r }) });
    else p('creditos', { id: 'cr-' + c.id, titulo: c.nombre, estado: 'ok', detalle: `Debes ${F.dinero(s, c.moneda)} · ${Cr.cuota(c) > 0 ? `cuota ${F.dinero(Cr.cuota(c), c.moneda)}${c.dia_pago ? ' el día ' + c.dia_pago : ''}` : 'sin cuota fija'}${Number(c.interes_ea) ? '' : ', sin intereses'}`, boton: 'Ver', hacer: r => abrirCredito({ credito: c, alGuardar: r }) });
  }

  // ---------- Pagos fijos, ahorro e inversiones ----------
  const fijos = recs.filter(r => r.activo !== false && r.tipo === 'gasto');
  const malos = fijos.map(r => {
    const sinDia = !PL.esRepartido(r) && (r.dia === null || r.dia === undefined || r.dia === '');
    const sinCat = PL.esRepartido(r) && !r.categoria_id;
    const sinMonto = !(Number(r.monto) > 0);
    return { r, falta: [sinMonto && 'cuánto es', sinDia && 'el día de pago', sinCat && 'la categoría (sin ella no se sabe cuánto llevas gastado)'].filter(Boolean) };
  }).filter(x => x.falta.length);
  for (const { r, falta } of malos) p('fijos', { id: 'fijo-' + r.id, titulo: r.nombre, estado: 'falta', detalle: `Falta ${unir(falta)}.`, boton: 'Completar', hacer: x => abrirRecurrente({ rec: r, alGuardar: x }) });
  if (!fijos.length) p('fijos', { id: 'fijos', titulo: 'Pagos fijos', estado: 'falta', detalle: 'Agrega lo que pagas cada mes: arriendo o cuota de la casa, servicios, celular, gasolina, suscripciones…', boton: 'Agregar', hacer: r => abrirRecurrente({ clase: 'fijo', alGuardar: r }) });
  else if (!malos.length) p('fijos', { id: 'fijos', titulo: 'Pagos fijos', estado: vigente('fijos') ? 'ok' : 'confirmar', detalle: vigente('fijos') ? `${fijos.length} pagos · confirmados el ${fechaCorta(rev.fijos)}` : `Tienes ${fijos.length}: ${fijos.slice(0, 6).map(r => r.nombre).join(', ')}${fijos.length > 6 ? '…' : ''}. ¿Falta alguno?`, boton: vigente('fijos') ? 'Ver' : 'Están todos', hacer: async r => { if (vigente('fijos')) location.hash = '#/finanzas/plan'; else { await marcar('fijos'); r(); } }, boton2: vigente('fijos') ? '' : 'Agregar otro', hacer2: r => abrirRecurrente({ clase: 'fijo', alGuardar: r }) });

  p('fijos', aj.ahorroPago === undefined || aj.ahorroPago === null
    ? { id: 'ahorro', titulo: 'Ahorro de cada pago', estado: 'falta', detalle: 'Define cuánto guardas sí o sí cada vez que te llega el salario. Se ajusta en el Plan, en “Cada pago de tu salario”.', boton: 'Ir al plan', hacer: () => { location.hash = '#/finanzas/plan'; } }
    : { id: 'ahorro', titulo: 'Ahorro de cada pago', estado: 'ok', detalle: `${F.cop(aj.ahorroPago)} por pago`, boton: 'Ver', hacer: () => { location.hash = '#/finanzas/plan'; } });

  for (const i of invs.filter(i => Number(i.aporte_mensual) > 0 && !i.dia_aporte)) p('fijos', { id: 'inv-' + i.id, titulo: i.nombre, estado: 'falta', detalle: 'Tiene aporte mensual pero falta el día en que aportas.', boton: 'Completar', hacer: r => abrirInversion({ inv: i, alGuardar: r }) });

  if (t.fuente === 'por defecto') p('fijos', { id: 'tasas', titulo: 'Tasas del dólar y el euro', estado: 'falta', detalle: 'No se pudieron traer de internet. Escríbelas para que lo que está en dólares cuente bien.', boton: 'Escribir', hacer: r => abrirTasas({ alGuardar: r }) });

  const desde = addDays(h, -60);
  const sinCat = movs.filter(m => m.tipo === 'gasto' && !m.categoria_id && m.fecha >= desde && !m.transferencia_id);
  if (sinCat.length) p('fijos', { id: 'sincat', titulo: 'Gastos sin categoría', estado: 'falta', detalle: `${sinCat.length} ${sinCat.length === 1 ? 'gasto' : 'gastos'} de los últimos 2 meses no tienen categoría, así el plan no sabe en qué se te va la plata.`, boton: 'Ver', hacer: () => { location.hash = '#/finanzas/movimientos'; } });

  // ---------- Seguridad ----------
  if (!db.DEMO) {
    const dos = await estadoDosPasos();
    p('seguridad', { id: 'dos', titulo: 'Verificación en dos pasos', estado: dos.activa ? 'ok' : 'falta', detalle: dos.activa ? 'Activada' : 'Aunque alguien sepa tu contraseña, no podrá entrar.', boton: dos.activa ? 'Ver' : 'Activar', hacer: r => abrirDosPasos(dos.activa, r) });
  }
  p('seguridad', { id: 'bloqueo', titulo: 'Bloqueo en este dispositivo', estado: Cd.activo() ? 'ok' : 'falta', detalle: Cd.activo() ? (Cd.conBiometria() ? 'Con Face ID y código' : 'Con código') : 'Que nadie abra Boaz aunque tenga tu celular o tu Mac desbloqueado.', boton: Cd.activo() ? 'Ver' : 'Activar', hacer: r => abrirSeguridad(r) });

  return out;
}
const unir = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1];
async function marcar(k) {
  const aj = await Cs.ajustes();
  aj.revisado = { ...(aj.revisado || {}), [k]: hoy() };
  await Cs.guardarAjustes(aj);
}
// Cuántos puntos quedan pendientes (para mostrarlo en Configuración)
export async function pendientes() { try { return (await revisar()).filter(x => x.estado === 'falta' || x.estado === 'confirmar').length; } catch { return 0; } }

const GRUPOS = [['dinero', 'TU DINERO'], ['tarjetas', 'TARJETAS DE CRÉDITO'], ['creditos', 'CRÉDITOS Y PRÉSTAMOS'], ['fijos', 'PAGOS FIJOS, AHORRO Y GASTOS'], ['seguridad', 'SEGURIDAD']];
const ESTADO = {
  ok: { ic: 'check', col: UP, fondo: 'rgba(169,182,119,0.16)' },
  falta: { ic: 'alerta', col: '#D3B36A', fondo: 'rgba(201,162,74,0.16)' },
  confirmar: { ic: 'note', col: '#D3B36A', fondo: 'rgba(201,162,74,0.10)' },
};

export async function renderRevisar(el, resto, refrescar) {
  const items = await revisar();
  const cuentan = items.filter(x => x.estado !== 'extra');
  const listos = cuentan.filter(x => x.estado === 'ok').length;
  const pct = cuentan.length ? listos / cuentan.length : 1;
  const boton = (attr, txt, fuerte) => `<button type="button" ${attr} style="height: 34px; padding: 0 14px; border-radius: 17px; font-size: 13px; white-space: nowrap; ${fuerte ? `background: ${ACC}; color: #10110C; font-weight: 600` : 'background: rgba(255,255,255,0.08); color: #F2F2EE'}">${txt}</button>`;
  const fila = (x, i) => {
    const e = ESTADO[x.estado] || ESTADO.ok, n = items.indexOf(x);
    return `<div data-punto="${esc(x.id)}" style="padding: 14px 0; ${i ? LINEA : ''}">
      <div style="display: flex; gap: 12px; align-items: flex-start">
        <span style="width: 32px; height: 32px; flex: none; border-radius: 10px; display: grid; place-items: center; background: ${e.fondo}; color: ${e.col}">${icon(e.ic, 16, 2)}</span>
        <div style="flex: 1; min-width: 0">
          <div style="font-size: 15px">${esc(x.titulo)}</div>
          <div style="margin-top: 3px; font-size: 13px; line-height: 1.45; color: rgba(255,255,255,0.62)">${esc(x.detalle)}</div>
          ${x.estado === 'ok' ? '' : `<div style="margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap">${boton(`data-hacer="${n}"`, esc(x.boton), true)}${x.boton2 ? boton(`data-hacer2="${n}"`, esc(x.boton2)) : ''}</div>`}
        </div>
        ${x.estado === 'ok' ? `<button type="button" data-hacer="${n}" style="flex: none; font-size: 13px; color: #D3B36A; padding: 6px 0">${esc(x.boton)}</button>` : ''}
      </div>
    </div>`;
  };
  const faltan = cuentan.length - listos;
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Revisar mis datos', { nuevo: '', atras: '#/configuracion' })}
    <section style="margin-top: 18px; padding: 20px; ${CARD}">
      <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px"><span style="${MONO}">${faltan ? 'TE FALTA POCO' : 'TODO EN ORDEN'}</span><span style="font-size: 13px; color: rgba(255,255,255,0.6)">${listos} de ${cuentan.length} listos</span></div>
      <div style="margin-top: 10px; font-weight: 300; font-size: 40px; line-height: 1; letter-spacing: -0.04em; color: ${faltan ? '#F2F2EE' : UP}">${Math.round(pct * 100)}%</div>
      <div style="margin-top: 14px; height: 8px; border-radius: 4px; background: rgba(255,255,255,0.08); overflow: hidden"><i style="display: block; height: 100%; width: ${pct * 100}%; background: linear-gradient(90deg, ${ACC}, ${ORO}); border-radius: 4px"></i></div>
      <p style="margin: 14px 0 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65)">${faltan ? 'Completa o confirma cada punto. Con todo listo, el plan de cada pago, las tarjetas, los créditos y los avisos te dicen la verdad.' : 'Boaz tiene todo lo que necesita. Te volveré a pedir que confirmes saldos y deudas cada 30 días.'}</p>
    </section>
    ${GRUPOS.map(([g, nombre]) => { const xs = items.filter(x => x.grupo === g); if (!xs.length) return ''; const orden = [...xs.filter(x => x.estado !== 'ok'), ...xs.filter(x => x.estado === 'ok')]; return `<div style="margin-top: 24px; ${MONO}">${nombre}</div><section style="margin-top: 10px; padding: 2px 18px; ${CARD}">${orden.map(fila).join('')}</section>`; }).join('')}
    ${nota('Lo que confirmas se guarda en tu cuenta, así que sirve para todos tus dispositivos (menos el bloqueo, que es de cada uno).')}
  </div>`;
  el.querySelectorAll('[data-hacer]').forEach(b => b.addEventListener('click', () => items[+b.dataset.hacer].hacer(refrescar)));
  el.querySelectorAll('[data-hacer2]').forEach(b => b.addEventListener('click', () => items[+b.dataset.hacer2].hacer2(refrescar)));
}
