// La animación de entrada (de la contraseña al panel) y la decisión de moverse o quedarse tranquilo.
// Nadie tiene que elegir nada: se respeta el ajuste del equipo, se mira su fuerza y se mide si la entrada se vio fluida.
const CLAVE = 'movimiento'
const TRABADO_MS = 45      // más de esto entre un cuadro y otro ya se ve a brincos
const TRABADAS = 2         // una vez puede ser casualidad; dos seguidas, ya no
const DIAS_PARA_PROBAR = 14
const CERRAR_MS = 280
const ABRIR_MS = 380
const DIA_MS = 86400000

/* ── La decisión (sin pantalla, para poder probarla) ── */
export const vaTrabado = (cuadros, ms) => cuadros < 2 || ms / cuadros > TRABADO_MS

/** Cómo queda la cuenta después de una entrada. */
export const anotar = (antes, fluida, ahora) => ({ trabadas: fluida ? 0 : Math.min(TRABADAS, (antes?.trabadas ?? 0) + 1), cuando: ahora })

export function convieneTranquilo({ pideMenos = false, memoria, nucleos, medido, ahora = Date.now() } = {}) {
  if (pideMenos) return true
  if (memoria <= 2 || nucleos <= 2) return true // sin el dato (iPhone) la comparación da falso
  return (medido?.trabadas ?? 0) >= TRABADAS && ahora - medido.cuando < DIAS_PARA_PROBAR * DIA_MS
}

/* ── En la pantalla ── */
const medido = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) } catch { return null } }
const pregunta = () => window.matchMedia('(prefers-reduced-motion: reduce)')

export const tranquilo = () => document.documentElement.classList.contains('tranquilo')

function revisar() {
  document.documentElement.classList.toggle('tranquilo', convieneTranquilo({
    pideMenos: pregunta().matches, memoria: navigator.deviceMemory, nucleos: navigator.hardwareConcurrency, medido: medido(),
  }))
}

/** Al abrir la app, antes de pintar. Si cambian el ajuste del equipo, se nota al momento. */
export function vigilarMovimiento() {
  revisar()
  pregunta().addEventListener?.('change', revisar)
}

const esperar = (ms) => new Promise(listo => setTimeout(listo, ms))
// Con la app en segundo plano las animaciones se detienen: nunca se espera más de lo que duran
const acabe = (animacion, ms) => Promise.race([animacion.finished.catch(() => {}), esperar(ms + 150)])

/**
 * El color de la marca crece hasta tapar todo, detrás se pone la pantalla nueva y luego se aclara.
 * @param poner  pone la pantalla nueva; corre con todo tapado
 * @param marca  lo que se ve al centro: un elemento que ya está en la pantalla (sale de ahí) o su HTML
 * @param color  el naranja de la app
 * @param lista  dice si la pantalla nueva ya se puede ver
 * Termina cuando la pantalla nueva está puesta; aclararla sigue por su cuenta.
 */
export async function pasarCortina(poner, { marca, color, lista = () => true }) {
  if (tranquilo() || document.hidden || !document.body.animate) return poner()
  const capa = document.createElement('div')
  capa.setAttribute('aria-hidden', 'true')
  capa.style.cssText = `position:fixed;inset:0;z-index:9990;background:${color};color:#fff;overflow:hidden;will-change:opacity`
  const opciones = { duration: CERRAR_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }
  let cerrar
  try {
    if (typeof marca === 'string') {
      capa.innerHTML = marca
      capa.style.boxShadow = `0 0 0 50vmax ${color}` // si la barra del navegador cambia de tamaño, no asoma una franja
      document.body.append(capa)
      cerrar = capa.animate([{ opacity: 0 }, { opacity: 1 }], opciones)
    } else {
      const r = marca.getBoundingClientRect(), ancho = window.innerWidth, alto = window.innerHeight
      const copia = marca.cloneNode(true)
      copia.style.cssText = `position:absolute;box-sizing:border-box;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:none`
      capa.append(copia)
      document.body.append(capa)
      cerrar = capa.animate([
        { clipPath: `inset(${r.top}px ${ancho - r.right}px ${alto - r.bottom}px ${r.left}px)` }, { clipPath: 'inset(0px)' },
      ], opciones)
      copia.animate([{ transform: 'none' }, { transform: `translate(${(ancho - r.width) / 2 - r.left}px, ${(alto - r.height) / 2 - r.top}px)` }], opciones)
    }
    await acabe(cerrar, CERRAR_MS)
    await poner()
  } catch (error) {
    capa.remove()
    throw error
  }
  aclarar(capa, lista)
}

async function aclarar(capa, lista) {
  capa.style.pointerEvents = 'none'
  try {
    // Lo que tarda en armarse no se ve, pero tampoco se hace esperar a nadie
    for (const inicio = performance.now(); performance.now() - inicio < 1200;) { await esperar(40); if (lista()) break }
    let cuadros = 0, primero = 0, ultimo = 0, midiendo = !document.hidden
    const cuadro = (t) => { if (!primero) primero = t; else cuadros++; ultimo = t; if (midiendo) requestAnimationFrame(cuadro) }
    requestAnimationFrame(cuadro)
    await acabe(capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ABRIR_MS, easing: 'ease-in-out', fill: 'both' }), ABRIR_MS)
    if (midiendo && !document.hidden) {
      midiendo = false
      try { localStorage.setItem(CLAVE, JSON.stringify(anotar(medido(), !vaTrabado(cuadros, ultimo - primero), Date.now()))) } catch { /* sin almacenamiento */ }
      revisar()
    }
    midiendo = false
  } finally {
    capa.remove()
  }
}
