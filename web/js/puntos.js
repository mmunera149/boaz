// Estilo "puntos": convierte, en todas las pantallas, lo grande en letra de puntos,
// los brillos en brillos de puntos, las barras en barras punteadas y los anillos en anillos de rayitas.
// Trabaja sobre lo que ya pintan las pantallas, así no hay que rehacer cada una.
const vistos = new WeakSet();

function textoPropio(el) {
  for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
  return false;
}

function revisar(el) {
  if (vistos.has(el)) return;
  vistos.add(el);
  if (el.closest('svg') && el.tagName !== 'svg') return;
  const cs = getComputedStyle(el);

  // 1. Números y títulos grandes → letra de puntos
  const esCampo = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA';
  if (esCampo || textoPropio(el)) {
    const fs = parseFloat(cs.fontSize);
    const largo = esCampo ? (el.value || el.placeholder || '').length : el.textContent.trim().length;
    if ((fs >= 34 && largo <= 40) || (fs >= 26 && largo <= 22) || (esCampo && fs >= 26)) {
      el.classList.add('px-dot');
      el.style.setProperty('font-size', Math.round(fs * 0.86) + 'px', 'important');
      if (!esCampo) separadores(el);
    }
  }

  // 2. Brillos difuminados → brillos hechos de puntos (y la tarjeta que los tiene gana esquinas de visor)
  const blur = /blur\((\d+)/.exec(cs.filter);
  const deFondo = el.parentElement?.classList.contains('ambient');
  if (blur && +blur[1] >= 20 && (deFondo || el.getAttribute('aria-hidden') === 'true')) {
    el.classList.add('px-halftone');
    el.style.setProperty('opacity', Math.min(1, (parseFloat(cs.opacity) || 0.5) * 1.6).toFixed(2), 'important');
    const card = el.parentElement;
    if (!deFondo && card && card.offsetWidth >= 260 && !card.closest('.nav, .side')) card.classList.add('px-hud');
  }

  // 3. Barras de progreso → segmentos
  if (el.tagName === 'DIV' && el.childElementCount <= 1) {
    const h = el.offsetHeight, w = el.offsetWidth;
    if (h >= 3 && h <= 8 && w >= 60 && parseFloat(cs.borderRadius) > 0 && /rgba\(255, 255, 255/.test(cs.backgroundColor)) el.classList.add('px-seg');
  }

  // 4. Anillos de progreso → anillos de rayitas
  if (el.tagName === 'svg' && el.getAttribute('width') >= 60) {
    const cs2 = [...el.querySelectorAll('circle')];
    if (cs2.length && cs2.length <= 3 && !el.querySelector('path, rect, line, text') && cs2.every(c => c.getAttribute('fill') !== null && +c.getAttribute('stroke-width') >= 5)) el.classList.add('px-ticks');
  }
}

// En la letra de puntos el punto de miles parece una cruz: puntos y comas van en letra normal
function separadores(el) {
  for (const n of [...el.childNodes]) {
    if (n.nodeType !== 3 || !/[.,]/.test(n.textContent)) continue;
    const f = document.createDocumentFragment();
    for (const parte of n.textContent.split(/([.,])/)) {
      if (parte === '.' || parte === ',') { const s = document.createElement('span'); s.className = 'px-sep'; s.textContent = parte; vistos.add(s); f.append(s); }
      else if (parte) f.append(parte);
    }
    n.replaceWith(f);
  }
}

let pendiente = false;
function pasar() {
  pendiente = false;
  for (const el of document.querySelectorAll('#app *, .overlay *, .sheet *, .ambient > *')) revisar(el);
}
const programar = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pasar); } };

export function activarPuntos() {
  new MutationObserver(programar).observe(document.body, { childList: true, subtree: true });
  document.fonts?.ready.then(programar);
  programar();
}
