import { LOCALE } from './config.js';

// ---------- fechas (siempre en hora local) ----------
export function iso(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export const hoy = () => iso();
export function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(s, n) { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); }
export function diffDays(a, b) { return Math.round((parseISO(a) - parseISO(b)) / 86400000); }
export function weekStart(s) { const d = parseISO(s); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return iso(d); }
export function weekday(s) { return (parseISO(s).getDay() + 6) % 7; } // 0 = lunes
export const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const DIAS_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export function fechaLarga(s) {
  const t = parseISO(s).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1).replace(',', '');
}
export function fechaCorta(s) {
  const d = parseISO(s);
  return `${DIAS_LARGOS[weekday(s)].slice(0, 3)} ${d.getDate()} ${d.toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '')}`;
}
export function cuando(s) {
  const n = diffDays(s, hoy());
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  return fechaCorta(s);
}
export function hora(t) { return t ? t.slice(0, 5) : ''; }
export function duracion(min) {
  if (!min) return '';
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h} h ${m}` : `${h} h`) : `${m} min`;
}
export function saludo() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días.' : h < 19 ? 'Buenas tardes.' : 'Buenas noches.';
}

// ---------- texto seguro ----------
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- íconos de línea (1,7) ----------
const P = {
  inicio: '<path d="M3 10.5L12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/>',
  agenda: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
  finanzas: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
  gym: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  mas: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 004 0"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  repeat: '<path d="M20 12a8 8 0 11-2.3-5.6M20 4v5h-5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  list: '<path d="M4 6h16M8 12h12M8 18h12M4 12h.01M4 18h.01"/>',
  box: '<path d="M4 8h16v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8zM3 4h18v4H3zM10 12h4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  note: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  habito: '<path d="M20 12a8 8 0 11-2.3-5.6M20 4v5h-5"/>',
  journal: '<path d="M6 3h11a2 2 0 012 2v16H8a2 2 0 01-2-2zM6 17a2 2 0 012-2h11"/>',
  meta: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
  viaje: '<path d="M3 13l18-7-7 18-2.5-8.5z"/>',
  comida: '<path d="M7 3v8a2 2 0 002 2v8M11 3v8M7 7h4M16 3c-1.5 2-2 4-2 7h3v11"/>',
  transporte: '<rect x="4" y="5" width="16" height="11" rx="3"/><path d="M4 11h16M7 19v-3M17 19v-3"/><circle cx="8" cy="13.5" r=".6"/><circle cx="16" cy="13.5" r=".6"/>',
  hogar: '<path d="M3 10.5L12 3l9 7.5V21H3z"/>',
  ocio: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  salud: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  viajes: '<path d="M3 13l18-7-7 18-2.5-8.5z"/>',
  estudios: '<path d="M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v13a2 2 0 012-2h6z"/>',
  otros: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
  banco: '<path d="M3 9l9-5 9 5M5 9v9M10 9v9M14 9v9M19 9v9M3 20h18"/>',
  efectivo: '<rect x="3" y="7" width="18" height="11" rx="2"/><circle cx="12" cy="12.5" r="2.5"/>',
  tarjeta: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/>',
  invest: '<path d="M4 18l6-6 4 4 6-8M15 8h5v5"/>',
  ingreso: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  gasto: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  cuotas: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 12h8M8 16h5"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  escudo: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  candado: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  caraid: '<path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v4h-1M9.5 16c1.5 1 3.5 1 5 0"/>',
  borrar: '<path d="M9 5h10a2 2 0 012 2v10a2 2 0 01-2 2H9l-6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
  cdt: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h4"/>',
  transfer: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  pencil: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>',
  biblia: '<path d="M6 3h11a2 2 0 012 2v16H8a2 2 0 01-2-2zM6 17a2 2 0 012-2h11M12.5 6.5v6M10 8.5h5"/>',
  orar: '<path d="M12 21c-3-2-6-5-6-9.5V4l3 2 3-3 3 3 3-2v7.5C18 16 15 19 12 21z"/>',
  agua: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
  caminar: '<path d="M8 3c1.7 0 2.5 2 2.5 4.5S9.5 12 8 12s-2.5-2-2.5-4.5S6.3 3 8 3zM16 8c1.7 0 2.5 2 2.5 4.5S17.5 17 16 17s-2.5-2-2.5-4.5S14.3 8 16 8zM6 15h4M14 20h4"/>',
  leer: '<path d="M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v13a2 2 0 012-2h6z"/>',
  luna: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
  idioma: '<path d="M4 6h10M9 4v2M6 6c1 4 4 7 7 8M12 6c-1 4-4 7-7 8M14 20l4-9 4 9M15.5 17h5"/>',
  sincel: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2M4 4l16 16"/>',
  estudio: '<path d="M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5M21 9v6"/>',
  cama: '<path d="M3 18V7M3 13h18v5M21 18v-3a3 3 0 00-3-3h-7v1M7 11.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>',
  musica: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  atardecer: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 6v3M5.6 10.6l1.8 1.4M18.4 10.6l-1.8 1.4"/>',
  comillas: '<path d="M10 7H6.5A2.5 2.5 0 004 9.5V13h5v-3H6.5M20 7h-3.5A2.5 2.5 0 0014 9.5V13h5v-3h-2.5M9 13c0 2.5-1.5 4-4 4.5M19 13c0 2.5-1.5 4-4 4.5"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  pausa: '<path d="M9 5v14M15 5v14"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  llama: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.4-5.4 3.6-8.3.4 1.7 1.3 2.9 2.4 3.6.3-2.6 1.6-5 3.6-6.6-.2 2.4.6 4.3 1.8 6 1 1.4 1.6 3 1.6 4.9 0 3.9-2.6 6.6-6.5 6.6z"/>',
  trofeo: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4v3h-4z"/>',
  pastel: '<path d="M4 20h16v-7a2 2 0 00-2-2H6a2 2 0 00-2 2zM4 15.5c1.5 1 3 1 4 0s2.5-1 4 0 2.5 1 4 0 2.5-1 4 0M12 11V8M12 5.5v.01"/>',
  engrane: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  descargar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',
  documento: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
  herramienta: '<path d="M14.5 5.5a4 4 0 00-5.2 5.2L4 16l4 4 5.3-5.3a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  restaurar: '<path d="M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4"/>',
  bascula: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9.5a4 4 0 016 0M12 9.5l1.2-1.6"/>',
};
export function icon(name, size = 18, sw = 1.7) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}
export const LOGO = (s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="16" width="34" height="68" rx="17" fill="#6E7B4F" opacity="0.9"/><rect x="44" y="16" width="34" height="68" rx="17" fill="#C9A24A" opacity="0.7" style="mix-blend-mode: screen"/></svg>`;

