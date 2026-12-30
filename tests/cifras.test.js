import test from 'node:test'
import assert from 'node:assert/strict'
import { escribir, frenando, partes } from '../src/lib/cifras.js'
import { pesos, pesosCorto } from '../src/utils/fmt.js'

test('el número intermedio se escribe igual que el final', () => {
  assert.equal(escribir(partes(pesos(9876540)), 1250.5), '$1,250.50')
  assert.equal(escribir(partes(pesosCorto(9876500)), 1250), '$1,250')
  assert.equal(escribir(partes(pesos(-130000)), 12), '-$12.00')
  assert.equal(escribir(partes('1,204'), 7), '7')
  assert.equal(escribir(partes('80%'), 12.4), '12%')
  assert.equal(partes(pesos(-130000)).conSigno, -1300)
})

test('lo que no es un total no se mueve', () => {
  for (const t of ['—', 'Sin meta', '10:30', '3 de 5', '29 dic', '007', 'C-000123', '', null, undefined]) assert.equal(partes(t), null, String(t))
})

test('empieza en lo que había y acaba exacto', () => {
  assert.equal(frenando(0), 0)
  assert.equal(frenando(1), 1)
  assert.equal(frenando(3), 1)
})
