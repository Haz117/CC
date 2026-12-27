import { useEffect, useState } from 'react'
import { RefreshCw, CloudCheck, CloudAlert, WifiOff } from 'lucide-react'
import { useSincronizacion } from '../lib/sincronizacion'
import { haceCuanto, deCuando } from '../utils/fmt'

// Cuándo llegaron los últimos datos de la base, dicho en palabras ("Actualizado hace 2 min").
// Como en la caja: si todo va bien basta la nube verde (el texto sale al pasar el mouse o con lector de
// pantalla); las palabras aparecen solo cuando hay algo que atender.
// La pantalla se actualiza sola con los cambios de las cajas; tocarlo vuelve a consultar ya.
// `error`: la consulta de esta pantalla falló. La hora de arriba es la de cualquier consulta que llegó bien,
// así que con error decía "Actualizado justo ahora" aunque aquí no se hubiera cargado nada.
export default function EnVivo({ actualizando = false, error = null }) {
  const { desde, enLinea, nubeCaida } = useSincronizacion()
  const [ahora, setAhora] = useState(Date.now)

  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 20000)
    return () => clearInterval(reloj)
  }, [])

  const texto = !enLinea
    ? (desde ? `Sin conexión · datos de ${deCuando(desde, ahora)}` : 'Sin conexión')
    : actualizando ? 'Actualizando…'
    : nubeCaida ? (desde ? `La nube no responde · datos de ${deCuando(desde, ahora)}` : 'La nube no responde · reintentar')
    : error ? 'No se pudo actualizar · reintentar'
    : !desde ? 'Actualizando…' : `Actualizado ${haceCuanto(desde, ahora)}`
  const cargando = enLinea && (actualizando || (!error && !desde && !nubeCaida))
  const falla = enLinea && (error || nubeCaida) && !cargando
  const Icono = !enLinea ? WifiOff : cargando ? RefreshCw : falla ? CloudAlert : CloudCheck

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('app:refrescar'))}
      disabled={!enLinea}
      title={enLinea ? `${texto}. Toca para consultar ahora` : texto}
      className={`sincronia${!enLinea ? ' sin-red' : falla ? ' con-error' : cargando ? ' cargando' : ' al-dia'}`}
    >
      <Icono className={`sincronia-icono${cargando ? ' animate-spin' : ''}`} aria-hidden="true" />
      <span aria-live="polite" className={enLinea && !falla ? 'sr-only' : undefined}>{texto}</span>
    </button>
  )
}
