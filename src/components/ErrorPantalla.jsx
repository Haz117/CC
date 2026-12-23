import { Component } from 'react'
import { AlertTriangle } from 'lucide-react'

/* Red de seguridad de cada pantalla: si una falla, el menú, el encabezado y la barra de abajo siguen ahí y se
   puede reintentar o irse a otra. Layout la monta con key = la pantalla, así que al navegar se reinicia. */
export default class ErrorPantalla extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorPantalla]', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="card p-8 flex flex-col items-center text-center gap-3 max-w-md mx-auto mt-6">
        <AlertTriangle className="w-8 h-8" style={{ color: '#8A4A42' }} aria-hidden="true" />
        <h1 className="font-bold text-lg" style={{ color: '#263442' }}>Esta pantalla tuvo un problema</h1>
        <p className="text-sm" style={{ color: '#627080' }}>
          Tus datos están bien: solo falló al mostrarse. Vuelve a intentar o ve a otra pantalla desde el menú.
        </p>
        <div className="flex flex-wrap justify-center gap-2 mt-1">
          <button type="button" className="btn-primary" onClick={() => this.setState({ error: null })}>Volver a intentar</button>
          <a href="/dashboard" className="btn-secondary">Ir al panel</a>
        </div>
      </div>
    )
  }
}
