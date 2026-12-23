import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hash, llaveCopia, fijarDueno, leerCopia } from '../src/lib/copiaLocal.js'

test('la llave es de la persona con sesión y cambia con la consulta y los filtros', () => {
  fijarDueno(null)
  assert.equal(llaveCopia('() => ventas()', '[]'), null)
  fijarDueno('ana')
  const a = llaveCopia('() => ventas()', '["2026-12-23"]')
  assert.ok(a.startsWith('ana|'))
  assert.notEqual(a, llaveCopia('() => ventas()', '["2026-12-22"]'))
  assert.notEqual(a, llaveCopia('() => rutas()', '["2026-12-23"]'))
  assert.equal(hash('abc'), hash('abc'))
})

test('no lee copias de otra persona ni sin almacenamiento', async () => {
  fijarDueno('ana')
  assert.equal(await leerCopia('beto|x|[]'), null)
  assert.equal(await leerCopia('ana|x|[]'), null) // en Node no hay IndexedDB: simplemente no hay copia
  fijarDueno(null)
})
