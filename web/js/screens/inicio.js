// Inicio: copia fiel de los diseños aprobados del lienzo (Grano4 para iPhone, InicioMac para Mac),
// con los datos reales. Las partes que aún no existen muestran su tarjeta en cero.
import * as T from '../tareas.js';
import { esc, icon, hoy, addDays, fechaLarga, saludo, hora, toast, duracion, weekday, parseISO, openOverlay } from '../util.js';
import { LOCALE } from '../config.js';
import { fraseDelDia } from '../frases.js';
import { abrirRapido } from './rapido.js';
import { abrirTarea, abrirEstancada } from './tarea.js';
import * as F from '../finanzas.js';
import * as PL from '../plan.js';
import { diffDays } from '../util.js';
import * as HB from '../habitos.js';
import * as G from '../gym.js';
import * as J from '../journal.js';
import * as MT from '../metas.js';
import * as V from '../viajes.js';
import * as CS from '../cosas.js';

const ACC = '#8C9A55';
const CARD = 'border-radius: 30px; background: linear-gradient(160deg, rgba(255,255,255,0.09), rgba(255,255,255,0.025)); border: 1px solid rgba(255,255,255,0.1); box-shadow: inset 0 1px 0 rgba(255,255,255,0.1)';
const MUTE = 'color: rgba(255,255,255,0.6)';
const MONO = "font-family: 'Geist Mono', monospace";
const svg = (d, s = 16, sw = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  agua: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>',
  orar: '<path d="M12 3v18M7 8h10"/>',
  leer: '<path d="M4 5h6a2 2 0 012 2v12a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v12a2 2 0 012-2h6z"/>',
  dormir: '<path d="M20 14A8 8 0 1110 4a6 6 0 0010 10z"/>',
  caminar: '<circle cx="13" cy="4.5" r="1.5"/><path d="M9 21l2-6 3 2v4M8 11l3-3 3 2 3 1"/>',
  escribir: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>',
  gym: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  idioma: '<path d="M4 6h10M9 4v2M6 6c1 4 4 7 7 8M12 6c-1 4-4 7-7 8M14 20l4-9 4 9M15.5 17h5"/>',
  avion: '<path d="M3 13l7-2 4-7 2 1-2 6 5-1 2 2-6 3-3 6-2-1 1-5-6 1z"/>',
  flecha: '<path d="M7 17L17 7M9 7h8v8"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
};
// Hábitos sugeridos (se mostrarán pendientes hasta que exista el módulo de hábitos)
const HABITOS = [['agua', 'Agua'], ['orar', 'Orar'], ['leer', 'Leer'], ['dormir', 'Dormir'], ['caminar', 'Caminar'], ['escribir', 'Journal'], ['gym', 'Gym'], ['idioma', 'Inglés']];
const BARRAS = [30, 45, 38, 60, 52, 70, 64, 48, 72, 80, 58, 66, 74, 62, 85, 78, 70, 40, 35, 50, 30, 42, 38, 28];

const ahoraHHMM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const puntaje = ts => ts.length ? Math.round(ts.filter(t => t.hecha).length / ts.length * 100) : null;

function medidor(pct, n, r1, r2, cy) {
  const on = Math.round(n * pct); let a1 = '', a2 = '';
  for (let i = 0; i < n; i++) {
    const a = Math.PI - (Math.PI * i) / (n - 1);
    const s = `M${(75 + r1 * Math.cos(a)).toFixed(1)} ${(cy - r1 * Math.sin(a)).toFixed(1)}L${(75 + r2 * Math.cos(a)).toFixed(1)} ${(cy - r2 * Math.sin(a)).toFixed(1)}`;
    if (i < on) a1 += s; else a2 += s;
  }
  return `<path d="${a2 || 'M0 0'}" stroke="rgba(255,255,255,0.22)" stroke-width="2" stroke-linecap="round"/><path d="${a1 || 'M0 0'}" stroke="${ACC}" stroke-width="2" stroke-linecap="round"/>`;
}
function onda(pct) {
  const on = Math.round(54 * pct); let a1 = '', a2 = '';
  for (let i = 0; i < 54; i++) {
    const x = 3 + i * 5.9;
    const h = 6 + Math.abs(Math.sin(i * 0.55) * 18 + Math.sin(i * 1.7) * 9) * (1 - Math.abs(i - 27) / 40);
    const s = `M${x.toFixed(1)} ${(27 - h / 2).toFixed(1)}V${(27 + h / 2).toFixed(1)}`;
    if (i < on) a1 += s; else a2 += s;
  }
  return `<path d="${a2 || 'M0 0'}" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-linecap="round"/><path d="${a1 || 'M0 0'}" stroke="${ACC}" stroke-width="2" stroke-linecap="round"/>`;
}

