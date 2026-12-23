import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accionEnter } from '../src/lib/teclado.js'

const campo = (tagName = 'INPUT') => ({ tagName })

test('Enter pasa al siguiente campo y en el último guarda', () => {
  const [a, b, c] = [campo(), campo(), campo()]
  assert.deepEqual(accionEnter([a, b, c], a, true), { tipo: 'siguiente', campo: b })
  assert.deepEqual(accionEnter([a, b, c], c, true), { tipo: 'guardar' })
})

test('se salta las áreas de texto y sin botón de guardar no hace nada', () => {
  const [a, nota] = [campo(), campo('TEXTAREA')]
  assert.deepEqual(accionEnter([a, nota], a, true), { tipo: 'guardar' })
  assert.equal(accionEnter([a], a, false), null)
  assert.equal(accionEnter([a], campo(), true), null)
})
