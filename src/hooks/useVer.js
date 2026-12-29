import { useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

/**
 * Lo que pidió ver un aviso (`?ver=…`): baja hasta su tarjeta (id `ver-…`) en cuanto está en pantalla.
 * Regresa el valor, para que la página abra la vista o el filtro que toca.
 */
export function useVer() {
  const [parametros] = useSearchParams()
  const { key } = useLocation()
  const ver = parametros.get('ver')
  useEffect(() => {
    if (!ver) return
    // Los datos tardan en llegar: se busca la tarjeta un rato y se deja de intentar si no hay
    let intentos = 0
    const reloj = setInterval(() => {
      const tarjeta = document.getElementById(`ver-${ver}`)
      if (tarjeta) tarjeta.scrollIntoView({ block: 'start' })
      if (tarjeta || ++intentos > 40) clearInterval(reloj)
    }, 150)
    return () => clearInterval(reloj)
  }, [ver, key])
  return { ver, key }
}
