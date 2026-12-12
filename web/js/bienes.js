// Bienes: inmuebles, vehículos y otras cosas de valor. Suman al patrimonio.
import * as db from './db.js';
import * as F from './finanzas.js';
import * as C from './creditos.js';
import { hoy } from './util.js';

// [clave, nombre, ícono]
export const TIPOS = [
  ['inmueble', 'Apartamento o casa', 'hogar'],
  ['lote', 'Lote o finca', 'flag'],
  ['local', 'Local u oficina', 'banco'],
  ['vehiculo', 'Carro', 'transporte'],
  ['moto', 'Moto', 'transporte'],
  ['negocio', 'Negocio o participación', 'invest'],
  ['otro', 'Otro', 'otros'],
];
export const nombreTipo = b => (TIPOS.find(t => t[0] === b.tipo) || [, 'Otro'])[1];
export const iconoTipo = b => (TIPOS.find(t => t[0] === b.tipo) || [, , 'otros'])[2];

export const bienes = () => db.select('bienes', { order: ['creado_en', 'asc'] }).catch(() => []);
export const guardarBien = b => { const { id, ...r } = b; r.actualizado_en = hoy(); return id ? db.update('bienes', id, r) : db.insert('bienes', r); };
export const borrarBien = id => db.remove('bienes', id);

// Cuánto es tuyo de un bien: su valor menos lo que falta del crédito con que lo compraste.
export function participacion(b, creditos, pagos) {
  const cr = b.credito_id ? creditos.find(c => c.id === b.credito_id && !c.cerrado) : null;
  const valor = Number(b.valor_actual) || 0;
  const deuda = cr ? C.saldo(cr, pagos) : 0;
  const tuyo = Math.max(0, valor - deuda);
  return { credito: cr, valor, deuda, tuyo, pct: valor ? tuyo / valor : 0 };
}

export function total(lista, t) {
  return lista.reduce((s, b) => s + (Number(b.valor_actual) || 0) * F.tasaDe(t, b.moneda), 0);
}