// ---------- avisos y ventanas ----------
export function toast(msg, ms = 2600) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg;
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}

// Abre una hoja desde abajo (o una ventana centrada con center=true). Devuelve { el, close }.
export function openOverlay(html, { center = false, onClose } = {}) {
  closeOverlay();
  const ov = document.createElement('div');
  ov.className = 'overlay' + (center ? ' center' : '');
  ov.innerHTML = center ? `<div class="modal" role="dialog" aria-modal="true">${html}</div>`
                        : `<div class="sheet" role="dialog" aria-modal="true"><span class="handle" aria-hidden="true"></span>${html}</div>`;
  const close = () => {
    if (ov.classList.contains('cerrando')) return;
    document.removeEventListener('keydown', onKey);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ov.remove();
    else { ov.classList.add('cerrando'); setTimeout(() => ov.remove(), 260); }
    onClose?.();
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  document.addEventListener('keydown', onKey);
  ov._close = close;
  document.body.append(ov);
  const first = ov.querySelector('[autofocus]');
  if (first) first.focus({ preventScroll: true });
  return { el: ov, close };
}
export function closeOverlay() { document.querySelector('.overlay:not(.cerrando)')?._close?.(); }

export function confirmar(texto, si = 'Sí') {
  return new Promise(res => {
    const { el, close } = openOverlay(`
      <p style="margin:0;font-size:17px;line-height:1.4">${esc(texto)}</p>
      <div class="row mt16"><button class="btn glass grow" data-no>Cancelar</button><button class="btn primary grow" data-si>${esc(si)}</button></div>`,
      { center: true, onClose: () => res(false) });
    el.querySelector('[data-no]').onclick = () => close();
    el.querySelector('[data-si]').onclick = () => { res(true); close(); };
  });
}
