import test from 'node:test'
import assert from 'node:assert/strict'
import { conLimiteDeEspera } from '../src/lib/limite.js'
import { hojaValida, soloLoCargado, notaIncompleto, ventasPorDia, paraRevisar } from '../src/lib/calculos.js'
import { loQueNoMandaLaNube } from '../src/lib/notificaciones.js'
import { validarContrasena, problemaDeContrasena } from '../src/utils/validar.js'

const colgada = (_, { signal }) => new Promise((_ok, no) => signal.addEventListener('abort', () => no(signal.reason)))

test('una petición que no contesta se corta y se lee como falta de internet', async () => {
  const pedir = conLimiteDeEspera(colgada, { respuesta: 30, completa: 60 })
  await assert.rejects(pedir('x'), e => /failed to fetch/i.test(e.message) && e.name === 'AbortError')
})

test('la que contesta a tiempo pasa igual, y subir un archivo no tiene límite', async () => {
  assert.equal(await conLimiteDeEspera(async () => 'ok', { respuesta: 30, completa: 40 })('x'), 'ok')
  const lenta = (_, o) => new Promise(ok => setTimeout(() => ok(o.signal ?? 'sin límite'), 60))
  assert.equal(await conLimiteDeEspera(lenta, { respuesta: 20 })('x', { body: new Blob(['app']) }), 'sin límite')
})

test('si la pantalla ya pedía cortarla, se respeta', async () => {
  const c = new AbortController()
  const p = conLimiteDeEspera(colgada, { respuesta: 5000 })('x', { signal: c.signal })
  c.abort(new Error('me fui'))
  await assert.rejects(p, /me fui/)
})

test('la hoja no se queda más allá de la última', () => {
  assert.equal(hojaValida(3, 3, 10), 1)
  assert.equal(hojaValida(3, 25, 10), 3)
  assert.equal(hojaValida(2, 0, 10), 1)
})

test('con ventas que no cupieron no hay días en negativo y el Excel lo dice', () => {
  const venta = (dia, id) => ({ id, fecha: new Date(2026, 11, dia, 12).toISOString(), total_centavos: 1000, estado: 'COMPLETADA' })
  const consulta = { filas: [venta(10, 1), venta(9, 2), venta(8, 3)], total: 22404, truncado: true }
  const devs = [{ fecha: new Date(2026, 11, 1, 12).toISOString(), reembolso_centavos: 500 }, { fecha: new Date(2026, 11, 9, 13).toISOString(), reembolso_centavos: 100 }]
  const s = soloLoCargado(consulta, devs, '2026-12-01')
  assert.equal(s.primerDia, '2026-12-09')
  assert.equal(s.devoluciones.length, 1)
  assert.ok(ventasPorDia(consulta.filas, s.primerDia, '2026-12-10', s.devoluciones).every(d => d.centavos > 0))
  assert.match(notaIncompleto(consulta), /INCOMPLETO.*22,404/)
  const completa = { filas: consulta.filas, total: 3, truncado: false }
  assert.equal(notaIncompleto(completa), '')
  assert.deepEqual(soloLoCargado(completa, devs, '2026-12-01'), { primerDia: '2026-12-01', devoluciones: devs })
})

test('el corte de ayer que apenas llegó se avisa', () => {
  const [a] = paraRevisar({ cortesTarde: 1 })
  assert.match(a.texto, /1 corte de un día anterior llegó hoy y no cuadró/)
  assert.deepEqual(paraRevisar({ cortesTarde: 0 }), [])
})

test('con push activo, el panel solo da los avisos que la nube no manda', () => {
  assert.deepEqual(loQueNoMandaLaNube([{ id: 'cortes' }, { id: 'cargas' }, { id: 'accesos' }]).map(a => a.id), ['cargas', 'accesos'])
})

test('la contraseña de la página tampoco puede ser fácil', () => {
  assert.match(validarContrasena('12345678', '12345678'), /fácil/)
  assert.match(validarContrasena('corta1', 'corta1'), /8/)
  assert.equal(validarContrasena('queso7oaxaca', 'queso7oaxaca'), '')
  assert.match(problemaDeContrasena('ruta-norte', 'ruta-norte', 8), /fácil/)
})
