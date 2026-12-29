/* ── Límite de espera ────────────────────────────────────────
   Con señal mala una petición puede quedarse colgada: ni contesta ni se corta, y la pantalla decía «Creando…» o
   «Actualizado justo ahora» sin fin. Pasado el límite se corta y se trata igual que no tener internet: así entran la
   copia guardada, los reintentos y los avisos que ya existen. */
export const ESPERA_RESPUESTA = 20000   // para que empiece a contestar
export const ESPERA_COMPLETA = 60000    // para que termine de llegar

const llevaArchivo = (cuerpo) => typeof cuerpo === 'object' && cuerpo !== null

export function conLimiteDeEspera(pedir, { respuesta = ESPERA_RESPUESTA, completa = ESPERA_COMPLETA } = {}) {
  return async (url, opciones = {}) => {
    // Subir un archivo (la app de los choferes) sí puede tardar varios minutos
    if (llevaArchivo(opciones.body)) return pedir(url, opciones)
    const control = new AbortController()
    // «AbortError» para que supabase-js no la repita tres veces más: serían otros 60 segundos de espera
    const cortar = () => control.abort(Object.assign(new Error('Failed to fetch'), { name: 'AbortError' }))
    const deAfuera = opciones.signal
    if (deAfuera?.aborted) control.abort(deAfuera.reason)
    else deAfuera?.addEventListener('abort', () => control.abort(deAfuera.reason), { once: true })
    const reloj = setTimeout(cortar, respuesta)
    try {
      const r = await pedir(url, { ...opciones, signal: control.signal })
      const resto = setTimeout(cortar, completa)
      resto.unref?.()
      return r
    } finally { clearTimeout(reloj) }
  }
}
