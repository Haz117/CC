import { lazy, Suspense, useEffect } from 'react'
import ErrorBoundary from './components/ErrorBoundary'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import { useAuth } from './auth/contexto'
import { PAGINAS } from './lib/navegacion'
import Layout from './components/Layout'
import ToastContainer from './components/ToastContainer'
import { quitarEntrada } from './lib/entrada'
import PwaInstallPrompt from './components/PwaInstallPrompt'
import OfflineIndicator from './components/OfflineIndicator'
import Login from './pages/Login'
import NuevaContrasena from './pages/NuevaContrasena'

const PANTALLAS = {
  '/dashboard':      lazy(() => import('./pages/Dashboard')),
  '/sucursales':     lazy(() => import('./pages/Sucursales')),
  '/cajas':          lazy(() => import('./pages/Cajas')),
  '/usuarios':       lazy(() => import('./pages/Usuarios')),
  '/inventario':     lazy(() => import('./pages/Inventario')),
  '/ventas':         lazy(() => import('./pages/Ventas')),
  '/distribuidores': lazy(() => import('./pages/Distribuidores')),
  '/rutas':          lazy(() => import('./pages/Rutas')),
  '/compras':        lazy(() => import('./pages/Compras')),
  '/gastos':         lazy(() => import('./pages/Gastos')),
  '/reportes':       lazy(() => import('./pages/Reportes')),
  '/configuracion':  lazy(() => import('./pages/Configuracion')),
  '/descarga-choferes': lazy(() => import('./pages/DescargaChoferes')),
  '/guia':           lazy(() => import('./pages/Guia')),
}
// Página pública para que los choferes bajen la app: no pide sesión
const DescargaPublica = lazy(() => import('./pages/DescargaChoferes').then(m => ({ default: m.DescargaPublica })))
const NotFound = lazy(() => import('./pages/NotFound'))

function PageLoader({ pantallaCompleta = false }) {
  return (
    <div className="page-loader" style={pantallaCompleta ? { height: '100vh' } : undefined}>
      <div className="skeleton page-loader-spinner" />
    </div>
  )
}

function pantallaDe(pagina) {
  const Pantalla = PANTALLAS[pagina.path]
  const contenido = <Pantalla />
  return <ErrorBoundary>{contenido}</ErrorBoundary>
}

function Contenido() {
  const { estado, recuperando } = useAuth()

  // Mientras la persona escribe su contraseña se adelanta la descarga del panel (y de las gráficas),
  // para que aparezca al instante después de entrar.
  useEffect(() => {
    const adelantar = () => { import('./pages/Dashboard') }
    if (!window.requestIdleCallback) {
      const espera = setTimeout(adelantar, 1500)
      return () => clearTimeout(espera)
    }
    const turno = requestIdleCallback(adelantar, { timeout: 3000 })
    return () => cancelIdleCallback(turno)
  }, [])

  // La pantalla de entrada (index.html) se queda encima hasta saber si hay sesión
  const publica = window.location.pathname === '/descargas'
  const listo = publica || estado !== 'cargando'
  useEffect(() => (listo ? quitarEntrada() : undefined), [listo])

  if (publica) {
    return <Suspense fallback={<PageLoader pantallaCompleta />}><DescargaPublica /></Suspense>
  }
  if (estado === 'cargando') return <PageLoader pantallaCompleta />
  if (estado !== 'dentro') return <Login />
  if (recuperando) return <NuevaContrasena />

  return (
    <Router>
      <OfflineIndicator />
      <PwaInstallPrompt />
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            {PAGINAS.map(pagina => (
              <Route key={pagina.path} path={pagina.path} element={pantallaDe(pagina)} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </Router>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastContainer />
      <Contenido />
    </AuthProvider>
  )
}
