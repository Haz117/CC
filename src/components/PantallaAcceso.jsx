import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Queso } from './Logo'

// Marco de las pantallas sin sesión: entrar, recuperar y nueva contraseña.
// En la computadora, la marca a la izquierda; en el teléfono, arriba. Es la misma del arranque (index.html).
export default function PantallaAcceso({ titulo, subtitulo, children }) {
  return (
    <div className="acceso">
      <aside className="acceso-marca">
        <Queso className="acceso-queso" />
        <p className="acceso-nombre">Cremería</p>
        <p className="acceso-rol">Administración</p>
      </aside>
      <main className="acceso-form">
        <h1 className="acceso-titulo">{titulo}</h1>
        {subtitulo && <p className="acceso-subtitulo">{subtitulo}</p>}
        {children}
      </main>
    </div>
  )
}

// El aviso va junto al botón: en el teléfono, arriba del formulario quedaba tapado o fuera de la vista.
export function AvisoAcceso({ error, exito }) {
  if (error) return <div role="alert" className="acceso-aviso malo animate-shake"><AlertCircle aria-hidden="true" /><span>{error}</span></div>
  if (exito) return <div role="status" className="acceso-aviso bueno"><CheckCircle2 aria-hidden="true" /><span>{exito}</span></div>
  return null
}

export function CampoAcceso({ id, etiqueta, icono: Icono, derecha, ref, ...campo }) {
  return (
    <div className="acceso-campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div>
        <Icono aria-hidden="true" />
        <input id={id} ref={ref} className="input-field" {...campo} />
        {derecha}
      </div>
    </div>
  )
}
