import { test } from 'node:test'
import assert from 'node:assert/strict'
import { explicarEnvio } from '../src/lib/calculos.js'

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
