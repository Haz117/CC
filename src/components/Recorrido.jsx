import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Pointer } from 'lucide-react'
import Ilustracion from './Ilustracion'
import { tranquilo } from '../lib/movimiento'
import { buscarObjetivo, posicionTarjeta, marcarRecorrido } from '../lib/recorridos'

const HOLGURA = 8 // espacio entre el objetivo y el borde del foco

const esMovil = () => window.matchMedia('(max-width: 640px)').matches
const sinMovimiento = tranquilo

/* Recorrido guiado sobre la pantalla real (ver lib/recorridos.js). El foco se desliza de un elemento al otro y
   oscurece lo demás; la tarjeta explica cada paso. Teclado: ← → para moverse, Escape para salir; el foco del
   teclado se queda en la tarjeta. Con "reducir movimiento" no se anima nada. */
export default function Recorrido({ recorrido, onTerminar }) {
  const { id, pasos } = recorrido
  const [i, setI] = useState(0)
  const [elemento, setElemento] = useState(null)
  const [rect, setRect] = useState(null)
  const [listo, setListo] = useState(false) // ya se sabe dónde va este paso (evita que la tarjeta brinque)
  const [altoTarjeta, setAltoTarjeta] = useState(240)
  const direccion = useRef(1)
  const tarjeta = useRef(null)
  const siguiente = useRef(null)
  const tituloId = useId()
  const textoId = useId()
  const paso = pasos[i]
  const movil = esMovil()
  const ultimo = i === pasos.length - 1

  const terminar = useCallback(() => { marcarRecorrido(id); onTerminar() }, [id, onTerminar])
  const ir = useCallback((n) => {
    if (n < 0) return
    if (n >= pasos.length) { terminar(); return }
    direccion.current = n >= i ? 1 : -1
    setListo(false)
    setI(n)
  }, [i, pasos.length, terminar])

  // Buscar el objetivo del paso (puede tardar en aparecer si la pantalla aún carga); si no aparece, se salta.
  useEffect(() => {
    let vigente = true
    let intentos = 0
    const buscar = () => {
      if (!vigente) return
      if (!paso.objetivo) { setElemento(null); setRect(null); setListo(true); return }
      const el = buscarObjetivo(paso.objetivo)
      if (el) {
        el.scrollIntoView({ block: esMovil() ? 'start' : 'center', inline: 'nearest', behavior: sinMovimiento() ? 'auto' : 'smooth' })
        setElemento(el)
        setListo(true)
      } else if (intentos++ < 10) setTimeout(buscar, 150)
      else {
        // No está: siguiente paso en la misma dirección (o terminar)
        const n = i + direccion.current
        if (n < 0 || n >= pasos.length) terminar()
        else setI(n)
      }
    }
    buscar()
    return () => { vigente = false }
  }, [i, paso, pasos.length, terminar])

  // Seguir al objetivo mientras se desplaza la página o cambia de tamaño.
  useLayoutEffect(() => {
    if (!elemento) return
    let cuadro
    const medir = () => {
      const r = elemento.getBoundingClientRect()
      setRect(prev => (prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height ? prev : r))
      cuadro = requestAnimationFrame(medir)
    }
    medir()
    return () => cancelAnimationFrame(cuadro)
  }, [elemento])

  // Las que llevan dibujo son más altas: con su alto real nunca queda «Siguiente» fuera de la pantalla.
  useLayoutEffect(() => { if (listo && tarjeta.current) setAltoTarjeta(tarjeta.current.offsetHeight) }, [i, listo])

  // El foco del teclado va al botón principal en cada paso.
  useEffect(() => { if (listo) siguiente.current?.focus({ preventScroll: true }) }, [i, listo])

  const alTeclear = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); terminar() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1) }
    else if (e.key === 'Tab') {
      const botones = [...tarjeta.current.querySelectorAll('button:not([disabled])')]
      const primero = botones[0]
      const final = botones[botones.length - 1]
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); final.focus() }
      else if (!e.shiftKey && document.activeElement === final) { e.preventDefault(); primero.focus() }
    }
  }

  const conObjetivo = Boolean(paso.objetivo && rect)
  const pos = posicionTarjeta(conObjetivo ? rect : null, { ancho: window.innerWidth, alto: window.innerHeight, movil, tarjeta: { ancho: 360, alto: altoTarjeta } })
  const estiloTarjeta = pos.modo === 'flotante' ? { top: pos.top, left: pos.left } : undefined
  const texto = (movil && paso.textoMovil) || paso.texto

  return createPortal(
    <div className="recorrido" role="dialog" aria-modal="true" aria-labelledby={tituloId} aria-describedby={textoId} onKeyDown={alTeclear}>
      {/* Atrapa los toques: durante el recorrido no se usa la pantalla de atrás */}
      <div className={`recorrido-capa${conObjetivo ? ' recorrido-capa--transparente' : ''}`} />
      {conObjetivo && (
        <div className="recorrido-foco" aria-hidden="true" style={{
          top: rect.top - HOLGURA, left: rect.left - HOLGURA,
          width: rect.width + HOLGURA * 2, height: rect.height + HOLGURA * 2,
        }}>
          {paso.toca && <Pointer className="recorrido-dedo" aria-hidden="true" />}
        </div>
      )}

      {listo && (
        <div ref={tarjeta} key={i} className={`recorrido-tarjeta recorrido-tarjeta--${pos.modo}${direccion.current < 0 ? ' desde-izquierda' : ''}`} style={estiloTarjeta}>
          <div className="recorrido-progreso" aria-hidden="true">
            {pasos.map((_, k) => <span key={k} className={k === i ? 'actual' : k < i ? 'hecho' : ''} />)}
          </div>
          {paso.escena && <Ilustracion escena={paso.escena} className="recorrido-ilus" />}
          <p className="recorrido-cuenta">Paso {i + 1} de {pasos.length}</p>
          <h2 id={tituloId} className="recorrido-titulo">{paso.titulo}</h2>
          <p id={textoId} className="recorrido-texto">{texto}</p>
          <div className="recorrido-botones">
            {!ultimo && <button type="button" className="recorrido-saltar" onClick={terminar}>Saltar</button>}
            <span className="flex-1" />
            {i > 0 && <button type="button" className="btn-secondary" onClick={() => ir(i - 1)}>Atrás</button>}
            <button ref={siguiente} type="button" className="btn-primary" onClick={() => ir(i + 1)}>
              {ultimo ? 'Entendido' : i === 0 && !paso.objetivo ? 'Empezar' : 'Siguiente'}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
