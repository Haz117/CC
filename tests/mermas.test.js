import { test } from 'node:test'
import assert from 'node:assert/strict'
import { juntarMermas, marcarDeshechas } from '../src/utils/mermas.js'

test('las mermas suman también lo caducado y lo dañado, igual que en la caja', () => {
  const r = juntarMermas(
    { filas: [{ id: 'm', fecha: '2026-12-20T10:00:00+00:00', motivo: 'Derrame', cantidad: 1, costo_centavos: 250 }], total: 1, truncado: false },
    { filas: [
      { id: 'a', fecha: '2026-12-22T10:00:00+00:00', motivo: 'CADUCIDAD', cantidad: -8, costo_centavos: -96000 },
      { id: 'b', fecha: '2026-12-19T10:00:00+00:00', motivo: 'DANO', cantidad: -3, costo_centavos: -45000 },
    ], total: 2, truncado: false },
  )
  assert.equal(r.filas.reduce((s, m) => s + m.costo_centavos, 0), 141250)
  assert.deepEqual(r.filas.map(m => m.motivo), ['Caducidad', 'Derrame', 'Producto dañado'])
  assert.equal(r.filas[0].cantidad, 8)
  assert.equal(r.total, 3)
  assert.equal(r.truncado, false)
})

test('lo que faltó al contar cuenta como pérdida, menos lo que apareció después', () => {
  const ajuste = (id, producto_id, motivo, costo_centavos, sucursal_id = 's1') =>
    ({ id, producto_id, sucursal_id, motivo, cantidad: Math.sign(costo_centavos), costo_centavos, fecha: '2026-12-20T10:00:00+00:00' })
  const suma = (filas) => juntarMermas({ filas: [], total: 0 }, { filas, total: filas.length }).filas.reduce((s, m) => s + m.costo_centavos, 0)
  assert.equal(suma([ajuste('a', 'p', 'FALTANTE', -500), ajuste('b', 'p', 'SOBRANTE', 200)]), 300)
  // Apareció todo (o más): no se perdió nada. Lo de otra sucursal no lo compensa.
  assert.equal(suma([ajuste('a', 'p', 'FALTANTE', -500), ajuste('b', 'p', 'SOBRANTE', 900)]), 0)
  assert.equal(suma([ajuste('a', 'p', 'FALTANTE', -500), ajuste('b', 'p', 'SOBRANTE', 900, 's2')]), 500)
})

test('también cuenta lo perdido en el camino y lo que la sucursal regresó dañado', () => {
  const vacio = { filas: [], total: 0 }
  const r = juntarMermas(vacio, vacio,
    { filas: [{ id: 'c', folio: 'ACL-1', fecha: '2026-12-21T10:00:00+00:00', cantidad: 2, detalle: { productos: { nombre: 'Queso' }, lotes: { costo_unitario_centavos: 700 }, recepcion: { sucursal_id: 's1' } } }], total: 1 },
    { filas: [{ id: 'd', cantidad: 1, costo_centavos: 300, estado_producto: 'CADUCADO', productos: { nombre: 'Crema' }, devolucion: { folio: 'DEV-1', fecha: '2026-12-22T10:00:00+00:00', sucursal_id: 's2' } }], total: 1 })
  assert.deepEqual(r.filas.map(m => [m.id, m.folio, m.motivo, m.sucursal_id, m.costo_centavos]),
    [['d', 'DEV-1', 'Caducidad', 's2', 300], ['c', 'ACL-1', 'Se perdió en el camino', 's1', 1400]])
})

test('un ajuste deshecho en la caja no sale, y el que se hizo bien sí', () => {
  const a = (id, cantidad, costo_centavos, fecha) => ({ id, cantidad, costo_centavos, fecha, motivo: 'DANO', sucursal_id: 's', producto_id: 'p' })
  const filas = [a('1', -50, -5000, '2027-01-01T10:00:00Z'), a('2', 50, 5000, '2027-01-01T10:00:00Z'), a('3', -5, -500, '2027-01-01T10:02:00Z')]
  const r = juntarMermas({ filas: [], total: 0 }, { filas, total: 3 })
  assert.deepEqual(r.filas.map(m => [m.id, m.costo_centavos]), [['3', 500]])
})

test('la merma que el chofer apuntó por error y se deshizo en la caja no cuenta', () => {
  const m = (id, cantidad, fecha) => ({ id, cantidad, costo_centavos: cantidad * 100, fecha, motivo: 'Se aplastó', sucursal_id: 'ruta', producto_id: 'p' })
  const mermas = [m('1', 5, '2027-01-01T10:00:00+00:00'), m('2', 0.5, '2027-01-01T11:00:00+00:00')]
  const ajustes = [{ id: 'x', motivo: 'DANO', cantidad: 5, costo_centavos: 500, fecha: '2027-01-01T10:00:00Z', sucursal_id: 'ruta', producto_id: 'p' }]
  const r = juntarMermas({ filas: mermas, total: 2 }, { filas: ajustes, total: 1 })
  assert.deepEqual(r.filas.map(f => [f.id, f.costo_centavos]), [['2', 50]])
  assert.deepEqual(marcarDeshechas(mermas, ajustes).map(f => f.deshecha), [true, false])
})
