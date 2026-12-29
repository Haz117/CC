/* Datos de ejemplo para el modo demostración.
   Tienen la misma forma que regresa Supabase (dinero en centavos, fechas ISO en UTC, estados en
   mayúsculas) y respetan la misma regla de la base: un supervisor o cajero solo ve su sucursal.
   Nunca se mezclan con datos reales. */
import { diaLocal, inicioDelDia, sumarDias } from '../utils/fmt.js'
import { alertasRuta } from '../lib/calculos.js'

export const PERFIL_DEMO = { tipo: 'USUARIO', id: 'usr-carlos', nombre: 'Carlos Mendoza', rol: 'ADMINISTRADOR', sucursal_id: 'suc-almacen', sucursal: 'Almacén Central', es_almacen: true }

/* ── Catálogos ───────────────────────────────────────────── */
const SUCURSALES = [
  { id: 'suc-almacen',  nombre: 'Almacén Central',   es_almacen: true,  activo: true,  direccion: 'Carretera a Celaya km 4' },
  { id: 'suc-centro',   nombre: 'Sucursal Centro',   es_almacen: false, activo: true,  direccion: 'Av. Morelos 145, Centro',          prefijo: 'CENTRO',  terminales: ['04E2', '9B1C'], peso: 1.3 },
  { id: 'suc-norte',    nombre: 'Sucursal Norte',    es_almacen: false, activo: true,  direccion: 'Blvd. Norte 820, Col. Las Flores', prefijo: 'NORTE',   terminales: ['A1B7'],         peso: 1.0 },
  { id: 'suc-sur',      nombre: 'Sucursal Sur',      es_almacen: false, activo: true,  direccion: 'Calle 5 de Mayo 310, Col. Sur',    prefijo: 'SUR',     terminales: ['7F30'],         peso: 0.8 },
  { id: 'suc-oriente',  nombre: 'Sucursal Oriente',  es_almacen: false, activo: true,  direccion: 'Av. Oriente 56, Col. Jardines',    prefijo: 'ORIENTE', terminales: ['C4D9'],         peso: 0.6 },
  { id: 'suc-poniente', nombre: 'Sucursal Poniente', es_almacen: false, activo: false, direccion: 'Blvd. Poniente 200, Fracc. Nuevo' },
]

const USUARIOS = [
  { id: 'usr-carlos',  nombre_completo: 'Carlos Mendoza', rol: 'ADMINISTRADOR', sucursal_id: 'suc-almacen', auth_user_id: 'auth-carlos',  usuario: 'carlos.mendoza', activo: true  },
  { id: 'usr-ana',     nombre_completo: 'Ana Ramos',      rol: 'SUPERVISOR',    sucursal_id: 'suc-centro',  auth_user_id: 'auth-ana',     usuario: 'ana.ramos',      activo: true  },
  { id: 'usr-maria',   nombre_completo: 'María López',    rol: 'CAJERO',        sucursal_id: 'suc-centro',  auth_user_id: 'auth-maria',   usuario: 'maria.lopez',    activo: true  },
  { id: 'usr-jose',    nombre_completo: 'José Pérez',     rol: 'CAJERO',        sucursal_id: 'suc-centro',  auth_user_id: null,           usuario: 'jose.perez',     activo: true  },
  { id: 'usr-roberto', nombre_completo: 'Roberto Silva',  rol: 'SUPERVISOR',    sucursal_id: 'suc-norte',   auth_user_id: 'auth-roberto', usuario: 'roberto.silva',  activo: true  },
  { id: 'usr-sandra',  nombre_completo: 'Sandra Ruiz',    rol: 'CAJERO',        sucursal_id: 'suc-norte',   auth_user_id: null,           usuario: 'sandra.ruiz',    activo: true  },
  { id: 'usr-lucia',   nombre_completo: 'Lucía Pérez',    rol: 'SUPERVISOR',    sucursal_id: 'suc-sur',     auth_user_id: 'auth-lucia',   usuario: 'lucia.perez',    activo: true  },
  { id: 'usr-pedro',   nombre_completo: 'Pedro García',   rol: 'CAJERO',        sucursal_id: 'suc-sur',     auth_user_id: null,           usuario: 'pedro.garcia',   activo: true  },
  { id: 'usr-miguel',  nombre_completo: 'Miguel Torres',  rol: 'SUPERVISOR',    sucursal_id: 'suc-oriente', auth_user_id: null,           usuario: 'miguel.torres',  activo: true  },
  { id: 'usr-luis',    nombre_completo: 'Luis Mora',      rol: 'CAJERO',        sucursal_id: 'suc-oriente', auth_user_id: null,           usuario: 'luis.mora',      activo: true  },
  { id: 'usr-elena',   nombre_completo: 'Elena Vargas',   rol: 'CAJERO',        sucursal_id: 'suc-poniente', auth_user_id: null,          usuario: 'elena.vargas',   activo: false },
]

const CATEGORIAS = {
  quesos:       { nombre: 'Quesos',       color: '#B45309' },
  cremas:       { nombre: 'Cremas',       color: '#15803D' },
  mantequillas: { nombre: 'Mantequillas', color: '#8A5100' },
  otros:        { nombre: 'Otros',        color: '#1D5A9E' },
}

// `precio` solo sirve para armar los tickets de ejemplo: en la base el precio vive en lote_precios.
const PRODUCTOS = [
  { id: 'prd-oaxaca',   clave: 'QOX',     nombre: 'Queso Oaxaca',        unidad: 'KG',  cat: 'quesos',       precio: 18500, minimo: 15 },
  { id: 'prd-panela',   clave: 'QPA',     nombre: 'Queso Panela',        unidad: 'KG',  cat: 'quesos',       precio: 12000, minimo: 12 },
  { id: 'prd-manchego', clave: 'QMA',     nombre: 'Queso Manchego',      unidad: 'KG',  cat: 'quesos',       precio: 14500, minimo: 10 },
  { id: 'prd-cotija',   clave: 'QCO',     nombre: 'Queso Cotija',        unidad: 'KG',  cat: 'quesos',       precio: 16000, minimo: 8  },
  { id: 'prd-requeson', clave: 'REQ-250', nombre: 'Requesón 250 g',      unidad: 'PZA', cat: 'quesos',       precio: 2800,  minimo: 20 },
  { id: 'prd-crema',    clave: 'CRA-1L',  nombre: 'Crema Ácida 1 L',     unidad: 'PZA', cat: 'cremas',       precio: 3800,  minimo: 30 },
  { id: 'prd-espesa',   clave: 'CRE-500', nombre: 'Crema Espesa 500 ml', unidad: 'PZA', cat: 'cremas',       precio: 3500,  minimo: 24 },
  { id: 'prd-mantequi', clave: 'MAN-200', nombre: 'Mantequilla 200 g',   unidad: 'PZA', cat: 'mantequillas', precio: 4200,  minimo: 24 },
  { id: 'prd-jocoque',  clave: 'JOC-1L',  nombre: 'Jocoque 1 L',         unidad: 'PZA', cat: 'otros',        precio: 3000,  minimo: 12 },
  { id: 'prd-yogurt',   clave: 'YOG-1L',  nombre: 'Yogurt Natural 1 L',  unidad: 'PZA', cat: 'otros',        precio: 3400,  minimo: 18 },
]

const presentacionesDe = (p) => p.unidad === 'KG'
  ? [
      { id: `${p.id}-granel`, nombre: 'Granel',      tipo: 'GRANEL', factor: 1,   codigo_barras: null,                     es_principal: true,  activo: true },
      { id: `${p.id}-pieza`,  nombre: 'Pieza 500 g', tipo: 'PIEZA',  factor: 0.5, codigo_barras: `20${p.clave}500`,        es_principal: false, activo: true },
    ]
  : [
      { id: `${p.id}-pieza`,  nombre: 'Pieza',       tipo: 'PIEZA',  factor: 1,   codigo_barras: `750100${String(p.precio).padStart(7, '0')}`, es_principal: true,  activo: true },
      { id: `${p.id}-caja`,   nombre: 'Caja con 12', tipo: 'CAJA',   factor: 12,  codigo_barras: null,                     es_principal: false, activo: true },
    ]

