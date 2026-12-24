/* Recorridos guiados (onboarding) sobre la pantalla real: un foco animado señala cada cosa y una tarjeta la
   explica. Arrancan solos la primera vez que se entra a la pantalla; «¿Cómo se usa?» los repite.
   Cada paso:
   - objetivo: selector CSS (o lista: el primero que se vea), o { sel, texto } para un botón por su texto.
     Sin objetivo, la tarjeta va al centro. Si el objetivo no está en pantalla (p. ej. aún no hay datos),
     el paso se salta.
   - texto / textoMovil: en el teléfono se usa textoMovil si existe.
   - toca: muestra un dedo animado sobre el objetivo (es algo que se toca).
   - escena: ilustración animada de la Guía (components/Ilustracion.jsx). */

const AYUDA = {
  objetivo: '[data-recorrido="ayuda"]',
  titulo: '¿Dudas? Aquí está la ayuda',
  texto: '«¿Cómo se usa?» repite este recorrido y trae los tutoriales animados de esta pantalla.',
  toca: true,
}

export const RECORRIDOS = {
  '/dashboard': {
    id: 'panel',
    pasos: [
      {
        titulo: 'Un recorrido rápido',
        texto: 'En menos de un minuto te enseñamos dónde está cada cosa. Puedes saltarlo y repetirlo cuando quieras.',
        escena: 'flujo',
      },
      {
        objetivo: '[data-recorrido="campana"]',
        titulo: 'La campana',
        texto: 'Aquí llegan los avisos urgentes: un camión con falla crítica, uno sin señal, cortes con diferencia. Al final de la lista, «Activar» te los manda a este equipo aunque cierres el panel.',
        toca: true,
      },
      {
        objetivo: ['header button[aria-label="Buscar"]', 'header .header-search-input'],
        titulo: 'Buscar',
        texto: 'Escribe lo que necesitas (una pantalla, «pin», «teléfono perdido») y te lleva directo.',
        toca: true,
      },
      {
        objetivo: '[data-recorrido="indicadores"]',
        titulo: 'Tu día en números',
        texto: 'Ventas de hoy, cajas abiertas, lo vendido en ruta y lo que falta reabastecer. Toca cualquiera para ver el detalle.',
      },
      {
        objetivo: '[data-recorrido="primeros-pasos"]',
        titulo: 'Configura las rutas',
        texto: 'Este aviso te dice qué falta para que los camiones trabajen: vehículos, rutas, choferes y la app. Sigue el paso que te marca.',
      },
      {
        objetivo: ['nav[aria-label="Accesos rápidos"]', 'aside nav'],
        titulo: 'Moverte por el panel',
        texto: 'El menú tiene todas las pantallas: Rutas para los camiones, Ventas, Inventario, Cajas y la Guía.',
        textoMovil: 'Con el pulgar: Panel, Rutas, Ventas e Inventario están a un toque. El resto, en «Más».',
      },
      {
        titulo: 'Listo',
        texto: 'En cada pantalla, «¿Cómo se usa?» repite su recorrido y trae los tutoriales. La Guía completa está en el menú.',
      },
    ],
  },

  '/rutas': {
    id: 'rutas',
    pasos: [
      {
        objetivo: 'main .page-header-acciones .segmentado',
        titulo: 'Cinco partes',
        texto: 'Jornadas: los camiones del día. Pedidos: lo que llevan a las sucursales. Rutas, Vehículos y Chequeo: lo que configuras una vez.',
      },
      {
        objetivo: 'main .filtro-periodo',
        titulo: '¿Qué día quieres ver?',
        texto: 'Elige el día o el periodo. «Hoy» es lo normal; «Semana» y «Mes» sirven para comparar.',
      },
      {
        objetivo: 'main .kpi-bar',
        titulo: 'El resumen',
        texto: 'Camiones en ruta, lo vendido, cómo salieron los chequeos y el efectivo que todavía deben los choferes.',
      },
      {
        objetivo: 'main [aria-label="Mapa de los camiones"]',
        titulo: 'El mapa',
        texto: 'Dónde va cada camión. Toca uno para ver su recorrido y sus ventas. Rojo: sin señal o con un problema.',
        textoMovil: 'Dónde va cada camión; toca uno para ver su recorrido. Para moverlo, toca «Mover el mapa»: así el dedo no se atora al bajar la página.',
      },
      {
        objetivo: '[data-recorrido="jornadas"]',
        titulo: 'Cada camión',
        texto: 'Toca una jornada para ver su cierre, ventas y merma. Arriba puedes buscar una venta por su folio. «Exportar a Excel» descarga la tabla.',
      },
      AYUDA,
    ],
  },

  '/distribuidores': {
    id: 'distribuidores',
    pasos: [
      {
        objetivo: { sel: 'main button', texto: 'Dar acceso' },
        titulo: 'Dar acceso a la app',
        texto: 'Eliges a la persona, su papel (chofer, encargado o almacén) y su PIN de 4 dígitos. Con eso entra en el teléfono del camión.',
        toca: true,
      },
      {
        objetivo: '[data-recorrido="personal"]',
        titulo: 'Tu gente en ruta',
        texto: 'Cada persona con lo que vendió, su merma y el efectivo que tiene a cargo. Tócala para cambiar su PIN o quitarle el acceso.',
      },
      {
        objetivo: ['main input[placeholder^="Buscar"]', 'main input[type="search"]'],
        titulo: 'Encontrar a alguien',
        texto: 'Busca por nombre o usuario, o filtra por papel.',
      },
      AYUDA,
    ],
  },

  '/descarga-choferes': {
    id: 'descarga',
    pasos: [
      {
        objetivo: '[data-recorrido="enlace-publico"]',
        titulo: 'El enlace para compartir',
        texto: 'Cópialo y mándalo por WhatsApp. No pide contraseña: solo sirve para bajar la app.',
      },
      {
        objetivo: '[data-recorrido="app-chofer"]',
        titulo: 'La app de los choferes',
        texto: 'La versión publicada, con su botón de descarga y el código QR: el chofer lo escanea con la cámara y la instala.',
        escena: 'descarga',
      },
      {
        objetivo: '[data-recorrido="publicar"]',
        titulo: 'Publicar una versión nueva',
        texto: 'Cuando te pasen una versión nueva (.apk), súbela aquí con su número. Se instala encima de la anterior, sin perder datos.',
      },
      AYUDA,
    ],
  },
}

