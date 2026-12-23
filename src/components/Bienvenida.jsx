import { useNavigate } from 'react-router-dom'
import { Warehouse, Smartphone, LayoutDashboard, BookOpen, Footprints } from 'lucide-react'
import Modal from './Modal'
import Ilustracion from './Ilustracion'
import { usePersistedState } from '../hooks/usePersistedState'

const PIEZAS = [
  { icon: Warehouse, texto: 'El almacén carga los camiones y surte a las tiendas desde su caja, con el escáner.' },
  { icon: Smartphone, texto: 'Los choferes venden con la app del teléfono, aunque no haya señal.' },
  { icon: LayoutDashboard, texto: 'Tú, aquí: ves tiendas y camiones en vivo, configuras y revisas el efectivo.' },
]

// Se muestra una sola vez por navegador, la primera vez que se entra al panel.
export default function Bienvenida() {
  const navigate = useNavigate()
  const [vista, setVista] = usePersistedState('guia:bienvenida-vista', false)
  if (vista) return null

  // Avisa a Layout para que arranque el recorrido guiado del panel
  const avisar = () => window.dispatchEvent(new Event('app:bienvenida-cerrada'))
  const cerrar = () => { setVista(true); avisar() }
  const verGuia = () => { setVista(true); avisar(); navigate('/guia') }

  return (
    <Modal title="Bienvenido al panel de Cremerías" subtitle="Así funciona el sistema" onClose={cerrar} maxWidth="lg">
      <div className="p-6 space-y-4">
        <Ilustracion escena="flujo" />
        <ul className="space-y-3">
          {PIEZAS.map(({ icon: Icon, texto }) => (
            <li key={texto} className="flex items-start gap-3">
              <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#C2410C' }} aria-hidden="true" />
              <span className="text-sm" style={{ color: '#263442' }}>{texto}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm" style={{ color: '#627080' }}>
          La <strong style={{ color: '#263442' }}>Guía</strong> te dice qué configurar primero, qué revisar cada día y qué hacer en los casos comunes. Siempre está en el menú.
        </p>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={verGuia}><BookOpen className="w-4 h-4" aria-hidden="true" /> Ver la guía</button>
          <button type="button" className="btn-primary" onClick={cerrar}><Footprints className="w-4 h-4" aria-hidden="true" /> Empezar el recorrido</button>
        </div>
      </div>
    </Modal>
  )
}
