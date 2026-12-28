import test from 'node:test'
import assert from 'node:assert/strict'
import { columna, libroExcel, tituloDe } from '../src/utils/excel.js'

const leer = (filas) => new TextDecoder().decode(libroExcel(filas, 'Ventas: hoy', '1 – 27 dic 2026', new Date(2026, 11, 27, 9, 5)))

test('el Excel dice qué es, de qué fechas y cuándo se sacó', () => {
  const t = leer([{ folio: 'A-1', total: '44.50' }])
  assert.match(t, />Ventas: hoy<\/t>/)
  assert.match(t, />1 – 27 dic 2026 {2}· {2}Sacado el 27\/12\/2026 09:05<\/t>/)
  assert.match(t, /<sheet name="Ventas  hoy"/, 'Excel no acepta dos puntos en el nombre de la hoja')
})

test('los importes y las fechas son de verdad; los códigos y los motivos, texto', () => {
  const t = leer([{ clave: '0012', total: '-1234.50', piezas: 3, fecha: new Date(2026, 11, 27, 12, 0), motivo: '=SUMA(A1) & <b>', nota: null }])
  assert.match(t, />0012<\/t>/)
  assert.match(t, /<c r="B5" s="6"><v>-1234\.50<\/v>/)
  assert.match(t, /<c r="C5" s="5"><v>3<\/v>/)
  assert.match(t, /<c r="D5" s="7"><v>46383\.500000<\/v>/)
  assert.match(t, />=SUMA\(A1\) &amp; &lt;b&gt;<\/t>/, 'un motivo nunca es una fórmula')
  assert.ok(!t.includes('r="F5"'), 'sin dato, la celda va vacía')
})

test('los títulos se leen como palabras', () => {
  assert.equal(tituloDe('efectivo_esperado'), 'Efectivo esperado')
  assert.equal(tituloDe('gano_el_almacen'), 'Ganó el almacén')
  assert.equal(columna(27), 'AB')
})
