import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renglonesDeExcel, resumenVentas, diferenciasPorCajero } from '../src/lib/calculos.js'

test('el Excel de Ventas suma lo mismo que la pantalla', () => {
  const venta = (id, total_centavos, estado = 'COMPLETADA', devuelto = 0) =>
    ({ id, folio: id, fecha: '2026-12-31T12:00:00', total_centavos, estado, devuelto, sucursal: 'Centro', cajeroNombre: 'Ana', metodo: 'Efectivo' })
  const ventas = [venta('a', 10050), venta('b', 20000, 'COMPLETADA', 5000), venta('c', 99900, 'CANCELADA')]
  const devoluciones = [
    { venta_id: 'b', reembolso_centavos: 5000, folio: 'D1', fecha: '2026-12-31T13:00:00', sucursal_id: 's' },
    { venta_id: 'de-ayer', reembolso_centavos: 1500, folio: 'D2', fecha: '2026-12-31T14:00:00', sucursal_id: 's' },
  ]
  const r = renglonesDeExcel(ventas, devoluciones, e => e, () => 'Centro')
  const suma = (c) => r.reduce((s, x) => s + Math.round(Number(x[c]) * 100), 0)
  assert.equal(r.length, 4)
  assert.equal(suma('total') - suma('devuelto'), resumenVentas(ventas, devoluciones).vendido)
  assert.equal(suma('cancelado'), 99900)
  assert.equal(r[3].estado, 'Devolución de otro día')
})

test('dos cajeros con el mismo nombre no se juntan', () => {
  const corte = (usuario_id, diferencia_centavos) => ({ usuario_id, diferencia_centavos, cajero: { nombre_completo: 'Juan Pérez' } })
  const r = diferenciasPorCajero([corte('1', -500), corte('2', 300)], undefined, c => c.usuario_id)
  assert.deepEqual(r.map(x => x.neta), [-500, 300])
})
