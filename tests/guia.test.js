import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PASOS, avancePasos } from '../src/lib/guia.js'

const vacio = { vehiculos: 0, rutas: 0, personal: 0, telefonos: 0, app: false }

test('sin nada configurado: 0 listos y el siguiente es el primero', () => {
  const a = avancePasos(vacio)
  assert.equal(a.listos, 0)
  assert.equal(a.total, PASOS.length)
  assert.equal(a.siguiente.id, 'vehiculos')
  assert.equal(a.completo, false)
})

test('mientras carga (sin estado) nada cuenta como hecho, salvo lo marcado a mano', () => {
  const a = avancePasos(undefined, ['chequeo'])
  assert.equal(a.listos, 1)
  assert.equal(a.pasos.find(p => p.id === 'chequeo').listo, true)
})

test('los pasos automáticos salen de la base; los manuales de lo marcado', () => {
  const a = avancePasos({ vehiculos: 2, rutas: 1, personal: 0, telefonos: 0, app: true }, ['chequeo', 'vehiculos'])
  const listo = Object.fromEntries(a.pasos.map(p => [p.id, p.listo]))
  assert.deepEqual(listo, { vehiculos: true, rutas: true, chequeo: true, personal: false, cuenta: false, app: true, telefono: false, carga: false })
  assert.equal(a.siguiente.id, 'personal')
})

test('marcar a mano un paso automático no lo da por hecho', () => {
  const a = avancePasos(vacio, ['vehiculos', 'app'])
  assert.equal(a.listos, 0)
})

test('todo listo', () => {
  const a = avancePasos({ vehiculos: 1, rutas: 1, personal: 3, telefonos: 1, app: true }, ['chequeo', 'cuenta', 'carga'])
  assert.equal(a.completo, true)
  assert.equal(a.siguiente, null)
})

test('cada paso trae cómo hacerlo y los pasos con pantalla tienen a dónde ir', () => {
  for (const p of PASOS) {
    assert.ok(p.titulo && p.porque && p.como.length >= 2, p.id)
    if (p.ir) assert.match(p.ir.path, /^\//)
  }
})

test('la ayuda de cada pantalla apunta a pantallas, tutoriales y secciones que existen', async () => {
  const { AYUDA, TUTORIALES } = await import('../src/lib/guia.js')
  const rutasMenu = ['/dashboard', '/sucursales', '/cajas', '/ventas', '/compras', '/gastos', '/inventario', '/rutas', '/distribuidores',
    '/descarga-choferes', '/usuarios', '/reportes', '/configuracion', '/guia']
  const ids = new Set(TUTORIALES.map(t => t.id))
  for (const [path, a] of Object.entries(AYUDA)) {
    assert.ok(rutasMenu.includes(path), path)
    assert.ok(a.puntos.length > 0, path)
    for (const t of a.tutoriales ?? []) assert.ok(ids.has(t), `${path} → ${t}`)
    if (a.seccion) assert.ok(['primeros-pasos', 'tu-dia', 'tutoriales', 'pantallas', 'glosario', 'como-funciona'].includes(a.seccion), path)
  }
})
