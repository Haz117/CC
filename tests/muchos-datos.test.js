import test from 'node:test'
import assert from 'node:assert/strict'
import { ultimaPorRuta, sumarPorDia, sumarPorSucursal, ventasPorDia, ventasPorSucursal } from '../src/lib/calculos.js'
import { diaLocal } from '../src/utils/fmt.js'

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

test('lo que la nube ya sumó por día da lo mismo que sumar venta por venta', () => {
  const ventas = [], devoluciones = []
  for (let i = 0; i < 4000; i++) {
    const fecha = new Date(2026, 11, 1 + i % 29, 8 + i % 12, i % 60).toISOString()
    ventas.push({ id: i, sucursal_id: `s${i % 30}`, fecha, total_centavos: 1000 + i, estado: i % 40 ? 'COMPLETADA' : 'CANCELADA' })
    if (i % 90 === 1) devoluciones.push({ sucursal_id: `s${i % 30}`, fecha, reembolso_centavos: 500 })
  }
  // Como lo manda la nube: un renglón por sucursal y día
  const porDia = Object.values(Object.groupBy(ventas, v => `${v.sucursal_id}|${diaLocal(v.fecha)}`)).map(lista => {
    const dia = diaLocal(lista[0].fecha), sucursal_id = lista[0].sucursal_id
    const buenas = lista.filter(v => v.estado === 'COMPLETADA')
    const menos = devoluciones.filter(d => d.sucursal_id === sucursal_id && diaLocal(d.fecha) === dia).length * 500
    return { sucursal_id, dia, centavos: buenas.reduce((s, v) => s + v.total_centavos, 0) - menos, tickets: buenas.length }
  })
  const directo = ventasPorSucursal(ventas, devoluciones), sumado = sumarPorSucursal(porDia)
  assert.equal(sumado.size, 30)
  for (const [id, s] of sumado) assert.deepEqual([s.centavos, s.tickets], [directo.get(id).centavos, directo.get(id).tickets])
  const semana = [new Date(2026, 11, 23), new Date(2026, 11, 29)]
  assert.deepEqual(sumarPorDia(porDia, ...semana), ventasPorDia(ventas, ...semana, devoluciones))
  // Lo del mes pasado que se trajo para la semana no cuenta en la meta
  assert.equal(sumarPorSucursal([{ sucursal_id: 'a', dia: '2026-11-30', centavos: 900, tickets: 1 }], '2026-12-01').size, 0)
})
