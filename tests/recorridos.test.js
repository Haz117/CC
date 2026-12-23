import test from 'node:test'
import assert from 'node:assert/strict'
import { RECORRIDOS, posicionTarjeta } from '../src/lib/recorridos.js'
import { TUTORIALES, AYUDA } from '../src/lib/guia.js'

const rect = (top, left = 100, width = 200, height = 40) => ({ top, left, width, height, bottom: top + height, right: left + width })

test('cada recorrido tiene id único y pasos con título y texto', () => {
  const ids = Object.values(RECORRIDOS).map(r => r.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const r of Object.values(RECORRIDOS)) {
    assert.ok(r.pasos.length >= 3, r.id)
    for (const p of r.pasos) { assert.ok(p.titulo, r.id); assert.ok(p.texto, `${r.id}: ${p.titulo}`) }
  }
})

test('las pantallas con recorrido (salvo el panel) tienen «¿Cómo se usa?» para repetirlo', () => {
  for (const path of Object.keys(RECORRIDOS).filter(p => p !== '/dashboard')) assert.ok(AYUDA[path], path)
})

test('todos los tutoriales tienen su escena animada', () => {
  for (const t of TUTORIALES) assert.ok(t.escena, t.id)
})

test('en el teléfono la tarjeta va abajo, salvo que lo señalado esté en la mitad de abajo', () => {
  const pantalla = { ancho: 390, alto: 844, movil: true }
  assert.equal(posicionTarjeta(rect(100), pantalla).modo, 'abajo')
  assert.equal(posicionTarjeta(rect(780), pantalla).modo, 'arriba') // p. ej. la barra de abajo
  assert.equal(posicionTarjeta(null, pantalla).modo, 'centro')
})

test('en computadora va debajo si cabe, si no arriba, y nunca se sale por los lados', () => {
  const pantalla = { ancho: 1440, alto: 900, movil: false }
  const abajo = posicionTarjeta(rect(100), pantalla)
  assert.equal(abajo.top, 156)
  const arriba = posicionTarjeta(rect(800), pantalla)
  assert.ok(arriba.top + 240 <= 800)
  const orilla = posicionTarjeta(rect(100, 1400), pantalla)
  assert.equal(orilla.left, 1440 - 360 - 16)
})
