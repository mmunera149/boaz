// Silueta luminosa de una persona (busto), difuminada como un recuerdo o una presencia.
// Dibujo propio en SVG: cabeza, cuello y hombros, con luz que se desvanece hacia abajo.
let n = 0;
const CUERPO = 'M92 84 C 92 98, 80 104, 62 110 C 42 116, 34 128, 33 148 C 31 185, 30 220, 30 260 L 46 260 C 46 222, 48 190, 53 156 C 57 182, 60 220, 62 260 L 138 260 C 140 220, 143 182, 147 156 C 152 190, 154 222, 154 260 L 170 260 C 170 220, 169 185, 167 148 C 166 128, 158 116, 138 110 C 120 104, 108 98, 108 84 Z';

export function silueta({ alto = 260, luz = '#F4F0DE', halo = '#A9B677', fuerza = 1, estilo = '' } = {}) {
  const id = 'sil' + (++n);
  const ancho = Math.round(alto * 200 / 260);
  return `<svg aria-hidden="true" width="${ancho}" height="${alto}" viewBox="0 0 200 260" style="display: block; overflow: visible; ${estilo}">
    <defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${luz}" stop-opacity="${0.95 * fuerza}"/>
        <stop offset="0.45" stop-color="${luz}" stop-opacity="${0.55 * fuerza}"/>
        <stop offset="1" stop-color="${luz}" stop-opacity="0"/>
      </linearGradient>
      <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <filter id="${id}h" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="26"/></filter>
    </defs>
    <ellipse cx="100" cy="120" rx="80" ry="110" fill="${halo}" opacity="${0.35 * fuerza}" filter="url(#${id}h)"/>
    <g filter="url(#${id}b)" fill="url(#${id}g)">
      <ellipse cx="100" cy="54" rx="23" ry="29"/>
      <rect x="90" y="72" width="20" height="20" rx="7"/>
      <path d="${CUERPO}"/>
    </g>
  </svg>`;
}

// Puntos del cuerpo para señalar cosas (en el sistema 200×260 de la silueta)
export const PUNTOS = { mente: [100, 48], corazon: [84, 150], pecho: [118, 140], abdomen: [100, 205] };

// Tarjeta "tu cuerpo hoy": la silueta al centro y etiquetas que señalan partes del cuerpo.
// etiquetas: [{ k: 'mente'|'hombro'|'corazon'|'abdomen'|'cadera', titulo, valor, attr }]
const ALTO = 280, ESC = ALTO / 260, BW = Math.round(200 * ESC);
const ANCLAS = {
  mente: { p: [100, 44], a: [160, 18], lado: 'der' },
  hombro: { p: [60, 114], a: [38, 96], lado: 'izq' },
  corazon: { p: [118, 148], a: [168, 146], lado: 'der' },
  abdomen: { p: [100, 208], a: [42, 208], lado: 'izq' },
  cadera: { p: [138, 238], a: [168, 250], lado: 'der' },
};
export function cuerpo(etiquetas, titulo = 'TU CUERPO HOY') {
  const xs = etiquetas.map(e => ({ ...e, ...ANCLAS[e.k] }));
  const lineas = xs.map(({ p, a }) => { const x = p[0] * ESC, y = p[1] * ESC; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} L${a[0]} ${a[1] + 16}" stroke="rgba(255,255,255,0.35)" stroke-width="1" fill="none"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#E3C27E"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="#E3C27E" opacity="0.25"/>`; }).join('');
  const pills = xs.map(({ a, lado, titulo: t, valor, attr }) => `<a ${attr || ''} style="position: absolute; top: ${a[1]}px; ${lado === 'der' ? `left: ${a[0]}px` : `right: ${BW - a[0]}px`}; width: 112px; box-sizing: border-box; padding: 7px 11px; border-radius: 14px; background: rgba(30,30,24,0.55); border: 1px solid rgba(255,255,255,0.14); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); color: #F2F2EE; text-align: ${lado === 'der' ? 'left' : 'right'}; cursor: pointer">
      <div style="font-size: 10px; letter-spacing: 0.04em; color: rgba(255,255,255,0.55)">${t}</div>
      <div style="margin-top: 1px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${valor}</div></a>`).join('');
  return `<section class="cuerpo-card" style="margin-top: 18px; position: relative; isolation: isolate; overflow: hidden; height: ${ALTO + 70}px; border-radius: 30px; background: radial-gradient(120% 80% at 50% 0%, rgba(140,154,85,0.22), rgba(255,255,255,0.03) 60%), rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.1); box-shadow: inset 0 1px 0 rgba(255,255,255,0.1)">
    <div style="position: absolute; left: 20px; top: 18px; font-family: 'Geist Mono', monospace; font-size: 10px; letter-spacing: 0.08em; color: rgba(255,255,255,0.65)">${titulo}</div>
    <div style="position: absolute; left: 50%; top: 48px; width: ${BW}px; height: ${ALTO}px; margin-left: -${BW / 2}px">
      ${silueta({ alto: ALTO, fuerza: 0.85 })}
      <svg aria-hidden="true" width="${BW}" height="${ALTO}" style="position: absolute; inset: 0; overflow: visible">${lineas}</svg>
      ${pills}
    </div>
  </section>`;
}