/* ── Utilidades ──────────────────────────────────────────── */
// Generador determinista: los mismos datos en cada recarga.
function azar(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const espera = () => new Promise(resolver => setTimeout(resolver, 220))
const tiendas = () => SUCURSALES.filter(s => !s.es_almacen && s.activo)
const deSucursal = (sucursalId) => (fila) => !sucursalId || fila.sucursal_id === sucursalId
const pagina = (lista, n, porPagina) => ({ filas: lista.slice(n * porPagina, (n + 1) * porPagina), total: lista.length })

/* ── Ventas de los últimos 35 días ───────────────────────── */
let ventasGeneradas = null

function generarVentas() {
  const r = azar(20261007)
  const ahora = new Date()
  const ventas = []
  const consecutivo = {}

  for (let atras = 34; atras >= 0; atras--) {
    const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - atras)
    const finDeSemana = dia.getDay() === 0 || dia.getDay() === 6

    for (const suc of tiendas()) {
      const cajeros = USUARIOS.filter(u => u.sucursal_id === suc.id && u.activo)
      const tickets = Math.round((14 + r() * 10) * suc.peso * (finDeSemana ? 1.3 : 1))
      const minutos = Array.from({ length: tickets }, () => Math.floor(r() * 12 * 60)).sort((a, b) => a - b)

      for (const minuto of minutos) {
        const fecha = new Date(dia)
        fecha.setHours(8, minuto, Math.floor(r() * 60), 0)

        const renglones = []
        const elegidos = [...PRODUCTOS].sort(() => r() - 0.5).slice(0, 1 + Math.floor(r() * 4))
        elegidos.forEach((p, i) => {
          const cant = p.unidad === 'KG' ? Math.round((0.25 + r() * 1.25) * 20) / 20 : 1 + Math.floor(r() * 3)
          renglones.push({
            renglon: i + 1, descripcion: p.nombre, unidad: p.unidad, cantidad: cant,
            precio_unitario_centavos: p.precio, importe_centavos: Math.round(cant * p.precio),
          })
        })
        const total = renglones.reduce((s, x) => s + x.importe_centavos, 0)

        const suerte = r()
        const pagos = suerte < 0.6  ? [{ metodo: 'EFECTIVO', monto_centavos: total }]
          : suerte < 0.85 ? [{ metodo: 'TARJETA', monto_centavos: total }]
          : suerte < 0.95 ? [{ metodo: 'TRANSFERENCIA', monto_centavos: total }]
          : [{ metodo: 'EFECTIVO', monto_centavos: Math.floor(total / 2) }, { metodo: 'TARJETA', monto_centavos: total - Math.floor(total / 2) }]

        const terminal = suc.terminales[Math.floor(r() * suc.terminales.length)]
        const cajero = cajeros[Math.floor(r() * cajeros.length)]
        const cancelada = r() < 0.03
        if (fecha > ahora) continue

        const clave = `${suc.prefijo}-${terminal}`
        consecutivo[clave] = (consecutivo[clave] || 0) + 1
        ventas.push({
          id: `vta-${ventas.length + 1}`,
          folio: `${clave}-${String(consecutivo[clave]).padStart(6, '0')}`,
          fecha: fecha.toISOString(),
          total_centavos: total,
          estado: cancelada ? 'CANCELADA' : 'COMPLETADA',
          sucursal_id: suc.id,
          terminal,
          cajero: { nombre_completo: cajero.nombre_completo },
          venta_pagos: pagos,
          venta_detalle: renglones,
        })
      }
    }
  }
  return ventas.sort((a, b) => b.fecha.localeCompare(a.fecha))
}

const todasLasVentas = () => (ventasGeneradas ??= generarVentas())

// El encabezado como lo regresa la lista: sin renglones.
const sinDetalle = ({ venta_detalle: _detalle, terminal: _terminal, ...venta }) => venta

export async function listarVentas({ desde, hasta, sucursalId } = {}) {
  await espera()
  const lista = todasLasVentas()
    .filter(deSucursal(sucursalId))
    .filter(v => (!desde || v.fecha >= desde) && (!hasta || v.fecha < hasta))
    .map(sinDetalle)
  return { filas: lista, total: lista.length, truncado: false }
}

// Una de cada 40 ventas completadas se devolvió, en parte, una hora después.
export async function listarDevoluciones({ desde, hasta, sucursalId } = {}) {
  await espera()
  return todasLasVentas()
    .filter((v, i) => i % 40 === 7 && v.estado === 'COMPLETADA')
    .map((v, i) => ({
      id: `dev-${i}`, folio: `DEV-${v.folio}`, venta_id: v.id, sucursal_id: v.sucursal_id,
      fecha: new Date(Math.min(Date.now(), new Date(v.fecha).getTime() + 3600_000)).toISOString(),
      reembolso_centavos: v.venta_detalle[0].importe_centavos,
    }))
    .filter(deSucursal(sucursalId))
    .filter(d => (!desde || d.fecha >= desde) && (!hasta || d.fecha < hasta))
}

export async function listarUltimasVentas({ desde, limite = 8 } = {}) {
  const { filas } = await listarVentas({ desde })
  return filas.slice(0, limite)
}

export async function obtenerTicket(ventaId) {
  await espera()
  const venta = todasLasVentas().find(v => v.id === ventaId)
  if (!venta) return null
  const { terminal: _terminal, ...ticket } = venta
  return ticket
}

/* ── Turnos de caja ──────────────────────────────────────── */
let turnosGenerados = null

function generarTurnos() {
  const r = azar(77)
  const ahora = new Date()
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  const turnos = []
  const nombre = (id) => ({ nombre_completo: USUARIOS.find(u => u.id === id)?.nombre_completo })

  for (const suc of tiendas()) {
    const cajero = USUARIOS.find(u => u.sucursal_id === suc.id && u.rol === 'CAJERO')
    const supervisor = USUARIOS.find(u => u.sucursal_id === suc.id && u.rol === 'SUPERVISOR')

    suc.terminales.forEach((terminal, n) => {
      const caja = { nombre: `Caja ${n + 1} · ${terminal}` }

      // Turno abierto de hoy
      let apertura = new Date(hoy)
      apertura.setHours(7, 45 + n * 10, 0, 0)
      if (apertura > ahora) apertura = new Date(ahora.getTime() - 30 * 60_000)
      const retiro = new Date(Math.min(ahora.getTime(), apertura.getTime() + 4 * 3600_000))
      turnos.push({
        id: `trn-${suc.id}-${terminal}-hoy`, sucursal_id: suc.id, estado: 'ABIERTO',
        abierto_en: apertura.toISOString(), cerrado_en: null,
        fondo_inicial_centavos: 100000, efectivo_esperado_centavos: null,
        efectivo_contado_centavos: null, diferencia_centavos: null, notas_cierre: null,
        cajero: nombre(cajero.id), cerro: null, caja,
        movimientos_caja: n === 0 ? [{ tipo: 'RETIRO', monto_centavos: 200000, concepto: 'Retiro a caja fuerte', fecha: retiro.toISOString() }] : [],
      })

      // Cortes de los 12 días anteriores
      for (let atras = 1; atras <= 12; atras++) {
        const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - atras)
        const abre = new Date(dia); abre.setHours(8, 0, 0, 0)
        const cierra = new Date(dia); cierra.setHours(20, 5 + Math.floor(r() * 20), 0, 0)
        const efectivo = todasLasVentas()
          .filter(v => v.sucursal_id === suc.id && v.terminal === terminal && v.estado === 'COMPLETADA'
            && v.fecha >= abre.toISOString() && v.fecha < cierra.toISOString())
          .flatMap(v => v.venta_pagos)
          .filter(p => p.metodo === 'EFECTIVO')
          .reduce((s, p) => s + p.monto_centavos, 0)
        const movimientos = [
          { tipo: 'RETIRO', monto_centavos: Math.min(150000, Math.floor(efectivo / 2)), concepto: 'Retiro a caja fuerte', fecha: new Date(abre.getTime() + 6 * 3600_000).toISOString() },
          ...(r() < 0.3 ? [{ tipo: 'ENTRADA', monto_centavos: 50000, concepto: 'Cambio en monedas', fecha: new Date(abre.getTime() + 2 * 3600_000).toISOString() }] : []),
        ]
        const neto = movimientos.reduce((s, m) => s + (m.tipo === 'RETIRO' ? -m.monto_centavos : m.monto_centavos), 0)
        const esperado = 100000 + efectivo + neto
        const suerte = r()
        const diferencia = suerte < 0.7 ? 0 : suerte < 0.85 ? -Math.round(r() * 60) * 50 : suerte < 0.95 ? Math.round(r() * 20) * 50 : -12000
        turnos.push({
          id: `trn-${suc.id}-${terminal}-${atras}`, sucursal_id: suc.id, estado: 'CERRADO',
          abierto_en: abre.toISOString(), cerrado_en: cierra.toISOString(),
          fondo_inicial_centavos: 100000, efectivo_esperado_centavos: esperado,
          efectivo_contado_centavos: esperado + diferencia, diferencia_centavos: diferencia,
          notas_cierre: diferencia <= -10000 ? 'Faltante por revisar con el cajero' : null,
          cajero: nombre(cajero.id), cerro: nombre((supervisor ?? cajero).id), caja,
          movimientos_caja: movimientos,
        })
      }
    })
  }
  return turnos
}

