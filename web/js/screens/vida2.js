// Más · Cuerpo y vida: Personas, Documentos, Hogar, Salud, Sueño y Nutrición.
import * as C from '../cosas.js';
import { esc, icon, hoy, toast, confirmar, addDays, parseISO, weekday, DIAS_LARGOS } from '../util.js';
import { ACC, ORO, UP, ROJO, CARD, MONO, LINEA, h2, nota } from './estilo.js';
import { cuerpo } from '../silueta.js';
import { cabeza, hero, TAG, barrita, lista, vacio, botonChico, errorV, conScroll, abrirForm } from './vida-form.js';

const err = (el, t, e) => { console.error(e); el.innerHTML = `<div class="screen">${cabeza(t, { nuevo: '' })}${nota(errorV(e) + '. Escríbeme y lo revisamos.')}</div>`; };
const grande = (n, txt) => `<div style="margin-top: 14px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap"><span style="font-weight: 300; font-size: 56px; letter-spacing: -0.05em; line-height: 0.95; overflow-wrap: anywhere">${n}</span><span style="font-size: 17px; color: rgba(255,255,255,0.75)">${txt}</span></div>`;
const sub = t => `<div style="margin-top: 10px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65)">${t}</div>`;

// ===================== Personas =====================
const RELACION = [['Familia', 'Familia'], ['Amigos', 'Amigos'], ['Iglesia', 'Iglesia'], ['Trabajo', 'Trabajo'], ['Otro', 'Otro']];
export async function renderPersonas(el) {
  let xs;
  try { xs = await C.deTipo('persona'); } catch (e) { return err(el, 'Personas', e); }
  const re = conScroll(() => renderPersonas(el));
  const h = hoy();
  const conC = xs.map(p => ({ p, c: C.cumple(p, h) }));
  const proximos = conC.filter(x => x.c).sort((a, b) => a.c.dias - b.c.dias);
  const prox = proximos[0];
  const pronto = proximos.filter(x => x.c.dias <= 30);
  const cumpleTxt = c => c.dias === 0 ? '¡hoy!' : C.enDias(c.dias);
  const fila = ({ p, c }, i, _a, sinTag) => `<button data-persona="${p.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 40px; height: 40px; flex: none; border-radius: 50%; background: ${c && c.dias <= 7 ? 'rgba(201,162,74,0.2); color: #D3B36A' : 'rgba(255,255,255,0.07)'}; display: grid; place-items: center; font-size: 15px">${esc((p.titulo || '?').trim().charAt(0).toUpperCase())}</span>
      <div style="flex: 1; min-width: 0"><div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap"><span style="font-size: 15px">${esc(p.titulo)}</span>${p.estado && !sinTag ? TAG(p.estado.toUpperCase()) : ''}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${c ? `${C.fechaMedia(c.fecha)}${c.cumpleAnios ? ` · cumple ${c.cumpleAnios}` : ''}` : 'sin cumpleaños anotado'}</div></div>
      ${c ? `<span style="font-size: 12px; color: ${c.dias <= 7 ? '#D3B36A' : 'rgba(255,255,255,0.5)'}; text-align: right">${cumpleTxt(c)}</span>` : ''}</button>`;
  const grupos = RELACION.map(([r]) => [r, conC.filter(x => (x.p.estado || 'Otro') === r).sort((a, b) => a.p.titulo.localeCompare(b.p.titulo, 'es'))]).filter(g => g[1].length);
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Personas', { nuevo: 'Agregar persona' })}
    <div class="vd-cols"><div>
    ${prox ? hero(`<div style="${MONO}">${prox.c.dias === 0 ? 'HOY CUMPLE AÑOS' : 'PRÓXIMO CUMPLEAÑOS'}</div>${grande(esc(prox.p.titulo), '')}${sub(`${C.fechaMedia(prox.c.fecha)} · <span style="color: #D3B36A">${cumpleTxt(prox.c)}</span>${prox.c.cumpleAnios ? ` · cumple ${prox.c.cumpleAnios}` : ''}${prox.p.texto ? `<br>${esc(prox.p.texto)}` : ''}`)}`, { attr: `data-persona="${prox.p.id}"`, sil: true })
      : hero(`<div style="${MONO}">TU GENTE</div>${grande('Personas', '')}${sub('Anota los cumpleaños de la gente importante y te aviso en Inicio unos días antes.')}${botonChico('data-nuevo', 'Agregar a alguien')}`, { sil: true })}
    ${pronto.length > 1 ? `${h2('Próximos 30 días')}${lista(pronto.map(fila).join(''))}` : ''}
    </div><div>
    ${grupos.map(([r, ys]) => `${h2(r, `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${ys.length}</span>`)}${lista(ys.map((x, i) => fila(x, i, null, true)).join(''))}`).join('')}
    ${xs.length ? nota('Te aviso en Inicio cuando falta una semana para un cumpleaños. Puedes cambiar cuántos días antes en Ajustes.') : ''}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirPersona(null, re)));
  el.querySelectorAll('[data-persona]').forEach(b => b.addEventListener('click', () => abrirPersona(xs.find(x => x.id === b.dataset.persona), re)));
}
function abrirPersona(p, re) {
  const sinAnio = p?.fecha && +p.fecha.slice(0, 4) === C.ANIO_DESCONOCIDO;
  const v = p ? { ...p, fecha: sinAnio ? `${hoy().slice(0, 4)}${p.fecha.slice(4)}` : p.fecha, _sinAnio: sinAnio } : { estado: 'Familia' };
  abrirForm({
    titulo: p ? 'PERSONA' : 'NUEVA PERSONA', v,
    campos: [
      { k: 'titulo', tipo: 'grande', ph: 'Nombre', req: 'Escribe el nombre' },
      { k: 'estado', tipo: 'chips', opciones: RELACION },
      { k: 'fecha', tipo: 'fecha', label: 'Cumpleaños', ic: 'pastel' },
      { k: '_sinAnio', tipo: 'check', label: 'No sé en qué año nació', ic: 'cal' },
      { k: 'texto', tipo: 'area', ph: 'Notas: gustos, tallas, ideas de regalo…' },
    ],
    alGuardar: async st => {
      const fecha = st.fecha ? (st._sinAnio ? `${C.ANIO_DESCONOCIDO}${st.fecha.slice(4)}` : st.fecha) : null;
      await C.guardar({ ...(p ? { id: p.id } : { tipo: 'persona' }), titulo: st.titulo, estado: st.estado, fecha, texto: st.texto }); re(); return p ? 'Guardado' : 'Persona agregada';
    },
    alBorrar: p ? async () => { await C.borrar(p.id); re(); } : null, borrarTxt: 'Borrar persona',
  });
}

