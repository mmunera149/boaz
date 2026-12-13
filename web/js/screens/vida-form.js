// Piezas compartidas por las pantallas de "Más": encabezado, tarjeta grande y una hoja de formulario hecha a partir de una lista de campos.
import { esc, icon, toast, confirmar, openOverlay } from '../util.js';
import { ACC, CARD, MONO, h1, volver } from './estilo.js';
import { silueta } from '../silueta.js';
import { numero, fmtInput, encabezado, cerrarCon } from './fin-hojas.js';

export const cabeza = (titulo, { nuevo = 'Agregar', atras = '#/mas' } = {}) => `<div style="display: flex; align-items: center; gap: 12px">${volver(atras)}${h1(titulo)}${nuevo ? `<button data-nuevo aria-label="${nuevo}" style="width: 44px; height: 44px; flex: none; border-radius: 50%; background: ${ACC}; color: #0A0A08; display: grid; place-items: center">${icon('plus', 18, 2)}</button>` : ''}</div>`;
export const fondo = (a = 'rgba(201,162,74,0.4)', b = 'rgba(110,123,79,0.5)') => `<div aria-hidden="true" style="position: absolute; z-index: -1; inset: 0; background: radial-gradient(120% 90% at 85% 10%, ${a}, transparent 60%), radial-gradient(90% 80% at 0% 100%, ${b}, transparent 60%)"></div>`;
export const hero = (contenido, { a, b, attr = '', sil = false } = {}) => `<section ${attr} style="margin-top: 18px; padding: 22px; ${CARD}; position: relative; isolation: isolate; overflow: hidden">${fondo(a, b)}${sil ? `<div style="position: absolute; z-index: -1; right: -6px; top: 14px; opacity: 0.8">${silueta({ alto: 210, luz: '#F2E8C8', halo: '#C9A24A', fuerza: 0.7 })}</div>` : ''}${contenido}</section>`;
export const TAG = (t, c = 'rgba(255,255,255,0.6)') => `<span style="height: 24px; padding: 0 9px; flex: none; white-space: nowrap; border-radius: 12px; display: inline-flex; align-items: center; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.06em; background: rgba(255,255,255,0.06); color: ${c}">${esc(t)}</span>`;
export const barrita = (pct, color, h = 5) => `<div style="height: ${h}px; border-radius: ${h / 2}px; background: rgba(255,255,255,0.08)"><div style="width: ${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%; height: 100%; border-radius: ${h / 2}px; background: ${color}"></div></div>`;
export const lista = (filas, extra = '') => `<section style="margin-top: 12px; padding: 2px 18px; ${CARD}; ${extra}">${filas}</section>`;
export const vacio = (t, sub = '', boton = '') => `<section style="margin-top: 12px; padding: 20px; ${CARD}"><div style="font-size: 15px">${t}</div>${sub ? `<div style="margin-top: 6px; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6)">${sub}</div>` : ''}${boton}</section>`;
export const botonChico = (attr, t, ic = 'plus') => `<button ${attr} style="margin-top: 14px; height: 40px; padding: 0 16px; border-radius: 20px; background: rgba(255,255,255,0.07); font-size: 13px; display: inline-flex; align-items: center; gap: 6px">${icon(ic, 14, 2)}${t}</button>`;
export const errorV = e => /relation|does not exist|schema cache|cosas/i.test(e?.message || '') ? 'Falta un paso en Supabase para esta sección' : 'No se pudo guardar';
export const conScroll = fn => async () => { const y = window.scrollY; await fn(); window.scrollTo(0, y); };