const todosLosTurnos = () => (turnosGenerados ??= generarTurnos())

export async function listarTurnosAbiertos({ sucursalId } = {}) {
  await espera()
  return todosLosTurnos()
    .filter(t => t.estado === 'ABIERTO').filter(deSucursal(sucursalId))
    .sort((a, b) => b.abierto_en.localeCompare(a.abierto_en))
}

export async function listarCortes({ sucursalId, desde, hasta, pagina: n = 0, porPagina = 50 } = {}) {
  await espera()
  const lista = todosLosTurnos()
    .filter(t => t.estado === 'CERRADO').filter(deSucursal(sucursalId))
    .filter(t => (!desde || t.cerrado_en >= desde) && (!hasta || t.cerrado_en < hasta))
    .sort((a, b) => b.cerrado_en.localeCompare(a.cerrado_en))
  return pagina(lista, n, porPagina)
}

/* ── Inventario ──────────────────────────────────────────── */
let existenciasGeneradas = null

function generarExistencias() {
  const r = azar(4242)
  const lista = []
  for (const suc of SUCURSALES.filter(s => s.activo)) {
    for (const p of PRODUCTOS) {
      const suerte = r()
      const factor = suc.es_almacen ? 6 + r() * 6 : suerte < 0.05 ? r() * 0.4 : suerte < 0.13 ? 0.55 + r() * 0.4 : 1.2 + r() * 2.5
      const existencia = p.unidad === 'KG' ? Math.round(p.minimo * factor * 1000) / 1000 : Math.round(p.minimo * factor)
      lista.push({ producto_id: p.id, sucursal_id: suc.id, existencia })
    }
  }
  return lista
}

const todasLasExistencias = () => (existenciasGeneradas ??= generarExistencias())

const todosLosLimites = () => SUCURSALES.filter(s => s.activo).flatMap(suc =>
  PRODUCTOS.map(p => ({
    id: `lim-${suc.id}-${p.id}`, sucursal_id: suc.id, producto_id: p.id,
    minimo: p.minimo * (suc.es_almacen ? 4 : 1), maximo: p.minimo * (suc.es_almacen ? 12 : 4),
  })),
)

export async function listarProductos() {
  await espera()
  return PRODUCTOS.map(p => ({
    id: p.id, clave: p.clave, nombre: p.nombre, unidad: p.unidad,
    categoria_id: p.cat,
    categorias: CATEGORIAS[p.cat],
    presentaciones: presentacionesDe(p),
  }))
}

export async function listarExistencias({ sucursalId } = {}) {
  await espera()
  return todasLasExistencias().filter(deSucursal(sucursalId))
}

export async function listarLimites({ sucursalId } = {}) {
  await espera()
  return todosLosLimites().filter(deSucursal(sucursalId))
}

function ordenesPendientes() {
  const limites = new Map(todosLosLimites().map(l => [`${l.producto_id}|${l.sucursal_id}`, l]))
  return todasLasExistencias()
    .map(e => ({ e, limite: limites.get(`${e.producto_id}|${e.sucursal_id}`) }))
    .filter(({ e, limite }) => limite && e.existencia < limite.minimo)
    .map(({ e, limite }, i) => ({
      id: `ord-${i + 1}`, sucursal_id: e.sucursal_id, producto_id: e.producto_id,
      cantidad_sugerida: Math.round((limite.maximo - e.existencia) * 1000) / 1000,
      estado: 'PENDIENTE',
      creado_en: new Date(Date.now() - (i + 1) * 3 * 3600_000).toISOString(),
    }))
}

export async function listarOrdenesPendientes() {
  await espera()
  return ordenesPendientes()
}

const MERMAS = [
  ['prd-crema', 'suc-centro', 3, 'Caducidad', 1],        ['prd-oaxaca', 'suc-norte', 1.2, 'Producto dañado', 2],
  ['prd-yogurt', 'suc-sur', 4, 'Caducidad', 4],          ['prd-panela', 'suc-centro', 0.8, 'Mal estado', 6],
  ['prd-mantequi', 'suc-oriente', 2, 'Empaque roto', 9], ['prd-espesa', 'suc-norte', 5, 'Caducidad', 12],
  ['prd-jocoque', 'suc-centro', 2, 'Derrame', 15],       ['prd-manchego', 'suc-sur', 0.65, 'Mal estado', 19],
  ['prd-requeson', 'suc-oriente', 6, 'Caducidad', 23],   ['prd-cotija', 'suc-norte', 0.4, 'Producto dañado', 27],
]

export async function listarMermas({ sucursalId, desde, hasta, pagina: n = 0, porPagina = 100 } = {}) {
  await espera()
  const lista = MERMAS.map(([productoId, sucursal_id, cant, motivo, atras], i) => {
    const p = PRODUCTOS.find(x => x.id === productoId)
    return {
      folio: `MER-${String(MERMAS.length - i).padStart(5, '0')}`,
      fecha: new Date(Date.now() - atras * 24 * 3600_000).toISOString(),
      cantidad: cant, costo_centavos: Math.round(cant * p.precio * 0.62), motivo, sucursal_id,
      productos: { nombre: p.nombre, unidad: p.unidad },
    }
  })
    .filter(deSucursal(sucursalId))
    .filter(m => (!desde || m.fecha >= desde) && (!hasta || m.fecha < hasta))
  return pagina(lista, n, porPagina)
}

/* ── Organización ────────────────────────────────────────── */
export async function listarSucursales() {
  await espera()
  return SUCURSALES.map(({ prefijo: _prefijo, terminales: _terminales, peso: _peso, ...s }) => s)
}

export async function listarUsuarios() {
  await espera()
  return USUARIOS.map(u => ({ ...u })) // copia, como llega de la nube: así la pantalla nota los cambios
}

export async function vincularUsuario(usuarioId) {
  await espera()
  const usuario = USUARIOS.find(u => u.id === usuarioId)
  if (!usuario) throw new Error('El usuario no existe.')
  usuario.auth_user_id = `auth-${usuarioId}`
}

export async function crearPersona({ nombre, usuario, rol, sucursalId }) {
  await espera()
  if (USUARIOS.some(u => u.usuario.toLowerCase() === usuario.toLowerCase())) {
    throw new Error(`El usuario "${usuario}" ya existe.`)
  }
  const nuevo = {
    id: `usr-${Date.now()}`, nombre_completo: nombre, usuario, rol, activo: true, auth_user_id: null,
    sucursal_id: rol === 'ADMINISTRADOR' ? (SUCURSALES.find(s => s.es_almacen)?.id ?? sucursalId) : sucursalId,
  }
  USUARIOS.push(nuevo)
  return { id: nuevo.id, correo: null, es_ruta: false, personal: null }
}

export async function cambiarPuesto(usuarioId, { rol, sucursalId }) {
  await espera()
  Object.assign(USUARIOS.find(u => u.id === usuarioId), { rol, sucursal_id: sucursalId })
}

const METAS = { 'suc-centro': 18000000, 'suc-norte': 16000000, 'suc-sur': 11000000, 'suc-oriente': 12000000 }
const SALDOS = { 'suc-centro': 1250000, 'suc-norte': 845000, 'suc-sur': 0, 'suc-oriente': 2310000 }