// ===================== Documentos =====================
const TIPO_DOC = [['Identidad', 'Identidad'], ['Vehículo', 'Vehículo'], ['Seguro', 'Seguro'], ['Salud', 'Salud'], ['Otro', 'Otro']];
export async function renderDocumentos(el) {
  let xs;
  try { xs = await C.deTipo('documento'); } catch (e) { return err(el, 'Documentos', e); }
  const re = conScroll(() => renderDocumentos(el));
  const h = hoy();
  const conV = xs.map(d => ({ d, v: C.vence(d, h) })).sort((a, b) => (a.v.dias ?? 99999) - (b.v.dias ?? 99999));
  const alerta = conV.filter(x => x.v.estado === 'vencido' || x.v.estado === 'pronto');
  const tag = v => v.estado === 'vencido' ? TAG('VENCIDO', ROJO) : v.estado === 'pronto' ? TAG(v.dias === 0 ? 'VENCE HOY' : `VENCE ${C.enDias(v.dias).toUpperCase()}`, '#D3B36A') : '';
  const fila = ({ d, v }, i) => `<button data-doc="${d.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 13px 0; ${i ? LINEA : ''}"><span style="width: 40px; height: 40px; flex: none; border-radius: 13px; background: ${v.estado === 'ok' || v.estado === 'sin' ? 'rgba(255,255,255,0.07)' : 'rgba(201,162,74,0.16); color: #D3B36A'}; display: grid; place-items: center">${icon('documento', 18)}</span>
      <div style="flex: 1; min-width: 0"><div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap"><span style="font-size: 15px">${esc(d.titulo)}</span>${tag(v)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${d.fecha ? `${v.dias < 0 ? 'venció' : 'vence'} el ${C.fechaConAnio(d.fecha)}` : 'sin fecha de vencimiento'}${d.estado ? ` · ${esc(d.estado)}` : ''}</div></div></button>`;
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Documentos', { nuevo: 'Agregar documento' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">DOCUMENTOS</div>${grande(alerta.length || (xs.length ? '✓' : '0'), alerta.length ? (alerta.length === 1 ? 'necesita atención' : 'necesitan atención') : xs.length ? 'todo al día' : 'documentos')}${sub(alerta.length ? alerta.map(x => `${esc(x.d.titulo)}: ${x.v.estado === 'vencido' ? 'ya venció' : C.enDias(x.v.dias)}`).join('<br>') : 'Pasaporte, cédula, licencia, SOAT, tecnomecánica, seguros… con su fecha de vencimiento, y te aviso antes.')}`, alerta.length ? { a: 'rgba(201,162,74,0.5)', b: 'rgba(110,123,79,0.4)' } : {})}
    ${nota('Guarda aquí fechas y dónde está cada documento. No guardes contraseñas ni números de tarjetas.')}
    </div><div>
    ${xs.length ? `${h2('Todos', `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${xs.length}</span>`)}${lista(conV.map(fila).join(''))}` : vacio('Aún no hay documentos', '', botonChico('data-nuevo', 'Agregar el primero'))}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirDoc(null, re)));
  el.querySelectorAll('[data-doc]').forEach(b => b.addEventListener('click', () => abrirDoc(xs.find(x => x.id === b.dataset.doc), re)));
}
function abrirDoc(d, re) {
  abrirForm({
    titulo: d ? 'DOCUMENTO' : 'NUEVO DOCUMENTO', v: d ? { ...d } : { estado: 'Identidad', numero: 30 },
    campos: [
      { k: 'titulo', tipo: 'grande', ph: 'Ej. Pasaporte', req: 'Ponle un nombre' },
      { k: 'estado', tipo: 'chips', opciones: TIPO_DOC },
      { k: 'fecha', tipo: 'fecha', label: 'Vence', ic: 'cal' },
      { k: 'numero', tipo: 'num', label: 'Avisarme (días antes)', ic: 'alerta' },
      { k: 'texto', tipo: 'area', ph: 'Notas: dónde está guardado, a quién llamar para renovarlo…' },
    ],
    alGuardar: async st => { await C.guardar({ ...(d ? { id: d.id } : { tipo: 'documento' }), titulo: st.titulo, estado: st.estado, fecha: st.fecha, numero: st.numero || 30, texto: st.texto }); re(); return d ? 'Documento guardado' : 'Documento agregado'; },
    alBorrar: d ? async () => { await C.borrar(d.id); re(); } : null, borrarTxt: 'Borrar documento',
  });
}

