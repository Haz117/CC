import { useState, useEffect, useCallback, useRef } from 'react'
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const cfg = {
  success: {
    Icon: CheckCircle2,
    bar: '#146C34',
    iconBg: 'rgba(21,128,61,.1)',
    wash: 'rgba(21,128,61,.04)',
    iconColor: '#146C34',
  },
  error: {
    Icon: XCircle,
    bar: '#B42318',
    iconBg: 'rgba(180,35,24,.12)',
    wash: 'rgba(180,35,24,.04)',
    iconColor: '#B42318',
  },
  warning: {
    Icon: AlertTriangle,
    bar: '#8A5100',
    iconBg: 'rgba(201,138,20,.1)',
    wash: 'rgba(201,138,20,.04)',
    iconColor: '#8A5100',
  },
  info: {
    Icon: Info,
    bar: '#B45309',
    iconBg: '#FFF1E5',
    wash: 'rgba(180,83,9,.04)',
    iconColor: '#B45309',
  },
}

// Con acción (p. ej. "Deshacer") el aviso dura más, para alcanzar a tocarla. Con el puntero encima
// o el foco adentro se pausa: nadie pierde un aviso mientras lo lee. Los errores no se quitan solos: hay que cerrarlos.
const DURACION = 3800
const DURACION_CON_ACCION = 8000

function ToastItem({ toast, onRemove }) {
  const [phase, setPhase] = useState('enter') // 'enter' | 'alive' | 'exit'
  const [pausado, setPausado] = useState(false)
  const restante = useRef(toast.action ? DURACION_CON_ACCION : DURACION)
  const total = useRef(restante.current)
  const c = cfg[toast.type] || cfg.info
  const { Icon } = c
  const seQueda = toast.type === 'error'

  useEffect(() => {
    const t1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => setPhase('alive'))
    })
    return () => cancelAnimationFrame(t1)
  }, [])

  useEffect(() => {
    if (pausado || seQueda) return
    const inicio = Date.now()
    const t2 = setTimeout(() => {
      setPhase('exit')
      setTimeout(() => onRemove(toast.id), 340)
    }, restante.current)
    return () => { clearTimeout(t2); restante.current -= Date.now() - inicio }
  }, [pausado, seQueda, toast.id, onRemove])

  const dismiss = () => {
    setPhase('exit')
    setTimeout(() => onRemove(toast.id), 340)
  }

  const style = {
    enter: { opacity: 0, transform: 'translateX(32px) scale(.95)' },
    alive: { opacity: 1, transform: 'translateX(0) scale(1)' },
    exit:  { opacity: 0, transform: 'translateX(24px) scale(.97)' },
  }[phase]

  return (
    <div
      role={seQueda ? 'alert' : undefined}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      style={{
        ...style,
        transition: 'opacity .32s cubic-bezier(.16,1,.3,1), transform .32s cubic-bezier(.16,1,.3,1)',
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        background: '#fff',
        borderRadius: '16px',
        boxShadow: '0 8px 32px rgba(32,36,42,.14), 0 2px 8px rgba(32,36,42,.06)',
        border: '1px solid #E6DED6',
        borderTop: `2.5px solid ${c.bar}`,
        padding: '14px 14px 14px 16px',
        width: 'min(360px, calc(100vw - 40px))',
        overflow: 'hidden',
      }}
    >
      {/* Left color accent */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px',
        background: c.bar,
        borderRadius: '16px 0 0 16px',
      }} />

      {/* Background wash */}
      <div style={{
        position: 'absolute', inset: 0, background: c.wash, pointerEvents: 'none', borderRadius: '16px',
      }} />

      {/* Icon */}
      <div style={{
        width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: c.iconBg,
        position: 'relative', zIndex: 1,
      }}>
        <Icon style={{ width: '18px', height: '18px', color: c.iconColor }} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0, position: 'relative', zIndex: 1, paddingTop: '2px' }}>
        <p style={{ fontSize: '.875rem', fontWeight: 700, color: '#20242A', lineHeight: 1.3, margin: 0 }}>
          {toast.title}
        </p>
        {toast.message && (
          <p style={{ fontSize: '.75rem', color: '#59636F', marginTop: '3px', lineHeight: 1.5 }}>
            {toast.message}
          </p>
        )}
        {toast.action && (
          <button
            onClick={() => { toast.action.fn(); dismiss() }}
            style={{
              fontSize: '.72rem', fontWeight: 800, marginTop: '6px', display: 'inline-block',
              color: c.bar, background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              letterSpacing: '.01em', fontFamily: 'inherit',
              textDecoration: 'none',
            }}
            onMouseEnter={e => { e.currentTarget.style.textDecoration = 'underline' }}
            onMouseLeave={e => { e.currentTarget.style.textDecoration = 'none' }}
          >
            {toast.action.label} →
          </button>
        )}
      </div>

      {/* Dismiss */}
      <button
        onClick={dismiss}
        aria-label="Cerrar aviso"
        style={{
          flexShrink: 0, width: '44px', height: '44px', borderRadius: '10px', margin: '-8px -8px -8px 0',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#59636F', background: 'transparent', border: 'none', cursor: 'pointer',
          transition: 'background .15s, color .15s', position: 'relative', zIndex: 1,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#F6F2EE'; e.currentTarget.style.color = '#59636F' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#59636F' }}
      >
        <X style={{ width: '18px', height: '18px' }} aria-hidden="true" />
      </button>

      {/* Progress bar */}
      {!seQueda && <div
        style={{
          position: 'absolute', bottom: 0, left: 0, height: '3px',
          background: c.bar,
          animation: `toast-progress ${total.current}ms linear forwards`,
          animationPlayState: pausado ? 'paused' : 'running',
          borderRadius: '0 0 0 16px',
        }}
      />}
    </div>
  )
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    // El mismo error no se repite, y al salir bien lo que había fallado su aviso se quita
    const igual = (a, b) => a.type === b.type && a.title === b.title && a.message === b.message
    const handler = e => setToasts(prev => [
      ...prev.filter(t => t.type !== 'error' || (e.detail.type !== 'success' && !igual(t, e.detail))).slice(-4), e.detail,
    ])
    window.addEventListener('app:toast', handler)
    return () => window.removeEventListener('app:toast', handler)
  }, [])

  const remove = useCallback(id => setToasts(prev => prev.filter(t => t.id !== id)), [])

  return (
    <div role="region" aria-label="Avisos" aria-live="polite" style={{
      position: 'fixed', top: '20px', right: '20px', zIndex: 200,
      display: 'flex', flexDirection: 'column', gap: '10px',
      pointerEvents: 'none',
    }}>
      {toasts.map(t => (
        <div key={t.id} style={{ pointerEvents: 'auto' }}>
          <ToastItem toast={t} onRemove={remove} />
        </div>
      ))}
    </div>
  )
}
