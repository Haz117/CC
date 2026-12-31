import { useEffect, useRef } from 'react'
import { NavLink, useMatch, useResolvedPath } from 'react-router-dom'
import { X, LogOut } from 'lucide-react'
import { useAuth } from '../auth/contexto'
import { PAGINAS, etiquetaRol } from '../lib/navegacion'
import { iniciales } from '../utils/fmt'
import { useSincronizacion } from '../lib/sincronizacion'
import Logo from './Logo'

// Menú lateral claro, igual al del sistema de la caja.
const C = {
  border:  '#EFE8E1',
  text:    '#20242A',
  sub:     '#3B4350',
  icono:   '#6B7480',
  orange:  '#B45309',
  activo:  '#843C06',   // texto de la pantalla abierta
  tintA:   '#FFF1E5',   // fondo del ítem activo
  chip:    '#FBF8F5',   // recuadro de la persona
  hover:   '#FBF4EE',
}

// Agrupa las páginas por sección, conservando el orden del menú.
function agrupar() {
  const grupos = []
  for (const pagina of PAGINAS) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.label === pagina.grupo) ultimo.items.push(pagina)
    else grupos.push({ label: pagina.grupo, items: [pagina] })
  }
  return grupos
}

const GRUPOS = agrupar()

function NavItem({ path, icon: Icon, label, hace, globo, abierto, onClose }) {
  const resolved = useResolvedPath(path)
  const isActive = !!useMatch({ path: resolved.pathname, end: true })
  // En pantallas bajitas el menú no cabe entero: la pantalla abierta siempre queda a la vista
  const renglon = useRef(null)
  useEffect(() => { if (isActive) renglon.current?.scrollIntoView({ block: 'nearest' }) }, [isActive])

  return (
    <NavLink
      ref={renglon}
      to={path}
      // Con el menú abierto hay una entrada de más en el historial (lib/atras.js): la pantalla nueva toma su lugar
      replace={abierto}
      onClick={onClose}
      aria-current={isActive ? 'page' : undefined}
      title={hace}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 12px', borderRadius: 10,
        background: isActive ? C.tintA : 'transparent',
        textDecoration: 'none',
        position: 'relative',
        boxShadow: isActive ? 'inset 3px 0 0 #B45309' : 'none',
        transition: 'background .15s',
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = C.hover }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
    >
      <Icon size={18} aria-hidden="true" style={{ color: isActive ? C.orange : C.icono, flexShrink: 0 }} strokeWidth={isActive ? 2.2 : 1.8} />

      <span style={{
        flex: 1, fontSize: 13, fontWeight: isActive ? 700 : 500,
        color: isActive ? C.activo : C.sub,
        transition: 'color .15s',
      }}>
        {label}
      </span>

      {globo && (
        <span style={{
          fontSize: 11, fontWeight: 700, color: globo.rojo ? '#fff' : '#475263',
          background: globo.rojo ? '#B45309' : '#EEF0F3', padding: '2px 6px',
          borderRadius: 99, lineHeight: 1.4,
        }}>
          {globo.n}
        </span>
      )}
    </NavLink>
  )
}

export default function Sidebar({ open, onClose, ancha, globos = {} }) {
  const cerrar = useRef(null)
  const regreso = useRef(null)
  const { perfil, preguntarSalida } = useAuth()
  const groups = GRUPOS
  const rol = etiquetaRol(perfil?.rol)
  const { enLinea } = useSincronizacion()

  // Al abrirse como ventana el teclado entra al menú; al cerrarse vuelve al botón que lo abrió
  useEffect(() => {
    if (ancha || !open) return
    regreso.current = document.activeElement
    cerrar.current?.focus({ preventScroll: true })
    return () => requestAnimationFrame(() => {
      if (document.activeElement === document.body || document.activeElement?.closest('aside')) regreso.current?.focus?.({ preventScroll: true })
    })
  }, [open, ancha])

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 lg:hidden"
        style={{
          background: open ? 'rgba(20,10,6,.5)' : 'transparent',
          pointerEvents: open ? 'auto' : 'none',
          transition: 'background .25s',
        }}
        onClick={onClose}
      />

      {/* Panel */}
      <aside
        inert={!open && !ancha}
        className="fixed top-0 left-0 h-full z-40 flex flex-col w-72 lg:translate-x-0 app-sidebar"
        style={{
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform .28s cubic-bezier(.4,0,.2,1)',
          background: '#fff',
          borderRight: `1px solid ${C.border}`,
          boxShadow: open ? '8px 0 32px rgba(0,0,0,.18)' : 'none',
        }}
      >

        {/* Logo */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 16px', height: 64, flexShrink: 0,
          borderBottom: `1px solid ${C.border}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Logo size={36} style={{ flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.2 }}>Cremería</p>
              <p style={{ fontSize: 12, color: '#59636F', marginTop: 1 }}>{perfil?.sucursal || rol}</p>
            </div>
          </div>

          <button
            ref={cerrar}
            onClick={onClose}
            aria-label="Cerrar menú"
            className="xl:hidden! boton-toque"
            style={{
              width: 44, height: 44, borderRadius: 10, flexShrink: 0, marginRight: -8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: C.icono, transition: 'background .15s, color .15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = C.hover; e.currentTarget.style.color = C.text }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = C.icono }}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Nav */}
        <nav aria-label="Navegación principal" style={{ flex: 1, overflowY: 'auto', padding: '12px 10px' }}>
          {groups.map((group, gi) => (
            <div key={gi} style={{ marginTop: gi > 0 ? 20 : 0 }}>
              {group.label && (
                <p style={{
                  fontSize: 12, fontWeight: 600, color: '#6B7480',
                  padding: '0 12px', marginBottom: 6,
                }}>
                  {group.label}
                </p>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {group.items.map(item => <NavItem key={item.path} {...item} globo={globos[item.path]} abierto={open} onClose={onClose} />)}
              </div>
            </div>
          ))}
        </nav>

        {/* User + Logout */}
        <div style={{
          padding: '12px 10px', flexShrink: 0,
          borderTop: `1px solid ${C.border}`,
          display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          {/* En la computadora la persona ya sale arriba a la derecha */}
          <div className="flex lg:hidden" style={{
            alignItems: 'center', gap: 10,
            padding: '10px 12px', borderRadius: 10,
            background: C.chip, border: `1px solid ${C.border}`,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
              background: '#20252B',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: '#fff',
            }}>
              {iniciales(perfil?.nombre)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: C.text, lineHeight: 1.2 }}
                className="truncate">
                {perfil?.nombre}
              </p>
              <p style={{ fontSize: 12, color: '#59636F', marginTop: 1 }}
                className="truncate">
                {rol} · <span style={enLinea ? undefined : { color: '#B42318' }}>{enLinea ? 'en línea' : 'sin conexión'}</span>
              </p>
            </div>
          </div>

          <button
            onClick={() => { onClose(); preguntarSalida() }}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 10, cursor: 'pointer',
              background: '#fff', border: '1px solid #E6DED6',
              color: '#B42318', fontFamily: 'inherit', textAlign: 'left',
              fontSize: 13, fontWeight: 600, transition: 'background .15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#FDEEEC' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
          >
            <LogOut size={15} style={{ flexShrink: 0 }} />
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  )
}