// ===================== Hogar =====================
export async function renderHogar(el) {
  let xs;
  try { xs = await C.deTipo('hogar'); } catch (e) { return err(el, 'Hogar', e); }
  const re = conScroll(() => renderHogar(el));
  const h = hoy();
  const F = await import('../finanzas.js');
  const pagos = xs.filter(x => x.estado !== 'mantenimiento').map(x => ({ x, p: C.pagoHogar(x, h) })).sort((a, b) => a.p.pagado - b.p.pagado || a.p.dias - b.p.dias);
  const mant = xs.filter(x => x.estado === 'mantenimiento').map(x => ({ x, p: C.pagoHogar(x, h) })).sort((a, b) => (a.p.dias ?? 9999) - (b.p.dias ?? 9999));
  const total = pagos.reduce((s, { x }) => s + (Number(x.numero) || 0), 0), pagado = pagos.filter(y => y.p.pagado).reduce((s, { x }) => s + (Number(x.numero) || 0), 0);
  const filaPago = ({ x, p }, i) => `<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><button data-pagar="${x.id}" aria-label="${p.pagado ? 'Desmarcar' : 'Marcar pagado'}" style="width: 26px; height: 26px; flex: none; border-radius: 9px; ${p.pagado ? `background: ${ACC}; color: #0A0A08` : `border: 1.5px solid ${p.toca ? '#C9A24A' : 'rgba(255,255,255,0.35)'}`}; display: grid; place-items: center">${p.pagado ? icon('check', 14, 2.4) : ''}</button>
      <button data-hogar="${x.id}" style="flex: 1; min-width: 0; text-align: left; display: flex; align-items: center; gap: 10px"><div style="flex: 1; min-width: 0"><div style="font-size: 15px; ${p.pagado ? 'color: rgba(255,255,255,0.55)' : ''}">${esc(x.titulo)}</div><div style="font-size: 12px; color: ${p.toca ? '#D3B36A' : 'rgba(255,255,255,0.5)'}">${p.txt}</div></div><span style="font-size: 15px; ${p.pagado ? 'color: rgba(255,255,255,0.55)' : ''}">${x.numero ? F.cop(x.numero) : ''}</span></button></div>`;
  const filaMant = ({ x, p }, i) => `<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 36px; height: 36px; flex: none; border-radius: 12px; background: ${p.toca ? 'rgba(201,162,74,0.16); color: #D3B36A' : 'rgba(255,255,255,0.07)'}; display: grid; place-items: center">${icon('herramienta', 16)}</span>
      <button data-hogar="${x.id}" style="flex: 1; min-width: 0; text-align: left"><div style="font-size: 15px">${esc(x.titulo)}</div><div style="font-size: 12px; color: ${p.toca ? '#D3B36A' : 'rgba(255,255,255,0.5)'}">${p.txt}${x.numero2 ? ` · cada ${x.numero2} ${Number(x.numero2) === 1 ? 'mes' : 'meses'}` : ''}</div></button>
      ${p.toca ? `<button data-hecho="${x.id}" style="height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(140,154,85,0.25); font-size: 12px">Hecho</button>` : ''}</div>`;
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Hogar', { nuevo: 'Agregar' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">PAGOS DE LA CASA · ESTE MES</div>${grande(pagos.length ? `${pagos.filter(y => y.p.pagado).length}/${pagos.length}` : '0', 'pagados')}${pagos.length ? `<div style="margin-top: 14px">${barrita(total ? pagado / total : 0, UP, 6)}</div>${sub(`${F.cop(pagado)} de ${F.cop(total)}${pagos.some(y => y.p.toca) ? ` · <span style="color: #D3B36A">${pagos.filter(y => y.p.toca).length} por pagar pronto</span>` : ''}`)}` : sub('Servicios, administración, internet, arriendo… y los mantenimientos de la casa.')}`)}
    ${h2('Pagos del mes', `<button data-nuevo-pago style="font-size: 13px; color: #D3B36A">+ Pago</button>`)}
    ${pagos.length ? lista(pagos.map(filaPago).join('')) : vacio('Sin pagos', 'Agrega los que se pagan cada mes y márcalos cuando los pagues.')}
    </div><div>
    ${h2('Mantenimientos', `<button data-nuevo-mant style="font-size: 13px; color: #D3B36A">+ Mantenimiento</button>`)}
    ${mant.length ? lista(mant.map(filaMant).join('')) : vacio('Sin mantenimientos', 'Ej. cambiar el filtro del agua cada 6 meses, revisar el gas cada año.')}
    ${nota('Al marcar un pago te pregunto si lo anotas también como gasto en Finanzas.')}
    </div></div>
  </div>`;
  const abrir = (x, tipo) => abrirItemHogar(x, tipo, re);
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrir(null, 'pago')));
  el.querySelector('[data-nuevo-pago]').addEventListener('click', () => abrir(null, 'pago'));
  el.querySelector('[data-nuevo-mant]').addEventListener('click', () => abrir(null, 'mantenimiento'));
  el.querySelectorAll('[data-hogar]').forEach(b => b.addEventListener('click', () => { const x = xs.find(y => y.id === b.dataset.hogar); abrir(x, x.estado || 'pago'); }));
  el.querySelectorAll('[data-pagar]').forEach(b => b.addEventListener('click', async () => {
    const x = xs.find(y => y.id === b.dataset.pagar), p = C.pagoHogar(x, h);
    try {
      if (p.pagado) { await C.guardar({ id: x.id, fecha: null }); re(); return; }
      await C.guardar({ id: x.id, fecha: h }); await re();
      if (Number(x.numero) > 0 && await confirmar(`¿Anotas ${F.cop(x.numero)} de ${x.titulo} como gasto en Finanzas?`, 'Anotar')) {
        const { abrirMovimiento } = await import('./fin-hojas.js');
        abrirMovimiento({ prefill: { monto: Number(x.numero), moneda: 'COP', descripcion: x.titulo, categoria: 'Hogar' } });
      } else toast('Marcado como pagado');
    } catch (e) { console.error(e); toast(errorV(e)); }
  }));
  el.querySelectorAll('[data-hecho]').forEach(b => b.addEventListener('click', async () => {
    const x = xs.find(y => y.id === b.dataset.hecho);
    try { await C.guardar({ id: x.id, fecha: C.siguienteMantenimiento(x, h) }); toast('Listo. Te recuerdo la próxima vez'); re(); } catch (e) { console.error(e); toast(errorV(e)); }
  }));
}
function abrirItemHogar(x, tipo, re) {
  abrirForm({
    titulo: x ? (tipo === 'pago' ? 'PAGO' : 'MANTENIMIENTO') : (tipo === 'pago' ? 'NUEVO PAGO' : 'NUEVO MANTENIMIENTO'), v: x ? { ...x, estado: x.estado || 'pago' } : { estado: tipo, numero2: tipo === 'pago' ? 5 : 6 },
    campos: [
      { k: 'titulo', tipo: 'grande', ph: tipo === 'pago' ? 'Ej. Energía, administración' : 'Ej. Cambiar filtro del agua', req: 'Ponle un nombre' },
      { k: 'estado', tipo: 'chips', opciones: [['pago', 'Pago mensual'], ['mantenimiento', 'Mantenimiento']] },
      { k: 'numero', tipo: 'num', label: 'Valor aprox. (COP)', ic: 'finanzas', dinero: true, si: st => st.estado !== 'mantenimiento' },
      { k: 'numero2', tipo: 'num', label: 'Se paga el día', ic: 'cal', si: st => st.estado !== 'mantenimiento' },
      { k: 'fecha', tipo: 'fecha', label: 'Próxima vez', si: st => st.estado === 'mantenimiento' },
      { k: 'numero2', tipo: 'num', label: 'Cada cuántos meses', ic: 'repeat', si: st => st.estado === 'mantenimiento' },
      { k: 'texto', tipo: 'texto', label: 'Notas', ic: 'note', ph: 'Opcional' },
    ],
    alGuardar: async st => {
      const fila = { titulo: st.titulo, estado: st.estado, numero: st.estado === 'mantenimiento' ? null : st.numero, numero2: st.numero2, texto: st.texto };
      if (st.estado === 'mantenimiento') fila.fecha = st.fecha || C.siguienteMantenimiento({ numero2: st.numero2 });
      else if (x && x.estado === 'mantenimiento') fila.fecha = null;
      await C.guardar(x ? { id: x.id, ...fila } : { tipo: 'hogar', ...fila }); re(); return 'Guardado';
    },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar',
  });
}

// ===================== Salud =====================
export async function renderSalud(el) {
  let xs, suenos, comidas, gd, jr;
  try { [xs, suenos, comidas] = await Promise.all([C.deTipo('cita'), C.deTipo('sueno'), C.deTipo('comida')]); } catch (e) { return err(el, 'Salud', e); }
  try { const [G, J] = await Promise.all([import('../gym.js'), import('../journal.js')]); [gd, jr] = await Promise.all([G.todo().catch(() => null), J.todas().catch(() => [])]); jr = { J, xs: jr }; } catch { jr = null; }
  const re = conScroll(() => renderSalud(el));
  const h = hoy(), aj = C.ajustesLocal();
  const prox = xs.filter(x => x.fecha && x.fecha >= h).sort((a, b) => (a.fecha + (a.estado || '')).localeCompare(b.fecha + (b.estado || '')));
  const pas = xs.filter(x => !x.fecha || x.fecha < h).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const prom = C.promedioSueno(suenos, 7, h), kcal = C.kcalDia(comidas, h);
  const fila = (x, i) => { const d = x.fecha ? Math.round((parseISO(x.fecha) - parseISO(h)) / 864e5) : null; return `<button data-cita="${x.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="width: 46px; flex: none; text-align: center"><div style="font-weight: 300; font-size: 22px; letter-spacing: -0.03em">${x.fecha ? parseISO(x.fecha).getDate() : '—'}</div><div style="font-family: 'Geist Mono', monospace; font-size: 9px; color: rgba(255,255,255,0.5)">${x.fecha ? C.fechaMini(x.fecha).split(' ')[1].toUpperCase() : ''}</div></span><div style="flex: 1; min-width: 0"><div style="font-size: 15px">${esc(x.titulo)}</div><div style="font-size: 12px; color: rgba(255,255,255,0.55)">${[x.estado, x.texto].filter(Boolean).map(esc).join(' · ') || 'sin hora'}</div></div>${d !== null && d >= 0 ? `<span style="font-size: 12px; color: ${d <= 3 ? '#D3B36A' : 'rgba(255,255,255,0.5)'}">${C.enDias(d)}</span>` : ''}</button>`; };
  // Lo que se ve sobre la silueta
  const ultPeso = gd?.pesos?.[gd.pesos.length - 1];
  const conAnimo = jr ? jr.xs.filter(e => e.animo && jr.J.fechaDe(e) >= addDays(h, -2)).sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)))[0] : null;
  const an = conAnimo ? jr.J.animo(conAnimo.animo) : null;
  const c0 = prox[0], dc = c0 ? Math.round((parseISO(c0.fecha) - parseISO(h)) / 864e5) : null;
  const etiquetas = [
    { k: 'mente', titulo: 'ÁNIMO', valor: an ? `<span style="color: ${an[2]}">●</span> ${an[1]}` : '¿Cómo estás?', attr: `href="${an ? '#/journal' : '#/journal/nueva'}"` },
    { k: 'hombro', titulo: 'SUEÑO · 7 DÍAS', valor: prom ? `${C.horasTxt(prom)} <span style="color: rgba(255,255,255,0.5)">/ ${aj.sueno} h</span>` : 'Anotar', attr: 'href="#/sueno"' },
    { k: 'corazon', titulo: c0 ? `CITA · <span style="color: #D3B36A">${dc === 0 ? 'HOY' : dc === 1 ? 'MAÑANA' : `EN ${dc} DÍAS`}</span>` : 'PRÓXIMA CITA', valor: c0 ? esc(c0.titulo) : 'Agregar', attr: c0 ? `data-cita="${c0.id}"` : 'data-nuevo' },
    { k: 'abdomen', titulo: 'HOY COMISTE', valor: `${kcal.toLocaleString('es-CO')} <span style="color: rgba(255,255,255,0.5)">kcal</span>`, attr: 'href="#/nutricion"' },
    { k: 'cadera', titulo: 'PESO', valor: ultPeso ? `${String(ultPeso.kg).replace('.', ',')} <span style="color: rgba(255,255,255,0.5)">kg</span>` : 'Anotar', attr: 'href="#/gym"' },
  ];
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Salud', { nuevo: 'Nueva cita' })}
    <div class="vd-cols"><div>
    ${cuerpo(etiquetas)}
    </div><div>
    ${prox.length ? `${h2('Próximas citas')}${lista(prox.map(fila).join(''))}` : ''}
    ${pas.length ? `${h2('Citas pasadas')}${lista(pas.slice(0, 12).map(fila).join(''))}` : ''}
    ${!xs.length ? vacio('Tus citas', '', botonChico('data-nuevo', 'Agregar una cita')) : ''}
    ${nota('Tu peso está en Gym. Para pasos y ritmo cardiaco del iPhone (app Salud) hay que esperar: una app web no puede leerlos todavía.')}
    </div></div>
  </div>`;
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrirCita(null, re)));
  el.querySelectorAll('[data-cita]').forEach(b => b.addEventListener('click', () => abrirCita(xs.find(x => x.id === b.dataset.cita), re)));
}
function abrirCita(x, re) {
  abrirForm({
    titulo: x ? 'CITA' : 'NUEVA CITA', v: x ? { ...x } : { fecha: hoy() },
    campos: [
      { k: 'titulo', tipo: 'grande', ph: 'Ej. Odontólogo, examen de sangre', req: 'Escribe qué cita es' },
      { k: 'fecha', tipo: 'fecha', label: 'Día' }, { k: 'estado', tipo: 'hora', label: 'Hora' },
      { k: 'texto', tipo: 'texto', label: 'Dónde / notas', ic: 'note', ph: 'Opcional' },
    ],
    alGuardar: async st => { await C.guardar({ ...(x ? { id: x.id } : { tipo: 'cita' }), titulo: st.titulo, fecha: st.fecha, estado: st.estado, texto: st.texto }); re(); return x ? 'Cita guardada' : 'Cita agregada'; },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar cita',
  });
}

// ===================== Sueño =====================
const CALIDAD = [[1, 'Mal'], [2, 'Regular'], [3, 'Bien'], [4, 'Muy bien']];
export async function renderSueno(el) {
  let xs;
  try { xs = await C.deTipo('sueno'); } catch (e) { return err(el, 'Sueño', e); }
  const re = conScroll(() => renderSueno(el));
  const h = hoy(), aj = C.ajustesLocal(), meta = Number(aj.sueno) || 8;
  const porDia = Object.fromEntries(xs.map(x => [x.fecha, x]));
  const prom7 = C.promedioSueno(xs, 7, h), prom30 = C.promedioSueno(xs, 30, h);
  const dias = Array.from({ length: 14 }, (_, i) => addDays(h, i - 13));
  const max = Math.max(meta + 1, ...dias.map(f => Number(porDia[f]?.numero) || 0));
  const barras = `<div style="margin-top: 16px; position: relative; height: 120px; display: flex; align-items: flex-end; gap: 5px">
      <div style="position: absolute; left: 0; right: 0; bottom: ${meta / max * 100}%; border-top: 1px dashed rgba(255,255,255,0.25)"></div>
      ${dias.map(f => { const n = Number(porDia[f]?.numero) || 0; return `<button data-dia="${f}" aria-label="${f}" style="flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: stretch"><span style="display: block; height: ${n ? Math.max(4, n / max * 100) : 2}%; border-radius: 5px; background: ${n ? (n >= meta - 0.5 ? ACC : ORO) : 'rgba(255,255,255,0.08)'}; ${f === h ? 'outline: 1px solid rgba(255,255,255,0.5); outline-offset: 1px' : ''}"></span></button>`; }).join('')}</div>
    <div style="margin-top: 6px; display: flex; gap: 5px">${dias.map(f => `<span style="flex: 1; text-align: center; font-family: 'Geist Mono', monospace; font-size: 9px; color: rgba(255,255,255,0.45)">${DIAS_LARGOS[weekday(f)].charAt(0)}</span>`).join('')}</div>`;
  const recientes = xs.filter(x => x.fecha).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 10);
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Sueño', { nuevo: 'Anotar', atras: '#/salud' })}
    <div class="vd-cols"><div>
    ${hero(`<div style="${MONO}">PROMEDIO · ÚLTIMOS 7 DÍAS</div>${grande(C.horasTxt(prom7), prom7 ? `meta ${meta} h` : '')}${sub(prom7 ? (prom7 >= meta - 0.25 ? 'Vas durmiendo lo que necesitas.' : `Te faltan unos ${Math.round((meta - prom7) * 60)} minutos por noche.`) + (prom30 ? ` Últimos 30 días: ${C.horasTxt(prom30)}.` : '') : 'Anota cada mañana cuántas horas dormiste.')}${barras}`, { a: 'rgba(110,123,79,0.45)', b: 'rgba(201,162,74,0.25)' })}
    <button data-anoche style="margin-top: 12px; width: 100%; height: 52px; border-radius: 26px; background: ${ACC}; color: #10110C; font-size: 15px; font-weight: 600">${porDia[h] ? `Anoche: ${C.horasTxt(Number(porDia[h].numero))} · cambiar` : '¿Cuánto dormiste anoche?'}</button>
    </div><div>
    ${recientes.length ? `${h2('Noches')}${lista(recientes.map((x, i) => `<button data-dia="${x.fecha}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 12px 0; ${i ? LINEA : ''}"><span style="flex: 1; font-size: 15px">${x.fecha === h ? 'Anoche' : DIAS_LARGOS[weekday(x.fecha)] + ' ' + C.fechaMini(x.fecha)}</span>${x.numero2 ? `<span style="font-size: 12px; color: rgba(255,255,255,0.5)">${CALIDAD.find(c => c[0] === Number(x.numero2))?.[1] || ''}</span>` : ''}<span style="font-size: 15px; color: ${Number(x.numero) >= meta - 0.5 ? '#C6D08F' : '#D3B36A'}">${C.horasTxt(Number(x.numero))}</span></button>`).join(''))}` : ''}
    ${nota('Cada noche se anota con el día en que te despiertas. La línea punteada es tu meta (cámbiala en Ajustes).')}
    </div></div>
  </div>`;
  const abrir = f => { const x = porDia[f]; abrirForm({
    titulo: f === h ? 'ANOCHE' : C.fechaMedia(f).toUpperCase(), v: x ? { ...x } : { numero: Number(recientes[0]?.numero) || meta, fecha: f },
    campos: [{ k: 'numero', tipo: 'stepper', label: 'HORAS DORMIDAS', paso: 0.25, max: 16, sub: 'puedes escribir 7,5' }, { k: 'numero2', tipo: 'chips', label: '¿CÓMO DORMISTE?', opciones: CALIDAD, opcional: true, numerico: true }, { k: 'fecha', tipo: 'fecha', label: 'Te despertaste el' }],
    alGuardar: async st => { const otro = porDia[st.fecha]; await C.guardar({ ...(x ? { id: x.id } : otro ? { id: otro.id } : { tipo: 'sueno' }), titulo: 'Sueño', numero: st.numero, numero2: st.numero2, fecha: st.fecha || f }); re(); return 'Anotado'; },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar esta noche',
  }); };
  el.querySelectorAll('[data-nuevo], [data-anoche]').forEach(b => b.addEventListener('click', () => abrir(h)));
  el.querySelectorAll('[data-dia]').forEach(b => b.addEventListener('click', () => abrir(b.dataset.dia)));
}

