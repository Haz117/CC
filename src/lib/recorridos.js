/* Recorridos guiados (onboarding) sobre la pantalla real: un foco animado señala cada cosa y una tarjeta la
   explica. El del Inicio arranca solo la primera vez; los demás, con «¿Cómo se usa?».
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
  textoMovil: '«Ayuda» repite este recorrido y trae los tutoriales animados de esta pantalla.',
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
        texto: 'Lo vendido en el mes, cajas abiertas, lo vendido en ruta y lo que falta reabastecer. Toca cualquiera para ver el detalle.',
      },
      {
        objetivo: '[data-recorrido="primeros-pasos"]',
        titulo: 'Configura las rutas',
        texto: 'Este aviso te dice qué falta para que los camiones trabajen: vehículos, rutas, choferes y la app. Sigue el paso que te marca.',
      },
      {
        objetivo: ['nav[aria-label="Accesos rápidos"]', 'aside nav'],
        titulo: 'Moverte por el panel',
        texto: 'El menú tiene todas las pantallas: Compras, Inventario, Rutas y camiones, Ventas, Cortes de caja, Gastos y la Guía.',
        textoMovil: 'Con el pulgar: Inicio, Rutas, Ventas e Inventario están a un toque. El resto, en «Más».',
      },
      {
        titulo: 'Listo',
        texto: 'En cada pantalla, «¿Cómo se usa?» repite su recorrido y trae los tutoriales. La Guía completa está en el menú.',
        textoMovil: 'En cada pantalla, «Ayuda» repite su recorrido y trae los tutoriales. La Guía completa está en «Más».',
      },
    ],
  },

  '/rutas': {
    id: 'rutas',
    pasos: [
      {
        objetivo: 'main .page-header-acciones .segmentado',
        titulo: 'Seis partes',
        texto: 'Jornadas: los camiones del día. Entregas: lo que llevan a las sucursales. Rutas, Vehículos y Chequeo: lo que configuras una vez. Gasolina: lo que gasta cada camión.',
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
        objetivo: { sel: 'main button', texto: 'Agregar chofer' },
        titulo: 'Agregar a alguien al camión',
        texto: 'Escribe su nombre, toca qué va a hacer y ponle un PIN de 4 números. Al final te da su usuario para entrar al teléfono del camión.',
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
      },
      {
        objetivo: '[data-recorrido="publicar"]',
        titulo: 'Publicar una versión nueva',
        texto: 'Cuando te pasen una versión nueva (.apk), súbela aquí con su número. Se instala encima de la anterior, sin perder datos.',
      },
      AYUDA,
    ],
  },

  '/sucursales': {
    id: 'sucursales',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Para ver cómo va cada tienda: cuánto vendió este mes, si va llegando a su meta y si tiene cajas abiertas.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .kpi-bar',
        titulo: 'Los números de todas juntas',
        texto: 'Arriba está el resumen de todas tus tiendas. Si un número sale en rojo, algo necesita tu atención.',
      },
      {
        objetivo: 'main .segmentado',
        titulo: 'Tarjetas o tabla',
        texto: 'Toca aquí para cambiar cómo se ven: en tarjetas (más visual) o en tabla (para comparar). También puedes ver solo las activas.',
        toca: true,
      },
      {
        objetivo: ['main input[type="search"]', 'main input[placeholder^="Buscar"]'],
        titulo: 'Buscar una tienda',
        texto: 'Escribe su nombre para encontrarla rápido.',
      },
      {
        titulo: 'Un dato importante',
        texto: '«Lo que deben» es lo que la tienda le debe al almacén por la mercancía que se le ha mandado.',
      },
      AYUDA,
    ],
  },

  '/cajas': {
    id: 'cajas',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Para revisar el dinero de cada caja: con cuánto abrió, cuánto entró y si al cerrar faltó o sobró efectivo.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .filtro-periodo',
        titulo: 'Elige el día',
        texto: 'Primero escoge qué día o periodo quieres revisar. Lo normal es «Hoy».',
        toca: true,
      },
      {
        objetivo: 'main .kpi-bar',
        titulo: 'El resumen del dinero',
        texto: 'Cuántas cajas están abiertas y cuántas cerraron con faltante o sobrante.',
      },
      {
        objetivo: ['main table tbody tr', 'main .lista-movil > li'],
        titulo: 'Cada turno de caja',
        texto: 'Cada renglón es un turno. «Con faltante»: faltó dinero al contar. «Con sobrante»: sobró. «Sin corte»: cerraron sin contar. Toca uno para ver el detalle.',
        toca: true,
      },
      AYUDA,
    ],
  },

  '/gastos': {
    id: 'gastos',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Para ver cuánto se fue en el mes en renta, luz, transporte y sueldos.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .mes-pasos',
        titulo: 'Elige el mes',
        texto: 'Con las flechas vas al mes anterior o regresas al de hoy.',
        toca: true,
      },
      {
        objetivo: 'main .kpi-bar',
        titulo: 'Cuánto se fue',
        texto: 'El total junta los gastos y los sueldos. Al lado va cada uno por separado.',
      },
      {
        objetivo: 'main .segmentado',
        titulo: 'Gastos o nómina',
        texto: 'Toca aquí para ver la lista de gastos o lo que gana cada persona y si ya se le pagó.',
        toca: true,
      },
      AYUDA,
    ],
  },

  '/ventas': {
    id: 'ventas',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Aquí están todas las ventas de las tiendas, con su ticket. Sirve para buscar una venta o revisar cancelaciones.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .barra-filtros',
        titulo: 'Busca y filtra',
        texto: 'Escoge el día y la sucursal. Para encontrar una venta, escribe su folio o el nombre del cajero.',
      },
      {
        objetivo: 'main .segmentado',
        titulo: 'Solo las canceladas',
        texto: 'Toca aquí para ver solo las ventas canceladas, o todas.',
        toca: true,
      },
      {
        objetivo: ['main table tbody tr', 'main .lista-movil > li'],
        titulo: 'Ver el ticket',
        texto: 'Toca cualquier venta para ver su ticket completo: qué se vendió, cuánto y cómo pagaron.',
        toca: true,
      },
      {
        titulo: '¿Y las ventas de los camiones?',
        texto: 'No están aquí: las encuentras en Rutas → Jornadas.',
      },
      AYUDA,
    ],
  },

  '/compras': {
    id: 'compras',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Para ver qué se le compró a cada proveedor y cuánto costó. Se captura en la caja del almacén; aquí se consulta.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .filtro-periodo',
        titulo: 'Elige las fechas',
        texto: 'Empieza en este mes. Puedes ver un día, una semana u otras fechas.',
        toca: true,
      },
      {
        objetivo: 'main .kpi-bar',
        titulo: 'Cuánto se compró',
        texto: 'El total del periodo, en cuántas compras y a cuántos proveedores.',
      },
      {
        objetivo: ['main table tbody tr', 'main .lista-movil > li'],
        titulo: 'Cada compra',
        texto: 'Toca una para ver sus productos, cuánto costó cada uno y lo que vino de regalo. Arriba buscas por proveedor, folio o nota.',
        toca: true,
      },
      AYUDA,
    ],
  },

  '/inventario': {
    id: 'inventario',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Para saber cuánto hay de cada producto en cada sucursal y qué se está acabando.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .kpi-bar',
        titulo: 'Lo que se está acabando',
        texto: '«Bajo mínimo» y «Críticos» te dicen qué hay que surtir primero. Empieza por ahí.',
      },
      {
        objetivo: 'main input[placeholder^="Buscar"]',
        titulo: 'Busca un producto',
        texto: 'Escribe el nombre del producto o elige una sucursal para ver solo esa.',
      },
      {
        objetivo: 'main .segmentado',
        titulo: 'Tarjetas o lista',
        texto: 'Toca aquí para cambiar cómo se ven los productos.',
        toca: true,
      },
      {
        titulo: '¿Cómo se surte?',
        texto: 'La mercancía se manda a las tiendas y camiones desde la caja del almacén, escaneando los productos. Aquí solo se consulta.',
      },
      AYUDA,
    ],
  },

  '/usuarios': {
    id: 'usuarios',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Aquí das de alta a las personas que usan el sistema y les das acceso a la web o al teléfono del camión.',
        escena: 'flujo',
      },
      {
        objetivo: { sel: 'main button', texto: 'Nuevo usuario' },
        titulo: 'Agregar a alguien',
        texto: 'Toca «Nuevo usuario». Escribe su nombre, toca qué va a hacer y dónde trabaja, y ponle una contraseña. Si te equivocas de sucursal, se cambia con el lápiz.',
        toca: true,
      },
      {
        objetivo: 'main .segmentado',
        titulo: 'Ver por puesto',
        texto: 'Toca un puesto (administrador, supervisor o cajero) para ver solo a esas personas.',
        toca: true,
      },
      {
        objetivo: ['main table tbody tr', 'main .lista-movil > li'],
        titulo: 'Corregir o dar acceso',
        texto: 'El lápiz cambia su puesto o su sucursal. El botón de la cadena sale en administradores y rutas: les crea su cuenta con un correo y una contraseña.',
      },
      {
        titulo: '¿Y los choferes?',
        texto: 'Se dan de alta en Choferes: ahí les pones su PIN y su ruta.',
      },
      AYUDA,
    ],
  },

  '/reportes': {
    id: 'reportes',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Para sacar reportes listos para imprimir o pasar a Excel: ventas, quién gana, cortes, inventario, mermas y más.',
        escena: 'flujo',
      },
      {
        objetivo: 'main .filtro-periodo',
        titulo: '1. Elige el periodo',
        texto: 'Escoge de qué fechas quieres el reporte.',
        toca: true,
      },
      {
        objetivo: 'main .segmentado',
        titulo: '2. Cómo agruparlo',
        texto: 'Por día, por semana, por mes o por sucursal.',
        toca: true,
      },
      {
        titulo: '3. Imprímelo o pásalo a Excel',
        texto: 'Cada reporte tiene su botón para imprimir (o guardar como PDF) y «Exportar a Excel» para hacer cuentas.',
      },
      AYUDA,
    ],
  },

  '/configuracion': {
    id: 'configuracion',
    pasos: [
      {
        titulo: '¿Para qué sirve esta pantalla?',
        texto: 'Aquí cambias tu contraseña y revisas quién hizo qué.',
        escena: 'flujo',
      },
      {
        objetivo: '[data-recorrido="secciones"]',
        titulo: 'Las secciones',
        texto: 'Elige una sección. «Mi cuenta» es para cambiar tu contraseña. «Historial» te dice quién hizo qué y cuándo.',
        toca: true,
      },
      {
        titulo: '¿Y los tickets?',
        texto: 'Los datos de la empresa, los tickets y las formas de pago se cambian en la caja del almacén, no aquí.',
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
  // Ni arriba ni abajo: a su derecha si cabe (p. ej. el menú), antes que taparlo
  const abajoDelTodo = Math.max(margen, alto - tarjeta.alto - margen)
  if (rect.right + margen * 2 + tarjeta.ancho <= ancho) return { modo: 'flotante', top: Math.min(Math.max(rect.top, margen), abajoDelTodo), left: rect.right + margen }
  return { modo: 'flotante', top: abajoDelTodo, left }
}