const CLAVE = (id) => `recorrido:${id}`
export const recorridoVisto = (id) => { try { return localStorage.getItem(CLAVE(id)) === '1' } catch { return true } }
export const marcarRecorrido = (id) => { try { localStorage.setItem(CLAVE(id), '1') } catch { /* sin almacenamiento */ } }
export const reiniciarRecorridos = () => {
  try { Object.values(RECORRIDOS).forEach(r => localStorage.removeItem(CLAVE(r.id))) } catch { /* sin almacenamiento */ }
}

// Pide repetir el recorrido de la pantalla actual (lo escucha Layout).
export const pedirRecorrido = () => window.dispatchEvent(new Event('app:recorrido'))

// El elemento que señala un paso, o null. Solo cuenta si se ve (tiene tamaño).
export function buscarObjetivo(objetivo, raiz = document) {
  if (!objetivo) return null
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  if (typeof objetivo === 'object' && !Array.isArray(objetivo)) {
    return [...raiz.querySelectorAll(objetivo.sel)].find(el => visible(el) && el.textContent.includes(objetivo.texto)) ?? null
  }
  for (const sel of [].concat(objetivo)) {
    const el = [...raiz.querySelectorAll(sel)].find(visible)
    if (el) return el
  }
  return null
}

// Dónde va la tarjeta: en el teléfono abajo (al alcance del pulgar), salvo que el objetivo esté en la mitad de
// abajo; en computadora debajo del objetivo si cabe, si no arriba; sin objetivo, al centro.
export function posicionTarjeta(rect, { ancho, alto, movil, tarjeta = { ancho: 360, alto: 240 }, margen = 16 }) {
  if (!rect) return { modo: 'centro' }
  if (movil) return { modo: rect.top + rect.height / 2 > alto * 0.55 ? 'arriba' : 'abajo' }
  const left = Math.min(Math.max(rect.left, margen), ancho - tarjeta.ancho - margen)
  if (rect.bottom + margen + tarjeta.alto <= alto) return { modo: 'flotante', top: rect.bottom + margen, left }
  if (rect.top - margen - tarjeta.alto >= 0) return { modo: 'flotante', top: rect.top - margen - tarjeta.alto, left }
  return { modo: 'flotante', top: Math.max(margen, alto - tarjeta.alto - margen), left }
}
