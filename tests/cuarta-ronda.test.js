import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aErrorDatos, siExiste, filas, ErrorDatos } from '../src/api/fuente.js'
import { armarInventario, faltaEn } from '../src/lib/calculos.js'
import { motivoDeMerma } from '../src/utils/mermas.js'
import { problemaDeContrasena } from '../src/utils/validar.js'

test('la nube caída no se toma como «nada pendiente»', async () => {
  await assert.rejects(siExiste(filas(Promise.resolve({ data: null, error: { message: 'Failed to fetch' } }))), { codigo: 'RED' })
  await assert.rejects(siExiste(filas(Promise.resolve({ data: null, error: { message: '' }, status: 502 }))), { codigo: 'RED' })
  assert.equal(await siExiste(filas(Promise.resolve({ data: null, error: { code: 'PGRST205', message: 'x' } }))), null, 'la tabla que todavía no existe sí se perdona')
  assert.deepEqual(await siExiste(filas(Promise.resolve({ data: [1], error: null }))), [1])
  assert.ok(aErrorDatos({ message: 'algo' }, 500) instanceof ErrorDatos)
})

test('el Excel de todas las sucursales dice en cuál falta', () => {
  const [p] = armarInventario({
    productos: [{ id: 'm', nombre: 'Mantequilla' }],
    existencias: [{ producto_id: 'm', sucursal_id: 'a', existencia: 570 }, { producto_id: 'm', sucursal_id: 'b', existencia: 2 }],
    limites: [{ producto_id: 'm', sucursal_id: 'a', minimo: 10, maximo: 600 }, { producto_id: 'm', sucursal_id: 'b', minimo: 40, maximo: 80 }],
  })
  assert.equal(faltaEn(p, id => ({ a: 'Almacén', b: 'Norte' })[id]), 'Norte')
})

test('la merma de cada venta es un solo motivo en el reporte', () => {
  assert.equal(motivoDeMerma('Merma de Queso (20 g) al vender en CEN-1'), 'Merma al vender')
  assert.equal(motivoDeMerma('Se cayó'), 'Se cayó')
  assert.equal(motivoDeMerma(null), 'Sin motivo')
})

test('la contraseña de una persona nueva sigue las reglas de la caja', () => {
  for (const facil of ['123456', '654321', '111111', 'marisol', 'corta', 'ñ'.repeat(40)]) assert.ok(problemaDeContrasena(facil, 'Marisol', 6), facil)
  assert.equal(problemaDeContrasena('queso7', 'marisol', 6), null)
  assert.ok(problemaDeContrasena('queso7', 'jefa', 8))
})