export async function listarMetas() {
  await espera()
  return Object.entries(METAS).map(([sucursal_id, meta_centavos]) => ({ sucursal_id, meta_centavos }))
}

export async function listarSaldosCredito() {
  await espera()
  return Object.entries(SALDOS).map(([sucursal_id, saldo_centavos]) => ({ sucursal_id, saldo_centavos }))
}

/* ── Sistema ─────────────────────────────────────────────── */
export async function listarConfiguracion() {
  await espera()
  return [
    { clave: 'alerta.dias_sin_venta', valor: '30' },
    { clave: 'empresa.nombre',        valor: 'Cremerías El Rancho' },
    { clave: 'ticket.mensaje_pie',    valor: '¡Gracias por su compra!' },
  ]
}

const BITACORA = [
  ['VENTA_CANCELADA',  'Canceló una venta de $185.00',               'usr-ana',     'suc-centro',  0.4],
  ['CORTE_CAJA',       'Cerró el turno de Caja 1 sin diferencia',     'usr-ana',     'suc-centro',  13],
  ['SURTIDO_RECIBIDO', 'Recibió surtido del almacén a crédito',       'usr-roberto', 'suc-norte',   20],
  ['MERMA',            'Registró merma: Crema Ácida 1 L × 3',         'usr-maria',   'suc-centro',  26],
  ['USUARIO_ALTA',     'Dio de alta a Elena Vargas como cajera',      'usr-carlos',  'suc-almacen', 49],
  ['PRECIO_CAMBIO',    'Cambió el precio de Queso Oaxaca',            'usr-carlos',  'suc-almacen', 52],
  ['CORTE_CAJA',       'Cerró el turno de Caja 1 con faltante',       'usr-lucia',   'suc-sur',     61],
  ['RETIRO_EFECTIVO',  'Retiro a caja fuerte por $1,500.00',          'usr-pedro',   'suc-sur',     68],
]

export async function listarBitacora({ pagina: n = 0, porPagina = 25 } = {}) {
  await espera()
  const lista = BITACORA.map(([accion, descripcion, usuario_id, sucursal_id, horas], i) => ({
    folio: `BIT-${String(4200 - i).padStart(6, '0')}`,
    fecha: new Date(Date.now() - horas * 3600_000).toISOString(),
    accion, descripcion, usuario_id, sucursal_id,
  }))
  return pagina(lista, n, porPagina)
}

/* ── Equipos que reciben los avisos push ───────────────────── */
let EQUIPOS_PUSH = null
const haceHoras = (h) => new Date(Date.now() - h * 3600_000).toISOString()
const equiposPush = () => (EQUIPOS_PUSH ??= [
  { id: 'eq-1', usuario: 'Carlos Mendoza', dispositivo: 'Chrome en Android', creado_en: haceHoras(24 * 20), ultimo_envio_en: haceHoras(2), ultimo_error: null, es_este: false },
  { id: 'eq-2', usuario: 'Carlos Mendoza', dispositivo: 'Edge en Windows', creado_en: haceHoras(24 * 5), ultimo_envio_en: haceHoras(2), ultimo_error: null, es_este: true },
  { id: 'eq-3', usuario: 'Ana Ruiz', dispositivo: 'Safari en iPhone', creado_en: haceHoras(24 * 40), ultimo_envio_en: null, ultimo_error: '403 BadJwtToken', es_este: false },
])
export async function listarEquiposPush() { await espera(); return equiposPush().map(e => ({ ...e })) }
export async function quitarEquipoPush(id) { await espera(); EQUIPOS_PUSH = equiposPush().filter(e => e.id !== id) }

export async function contarAvisos({ hoy }) {
  await espera()
  const turnos = todosLosTurnos()
  return {
    ordenesPendientes:   ordenesPendientes().length,
    canceladasHoy:       todasLasVentas().filter(v => v.estado === 'CANCELADA' && v.fecha >= hoy).length,
    cortesConDiferencia: turnos.filter(t => t.estado === 'CERRADO' && t.diferencia_centavos !== 0 && t.cerrado_en >= hoy).length,
    cajasAbiertas:       turnos.filter(t => t.estado === 'ABIERTO').length,
    enviosConError:      ENVIOS_CON_ERROR.length,
    chequeosCriticos:    jornadasRuta().filter(j => j._chequeo?.resultado === 'FALLA_CRITICA' && j._chequeo.fecha >= hoy).length,
    ...alertasRuta(jornadasRuta()),
    porContestar:        PEDIDOS_SUCURSALES.filter(p => p.carga?.estado === 'POR_AUTORIZAR').length,
  }
}

/* ── Ventas en ruta (camiones) ───────────────────────────── */
// Con la forma de las vistas y tablas de la migración 20261223090000_venta_en_ruta.sql. En la base cada
// ruta es una sucursal; aquí van aparte para no mezclarlas con las tiendas de los demás ejemplos. El
// vehículo va aparte de la ruta: un día puede salir otro.
const ALMACEN_GPS = [20.5755, -100.3610] // Carretera a Celaya km 4

const VEHICULOS = [
  { id: 'veh-12', numero_economico: 'Eco 12', placas: 'JAL-123-B', marca: 'Isuzu', modelo: 'ELF 400', anio: 2021, kilometraje: 85420, kilometraje_en: null, notas: null, activo: true },
  { id: 'veh-14', numero_economico: 'Eco 14', placas: 'QRO-456-C', marca: 'Hino', modelo: '300', anio: 2019, kilometraje: 132810, kilometraje_en: null, notas: 'Servicio a los 135,000 km', activo: true },
  { id: 'veh-15', numero_economico: 'Eco 15', placas: 'QRO-321-A', marca: 'Isuzu', modelo: 'ELF 300', anio: 2022, kilometraje: 40100, kilometraje_en: null, notas: null, activo: true },
  { id: 'veh-09', numero_economico: 'Eco 9', placas: 'GTO-778-D', marca: 'Nissan', modelo: 'NP300 refrigerada', anio: 2016, kilometraje: 210300, kilometraje_en: null, notas: 'De repuesto', activo: true },
]

const RUTAS = [
  { sucursal_id: 'suc-ruta-norte',   nombre: 'Ruta Norte',   prefijo: 'RNORTE',   vehiculo_id: 'veh-12', activo: true,
    camino: [[20.624, -100.420], [20.635, -100.405], [20.649, -100.397], [20.660, -100.380], [20.672, -100.392]] },
  { sucursal_id: 'suc-ruta-sur',     nombre: 'Ruta Sur',     prefijo: 'RSUR',     vehiculo_id: 'veh-14', activo: true,
    camino: [[20.570, -100.455], [20.582, -100.430], [20.594, -100.410], [20.608, -100.392]] },
  { sucursal_id: 'suc-ruta-oriente', nombre: 'Ruta Oriente', prefijo: 'RORIENTE', vehiculo_id: 'veh-15', activo: true,
    camino: [[20.590, -100.375], [20.604, -100.360], [20.620, -100.345], [20.638, -100.330]] },
]

const TELEFONOS = [
  { id: 'tel-1', terminal: '3F25', nombre: 'Samsung A15', sucursal_id: 'suc-ruta-norte',   activo: true, registrado_en: '2026-10-01T14:00:00Z', minutos: 1,   cuenta: { nombre_completo: 'Camión Norte',   usuario: 'ruta-norte' } },
  { id: 'tel-2', terminal: 'A07C', nombre: 'Moto G24',    sucursal_id: 'suc-ruta-sur',     activo: true, registrado_en: '2026-10-01T14:10:00Z', minutos: 190, cuenta: { nombre_completo: 'Camión Sur',     usuario: 'ruta-sur' } },
  { id: 'tel-3', terminal: '5B91', nombre: null,          sucursal_id: 'suc-ruta-oriente', activo: true, registrado_en: '2026-10-02T13:30:00Z', minutos: 45,  cuenta: { nombre_completo: 'Camión Oriente', usuario: 'ruta-oriente' } },
]