export async function renderInicio(el, refrescar) {
  const h = hoy();
  const desde = addDays(h, -13);
  const [areas, delDia, ultimos, estancadas] = await Promise.all([T.areas(), T.delDia(h), T.entre(desde, h), T.estancadas()]);
  // Hábitos, gym, journal y metas de hoy (si fallan, las tarjetas quedan en cero)
  let hab = null, gym = null, jrHoy = 0, misFrases = [], metasTop = [], palabraAnio = null;
  try {
    const jx = await J.todas();
    jrHoy = J.delDia(jx, h).filter(e => J.tipoDe(e) === 'diario').length;
    misFrases = jx.filter(e => J.tipoDe(e) === 'frase').map(e => ({ texto: e.texto, cita: e.pregunta || 'Tu frase', mia: true }));
  } catch (e) { console.error(e); }
  try {
    const ms = (await MT.todas()).filter(m => m.anio === +h.slice(0, 4));
    const src = await MT.fuentes(ms);
    metasTop = ms.map(m => ({ m, p: MT.progreso(m, src, h) })).sort((a, b) => b.p.pct - a.p.pct).slice(0, 3);
    palabraAnio = await MT.palabra(+h.slice(0, 4));
  } catch (e) { console.error(e); }
  // El próximo viaje
  let viaje = null;
  try {
    const vs = await V.todos(), px = V.proximo(vs, h);
    if (px) { const [its, ahs] = await Promise.all([V.itemsDe(px.id), F.metasAhorro().catch(() => [])]); viaje = { v: px, c: V.cuenta(px, h), pct: V.pctAhorro(px, its, ahs), ahorro: !!V.ahorroDe(px, ahs) }; }
  } catch (e) { console.error(e); }
  // Lo que se viene en Más: cumpleaños, documentos por vencer, citas y pagos de la casa
  let proximos = [];
  try {
    const cs = await CS.todas(), aj = CS.ajustesLocal();
    for (const p of cs.filter(x => x.tipo === 'persona')) { const c = CS.cumple(p, h); if (c && c.dias <= (Number(aj.avisoCumple) || 7)) proximos.push({ d: c.dias, ic: 'pastel', hoyEs: c.dias === 0, txt: c.dias === 0 ? `Deséale feliz cumpleaños a ${p.titulo}` : `Cumpleaños de ${p.titulo}`, sub: c.cumpleAnios ? `cumple ${c.cumpleAnios}` : '', href: '#/personas', color: '#C9A24A' }); }
    for (const x of cs.filter(x => x.tipo === 'documento')) { const v = CS.vence(x, h); if (v.estado === 'vencido' || v.estado === 'pronto') proximos.push({ d: v.dias, ic: 'documento', txt: v.estado === 'vencido' ? `${x.titulo} está vencido` : `Vence ${x.titulo}`, href: '#/documentos', color: v.estado === 'vencido' ? '#D2694F' : '#C9A24A' }); }
    for (const x of cs.filter(x => x.tipo === 'cita' && x.fecha >= h)) { const d = diffDays(x.fecha, h); if (d <= 3) proximos.push({ d, ic: 'salud', txt: `${x.titulo}${x.estado ? ' · ' + x.estado : ''}`, href: '#/salud', color: '#A9B677' }); }
    for (const x of cs.filter(x => x.tipo === 'hogar')) { const p = CS.pagoHogar(x, h); if (p.toca) proximos.push({ d: p.dias ?? 0, ic: 'hogar', txt: x.estado === 'mantenimiento' ? x.titulo : `Pagar ${x.titulo.toLowerCase()}`, href: '#/hogar', color: '#8C9A55' }); }
    proximos.sort((a, b) => a.d - b.d);
  } catch (e) { console.error(e); }
  const cuandoD = d => d < 0 ? (d === -1 ? 'ayer' : `hace ${-d} días`) : d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`;
  const proximosHtml = proximos.length ? `<a href="${proximos[0].href}" style="${CARD}; padding: 14px 16px; display: block; color: #F2F2EE">
      <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 500">Se viene ›</span><span style="font-size: 11px; ${MUTE}">${proximos.length}</span></div>
      ${proximos.slice(0, 4).map(o => `<div style="margin-top: 10px; display: flex; align-items: center; gap: 10px; font-size: 13px"><span style="width: 8px; height: 8px; flex: none; border-radius: 50%; background: ${o.color}"></span><span style="flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(o.txt)}</span><span style="${MUTE}">${cuandoD(o.d)}</span></div>`).join('')}
    </a>` : '';
  const frase = fraseDelDia(h);
  try { const dh = await HB.todo(); if (dh.activos.length) hab = { xs: HB.delDia(dh, h).map(x => ({ x, ok: HB.hecho(dh, x, h) })), d: dh }; } catch (e) { console.error(e); }
  try { G.olvidar(); const dg = await G.todo(); if (dg.rutinas.length) { const t = G.hoyToca(dg, h), s = G.semana(dg, h); gym = { t, s, curso: G.enCurso(dg) }; } } catch (e) { console.error(e); }
  // Presupuesto del mes (si falla, la tarjeta queda en cero)
  let pres = { pct: 0, hoy: 0, disponible: 0, titulo: 'Presupuesto', etiqueta: 'usado del mes', hoyTxt: 'Puedes gastar hoy', dispTxt: 'disponible' }, avisos = [];
  try {
    const mesF = F.mesDe(h);
    const [cats, r] = await Promise.all([F.categorias(), F.resumenMes(mesF)]);
    const tope = cats.filter(c => c.tipo === 'gasto' && Number(c.presupuesto_mensual) > 0);
    const total = tope.reduce((s, c) => s + Number(c.presupuesto_mensual), 0);
    const usado = tope.reduce((s, c) => s + (r.porCat[c.id] || 0), 0);
    const dias = diffDays(F.finMes(mesF), h) + 1;
    const disponible = r.ingresos - r.gasto;
    const base = total ? total - usado : disponible;
    pres = { pct: total ? usado / total : 0, hoy: Math.max(0, Math.floor(base / dias / 100) * 100), disponible, titulo: 'Presupuesto', etiqueta: 'usado del mes', hoyTxt: 'Puedes gastar hoy', dispTxt: 'disponible' };
    // Con plan del mes: lo libre para ocio y los pagos que tocan
    const { recs, movs, t, plan } = await PL.cargar(mesF);
    if (recs.length) {
      const o = plan.ocio;
      const tope = plan.caja ? o.gastado + Math.max(0, o.queda) : o.disponible;
      pres = { pct: tope > 0 ? o.gastado / tope : o.gastado ? 1 : 0, hoy: o.porDia, disponible: o.queda, titulo: 'Plan del mes', etiqueta: 'del ocio usado', hoyTxt: 'Para ocio hoy', dispTxt: plan.caja ? 'libre hasta fin de mes' : 'libre en el mes', href: '#/finanzas/plan' };
      avisos = PL.pendientes(recs, movs, t, h, 2);
    }
  } catch (e) { console.error(e); }
  // Recordatorio de pagos fijos (vencidos, hoy y mañana) y del salario
  const avisosHtml = avisos.length ? `<a href="#/finanzas/plan" style="${CARD}; border-color: rgba(201,162,74,0.4); padding: 14px 16px; display: block; color: #F2F2EE">
      <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 500">Pagos de estos días ›</span><span style="font-size: 11px; color: #D3B36A">${avisos.length}</span></div>
      ${avisos.slice(0, 4).map(o => `<div style="margin-top: 10px; display: flex; align-items: center; gap: 10px; font-size: 13px"><span style="width: 8px; height: 8px; flex: none; border-radius: 50%; background: ${o.r.tipo === 'ingreso' ? '#A9B677' : '#C9A24A'}"></span><span style="flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${esc(o.r.tipo === 'ingreso' ? `¿Llegó ${o.r.nombre.toLowerCase()}?` : o.r.nombre)} <span style="${MUTE}">· ${o.dias < 0 ? (o.dias === -1 ? 'ayer' : `hace ${-o.dias} días`) : o.dias === 0 ? 'hoy' : 'mañana'}</span></span><span>${F.dinero(o.r.monto, o.r.moneda)}</span></div>`).join('')}
    </a>` : '';
  // Recordatorios: cumpleaños, documentos, citas y pagos de la casa, con la campana arriba
  const filaRec = (o, i) => `<a href="${o.href}" style="display: flex; align-items: center; gap: 12px; padding: 11px 0; color: #F2F2EE; ${i ? 'border-top: 1px solid rgba(255,255,255,0.07);' : ''}">
      <span style="width: 36px; height: 36px; flex: none; border-radius: 12px; display: grid; place-items: center; background: ${o.hoyEs ? 'rgba(201,162,74,0.22)' : 'rgba(255,255,255,0.07)'}; color: ${o.hoyEs ? '#E4CF8F' : o.color}">${icon(o.ic || 'flag', 17)}</span>
      <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; line-height: 1.3${o.hoyEs ? '; color: #F2E3B8' : ''}">${esc(o.txt)}</span><span style="display: block; font-size: 12px; ${MUTE}">${cuandoD(o.d)}${o.sub ? ` · ${esc(o.sub)}` : ''}</span></span>
    </a>`;
  const nRec = proximos.length + avisos.length;
  const recordatoriosCard = (mac) => `<section style="${CARD}; padding: ${mac ? 20 : 16}px; ${mac ? 'flex: 1; ' : ''}display: flex; flex-direction: column">
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span style="display: flex; align-items: center; gap: 10px; font-size: ${mac ? 15 : 14}px; font-weight: 500"><span style="width: 36px; height: 36px; border-radius: 12px; background: rgba(255,255,255,0.08); display: grid; place-items: center">${icon('bell', 17)}</span>Recordatorios</span>
        ${proximos.length ? `<span style="font-size: 12px; ${MUTE}">${proximos.length}</span>` : ''}
      </div>
      ${proximos.length ? `<div style="margin-top: 8px">${proximos.slice(0, mac ? 6 : 4).map(filaRec).join('')}</div>${proximos.length > (mac ? 6 : 4) ? `<button data-campana style="margin-top: 6px; align-self: flex-start; font-size: 13px; color: #D3B36A">Ver los ${proximos.length}</button>` : ''}`
        : `<div style="margin-top: 14px; font-size: 13px; line-height: 1.5; ${MUTE}">Nada pendiente por ahora. Aquí te recordaré cumpleaños, documentos por vencer, citas y pagos de la casa.</div>`}
    </section>`;
  const campana = (t) => `<button data-campana aria-label="Recordatorios${nRec ? `: ${nRec}` : ''}" style="position: relative; width: ${t}px; height: ${t}px; border-radius: 50%; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); display: grid; place-items: center; color: #F2F2EE">${icon('bell', 18)}${nRec ? `<span aria-hidden="true" style="position: absolute; top: -3px; right: -3px; min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 9px; background: #C9A24A; color: #0A0A08; font-size: 11px; font-weight: 600; display: grid; place-items: center">${nRec}</span>` : ''}</button>`;
  const cita = frase.cita.toUpperCase();
  const hechas = delDia.filter(t => t.hecha).length;
  const enfoque = delDia.filter(t => t.hecha).reduce((s, t) => s + (t.duracion_min || 0), 0);
  const mes = parseISO(h).toLocaleDateString(LOCALE, { month: 'long' }).replace(/^./, c => c.toUpperCase());
  const anio = new Date().getFullYear();

  // Puntaje
  const dias = Array.from({ length: 14 }, (_, i) => addDays(desde, i));
  const pts = dias.map(d => puntaje(d === h ? delDia : ultimos.filter(t => t.fecha === d)));
  const hoyPts = pts[13];
  const prev = pts.slice(6, 13).filter(p => p !== null);
  const prom = prev.length ? Math.round(prev.reduce((a, b) => a + b, 0) / prev.length) : null;
  const dif = hoyPts !== null && prom !== null ? hoyPts - prom : null;
  const etiqueta = hoyPts === null ? 'Sin tareas para hoy' : hoyPts >= 80 ? 'Gran día · constante' : hoyPts >= 50 ? 'Buen día · constante' : hoyPts > 0 ? 'En camino' : 'Apenas empieza';
  const badge = dif !== null ? `<span style="font-size: 12px; font-weight: 500; padding: 6px 10px; border-radius: 14px; background: ${ACC}; color: #0A0A08; white-space: nowrap">${dif >= 0 ? '↑' : '↓'} ${Math.abs(dif)} vs semana</span>` : '';
  const habN = hab ? hab.xs.filter(y => y.ok).length : 0, habT = hab ? hab.xs.length : HABITOS.length;
  const stats = `
    <div style="border-radius: 16px; background: rgba(255,255,255,0.05); padding: 10px 12px; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 11px; ${MUTE}">Tareas</span><span style="font-size: 17px; font-weight: 500">${hechas}<span style="color: rgba(255,255,255,0.45)">/${delDia.length}</span></span></div>
    <div style="border-radius: 16px; background: rgba(255,255,255,0.05); padding: 10px 12px; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 11px; ${MUTE}">Hábitos</span><span style="font-size: 17px; font-weight: 500">${habN}<span style="color: rgba(255,255,255,0.45)">/${habT}</span></span></div>
    <div style="border-radius: 16px; background: rgba(255,255,255,0.05); padding: 10px 12px; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 11px; ${MUTE}">Enfoque</span><span style="font-size: 17px; font-weight: 500">${enfoque ? duracion(enfoque).replace(' h ', 'h ').replace(' min', 'm') : '0m'}</span></div>`;

  // Agenda: tareas con hora en orden, luego las que no tienen hora.
  const conHora = delDia.filter(t => t.hora).sort((a, b) => a.hora.localeCompare(b.hora));
  const sinHora = T.ordenar(delDia.filter(t => !t.hora));
  const todas = [...conHora, ...sinHora];
  const ahora = ahoraHHMM();
  const actual = todas.find(t => !t.hecha && (!t.hora || t.hora.slice(0, 5) >= ahora)) || todas.find(t => !t.hecha);
  const colorDe = t => T.areaDe(areas, t.area_id).color;
  const texto = t => `${t.prioridad === 3 && !t.hecha ? '<span style="color:#D3B36A">!</span> ' : ''}${esc(t.titulo)}${!t.hecha && t.dias_arrastrada > 0 ? ` ↻${t.dias_arrastrada}d` : ''}`;
  const estilo = t => t.hecha ? 'background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.5); text-decoration: line-through'
    : t === actual ? `background: rgba(140,154,85,0.22); border: 1px solid ${ACC}; color: #F2F2EE; font-weight: 500`
    : 'background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.14)';
  const punto = (t, s = 26) => `<button data-marcar aria-label="${t.hecha ? 'Desmarcar' : 'Marcar como hecha'}: ${esc(t.titulo)}" style="width: ${s}px; height: ${s}px; flex: none; border-radius: 50%; background: ${colorDe(t)}; opacity: ${t.hecha ? 0.5 : 1}; display: grid; place-items: center; color: #0A0A08">${t.hecha ? icon('check', 13, 2.4) : ''}</button>`;
  // Pone la raya de "ahora" en su lugar entre las tareas con hora.
  function conLinea(fila, linea) {
    let out = '', puesta = false;
    for (const t of conHora) { if (!puesta && t.hora.slice(0, 5) > ahora) { out += linea; puesta = true; } out += fila(t); }
    if (!puesta && conHora.length) out += linea;
    for (const t of sinHora) out += fila(t);
    return out;
  }
  const SALTOS = [0, 24, 12, 48];
  let k = 0;
  const filaMovil = t => `<span style="${MONO}; font-size: 11px; color: rgba(255,255,255,0.55)">${t.hora ? hora(t.hora) : '—'}</span>
    <div data-tarea="${t.id}" style="justify-self: start; max-width: calc(100% - ${SALTOS[k % 4]}px); margin-left: ${SALTOS[k++ % 4]}px; min-height: 38px; box-sizing: border-box; border-radius: 19px; ${estilo(t)}; display: flex; align-items: center; gap: 8px; padding: 0 6px 0 14px; font-size: 13px">
      <button data-abrir style="text-align: left; padding: 9px 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-decoration: inherit; color: inherit">${texto(t)}</button>${punto(t)}</div>`;
  const lineaMovil = `<span></span><div aria-hidden="true" style="display: flex; align-items: center; gap: 6px"><span style="flex: 1; border-top: 1px dashed ${ACC}"></span><span style="${MONO}; font-size: 10px; padding: 3px 7px; border-radius: 10px; background: ${ACC}; color: #0A0A08">${ahora}</span></div>`;
  const filaMac = t => `<div style="display: flex; align-items: center; gap: 10px"><span style="width: 48px; flex: none; ${MONO}; font-size: 11px; color: rgba(255,255,255,0.55)">${t.hora ? hora(t.hora) : '—'}</span>
    <div data-tarea="${t.id}" style="flex: 1; min-width: 0; height: 42px; box-sizing: border-box; border-radius: 21px; ${estilo(t).replace('rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.14)', 'rgba(255,255,255,0.08)')}; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 8px 0 16px; font-size: 14px">
      <button data-abrir style="flex: 1; text-align: left; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-decoration: inherit; color: inherit">${texto(t)}</button>${punto(t)}</div></div>`;
  const lineaMac = `<div aria-hidden="true" style="display: flex; align-items: center; gap: 10px"><span style="width: 48px; ${MONO}; font-size: 10px; padding: 3px 7px; box-sizing: border-box; border-radius: 10px; background: ${ACC}; color: #0A0A08; text-align: center">${ahora}</span><span style="flex: 1; border-top: 1px dashed ${ACC}"></span></div>`;
  const leyenda = `<div style="margin-top: 16px; display: flex; flex-wrap: wrap; gap: 16px; font-size: 11px; color: rgba(255,255,255,0.65)">${areas.map(a => `<span><span style="color: ${a.color}">●</span> ${esc(a.nombre)}</span>`).join('')}</div>`;
  const avisoEstancada = estancadas.length ? `<button data-estancada style="margin-top: 14px; width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 18px; background: rgba(201,162,74,0.1); border: 1px solid rgba(201,162,74,0.35); text-align: left; font-size: 13px"><span style="color: #D3B36A">${icon('repeat', 16)}</span><span style="flex: 1">${estancadas.length === 1 ? 'Una tarea lleva días esperando' : estancadas.length + ' tareas llevan días esperando'}</span>${icon('next', 14)}</button>` : '';
  const sinTareas = `<div style="margin-top: 16px; font-size: 13px; ${MUTE}">Nada para hoy. <button data-nueva style="color: #D3B36A; font-size: 13px">Agregar una tarea</button></div>`;

  const encabezadoAgenda = (s) => `<div style="display: flex; align-items: center; gap: 10px">
      <span style="width: ${s}px; height: ${s}px; border-radius: 12px; background: rgba(255,255,255,${s === 38 ? 0.1 : 0.08}); display: flex; align-items: center; justify-content: center">${svg('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', 18, 1.7)}</span>
      <span style="flex: 1; font-size: 15px; font-weight: 500">Agenda de hoy</span>
      <a href="#/agenda" style="font-size: 12px; color: #C3CF92">Ver todo</a></div>`;

  const habitos = (cols, n, size) => hab
    ? (hab.xs.length ? hab.xs.slice(0, n).map(({ x, ok }) => `<span role="img" aria-label="${esc(x.nombre)}: ${ok ? 'hecho' : 'pendiente'}" style="width: ${size}px; height: ${size}px; box-sizing: border-box; border-radius: 50%; ${ok ? `background: ${ACC}; color: #0A0A08` : 'border: 1px solid rgba(255,255,255,0.25)'}; display: flex; align-items: center; justify-content: center">${icon(x.icono || 'habito', 16)}</span>`).join('') : `<span style="grid-column: 1 / -1; font-size: 12px; ${MUTE}">Hoy no toca ninguno</span>`)
    : HABITOS.slice(0, n).map(([ic, nombre]) => `<span role="img" aria-label="${nombre}: pendiente" style="width: ${size}px; height: ${size}px; box-sizing: border-box; border-radius: 50%; border: 1px solid rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center">${svg(I[ic], 16)}</span>`).join('');
  const wd = weekday(h);
  const celdas = (alto) => Array.from({ length: 7 }, (_, i) => { const x = gym?.s.dias[i]; return `<span style="height: ${alto}px; box-sizing: border-box; border-radius: 4px; ${x?.entreno ? `background: ${ACC}` : i === wd ? 'border: 1.5px solid #C9A24A' : x?.planeado && i > wd ? 'border: 1px dashed rgba(255,255,255,0.28)' : 'background: rgba(255,255,255,0.12)'}"></span>`; }).join('');
  const gymNombre = gym ? esc(gym.curso ? 'En curso' : gym.t.descanso ? 'Descanso' : gym.t.r.nombre) : 'Sin rutina';
  const gymSub = gym ? (gym.t.descanso && !gym.curso ? `Toca ${esc(gym.t.r.nombre)} ${gym.t.cuando} · ${gym.s.n} esta semana` : `${gym.s.n} de ${gym.s.meta} esta semana`) : '0 esta semana';

  const yaGuardada = misFrases.some(f => f.texto.trim() === frase.texto.trim());
  const corazon = `<button data-fav aria-label="${yaGuardada ? 'Ya está en tus frases' : 'Guardar en mis frases'}" aria-pressed="${yaGuardada}" style="width: 36px; height: 36px; border-radius: 50%; background: ${yaGuardada ? 'rgba(201,162,74,0.35)' : 'rgba(255,255,255,0.14)'}; border: 1px solid ${yaGuardada ? '#C9A24A' : 'rgba(255,255,255,0.2)'}; color: ${yaGuardada ? '#F2E3B8' : 'inherit'}; display: flex; align-items: center; justify-content: center">${svg('<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>', 16, 1.7).replace('fill="none"', yaGuardada ? 'fill="currentColor"' : 'fill="none"')}</button>`;
  const versiculo = (alto, tam) => `<div style="height: ${alto}px; border-radius: 30px; position: relative; overflow: hidden; isolation: isolate; background: #0E0D0A; box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 20px 40px rgba(0,0,0,0.4)">
      <div aria-hidden="true" style="position: absolute; left: -40px; top: -60px; width: 260px; height: 260px; border-radius: 50%; background: ${ACC}; opacity: 0.75; filter: blur(60px)"></div>
      <div aria-hidden="true" style="position: absolute; left: 52%; top: 0; width: 110px; height: 200px; border-radius: 55px; background: #B8923A; opacity: 0.7; filter: blur(26px); transform: skewX(-14deg)"></div>
      <div aria-hidden="true" style="position: absolute; left: 0; right: 0; top: 70px; height: 16px; background: rgba(255,240,210,0.25); filter: blur(12px)"></div>
      <div aria-hidden="true" style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,9,7,0) 25%, rgba(10,9,7,0.88) 100%)"></div>
      <div style="position: absolute; left: 20px; right: 16px; top: 16px; display: flex; justify-content: space-between; align-items: center">
        <span style="${MONO}; font-size: 11px; letter-spacing: 0.06em; color: rgba(255,255,255,0.85)">${esc(cita)}</span>${corazon}</div>
      <p style="position: absolute; left: 20px; right: 20px; bottom: 18px; margin: 0; font-weight: 400; font-size: ${Math.round(tam * (frase.texto.length > 170 ? 0.72 : frase.texto.length > 110 ? 0.84 : 1))}px; line-height: 1.25; letter-spacing: -0.02em">${esc(frase.texto)}</p>
    </div>`;

  // ===================== iPhone (Grano4) =====================
  // Tarjetas de Inicio: tú eliges cuáles ver y en qué orden (Ajustes › Inicio)
  const headMac = (ic, titulo, derecha, href) => `<div style="display: flex; align-items: center; gap: 10px"><span style="width: 36px; height: 36px; border-radius: 12px; background: rgba(255,255,255,0.08); display: grid; place-items: center">${ic}</span><span style="flex: 1; font-size: 15px; font-weight: 500; color: #F2F2EE">${titulo}</span>${derecha}</div>`;
  const metasCard = `<a href="#/metas" style="${CARD}; padding: 20px; display: block; color: #F2F2EE">
          ${headMac(svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>', 17, 1.7), `Metas ${anio} ›`, palabraAnio ? `<span style="${MONO}; font-size: 11px; color: #D3B36A">${esc(palabraAnio.palabra.toUpperCase())}</span>` : '', '#/metas')}
          <div style="margin-top: 16px; display: flex; flex-direction: column; gap: 12px">${metasTop.length ? metasTop.map(({ m, p }) => `<div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 13px"><span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(m.titulo)}</span><span>${Math.round(p.pct * 100)}%</span></div><div style="margin-top: 6px; height: 5px; border-radius: 3px; background: rgba(255,255,255,0.08)"><div style="width: ${Math.round(p.pct * 100)}%; height: 100%; border-radius: 3px; background: ${p.cumplida ? '#A9B677' : p.lento ? '#C9A24A' : ACC}"></div></div></div>`).join('') : ['Tu primera meta', 'Tu segunda meta'].map(n => `<div><div style="display: flex; justify-content: space-between; font-size: 13px; color: rgba(255,255,255,0.45)"><span>${n}</span><span>0%</span></div><div style="margin-top: 6px; height: 5px; border-radius: 3px; background: rgba(255,255,255,0.08)"></div></div>`).join('')}</div>
        </a>`;
  const journalCard = `<section style="${CARD}; padding: 20px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px">
        ${headMac(svg('<path d="M6 3h11a2 2 0 012 2v16H8a2 2 0 01-2-2zM6 17a2 2 0 012-2h11"/>', 17, 1.7), 'Journal ›', `<span style="font-size: 12px; ${MUTE}">pregunta de hoy</span>`, '#/journal')}
        <div style="font-weight: 300; font-size: 30px; letter-spacing: -0.03em; line-height: 1.15">${esc(J.preguntaDe(h))}</div>
        <div style="display: flex; gap: 8px"><a href="#/journal/nueva" style="height: 44px; padding: 0 22px; border-radius: 22px; background: ${ACC}; color: #0A0A08; font-size: 14px; font-weight: 600; display: grid; place-items: center">${jrHoy ? 'Escribir otra' : 'Escribir'}</a><a href="#/journal" style="height: 44px; padding: 0 18px; border-radius: 22px; background: rgba(255,255,255,0.07); font-size: 14px; color: #F2F2EE; display: grid; place-items: center">Ver entradas</a>${jrHoy ? `<span style="align-self: center; font-size: 12px; color: #A9B677">Ya escribiste hoy</span>` : ''}</div>
      </section>`;
  const ordenIni = CS.ordenInicio();
  const on = k => ordenIni.includes(k);
  const BLOQUES = {
    versiculo: versiculo(220, 21),
    puntaje: `<div style="${CARD}; padding: 18px">
      <div style="display: flex; align-items: center; gap: 10px">
        <span style="width: 38px; height: 38px; border-radius: 12px; background: rgba(255,255,255,0.1); box-shadow: inset 0 1px 0 rgba(255,255,255,0.15); display: flex; align-items: center; justify-content: center">${svg('<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>', 18, 1.7)}</span>
        <span style="flex: 1; font-size: 15px; font-weight: 500">Puntaje del día</span>
        <span style="font-size: 11px; padding: 5px 10px; border-radius: 12px; background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.75)">Hoy</span>
      </div>
      <div style="margin-top: 16px; display: flex; align-items: flex-end; justify-content: space-between; gap: 10px">
        <div style="display: flex; flex-direction: column; gap: 4px">
          <span style="font-weight: 400; font-size: 56px; line-height: 0.9; letter-spacing: -0.05em">${hoyPts ?? 0}</span>
          <span style="font-size: 13px; color: rgba(255,255,255,0.7)">${etiqueta}</span>
        </div>${badge}
      </div>
      <svg width="100%" height="54" viewBox="0 0 322 54" preserveAspectRatio="none" aria-hidden="true" style="margin-top: 16px; display: block">${onda((hoyPts ?? 0) / 100)}</svg>
      <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">${stats}</div>
    </div>`,
    pagos: avisosHtml,
    proximos: proximos.length ? recordatoriosCard(false) : '',
    resumen: `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
      <a href="${pres.href || '#/finanzas'}" style="grid-row: span 2; ${CARD}; padding: 16px; display: flex; flex-direction: column; color: #F2F2EE">
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="width: 36px; height: 36px; border-radius: 12px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center">${svg('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>', 17, 1.7)}</span>
          <span style="font-size: 11px; ${MUTE}">${mes}</span>
        </div>
        <span style="margin-top: 12px; font-size: 14px; font-weight: 500">${pres.titulo} ›</span>
        <div style="margin-top: 10px; position: relative; height: 92px; display: flex; justify-content: center">
          <svg width="150" height="86" viewBox="0 0 150 86" aria-hidden="true">${medidor(Math.min(pres.pct, 1), 34, 62, 72, 80)}</svg>
          <span style="position: absolute; bottom: 4px; font-size: 26px; font-weight: 500; letter-spacing: -0.03em">${Math.round(pres.pct * 100)}%</span>
        </div>
        <span style="text-align: center; font-size: 11px; ${MUTE}">${pres.etiqueta}</span>
        <div style="margin-top: auto; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; flex-direction: column; gap: 2px">
          <span style="font-weight: 500; font-size: 24px; letter-spacing: -0.03em">${F.cop(pres.hoy)}</span>
          <span style="font-size: 12px; ${MUTE}">${pres.hoyTxt}</span>
        </div>
      </a>
      <a href="#/habitos" style="${CARD}; padding: 16px; display: flex; flex-direction: column; gap: 12px; color: #F2F2EE">
        <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 500">Hábitos ›</span><span style="font-size: 13px; font-weight: 500">${habN}/${hab ? habT : 6}</span></div>
        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; justify-items: center">${habitos(3, 6, 38)}</div>
      </a>
      <a href="#/gym" style="border-radius: 30px; position: relative; overflow: hidden; isolation: isolate; background: #0E0D0A; border: 1px solid rgba(255,255,255,0.1); padding: 16px; display: flex; flex-direction: column; gap: 10px; color: #F2F2EE">
        <div aria-hidden="true" style="position: absolute; z-index: -1; right: -50px; bottom: -60px; width: 180px; height: 180px; border-radius: 50%; background: #B8923A; opacity: 0.55; filter: blur(40px)"></div>
        <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 500">Gym ›</span><span style="${MONO}; font-size: 11px; color: rgba(255,255,255,0.75)">HOY</span></div>
        <span style="font-weight: 500; font-size: 22px; letter-spacing: -0.03em">${gymNombre}</span>
        <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px">${celdas(18)}</div>
        <span style="font-size: 11px; color: rgba(255,255,255,0.75)">${gymSub}</span>
      </a>
    </div>`,
    agenda: `<div style="${CARD}; padding: 18px">
      ${encabezadoAgenda(38)}
      ${avisoEstancada}
      ${delDia.length ? `<div data-lista style="margin-top: 16px; display: grid; grid-template-columns: 44px minmax(0, 1fr); row-gap: 10px; align-items: center">${conLinea(filaMovil, lineaMovil)}</div>${leyenda}` : sinTareas}
    </div>`,
    metas: metasCard,
    viaje: viajeCard(14, 40, 18),
    journal: journalCard,
  };
  const bloquesMovil = ordenIni.map(k => BLOQUES[k]).filter(Boolean).map((b, i) => `<div style="margin-top: ${i ? 12 : 20}px">${b}</div>`).join('');
  k = 0;
  const movil = `<div class="solo-movil">
    <div style="display: flex; justify-content: space-between; align-items: center">
      <a href="#/configuracion" aria-label="Configuración" style="width: 44px; height: 44px; box-sizing: border-box; border-radius: 50%; background: rgba(140,154,85,0.22); border: 1px solid ${ACC}; color: #C6D08F; display: flex; align-items: center; justify-content: center">${svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', 18)}</a>
      <div style="display: flex; gap: 8px">
        ${campana(44)}
        <a href="#/buscar" aria-label="Buscar" style="width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); display: flex; align-items: center; justify-content: center">${svg(I.buscar, 18, 1.7)}</a>
        <button data-rapido aria-label="Agregar" style="width: 44px; height: 44px; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: flex; align-items: center; justify-content: center">${svg('<path d="M12 5v14M5 12h14"/>', 18, 2)}</button>
      </div>
    </div>
    <h1 style="margin: 28px 0 0; font-weight: 300; font-size: 44px; line-height: 1.05; letter-spacing: -0.04em">${saludo()}</h1>
    <div style="margin-top: 6px; font-size: 14px; color: rgba(255,255,255,0.7)">${fechaLarga(h)}</div>

    ${bloquesMovil}
    <a href="#/ajustes/inicio" style="margin-top: 18px; display: flex; justify-content: center; align-items: center; gap: 6px; height: 40px; font-size: 13px; color: rgba(255,255,255,0.5)">${svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', 15, 1.7)}Organizar Inicio</a>
  </div>`;

  // ===================== Mac (InicioMac) =====================
  const mac = `<div class="solo-mac">
    <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 20px">
      <div><h1 style="margin: 0; font-weight: 300; font-size: 48px; letter-spacing: -0.045em">${saludo()}</h1><div style="margin-top: 6px; font-size: 15px; color: rgba(255,255,255,0.7)">${fechaLarga(h)}</div></div>
      <div style="display: flex; align-items: center; gap: 10px">${campana(46)}<a href="#/buscar" style="width: 360px; height: 46px; box-sizing: border-box; border-radius: 23px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; gap: 10px; padding: 0 16px; color: rgba(255,255,255,0.55); font-size: 14px">${svg(I.buscar, 17, 1.7)}<span style="flex: 1; text-align: left">Buscar en Boaz</span><span style="${MONO}; font-size: 11px">⌘F</span></a></div>
    </div>
    <div class="ini-cols" style="margin-top: 26px; display: grid; grid-template-columns: 1.15fr 1fr 0.9fr; gap: 16px; align-items: stretch">
      <div style="display: flex; flex-direction: column; gap: 16px; min-width: 0">
        ${on('versiculo') ? versiculo(250, 24) : ''}
        ${on('puntaje') ? `<section style="${CARD}; padding: 20px; display: flex; flex-direction: column">
          ${headMac(svg('<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>', 17, 1.7), 'Puntaje del día', '<span style="font-size: 11px; padding: 5px 10px; border-radius: 12px; background: rgba(255,255,255,0.08)">Hoy</span>', '#/agenda')}
          <div style="margin-top: 14px; display: flex; align-items: flex-end; justify-content: space-between"><div><div style="font-size: 56px; line-height: .9; letter-spacing: -0.05em">${hoyPts ?? 0}</div><div style="margin-top: 6px; font-size: 13px; ${MUTE}">${etiqueta}</div></div>${badge}</div>
          <div style="margin-top: 16px; height: 44px; display: flex; align-items: flex-end; gap: 3px" aria-hidden="true">${BARRAS.map((v, i) => `<span style="flex: 1; height: ${v}%; border-radius: 3px; background: ${i < Math.round(24 * (hoyPts ?? 0) / 100) ? ACC : 'rgba(255,255,255,0.18)'}"></span>`).join('')}</div>
          <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px">${stats}</div>
        </section>` : ''}
      </div>
      <div style="display: flex; flex-direction: column; gap: 16px; min-width: 0">
        ${on('agenda') ? `<section style="${CARD}; padding: 20px; display: flex; flex-direction: column">
          ${encabezadoAgenda(36)}
          ${avisoEstancada}
          ${delDia.length ? `<div data-lista style="margin-top: 18px; display: flex; flex-direction: column; gap: 10px">${conLinea(filaMac, lineaMac)}</div>${leyenda}` : sinTareas}
        </section>` : ''}
        ${on('metas') ? metasCard : ''}
      </div>
      <div style="display: flex; flex-direction: column; gap: 16px; min-width: 0">
        ${on('pagos') ? avisosHtml : ''}
        ${on('resumen') ? `        <a href="${pres.href || '#/finanzas'}" style="${CARD}; padding: 20px; display: block; color: #F2F2EE">
          ${headMac(svg('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>', 17, 1.7), `${pres.titulo} ›`, `<span style="font-size: 11px; ${MUTE}">${mes}</span>`, pres.href || '#/finanzas')}
          <div style="margin-top: 10px; position: relative; display: flex; justify-content: center"><svg width="150" height="84" viewBox="0 0 150 84" aria-hidden="true">${medidor(Math.min(pres.pct, 1), 30, 54, 66, 78)}</svg><span style="position: absolute; bottom: 0; font-size: 26px; font-weight: 500; letter-spacing: -0.03em">${Math.round(pres.pct * 100)}%</span></div>
          <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: flex-end"><div><div style="font-size: 24px; font-weight: 500; letter-spacing: -0.03em">${F.cop(pres.hoy)}</div><div style="font-size: 12px; ${MUTE}">${pres.hoyTxt}</div></div><div style="text-align: right"><div style="font-size: 15px">${F.cop(pres.disponible)}</div><div style="font-size: 11px; ${MUTE}">${pres.dispTxt}</div></div></div>
        </a>
        <a href="#/habitos" style="${CARD}; padding: 20px; display: block; color: #F2F2EE">
          <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 15px; font-weight: 500">Hábitos ›</span><span style="font-size: 13px">${habN}/${habT}</span></div>
          <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; justify-items: center">${habitos(4, 8, 38)}</div>
        </a>
        <a href="#/gym" style="border-radius: 30px; position: relative; overflow: hidden; isolation: isolate; background: #0E0D0A; border: 1px solid rgba(255,255,255,0.1); padding: 20px; display: flex; flex-direction: column; gap: 10px; color: #F2F2EE">
          <div aria-hidden="true" style="position: absolute; z-index: -1; right: -50px; bottom: -60px; width: 200px; height: 200px; border-radius: 50%; background: #B8923A; opacity: 0.55; filter: blur(40px)"></div>
          <div style="display: flex; justify-content: space-between"><span style="font-size: 15px; font-weight: 500">Gym ›</span><span style="${MONO}; font-size: 11px; color: rgba(255,255,255,0.75)">HOY</span></div>
          <div style="font-size: 24px; font-weight: 500; letter-spacing: -0.03em">${gymNombre}</div>
          <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px">${celdas(18)}</div>
          <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 12px; color: rgba(255,255,255,0.75)">${gymSub}</span><span style="height: 32px; padding: 0 12px; border-radius: 16px; background: ${ACC}; color: #0A0A08; display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600">${svg(I.play, 12)}${gym?.curso ? 'Seguir' : 'Empezar'}</span></div>
        </a>
` : ''}
        ${on('proximos') ? recordatoriosCard(true).replace('<section ', '<section data-rec-mac ') : ''}
      </div>
    </div>
    ${on('viaje') || on('journal') ? `<div style="margin-top: 16px; display: grid; grid-template-columns: ${on('viaje') && on('journal') ? '1.15fr 1.9fr' : '1fr'}; gap: 16px">
      ${on('viaje') ? viajeCard(15, 44, 20) : ''}
      ${on('journal') ? journalCard : ''}
    </div>` : ''}
  </div>`;

  function viajeCard(tt, grande, pad) {
    const vx = viaje?.v;
    const cod = vx ? vx.destino.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() : '???';
    const titulo = vx ? (vx.estado === 'idea' ? 'Próxima idea de viaje' : `Meta de viaje · ${V.anioDe(vx) || anio + 1}`) : `Meta de viaje · ${anio + 1}`;
    const pct = vx ? Math.round(viaje.pct * 100) : 0;
    const izq = vx ? (viaje.c ? (viaje.c.tipo === 'falta' ? `Faltan ${viaje.c.n} ${viaje.c.n === 1 ? 'día' : 'días'}` : viaje.c.tipo === 'en' ? `Día ${viaje.c.n} del viaje` : '') : 'Sin fecha aún') : 'Elige tu próximo destino';
    const der = vx ? (viaje.ahorro ? 'ahorrado' : 'pagado') : 'y empieza a ahorrar';
    return `<a href="${vx ? '#/viajes/' + vx.id : '#/viajes'}" style="${CARD}; position: relative; isolation: isolate; overflow: hidden; padding: ${pad}px; display: flex; flex-direction: column; gap: 14px; color: #F2F2EE">
      <div aria-hidden="true" style="position: absolute; right: -70px; top: -70px; z-index: -1; width: 240px; height: 240px; border-radius: 50%; background: #B8923A; opacity: 0.28; filter: blur(60px)"></div>
      <div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: ${tt}px; font-weight: 500">${titulo}</span><span style="width: 36px; height: 36px; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: flex; align-items: center; justify-content: center">${svg(I.flecha, 16)}</span></div>
      <div style="display: flex; align-items: center; gap: 10px; ${MONO}; font-size: 11px; color: rgba(255,255,255,0.65)"><span>MDE</span><span style="flex: 1; border-top: 1px dashed rgba(255,255,255,0.3)"></span>${svg(I.avion, 16, 1.7)}<span style="flex: 1; border-top: 1px dashed rgba(255,255,255,0.3)"></span><span>${esc(cod || '???')}</span></div>
      <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 10px"><span style="min-width: 0; font-weight: 400; font-size: ${vx && vx.destino.length > 10 ? Math.round(grande * 0.75) : grande}px; line-height: 1; letter-spacing: -0.04em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${vx ? esc(vx.destino) : '¿A dónde?'}</span><span style="font-weight: 500; font-size: 22px; letter-spacing: -0.03em">${pct}%</span></div>
      <div style="height: 6px; border-radius: 3px; background: rgba(255,255,255,0.1)">${pct ? `<div style="width: ${pct}%; height: 100%; border-radius: 3px; background: #C9A24A"></div>` : ''}</div>
      <div style="display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.65)"><span>${izq}</span><span>${der}</span></div>
    </a>`;
  }

  el.innerHTML = `<div class="screen inicio">${movil}${mac}</div>`;

  el.querySelectorAll('[data-rapido]').forEach(b => b.onclick = () => abrirRapido(refrescar));
  // Mac: la tarjeta de Recordatorios va a la columna más corta, para que no queden huecos
  const equilibrar = () => {
    const rec = el.querySelector('[data-rec-mac]'), cols = [...(el.querySelector('.ini-cols')?.children || [])];
    if (!rec || cols.length !== 3 || !rec.offsetParent) return;
    rec.remove();
    cols.forEach(c => { c.style.flex = ''; [...c.children].forEach(x => x.style.flexGrow = ''); });
    const alto = c => [...c.children].reduce((s, x) => s + x.offsetHeight + 16, 0);
    cols.reduce((a, b) => alto(b) < alto(a) ? b : a).append(rec);
    cols.forEach(c => { const u = c.lastElementChild; if (u) u.style.flexGrow = '1'; });
  };
  equilibrar(); document.fonts?.ready.then(equilibrar);
  el.querySelectorAll('[data-campana]').forEach(b => b.onclick = () => {
    const pagos = avisos.map(o => ({ d: o.dias, ic: o.r.tipo === 'ingreso' ? 'ingreso' : 'finanzas', txt: o.r.tipo === 'ingreso' ? `¿Llegó ${o.r.nombre.toLowerCase()}?` : `Pagar ${o.r.nombre}`, sub: F.dinero(o.r.monto, o.r.moneda), href: '#/finanzas/plan', color: '#C9A24A' }));
    const { el: ov, close } = openOverlay(`
      <div style="display: flex; align-items: center; gap: 10px; margin-top: 8px"><span style="width: 38px; height: 38px; border-radius: 12px; background: rgba(255,255,255,0.08); display: grid; place-items: center">${icon('bell', 18)}</span><span style="font-size: 20px; letter-spacing: -0.02em">Recordatorios</span></div>
      ${proximos.length ? `<div style="margin-top: 18px; ${MONO}; font-size: 10px; letter-spacing: .08em; color: rgba(255,255,255,0.6)">CUMPLEAÑOS, DOCUMENTOS Y CASA</div><div>${proximos.map(filaRec).join('')}</div>` : ''}
      ${pagos.length ? `<div style="margin-top: 18px; ${MONO}; font-size: 10px; letter-spacing: .08em; color: rgba(255,255,255,0.6)">PAGOS DE ESTOS DÍAS</div><div>${pagos.map(filaRec).join('')}</div>` : ''}
      ${nRec ? '' : `<p style="margin-top: 16px; font-size: 14px; line-height: 1.5; ${MUTE}">Nada pendiente por ahora. Aquí te recordaré cumpleaños, documentos por vencer, citas, pagos de la casa y pagos fijos.</p>`}
      <a href="#/ajustes" style="margin-top: 14px; display: block; font-size: 13px; color: #D3B36A">Cambiar con cuántos días te aviso de cumpleaños ›</a>`);
    ov.querySelectorAll('a').forEach(a => a.addEventListener('click', () => close()));
  });
  el.querySelectorAll('[data-nueva]').forEach(b => b.onclick = () => abrirTarea({ alGuardar: refrescar }));
  el.querySelectorAll('[data-estancada]').forEach(b => b.onclick = () => abrirEstancada(estancadas[0], refrescar));
  el.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', async ev => {
    ev.preventDefault(); ev.stopPropagation();
    if (yaGuardada) { location.hash = '#/journal'; return; }
    try {
      await J.guardar({ texto: frase.texto, pregunta: frase.ref, etiquetas: ['Frase', 'Fe'], animo: null, versiculo: null });
      toast('Versículo guardado en tu Journal'); refrescar?.();
    } catch (e) { console.error(e); toast('No se pudo guardar'); }
  }));
  el.querySelectorAll('[data-pronto]').forEach(b => b.onclick = e => { e.preventDefault(); toast(b.dataset.pronto + ' llega en un próximo paso'); });
  el.querySelectorAll('[data-lista]').forEach(lista => lista.addEventListener('click', async e => {
    const r = e.target.closest('[data-tarea]'); if (!r) return;
    const t = delDia.find(x => x.id === r.dataset.tarea);
    if (e.target.closest('[data-marcar]')) { await T.marcar(t, !t.hecha); if (!t.hecha) toast('Hecha'); refrescar(); }
    else if (e.target.closest('[data-abrir]')) {
      if (!t.hecha && t.dias_arrastrada >= T.DIAS_ESTANCADA) abrirEstancada(t, refrescar);
      else abrirTarea({ tarea: t, alGuardar: refrescar });
    }
  }));
}
