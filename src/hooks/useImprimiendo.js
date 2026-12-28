import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

/** Verdadero mientras se imprime: la tabla pone todos sus renglones, no solo los de la página que se ve. */
export function useImprimiendo() {
  const [imprimiendo, setImprimiendo] = useState(false)
  useEffect(() => {
    // Sin esperar: el navegador toma la hoja en cuanto termina este aviso
    const antes = () => flushSync(() => setImprimiendo(true))
    const despues = () => setImprimiendo(false)
    window.addEventListener('beforeprint', antes)
    window.addEventListener('afterprint', despues)
    return () => {
      window.removeEventListener('beforeprint', antes)
      window.removeEventListener('afterprint', despues)
    }
  }, [])
  return imprimiendo
}
