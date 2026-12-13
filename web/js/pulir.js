// Detalle de estilo: en los números grandes, el "%" o el "/12" van pequeños y suaves al lado del número.
const vistos = new WeakSet();
function revisar(el) {
  if (vistos.has(el)) return;
  vistos.add(el);
  if (el.closest('svg')) return;
  for (const n of [...el.childNodes]) {
    if (n.nodeType !== 3) continue;
    const m = /^(\s*[\d.,]+\s*)(%|\/\s?\d+)(\s*)$/.exec(n.textContent);
    if (!m) continue;
    if (parseFloat(getComputedStyle(el).fontSize) < 30) return;
    const caja = document.createElement('span'), s = document.createElement('span');
    s.className = 'unidad'; s.textContent = m[2]; vistos.add(s); vistos.add(caja);
    caja.style.whiteSpace = 'nowrap'; caja.append(m[1].trim(), s);
    n.replaceWith(caja);
  }
}
let pendiente = false;
const pasar = () => { pendiente = false; for (const el of document.querySelectorAll('#app *')) revisar(el); };
export function activarPulir() {
  new MutationObserver(() => { if (!pendiente) { pendiente = true; requestAnimationFrame(pasar); } }).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
}
