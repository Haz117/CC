import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ShoppingCart, PackageSearch, BarChart3, UserRound, X, ArrowRight, LifeBuoy } from 'lucide-react'
import { PAGINAS } from '../lib/navegacion'
import { TUTORIALES, PASOS } from '../lib/guia'
import { alAtras, enVentana } from '../lib/atras'
import { sinAcentos, contiene } from '../utils/fmt'

// La web es de consulta: los accesos rápidos abren vistas, no registran nada.
// Palabras con las que la gente busca cada pantalla
const TAMBIEN = {
  '/compras': 'proveedores facturas costos', '/inventario': 'existencias productos caducidad pedidos', '/rutas': 'camiones entregas gasolina',
  '/distribuidores': 'distribuidores PIN', '/ventas': 'cuánto vendí vendido hoy dinero tickets canceladas devoluciones', '/cajas': 'dinero efectivo corte faltante sobrante computadoras',
  '/gastos': 'nómina sueldos renta luz', '/reportes': 'mermas pérdidas métodos de pago quién gana crédito deuda excel', '/sucursales': 'tiendas metas deuda',
  '/usuarios': 'empleados personal contraseña horario acceso', '/configuracion': 'contraseña historial bitácora',
}

const ACCESOS = [
  { label: 'Ventas de hoy',          path: '/ventas',        Icon: ShoppingCart },
  { label: 'Productos bajo mínimo',  path: '/inventario',    Icon: PackageSearch },
  { label: 'Reporte de ventas',      path: '/reportes',      Icon: BarChart3 },
  { label: 'Mi cuenta y contraseña', path: '/configuracion', Icon: UserRound },
]

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery]     = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef  = useRef(null)
  const listRef   = useRef(null)
  const navigate  = useNavigate()

  const todos = useMemo(() => [
    ...PAGINAS.map(p => ({ label: p.label, path: p.path, Icon: p.icon, group: 'Navegar', extra: TAMBIEN[p.path] })),
    ...ACCESOS.map(a => ({ ...a, group: 'Accesos rápidos' })),
    // Ayuda: buscar «teléfono perdido» o «PIN» lleva directo al tutorial de la Guía
    ...TUTORIALES.map(t => ({ label: t.titulo, path: `/guia#${t.id}`, Icon: LifeBuoy, group: 'Ayuda', extra: t.pasos.join(' ') })),
    ...PASOS.map(p => ({ label: p.titulo, path: '/guia#primeros-pasos', Icon: LifeBuoy, group: 'Ayuda', extra: p.como.join(' ') })),
  ], [])

  const results = useMemo(() =>
    query.trim().length === 0
      ? todos.filter(item => item.group !== 'Ayuda')   // la ayuda sale al buscar, para no llenar la lista
      : todos
          .map(item => {
            const q = sinAcentos(query.trim())
            const palabras = q.split(/\s+/)   // «perdió teléfono» encuentra «Se perdió un teléfono»
            // Primero lo que coincide en el título; luego en el grupo o en el texto de la ayuda
            const peso = contiene(item.label, q) ? 0 : contiene(item.group, q) ? 1 : palabras.every(p => contiene(`${item.label} ${item.group} ${item.extra ?? ''}`, p)) ? 2 : null
            return peso === null ? null : { item, peso }
          })
          .filter(Boolean)
          .sort((a, b) => a.peso - b.peso)
          .map(x => x.item)
  , [query, todos])

  const grouped = useMemo(() => results.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {}), [results])

  // En el orden en que se ven (agrupados): así las flechas y Enter siguen lo que hay en pantalla.
  const enPantalla = useMemo(() => Object.values(grouped).flat(), [grouped])

  // Por renglón y no por nombre: dos con el mismo nombre compartían lugar y no se marcaba ninguno
  const flatMap = useMemo(() => new Map(enPantalla.map((item, i) => [item, i])), [enPantalla])

  // «Atrás» del teléfono cierra el buscador, no se sale de la pantalla
  const cerrar = useRef(onClose)
  useEffect(() => { cerrar.current = onClose })
  useEffect(() => (open ? alAtras(() => cerrar.current()) : undefined), [open])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIdx(0)
      const t = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => { setActiveIdx(0) }, [query])

  const handleSelect = useCallback((item) => {
    navigate(item.path, { replace: enVentana() })
    onClose()
  }, [navigate, onClose])

  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx(i => Math.min(i + 1, results.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx(i => Math.max(i - 1, 0))
      }
      if (e.key === 'Enter' && enPantalla[activeIdx]) {
        e.preventDefault()
        handleSelect(enPantalla[activeIdx])
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, activeIdx, results, enPantalla, handleSelect, onClose])

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${activeIdx}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIdx])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center pt-[12vh] px-4"
      style={{ background: 'rgba(32,36,42,.45)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscador"
        className="w-full max-w-lg rounded-2xl overflow-hidden animate-scale-in"
        style={{
          background: '#fff',
          boxShadow: '0 40px 100px rgba(180,83,9,.32), 0 0 0 1px rgba(0,0,0,.06)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-4" style={{ borderBottom: '1px solid #E6DED6' }}>
          <Search className="w-5 h-5 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
          <input
            ref={inputRef}
            id="command-palette-input"
            type="text"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-autocomplete="list"
            aria-controls="command-palette-list"
            aria-activedescendant={`cp-item-${activeIdx}`}
            placeholder="Buscar una pantalla o ayuda…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-base font-medium"
            style={{ color: '#20242A', outline: 'none' }}
          />
          <button
            onClick={onClose}
            aria-label="Cerrar el buscador"
            className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ background: '#F6F2EE', color: '#59636F' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#E6DED6' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#F6F2EE' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Results */}
        <div
          id="command-palette-list"
          ref={listRef}
          role="listbox"
          aria-label="Resultados"
          className="overflow-y-auto py-2"
          style={{ maxHeight: '22rem' }}
        >
          {Object.entries(grouped).map(([group, items]) => {
            return (
              <div key={group}>
                <div className="px-4 pt-3 pb-1.5">
                  <p className="text-xs font-semibold" style={{ color: '#59636F' }}>
                    {group}
                  </p>
                </div>
                {items.map(item => {
                  const idx = flatMap.get(item)
                  const isActive = idx === activeIdx
                  return (
                    <button
                      key={`${item.path} ${item.label}`}
                      id={`cp-item-${idx}`}
                      role="option"
                      aria-selected={isActive}
                      data-idx={idx}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIdx(idx)}
                      className="group w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                      style={{ background: isActive ? '#FFF1E5' : 'transparent' }}
                    >
                      <item.Icon className="w-[18px] h-[18px] flex-shrink-0" style={{ color: isActive ? '#B45309' : '#59636F' }} aria-hidden="true" />
                      <span className="text-sm font-medium flex-1" style={{ color: isActive ? '#B45309' : '#20242A' }}>
                        {item.label}
                      </span>
                      {isActive ? (
                        <span className="text-xs flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true">↵</span>
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: '#CFC5BB' }} />
                      )}
                    </button>
                  )
                })}
              </div>
            )
          })}

          {results.length === 0 && (
            <div className="py-14 text-center">
              <Search className="w-8 h-8 mx-auto mb-3" style={{ color: '#CFC5BB' }} />
              <p className="text-sm font-medium" style={{ color: '#59636F' }}>
                Sin resultados para "<span style={{ color: '#20242A' }}>{query}</span>"
              </p>
              <button type="button" className="btn-secondary mt-4" onClick={() => {
                handleSelect({ path: `/inventario?buscar=${encodeURIComponent(query.trim())}` })
              }}>Buscarlo en Inventario</button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-4 px-4 py-2.5 max-sm:hidden!"
          style={{ borderTop: '1px solid #F6F2EE', background: '#F6F2EE' }}
        >
          {[['↑↓', 'navegar'], ['↵', 'abrir'], ['esc', 'cerrar']].map(([key, label]) => (
            <span key={key} className="flex items-center gap-1.5 text-[10px] font-medium" style={{ color: '#59636F' }}>
              <kbd
                className="px-1.5 py-0.5 rounded-md text-[9px] font-bold"
                style={{ background: '#fff', color: '#475263', border: '1px solid #CFC5BB' }}
              >
                {key}
              </kbd>
              {label}
            </span>
          ))}
          <span className="ml-auto text-[10px] font-medium" style={{ color: '#59636F' }}>
            Ctrl+K
          </span>
        </div>
      </div>
    </div>
  )
}
