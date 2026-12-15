// Acceso a datos. Con Supabase configurado usa la base real; si no, un "modo de prueba"
// que guarda todo en este navegador (localStorage) con datos de ejemplo.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { seedDemo } from './demo.js';

const params = new URLSearchParams(location.search);
export const DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY || params.has('demo');

// Llegó desde el correo de "olvidé mi contraseña": hay que pedir una nueva.
export const estado = { recuperando: !DEMO && location.hash.includes('type=recovery') };

let sb = null;
if (!DEMO) {
  const { createClient } = await import('./vendor/supabase.js');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') estado.recuperando = true; });
}

// ---------- modo de prueba ----------
const KEY = 'boaz-demo-v12';
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!s) { s = seedDemo(); save(s); }
  return s;
}
function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
export function resetDemo() { localStorage.removeItem(KEY); }

function match(row, [col, op, val]) {
  const v = row[col] ?? null;
  switch (op) {
    case 'eq': return v === val;
    case 'neq': return v !== val;
    case 'lt': return v !== null && v < val;
    case 'lte': return v !== null && v <= val;
    case 'gt': return v !== null && v > val;
    case 'gte': return v !== null && v >= val;
    case 'is': return v === val;           // null / true / false
    case 'not.is': return v !== val;
    case 'in': return val.includes(v);
    default: throw new Error('op ' + op);
  }
}

// ---------- API común ----------
// where: [[columna, op, valor], ...]   order: [columna, 'asc'|'desc']
export async function select(table, { where = [], order, limit } = {}) {
  if (DEMO) {
    const s = load();
    let rows = (s[table] || []).filter(r => where.every(w => match(r, w)));
    if (order) {
      const [c, dir] = order; const k = dir === 'desc' ? -1 : 1;
      rows.sort((a, b) => ((a[c] ?? '') > (b[c] ?? '') ? 1 : (a[c] ?? '') < (b[c] ?? '') ? -1 : 0) * k);
    }
    return structuredClone(limit ? rows.slice(0, limit) : rows);
  }
  // Lo que ya se trajo se muestra al instante y se vuelve a pedir por detrás
  const key = table + '|' + JSON.stringify([where, order || null, limit || null]);
  const c = memo.get(key);
  if (c) {
    if (Date.now() - c.t > 8000 && !enVuelo.has(key)) {
      const antes = JSON.stringify(c.d);
      pedir(key, table, { where, order, limit }).then(d => { if (JSON.stringify(d) !== antes) avisarCambio(); }).catch(() => {});
    }
    return structuredClone(c.d);
  }
  return structuredClone(await pedir(key, table, { where, order, limit }));
}

// ---------- memoria de lecturas ----------
// Guarda en este dispositivo lo último que se trajo de cada consulta, para abrir las pantallas al instante.
// Se borra al cerrar sesión. Si algo cambió (por ejemplo, desde otro dispositivo), la pantalla se actualiza sola.
const MEMO_K = 'boaz-memoria-v1';
let memo = new Map(), memoDe = null, tGuardar = 0, tAviso = 0;
const enVuelo = new Map(), version = {};
function memoCargar(uid) {
  if (memoDe === uid) return;
  memoDe = uid; memo = new Map();
  try { const x = JSON.parse(localStorage.getItem(MEMO_K)); if (x?.u === uid) memo = new Map(x.e.map(([k, d]) => [k, { d, t: 0 }])); } catch {}
}
function memoGuardar() {
  clearTimeout(tGuardar);
  tGuardar = setTimeout(() => {
    try { localStorage.setItem(MEMO_K, JSON.stringify({ u: memoDe, e: [...memo].map(([k, v]) => [k, v.d]) })); }
    catch { try { localStorage.removeItem(MEMO_K); } catch {} }
  }, 500);
}
export function olvidarMemoria() { memo = new Map(); memoDe = null; enVuelo.clear(); try { localStorage.removeItem(MEMO_K); } catch {} }
// Después de guardar, borrar o editar en una tabla, lo de esa tabla se vuelve a pedir
function tocar(table) {
  version[table] = (version[table] || 0) + 1;
  for (const k of [...memo.keys()]) if (k.startsWith(table + '|')) memo.delete(k);
  for (const k of [...enVuelo.keys()]) if (k.startsWith(table + '|')) enVuelo.delete(k);
  memoGuardar();
}
function avisarCambio() { clearTimeout(tAviso); tAviso = setTimeout(() => window.dispatchEvent(new Event('boaz-datos')), 300); }
function pedir(key, table, { where, order, limit }) {
  if (enVuelo.has(key)) return enVuelo.get(key);
  const v = version[table] || 0;
  let q = sb.from(table).select('*');
  for (const [c, op, val] of where) {
    if (op === 'not.is') q = q.not(c, 'is', val);
    else q = q[op](c, val);
  }
  if (order) q = q.order(order[0], { ascending: order[1] !== 'desc', nullsFirst: false });
  if (limit) q = q.limit(limit);
  const p = Promise.resolve(q).then(({ data, error }) => {
    if (error) throw error;
    // Si mientras tanto se guardó algo en esa tabla, esta respuesta ya está vieja: no se guarda
    if ((version[table] || 0) === v) { memo.set(key, { d: data, t: Date.now() }); memoGuardar(); }
    return data;
  }).finally(() => { if (enVuelo.get(key) === p) enVuelo.delete(key); });
  enVuelo.set(key, p);
  return p;
}

