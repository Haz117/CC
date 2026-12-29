import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { esperaDeEntrada } from '../src/lib/entrada.js'

test('la pantalla de entrada se alcanza a ver en el teléfono y no hace esperar en la computadora', () => {
  assert.equal(esperaDeEntrada(300, true), 200)
  assert.equal(esperaDeEntrada(4000, true), 0)
  assert.equal(esperaDeEntrada(300, false), 0)
})

test('cada iPhone y iPad tiene su imagen de arranque del tamaño exacto', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const enlaces = [...html.matchAll(/device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\).*?href="\/(arranque\/[^"]+)"/g)]
  assert.ok(enlaces.length >= 20)
  for (const [, ancho, alto, puntos, archivo] of enlaces) {
    const png = fs.readFileSync(new URL('../public/' + archivo, import.meta.url))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ancho * puntos, alto * puntos], archivo)
  }
})
