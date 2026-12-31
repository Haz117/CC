import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, UserRound } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Segmentado from '../components/Segmentado'
import MiCuenta from './configuracion/MiCuenta'
import Bitacora from './configuracion/Bitacora'

const SECCIONES = [
  { valor: 'cuenta',   texto: 'Mi cuenta', icono: UserRound },
  { valor: 'bitacora', texto: 'Historial', icono: ClipboardList },
]

export default function Configuracion() {
  const [params] = useSearchParams()
  // El menú de perfil abre una sección concreta con ?seccion=
  const [seccion, setSeccion] = useState(() => {
    const pedida = params.get('seccion')
    return SECCIONES.some(s => s.valor === pedida) ? pedida : 'cuenta'
  })

  return (
    <div>
      <PageHeader breadcrumb="Configuración" title="Mi cuenta e historial" />
      <div className="mb-4 w-fit max-w-full" data-recorrido="secciones">
        <Segmentado opciones={SECCIONES} value={seccion} onChange={setSeccion} etiqueta="Sección" />
      </div>
      {seccion === 'cuenta' ? <MiCuenta /> : <Bitacora />}
    </div>
  )
}