export async function insert(table, row) {
  if (DEMO) {
    const s = load();
    const r = { id: uid(), creado_en: new Date().toISOString(), ...row };
    if (table === 'movimientos') r.monto_cop = r.monto * (r.tasa ?? 1);
    (s[table] ||= []).push(r); save(s);
    return structuredClone(r);
  }
  const { data, error } = await sb.from(table).insert(row).select().single();
  tocar(table);
  if (error) throw error;
  return data;
}

// Inserta y no hace nada si ya existe (para tablas con llave compuesta, como tasas).
export async function insertIgnore(table, row, onConflict) {
  if (DEMO) {
    const s = load(); const keys = onConflict.split(',');
    const t = (s[table] ||= []);
    if (!t.some(r => keys.every(k => r[k] === row[k]))) { t.push({ ...row }); save(s); }
    return;
  }
  const { error } = await sb.from(table).upsert(row, { onConflict, ignoreDuplicates: true });
  tocar(table);
  if (error) throw error;
}

// Guarda o reemplaza según la llave (para tablas sin id, como palabra_anio).
export async function upsert(table, row, onConflict) {
  if (DEMO) {
    const s = load(); const keys = onConflict.split(',');
    const t = (s[table] ||= []);
    const r = t.find(x => keys.every(k => x[k] === row[k]));
    if (r) Object.assign(r, row); else t.push({ user_id: 'demo', ...row });
    save(s); return;
  }
  const { error } = await sb.from(table).upsert(row, { onConflict });
  tocar(table);
  if (error) throw error;
}

export async function update(table, id, patch) {
  if (DEMO) {
    const s = load();
    const r = (s[table] || []).find(x => x.id === id);
    if (r) Object.assign(r, patch);
    if (r && table === 'movimientos') r.monto_cop = r.monto * (r.tasa ?? 1);
    save(s);
    return structuredClone(r);
  }
  const { data, error } = await sb.from(table).update(patch).eq('id', id).select().single();
  tocar(table);
  if (error) throw error;
  return data;
}

export async function remove(table, id) {
  if (DEMO) {
    const s = load();
    s[table] = (s[table] || []).filter(x => x.id !== id);
    if (table === 'tareas') s.subtareas = (s.subtareas || []).filter(x => x.tarea_id !== id);
    save(s); return;
  }
  const { error } = await sb.from(table).delete().eq('id', id);
  tocar(table); if (table === 'tareas') tocar('subtareas');
  if (error) throw error;
}

// Pasa al día de hoy lo que no se marcó (misma lógica que la función de la base de datos).
export async function pasarPendientes(hoy) {
  if (DEMO) {
    const s = load(); let n = 0;
    for (const t of s.tareas || []) {
      if (!t.hecha && !t.eliminada_en && t.fecha && t.fecha < hoy) {
        const dias = Math.round((Date.parse(hoy) - Date.parse(t.fecha)) / 86400000);
        t.dias_arrastrada = (t.dias_arrastrada || 0) + dias; t.fecha = hoy; n++;
      }
    }
    save(s); return n;
  }
  const { data, error } = await sb.rpc('pasar_pendientes', { hoy });
  if (error) throw error;
  if (data) tocar('tareas');
  return data;
}

// ---------- sesión ----------
export async function currentUser() {
  if (DEMO) return { id: 'demo', email: 'modo de prueba' };
  const { data } = await sb.auth.getSession();
  const u = data.session?.user ?? null;
  if (u) memoCargar(u.id);
  return u;
}
export async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function cambiarClave(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw error;
  estado.recuperando = false;
}
export async function signOut() { olvidarMemoria(); if (!DEMO) await sb.auth.signOut(); }
// ---------- verificación en dos pasos (código de 6 números de una app como Contraseñas de Apple) ----------
const factorListo = async () => { const { data, error } = await sb.auth.mfa.listFactors(); if (error) throw error; return data.totp[0] || null; };
export async function dosPasos() {
  if (DEMO) return { activa: false, falta: false };
  const { data, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return { activa: data.nextLevel === 'aal2', falta: data.nextLevel === 'aal2' && data.currentLevel !== 'aal2' };
}
export async function dosPasosVerificar(code) {
  const f = await factorListo(); if (!f) return;
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code }); if (error) throw error;
}
export async function dosPasosEmpezar() {
  // Si quedó un intento a medias, se borra antes de empezar otro
  const { data } = await sb.auth.mfa.listFactors();
  for (const x of (data?.all || []).filter(x => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: x.id });
  const r = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Boaz', issuer: 'Boaz' });
  if (r.error) throw r.error;
  // El QR llega como SVG sin codificar: se codifica para que el navegador siempre lo muestre
  const svg = r.data.totp.qr_code.replace(/^data:image\/svg\+xml;[^,]*,/, '');
  const qr = svg.startsWith('<') ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : r.data.totp.qr_code;
  return { id: r.data.id, qr, secreto: r.data.totp.secret, uri: r.data.totp.uri };
}
export async function dosPasosConfirmar(factorId, code) { const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code }); if (error) throw error; }
export async function dosPasosQuitar(code) {
  const f = await factorListo(); if (!f) return;
  const v = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code }); if (v.error) throw v.error;
  const { error } = await sb.auth.mfa.unenroll({ factorId: f.id }); if (error) throw error;
  await sb.auth.refreshSession();
}
// Cierra la sesión en todos los dispositivos (invalida todas las sesiones de la cuenta)
export async function signOutTodos() { if (DEMO) return; olvidarMemoria(); const { error } = await sb.auth.signOut({ scope: 'global' }); if (error) throw error; }
export async function resetPassword(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) throw error;
}
