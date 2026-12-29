import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { QUE_HACE, mensajeDe } from '../src/lib/queHace.js'

const el = (textContent, { boton = false, nombre = null } = {}) => ({ textContent, matches: () => boton, getAttribute: () => nombre })

test('explica lo que deja duda y se calla con lo que se entiende solo', () => {
  assert.equal(mensajeDe(el(' Ticket  promedio ')), QUE_HACE['Ticket promedio'])
  assert.equal(mensajeDe(el('Guardar', { boton: true, nombre: 'Guardar' })), null)
  assert.equal(mensajeDe(el('', { boton: true, nombre: 'Mes anterior' })), 'Mes anterior')
  assert.equal(mensajeDe(el('constructor')), null)
})

test('cada mensaje es corto y de algo que sí está en alguna pantalla', () => {
  const leer = (d) => fs.readdirSync(d, { withFileTypes: true }).map(f => f.isDirectory() ? leer(path.join(d, f.name)) : f.name === 'queHace.js' ? '' : fs.readFileSync(path.join(d, f.name), 'utf8')).join('')
  const codigo = leer('src')
  for (const [nombre, hace] of Object.entries(QUE_HACE)) {
    assert.ok(codigo.includes(nombre), `ya no hay nada que se llame «${nombre}»`)
    assert.ok(hace.length <= 90, nombre)
  }
})
