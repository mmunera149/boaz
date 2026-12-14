// Recuadros interactivos del resumen de Finanzas: flujo de dinero, indicadores, salud financiera,
// en qué se va la plata, próximos pagos, recomendaciones y movimientos con filtros.
import * as F from '../finanzas.js';
import { esc, icon, hoy, parseISO, fechaCorta, diffDays } from '../util.js';
import { ACC, ORO, ROJO, UP, CARD, MONO, LINEA } from './estilo.js';

const PALETA = ['#8C9A55', '#C9A24A', '#CDD17E', '#A9B677', '#E3C27E', '#6F7A43', '#B8923A', '#DCE3A8', '#8FB08A', '#9C8A4E'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const corto = v => { const a = Math.abs(v); const s = v < 0 ? '−' : ''; return a >= 1e9 ? `${s}$${(a / 1e9).toFixed(1).replace('.', ',')} mil M` : a >= 1e6 ? `${s}$${(a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace('.', ',')} M` : a >= 1e3 ? `${s}$${Math.round(a / 1e3)} mil` : `${s}$${Math.round(a)}`; };
const pct = (v, d = 0) => `${(v * 100).toFixed(d).replace('.', ',')}%`;
export const panel = (titulo, derecha = '', cuerpo = '', extra = '') => `<section class="panel" style="padding: 20px; ${CARD}; ${extra}">
  <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 30px"><h2 style="margin: 0; font-weight: 400; font-size: 17px; letter-spacing: -0.02em">${titulo}</h2>${derecha}</div>
  ${cuerpo}</section>`;
const pestañas = (attr, opciones, sel) => `<div role="tablist" style="display: flex; gap: 2px; padding: 3px; border-radius: 16px; background: rgba(255,255,255,0.06)">${opciones.map(([k, n]) => `<button ${attr}="${k}" role="tab" aria-selected="${k === sel}" style="height: 26px; padding: 0 11px; border-radius: 13px; font-size: 12px; ${k === sel ? `background: rgba(140,154,85,0.35); color: #F2F2EE` : 'color: rgba(255,255,255,0.6)'}">${n}</button>`).join('')}</div>`;

// Curva suave que pasa por los puntos (Catmull-Rom → Bézier)
function curva(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

// ===================== Flujo de dinero (hero) =====================
// vista: 'sem' (semanas del mes), '6' o '12' (meses)
export function flujo({ r, mes, esActual, disponible, diasQuedan, serie, vista, tienes = null, caja = null, detalle = [] }) {
  // Mes en curso: lo que cuenta es la plata que tienes de verdad (cuentas y efectivo, sin tarjetas de crédito).
  const hoyReal = esActual && tienes !== null;
  const sub = hoyReal ? (caja ? (caja.libre >= 0 ? `Libre para ocio hasta fin de mes: <b style="font-weight: 500; color: #F2F2EE">${F.cop(caja.libre)}</b> · unos ${F.cop(Math.floor(caja.libre / Math.max(1, diasQuedan) / 100) * 100)} por día` : `<span style="color: ${ROJO}">Te faltan ${F.cop(-caja.libre)} para cubrir lo que queda del mes</span>`) : 'En tus cuentas y efectivo, sin contar tarjetas de crédito')
    : esActual ? (disponible > 0 ? `Te quedan ${diasQuedan} ${diasQuedan === 1 ? 'día' : 'días'} · unos ${F.cop(Math.floor(disponible / Math.max(1, diasQuedan) / 1000) * 1000)} por día` : r.ingresos ? 'Gastaste más de lo que entró este mes' : 'Registra tus ingresos para ver cuánto te queda') : `${disponible >= 0 ? 'Te sobró' : 'Te faltó'} ${F.cop(Math.abs(disponible))} ese mes`;
  return `<section class="panel" style="padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column">
    <div aria-hidden="true" style="position: absolute; z-index: -1; right: -40px; top: -80px; width: 280px; height: 280px; border-radius: 50%; background: ${ACC}; opacity: 0.22; filter: blur(70px)"></div>
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap">
      <div style="min-width: 0">
        <div style="${MONO}">${hoyReal ? 'TIENES HOY' : `DISPONIBLE ${esActual ? 'ESTE MES' : 'EN ' + F.nombreMes(mes).toUpperCase()}`}</div>
        <div style="margin-top: 8px; display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap"><span style="font-weight: 300; font-size: 48px; line-height: 1; letter-spacing: -0.045em; color: ${(hoyReal ? tienes : disponible) < 0 ? ROJO : '#F2F2EE'}; white-space: nowrap">${F.cop(hoyReal ? tienes : disponible)}</span>${hoyReal ? `<button data-cuadrar style="font-size: 13px; color: #D3B36A">¿No cuadra? Ajustar</button>` : ''}</div>
        <div style="margin-top: 8px; font-size: 13px; color: rgba(255,255,255,0.65)">${sub}</div>
        ${hoyReal && detalle.length ? `<div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px">${detalle.map(x => `<button data-cuadrar style="display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 11px; border-radius: 14px; font-size: 12px; ${x.guardada ? 'border: 1px dashed rgba(255,255,255,0.2); color: rgba(255,255,255,0.45)' : 'background: rgba(255,255,255,0.07); color: rgba(255,255,255,0.85)'}">${esc(x.c.nombre)} ${F.cop(x.v)}${x.guardada ? ' · guardada' : ''}</button>`).join('')}</div>` : ''}
      </div>
      ${pestañas('data-vista', [['sem', 'Semanas'], ['6', '6 meses'], ['12', '1 año']], vista)}
    </div>
    <div style="margin-top: 14px; display: flex; gap: 16px; font-size: 12px; color: rgba(255,255,255,0.7)">
      <span style="display: flex; align-items: center; gap: 6px"><span style="width: 10px; height: 3px; border-radius: 2px; background: ${UP}"></span>Ingresos <b style="font-weight: 500; color: #F2F2EE">${F.cop(r.ingresos)}</b></span>
      <span style="display: flex; align-items: center; gap: 6px"><span style="width: 10px; height: 3px; border-radius: 2px; background: ${ORO}"></span>Gastos <b style="font-weight: 500; color: #F2F2EE">${F.cop(r.gasto)}</b></span>
    </div>
    <div style="margin-top: 12px; flex: 1; min-height: 170px; display: flex; flex-direction: column">${vista === 'sem' ? semanas(r, mes, esActual) : lineas(serie.slice(-Number(vista)), mes)}</div>
  </section>`;
}

function semanas(r, mes, esActual) {
  const fin = parseISO(F.finMes(mes)).getDate();
  const n = fin > 28 ? 5 : 4;
  const hoyS = esActual ? Math.floor((parseISO(hoy()).getDate() - 1) / 7) : 9;
  const mx = Math.max(...r.semanas.slice(0, n), 1);
  return `<div data-chart="sem" style="position: relative; flex: 1; display: flex; gap: 10px; min-height: 170px; align-items: stretch">
    ${r.semanas.slice(0, n).map((v, i) => {
      const d1 = i * 7 + 1, d2 = Math.min(fin, i * 7 + 7);
      return `<button data-pt="${i}" data-tip="${esc(`Semana ${i + 1} · ${d1}–${d2} ${MESES[mes.m]}`)}" data-v="${esc(F.cop(v))}" style="flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: stretch; gap: 8px; color: inherit">
        <span style="flex: 1; display: flex; align-items: flex-end"><span class="barra-sem" style="display: block; width: 100%; height: ${Math.max(3, v / mx * 100)}%; border-radius: 14px; background: ${i === hoyS ? `linear-gradient(180deg, ${UP}, ${ACC})` : i < hoyS ? 'rgba(169,182,119,0.55)' : 'rgba(255,255,255,0.08)'}; transition: filter .15s, transform .15s"></span></span>
        <span style="${MONO}; text-align: center">S${i + 1}</span></button>`;
    }).join('')}
    <div data-tooltip style="display: none"></div></div>`;
}

function lineas(serie, mesSel) {
  const W = 600, H = 170, top = 14, bot = 22;
  const mx = Math.max(1, ...serie.map(x => Math.max(x.ingresos, x.gasto))) * 1.1;
  const X = i => serie.length === 1 ? W / 2 : i * (W / (serie.length - 1));
  const Y = v => top + (H - top - bot) * (1 - v / mx);
  const pi = serie.map((x, i) => [X(i), Y(x.ingresos)]), pg = serie.map((x, i) => [X(i), Y(x.gasto)]);
  const area = curva(pi) + ` L${W},${H - bot} L0,${H - bot} Z`;
  const sel = serie.findIndex(x => x.mes.y === mesSel.y && x.mes.m === mesSel.m);
  return `<div data-chart="lin" style="position: relative; flex: 1; min-height: ${H}px">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style="position: absolute; inset: 0 0 0 0; display: block; overflow: visible">
      <defs><linearGradient id="gIng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${UP}" stop-opacity="0.28"/><stop offset="1" stop-color="${UP}" stop-opacity="0"/></linearGradient></defs>
      ${[0.25, 0.5, 0.75].map(f => `<line x1="0" x2="${W}" y1="${top + (H - top - bot) * f}" y2="${top + (H - top - bot) * f}" stroke="rgba(255,255,255,0.06)" vector-effect="non-scaling-stroke"/>`).join('')}
      <path d="${area}" fill="url(#gIng)"/>
      <path d="${curva(pi)}" fill="none" stroke="${UP}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round"/>
      <path d="${curva(pg)}" fill="none" stroke="${ORO}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-dasharray="0"/>
    </svg>
    ${serie.map((x, i) => `<span style="position: absolute; left: ${X(i) / W * 100}%; bottom: 0; transform: translateX(-50%); ${MONO}; ${i === sel ? 'color: #D3B36A' : ''}; ${serie.length > 6 && i % 2 && i !== sel ? 'opacity: 0' : ''}">${MESES[x.mes.m].toUpperCase()}</span>`).join('')}
    <div data-guia style="position: absolute; top: 6px; bottom: 20px; width: 1px; background: rgba(255,255,255,0.25); display: none"></div>
    <span data-dot="i" style="position: absolute; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: #0B0B09; border: 2px solid ${UP}; display: none"></span>
    <span data-dot="g" style="position: absolute; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: #0B0B09; border: 2px solid ${ORO}; display: none"></span>
    <div style="position: absolute; inset: 0 0 20px; display: flex">${serie.map((x, i) => `<a href="#/finanzas/${x.mes.y}-${String(x.mes.m + 1).padStart(2, '0')}" data-pt="${i}" data-x="${X(i) / W * 100}" data-yi="${Y(x.ingresos) / H * 100}" data-yg="${Y(x.gasto) / H * 100}" data-tip="${esc(F.nombreMes(x.mes))}" data-v="${esc(`Entró ${F.cop(x.ingresos)} · Salió ${F.cop(x.gasto)}`)}" aria-label="${esc(F.nombreMes(x.mes))}" style="flex: 1"></a>`).join('')}</div>
    <div data-tooltip style="display: none"></div></div>`;
}

// Hover / toque en las gráficas del flujo
export function enlazarFlujo(root) {
  const ch = root.querySelector('[data-chart]'); if (!ch) return;
  const tip = ch.querySelector('[data-tooltip]');
  const mostrar = b => {
    tip.style.cssText = `position: absolute; z-index: 3; top: -6px; transform: translate(-50%, -100%); padding: 8px 12px; border-radius: 14px; background: rgba(20,20,16,0.96); border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 10px 30px rgba(0,0,0,.5); white-space: nowrap; pointer-events: none; font-size: 12px`;
    tip.innerHTML = `<div style="color: rgba(255,255,255,0.6)">${b.dataset.tip}</div><div style="margin-top: 2px; font-size: 14px">${b.dataset.v}</div>`;
    if (ch.dataset.chart === 'lin') {
      const x = b.dataset.x + '%';
      tip.style.left = `clamp(80px, ${x}, calc(100% - 80px))`;
      const g = ch.querySelector('[data-guia]'); g.style.display = 'block'; g.style.left = x;
      const di = ch.querySelector('[data-dot="i"]'), dg = ch.querySelector('[data-dot="g"]');
      di.style.display = dg.style.display = 'block'; di.style.left = dg.style.left = x; di.style.top = b.dataset.yi + '%'; dg.style.top = b.dataset.yg + '%';
    } else {
      const rb = b.getBoundingClientRect(), rc = ch.getBoundingClientRect();
      tip.style.left = `clamp(80px, ${rb.left - rc.left + rb.width / 2}px, calc(100% - 80px))`;
      ch.querySelectorAll('.barra-sem').forEach(s => { s.style.filter = ''; s.style.transform = ''; });
      const s = b.querySelector('.barra-sem'); s.style.filter = 'brightness(1.25)'; s.style.transform = 'scaleY(1.02)';
      tip.style.top = Math.max(58, s.getBoundingClientRect().top - rc.top - 8) + 'px';
    }
  };
  const ocultar = () => { tip.style.display = 'none'; ch.querySelectorAll('[data-guia],[data-dot]').forEach(x => x.style.display = 'none'); ch.querySelectorAll('.barra-sem').forEach(s => { s.style.filter = ''; s.style.transform = ''; }); };
  ch.querySelectorAll('[data-pt]').forEach(b => { b.addEventListener('pointerenter', () => mostrar(b)); b.addEventListener('focus', () => mostrar(b)); });
  ch.addEventListener('pointerleave', ocultar);
}

// ===================== Indicadores con minigráfica =====================
function chispa(vals, color) {
  if (vals.length < 2 || vals.every(v => v === vals[0])) vals = [0, 0];
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const pts = vals.map((v, i) => [i * 100 / (vals.length - 1), 26 - (v - mn) / r * 22]);
  return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" width="100%" height="30" aria-hidden="true" style="display: block; overflow: visible"><path d="${curva(pts)}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
}
export function indicadores({ serie, patrimonio, deudas }) {
  const a = serie[serie.length - 1], b = serie[serie.length - 2] || { ingresos: 0, gasto: 0 };
  const ahorro = x => x.ingresos - x.gasto;
  const cambio = (x, y, bueno) => {
    if (!y) return `<span style="color: rgba(255,255,255,0.45)">sin mes anterior</span>`;
    const c = (x - y) / Math.abs(y); const sube = c >= 0; const ok = bueno === 'sube' ? sube : !sube;
    return `<span style="color: ${ok ? UP : '#D3B36A'}">${sube ? '▲' : '▼'} ${pct(Math.abs(c))}</span> <span style="color: rgba(255,255,255,0.45)">vs. mes anterior</span>`;
  };
  const tile = (l, v, sub, vals, color, href) => `<${href ? `a href="${href}"` : 'div'} class="ind" style="display: flex; flex-direction: column; gap: 4px; padding: 16px; border-radius: 22px; background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.07); color: #F2F2EE; min-width: 0">
    <span style="font-size: 12px; color: rgba(255,255,255,0.6)">${l}</span>
    <span style="font-size: 24px; font-weight: 400; letter-spacing: -0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${v}</span>
    <span style="font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${sub}</span>
    <div style="margin-top: 6px">${vals ? chispa(vals, color) : `<div style="height: 30px; display: flex; align-items: flex-end"><div style="width: 100%; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.08); overflow: hidden"><div style="height: 100%; width: ${Math.min(100, Math.max(0, patrimonio > 0 ? patrimonio / (patrimonio + deudas) * 100 : 0))}%; background: ${UP}"></div></div></div>`}</div>
  </${href ? 'a' : 'div'}>`;
  const ahorroPct = a.ingresos ? ahorro(a) / a.ingresos : null;
  return `<div class="grid-ind">
    ${tile('Ingresos', corto(a.ingresos), cambio(a.ingresos, b.ingresos, 'sube'), serie.map(x => x.ingresos), UP)}
    ${tile('Gastos', corto(a.gasto), cambio(a.gasto, b.gasto, 'baja'), serie.map(x => x.gasto), ORO)}
    ${tile('Ahorraste', ahorroPct === null ? '—' : pct(Math.max(-9.99, ahorroPct)), ahorroPct === null ? '<span style="color: rgba(255,255,255,0.45)">registra tus ingresos</span>' : `<span style="color: rgba(255,255,255,0.55)">${F.cop(ahorro(a))} de lo que entró</span>`, serie.map(x => x.ingresos ? ahorro(x) / x.ingresos : 0), '#CDD17E')}
    ${tile('Patrimonio', corto(patrimonio), `<span style="color: rgba(255,255,255,0.55)">debes ${corto(deudas)}</span>`, null, UP)}
  </div>`;
}

// ===================== Salud financiera =====================
export function calcularSalud({ a, conTope, cuotasCreditos, minimosTarjetas, enCuentas, gastoProm }) {
  const partes = [];
  const ah = a.ingresos ? (a.ingresos - a.gasto) / a.ingresos : null;
  partes.push({ n: 'Ahorro', max: 30, p: ah === null ? 0 : Math.max(0, Math.min(1, ah / 0.2)) * 30, t: ah === null ? 'Registra tus ingresos' : ah >= 0.2 ? `Ahorras ${pct(ah)}: muy bien` : ah > 0 ? `Ahorras ${pct(ah)}; la meta es 20%` : 'Gastas más de lo que entra' });
  const dentro = conTope.length ? conTope.filter(x => x.pct <= 1).length / conTope.length : null;
  partes.push({ n: 'Presupuesto', max: 25, p: dentro === null ? 12.5 : dentro * 25, t: dentro === null ? 'Define topes por categoría' : dentro === 1 ? 'Vas dentro de todos tus topes' : `${conTope.filter(x => x.pct > 1).length} ${conTope.filter(x => x.pct > 1).length === 1 ? 'categoría pasada' : 'categorías pasadas'} del tope` });
  const carga = a.ingresos ? (cuotasCreditos + minimosTarjetas) / a.ingresos : (cuotasCreditos + minimosTarjetas ? 1 : 0);
  partes.push({ n: 'Deudas', max: 25, p: carga <= 0.3 ? 25 : carga >= 0.6 ? 0 : (0.6 - carga) / 0.3 * 25, t: !a.ingresos && carga ? 'Registra ingresos para medirlo' : carga <= 0.3 ? `Las cuotas son ${pct(carga)} de tus ingresos` : `Las cuotas se llevan ${pct(carga)} de tus ingresos` });
  const meses = gastoProm ? enCuentas / gastoProm : (enCuentas > 0 ? 6 : 0);
  partes.push({ n: 'Respaldo', max: 20, p: Math.max(0, Math.min(1, meses / 6)) * 20, t: `Tu plata alcanza para ${meses >= 12 ? 'más de un año' : `${meses.toFixed(1).replace('.', ',')} meses`} de gastos` });
  const score = Math.round(partes.reduce((s, x) => s + x.p, 0));
  const nivel = score >= 80 ? 'Excelente' : score >= 60 ? 'Bien' : score >= 40 ? 'Puede mejorar' : 'Atención';
  return { score, nivel, partes };
}
export function salud(s) {
  const color = s.score >= 60 ? ACC : s.score >= 40 ? ORO : ROJO;
  const N = 44, r1 = 78, r2 = 96, cx = 110, cy = 106;
  const ticks = Array.from({ length: N }, (_, i) => {
    const a = Math.PI * (1 - i / (N - 1)), on = i / (N - 1) <= s.score / 100;
    return `<line x1="${cx + r1 * Math.cos(a)}" y1="${cy - r1 * Math.sin(a)}" x2="${cx + r2 * Math.cos(a)}" y2="${cy - r2 * Math.sin(a)}" stroke="${on ? color : 'rgba(255,255,255,0.14)'}" stroke-width="${on ? 3 : 2}" stroke-linecap="round"/>`;
  }).join('');
  return panel('Salud financiera', `<button data-salud-info aria-label="¿Cómo se calcula?" style="width: 26px; height: 26px; border-radius: 50%; background: rgba(255,255,255,0.07); font-size: 13px; color: rgba(255,255,255,0.7)">?</button>`, `
    <div style="position: relative; margin-top: 6px; display: flex; justify-content: center"><svg viewBox="0 0 220 112" width="100%" style="max-width: 260px" aria-hidden="true">${ticks}</svg>
      <div style="position: absolute; bottom: 0; text-align: center"><div style="font-weight: 300; font-size: 44px; line-height: 1; letter-spacing: -0.04em">${s.score}</div><div style="margin-top: 4px; font-size: 13px; color: ${color === ROJO ? ROJO : '#D3B36A'}">${s.nivel}</div></div></div>
    <div data-salud-partes style="margin-top: 16px; display: flex; flex-direction: column; gap: 10px">${s.partes.map(x => `<div>
      <div style="display: flex; justify-content: space-between; font-size: 12px"><span>${x.n}</span><span style="color: rgba(255,255,255,0.55)">${Math.round(x.p)}/${x.max}</span></div>
      <div style="margin-top: 5px; height: 5px; border-radius: 3px; background: rgba(255,255,255,0.08); overflow: hidden"><div style="height: 100%; width: ${x.p / x.max * 100}%; background: ${x.p / x.max >= 0.6 ? ACC : x.p / x.max >= 0.3 ? ORO : ROJO}"></div></div>
      <div style="margin-top: 4px; font-size: 11px; color: rgba(255,255,255,0.5)">${x.t}</div></div>`).join('')}</div>
    <p data-salud-texto hidden style="margin: 12px 0 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.6)">Un número de 0 a 100 que suma cuatro cosas: cuánto ahorras de lo que entra (meta: 20%), si vas dentro de tus topes de presupuesto, cuánto de tus ingresos se va en cuotas de créditos y tarjetas (ideal: menos de 30%) y para cuántos meses de gastos te alcanza la plata de tus cuentas (ideal: 6).</p>`);
}

// ===================== ¿En qué se va la plata? =====================
export function dona(porCat, cats, total) {
  const items = Object.entries(porCat).map(([id, v]) => ({ id, v, c: cats.find(x => x.id === id) })).sort((a, b) => b.v - a.v);
  const top = items.slice(0, 6);
  const resto = items.slice(6).reduce((s, x) => s + x.v, 0);
  if (resto) top.push({ id: 'resto', v: resto, c: { nombre: 'Resto', icono: 'otros' } });
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  const segs = top.map((x, i) => { const f = x.v / (total || 1); const s = `<circle data-seg="${x.id}" cx="70" cy="70" r="${R}" fill="none" stroke="${PALETA[i % PALETA.length]}" stroke-width="16" stroke-dasharray="${Math.max(0, f * C - 2)} ${C}" stroke-dashoffset="${-acc * C}" transform="rotate(-90 70 70)" style="cursor: pointer; transition: stroke-width .15s, opacity .15s"/>`; acc += f; return s; }).join('');
  return panel('¿En qué se va la plata?', `<button data-limpiar-cat hidden style="font-size: 12px; color: #D3B36A">Quitar filtro</button>`, total ? `
    <div style="margin-top: 10px; display: flex; align-items: center; gap: 16px; flex-wrap: wrap; justify-content: center">
      <div style="position: relative; width: 140px; height: 140px; flex: none"><svg viewBox="0 0 140 140" width="140" height="140"><circle cx="70" cy="70" r="${R}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="16"/>${segs}</svg>
        <div data-centro style="position: absolute; inset: 0; display: grid; place-items: center; text-align: center; pointer-events: none"><div><div data-centro-n style="font-size: 11px; color: rgba(255,255,255,0.55)">Gastos del mes</div><div data-centro-v style="font-size: 17px; letter-spacing: -0.02em">${corto(total)}</div></div></div></div>
      <div style="flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 2px">${top.map((x, i) => `<button data-cat-f="${x.id}" data-n="${esc(x.c?.nombre || 'Sin categoría')}" data-v="${esc(F.cop(x.v))}" data-p="${pct(x.v / total)}" style="display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 12px; font-size: 13px; text-align: left; color: #F2F2EE">
        <span style="width: 8px; height: 8px; flex: none; border-radius: 50%; background: ${PALETA[i % PALETA.length]}"></span><span style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(x.c?.nombre || 'Sin categoría')}</span><span style="color: rgba(255,255,255,0.55); font-size: 12px">${pct(x.v / total)}</span></button>`).join('')}</div>
    </div>
    <div style="margin-top: 10px; font-size: 11px; color: rgba(255,255,255,0.45); text-align: center">Toca una categoría para ver sus movimientos</div>`
    : `<div style="margin-top: 16px; font-size: 14px; color: rgba(255,255,255,0.6)">Aún no hay gastos este mes.</div>`);
}

// ===================== Próximos pagos (línea de tiempo) =====================
let ultimo = null;
export function pagos(items) {
  const dias = 30;
  const visibles = items.slice(0, 5);
  // Pagos el mismo día o a 1 día se juntan en un solo punto, para que no queden uno encima del otro
  const grupos = [];
  for (const x of items) { const g = grupos[grupos.length - 1], d = Math.min(dias, x.dias); if (g && Math.abs(d - Math.min(dias, g[0].dias)) <= 1) g.push(x); else grupos.push([x]); }
  ultimo = { items, grupos };
  return panel('Próximos pagos', `<span style="${MONO}">30 DÍAS</span>`, items.length ? `
    <div style="position: relative; margin: 18px 6px 0; height: 34px">
      <div style="position: absolute; left: 0; right: 0; top: 15px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.08)"></div>
      <div style="position: absolute; left: 0; top: 4px; ${MONO}; transform: translate(-2px, -100%)"></div>
      <span style="position: absolute; left: 0; top: 9px; width: 2px; height: 16px; border-radius: 1px; background: #F2F2EE"></span>
      ${grupos.map((g, k) => { const x = g[0], n = g.length, t = n > 1 ? 18 : 14; const c = g.some(y => y.vencida) ? ROJO : g.every(y => y.ingreso) ? UP : x.dias <= 5 ? ORO : ACC; return `<button data-pago-i="${k}" aria-label="${esc(g.map(y => y.nombre).join(', '))} · ${esc(x.cuando)}" style="position: absolute; left: ${Math.max(0, Math.min(dias, x.dias)) / dias * 100}%; top: ${17 - t / 2}px; width: ${t}px; height: ${t}px; margin-left: -${t / 2}px; padding: 0; border-radius: 50%; background: ${c}; border: 2px solid #0E0E0B; font-size: 9px; font-weight: 700; color: #0E0E0B; display: grid; place-items: center">${n > 1 ? n : ''}</button>`; }).join('')}
      <span style="position: absolute; left: 0; bottom: -6px; font-size: 10px; color: rgba(255,255,255,0.5)">Hoy</span><span style="position: absolute; right: 0; bottom: -6px; font-size: 10px; color: rgba(255,255,255,0.5)">${fechaCorta(F.addDays(hoy(), dias)).replace(/^\S+ /, '')}</span>
    </div>
    <div data-pago-info aria-live="polite" style="display: none; margin-top: 14px; padding: 10px 12px; border-radius: 12px; background: rgba(201,162,74,0.12); font-size: 13px; line-height: 1.6"></div>
    <div style="margin-top: 14px">${visibles.map((x, i) => `<${x.href ? `a href="${x.href}"` : `button ${x.accion}`} data-fila-pago="${i}" style="width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 0; text-align: left; color: #F2F2EE; ${i ? LINEA : ''}">
      <span style="width: 34px; height: 34px; flex: none; border-radius: 11px; display: grid; place-items: center; background: ${x.vencida ? 'rgba(210,105,79,0.16)' : x.ingreso ? 'rgba(140,154,85,0.2)' : x.dias <= 5 ? 'rgba(201,162,74,0.16)' : 'rgba(255,255,255,0.07)'}; color: ${x.vencida ? ROJO : x.ingreso ? UP : x.dias <= 5 ? '#D3B36A' : '#F2F2EE'}">${icon(x.vencida ? 'alerta' : x.icono, 16)}</span>
      <div style="flex: 1; min-width: 0"><div style="font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(x.nombre)}</div><div style="font-size: 11px; color: ${x.vencida ? ROJO : 'rgba(255,255,255,0.55)'}">${x.cuando}</div></div>
      <span style="font-size: 14px; ${x.ingreso ? `color: ${UP}` : ''}">${x.monto ? (x.ingreso ? '+' : '') + F.dinero(x.monto, x.moneda || 'COP') : ''}</span></${x.href ? 'a' : 'button'}>`).join('')}
    ${items.length > 5 ? `<a href="#/finanzas/plan" style="display: inline-block; padding: 10px 0 2px; font-size: 13px; color: #D3B36A">Ver los otros ${items.length - 5} →</a>` : ''}</div>
    <div style="margin-top: 10px; padding-top: 10px; ${LINEA} display: flex; justify-content: space-between; font-size: 13px"><span style="color: rgba(255,255,255,0.6)">Total en 30 días</span><span>${F.cop(items.reduce((s, x) => s + (x.montoCop || 0), 0))}</span></div>`
    : `<div style="margin-top: 16px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.6)">No tienes pagos en los próximos 30 días. Agrega tus gastos fijos en el Plan del mes y fechas a tus tarjetas y créditos para verlos aquí.</div>`);
}
export function enlazarPagos(root) {
  const datos = ultimo, info = root.querySelector('[data-pago-info]');
  root.querySelectorAll('[data-pago-i]').forEach(b => b.onclick = () => {
    const g = datos?.grupos[+b.dataset.pagoI] || [];
    if (info && g.length) {
      info.style.display = 'block';
      info.innerHTML = g.map(y => `<div style="display: flex; justify-content: space-between; gap: 10px"><span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${esc(y.nombre)} <span style="color: rgba(255,255,255,0.55)">· ${y.cuando}</span></span><span style="flex: none">${y.monto ? (y.ingreso ? '+' : '') + F.dinero(y.monto, y.moneda || 'COP') : ''}</span></div>`).join('');
    }
    g.forEach(y => { const f = root.querySelector(`[data-fila-pago="${datos.items.indexOf(y)}"]`); if (f) f.animate([{ background: 'rgba(201,162,74,0.18)' }, { background: 'transparent' }], { duration: 900 }); });
  });
}

// ===================== Recomendaciones =====================
export function recomendaciones(lista) {
  return panel('Para tener en cuenta', '', lista.length ? `<div style="margin-top: 10px">${lista.slice(0, 5).map((x, i) => `<a href="${x.href || '#/finanzas'}" style="display: flex; align-items: center; gap: 12px; padding: 11px 0; color: #F2F2EE; ${i ? LINEA : ''}">
      <span style="width: 34px; height: 34px; flex: none; border-radius: 11px; display: grid; place-items: center; background: ${x.tono === 'mal' ? 'rgba(210,105,79,0.16)' : x.tono === 'ojo' ? 'rgba(201,162,74,0.16)' : 'rgba(140,154,85,0.2)'}; color: ${x.tono === 'mal' ? ROJO : x.tono === 'ojo' ? '#D3B36A' : UP}">${icon(x.icono, 16)}</span>
      <div style="flex: 1; min-width: 0; font-size: 13px; line-height: 1.4">${x.texto}</div><span style="opacity: .4">›</span></a>`).join('')}</div>`
    : `<div style="margin-top: 16px; font-size: 14px; color: rgba(255,255,255,0.6)">Todo en orden por ahora.</div>`);
}

// ===================== Movimientos con filtros =====================
export function movimientosPanel(href) {
  return panel('Movimientos', `<a href="${href}" style="font-size: 13px; color: #D3B36A">Ver todos</a>`, `
    <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center">
      ${pestañas('data-tipo-f', [['todos', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos']], 'todos')}
      <span data-chip-cat hidden></span>
      <label style="flex: 1; min-width: 140px; display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.5)">${icon('search', 14)}<input data-buscar placeholder="Buscar" aria-label="Buscar movimientos" style="flex: 1; min-width: 0; border: 0; background: transparent; outline: none; color: #F2F2EE; font-size: 13px"></label>
    </div>
    <div data-lista-movs style="margin-top: 6px"></div>`);
}
export function enlazarMovimientos(root, { movs, cats, filaMov, alAbrir }) {
  const st = { tipo: 'todos', cat: null, q: '' };
  const lista = root.querySelector('[data-lista-movs]'), chipCat = root.querySelector('[data-chip-cat]');
  const pintar = () => {
    const q = st.q.trim().toLowerCase();
    const xs = movs.filter(m => (st.tipo === 'todos' || m.tipo === st.tipo) && (!st.cat || (m.categoria_id || 'sin') === st.cat) && (!q || `${m.descripcion || ''} ${cats.find(c => c.id === m.categoria_id)?.nombre || ''}`.toLowerCase().includes(q)));
    lista.innerHTML = xs.length ? xs.slice(0, 6).map((m, i) => filaMov(m, i === 0)).join('') + (xs.length > 6 ? `<div style="padding: 10px 0 2px; font-size: 12px; color: rgba(255,255,255,0.5)">y ${xs.length - 6} más</div>` : '') : `<div style="padding: 18px 0; font-size: 14px; color: rgba(255,255,255,0.55)">No hay movimientos con ese filtro.</div>`;
    lista.querySelectorAll('[data-mov]').forEach(b => b.onclick = () => alAbrir(b.dataset.mov));
    const c = cats.find(x => x.id === st.cat);
    chipCat.hidden = !st.cat;
    chipCat.innerHTML = st.cat ? `<button data-quitar-cat style="height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(201,162,74,0.2); border: 1px solid rgba(201,162,74,0.5); font-size: 12px">${esc(c?.nombre || 'Sin categoría')} ✕</button>` : '';
    chipCat.querySelector('[data-quitar-cat]')?.addEventListener('click', () => api.filtrarCategoria(null));
  };
  root.querySelectorAll('[data-tipo-f]').forEach(b => b.onclick = () => {
    st.tipo = b.dataset.tipoF;
    root.querySelectorAll('[data-tipo-f]').forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.style.background = on ? 'rgba(140,154,85,0.35)' : ''; x.style.color = on ? '#F2F2EE' : 'rgba(255,255,255,0.6)'; });
    pintar();
  });
  root.querySelector('[data-buscar]').oninput = e => { st.q = e.target.value; pintar(); };
  const api = { filtrarCategoria: id => { st.cat = id; pintar(); api.alFiltrar?.(id); }, alFiltrar: null };
  pintar();
  return api;
}

// Interacción de la dona: pasar el mouse resalta; tocar filtra los movimientos.
export function enlazarDona(root, movsApi) {
  const centroN = root.querySelector('[data-centro-n]'), centroV = root.querySelector('[data-centro-v]');
  if (!centroN) return;
  const base = [centroN.textContent, centroV.textContent];
  let fijo = null;
  const resaltar = id => {
    root.querySelectorAll('[data-seg]').forEach(s => { s.setAttribute('stroke-width', s.dataset.seg === id ? 20 : 16); s.style.opacity = id && s.dataset.seg !== id ? 0.35 : 1; });
    root.querySelectorAll('[data-cat-f]').forEach(b => b.style.background = b.dataset.catF === id ? 'rgba(255,255,255,0.07)' : '');
    const b = id && root.querySelector(`[data-cat-f="${id}"]`);
    if (b) { centroN.textContent = `${b.dataset.n} · ${b.dataset.p}`; centroV.textContent = b.dataset.v; } else { centroN.textContent = base[0]; centroV.textContent = base[1]; }
  };
  const tocar = id => { fijo = fijo === id ? null : id; resaltar(fijo); movsApi.filtrarCategoria(fijo === 'resto' ? null : fijo); root.querySelector('[data-limpiar-cat]').hidden = !fijo; };
  movsApi.alFiltrar = id => { if (id !== fijo) { fijo = id; resaltar(id); root.querySelector('[data-limpiar-cat]').hidden = !id; } };
  root.querySelectorAll('[data-seg]').forEach(s => { s.addEventListener('pointerenter', () => resaltar(s.dataset.seg)); s.addEventListener('pointerleave', () => resaltar(fijo)); s.addEventListener('click', () => tocar(s.dataset.seg)); });
  root.querySelectorAll('[data-cat-f]').forEach(b => { b.addEventListener('pointerenter', () => resaltar(b.dataset.catF)); b.addEventListener('pointerleave', () => resaltar(fijo)); b.addEventListener('click', () => tocar(b.dataset.catF)); });
  root.querySelector('[data-limpiar-cat]').onclick = () => tocar(fijo);
}
