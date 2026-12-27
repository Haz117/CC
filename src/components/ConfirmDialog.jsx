import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Info } from 'lucide-react'
import { alAtras } from '../lib/atras'

// Se monta en <body>, como Modal: dentro de la página quedaba debajo de la barra de navegación del
// celular y sus botones no se podían tocar. El foco entra en "Cancelar", la opción segura.
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel  = 'Cancelar',
  type         = 'danger',
  onConfirm,
  onCancel,
}) {
  const isDanger   = type === 'danger'
  const accentColor = isDanger ? '#B42318' : '#B45309'
  const iconBg      = isDanger ? 'rgba(180,35,24,.12)' : '#FFF1E5'
  const btnBg       = isDanger ? '#B42318' : '#B45309'
  const ringColor   = isDanger ? 'rgba(180,35,24,.14)' : 'rgba(180,83,9,.14)'
  const idTitulo = useId()
  const idMensaje = useId()
  // En un efecto y no con autoFocus: si se abre al cerrar otra ventana, esa devuelve el foco a su botón
  // después de montar esta, y el efecto corre después de esa limpieza.
  const cancelar = useRef(null)
  useEffect(() => { cancelar.current?.focus() }, [])
  const alCancelar = useRef(onCancel)
  useEffect(() => { alCancelar.current = onCancel })
  useEffect(() => alAtras(() => alCancelar.current()), [])
  // Tab da la vuelta entre los dos botones, sin irse a la página de atrás
  const alTab = (e) => {
    if (e.key !== 'Tab') return
    e.preventDefault()
    const botones = [...e.currentTarget.querySelectorAll('button:not([disabled])')]
    if (botones.length) botones[(botones.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + botones.length) % botones.length].focus()
  }

  return createPortal(
    <div className="modal-overlay" onKeyDown={alTab} onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal-card max-w-sm" role="alertdialog" aria-modal="true" aria-labelledby={idTitulo} aria-describedby={idMensaje} style={{ overflowX: 'hidden', overflowY: 'auto', maxHeight: 'calc(100dvh - 2rem)' }}>
        {/* Top accent stripe */}
        <div className="h-[3px] w-full" style={{ background: accentColor }} />

        <div className="p-7 flex flex-col items-center text-center">
          {/* Icon with ring */}
          <div className="relative mb-6">
            <div
              className="absolute inset-0 rounded-2xl confirm-icon-ring"
              style={{ boxShadow: `0 0 0 10px ${ringColor}`, borderRadius: '20px' }}
            />
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center relative"
              style={{ background: iconBg }}
            >
              {isDanger
                ? <AlertTriangle className="w-8 h-8" style={{ color: accentColor }} />
                : <Info className="w-8 h-8" style={{ color: accentColor }} />
              }
            </div>
          </div>

          <h2 id={idTitulo} className="text-base font-bold mb-2 tracking-tight" style={{ color: '#20242A' }}>{title}</h2>
          <p id={idMensaje} className="text-sm leading-relaxed max-w-[260px]" style={{ color: '#59636F' }}>{message}</p>
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <button
            className="btn-secondary flex-1"
            onClick={onCancel}
            style={{ fontWeight: 700 }}
            ref={cancelar}
          >
            {cancelLabel}
          </button>
          <button
            className="flex-1 py-2.5 px-4 rounded-xl text-sm font-bold text-white transition-all"
            style={{ background: btnBg }}
            onMouseEnter={e => { e.currentTarget.style.opacity = '.88' }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1' }}
            onMouseDown={e => { e.currentTarget.style.opacity = '.75' }}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
