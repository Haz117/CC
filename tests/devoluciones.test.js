// Las cifras de venta deben ser las mismas que da la caja: sin canceladas y sin lo devuelto.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resumenVentas, ventasPorDia, ventasPorHora, ventasPorSucursal, devueltoPorVenta, resumenCompras, armarInventario, NIVEL } from '../src/lib/calculos.js'

const en = (dia, hora) => new Date(2026, 11, dia, hora).toISOString()
const ventas = [
  { id: 'a', fecha: en(20, 9), total_centavos: 10000, estado: 'COMPLETADA', sucursal_id: 's1' },
  { id: 'b', fecha: en(21, 10), total_centavos: 5000, estado: 'COMPLETADA', sucursal_id: 's2' },
  { id: 'c', fecha: en(21, 11), total_centavos: 9900, estado: 'CANCELADA', sucursal_id: 's1' },
]
// La venta «a» es del 20 y se devolvió el 21
const devoluciones = [{ venta_id: 'a', fecha: en(21, 12), sucursal_id: 's1', reembolso_centavos: 3000 }]

test('lo vendido resta las devoluciones y los tickets no cambian', () => {
  const r = resumenVentas(ventas, devoluciones)
  assert.deepEqual([r.bruto, r.devuelto, r.vendido, r.completadas, r.ticketPromedio], [15000, 3000, 12000, 2, 6000])
  assert.equal(resumenVentas(ventas).vendido, 15000)
})

test('la devolución se resta el día y la hora en que se hizo, no los de la venta', () => {
  assert.deepEqual(ventasPorDia(ventas, '2026-12-20', '2026-12-21', devoluciones).map(d => d.centavos), [10000, 2000])
  assert.equal(ventasPorHora(ventas.slice(1), devoluciones).find(h => h.hora === 12).centavos, -3000)
})

test('por sucursal: se resta en la que devolvió, aunque ese periodo no haya vendido', () => {
  const m = ventasPorSucursal([ventas[1]], devoluciones)
  assert.equal(m.get('s1').centavos, -3000)
  assert.equal(m.get('s2').centavos, 5000)
  assert.equal(devueltoPorVenta(devoluciones).get('a'), 3000)
})

test('con máximo en cero la sucursal no maneja el producto: no avisa que falta', () => {
  const [p] = armarInventario({ productos: [{ id: 'p' }], existencias: [{ producto_id: 'p', sucursal_id: 's1', existencia: 0 }], limites: [{ producto_id: 'p', sucursal_id: 's1', minimo: 0, maximo: 0 }] })
  assert.equal(p.nivel, NIVEL.SIN)
})

test('compras: total y proveedores de mayor a menor', () => {
  const c = (id, prov, total) => ({ id, proveedor_id: prov, proveedores: { nombre: prov }, total_centavos: total })
  const r = resumenCompras([c(1, 'x', 100), c(2, 'y', 500), c(3, 'x', 200)])
  assert.equal(r.total, 800)
  assert.deepEqual(r.proveedores.map(p => [p.nombre, p.centavos, p.compras]), [['y', 500, 1], ['x', 300, 2]])
})
