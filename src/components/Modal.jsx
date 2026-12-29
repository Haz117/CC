import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { accionEnter } from '../lib/teclado'
import { alAtras } from '../lib/atras'

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Campos donde se escribe. En el teléfono la tecla Enter del teclado pasa al siguiente y, en el último, guarda:
// así se llena un formulario sin cerrar el teclado para buscar el botón.
const ESCRIBIBLE = 'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="tel"], input[type="url"], input[type="number"], input[type="password"], textarea'
const camposDe = (nodo) => [...nodo.querySelectorAll(ESCRIBIBLE)].filter(el => !el.disabled && !el.readOnly && el.offsetParent !== null)


export default function Modal({
  title,
  subtitle,
  header,
  onClose,
  closeOnOverlay = true,
  maxWidth = 'md',
  shake = false,
  id,
  children
}) {
  const titleId = useId()
  const tarjeta = useRef(null)
  // Antes de que un campo con autoFocus se quede con el foco: a este botón se regresa al cerrar
  const [previo] = useState(() => document.activeElement)
  const cerrar = useRef(onClose)
  useEffect(() => { cerrar.current = onClose })
  // «Atrás» del teléfono cierra la ventana en vez de salirse de la pantalla
  useEffect(() => alAtras(() => cerrar.current?.()), [])
  const sizes = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg' }

  // El nodo sale del evento (e.currentTarget) y no de la ref: un campo con autoFocus recibe el foco
  // mientras React arma el modal, antes de que la ref esté puesta.
  const confirmar = (nodo) => nodo?.querySelector('[data-confirmar]:not([disabled])')
  // Lo que el teclado del teléfono muestra en la tecla Enter: «Siguiente» o «Ir».
  const alEnfocar = (e) => {
    const el = e.target
    if (!el.matches?.(ESCRIBIBLE) || el.tagName === 'TEXTAREA' || el.hasAttribute('enterkeyhint')) return
    const nodo = e.currentTarget
    if (!nodo) return
    const accion = accionEnter(camposDe(nodo), el, !!confirmar(nodo))
    if (accion) el.setAttribute('enterkeyhint', accion.tipo === 'siguiente' ? 'next' : 'go')
  }
  // onKeyDown de React: corre después del de cada campo, así que si un campo ya usa Enter (un buscador,
  // el escáner) y lo detiene, aquí no se hace nada.
  const alEnter = (e) => {
    if (e.key !== 'Enter' || e.defaultPrevented || e.isPropagationStopped() || e.nativeEvent.isComposing) return
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return
    const el = e.target
    if (!el.matches?.(ESCRIBIBLE) || el.tagName === 'TEXTAREA') return
    const nodo = e.currentTarget
    if (!nodo) return
    const boton = confirmar(nodo)
    const accion = accionEnter(camposDe(nodo), el, !!boton)
    if (!accion) return
    e.preventDefault()
    if (accion.tipo === 'siguiente') accion.campo.focus()
    else boton.click()
  }

  // Al abrir, el foco entra al modal (salvo que un campo de adentro ya lo tenga); Tab da la vuelta
  // sin salirse; Escape lo cierra y, al cerrar, el foco regresa al botón que lo abrió.
  useEffect(() => {
    const nodo = tarjeta.current
    if (!nodo.contains(document.activeElement)) nodo.focus()
    const alTeclear = (e) => {
      // Solo el modal de hasta arriba recibe la tecla (cada uno se monta aparte en <body>).
      if (e.key === 'Escape' && cerrar.current) { e.stopPropagation(); cerrar.current(); return }
      if (e.key !== 'Tab') return
      const lista = [...nodo.querySelectorAll(ENFOCABLES)].filter(el => el.offsetParent !== null)
      if (lista.length === 0) return e.preventDefault()
      const primero = lista[0]
      const ultimo = lista[lista.length - 1]
      const actual = document.activeElement
      if (e.shiftKey && (actual === primero || actual === nodo)) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && actual === ultimo) { e.preventDefault(); primero.focus() }
    }
    nodo.addEventListener('keydown', alTeclear)
    // Si se quita de la pantalla el botón que tenía el foco (p. ej. el renglón que se acaba de borrar), el foco
    // caería a la página de atrás y el modal dejaría de oír Escape y Tab: se regresa al modal.
    const vigia = new MutationObserver(() => {
      const actual = document.activeElement
      if (nodo.isConnected && (!actual || actual === document.body)) nodo.focus()
    })
    vigia.observe(nodo, { childList: true, subtree: true })
    return () => {
      vigia.disconnect()
      nodo.removeEventListener('keydown', alTeclear)
      if (previo instanceof HTMLElement && document.contains(previo)) previo.focus()
    }
  }, [previo])

  // Se monta en <body>: así queda centrado en la ventana y encima del menú,
  // sin importar dentro de qué tarjeta o encabezado se haya abierto.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="modal-overlay"
      onClick={closeOnOverlay && onClose ? e => { if (e.target === e.currentTarget) onClose() } : undefined}
    >
      <div
        ref={tarjeta}
        tabIndex={-1}
        className={`modal-card ${sizes[maxWidth]}${shake ? ' animate-shake' : ''}`}
        style={{ outline: 'none' }}
        onFocus={alEnfocar}
        onKeyDown={alEnter}
        {...(id ? { id } : {})}
      >
        <div className="modal-header">
          {header ? <div id={titleId}>{header}</div> : (subtitle
            ? <div id={titleId}>
                <h2 className="font-bold" style={{ color: '#20242A' }}>{title}</h2>
                <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>{subtitle}</p>
              </div>
            : <h2 id={titleId} className="font-bold" style={{ color: '#20242A' }}>{title}</h2>
          )}
          <button onClick={onClose} aria-label="Cerrar" className="modal-close">×</button>
        </div>
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}
