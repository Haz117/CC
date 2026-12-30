import test from 'node:test'
import assert from 'node:assert/strict'
import { anotar, convieneTranquilo, vaTrabado, contarCalma } from '../src/lib/movimiento.js'

const HOY = Date.UTC(2026, 11, 29), DIA = 86400000

test('se ve trabado con menos de 22 cuadros por segundo', () => {
  assert.equal(vaTrabado(23, 380), false)
  assert.equal(vaTrabado(11, 380), false)
  assert.equal(vaTrabado(6, 380), true)
  assert.equal(vaTrabado(0, 0), true)
})

test('una entrada trabada no basta; dos seguidas dejan la app tranquila', () => {
  const una = anotar(null, false, HOY)
  assert.equal(convieneTranquilo({ medido: una, ahora: HOY }), false)
  assert.equal(convieneTranquilo({ medido: anotar(una, false, HOY), ahora: HOY }), true)
  assert.equal(convieneTranquilo({ medido: anotar(anotar(una, true, HOY), false, HOY), ahora: HOY }), false)
})

test('a las dos semanas se vuelve a probar', () => {
  const medido = { trabadas: 2, cuando: HOY }
  assert.equal(convieneTranquilo({ medido, ahora: HOY + 13 * DIA }), true)
  assert.equal(convieneTranquilo({ medido, ahora: HOY + 14 * DIA }), false)
})

test('se respeta el ajuste del equipo y su fuerza; sin ese dato (iPhone) hay animaciones', () => {
  assert.equal(convieneTranquilo({ pideMenos: true, memoria: 8, nucleos: 8 }), true)
  assert.equal(convieneTranquilo({ memoria: 2, nucleos: 8 }), true)
  assert.equal(convieneTranquilo({ memoria: 4, nucleos: 2 }), true)
  assert.equal(convieneTranquilo({ memoria: 4, nucleos: 4 }), false)
  assert.equal(convieneTranquilo({}), false)
})

test('la entrada no se aclara mientras la pantalla nueva tenga ocupado al equipo', () => {
  assert.equal(contarCalma(100, 16, true), 116)
  assert.equal(contarCalma(100, 33, true), 133) // un teléfono modesto que va parejo también cuenta como quieto
  assert.equal(contarCalma(100, 128, true), 0)
  assert.equal(contarCalma(100, 16, ''), 0)
})
