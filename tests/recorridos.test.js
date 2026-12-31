import test from 'node:test'
import assert from 'node:assert/strict'
import { RECORRIDOS, posicionTarjeta } from '../src/lib/recorridos.js'
import { TUTORIALES, AYUDA, PANTALLAS_GUIA } from '../src/lib/guia.js'
import { readFileSync, readdirSync } from 'node:fs'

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
  // Algo tan alto que no cabe arriba ni abajo, con una tarjeta que lleva dibujo: se encima, pero sus botones se ven
  const alta = posicionTarjeta(rect(207, 320, 1000, 410), { ancho: 1366, alto: 768, movil: false, tarjeta: { ancho: 360, alto: 390 } })
  assert.ok(alta.top >= 0 && alta.top + 390 <= 768)
})

const leer = (carpeta) => readdirSync(new URL(carpeta, import.meta.url), { recursive: true })
  .filter(f => /\.jsx?$/.test(f) && !/lib.(guia|recorridos)\.js$/.test(f)).map(f => readFileSync(new URL(carpeta + f, import.meta.url), 'utf8')).join('\n')
const codigo = leer('../src/')

test('cada pantalla del menú tiene su recorrido, su ayuda y su renglón en la Guía', () => {
  const menu = [...readFileSync(new URL('../src/lib/navegacion.js', import.meta.url), 'utf8').matchAll(/path: '(\/[\w-]+)'/g)].map(m => m[1])
  assert.ok(menu.length >= 13)
  for (const path of new Set(menu.filter(p => p !== '/guia'))) {
    assert.ok(RECORRIDOS[path], `${path} sin recorrido`)
    if (path !== '/dashboard') assert.ok(AYUDA[path], `${path} sin ayuda`)
    assert.ok(PANTALLAS_GUIA.some(p => p.path === path), `${path} sin renglón en la Guía`)
  }
})

// Una guía que nombra un botón que no existe es peor que no tener guía
test('lo que nombran la guía y los recorridos existe en las pantallas', () => {
  // Botones de la caja y del teléfono del chofer, del navegador, o el nombre de otra guía
  const deOtroLado = ['3*código', 'Tu carga de hoy', 'Ya pagué', 'Usuarios y horarios', 'Agregar a inicio', 'envío con error']
  const textos = JSON.stringify([RECORRIDOS, TUTORIALES, AYUDA])
  const faltan = [...textos.matchAll(/«([^»]+)»/g)].map(m => m[1].replace('…', '')).filter(n => !deOtroLado.includes(n) && !codigo.includes(n))
  assert.deepEqual([...new Set(faltan)], [])
})

test('los lugares con nombre que señalan los recorridos existen', () => {
  for (const [, nombre] of JSON.stringify(RECORRIDOS).matchAll(/data-recorrido=\\"([\w-]+)/g)) assert.ok(codigo.includes(`"${nombre}"`), nombre)
})
