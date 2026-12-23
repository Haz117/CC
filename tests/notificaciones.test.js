import { test } from 'node:test'
import assert from 'node:assert/strict'
import { porNotificar } from '../src/lib/notificaciones.js'

const aviso = (id, texto, tipo = 'error') => ({ id, texto, tipo, path: '/rutas' })

test('al abrir el panel no se notifica lo que ya había', () => {
  const { ahora, nuevos } = porNotificar(null, [aviso('sin-senal', '1 camión…'), aviso('cajas', '5 cajas', 'info')])
  assert.deepEqual(nuevos, [])
  assert.deepEqual([...ahora.keys()], ['sin-senal'], 'solo se recuerdan los urgentes')
})

test('se notifica un aviso urgente nuevo o cuyo número cambió; lo informativo nunca', () => {
  const antes = new Map([['envios', '1 envío…'], ['chequeos', '1 camión salió…']])
  const { nuevos } = porNotificar(antes, [
    aviso('envios', '2 envíos…'),          // cambió el número
    aviso('chequeos', '1 camión salió…'),  // igual: no
    aviso('sin-senal', '1 camión lleva…'), // nuevo
    aviso('canceladas', '3 ventas', 'aviso'),
  ])
  assert.deepEqual(nuevos.map(n => n.id), ['envios', 'sin-senal'])
})

test('si un aviso desaparece y vuelve, se notifica otra vez', () => {
  let { ahora } = porNotificar(null, [aviso('sin-senal', '1 camión…')])
  ;({ ahora } = porNotificar(ahora, []))
  const { nuevos } = porNotificar(ahora, [aviso('sin-senal', '1 camión…')])
  assert.equal(nuevos.length, 1)
})
