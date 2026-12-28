import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paraRevisar, estadoCaja, sinRechazados } from '../src/lib/calculos.js'

test('sin nada pendiente la lista queda vacía', () => {
  assert.deepEqual(paraRevisar({}), [])
  assert.deepEqual(paraRevisar({ bloqueos: null, cortes: [{ diferencia_centavos: 0 }], cajas: [], envios: [] }), [])
})

test('junta bloqueos, cortes que no cuadraron, cajas con problema y envíos con error', () => {
  const ahora = '2026-12-24T12:00:00Z'
  const lista = paraRevisar({
    bloqueos: [{ id: 1 }, { id: 2 }],
    cortes: [{ diferencia_centavos: -5000 }, { diferencia_centavos: 2000 }, { diferencia_centavos: 0 }],
    cajas: [
      { activo: true, ultimo_contacto: '2026-12-24T11:50:00Z', ahora },
      { activo: true, ultimo_contacto: '2026-12-24T11:59:30Z', ahora, rechazados: 0, pendientes: 0 },
    ],
    envios: [{ id: 'x' }],
  })
  assert.deepEqual(lista.map(x => x.clave), ['bloqueos', 'cortes', 'cajas', 'envios'])
  assert.match(lista[0].texto, /^2 personas quieren/)
  assert.match(lista[1].texto, /^2 cortes no cuadraron hoy \(faltan \$50\.00\)/)
  assert.match(lista[2].texto, /^1 computadora de caja/)
  assert.equal(lista[1].path, '/cajas')
})

test('estado de una caja según su último aviso', () => {
  const ahora = '2026-12-24T12:00:00Z'
  assert.equal(estadoCaja({ activo: false }).texto, 'Dada de baja')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T11:50:00Z', ahora }).texto, 'Desconectada')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T11:59:00Z', ahora, rechazados: 2 }).texto, 'Con errores al subir')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T11:59:00Z', ahora }).texto, 'En línea')
})

test('a quien ya se le dijo que no ya no espera respuesta', () => {
  assert.deepEqual(sinRechazados([{ id: 'a' }, { id: 'b' }], [{ id: 'a' }]), [{ id: 'b' }])
  assert.deepEqual(sinRechazados([{ id: 'a' }], null), [{ id: 'a' }])
  assert.deepEqual(sinRechazados(null, []), [])
})
