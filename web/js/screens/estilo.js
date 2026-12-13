// Piezas de estilo copiadas de los diseños del lienzo, para que las pantallas se vean idénticas.
import { icon } from '../util.js';

export const ACC = '#8C9A55';
export const ORO = '#C9A24A';
export const ROJO = '#D2694F';
export const UP = '#A9B677';
export const CARD = 'border-radius: 30px; background: linear-gradient(160deg, rgba(255,255,255,0.09), rgba(255,255,255,0.025)); border: 1px solid rgba(255,255,255,0.1); box-shadow: inset 0 1px 0 rgba(255,255,255,0.1); -webkit-backdrop-filter: blur(22px); backdrop-filter: blur(22px)';
export const MONO = "font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.08em; color: rgba(255,255,255,0.65)";
export const LINEA = 'border-top: 1px solid rgba(255,255,255,0.07);';

export const h1 = (t) => `<h1 style="margin: 0; flex: 1; font-weight: 300; font-size: 40px; letter-spacing: -0.04em">${t}</h1>`;
export const h2 = (t, derecha = '') => `<div style="margin-top: 26px; display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-weight: 400; font-size: 20px; letter-spacing: -0.02em">${t}</h2>${derecha}</div>`;
export const volver = (href) => `<a href="${href}" aria-label="Volver" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); color: #F2F2EE; display: grid; place-items: center">${icon('back', 18)}</a>`;
export const mas = (attr, label) => `<button ${attr} aria-label="${label}" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('plus', 18, 2)}</button>`;
export const chip = (ic, size = 38, r = 12, extra = '') => `<span style="width: ${size}px; height: ${size}px; flex: none; border-radius: ${r}px; background: rgba(255,255,255,0.07); display: grid; place-items: center; ${extra}">${icon(ic, 18)}</span>`;
export const barra = (pct, color) => `<div style="height: 6px; border-radius: 3px; background: rgba(255,255,255,0.08); overflow: hidden"><div style="width: ${Math.max(0, Math.min(pct, 100))}%; height: 100%; border-radius: 3px; background: ${color}"></div></div>`;
export const stat = (l, v, s = '', c = '#F2F2EE') => `<div style="padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.05)"><div style="font-size: 12px; color: rgba(255,255,255,0.65)">${l}</div><div style="margin-top: 4px; font-size: 18px; color: ${c}">${v}</div>${s ? `<div style="font-size: 11px; color: rgba(255,255,255,0.5)">${s}</div>` : ''}</div>`;
export const nota = (t) => `<p style="margin: 14px 4px 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.55)">${t}</p>`;
export const linkOro = (attr, t) => `<button ${attr} style="font-size: 13px; color: #D3B36A">${t}</button>`;
export const tagMoneda = (c, col) => `<span style="display: inline-flex; align-items: center; gap: 5px; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; color: rgba(255,255,255,0.65)"><span style="width: 6px; height: 6px; border-radius: 50%; background: ${col}"></span>${c}</span>`;

// Color de una barra de presupuesto: verde bien, oro viejo pasado el 80 %, rojo cuando te pasas.
export function colorPresupuesto(pct, esAhorro = false) {
  if (esAhorro && pct >= 100) return { color: UP, nota: 'META CUMPLIDA' };
  if (pct > 100) return { color: ROJO, nota: 'TE PASASTE' };
  if (pct >= 80) return { color: ORO, nota: 'CERCA DEL LÍMITE' };
  return { color: ACC, nota: '' };
}

// Gráfica de línea con relleno (como en Inversiones).
let gid = 0;
export function grafica(puntos, { w = 326, h = 120, color = UP } = {}) {
  if (puntos.length < 2) puntos = puntos.length ? [puntos[0], puntos[0]] : [0, 0];
  const mn = Math.min(...puntos), mx = Math.max(...puntos), n = puntos.length;
  const rango = mx - mn || 1;
  const xy = puntos.map((p, i) => [i * w / (n - 1), h - 8 - (p - mn) / rango * (h - 24)]);
  const d = 'M' + xy.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  const [lx, ly] = xy[xy.length - 1];
  const id = 'lf' + (++gid);
  return `<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" style="display: block; overflow: visible"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w} ${h} L0 ${h} Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5" fill="#070707" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
export const periodos = (sel) => `<div style="display: flex; gap: 4px" role="tablist">${['1M', '6M', '1A', 'TODO'].map(p => `<button data-periodo="${p}" role="tab" aria-selected="${p === sel}" style="flex: 1; height: 30px; border-radius: 15px; display: grid; place-items: center; font-family: 'Geist Mono', monospace; font-size: 11px; ${p === sel ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'color: rgba(255,255,255,0.65); border: 1px solid transparent'}">${p}</button>`).join('')}</div>`;
