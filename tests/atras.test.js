import test from 'node:test'
import assert from 'node:assert/strict'

// Un historial de navegador mínimo: «atrás» llega después, como en el teléfono
const historial = [{ usr: null }]
let alPop = () => {}
globalThis.window = {
  addEventListener: (_, f) => { alPop = f },
  history: {
    get state() { return historial.at(-1) },
    pushState: (s) => historial.push(s),
    back: () => { historial.pop(); setTimeout(() => alPop(), 0) },
  },
}
const { alAtras } = await import('../src/lib/atras.js')
// Deja pasar varias vueltas del reloj, no un tiempo fijo: con la computadora ocupada 30 ms no siempre alcanzaban
const espera = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 2)) }

test('atrás cierra la ventana de hasta arriba, una por una', async () => {
  const cerradas = []
  const bajaA = alAtras(() => { cerradas.push('a'); bajaA() })
  const bajaB = alAtras(() => { cerradas.push('b'); bajaB() })
  await espera()
  assert.equal(historial.length, 2, 'una sola entrada de más aunque haya dos ventanas')
  window.history.back(); await espera()
  assert.deepEqual(cerradas, ['b'])
  assert.equal(historial.length, 2, 'la de abajo sigue protegida')
  window.history.back(); await espera()
  assert.deepEqual(cerradas, ['b', 'a'])
  assert.equal(historial.length, 1)
})

test('si se cierra con su botón no queda una entrada de más ni se cierra otra cosa', async () => {
  let cerrada = 0
  const baja = alAtras(() => { cerrada++ })
  await espera(); baja(); await espera()
  assert.equal(historial.length, 1)
  assert.equal(cerrada, 0)
})
