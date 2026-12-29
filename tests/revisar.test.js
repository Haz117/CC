import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avisosDe, cajasConProblema, estadoCaja, sinRechazados, cajasSinRespaldo } from '../src/lib/calculos.js'

test('sin nada pendiente la lista queda vacía', () => {
  assert.deepEqual(avisosDe(), [])
  assert.deepEqual(avisosDe({ fueraDeHorario: 0, cortesConDiferencia: null, faltanteCortes: 0, cajasConProblema: 0 }), [])
})

test('la campana y el Inicio salen de la misma lista: nada urgente queda en una sola', () => {
  const lista = avisosDe({ porContestar: 1, fueraDeHorario: 2, chequeosCriticos: 1, sinSenal: 1, sinCerrar: 1, enviosConError: 1, ordenesPendientes: 3,
    cortesConDiferencia: 2, faltanteCortes: -5000, cortesTarde: 1, cajasConProblema: 1, sinRespaldo: 1, canceladasHoy: 4, cajasAbiertas: 5 })
  const pendientes = lista.filter(a => !a.dato)
  assert.deepEqual(pendientes.map(a => a.id), ['cargas', 'accesos', 'chequeos', 'sin-senal', 'sin-cerrar', 'envios', 'ordenes', 'cortes', 'cortes-tarde', 'computadoras', 'respaldos'])
  assert.ok(pendientes.every(a => a.accion && a.path && a.texto), 'cada pendiente lleva a donde se resuelve')
  assert.deepEqual(lista.filter(a => a.dato).map(a => a.id), ['canceladas', 'cajas'], 'los datos no cuentan como pendientes')
  assert.match(lista.find(a => a.id === 'cortes').texto, /^2 cortes de caja cerraron hoy con diferencia \(faltan \$50\.00\)/)
  assert.equal(lista.find(a => a.id === 'computadoras').tipo, 'aviso', 'en la noche se apagan todas: no suena en el teléfono')
})

test('computadoras con problema: sin conexión o con errores al subir', () => {
  const ahora = '2026-12-24T12:00:00Z'
  assert.equal(cajasConProblema([
    { activo: true, ultimo_contacto: '2026-12-24T10:50:00Z', ahora },
    { activo: true, ultimo_contacto: '2026-12-24T11:59:30Z', ahora, rechazados: 0, pendientes: 0 },
  ]), 1)
  assert.equal(cajasConProblema(null), 0)
})

test('estado de una caja según su último aviso', () => {
  const ahora = '2026-12-24T12:00:00Z'
  assert.equal(estadoCaja({ activo: false }).texto, 'Dada de baja')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T10:50:00Z', ahora }).texto, 'Desconectada')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T11:50:00Z', ahora }).texto, 'Sin aviso reciente')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T11:59:00Z', ahora, rechazados: 2 }).texto, 'Con errores al subir')
  assert.equal(estadoCaja({ activo: true, ultimo_contacto: '2026-12-24T11:59:00Z', ahora }).texto, 'En línea')
})

test('a quien ya se le dijo que no ya no espera respuesta', () => {
  assert.deepEqual(sinRechazados([{ id: 'a' }, { id: 'b' }], [{ id: 'a' }]), [{ id: 'b' }])
  assert.deepEqual(sinRechazados([{ id: 'a' }], null), [{ id: 'a' }])
  assert.deepEqual(sinRechazados(null, []), [])
})

test('cajas sin respaldo: cuenta la última nota de cada una y se quita sola', () => {
  const nota = (entidad_id, accion, fecha) => ({ entidad_id, accion, fecha, descripcion: `${entidad_id} ${fecha}` })
  const sin = cajasSinRespaldo([
    nota('a', 'RESPALDO_FALLIDO', '2026-12-26T12:00:00+00:00'),
    nota('a', 'RESPALDO_FALLIDO', '2026-12-27T12:00:00.000Z'),
    nota('b', 'RESPALDO_HECHO', '2026-12-27T13:00:00+00:00'),
    nota('b', 'RESPALDO_FALLIDO', '2026-12-26T13:00:00+00:00'),
  ])
  assert.deepEqual(sin, [{ dispositivo_id: 'a', detalle: 'a 2026-12-27T12:00:00.000Z' }])
  assert.deepEqual(cajasSinRespaldo(null), [])
  const [aviso] = avisosDe({ sinRespaldo: sin.length })
  assert.equal(aviso.path, '/cajas')
  assert.equal(aviso.texto, '1 caja lleva días sin guardar su respaldo')
})
