import test from 'node:test'
import assert from 'node:assert/strict'
import { cargasConRendimiento, resumenGasolina } from '../src/lib/calculos.js'

const carga = (id, vehiculo_id, fecha, kilometraje, litros, importe_centavos) =>
  ({ id, vehiculo_id, vehiculo: vehiculo_id, fecha, kilometraje, litros, importe_centavos })

const cargas = [
  carga('3', 'A', '2026-12-10', 1900, 50, 120000),
  carga('1', 'A', '2026-11-28', 1000, 40, 100000),
  carga('4', 'B', '2026-12-05', 500, 30, 70000),
  carga('2', 'A', '2026-12-01', 1400, 50, 110000),
]

test('cada carga rinde los kilómetros desde la anterior de ese camión, aunque sea de otro mes', () => {
  const r = cargasConRendimiento(cargas)
  assert.deepEqual(r.map(c => [c.id, c.rinde]), [['3', 10], ['4', null], ['2', 8], ['1', null]])
})

test('el resumen suma por camión y solo mide las cargas que tienen anterior', () => {
  const r = resumenGasolina(cargasConRendimiento(cargas).filter(c => c.fecha.startsWith('2026-12')))
  assert.deepEqual([r.total, r.litros], [300000, 130])
  assert.deepEqual(r.camiones.map(c => [c.id, c.centavos, c.rinde]), [['A', 230000, 9], ['B', 70000, null]])
})

test('un kilometraje que baja no inventa rendimiento, y sin cargas queda en cero', () => {
  assert.equal(cargasConRendimiento([carga('1', 'A', '2026-12-01', 900, 10, 1), carga('2', 'A', '2026-12-02', 800, 10, 1)])[0].rinde, null)
  assert.equal(resumenGasolina().total, 0)
})
