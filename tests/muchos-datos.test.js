import test from 'node:test'
import assert from 'node:assert/strict'
import { ultimaPorRuta } from '../src/lib/calculos.js'

test('con un mes de muchas rutas, el mapa enseña un punto por ruta: el más reciente', () => {
  const jornadas = []
  for (let dia = 30; dia > 0; dia--) for (let ruta = 1; ruta <= 15; ruta++) {
    jornadas.push({ jornada_id: `${ruta}-${dia}`, sucursal_id: `r${ruta}`, lat: 20 + ruta / 100, lng: -100 })
  }
  const puntos = ultimaPorRuta(jornadas)
  assert.equal(puntos.length, 15)
  assert.ok(puntos.every(j => j.jornada_id.endsWith('-30')))
  // La que se está viendo sale aunque sea de otro día
  assert.equal(ultimaPorRuta(jornadas, jornadas.at(-1)).length, 16)
})

test('si la última jornada de una ruta aún no manda su lugar, se ve el anterior', () => {
  const puntos = ultimaPorRuta([{ jornada_id: 'b', sucursal_id: 'r', lat: null }, { jornada_id: 'a', sucursal_id: 'r', lat: 20.5 }])
  assert.deepEqual(puntos.map(j => j.jornada_id), ['a'])
})
