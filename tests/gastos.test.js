import test from 'node:test'
import assert from 'node:assert/strict'
import { resumenGastos, nominaPorPersona, resumenQuienGana } from '../src/lib/calculos.js'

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

test('lo pagado se cuenta por semana, y sin datos de pagos no se inventa nada', () => {
  const semanas = nomina.map((n, i) => ({ ...n, semana_inicio: `2026-12-0${i + 1}` }))
  assert.equal(nominaPorPersona(semanas)[0].porPagar, null)
  const pago = { usuario_id: 'u', sucursal_id: 'a', periodo_inicio: '2026-12-01' }
  const [ana] = nominaPorPersona(semanas, [pago])
  assert.deepEqual([ana.porPagar, ana.semanasPorPagar], [2000, 1])
  assert.equal(nominaPorPersona(semanas, [{ ...pago, sucursal_id: 'b' }])[0].porPagar, 4300) // otra sucursal es otro sueldo
  assert.equal(nominaPorPersona(semanas, [pago, { ...pago, periodo_inicio: '2026-12-02' }])[0].porPagar, 0)
  assert.equal(nominaPorPersona([{ ...semanas[0], salario_centavos: 0, comida_centavos: 0 }], [])[0].porPagar, 0)
})

test('quién gana: tienda y almacén siempre suman la ganancia', () => {
  const datos = [
    { sucursal_id: 'a', sucursal: 'A', venta_centavos: 10000, ganancia_centavos: 3000, almacen_centavos: 1000, recibido_centavos: 1500 },
    { sucursal_id: 'b', sucursal: 'B', venta_centavos: 0, ganancia_centavos: -500, almacen_centavos: -200, recibido_centavos: 0 },
  ]
  const r = resumenQuienGana(datos)
  assert.deepEqual([r.venta, r.ganancia, r.almacen, r.tienda, r.recibido], [10000, 2500, 800, 1700, 1500])
  assert.equal(resumenQuienGana(datos, 'b').tienda, -300)
  assert.equal(resumenQuienGana().ganancia, 0)
})
