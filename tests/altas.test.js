import test from 'node:test'
import assert from 'node:assert/strict'
import { crearPersona, cambiarPuesto, listarUsuarios, listarSucursales } from '../src/api/demo.js'

test('una persona dada de alta en la sucursal equivocada se puede corregir', async () => {
  const tiendas = (await listarSucursales()).filter(s => !s.es_almacen)
  const { id } = await crearPersona({ nombre: 'Prueba Alta', usuario: 'palta', rol: 'CAJERO', sucursalId: tiendas[0].id })
  await cambiarPuesto(id, { rol: 'SUPERVISOR', sucursalId: tiendas[1].id })
  const u = (await listarUsuarios()).find(x => x.id === id)
  assert.equal(u.rol, 'SUPERVISOR')
  assert.equal(u.sucursal_id, tiendas[1].id)
})
