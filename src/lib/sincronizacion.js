import { useSyncExternalStore } from 'react'

// Hora de la última consulta que llegó bien de la base y si el navegador tiene red.
// La alimenta useConsulta; la leen el indicador de las pantallas y la tarjeta del menú.
let ultima = null
// Hay red, pero la nube no contestó la última vez: lo que se ve es de antes.
let sinRespuesta = false
const oyentes = new Set()

export function marcarSincronizado() {
  ultima = Date.now()
  sinRespuesta = false
  oyentes.forEach(avisar => avisar())
}

// Los avisos de la campana se piden cada rato por detrás: dicen que la nube ya contesta, pero no que lo que se ve
// en pantalla sea de ahora.
export function marcarQueContesta() {
  if (!sinRespuesta) return
  sinRespuesta = false
  oyentes.forEach(avisar => avisar())
}

export function marcarSinRespuesta() {
  sinRespuesta = true
  oyentes.forEach(avisar => avisar())
}

// Se abrió sin señal con la copia guardada en el equipo: el indicador dice de qué hora es lo que se ve.
// Si ya llegó algo de la base en esta visita, manda esa hora.
export function marcarCopia(en) {
  if (ultima !== null && ultima >= en) return
  if (ultima === null || !navigator.onLine) {
    ultima = ultima === null ? en : Math.min(ultima, en)
    oyentes.forEach(avisar => avisar())
  }
}

function suscribir(avisar) {
  oyentes.add(avisar)
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    oyentes.delete(avisar)
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

export function useSincronizacion() {
  const desde = useSyncExternalStore(suscribir, () => ultima)
  const enLinea = useSyncExternalStore(suscribir, () => navigator.onLine)
  const nubeCaida = useSyncExternalStore(suscribir, () => sinRespuesta)
  return { desde, enLinea, nubeCaida }
}
