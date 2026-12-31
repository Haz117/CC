import { useLayoutEffect, useRef } from 'react'
import { CONTAR_MS, escribir, frenando, partes } from '../lib/cifras'
import { tranquilo } from '../lib/movimiento'

/** Un total que sube (o baja) desde lo que se estaba viendo hasta el número nuevo. Con el modo tranquilo sale de una vez. */
export default function Cifra({ children }) {
  const texto = String(children ?? '')
  const caja = useRef(null)
  const mostrado = useRef(0)

  useLayoutEffect(() => {
    const p = partes(texto)
    const escrito = caja.current?.firstChild // se cambia lo escrito, no el elemento: React lo sigue llevando
    const hasta = p?.conSigno ?? 0
    if (!p || !escrito || hasta === mostrado.current || tranquilo() || document.hidden) {
      mostrado.current = hasta
      // Al cambiar, la limpieza dejó escrito el número anterior: aunque no se anime, hay que poner el nuevo
      if (escrito && escrito.nodeValue !== texto) escrito.nodeValue = texto
      return
    }
    const inicio = mostrado.current * hasta < 0 ? 0 : Math.abs(mostrado.current) // al cambiar de signo, desde cero
    let cuadro, empezo
    const pintar = (ahora) => {
      empezo ??= ahora
      const t = (ahora - empezo) / CONTAR_MS
      const valor = inicio + (p.numero - inicio) * frenando(t)
      mostrado.current = t < 1 ? Math.sign(hasta || 1) * valor : hasta
      escrito.nodeValue = t < 1 ? escribir(p, valor) : texto
      if (t < 1) cuadro = requestAnimationFrame(pintar)
    }
    escrito.nodeValue = escribir(p, inicio)
    cuadro = requestAnimationFrame(pintar)
    return () => { cancelAnimationFrame(cuadro); escrito.nodeValue = texto }
  }, [texto])

  return <span ref={caja}>{texto}</span>
}
