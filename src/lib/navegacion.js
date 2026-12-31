import {
  House, Store, Calculator, Users, Package, ReceiptText,
  Truck, Map, ShoppingBag, BarChart3, Settings, Smartphone, BookOpen, HandCoins,
} from 'lucide-react'

// Roles de las personas en la base: los usan las cajas. A la app web solo entra el administrador.
export const ROL = { ADMIN: 'ADMINISTRADOR', SUPERVISOR: 'SUPERVISOR', CAJERO: 'CAJERO' }
export const ROLES = [ROL.ADMIN, ROL.SUPERVISOR, ROL.CAJERO]

const ETIQUETA_ROL = { ADMINISTRADOR: 'Administrador', SUPERVISOR: 'Supervisor', CAJERO: 'Cajero' }
export const etiquetaRol = (rol) => ETIQUETA_ROL[rol] ?? rol ?? '—'

export const esAdmin = (perfil) => perfil?.rol === ROL.ADMIN

/* Pantallas de la app, con los mismos nombres, orden y grupos que el menú del sistema de la caja:
   quien conoce uno encuentra las cosas en el otro. Es de consulta y solo para el administrador. */
export const PAGINAS = [
  { path: '/dashboard',      label: 'Inicio',                             icon: House,        grupo: null, hace: 'Lo que está pasando ahora: ventas, cajas, camiones y pendientes' },
  { path: '/compras',        label: 'Compras',                            icon: ShoppingBag,  grupo: 'Almacén', hace: 'Lo que se le compró a cada proveedor' },
  { path: '/inventario',     label: 'Inventario',                         icon: Package,      grupo: 'Almacén', hace: 'Cuánto hay de cada producto y qué falta' },
  { path: '/rutas',          label: 'Rutas y camiones', corto: 'Rutas',   icon: Map,          grupo: 'Almacén', hace: 'Dónde andan los camiones, qué vendieron y qué entregan' },
  { path: '/distribuidores', label: 'Choferes',                           icon: Truck,        grupo: 'Almacén', hace: 'Quién maneja, cuánto vendió y su PIN' },
  { path: '/descarga-choferes', label: 'App del teléfono', corto: 'App',  icon: Smartphone,   grupo: 'Almacén', hace: 'El código para instalar la app en el teléfono del camión' },
  { path: '/ventas',         label: 'Ventas',                             icon: ReceiptText,  grupo: 'Ventas y dinero', hace: 'Todas las ventas de las cajas, con su ticket' },
  { path: '/cajas',          label: 'Cortes de caja', corto: 'Cortes',    icon: Calculator,   grupo: 'Ventas y dinero', hace: 'Si a cada caja le faltó o le sobró dinero, y si está conectada' },
  { path: '/gastos',         label: 'Gastos y sueldos', corto: 'Gastos',  icon: HandCoins,    grupo: 'Ventas y dinero', hace: 'Lo que se paga en cada tienda: renta, luz, sueldos' },
  { path: '/reportes',       label: 'Reportes',                           icon: BarChart3,    grupo: 'Ventas y dinero', hace: 'Los números por periodo, listos para Excel' },
  { path: '/sucursales',     label: 'Sucursales',                         icon: Store,        grupo: 'Configuración', hace: 'Cómo va cada tienda contra su meta' },
  { path: '/usuarios',       label: 'Usuarios',                           icon: Users,        grupo: 'Configuración', hace: 'Quién usa el sistema y quién entra a esta página' },
  { path: '/configuracion',  label: 'Mi cuenta e historial', corto: 'Cuenta', icon: Settings,   grupo: 'Configuración', hace: 'Tu contraseña y lo que ha hecho cada quien' },
  { path: '/guia',           label: 'Guía',                               icon: BookOpen,     grupo: 'Configuración', hace: 'Cómo hacer cada cosa, paso a paso' },
]

export const tituloDe = (path) => PAGINAS.find(p => p.path === path)?.label ?? ''
