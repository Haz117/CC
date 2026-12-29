import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'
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
  const peligro = type === 'danger'
  const idTitulo = useId()
  const idMensaje = useId()
  // En un efecto y no con autoFocus: si se abre al cerrar otra ventana, esa devuelve el foco a su botón
  // después de montar esta, y el efecto corre después de esa limpieza.
  const cancelar = useRef(null)
  useEffect(() => { cancelar.current?.focus() }, [])
  const alCancelar = useRef(onCancel)
  useEffect(() => { alCancelar.current = onCancel })
  useEffect(() => alAtras(() => alCancelar.current()), [])
  // Esc regresa sin hacer nada; Tab da la vuelta entre los dos botones, sin irse a la página de atrás
  const alTeclear = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onCancel(); return }
    if (e.key !== 'Tab') return
    e.preventDefault()
    const botones = [...e.currentTarget.querySelectorAll('button:not([disabled])')]
    if (botones.length) botones[(botones.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + botones.length) % botones.length].focus()
  }

  return createPortal(
    <div className="modal-overlay" onKeyDown={alTeclear} onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal-card max-w-sm" role="alertdialog" aria-modal="true" aria-labelledby={idTitulo} aria-describedby={idMensaje} style={{ overflowX: 'hidden', overflowY: 'auto', maxHeight: 'calc(100dvh - 2rem)' }}>
        <div className="confirmar">
          <h2 id={idTitulo}>
            {peligro && <AlertTriangle size={20} aria-hidden="true" />}
            {title}
          </h2>
          <p id={idMensaje}>{message}</p>
          <div className="confirmar-botones">
            <button type="button" className="btn-secondary" onClick={onCancel} ref={cancelar}>{cancelLabel}</button>
            <button type="button" className={peligro ? 'btn-primary confirmar-peligro' : 'btn-primary'} onClick={onConfirm}>{confirmLabel}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
