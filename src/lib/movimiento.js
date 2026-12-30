// La animación de entrada (de la contraseña al panel) y la decisión de moverse o quedarse tranquilo.
// Nadie tiene que elegir nada: se respeta el ajuste del equipo, se mira su fuerza y se mide si la entrada se vio fluida.
const CLAVE = 'movimiento'
const TRABADO_MS = 45      // más de esto entre un cuadro y otro ya se ve a brincos
const TRABADAS = 2         // una vez puede ser casualidad; dos seguidas, ya no
const DIAS_PARA_PROBAR = 14
const CERRAR_MS = 340
const ABRIR_MS = 440
const SUAVE = 'cubic-bezier(.45,.05,.25,1)' // arranca y frena despacio
const QUIETO_MS = 36       // un cuadro así de rápido dice que el equipo ya no está ocupado
const CALMA_MS = 130       // tanto rato seguido así, que la pantalla nueva ya acabó de armarse
const ESPERA_MS = 1600     // lo más que se espera: nadie se queda viendo lo naranja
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

/** Cuánto rato lleva sin trabarse; un cuadro lento o la pantalla a medio cargar empiezan la cuenta otra vez. */
export const contarCalma = (van, ms, lista) => lista && ms <= QUIETO_MS ? van + ms : 0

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
  capa.style.cssText = 'position:fixed;inset:0;z-index:9990;color:#fff;overflow:hidden;will-change:opacity'
  // Solo se mueve, se estira o se aclara: eso lo hace la tarjeta gráfica y no se corta aunque el equipo esté ocupado
  const opciones = { duration: CERRAR_MS, easing: SUAVE, fill: 'both' }
  let cerrar
  try {
    if (typeof marca === 'string') {
      capa.innerHTML = marca
      capa.style.background = color
      capa.style.boxShadow = `0 0 0 50vmax ${color}` // si la barra del navegador cambia de tamaño, no asoma una franja
      document.body.append(capa)
      cerrar = capa.animate([{ opacity: 0 }, { opacity: 1 }], opciones)
    } else {
      const r = marca.getBoundingClientRect(), ancho = window.innerWidth, alto = window.innerHeight
      const fondo = document.createElement('div')
      fondo.style.cssText = `position:absolute;inset:0;background:${color};transform-origin:0 0;will-change:transform`
      const copia = marca.cloneNode(true)
      copia.style.cssText = `position:absolute;box-sizing:border-box;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:none;will-change:transform,opacity`
      capa.append(fondo, copia)
      document.body.append(capa)
      cerrar = fondo.animate([
        { transform: `translate(${r.left}px, ${r.top}px) scale(${r.width / ancho}, ${r.height / alto})` }, { transform: 'none' },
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

/** Espera a que la pantalla nueva esté puesta y ya no tenga ocupado al equipo; con un tope. */
function quieta(lista) {
  return Promise.race([esperar(ESPERA_MS), new Promise(listo => {
    let antes = performance.now(), van = 0
    const inicio = antes
    const cuadro = () => {
      const ahora = performance.now()
      van = contarCalma(van, ahora - antes, lista())
      antes = ahora
      if (van >= CALMA_MS || ahora - inicio > ESPERA_MS) listo()
      else requestAnimationFrame(cuadro)
    }
    requestAnimationFrame(cuadro)
  })])
}

async function aclarar(capa, lista) {
  capa.style.pointerEvents = 'none'
  try {
    // Lo que tarda en armarse no se ve, pero tampoco se hace esperar a nadie
    await quieta(lista)
    let cuadros = 0, primero = 0, ultimo = 0, midiendo = !document.hidden
    const cuadro = (t) => { if (!primero) primero = t; else cuadros++; ultimo = t; if (midiendo) requestAnimationFrame(cuadro) }
    requestAnimationFrame(cuadro)
    // El logo se va primero: encima de los letreros de la pantalla nueva se veía encimado
    capa.lastElementChild?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ABRIR_MS * .45, easing: 'ease-out', fill: 'forwards' })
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
