import { useState, useEffect, useLayoutEffect, lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import Sidebar from './Sidebar'
import Header from './Header'
import BottomNav from './BottomNav'
import ErrorPantalla from './ErrorPantalla'
import ScrollToTop from './ScrollToTop'
import CommandPalette from './CommandPalette'
import { useAuth } from '../auth/contexto'
import { useAncha } from '../hooks/useAncha'
import { useAvisos, AvisosContexto } from '../hooks/useAvisos'
import { useNotificacionesSistema } from '../hooks/useNotificacionesSistema'
import { tituloDe } from '../lib/navegacion'
import { alAtras } from '../lib/atras'
import { RECORRIDOS, recorridoVisto } from '../lib/recorridos'

// La bienvenida (con sus animaciones) se ve una sola vez: solo se descarga si todavía no se vio.
const Bienvenida = lazy(() => import('./Bienvenida'))
const bienvenidaPendiente = () => { try { return localStorage.getItem('guia:bienvenida-vista') !== 'true' } catch { return false } }
// El recorrido guiado de cada pantalla (onboarding sobre la pantalla real): también se descarga solo si hace falta.
const Recorrido = lazy(() => import('./Recorrido'))

export default function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const location = useLocation()
  const { modoDemo } = useAuth()
  const avisos = useAvisos()
  const ancha = useAncha()
  // Con el menú encima, lo de atrás no recibe el teclado ni lo lee el lector de pantalla
  const tapada = menuOpen && !ancha
  const notificaciones = useNotificacionesSistema(avisos.lista, avisos.listo)
  const [bienvenida, setBienvenida] = useState(bienvenidaPendiente)
  const [recorrido, setRecorrido] = useState(null)

  // Cada pantalla abre arriba: si no, se quedaba a la mitad, donde iba la anterior
  useLayoutEffect(() => { const m = document.getElementById('main-content'); if (m) m.scrollTop = 0 }, [location.pathname])

  // Recorrido guiado: solo el del Inicio se abre, una vez. Los demás están en el botón «Ayuda» de cada pantalla:
  // abrirse solos en cada una eran más de 60 avisos antes de poder trabajar.
  useEffect(() => {
    setRecorrido(null)
    const def = RECORRIDOS[location.pathname]
    if (!def || location.pathname !== '/dashboard' || bienvenida || recorridoVisto(def.id)) return
    const t = setTimeout(() => setRecorrido({ ...def, vez: Date.now() }), 1200)
    return () => clearTimeout(t)
  }, [location.pathname, bienvenida])

  // «¿Cómo se usa?» → «Recorrido guiado» lo repite; al cerrar la bienvenida arranca el del panel.
  useEffect(() => {
    const repetir = () => { const def = RECORRIDOS[location.pathname]; if (def) { setMenuOpen(false); setRecorrido({ ...def, vez: Date.now() }) } }
    const finBienvenida = () => setBienvenida(false)
    window.addEventListener('app:recorrido', repetir)
    window.addEventListener('app:bienvenida-cerrada', finBienvenida)
    return () => { window.removeEventListener('app:recorrido', repetir); window.removeEventListener('app:bienvenida-cerrada', finBienvenida) }
  }, [location.pathname])

  useEffect(() => {
    document.title = `${tituloDe(location.pathname) || 'Inicio'} · Cremería`
  }, [location.pathname])

  // «Atrás» en el teléfono cierra el menú, no se sale de la pantalla
  useEffect(() => (menuOpen ? alAtras(() => setMenuOpen(false)) : undefined), [menuOpen])

  // Close menu on route change
  useEffect(() => { setMenuOpen(false) }, [location.pathname, location.key])

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(p => !p)
      }
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  return (
    <AvisosContexto.Provider value={avisos}>
      <a href="#main-content" className="skip-nav" inert={tapada}>Ir al contenido principal</a>

    <div className="flex h-screen overflow-hidden" style={{ background: '#F6F2EE' }}>

      {/* Floating sidebar — always overlay, never pushes content */}
      <Sidebar
        open={menuOpen}
        ancha={ancha}
        onClose={() => setMenuOpen(false)}
        globos={avisos.globos}
      />

      {/* Main content — offset por sidebar en desktop */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden xl:pl-72" inert={tapada}>
        <Header
          avisos={avisos.lista}
          notificaciones={notificaciones}
          onOpenPalette={() => setPaletteOpen(true)}
          onMenuClick={() => setMenuOpen(o => !o)}
        />
        {modoDemo && (
          <div
            role="status"
            className="no-imprimir flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-medium flex-shrink-0"
            style={{ background: '#FFF1E5', color: '#9C4708', borderBottom: '1px solid #E6DED6' }}
          >
            <FlaskConical className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            Modo demostración · datos de ejemplo, sin conexión a la base
          </div>
        )}
        <main id="main-content" className="flex-1 min-w-0 overflow-x-hidden overflow-y-auto pb-20 lg:pb-0" style={{ overscrollBehavior: 'contain' }}>
          <div key={location.key} className="max-w-screen-2xl min-w-0 mx-auto p-4 sm:p-5 lg:p-8" style={{ animation: 'fadeIn .18s ease-out both' }}>
            <ErrorPantalla>{children}</ErrorPantalla>
          </div>
        </main>
      </div>
      {bienvenida && <Suspense fallback={null}><Bienvenida /></Suspense>}
      {recorrido && (
        <Suspense fallback={null}>
          <Recorrido key={recorrido.vez} recorrido={recorrido} onTerminar={() => setRecorrido(null)} />
        </Suspense>
      )}

      <BottomNav inert={tapada} onMoreClick={() => setMenuOpen(o => !o)} globos={avisos.globos} />
      <ScrollToTop />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
    </AvisosContexto.Provider>
  )
}