// ---------- Formulario ----------
// campos: { k, tipo: grande|area|chips|fecha|hora|num|texto|check|select|stepper|nota, label, ic, ph, opciones, si: st => bool }
export function abrirForm({ titulo, okTxt = 'Guardar', campos, v = {}, alGuardar, alBorrar, borrarTxt = 'Borrar', abajo = '' }) {
  const st = { ...v };
  const FILA = ['fecha', 'hora', 'num', 'texto', 'check', 'select'];
  const fmtN = (n, d = 2) => n === null || n === undefined || n === '' ? '' : Number(n).toLocaleString('es-CO', { maximumFractionDigits: d });
  const campo = c => {
    const val = st[c.k];
    switch (c.tipo) {
      case 'grande': return `<input name="${c.k}" value="${esc(val ?? '')}" placeholder="${esc(c.ph || '')}" ${c.foco === false || v.id ? '' : 'autofocus'} autocomplete="off" style="margin-top: 18px; width: 100%; box-sizing: border-box; border: 0; background: transparent; font-weight: 300; font-size: ${c.size || 28}px; letter-spacing: -0.03em; color: #F2F2EE; outline: none">`;
      case 'area': return `<textarea name="${c.k}" placeholder="${esc(c.ph || '')}" style="margin-top: 14px; width: 100%; box-sizing: border-box; min-height: ${c.min || 90}px; padding: 14px 16px; border-radius: 18px; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.04); color: #F2F2EE; font: inherit; font-size: 15px; line-height: 1.5; resize: none; outline: none">${esc(val ?? '')}</textarea>`;
      case 'chips': return `${c.label ? `<div style="margin-top: 18px; ${MONO}">${c.label}</div>` : ''}<div style="margin-top: ${c.label ? 8 : 14}px; display: flex; flex-wrap: wrap; gap: 6px">${c.opciones.map(([o, n]) => `<button type="button" data-chip="${c.k}" data-v="${esc(o)}" style="height: 34px; padding: 0 13px; border-radius: 17px; font-size: 13px; ${String(val ?? '') === String(o) ? `background: rgba(140,154,85,0.3); border: 1px solid ${ACC}` : 'background: rgba(255,255,255,0.06); border: 1px solid transparent; color: rgba(255,255,255,0.8)'}">${esc(n)}</button>`).join('')}</div>`;
      case 'fecha': return `<div class="field">${icon(c.ic || 'cal')}<label class="lbl">${c.label}</label><input type="date" name="${c.k}" value="${val || ''}"></div>`;
      case 'hora': return `<div class="field">${icon(c.ic || 'clock')}<label class="lbl">${c.label}</label><input type="time" name="${c.k}" value="${val || ''}"></div>`;
      case 'num': return `<div class="field">${icon(c.ic || 'flag')}<label class="lbl">${c.label}</label><input name="${c.k}" data-num inputmode="decimal" value="${c.dinero ? fmtInput(val ?? '') : fmtN(val)}" placeholder="${esc(c.ph || '0')}" style="text-align:right"></div>`;
      case 'texto': return `<div class="field">${icon(c.ic || 'note')}<label class="lbl">${c.label}</label><input name="${c.k}" value="${esc(val ?? '')}" placeholder="${esc(c.ph || '')}" autocomplete="off" style="text-align:right"></div>`;
      case 'select': return `<div class="field">${icon(c.ic || 'list')}<label class="lbl">${c.label}</label><select name="${c.k}">${c.opciones.map(([o, n]) => `<option value="${esc(o)}" ${String(val ?? '') === String(o) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
      case 'check': return `<label class="field" style="cursor: pointer">${icon(c.ic || 'check')}<span class="lbl">${c.label}</span><input type="checkbox" name="${c.k}" ${val ? 'checked' : ''} style="width: 22px; height: 22px; accent-color: ${ACC}"></label>`;
      case 'stepper': return `<div style="margin-top: 20px; ${MONO}; text-align: center">${c.label}</div><div style="margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 14px"><button type="button" data-paso="${c.k}" data-d="-1" aria-label="Menos" style="width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.08); font-size: 22px">−</button><div style="min-width: 140px; text-align: center"><input name="${c.k}" data-num inputmode="decimal" value="${fmtN(val ?? 0)}" style="width: 140px; border: 0; background: transparent; text-align: center; font-size: 40px; font-weight: 300; letter-spacing: -0.04em; color: #F2F2EE; outline: none">${c.sub ? `<div style="font-size: 12px; color: rgba(255,255,255,0.55)">${c.sub}</div>` : ''}</div><button type="button" data-paso="${c.k}" data-d="1" aria-label="Más" style="width: 48px; height: 48px; border-radius: 50%; background: ${ACC}; color: #0A0A08; font-size: 22px">+</button></div>`;
      case 'nota': return `<div style="margin: 8px 4px 0; font-size: 12px; line-height: 1.5; color: rgba(255,255,255,0.5)">${typeof c.txt === 'function' ? c.txt(st) : c.txt}</div>`;
      case 'html': return typeof c.html === 'function' ? c.html(st) : c.html;
    }
    return '';
  };
  const html = () => {
    let out = encabezado(titulo, okTxt), grupo = [];
    const cerrar = () => { if (grupo.length) { out += `<div class="group mt16">${grupo.join('')}</div>`; grupo = []; } };
    for (const c of campos) {
      if (c.si && !c.si(st)) continue;
      if (FILA.includes(c.tipo)) grupo.push(campo(c)); else { cerrar(); out += campo(c); }
    }
    cerrar();
    out += `<button data-ok2 style="margin-top: 20px; width: 100%; height: 54px; border-radius: 27px; background: ${ACC}; color: #10110C; font-size: 15px; font-weight: 600">${okTxt}</button>`;
    if (alBorrar) out += `<button data-borrar style="margin-top: 12px; width: 100%; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.05); font-size: 13px; color: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; gap: 6px">${icon('trash', 14)}${borrarTxt}</button>`;
    return out + abajo;
  };
  const { el, close } = openOverlay(html());
  const sh = el.querySelector('.sheet');
  const leer = () => sh.querySelectorAll('[name]').forEach(i => {
    if (i.type === 'checkbox') st[i.name] = i.checked;
    else if (i.hasAttribute('data-num')) st[i.name] = i.value.trim() === '' ? null : numero(i.value);
    else st[i.name] = i.value.trim() === '' ? null : i.value.trim();
  });
  const pintar = () => { leer(); const y = sh.scrollTop; sh.innerHTML = '<span class="handle" aria-hidden="true"></span>' + html(); sh.scrollTop = y; enlazar(); };
  const guardar = async () => {
    leer();
    for (const c of campos) if (c.req && (!c.si || c.si(st)) && (st[c.k] === null || st[c.k] === undefined || st[c.k] === '')) { toast(c.req); sh.querySelector(`[name=${c.k}]`)?.focus(); return; }
    try { const msg = await alGuardar(st, close); if (msg !== false) { close(); if (msg) toast(msg); } }
    catch (e) { console.error(e); toast(errorV(e)); }
  };
  function enlazar() {
    cerrarCon(sh, close, guardar);
    sh.querySelector('[data-ok2]').addEventListener('click', guardar);
    sh.querySelectorAll('textarea').forEach(t => { const a = () => { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, 60) + 'px'; }; t.addEventListener('input', a); a(); });
    sh.querySelectorAll('[data-chip]').forEach(b => b.addEventListener('click', () => {
      leer(); const c = campos.find(x => x.k === b.dataset.chip);
      st[c.k] = c.opcional && String(st[c.k]) === b.dataset.v ? null : (c.numerico ? Number(b.dataset.v) : b.dataset.v);
      pintar();
    }));
    sh.querySelectorAll('[data-paso]').forEach(b => b.addEventListener('click', () => {
      const c = campos.find(x => x.k === b.dataset.paso), i = sh.querySelector(`[name=${c.k}]`);
      const n = Math.max(c.min ?? 0, Math.min(c.max ?? 1e9, (numero(i.value) || 0) + Number(b.dataset.d) * (c.paso || 1)));
      i.value = Number(n.toFixed(2)).toLocaleString('es-CO', { maximumFractionDigits: 2 });
    }));
    sh.querySelectorAll('[name]').forEach(i => { if (campos.find(c => c.k === i.name)?.repinta) i.addEventListener('change', pintar); });
    sh.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!await confirmar(typeof borrarTxt === 'string' ? `¿${borrarTxt}?` : '¿Borrar?', 'Borrar')) return;
      try { const msg = await alBorrar(); close(); toast(msg || 'Se fue a la papelera'); } catch (e) { console.error(e); toast(errorV(e)); }
    });
  }
  enlazar();
  return { el, close, sh };
}
