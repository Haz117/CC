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
  { path: '/dashboard',      label: 'Inicio',                             icon: House,        grupo: null },
  { path: '/compras',        label: 'Compras',                            icon: ShoppingBag,  grupo: 'Almacén' },
  { path: '/inventario',     label: 'Inventario',                         icon: Package,      grupo: 'Almacén' },
  { path: '/rutas',          label: 'Rutas y camiones', corto: 'Rutas',   icon: Map,          grupo: 'Almacén' },
  { path: '/distribuidores', label: 'Choferes',                           icon: Truck,        grupo: 'Almacén' },
  { path: '/descarga-choferes', label: 'App del teléfono', corto: 'App',  icon: Smartphone,   grupo: 'Almacén' },
  { path: '/ventas',         label: 'Ventas',                             icon: ReceiptText,  grupo: 'Ventas y dinero' },
  { path: '/cajas',          label: 'Cortes de caja', corto: 'Cortes',    icon: Calculator,   grupo: 'Ventas y dinero' },
  { path: '/gastos',         label: 'Gastos y sueldos', corto: 'Gastos',  icon: HandCoins,    grupo: 'Ventas y dinero' },
  { path: '/reportes',       label: 'Reportes',                           icon: BarChart3,    grupo: 'Ventas y dinero' },
  { path: '/sucursales',     label: 'Sucursales',                         icon: Store,        grupo: 'Configuración' },
  { path: '/usuarios',       label: 'Usuarios',                           icon: Users,        grupo: 'Configuración' },
  { path: '/configuracion',  label: 'Mi cuenta y bitácora', corto: 'Cuenta', icon: Settings,   grupo: 'Configuración' },
  { path: '/guia',           label: 'Guía',                               icon: BookOpen,     grupo: 'Configuración' },
]

export const tituloDe = (path) => PAGINAS.find(p => p.path === path)?.label ?? ''
