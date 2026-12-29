/* ── Botón «atrás» del teléfono con una ventana abierta ──────
   En el teléfono «atrás» debe cerrar la ventana, no salirse de la pantalla. Mientras haya alguna abierta se
   deja UNA entrada de más en el historial: «atrás» la gasta y se cierra la ventana de hasta arriba. Si la
   ventana se cierra con su botón, esa entrada se quita sola. */
const abiertas = []
let entrada = false
let propio = false      // el «atrás» que hace la app para quitar su entrada no cierra nada
let escuchando = false

function acomodar() {
  if (abiertas.length > 0 && !entrada) {
    entrada = true
    window.history.pushState({ ...window.history.state, ventana: true }, '')
  } else if (abiertas.length === 0 && entrada) {
    entrada = false
    // Si desde la ventana se fue a otra pantalla, la entrada ya no es la de encima: no se toca
    if (window.history.state?.ventana) { propio = true; window.history.back() }
  }
}

function alRegresar() {
  if (propio) { propio = false; acomodar(); return }
  if (!entrada) return
  entrada = false
  abiertas.at(-1)?.()
  setTimeout(acomodar, 0)   // si quedó otra ventana abajo, vuelve a proteger
}

// Al irse a otra pantalla desde una ventana o el menú, la pantalla nueva toma el lugar de la entrada de más
// (navigate(…, { replace: enVentana() })): si no, habría que tocar «atrás» dos veces.
export const enVentana = () => Boolean(window.history.state?.ventana)

// Regresa la función que la da de baja al cerrarse.
export function alAtras(cerrar) {
  if (!escuchando) { window.addEventListener('popstate', alRegresar); escuchando = true }
  abiertas.push(cerrar)
  setTimeout(acomodar, 0)
  return () => {
    const i = abiertas.indexOf(cerrar)
    if (i >= 0) abiertas.splice(i, 1)
    setTimeout(acomodar, 0)
  }
}