const PUNTOS_CHEQUEO = [
  ['Llantas', 'Presión, desgaste y llanta de refacción', true], ['Frenos', 'Pedal firme, sin ruidos; freno de mano', true],
  ['Luces', 'Faros, calaveras, direccionales e intermitentes', true], ['Aceite de motor', 'Nivel y fugas', false],
  ['Anticongelante', 'Nivel del radiador', false], ['Refrigeración', 'La caja enfría y marca la temperatura correcta', true],
  ['Combustible', 'Tanque suficiente para la ruta', false], ['Documentos', 'Tarjeta de circulación, póliza de seguro y licencia vigentes', true],
  ['Limpieza de la caja', 'Caja y charolas limpias', false], ['Extintor y señalamientos', 'Extintor cargado y triángulos', false],
].map(([nombre, descripcion, critico], i) => ({ id: `punto-${i + 1}`, nombre, descripcion, critico, orden: (i + 1) * 10, activo: true }))
let chequeoBloqueaSalida = false

const PERSONAL_RUTA = [
  { usuario_id: 'usr-ruta-juan',   rol_ruta: 'CHOFER',    sucursal_id: null,               activo: true, usuario: { nombre_completo: 'Juan Pérez',    usuario: 'juan.perez',    activo: true } },
  { usuario_id: 'usr-ruta-carlos', rol_ruta: 'CHOFER',    sucursal_id: null,               activo: true, usuario: { nombre_completo: 'Carlos López',  usuario: 'carlos.lopez',  activo: true } },
  { usuario_id: 'usr-ruta-mario',  rol_ruta: 'CHOFER',    sucursal_id: 'suc-ruta-oriente', activo: true, usuario: { nombre_completo: 'Mario García',  usuario: 'mario.garcia',  activo: true } },
  { usuario_id: 'usr-ruta-rosa',   rol_ruta: 'CHOFER',    sucursal_id: null,               activo: true, usuario: { nombre_completo: 'Rosa Martínez', usuario: 'rosa.martinez', activo: true } },
  { usuario_id: 'usr-ruta-pedro',  rol_ruta: 'ALMACEN',   sucursal_id: null,               activo: true, usuario: { nombre_completo: 'Pedro Gómez',   usuario: 'pedro.gomez',   activo: true } },
]

const PRODUCTOS_RUTA = [
  ['Queso Oaxaca 1 kg', 'PZA', 18500], ['Queso Panela 400 g', 'PZA', 7200], ['Queso Manchego a granel', 'KG', 21000],
  ['Crema ácida 1 L', 'PZA', 6800], ['Mantequilla 200 g', 'PZA', 4500], ['Yogurt natural 1 L', 'PZA', 4800],
]

const vehiculoDe = (id) => VEHICULOS.find(v => v.id === id)
const textoVehiculo = (v) => (v ? `${v.numero_economico} · ${v.placas}` : '—')

// Punto del camino a una fracción `t` del día: sale del almacén, recorre su zona y regresa.
function puntoEn(camino, t) {
  const paradas = [ALMACEN_GPS, ...camino, ALMACEN_GPS]
  const tramo = Math.min(paradas.length - 2, Math.floor(t * (paradas.length - 1)))
  const f = t * (paradas.length - 1) - tramo
  const [a, b] = [paradas[tramo], paradas[tramo + 1]]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}

// Chequeo al salir. `fallas`: nombres de los puntos que salieron mal.
function armarChequeo({ id, chofer, fecha, km, fallas = [] }) {
  const respuestas = PUNTOS_CHEQUEO.map(p => {
    const mal = fallas.includes(p.nombre)
    return { id: `${id}-${p.id}`, punto: p.nombre, critico: p.critico, estado: mal ? 'MAL' : 'BIEN', comentario: mal ? (p.nombre === 'Frenos' ? 'Rechinan al frenar' : 'Revisar en el taller') : null, foto: null, foto_url: null }
  })
  const malas = respuestas.filter(r => r.estado === 'MAL')
  const resultado = malas.some(r => r.critico) ? 'FALLA_CRITICA' : malas.length ? 'CON_FALLAS' : 'BIEN'
  return { id, fecha, kilometraje: km, resultado, notas: null, quien: { nombre_completo: chofer.usuario.nombre_completo }, respuestas }
}

function armarJornada({ ruta, vehiculoId = ruta.vehiculo_id, chofer, salida, horas, cerrada, faltante = 0, sinSenalMin = 0, fallas, sinChequeo = false, semilla }) {
  const r = azar(semilla)
  const inicio = salida.getTime()
  const finPlan = inicio + horas * 3600000
  const fin = cerrada ? finPlan : Math.min(Date.now(), finPlan)
  const jornada_id = `jornada-${ruta.sucursal_id}-${diaLocal(salida)}`
  const vehiculo = vehiculoDe(vehiculoId)
  const en = (ms) => new Date(ms).toISOString()
  const dondeA = (ms) => {
    const [lat, lng] = puntoEn(ruta.camino, (ms - inicio) / (finPlan - inicio))
    return [Number((lat + (r() - 0.5) * 0.0008).toFixed(6)), Number((lng + (r() - 0.5) * 0.0008).toFixed(6))]
  }

  // Un punto cada 3 min; si el teléfono dejó de mandar, el recorrido se corta ahí
  const ultimoGps = fin - sinSenalMin * 60000
  const recorrido = []
  for (let ms = inicio; ms <= ultimoGps; ms += 180000) {
    const [lat, lng] = dondeA(ms)
    recorrido.push({ id: `${jornada_id}-p${recorrido.length}`, lat, lng, precision_m: 8 + Math.round(r() * 20), en: en(ms) })
  }

  const ventas = []
  let n = 0
  for (let ms = inicio + 1200000; ms < fin - 600000; ms += (18 + r() * 22) * 60000) {
    // Un renglón por producto, como lo manda el teléfono (cada toque suma al mismo renglón)
    const elegidos = new Set(Array.from({ length: 1 + Math.floor(r() * 3) }, () => Math.floor(r() * PRODUCTOS_RUTA.length)))
    const renglones = [...elegidos].map(i => {
      const [descripcion, unidad, precio] = PRODUCTOS_RUTA[i]
      const cantidad = unidad === 'KG' ? Math.round((0.25 + r() * 1.5) * 1000) / 1000 : 1 + Math.floor(r() * 4)
      return { descripcion, unidad, cantidad, precio_unitario_centavos: precio, importe_centavos: Math.round(cantidad * precio) }
    })
    const cancelada = r() < 0.06
    const [lat, lng] = dondeA(ms)
    const suerte = r()
    n++
    ventas.push({
      id: `${jornada_id}-v${n}`,
      folio: `${ruta.prefijo}-3F25-${String(semilla * 40 + n).padStart(6, '0')}`,
      fecha: en(ms),
      total_centavos: renglones.reduce((s, x) => s + x.importe_centavos, 0),
      estado: cancelada ? 'CANCELADA' : 'COMPLETADA',
      metodo: r() < 0.78 ? 'EFECTIVO' : 'TRANSFERENCIA',
      ticket: suerte < 0.4 ? 'QR' : suerte < 0.6 ? 'ENVIADO' : suerte < 0.9 ? 'IMPRESO' : 'SIN_TICKET',
      motivo_cancelacion: cancelada ? 'El cliente la regresó' : null,
      lat,
      lng,
      detalle: renglones,
    })
  }
  ventas.reverse()

  // Merma en algunas jornadas, con su valor a precio de venta (como la manda el teléfono)
  const cuantasMermas = semilla % 3 === 0 ? 1 : semilla % 5 === 0 ? 2 : 0
  const mermas = Array.from({ length: cuantasMermas }, (_, i) => {
    const [descripcion, unidad, precio] = PRODUCTOS_RUTA[(semilla + i) % PRODUCTOS_RUTA.length]
    const cantidad = unidad === 'KG' ? 0.75 : 1 + i
    return {
      id: `merma:${jornada_id}-${i}`, fecha: en(inicio + (1 + i) * 5400000), descripcion, cantidad, unidad,
      motivo: i ? 'Se dañó el empaque' : 'Se echó a perder', importe_centavos: Math.round(cantidad * precio),
    }
  })

  const kmSalida = vehiculo.kilometraje - Math.round(semilla % 100) * 90
  const kmCierre = kmSalida + Math.round(40 + horas * 9)
  const chequeo = sinChequeo ? null : armarChequeo({ id: `chequeo-${jornada_id}`, chofer, fecha: en(inicio - 900000), km: kmSalida, fallas })
  const completas = ventas.filter(v => v.estado === 'COMPLETADA')
  const esperado = 50000 + completas.filter(v => v.metodo === 'EFECTIVO').reduce((s, v) => s + v.total_centavos, 0)
  const ultimo = recorrido.at(-1)
  return {
    jornada_id,
    sucursal_id: ruta.sucursal_id,
    ruta: ruta.nombre,
    vehiculo_id: vehiculo.id,
    vehiculo: textoVehiculo(vehiculo),
    chofer_id: chofer.usuario_id,
    chofer: chofer.usuario.nombre_completo,
    salida: en(inicio),
    cierre: cerrada ? en(fin) : null,
    estado: cerrada ? 'CERRADA' : 'EN_RUTA',
    fondo_centavos: 50000,
    km_salida: kmSalida,
    km_cierre: cerrada ? kmCierre : null,
    vendido_centavos: completas.reduce((s, v) => s + v.total_centavos, 0),
    ventas: completas.length,
    canceladas: ventas.length - completas.length,
    efectivo_esperado_centavos: cerrada ? esperado : null,
    efectivo_contado_centavos: cerrada ? esperado - faltante : null,
    // En unas el almacén contó billete por billete; en otras escribió el total de un jalón
    efectivo_desglose: cerrada && semilla % 2 === 1 ? desgloseDemo(esperado - faltante) : null,
    a_cargo_centavos: cerrada ? faltante : null,
    diferencia_centavos: cerrada ? -faltante : null,
    mermas: mermas.length,
    merma_centavos: mermas.reduce((s, m) => s + m.importe_centavos, 0),
    lat: ultimo?.lat ?? null,
    lng: ultimo?.lng ?? null,
    ultima_ubicacion_en: ultimo?.en ?? null,
    chequeo_id: chequeo?.id ?? null,
    chequeo_resultado: chequeo?.resultado ?? null,
    chequeo_fallas: chequeo ? chequeo.respuestas.filter(x => x.estado === 'MAL').length : null,
    _ventas: ventas,
    _recorrido: recorrido,
    _mermas: mermas,
    _chequeo: chequeo,
  }
}

