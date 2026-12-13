// Animación del contenido de las tarjetas al llegar a una pantalla:
// los números cuentan desde cero, las barras crecen y las gráficas, anillos y medidores se dibujan.
// Cada cosa se anima cuando aparece en pantalla (también al bajar con el scroll), una sola vez.

const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const suave = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const NUM = /^(.{0,5}?)(\d{1,3}(?:\.\d{3})+|\d+)(.{0,6})$/;
const PREFIJO = /^[−\-+]?\s?(US\$|€|\$)?\s?$/;
const SUFIJO = /^\s?(%|kg|kcal|d|h|min|x|km|°)?\s?(›)?$/;
const puntos = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function numeros(raiz) {
  const out = [];
  for (const el of raiz.querySelectorAll('div, span, b, strong, h1, h2, h3, p, a')) {
    if (el.childElementCount || el.closest('[data-sin-conteo], .nav, .side, button[data-periodo]')) continue;
    if (!el.getClientRects().length || el.closest('[hidden], details:not([open])')) continue; // oculto: no se anima
    const txt = el.textContent.trim();
    const m = txt.match(NUM);
    if (!m || !PREFIJO.test(m[1]) || !SUFIJO.test(m[3])) continue;
    const conPuntos = m[2].includes('.'), v = Number(m[2].replace(/\./g, ''));
    if (!v || (!conPuntos && !m[1] && !m[3] && v >= 1900 && v <= 2100)) continue; // años
    if (parseFloat(getComputedStyle(el).fontSize) < 17) continue;
    const pinta = n => { el.textContent = m[1] + (conPuntos ? puntos(n) : n) + m[3]; };
    pinta(0);
    out.push({ el, lanzar: () => {
      const t0 = performance.now(), dur = v > 999 ? 1300 : 1000;
      const paso = ahora => { const t = Math.min(1, (ahora - t0) / dur); pinta(Math.round(v * suave(t))); if (t < 1 && el.isConnected) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    } });
  }
  return out;
}

function barras(raiz) {
  const out = [];
  for (const el of raiz.querySelectorAll('[style*="width"], [style*="height"]')) {
    if (el.closest('.nav, .side, .plastico')) continue;
    const ancho = el.style.width.endsWith('%'), alto = el.style.height.endsWith('%');
    const p = el.parentElement;
    let eje = null;
    if (ancho && el.offsetHeight >= 2 && el.offsetHeight <= 16 && p && p.offsetHeight <= 16 && parseFloat(el.style.width) > 0) eje = 'X';
    else if (alto && el.offsetWidth <= 90 && p && p.offsetHeight >= 30 && parseFloat(el.style.height) > 0 && el.offsetHeight > 0) eje = 'Y';
    if (!eje) continue;
    const tr = el.style.transition, orig = el.style.transform;
    el.style.transformOrigin = eje === 'X' ? 'left center' : 'center bottom';
    el.style.transition = 'none';
    el.style.transform = `scale${eje}(0)`;
    out.push({ el, lanzar: () => {
      el.style.transition = 'transform 1s cubic-bezier(.2,.8,.2,1)';
      el.style.transform = orig || `scale${eje}(1)`;
      setTimeout(() => { el.style.transition = tr; }, 1100);
    } });
  }
  return out;
}

function graficas(raiz) {
  const out = [];
  for (const svg of raiz.querySelectorAll('svg')) {
    if (svg.closest('.nav, .side, button, .plastico')) continue;
    const r = svg.getBoundingClientRect();
    if (r.width < 50 || r.height < 40) continue; // íconos
    if (r.width > 1.5 * r.height) {
      // Gráficas anchas (líneas, ondas): se dibujan de izquierda a derecha
      svg.style.clipPath = 'inset(-30px 100% -30px -30px)';
      out.push({ el: svg, lanzar: () => {
        svg.style.transition = 'clip-path 1.4s cubic-bezier(.45,.05,.25,1)';
        svg.style.clipPath = 'inset(-30px -30px -30px -30px)';
        setTimeout(() => { svg.style.clipPath = ''; svg.style.transition = ''; }, 1500);
      } });
      continue;
    }
    // Anillos, donas y medidores: el trazo se dibuja
    const trazos = [];
    for (const f of svg.querySelectorAll('circle, path, line, polyline')) {
      const stroke = f.getAttribute('stroke') || '';
      if (!stroke || stroke === 'none' || /rgba\(255, ?255, ?255/.test(stroke)) continue;
      const dash = f.getAttribute('stroke-dasharray');
      const tr = f.style.transition;
      f.style.transition = 'none';
      if (dash && dash !== '0') {
        f.style.strokeDasharray = `0 ${dash.split(/[ ,]+/).pop()}`;
        trazos.push(() => { f.style.transition = 'stroke-dasharray 1.3s cubic-bezier(.3,.8,.25,1)'; f.style.strokeDasharray = dash.split(/[ ,]+/).join(' '); setTimeout(() => { f.style.transition = tr; f.style.strokeDasharray = ''; }, 1400); });
      } else {
        f.setAttribute('pathLength', '1');
        f.style.strokeDasharray = '1 1'; f.style.strokeDashoffset = '1';
        trazos.push(() => { f.style.transition = 'stroke-dashoffset 1.3s cubic-bezier(.3,.8,.25,1)'; f.style.strokeDashoffset = '0'; setTimeout(() => { f.style.transition = tr; f.style.strokeDasharray = ''; f.style.strokeDashoffset = ''; f.removeAttribute('pathLength'); }, 1400); });
      }
    }
    if (trazos.length) out.push({ el: svg, lanzar: () => { svg.getBoundingClientRect(); trazos.forEach((t, i) => setTimeout(t, i * 70)); } });
  }
  return out;
}

export function animarContenido(raiz, demora = 0) {
  if (reducir() || !('IntersectionObserver' in window)) return;
  const cosas = [...graficas(raiz), ...barras(raiz), ...numeros(raiz)];
  if (!cosas.length) return;
  const porEl = new Map(cosas.map(c => [c.el, c]));
  let cola = 0, reinicio;
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const c = porEl.get(e.target);
      // Las que aparecen juntas salen una tras otra
      setTimeout(c.lanzar, Math.min(cola++ * 45, 450));
      clearTimeout(reinicio); reinicio = setTimeout(() => { cola = 0; }, 120);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  setTimeout(() => cosas.forEach(c => io.observe(c.el)), demora);
}
