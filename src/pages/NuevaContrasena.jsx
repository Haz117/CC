import { useState } from 'react'
import { Lock, Loader2 } from 'lucide-react'
import PantallaAcceso, { AvisoAcceso, CampoAcceso } from '../components/PantallaAcceso'
import { useAuth } from '../auth/contexto'
import toast from '../utils/toast'
import { validarContrasena } from '../utils/validar'

// A esta pantalla se llega desde el enlace del correo de recuperación.
export default function NuevaContrasena() {
  const { cambiarContrasena, cerrarSesion } = useAuth()
  const [nueva,    setNueva]    = useState('')
  const [repetida, setRepetida] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    const invalida = validarContrasena(nueva, repetida)
    if (invalida) { setError(invalida); return }
    setLoading(true)
    try {
      await cambiarContrasena(nueva)
      toast.success('Contraseña actualizada', 'Ya puedes usar tu nueva contraseña')
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  const campo = (id, texto, valor, cambiar, foco) => (
    <CampoAcceso id={id} etiqueta={texto} icono={Lock} type="password" value={valor} onChange={e => { cambiar(e.target.value); setError('') }}
      autoComplete="new-password" autoFocus={foco} />
  )

  return (
    <PantallaAcceso titulo="Nueva contraseña" subtitulo="Con esta vas a entrar desde ahora. Pon al menos 8 letras o números.">
      <form onSubmit={handleSubmit} aria-label="Elegir nueva contraseña">
        {campo('nueva-contrasena', 'Nueva contraseña', nueva, setNueva, true)}
        {campo('repetir-contrasena', 'Repite la contraseña', repetida, setRepetida, false)}
        <AvisoAcceso error={error} />
        <button type="submit" disabled={loading} className="btn-primary acceso-boton">
          {loading ? <><Loader2 className="animate-spin" aria-hidden="true" /> Guardando…</> : 'Guardar contraseña'}
        </button>
      </form>
      <button type="button" onClick={cerrarSesion} className="acceso-enlace">Cancelar y cerrar sesión</button>
    </PantallaAcceso>
  )
}