// Como lo cuenta el almacén con "Contar billetes": de mayor a menor; lo que no hace billete, en monedas
function desgloseDemo(total) {
  let resto = total
  const billetes = []
  for (const valor of [100000, 50000, 20000, 10000, 5000, 2000]) {
    const piezas = Math.floor(resto / valor)
    if (piezas) billetes.push({ valor_centavos: valor, piezas })
    resto -= piezas * valor
  }
  return { billetes, monedas_centavos: resto, total_centavos: total }
}

let jornadasGeneradas = null
function jornadasRuta() {
  if (jornadasGeneradas) return jornadasGeneradas
  const [norte, sur, oriente] = RUTAS
  const [juan, carlos, mario] = PERSONAL_RUTA
  const lista = []
  // Hoy: dos camiones en ruta (uno lleva rato sin mandar ubicación y salió con los frenos mal) y uno ya
  // cerrado con faltante. En la Ruta Sur salió el Eco 9 de repuesto, sin chequeo.
  // Si es muy temprano, la salida se recorre para que ya lleven un par de horas.
  const hoy = inicioDelDia()
  const salidaHoy = (h) => new Date(Math.min(hoy.getTime() + h * 3600000, Date.now() - 2 * 3600000))
  lista.push(armarJornada({ ruta: norte, chofer: juan, salida: salidaHoy(7.5), horas: 8, cerrada: false, semilla: 11 }))
  lista.push(armarJornada({ ruta: oriente, chofer: mario, salida: salidaHoy(8), horas: 8, cerrada: false, sinSenalMin: 45, fallas: ['Frenos'], semilla: 12 }))
  lista.push(armarJornada({ ruta: sur, vehiculoId: 'veh-09', chofer: carlos, salida: salidaHoy(6.5), horas: 1.8, cerrada: true, faltante: 18500, sinChequeo: true, semilla: 13 }))
  // La semana anterior, todas cerradas
  for (let d = 1; d <= 6; d++) {
    const dia = sumarDias(hoy, -d)
    const salida = (h) => new Date(dia.getTime() + h * 3600000)
    lista.push(armarJornada({ ruta: norte, chofer: juan, salida: salida(7.5), horas: 6.5, cerrada: true, faltante: d === 3 ? 4500 : 0, fallas: d === 2 ? ['Limpieza de la caja'] : [], semilla: 100 + d }))
    lista.push(armarJornada({ ruta: sur, chofer: carlos, salida: salida(7), horas: 6, cerrada: true, semilla: 200 + d }))
    if (d % 2) lista.push(armarJornada({ ruta: oriente, chofer: mario, salida: salida(8), horas: 5.5, cerrada: true, faltante: d === 5 ? 12000 : 0, semilla: 300 + d }))
  }
  jornadasGeneradas = lista
  return lista
}

const sinInternos = ({ _ventas: _v, _recorrido: _r, _mermas: _m, _chequeo: _c, ...j }) => j

export async function listarJornadas({ desde, hasta, sucursalId } = {}) {
  await espera()
  return jornadasRuta()
    .filter(j => j.estado === 'EN_RUTA' || ((!desde || j.salida >= desde) && (!hasta || j.salida < hasta)))
    .filter(deSucursal(sucursalId))
    .sort((a, b) => b.salida.localeCompare(a.salida))
    .map(sinInternos)
}

export async function listarVentasDeJornada(jornadaId) {
  await espera()
  return jornadasRuta().find(j => j.jornada_id === jornadaId)?._ventas ?? []
}

export async function buscarVentaRuta(q) {
  await espera()
  const t = q.toLowerCase()
  return jornadasRuta().flatMap(j => j._ventas.filter(v => v.folio.toLowerCase().includes(t))
    .map(v => ({ id: v.id, folio: v.folio, fecha: v.fecha, total_centavos: v.total_centavos, estado: v.estado, jornada_id: j.jornada_id, jornada: sinInternos(j) }))).slice(0, 10)
}

export async function listarMermasDeJornada(jornadaId) {
  await espera()
  return jornadasRuta().find(j => j.jornada_id === jornadaId)?._mermas ?? []
}

export async function listarRecorrido(jornadaId) {
  await espera()
  return jornadasRuta().find(j => j.jornada_id === jornadaId)?._recorrido ?? []
}

export async function obtenerChequeo(chequeoId) {
  await espera()
  const j = jornadasRuta().find(x => x.chequeo_id === chequeoId)
  return j?._chequeo ? { ...j._chequeo, vehiculo: { numero_economico: j.vehiculo } } : null
}

export async function listarRutas() {
  await espera()
  const hace = (min) => new Date(Date.now() - min * 60000).toISOString()
  return RUTAS.map(({ camino: _camino, ...ru }) => {
    const v = vehiculoDe(ru.vehiculo_id)
    return {
      ...ru,
      sucursal: { nombre: ru.nombre },
      vehiculo: v ? { numero_economico: v.numero_economico, placas: v.placas } : null,
      telefonos: TELEFONOS.filter(t => t.sucursal_id === ru.sucursal_id).map(({ minutos, ...t }) => ({ ...t, ultimo_contacto: hace(minutos) })),
    }
  })
}

// Las mismas reglas que ruta_guardar: prefijo de 2 a 10 letras o números, sin repetirse.
export async function guardarRuta({ sucursalId, nombre, prefijo, vehiculoId, activo }) {
  await espera()
  const p = String(prefijo ?? '').trim().toUpperCase()
  if (!/^[A-Z0-9]{2,10}$/.test(p)) throw new Error('El prefijo lleva de 2 a 10 letras o números, sin espacios')
  if (RUTAS.some(ru => ru.prefijo === p && ru.sucursal_id !== sucursalId)) throw new Error('Ese prefijo ya lo usa otra ruta')
  const existente = RUTAS.find(ru => ru.sucursal_id === sucursalId)
  const datos = { prefijo: p, vehiculo_id: vehiculoId || null, activo }
  if (existente) {
    Object.assign(existente, datos, nombre?.trim() ? { nombre: nombre.trim() } : {})
    return existente.sucursal_id
  }
  const id = sucursalId || `suc-ruta-${p.toLowerCase()}`
  RUTAS.push({ sucursal_id: id, nombre: nombre?.trim() || SUCURSALES.find(s => s.id === sucursalId)?.nombre || p, ...datos, camino: RUTAS[0].camino })
  return id
}

