import test from 'node:test'
import assert from 'node:assert/strict'
import { LLAVE_PUBLICA_PUSH, llaveABytes, mismaLlave, datosSuscripcion, nombreEquipo } from '../src/lib/push.js'

test('la llave pública es un punto P-256 sin comprimir (65 bytes que empiezan con 4)', () => {
  const b = llaveABytes(LLAVE_PUBLICA_PUSH)
  assert.equal(b.length, 65)
  assert.equal(b[0], 4)
})

test('llaveABytes entiende base64url con y sin relleno', () => {
  assert.deepEqual([...llaveABytes('AQID')], [1, 2, 3])
  assert.deepEqual([...llaveABytes('-_8')], [0xfb, 0xff])
})

test('mismaLlave detecta una suscripción hecha con otra llave', () => {
  const propia = llaveABytes(LLAVE_PUBLICA_PUSH).buffer
  assert.equal(mismaLlave(propia), true)
  const otra = llaveABytes(LLAVE_PUBLICA_PUSH); otra[10] ^= 1
  assert.equal(mismaLlave(otra.buffer), false)
  assert.equal(mismaLlave(null), true) // el navegador no la expone: se da por buena
})

test('datosSuscripcion arma los parámetros de push_suscribir', () => {
  const d = datosSuscripcion({ endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'p', auth: 'a' } },
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36')
  assert.deepEqual(d, { p_endpoint: 'https://fcm.googleapis.com/fcm/send/x', p_p256dh: 'p', p_auth: 'a', p_dispositivo: 'Chrome en Android' })
})

test('nombreEquipo reconoce los equipos comunes', () => {
  assert.equal(nombreEquipo('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1'), 'Safari en iPhone')
  assert.equal(nombreEquipo('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0'), 'Edge en Windows')
  assert.equal(nombreEquipo('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'), 'Firefox en Windows')
  assert.equal(nombreEquipo(''), 'Navegador')
})