// ===================== Nutrición =====================
const MOMENTOS = [['desayuno', 'Desayuno'], ['almuerzo', 'Almuerzo'], ['algo', 'Algo entre comidas'], ['cena', 'Cena']];
let diaNut = null;
export async function renderNutricion(el) {
  let xs;
  try { xs = await C.deTipo('comida'); } catch (e) { return err(el, 'Nutrición', e); }
  const re = conScroll(() => renderNutricion(el));
  const h = hoy(); if (!diaNut || diaNut > h) diaNut = h;
  const f = diaNut, aj = C.ajustesLocal(), meta = Number(aj.kcal) || 2000;
  const delDia = xs.filter(x => x.fecha === f);
  const tot = C.kcalDia(xs, f), pct = tot / meta;
  const c = 2 * Math.PI * 50;
  const anillo = `<svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="10"/>${tot ? `<circle cx="60" cy="60" r="50" fill="none" stroke="${pct > 1.1 ? ORO : ACC}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * Math.min(pct, 1)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/>` : ''}</svg>`;
  const semana = Array.from({ length: 7 }, (_, i) => addDays(f, i - 6)).map(d => ({ d, k: C.kcalDia(xs, d) }));
  const conDatos = semana.filter(s => s.k);
  const promSem = conDatos.length ? Math.round(conDatos.reduce((s, x) => s + x.k, 0) / conDatos.length) : 0;
  // Comidas que más repites, para anotarlas con un toque
  const frec = {}; for (const x of xs) { const k = (x.titulo || '').toLowerCase(); if (!k) continue; (frec[k] ||= { x, n: 0 }).n++; }
  const rapidas = Object.values(frec).sort((a, b) => b.n - a.n).slice(0, 6).map(y => y.x);
  const nombreDia = f === h ? 'Hoy' : f === addDays(h, -1) ? 'Ayer' : `${DIAS_LARGOS[weekday(f)]} ${C.fechaMini(f)}`;
  el.innerHTML = `<div class="screen vd">
    ${cabeza('Nutrición', { nuevo: 'Anotar comida', atras: '#/salud' })}
    <div class="vd-cols"><div>
    <section style="margin-top: 18px; padding: 20px; ${CARD}; display: flex; align-items: center; gap: 18px">
      <div style="position: relative; width: 120px; height: 120px; flex: none">${anillo}<div style="position: absolute; inset: 0; display: grid; place-items: center; text-align: center"><div><div style="font-size: 24px; letter-spacing: -0.03em">${tot.toLocaleString('es-CO')}</div><div style="font-size: 11px; color: rgba(255,255,255,0.55)">kcal</div></div></div></div>
      <div style="min-width: 0; flex: 1"><div style="display: flex; align-items: center; gap: 6px"><button data-dmenos aria-label="Día anterior" style="width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,0.07)">‹</button><span style="flex: 1; text-align: center; font-size: 15px">${nombreDia}</span><button data-dmas aria-label="Día siguiente" ${f >= h ? 'disabled style="opacity: .3; width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,0.07)"' : 'style="width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,0.07)"'}>›</button></div>
        <div style="margin-top: 10px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.65)">${tot ? (tot <= meta ? `Te quedan <span style="color: #C6D08F">${(meta - tot).toLocaleString('es-CO')} kcal</span> de ${meta.toLocaleString('es-CO')}` : `Pasaste tu meta por <span style="color: #D3B36A">${(tot - meta).toLocaleString('es-CO')} kcal</span>`) : `Meta del día: ${meta.toLocaleString('es-CO')} kcal`}${promSem ? `<br>Promedio semana: ${promSem.toLocaleString('es-CO')}` : ''}</div></div>
    </section>
    ${rapidas.length ? `<div style="margin-top: 16px; ${MONO}">ANOTAR RÁPIDO</div><div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px">${rapidas.map(x => `<button data-rapida="${x.id}" style="height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.06); font-size: 13px; display: inline-flex; align-items: center; gap: 6px">${icon('plus', 12, 2)}${esc(x.titulo)}${x.numero ? ` <span style="color: rgba(255,255,255,0.5)">${Number(x.numero)}</span>` : ''}</button>`).join('')}</div>` : ''}
    </div><div>
    ${MOMENTOS.map(([m, n]) => { const ys = delDia.filter(x => (x.estado || 'algo') === m); const k = ys.reduce((s, x) => s + (Number(x.numero) || 0), 0); return `${h2(n, `<span style="display: flex; gap: 12px; align-items: baseline">${k ? `<span style="font-size: 13px; color: rgba(255,255,255,0.6)">${k.toLocaleString('es-CO')} kcal</span>` : ''}<button data-agregar="${m}" style="font-size: 13px; color: #D3B36A">+ Anotar</button></span>`)}${ys.length ? lista(ys.map((x, i) => `<button data-comida="${x.id}" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 12px; padding: 11px 0; ${i ? LINEA : ''}"><span style="flex: 1; min-width: 0; font-size: 15px">${esc(x.titulo)}</span><span style="font-size: 14px; color: rgba(255,255,255,0.7)">${x.numero ? `${Number(x.numero).toLocaleString('es-CO')} kcal` : ''}</span></button>`).join('')) : ''}`; }).join('')}
    ${nota('Las calorías son aproximadas: escribe lo que sepas o déjalas en blanco. La meta diaria se cambia en Ajustes.')}
    </div></div>
  </div>`;
  const momentoAhora = () => { const hr = new Date().getHours(); return hr < 11 ? 'desayuno' : hr < 15 ? 'almuerzo' : hr < 19 ? 'algo' : 'cena'; };
  const abrir = (x, momento) => abrirForm({
    titulo: x ? 'COMIDA' : 'ANOTAR COMIDA', v: x ? { ...x } : { estado: momento || momentoAhora(), fecha: f },
    campos: [{ k: 'titulo', tipo: 'grande', ph: '¿Qué comiste?', req: 'Escribe qué comiste' }, { k: 'estado', tipo: 'chips', opciones: MOMENTOS }, { k: 'numero', tipo: 'num', label: 'Calorías (aprox.)', ic: 'llama', ph: 'Opcional' }, { k: 'fecha', tipo: 'fecha', label: 'Día' }],
    alGuardar: async st => { await C.guardar({ ...(x ? { id: x.id } : { tipo: 'comida' }), titulo: st.titulo, estado: st.estado, numero: st.numero, fecha: st.fecha || f }); re(); return 'Anotado'; },
    alBorrar: x ? async () => { await C.borrar(x.id); re(); } : null, borrarTxt: 'Borrar',
  });
  el.querySelectorAll('[data-nuevo]').forEach(b => b.addEventListener('click', () => abrir(null)));
  el.querySelectorAll('[data-agregar]').forEach(b => b.addEventListener('click', () => abrir(null, b.dataset.agregar)));
  el.querySelectorAll('[data-comida]').forEach(b => b.addEventListener('click', () => abrir(xs.find(x => x.id === b.dataset.comida))));
  el.querySelectorAll('[data-rapida]').forEach(b => b.addEventListener('click', async () => {
    const x = xs.find(y => y.id === b.dataset.rapida);
    try { await C.guardar({ tipo: 'comida', titulo: x.titulo, numero: x.numero, estado: momentoAhora(), fecha: f }); toast(`${x.titulo} anotado`); re(); } catch (e) { console.error(e); toast(errorV(e)); }
  }));
  el.querySelector('[data-dmenos]').addEventListener('click', () => { diaNut = addDays(f, -1); re(); });
  el.querySelector('[data-dmas]').addEventListener('click', () => { if (f < h) { diaNut = addDays(f, 1); re(); } });
}
