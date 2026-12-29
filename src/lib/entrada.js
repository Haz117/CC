// La pantalla de entrada vive en index.html para verse antes de que baje la app; aquí se quita al estar lista.
const FUNDIDO_MS = 300

/**
 * Cuánto falta para quitarla. En el teléfono se queda al menos un momento: si se quitaba al instante solo se veía un
 * destello naranja. En la computadora no se hace esperar a nadie.
 */
export const esperaDeEntrada = (msDesdeQueAbrio, enTelefono) => enTelefono ? Math.max(0, 1100 - msDesdeQueAbrio) : 0

export function quitarEntrada() {
  const entrada = document.getElementById('entrada')
  if (!entrada) return () => {}
  const enTelefono = matchMedia('(max-width: 1023px)').matches
  let t2
  const t1 = setTimeout(() => {
    entrada.classList.add('fuera')
    t2 = setTimeout(() => entrada.remove(), FUNDIDO_MS)
  }, esperaDeEntrada(performance.now(), enTelefono))
  return () => { clearTimeout(t1); clearTimeout(t2) }
}