export async function cambiarTelefono(id, activo) {
  await espera()
  const t = TELEFONOS.find(x => x.id === id)
  if (t) t.activo = activo
}

export async function listarVehiculos() {
  await espera()
  const jornadas = jornadasRuta().filter(j => j._chequeo).sort((a, b) => b.salida.localeCompare(a.salida))
  return VEHICULOS.map(v => {
    const j = jornadas.find(x => x.vehiculo_id === v.id)
    return { ...v, ultimo_chequeo: j ? { id: j.chequeo_id, vehiculo_id: v.id, fecha: j._chequeo.fecha, resultado: j._chequeo.resultado } : null }
  })
}

export async function guardarVehiculo({ id, numeroEconomico, placas, marca, modelo, anio, kilometraje, notas, activo }) {
  await espera()
  const pl = String(placas ?? '').trim().toUpperCase()
  if (VEHICULOS.some(v => v.placas === pl && v.id !== id)) throw new Error(`Ya hay un vehículo con las placas ${pl}`)
  const datos = {
    numero_economico: numeroEconomico.trim(), placas: pl, marca: marca || null, modelo: modelo || null,
    anio: anio === '' || anio == null ? null : Number(anio), notas: notas || null, activo,
  }
  if (kilometraje !== '' && kilometraje != null) Object.assign(datos, { kilometraje: Number(kilometraje), kilometraje_en: new Date().toISOString() })
  const v = VEHICULOS.find(x => x.id === id)
  if (v) Object.assign(v, datos)
  else VEHICULOS.push({ id: `veh-${Date.now()}`, kilometraje: 0, kilometraje_en: null, ...datos })
}

export async function listarPuntosChequeo() {
  await espera()
  return { puntos: PUNTOS_CHEQUEO.map(p => ({ ...p })), bloqueaSalida: chequeoBloqueaSalida }
}

export async function guardarPuntoChequeo({ id, nombre, descripcion, critico, activo }) {
  await espera()
  const n = nombre.trim()
  if (PUNTOS_CHEQUEO.some(p => p.nombre.toLowerCase() === n.toLowerCase() && p.id !== id)) throw new Error(`Ya hay un punto llamado ${n}`)
  const p = PUNTOS_CHEQUEO.find(x => x.id === id)
  const datos = { nombre: n, descripcion: descripcion || null, critico, activo }
  if (p) Object.assign(p, datos)
  else PUNTOS_CHEQUEO.push({ id: `punto-${Date.now()}`, orden: PUNTOS_CHEQUEO.length * 10 + 10, ...datos })
}

export async function configurarChequeo(bloquea) {
  await espera()
  chequeoBloqueaSalida = bloquea
}

// Un envío que no se pudo registrar: el teléfono vendió un producto que en la nube no existe.
const ENVIOS_CON_ERROR = [
  { id: 'envio-err-1', tipo: 'VENTA', creado_en: new Date(Date.now() - 95 * 60000).toISOString(), recibido_en: new Date(Date.now() - 90 * 60000).toISOString(),
    error: 'No existe el producto 6f1c… (renglón 2)', intentos: 1, sucursal: { nombre: 'Ruta Oriente' } },
]

export async function listarEnviosConError() {
  await espera()
  return ENVIOS_CON_ERROR.map(e => ({ ...e }))
}

export async function cancelarVentaRuta(id, motivo) {
  await espera()
  if (!String(motivo ?? '').trim()) throw new Error('Escribe por qué se cancela')
  for (const j of jornadasRuta()) {
    const v = j._ventas.find(x => x.id === id)
    if (!v) continue
    if (v.estado === 'CANCELADA') return 'YA_CANCELADA'
    v.estado = 'CANCELADA'; v.motivo_cancelacion = motivo.trim()
    j.canceladas = (j.canceladas ?? 0) + 1; j.ventas = Math.max(0, (j.ventas ?? 1) - 1)
    j.vendido_centavos -= v.total_centavos
    if (v.metodo === 'EFECTIVO' && j.efectivo_esperado_centavos != null) j.efectivo_esperado_centavos -= v.total_centavos
    return 'CANCELADA'
  }
  throw new Error('No existe esa venta')
}

const hora0 = (h) => { const d = new Date(); d.setHours(h, 0, 0, 0); return d.toISOString() }
const PEDIDOS_SUCURSALES = [
  { id: 'ped-1', folio: 'SUR-000131', fecha: hora0(6), notas: null, sucursal: 'Sucursal Centro', productos: 3, ruta: 'Ruta Norte', tomado_en: hora0(7), recibido_en: hora0(9), con_diferencia: false },
  { id: 'ped-2', folio: 'SUR-000132', fecha: hora0(6), notas: 'Entregar antes de las 12', sucursal: 'Sucursal Norte', productos: 2, ruta: 'Ruta Norte', tomado_en: hora0(7), recibido_en: null, con_diferencia: null },
  { id: 'ped-3', folio: 'SUR-000133', fecha: hora0(6), notas: null, sucursal: 'Sucursal Sur', productos: 5, ruta: 'Ruta Sur', tomado_en: hora0(7), recibido_en: hora0(10), con_diferencia: true },
  { id: 'ped-4', folio: 'SUR-000134', fecha: hora0(8), notas: null, sucursal: 'Sucursal Oriente', productos: 4, ruta: null, tomado_en: null, recibido_en: null, con_diferencia: null },
  { id: 'ped-5', folio: 'SUR-000135', fecha: hora0(8), notas: null, sucursal: 'Sucursal Jardines', productos: 4, ruta: 'Ruta Norte', tomado_en: hora0(8), recibido_en: null, con_diferencia: null, fallo: null,
    carga: { id: 'carga-5', estado: 'POR_AUTORIZAR', chofer: 'Carlos López', nota: null, diferencias: [{ detalle_id: 'd1', nombre: 'Queso Panela 400 g', unidad: 'PZA', pedida: 12, cargada: 10, motivo: 'Está dañado', caducado: false }] } },
  { id: 'ped-6', folio: 'SUR-000136', fecha: hora0(7), notas: null, sucursal: 'Ruta Sur', productos: 8, ruta: 'Ruta Sur', para_vender: true, tomado_en: null, recibido_en: null, con_diferencia: null, fallo: null, carga: null },
]
export async function decidirCarga(id, autorizar, nota) {
  await espera()
  const p = PEDIDOS_SUCURSALES.find(x => x.carga?.id === id)
  p.carga = { ...p.carga, estado: autorizar ? 'AUTORIZADA' : 'RECHAZADA', nota: nota || null }
  return p.carga.estado
}
export async function listarPedidosSucursales() {
  await espera()
  return PEDIDOS_SUCURSALES.map(p => ({ ...p }))
}

export async function reprocesarEnvio(id) {
  await espera()
  const e = ENVIOS_CON_ERROR.find(x => x.id === id)
  if (e) e.intentos++
  return { estado: 'ERROR', error: e?.error ?? 'No existe el envío' }
}

export async function listarPersonalRuta() {
  await espera()
  return PERSONAL_RUTA.map(p => ({ ...p }))
}

// Las mismas reglas que ruta_guardar_personal: PIN de 4 números, obligatorio al dar o devolver el
// acceso. Se puede repetir entre personas (en el teléfono se elige primero a la persona).
export async function guardarPersonalRuta({ usuarioId, rol, sucursalId, pin }) {
  await espera()
  const existente = PERSONAL_RUTA.find(p => p.usuario_id === usuarioId)
  if (!pin && !existente?.activo) throw new Error('Asigna un PIN de 4 números (es obligatorio al dar o devolver el acceso)')
  if (pin && !/^\d{4}$/.test(pin)) throw new Error('El PIN son 4 números')
  if (existente) {
    Object.assign(existente, { rol_ruta: rol, sucursal_id: sucursalId || null, activo: true })
    return
  }
  const u = USUARIOS.find(x => x.id === usuarioId)
  PERSONAL_RUTA.push({
    usuario_id: usuarioId, rol_ruta: rol, sucursal_id: sucursalId || null, activo: true,
    usuario: { nombre_completo: u?.nombre_completo ?? '—', usuario: u?.usuario ?? '', activo: true },
  })
}

