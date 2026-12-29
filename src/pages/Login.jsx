import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Lock, Mail, User, Loader2, ArrowLeft, PlugZap } from 'lucide-react'
import PantallaAcceso, { AvisoAcceso, CampoAcceso } from '../components/PantallaAcceso'
import { useAuth } from '../auth/contexto'
import { getRecordarSesion, aCorreo } from '../lib/supabase'
import { esCorreo } from '../utils/validar'

// Solo hay inicio de sesión y recuperar contraseña: el registro libre está desactivado en la base.
export default function Login() {
  const {
    iniciarSesion, recuperarContrasena, entrarDemo, aviso, limpiarAviso,
    demoDisponible, supabaseConfigurado, errorConfiguracion,
  } = useAuth()
  const [vista,    setVista]    = useState('entrar') // entrar | recuperar
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(getRecordarSesion)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [enviado,  setEnviado]  = useState(false)
  const [olvido,   setOlvido]   = useState(false)
  const campoUsuario = useRef(null), campoClave = useRef(null)

  const limpiar = () => { setError(''); limpiarAviso() }
  const cambiarVista = (v) => { limpiar(); setEnviado(false); setOlvido(false); setVista(v) }

  // No entró: queda listo para escribir la contraseña otra vez, sin tener que tocar el campo ni borrarla
  useEffect(() => { if (error && !loading && vista === 'entrar' && email.trim()) campoClave.current?.select() }, [error, loading]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    // Enter después del usuario pasa a la contraseña, sin regañar
    if (email.trim() && !password) { campoClave.current?.focus(); return }
    limpiar()
    if (!email.trim()) { setError('Escribe tu usuario y tu contraseña.'); campoUsuario.current?.focus(); return }
    setLoading(true)
    try {
      await iniciarSesion(aCorreo(email), password, remember)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  const handleRecuperar = async (e) => {
    e.preventDefault()
    if (loading) return
    limpiar()
    if (!esCorreo(email.trim())) { setError('Escribe el correo con el que te dieron de alta.'); return }
    setLoading(true)
    try {
      await recuperarContrasena(email.trim())
      setEnviado(true)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleDemo = async () => {
    limpiar()
    setLoading(true)
    await entrarDemo()
  }

  if (vista === 'recuperar') {
    return (
      <PantallaAcceso titulo="Recibir un enlace" subtitulo="Te llega al correo con el que te dieron de alta.">
        <form onSubmit={handleRecuperar} aria-label="Recuperar contraseña" noValidate>
          <CampoAcceso id="login-correo" etiqueta="Correo" icono={Mail} type="email" value={email} onChange={e => { setEmail(e.target.value); limpiar() }}
            placeholder="correo@ejemplo.com" autoComplete="email" autoCapitalize="none" spellCheck={false} autoFocus />
          <AvisoAcceso error={error} exito={enviado && 'Si el correo está registrado, el enlace llega en unos minutos. Revisa también el correo no deseado.'} />
          <button type="submit" disabled={loading || enviado} className="btn-primary acceso-boton">
            {loading ? <><Loader2 className="animate-spin" aria-hidden="true" /> Enviando…</> : 'Enviar enlace'}
          </button>
        </form>
        <button type="button" onClick={() => cambiarVista('entrar')} className="acceso-enlace"><ArrowLeft aria-hidden="true" /> Regresar</button>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso titulo="Inicia sesión">
      {!supabaseConfigurado && !errorConfiguracion && (
        <div className="acceso-aviso nota">
          <PlugZap aria-hidden="true" />
          <span>
            <strong>Falta configurar la conexión.</strong> Pon <code>VITE_SUPABASE_URL</code> y{' '}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> en el archivo <code>.env.local</code> y reinicia el servidor.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} aria-label="Inicio de sesión" noValidate>
        <CampoAcceso id="login-email" ref={campoUsuario} etiqueta="Usuario" icono={User} value={email} onChange={e => { setEmail(e.target.value); limpiar() }}
          autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus enterKeyHint="next" disabled={!supabaseConfigurado} />
        <CampoAcceso id="login-password" ref={campoClave} etiqueta="Contraseña" icono={Lock} type={showPass ? 'text' : 'password'} value={password}
          onChange={e => { setPassword(e.target.value); limpiar() }} autoComplete="current-password" enterKeyHint="go" disabled={!supabaseConfigurado}
          derecha={(
            <button type="button" className="acceso-ojo" onClick={() => setShowPass(v => !v)} aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              title={showPass ? 'Oculta lo que escribes' : 'Muestra lo que escribes'}>
              {showPass ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          )} />

        {/* Casilla del sistema (con el color de la marca): se marca con el teclado y la lee el lector de pantalla sin trucos */}
        <label className="acceso-recordar" title="Si la quitas, al cerrar el navegador se cierra tu sesión">
          <input id="login-recordar" type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
          Mantener sesión iniciada
        </label>

        <AvisoAcceso error={error || aviso || errorConfiguracion} />
        <button type="submit" disabled={loading || !supabaseConfigurado} className="btn-primary acceso-boton">
          {loading ? <><Loader2 className="animate-spin" aria-hidden="true" /> Entrando…</> : 'Entrar'}
        </button>
      </form>

      <button type="button" className="acceso-enlace" aria-expanded={olvido} onClick={() => setOlvido(v => !v)}>¿Olvidaste tu contraseña?</button>
      {olvido && (
        <p className="acceso-olvido">
          Pide a otro administrador que te ponga una nueva en «Usuarios».
          {supabaseConfigurado && <> Si te dieron de alta con un correo, <button type="button" onClick={() => cambiarVista('recuperar')}>recibe un enlace</button>.</>}
        </p>
      )}

      {demoDisponible && (
        <div className="acceso-demo">
          <button type="button" onClick={handleDemo} disabled={loading} className="btn-secondary acceso-boton">Entrar en modo demostración</button>
          <p>Datos de ejemplo, sin conexión a la base.</p>
        </div>
      )}
    </PantallaAcceso>
  )
}
