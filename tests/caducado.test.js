import { test } from 'node:test'
import assert from 'node:assert/strict'
import { armarInventario, NIVEL } from '../src/lib/calculos.js'

test('lo caducado no cuenta como que hay: la tienda sale baja aunque el estante se vea lleno', () => {
  const [p] = armarInventario({
    productos: [{ id: 'q' }],
    existencias: [{ producto_id: 'q', sucursal_id: 'a', existencia: 10 }, { producto_id: 'q', sucursal_id: 'b', existencia: 6 }],
    limites: [{ producto_id: 'q', sucursal_id: 'a', minimo: 5, maximo: 20 }],
    caducado: [{ producto_id: 'q', sucursal_id: 'a', existencia: 8.5 }],
  })
  assert.equal(p.porSucursal[0].existencia, 1.5)
  assert.equal(p.porSucursal[0].nivel, NIVEL.CRITICO)
  assert.equal(p.existencia, 7.5)
  assert.equal(p.caducado, 8.5)
})
