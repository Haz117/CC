import { useNavigate } from 'react-router-dom'
import { ListChecks, X, ArrowRight } from 'lucide-react'
import { useAvanceGuia } from '../hooks/useAvanceGuia'
import { usePersistedState } from '../hooks/usePersistedState'

// Aviso mientras falten primeros pasos de las rutas. Se puede cerrar; la Guía sigue en el menú.
export default function AvisoPrimerosPasos() {
  const navigate = useNavigate()
  const { listos, total, completo, siguiente, cargando } = useAvanceGuia()
  const [cerrado, setCerrado] = usePersistedState('guia:aviso-cerrado', false)
  if (cargando || completo || cerrado) return null

  return (
    <div data-recorrido="primeros-pasos" className="card p-4 flex flex-wrap items-center gap-3" role="status"
      style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>
      <ListChecks className="w-5 h-5 flex-shrink-0" style={{ color: '#C2410C' }} aria-hidden="true" />
      <div className="flex-1 min-w-[12rem]">
        <p className="text-sm font-semibold" style={{ color: '#263442' }}>
          Configura las rutas · {listos} de {total} pasos listos
        </p>
        <p className="text-xs" style={{ color: '#627080' }}>Sigue: {siguiente?.titulo}</p>
      </div>
      <button type="button" className="btn-primary" onClick={() => navigate('/guia#primeros-pasos')}>
        Ver la guía <ArrowRight className="w-4 h-4" />
      </button>
      <button type="button" className="action-btn" onClick={() => setCerrado(true)}
        title="Ocultar este aviso" aria-label="Ocultar el aviso de primeros pasos">
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
