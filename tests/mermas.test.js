import { test } from 'node:test'
import assert from 'node:assert/strict'
import { juntarMermas } from '../src/utils/mermas.js'

test('las mermas suman también lo caducado y lo dañado, igual que en la caja', () => {
  const r = juntarMermas(
    { filas: [{ id: 'm', fecha: '2026-12-20T10:00:00+00:00', motivo: 'Derrame', cantidad: 1, costo_centavos: 250 }], total: 1, truncado: false },
    { filas: [
      { id: 'a', fecha: '2026-12-22T10:00:00+00:00', motivo: 'CADUCIDAD', cantidad: -8, costo_centavos: -96000 },
      { id: 'b', fecha: '2026-12-19T10:00:00+00:00', motivo: 'DANO', cantidad: -3, costo_centavos: -45000 },
    ], total: 2, truncado: false },
  )
  assert.equal(r.filas.reduce((s, m) => s + m.costo_centavos, 0), 141250)
  assert.deepEqual(r.filas.map(m => m.motivo), ['Caducidad', 'Derrame', 'Producto dañado'])
  assert.equal(r.filas[0].cantidad, 8)
  assert.equal(r.total, 3)
  assert.equal(r.truncado, false)
})
