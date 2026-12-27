import { Component } from 'react'

// Al publicar una versión nueva, los archivos de la anterior dejan de existir: una app abierta desde ayer no
// puede cargar la siguiente pantalla. Se recarga sola, una vez por minuto como mucho para no quedarse dando vueltas.
const VERSION_VIEJA = /dynamically imported module|importing a module script|module script failed|unable to preload|loading chunk/i
function recargarPorVersion(error) {
  if (!VERSION_VIEJA.test(error?.message || '') || navigator.onLine === false) return false
  try {
    if (Date.now() - Number(sessionStorage.getItem('recarga-version') || 0) < 60000) return false
    sessionStorage.setItem('recarga-version', String(Date.now()))
  } catch { return false }
  window.location.reload()
  return true
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    if (recargarPorVersion(error)) return
    console.error('[ErrorBoundary]', error, info?.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(180,35,24,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 24, color: '#B42318' }}>!</span>
          </div>
          <p style={{ color: '#20242A', fontWeight: 700, fontSize: '1rem' }}>Error al cargar la página</p>
          <p style={{ color: '#59636F', fontSize: '.875rem' }}>Verifica tu conexión e intenta de nuevo</p>
          <button className="btn-primary" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
