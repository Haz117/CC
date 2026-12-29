import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, ChevronRight, UserRound } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import MiCuenta from './configuracion/MiCuenta'
import Bitacora from './configuracion/Bitacora'

const sections = [
  { id: 'cuenta',   label: 'Mi cuenta',            icon: UserRound },
  { id: 'bitacora', label: 'Bitácora de acciones', icon: ClipboardList },
]

/* ═══════════════════════════════════════════════════════════ */
export default function Configuracion() {
  const [params] = useSearchParams()
  // El menú de perfil abre una sección concreta con ?seccion=
  const [activeSection, setActiveSection] = useState(() => {
    const pedida = params.get('seccion')
    return sections.some(s => s.id === pedida) ? pedida : 'cuenta'
  })

  return (
    <div>

      <PageHeader breadcrumb="Configuración" title="Mi cuenta y bitácora" />

      {/* ── Mobile horizontal tab nav ── */}
      <div className="lg:hidden mb-2">
        <div className="card overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <div className="flex gap-1 p-2" style={{ minWidth: 'max-content' }}>
            {sections.map(s => {
              const active = activeSection === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0"
                  style={active
                    ? { background: '#FFF1E5', color: '#B45309', border: '1px solid #F2C7A1' }
                    : { color: '#59636F', border: '1px solid transparent' }
                  }
                >
                  <s.icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: active ? '#B45309' : '#59636F' }} aria-hidden="true" />
                  {s.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">

        {/* ── Desktop vertical section nav ── */}
        <div className="hidden lg:block lg:w-60 flex-shrink-0">
          <div className="card overflow-hidden">
            {sections.map((s, i) => {
              const active = activeSection === s.id
              return (
                <div key={s.id}>
                  <button
                    onClick={() => setActiveSection(s.id)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium transition-all"
                    style={{
                      color:      active ? '#B45309' : '#59636F',
                      background: active ? '#FFF1E5' : 'transparent',
                      borderLeft: `3px solid ${active ? '#B45309' : 'transparent'}`,
                      borderBottom: i < sections.length - 1 ? '1px solid #F6F2EE' : 'none',
                    }}
                  >
                    <s.icon
                      className="w-4 h-4 flex-shrink-0"
                      style={{ color: active ? '#B45309' : '#59636F' }}
                    />
                    <span className="flex-1 text-left">{s.label}</span>
                    <ChevronRight
                      className="w-3.5 h-3.5"
                      style={{ color: active ? '#B45309' : '#CFC5BB', transform: active ? 'translateX(1px)' : 'none' }}
                    />
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Content ── */}
        <div className="flex-1 min-w-0">

          {activeSection === 'cuenta'   && <MiCuenta />}
          {activeSection === 'bitacora' && <Bitacora />}

        </div>
      </div>
    </div>
  )
}
