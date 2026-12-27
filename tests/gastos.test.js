import test from 'node:test'
import assert from 'node:assert/strict'
import { resumenGastos, nominaPorPersona } from '../src/lib/calculos.js'

const gastos = [
  { sucursal_id: 'a', categoria: 'RENTA', tipo: 'FIJO', monto_centavos: 5000 },
  { sucursal_id: 'b', categoria: 'TRANSPORTE', tipo: 'VARIABLE', monto_centavos: 1000 },
]
const nomina = [
  { usuario_id: 'u', sucursal_id: 'a', salario_centavos: 2000, comida_centavos: 300, usuarios: { nombre_completo: 'Ana' } },
  { usuario_id: 'u', sucursal_id: 'a', salario_centavos: 2000, comida_centavos: 0, usuarios: { nombre_completo: 'Ana' } },
]

test('el total junta gastos y sueldos con comida, y las partes suman el total', () => {
  const r = resumenGastos(gastos, nomina)
  assert.deepEqual([r.gastos, r.fijos, r.sueldos, r.total, r.personas], [6000, 5000, 4300, 10300, 1])
  assert.deepEqual(r.sucursales, [{ id: 'a', centavos: 9300 }, { id: 'b', centavos: 1000 }])
  assert.equal(r.categorias.reduce((s, c) => s + c.centavos, 0), r.total)
  assert.equal(r.categorias[0].nombre, 'Renta')
})

test('sin datos todo queda en cero', () => {
  assert.equal(resumenGastos().total, 0)
  assert.deepEqual(nominaPorPersona(), [])
})

test('la nómina junta las semanas de cada quien, separada por sucursal', () => {
  const [ana, otra] = nominaPorPersona([...nomina, { ...nomina[0], sucursal_id: 'b' }])
  assert.deepEqual([ana.semanas, ana.salario, ana.comida], [2, 4000, 300])
  assert.equal(otra.sucursal_id, 'b')
})