export async function quitarPersonalRuta(usuarioId) {
  await espera()
  const p = PERSONAL_RUTA.find(x => x.usuario_id === usuarioId)
  if (p) p.activo = false
}


/* ── Compras a proveedores ───────────────────────────────── */
const PROVEEDORES = [
  { id: 'prv-norte', nombre: 'Lácteos del Norte' },
  { id: 'prv-bajio', nombre: 'Distribuidora Láctea Bajío' },
  { id: 'prv-crema', nombre: 'Cremería Industrial' },
]
let comprasGeneradas = null

function generarCompras() {
  const r = azar(31)
  const hoy = inicioDelDia()
  return Array.from({ length: 14 }, (_, i) => {
    const proveedor = PROVEEDORES[Math.floor(r() * PROVEEDORES.length)]
    const fecha = sumarDias(hoy, -i * 2 - 1)
    fecha.setHours(9, Math.floor(r() * 60), 0, 0)
    const renglones = [...PRODUCTOS].sort(() => r() - 0.5).slice(0, 2 + Math.floor(r() * 4)).map((p, n) => {
      const pagadas = 10 + Math.floor(r() * 30)
      const costo = Math.round(p.precio * 0.72)
      return {
        id: `cmd-${i}-${n}`, renglon: n + 1, cantidad_pagada: pagadas, cantidad_bonificada: r() < 0.2 ? 2 : 0,
        costo_unitario_centavos: costo, importe_centavos: pagadas * costo,
        productos: { nombre: p.nombre, unidad: p.unidad }, presentaciones: null,
      }
    })
    return {
      id: `cmp-${i}`, folio: `COM-A7AA-${String(14 - i).padStart(6, '0')}`, fecha: fecha.toISOString(),
      documento: r() < 0.8 ? `F-${1200 + i * 7}` : null, notas: null,
      total_centavos: renglones.reduce((s, x) => s + x.importe_centavos, 0),
      proveedor_id: proveedor.id, proveedores: { nombre: proveedor.nombre },
      compra_detalle: renglones,
    }
  })
}

const todasLasCompras = () => (comprasGeneradas ??= generarCompras())

export async function listarCompras({ desde, hasta } = {}) {
  await espera()
  const filas = todasLasCompras().filter(c => (!desde || c.fecha >= desde) && (!hasta || c.fecha < hasta))
  return { filas, total: filas.length, truncado: false }
}

export async function listarRenglonesCompra(compraId) {
  await espera()
  return todasLasCompras().find(c => c.id === compraId)?.compra_detalle ?? []
}

/* ── Gastos y nómina ─────────────────────────────────────── */
const GASTOS_FIJOS = [['RENTA', 'Renta', 850000], ['ELECTRICIDAD', 'Recibo de luz', 240000], ['INTERNET', 'Internet', 59900]]

function gastosDeEjemplo() {
  const hoy = new Date()
  const filas = []
  for (let m = 0; m < 3; m++) {
    SUCURSALES.filter(s => s.activo && !s.es_almacen && s.tipo !== 'RUTA').forEach((s, i) => {
      const agregar = (n, categoria, tipo, concepto, monto) => {
        const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - m, 1 + n, 10)
        if (fecha > hoy) return
        filas.push({ id: `gas-${m}-${s.id}-${n}`, folio: `GAS-A7AA-${String(filas.length + 1).padStart(6, '0')}`, sucursal_id: s.id,
          fecha: fecha.toISOString(), categoria, tipo, concepto, monto_centavos: monto, nota: null })
      }
      GASTOS_FIJOS.forEach(([categoria, concepto, monto], n) => agregar(n, categoria, 'FIJO', concepto, Math.round(monto * (1 - i * 0.12))))
      if (i % 2 === 0) agregar(4, 'TRANSPORTE', 'VARIABLE', 'Gasolina de la camioneta', 65000 + m * 5000)
    })
  }
  return filas.sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
}

export async function listarGastos({ desde, hasta, sucursalId } = {}) {
  await espera()
  const filas = gastosDeEjemplo().filter(g => g.fecha >= desde && g.fecha < hasta && (!sucursalId || g.sucursal_id === sucursalId))
  return { filas, total: filas.length, truncado: false }
}

export async function listarNomina({ primerDia, ultimoDia, sucursalId } = {}) {
  await espera()
  const lunes = inicioDelDia()
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7))
  const filas = []
  for (let n = 0; n < 13; n++) {
    const semana = diaLocal(sumarDias(lunes, -7 * n))
    if (semana < primerDia || semana > ultimoDia) continue
    USUARIOS.filter(u => ['SUPERVISOR', 'CAJERO'].includes(u.rol) && (!sucursalId || u.sucursal_id === sucursalId)).forEach(u => filas.push({
      id: `nom-${n}-${u.id}`, sucursal_id: u.sucursal_id, usuario_id: u.id, semana_inicio: semana,
      salario_centavos: u.rol === 'SUPERVISOR' ? 210000 : 165000, comida_centavos: 25000, usuarios: { nombre_completo: u.nombre_completo },
    }))
  }
  return { filas, total: filas.length, truncado: false }
}

// Lo de las semanas que ya terminaron está pagado; la de ahora y la anterior del último de la lista, no
export async function listarSueldosPagados({ primerDia, ultimoDia, sucursalId } = {}) {
  const { filas } = await listarNomina({ primerDia, ultimoDia, sucursalId })
  return filas.filter(n => !n.id.startsWith('nom-0-') && n.id !== 'nom-1-usr-jose')
    .map(n => ({ id: `pago-${n.id}`, usuario_id: n.usuario_id, sucursal_id: n.sucursal_id, periodo_inicio: n.semana_inicio, importe_centavos: n.salario_centavos + n.comida_centavos }))
}

export async function listarQuienGana({ desde, hasta } = {}) {
  await espera()
  const dias = Math.max(1, Math.round((new Date(Math.min(new Date(hasta), Date.now())) - new Date(desde)) / 86400000))
  return SUCURSALES.filter(s => s.activo && !s.es_almacen).map(s => {
    const venta = Math.round(dias * 612000 * (s.peso ?? 0.7))
    return { sucursal_id: s.id, sucursal: s.nombre, es_ruta: false, venta_centavos: venta, ganancia_centavos: Math.round(venta * 0.24),
      almacen_centavos: Math.round(venta * 0.08), recibido_centavos: Math.round(venta * 0.09) }
  })
}

/* ── Gasolina y promociones ──────────────────────────────── */
export async function listarCombustible() {
  await espera()
  const filas = VEHICULOS.slice(0, 3).flatMap((v, i) => Array.from({ length: 8 }, (_, n) => ({
    id: `gsl-${v.id}-${n}`, fecha: diaLocal(sumarDias(new Date(), -(n * 7 + i))), vehiculo_id: v.id, vehiculo: textoVehiculo(v),
    kilometraje: v.kilometraje - n * (420 + i * 30), litros: 52 + i * 6, importe_centavos: 124800 + i * 14400, responsable: 'Raúl Mendoza',
  })))
  return { filas, total: filas.length, truncado: false }
}

export async function listarPromociones() {
  await espera()
  const dia = (n) => diaLocal(sumarDias(new Date(), n))
  const promo = (id, nombre, resto) => ({ id, sucursal_id: null, tipo: 'DESCUENTO_PCT', descuento_pct: null, precio_centavos: null,
    vigente_desde: dia(-2), vigente_hasta: dia(5), productos: { nombre }, presentaciones: null, ...resto })
  return [
    promo('promo-1', 'Queso Panela', { descuento_pct: 10 }),
    promo('promo-2', 'Crema Ácida 1 L', { tipo: 'PRECIO_FIJO', precio_centavos: 3300, sucursal_id: 'suc-centro', presentaciones: { nombre: 'Pieza' } }),
  ]
}
