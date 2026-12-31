// El mensaje que sale al poner el cursor sobre algo que puede dejar duda. Aquí van solo los nombres que no se explican
// solos; «Guardar» o «Cerrar» no lo necesitan. Lo que ya trae su propio `title` manda sobre esto.
export const QUE_HACE = {
  // Números
  'Por reabastecer': 'Pedidos de las tiendas que el almacén todavía no manda',
  'Bajo mínimo': 'Productos que ya bajaron de lo menos que debe tener la tienda',
  'Críticos': 'Les queda la mitad del mínimo o menos: son los más urgentes',
  'Lo que deben': 'Lo que las tiendas le deben al almacén por la mercancía que se les mandó',
  'Ticket promedio': 'Lo que gasta cada cliente en promedio: lo vendido entre el número de ventas',
  'Avance de meta': 'Cuánto se lleva vendido de la meta del mes',
  'Diferencia neta': 'Lo que sobró menos lo que faltó en todos los cortes',
  'Con diferencia': 'Cortes donde el dinero contado no fue igual al que debía haber',
  'Con faltante': 'Al contar había menos dinero del que debía haber',
  'Con sobrante': 'Al contar había más dinero del que debía haber',
  'Sin corte': 'La caja se cerró sin contar el dinero',
  'Con lo que empezó': 'El dinero para dar cambio con el que se abrió la caja',
  'Entradas (+)': 'Dinero que se metió al cajón y no es de ventas',
  'Retiros (−)': 'Dinero que se sacó del cajón antes del corte',
  'Efectivo esperado': 'Lo que debía haber en el cajón según las ventas, las entradas y los retiros',
  'Efectivo contado': 'Lo que se contó en el cajón al hacer el corte',
  'A cargo de choferes': 'Dinero que faltó al entregar y que el chofer tiene que pagar',
  'Entran a esta página': 'Tienen cuenta para ver esta página desde el teléfono o la computadora',
  'Solo en la caja': 'Usan la caja de la tienda, pero no entran a esta página',
  'En camino': 'Ya lo lleva un camión y la tienda todavía no lo recibe',
  'Con diferencias': 'La tienda recibió algo distinto a lo que se mandó',
  'Mermas': 'Producto que se perdió, se echó a perder o se dañó',
  'Quién gana': 'Separa cuánto de la ganancia es del almacén y cuánto de cada tienda',
  // Botones
  'Exportar a Excel': 'Baja lo que ves a un archivo de Excel',
  'Que salga así': 'Acepta la diferencia: el camión puede salir con lo que contó',
  'Que la cuente otra vez': 'Le pide al chofer que vuelva a contar antes de salir',
  'Crear su cuenta': 'Le da entrada a esta página',
  'No dejar entrar': 'Le cierra la entrada al sistema a esta persona por hoy',
  'Mover el mapa': 'Deja arrastrar el mapa con el dedo o el mouse',
}

const NUESTRO = 'queHace'

/** Lo que conviene decir de un elemento, o null si se entiende solo o la pantalla ya lo explica. */
export function mensajeDe(el) {
  const texto = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  if (texto.length <= 40 && Object.hasOwn(QUE_HACE, texto)) return QUE_HACE[texto]
  // Un botón con puro ícono dice su nombre
  if (!texto && el.matches('button, a')) return el.getAttribute('aria-label')
  return null
}

/** Un solo oído para toda la página: sirve también para lo que aparezca después. */
export function explicarAlPasar(documento = document) {
  const alPasar = (e) => {
    if (e.pointerType === 'touch') return
    let el = e.target
    for (let i = 0; el?.matches && i < 4; i++, el = el.parentElement) {
      if (el.title && !(NUESTRO in el.dataset)) return
      const mensaje = mensajeDe(el)
      if (mensaje) {
        // Si más arriba ya hay un mensaje de la pantalla, ese gana
        if (!el.parentElement?.closest('[title]:not([data-que-hace])')) { el.title = mensaje; el.dataset[NUESTRO] = '' }
        return
      }
      if (NUESTRO in el.dataset) { el.removeAttribute('title'); delete el.dataset[NUESTRO] }
    }
  }
  documento.addEventListener('pointerover', alPasar, { passive: true })
  return () => documento.removeEventListener('pointerover', alPasar)
}
