import { test } from 'node:test'
import assert from 'node:assert/strict'
import { explicarEnvio, reintentarEnvios } from '../src/lib/calculos.js'

test('los errores conocidos de los teléfonos se explican con qué hacer', () => {
  const x = explicarEnvio('No existe el producto 6f1c… (renglón 2)')
  assert.equal(x.conocido, true)
  assert.match(x.que, /producto que la nube no conoce/)
  assert.match(x.hacer, /Reintentar/)
  assert.match(explicarEnvio('La venta RORI-1-000012 todavía no llega').hacer, /solo/)
  assert.match(explicarEnvio('No existe el vehículo 12').hacer, /Vehículos/)
  assert.match(explicarEnvio('Falta "folio"').que, /incompleto/)
})

test('un error desconocido se muestra tal cual', () => {
  const x = explicarEnvio('algo raro')
  assert.equal(x.conocido, false)
  assert.equal(x.que, 'algo raro')
  assert.equal(explicarEnvio(null).que, 'No se pudo registrar.')
})

const enFila = Array.from({ length: 5 }, (_, i) => ({ id: `e${i}`, creado_en: new Date(Date.UTC(2026, 11, 30, 12 - i)).toISOString() }))

test('reintentar todos va del más viejo al más nuevo y cuenta los que siguen con error', async () => {
  const pedidos = []
  const r = await reintentarEnvios(enFila, async id => { pedidos.push(id); return { estado: id === 'e2' ? 'ERROR' : 'PROCESADO' } })
  assert.deepEqual(pedidos, ['e4', 'e3', 'e2', 'e1', 'e0'])
  assert.deepEqual(r, { pasaron: 4, siguen: 1, sinIntentar: 0, error: null })
})

test('si se va el internet a la mitad se detiene y dice cuántos faltaron', async () => {
  let n = 0
  const r = await reintentarEnvios(enFila, async () => { if (++n === 3) throw new Error('Sin conexión'); return { estado: 'PROCESADO' } })
  assert.equal(n, 3)
  assert.deepEqual([r.pasaron, r.siguen, r.sinIntentar], [2, 0, 3])
})
