import { NavLink, useMatch, useResolvedPath } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { PAGINAS } from '../lib/navegacion'

// Las cuatro pestañas del móvil, en orden de preferencia; el resto del menú queda en "Más".
// Rutas va a un toque: el administrador sigue a los camiones (y sus alertas) desde el teléfono.
const PREFERIDAS = ['/dashboard', '/rutas', '/ventas', '/inventario', '/cajas']

function BottomTab({ path, icon: Icon, label, badge = 0 }) {
  const resolved = useResolvedPath(path)
  const isActive = !!useMatch({ path: resolved.pathname, end: true })

  return (
    <NavLink
      to={path}
      aria-current={isActive ? 'page' : undefined}
      className="flex flex-col items-center justify-center gap-1 py-2 relative"
      style={{ color: isActive ? '#B45309' : '#59636F', minHeight: 56, WebkitTapHighlightColor: 'transparent' }}
    >
      {/* Active indicator */}
      {isActive && <span style={{ position:'absolute', top:0, left:'50%', transform:'translateX(-50%)', width:24, height:3, borderRadius:'0 0 4px 4px', background:'#B45309' }} />}

      {/* Icon pill con badge */}
      <div style={{ position: 'relative' }}>
        <div className="flex items-center justify-center rounded-2xl transition-all duration-200"
          style={{ width:48, height:30, background: isActive ? 'rgba(180,83,9,.12)' : 'transparent', transform: isActive ? 'scale(1.06)' : 'scale(1)' }}>
          <Icon size={isActive ? 20 : 19} style={{ color: isActive ? '#B45309' : '#59636F', transition: 'all .2s' }} strokeWidth={isActive ? 2.3 : 1.8} />
        </div>
        {badge > 0 && (
          <span aria-hidden="true" style={{
            position: 'absolute', top: -2, right: 2,
            minWidth: 16, height: 16, borderRadius: 99,
            background: '#B42318', color: '#fff',
            fontSize: '.6rem', fontWeight: 800,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '0 4px', border: '1.5px solid #fff',
          }}>
            {badge}
          </span>
        )}
      </div>

      <span className="text-xs font-bold transition-all duration-200"
        style={{ color: isActive ? '#B45309' : '#59636F', letterSpacing: isActive ? '.01em' : '0' }}>
        {label}
      </span>
      {badge > 0 && <span className="sr-only">, {badge} {badge === 1 ? 'aviso' : 'avisos'}</span>}
    </NavLink>
  )
}

export default function BottomNav({ onMoreClick, globos = {}, inert }) {
  const tabs = PREFERIDAS.map(path => PAGINAS.find(p => p.path === path)).filter(Boolean).slice(0, 4)

  return (
    <nav
      aria-label="Accesos rápidos"
      inert={inert}
      className="lg:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5"
      style={{
        background: '#fff',
        borderTop: '1px solid #E6DED6',
        boxShadow: '0 -4px 24px rgba(180,83,9,.10)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {tabs.map(tab => (
        <BottomTab key={tab.path} path={tab.path} icon={tab.icon} label={tab.corto ?? tab.label} badge={globos[tab.path]?.rojo ? globos[tab.path].n : 0} />
      ))}
      <button
        onClick={onMoreClick}
        aria-label="Más opciones de navegación"
        className="flex flex-col items-center justify-center gap-1 py-2"
        style={{
          color: '#59636F', border: 'none', background: 'transparent',
          cursor: 'pointer', fontFamily: 'inherit', minHeight: 56,
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <div className="flex items-center justify-center rounded-2xl" style={{ width: 48, height: 30 }}>
          <MoreHorizontal size={19} strokeWidth={1.8} />
        </div>
        <span className="text-xs font-bold">Más</span>
      </button>
    </nav>
  )
}
