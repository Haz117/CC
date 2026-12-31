import { test } from 'node:test'
import assert from 'node:assert/strict'
import { traerTodo, SIN_TOPE } from '../src/api/fuente.js'
import { armarInventario } from '../src/lib/calculos.js'

// Una nube con `total` renglones, que como la de verdad regresa a lo más 1,000 por petición.
const nube = (fila, total) => () => ({ range: async (a, b) => ({ data: Array.from({ length: Math.min(total, b + 1, a + 1000) - a }, (_, i) => fila(a + i)), count: total }) })

test('con más de 20 mil existencias se traen todas; donde sí hay tope, se avisa', async () => {
  const crear = nube(i => ({ producto_id: Math.floor(i / 30), sucursal_id: i % 30, existencia: 1 }), 45_000)
  const todas = await traerTodo(crear, SIN_TOPE)
  assert.equal(todas.filas.length, 45_000)
  assert.equal(todas.truncado, false)
  const cortadas = await traerTodo(crear)
  assert.equal(cortadas.filas.length, 20_000)
  assert.equal(cortadas.truncado, true)
})

test('con 30 tiendas y 1,500 productos el inventario se arma sin hacer esperar y el último no sale en cero', () => {
  const productos = Array.from({ length: 1500 }, (_, id) => ({ id, nombre: `Producto ${id}`, unidad: 'PZA', categorias: { nombre: 'Quesos' } }))
  const existencias = [], limites = []
  for (const p of productos) for (let s = 0; s < 30; s++) {
    existencias.push({ producto_id: p.id, sucursal_id: s, existencia: 2 })
    limites.push({ producto_id: p.id, sucursal_id: s, minimo: 1, maximo: 9 })
  }
  const inicio = performance.now()
  const armado = armarInventario({ productos, existencias, limites, ordenes: [] })
  const tardo = performance.now() - inicio
  assert.equal(armado.find(p => p.id === 1499).existencia, 60)
  assert.ok(tardo < 1500, `tardó ${Math.round(tardo)} ms`)
  console.log('armar', Math.round(tardo), 'ms')
})
