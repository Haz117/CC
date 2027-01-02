import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { ACCIONES, TEMAS } from '../src/lib/historial.js'
import { compraSigueValiendo, resumenQuienGana } from '../src/lib/calculos.js'
import { posicionTarjeta } from '../src/lib/recorridos.js'
import { plural } from '../src/utils/fmt.js'

test('cada acción del Historial está en un tema, y solo en uno', () => {
  const enTemas = TEMAS.flatMap(t => t.acciones)
  assert.equal(new Set(enTemas).size, enTemas.length)
  assert.deepEqual([...enTemas].sort(), Object.keys(ACCIONES).sort())
})

// Los nombres los pone la caja: si está su código en esta computadora, se comparan
const JAVA = new URL('../../Nueva%20carpeta%20(4)/cremeriaChinos/src/main/java/com/cremerias/puntoventa/model/AccionBitacora.java', import.meta.url)
test('el Historial usa los mismos nombres que la caja', { skip: !existsSync(JAVA) && 'aquí no está el código de la caja' }, () => {
  const caja = Object.fromEntries([...readFileSync(JAVA, 'utf8').matchAll(/^\s+([A-Z_]+)\("\w+", "([^"]+)"\)/gm)].map(m => [m[1], m[2]]))
  assert.deepEqual(ACCIONES, caja)
})

test('quién gana no alarga la hoja con lo que está en ceros, y dice cuántas son', () => {
  const cero = { venta_centavos: 0, ganancia_centavos: 0, almacen_centavos: 0, recibido_centavos: 0 }
  const r = resumenQuienGana([{ ...cero, sucursal_id: 'a', venta_centavos: 100, ganancia_centavos: 20 }, { ...cero, sucursal_id: 'b' }, { ...cero, sucursal_id: 'c', recibido_centavos: 50 }])
  assert.deepEqual(r.filas.map(f => f.id), ['a', 'c'])
  assert.equal(r.sinVentas, 1)
})

test('la tarjeta va al lado del menú en vez de taparlo', () => {
  const menu = { top: 80, left: 0, width: 260, height: 480, bottom: 560, right: 260 }
  const p = posicionTarjeta(menu, { ancho: 1366, alto: 600, movil: false, tarjeta: { ancho: 360, alto: 300 } })
  assert.ok(p.left >= 260 && p.top + 300 <= 600)
})

test('las cuentas grandes llevan coma', () => assert.equal(plural(2291, 'pago'), '2,291 pagos'))

test('una compra que se corrigió en la caja ya no se cuenta', () => {
  assert.equal(compraSigueValiendo({}), true)
  assert.equal(compraSigueValiendo({ devoluciones_proveedor: [{ motivo: 'Llegó caducado' }] }), true)
  assert.equal(compraSigueValiendo({ devoluciones_proveedor: [{ motivo: 'Compra mal capturada: ya no cuenta' }] }), false)
  // El motivo se escribe igual en la caja: si allá cambia, aquí se volverían a sumar las dos.
})
