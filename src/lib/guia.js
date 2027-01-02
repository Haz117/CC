/* Contenido de la Guía del administrador y avance de los primeros pasos.
   Aquí solo hay datos y lógica (se prueba en tests/guia.test.js); la pantalla está en pages/Guia.jsx. */

/* ── Primeros pasos para poner a andar las rutas ─────────────
   `auto(estado)` dice si el paso ya está hecho con lo que hay en la base; los pasos sin `auto`
   los marca la persona a mano ("Ya lo hice"), porque la web no puede saberlo. `escena` es la
   ilustración animada del paso (components/Ilustracion.jsx). */
export const PASOS = [
  {
    id: 'vehiculos',
    escena: 'camion',
    titulo: 'Da de alta tus camiones',
    porque: 'El chequeo, el kilometraje y el mantenimiento son de cada vehículo, no de la ruta.',
    como: [
      'Entra a Rutas → pestaña Vehículos → «Agregar vehículo».',
      'Escribe el número económico (Eco 12), las placas, la marca, el modelo y el kilometraje actual.',
      'Repite con cada camión, también los de repuesto.',
    ],
    ir: { path: '/rutas', vista: 'vehiculos', texto: 'Ir a Vehículos' },
    auto: (e) => e.vehiculos > 0,
  },
  {
    id: 'rutas',
    escena: 'mapa',
    titulo: 'Crea tus rutas',
    porque: 'Cada ruta lleva su propio inventario, sus ventas y sus folios. El camión puede cambiar; la ruta no.',
    como: [
      'Entra a Rutas → pestaña Rutas → «Agregar ruta».',
      'Ponle nombre (Ruta Norte) y un prefijo corto para los folios (RNORTE). El prefijo no se puede repetir.',
      'Elige el camión con el que sale normalmente. Si un día sale otro, el chofer lo elige en la app.',
    ],
    ir: { path: '/rutas', vista: 'rutas', texto: 'Ir a Rutas' },
    auto: (e) => e.rutas > 0,
  },
  {
    id: 'chequeo',
    escena: 'chequeo',
    titulo: 'Revisa el chequeo del vehículo',
    porque: 'Es lo que el chofer revisa antes de salir. Si falla un punto crítico, la jornada aparece en rojo.',
    como: [
      'Entra a Rutas → pestaña Chequeo. Ya vienen 10 puntos (llantas, frenos, luces, refrigeración, documentos…).',
      'Agrega, edita o desactiva los que quieras. Marca como «crítico» lo que no debe fallar.',
      'Decide si activas «No dejar salir si falla un punto crítico».',
    ],
    ir: { path: '/rutas', vista: 'chequeo', texto: 'Ir a Chequeo' },
  },
  {
    id: 'personal',
    escena: 'pin',
    titulo: 'Da acceso a los choferes',
    porque: 'En el teléfono del camión cada quien entra con su usuario y su PIN de 4 números.',
    como: [
      'Entra a Choferes → «Agregar chofer», escribe su nombre, toca qué va a hacer y ponle un PIN.',
      'Al terminar salen su usuario y su PIN: dáselos, con eso entra.',
      'Si la limitas a una ruta, solo podrá entrar en el teléfono de esa ruta.',
    ],
    ir: { path: '/distribuidores', texto: 'Ir a Choferes' },
    auto: (e) => e.personal > 0,
  },
  {
    id: 'cuenta',
    escena: 'cuenta',
    titulo: 'Crea la cuenta de cada camión',
    porque: 'Es la cuenta con la que el teléfono del camión se conecta. Una por ruta.',
    como: [
      'En la caja del almacén abre «Rutas y camiones», pestaña «Rutas», y toca el celular en el renglón de esa ruta.',
      'Ponle un correo (por ejemplo ruta-norte@cremerias.local) y una contraseña. Con esos entra el teléfono del camión.',
    ],
  },
  {
    id: 'app',
    escena: 'descarga',
    titulo: 'Publica la app de los choferes',
    porque: 'Los choferes la descargan de una página sin contraseña.',
    como: [
      'Ten a la mano el archivo de la app (.apk) y su número de versión.',
      'Entra a App del teléfono → «Publicar una versión nueva» y súbelo.',
      'Copia el enlace de la página o enseña el código QR a los choferes.',
    ],
    ir: { path: '/descarga-choferes', texto: 'Ir a App del teléfono' },
    auto: (e) => e.app,
  },
  {
    id: 'telefono',
    escena: 'telefono',
    titulo: 'Instala la app en el teléfono del camión',
    porque: 'Al entrar con la cuenta del camión, el teléfono queda registrado y aparece en Rutas.',
    como: [
      'En el teléfono abre la página de descarga (escanea el QR) e instala la app.',
      'Entra con el correo y la contraseña de la cuenta del camión.',
      'En Rutas → pestaña Rutas debe aparecer el teléfono con su número de terminal.',
    ],
    ir: { path: '/rutas', vista: 'rutas', texto: 'Ver teléfonos' },
    auto: (e) => e.telefonos > 0,
  },
  {
    id: 'carga',
    escena: 'escaner',
    titulo: 'Haz la primera carga con el escáner',
    porque: 'Lo que cargas al camión es el inventario que el chofer puede vender.',
    como: [
      'En la caja del almacén abre Nuevo surtido y elige la ruta.',
      'Escanea cada producto: la caja de 12 suma 12 piezas; «3*código» suma tres; lo de granel te pide el peso.',
      'Revisa la lista y confirma con «Surtir». El chofer la verá como «Tu carga de hoy».',
      'Al surtir, la caja enseña el QR del pedido. Los pedidos a sucursales el chofer los escanea para llevarlos.',
    ],
  },
]

// estado: { vehiculos, rutas, personal, telefonos: números; app: booleano }; hechos: ids marcados a mano.
export function avancePasos(estado, hechos = []) {
  const marcados = new Set(hechos)
  const pasos = PASOS.map(p => {
    const automatico = Boolean(p.auto)
    const listo = automatico ? Boolean(estado && p.auto(estado)) : marcados.has(p.id)
    return { ...p, automatico, listo }
  })
  const listos = pasos.filter(p => p.listo).length
  return { pasos, listos, total: pasos.length, completo: listos === pasos.length, siguiente: pasos.find(p => !p.listo) ?? null }
}

/* ── Tu día con el panel ── */
export const RUTINA = [
  {
    momento: 'En la mañana',
    tareas: [
      'Inicio: ventas de ayer, cajas abiertas y productos por reabastecer.',
      'Rutas → Jornadas: qué camiones ya salieron y si su chequeo salió bien. Si hay falla crítica, llama al chofer.',
      'Inventario: revisa lo crítico antes de surtir a sucursales y camiones.',
    ],
  },
  {
    momento: 'Durante el día',
    tareas: [
      'Rutas → Jornadas: el mapa muestra dónde va cada camión. Unos minutos sin señal es normal en la sierra; si pasa de 2 horas, la campana te avisa para que llames al chofer.',
      'Si aparece «Envíos con error», ábrelo: dice qué falta. Corrígelo y toca «Reintentar»; si son varios, «Reintentar todos».',
      'Cortes de caja: diferencias de efectivo de las sucursales.',
    ],
  },
  {
    momento: 'Al cierre',
    tareas: [
      'Rutas → Jornadas: revisa que cada camión cerró. «A cargo» es el efectivo que faltó entregar.',
      'Abre la jornada para ver ventas, mermas, lo que sobró y el kilometraje. «Exportar a Excel» descarga el cierre de todos los camiones.',
      'Cortes de caja: que todas las cajas hayan hecho su corte.',
    ],
  },
  {
    momento: 'Cada semana',
    tareas: [
      'Reportes: ventas, mermas, métodos de pago y cortes. Cada uno se imprime o se exporta a Excel.',
      'Sucursales: avance contra la meta del mes.',
      'Rutas → Vehículos: kilometraje y último chequeo de cada camión para programar mantenimiento.',
    ],
  },
]

/* ── Tutoriales por tarea ── */
export const TUTORIALES = [
  {
    id: 'pedidos-sucursales',
    escena: 'camion',
    titulo: 'Mandar pedidos a las sucursales con un camión',
    pasos: [
      'En la caja del almacén surte la sucursal como siempre (Nuevo surtido). Al terminar sale el QR del pedido.',
      'El chofer, al empezar el día, escanea ese QR con su teléfono: el pedido queda a su nombre.',
      'Rutas → Entregas: ves qué pedidos esperan en el almacén, cuáles van en camino y en qué camión.',
      'En la sucursal escanean los códigos de barras que enseña el teléfono del chofer (Recepción → «Recibir»).',
      'Cuando la sucursal confirma, el pedido pasa a «Recibido». Si faltó o llegó dañado algo, sale «Con diferencias».',
    ],
  },
  {
    id: 'cancelar-venta-ruta',
    escena: 'reintento',
    titulo: 'Cancelar una venta de un camión',
    pasos: [
      'El chofer no puede cancelar ventas en el teléfono: si hubo un error, te avisa.',
      'Rutas → Jornadas: en «Buscar venta por folio» escanea el código de barras que enseña el teléfono del chofer (o escribe el folio). Se abre su jornada con la venta marcada.',
      'Toca «Cancelar venta», escribe el motivo y confirma.',
      'La mercancía regresa al camión y lo vendido y el efectivo esperado de la jornada se recalculan.',
    ],
  },
  {
    id: 'cerrar-jornada',
    escena: 'cierre',
    titulo: 'Revisar el cierre de un camión',
    pasos: [
      'Rutas → Jornadas, elige el día.',
      'Abre la jornada del camión: verás lo vendido, las ventas canceladas, la merma y el efectivo.',
      '«Efectivo esperado» = fondo + ventas en efectivo. Si el chofer entregó menos, la diferencia queda «A cargo».',
      'Choferes te dice cuánto lleva acumulado a cargo cada chofer.',
    ],
  },
  {
    id: 'envio-error',
    escena: 'reintento',
    titulo: 'Qué hacer con un «envío con error»',
    pasos: [
      'Es algo que llegó del teléfono pero no se pudo registrar. No se pierde: queda guardado.',
      'Lee el motivo. Lo más común: la venta llegó antes que el inicio de la jornada (se arregla sola al llegar) o un producto que no existe.',
      'Corrige lo que falta (por ejemplo, da de alta el producto) y toca el botón de reintentar.',
    ],
  },
  {
    id: 'cambio-camion',
    escena: 'camion',
    titulo: 'Un camión se descompuso y otro cubre la ruta',
    pasos: [
      'No cambies nada en la ruta: el chofer elige en la app el vehículo con el que sale ese día.',
      'La jornada queda registrada con el vehículo que salió de verdad, y el chequeo se hace a ese vehículo.',
      'Si el cambio es permanente, edita la ruta y cambia su camión de siempre.',
    ],
  },
  {
    id: 'telefono-perdido',
    escena: 'cuenta',
    titulo: 'Se perdió o robaron el teléfono de un camión',
    pasos: [
      'Rutas → pestaña Rutas, en el teléfono toca «Dar de baja». Desde ese momento ya no puede subir nada.',
      'Cambia la contraseña de ese camión en la caja del almacén: «Rutas y camiones», pestaña «Rutas», el celular de su renglón.',
      'En el teléfono nuevo instala la app y entra con la cuenta: queda registrado con otra terminal.',
    ],
  },
  {
    id: 'chofer-sale',
    escena: 'pin',
    titulo: 'Un chofer deja de trabajar',
    pasos: [
      'Choferes → busca a la persona y ábrela → «Dar de baja del teléfono del camión». Ya no podrá entrar en ningún teléfono.',
      'Su historial (jornadas, ventas, efectivo a cargo) se conserva.',
      'Si regresa, al darle acceso de nuevo se le pide un PIN nuevo.',
    ],
  },
  {
    id: 'pin-olvidado',
    escena: 'pin',
    titulo: 'Un chofer olvidó su PIN',
    pasos: [
      'Choferes → la persona → edita y escribe un PIN nuevo.',
      'El teléfono lo toma la próxima vez que tenga señal.',
      'Dos personas pueden tener el mismo PIN: cada quien entra con su usuario y su PIN.',
    ],
  },
  {
    id: 'nueva-version',
    escena: 'descarga',
    titulo: 'Publicar una versión nueva de la app',
    pasos: [
      'App del teléfono → «Publicar una versión nueva»: sube el .apk, escribe la versión (1.5.0) y qué cambió.',
      'La página de descarga muestra la nueva al momento.',
      'En cada teléfono, descarga e instala encima: no se pierden los datos.',
    ],
  },
  {
    id: 'notificaciones',
    escena: 'campana',
    titulo: 'Recibir los avisos urgentes en el teléfono o la computadora',
    pasos: [
      'Toca la campana de arriba y, al final, «Activar». El navegador te pide permiso: acepta.',
      'Te llega una notificación de prueba. Desde ahí, lo urgente (falla crítica en un chequeo, un camión sin señal, envíos con error, cortes con diferencia, productos bajo el mínimo) te llega aunque el panel esté cerrado. El servidor revisa cada 5 minutos y avisa una sola vez de cada cosa.',
      'Al tocar la notificación se abre la pantalla del aviso.',
      'Se activa por equipo: hazlo en tu teléfono y en tu computadora si quieres recibirlos en los dos. Al cerrar sesión ese equipo deja de recibirlos.',
      'En la campana, «Equipos» muestra qué teléfonos y computadoras reciben los avisos. Si se pierde uno, quítalo desde ahí.',
      'En iPhone primero instala el panel como app (Compartir → «Agregar a inicio») y actívalo desde ahí; en el navegador de iPhone solo avisa con el panel abierto.',
    ],
  },
  {
    id: 'sin-senal',
    escena: 'senal',
    titulo: 'Un camión lleva horas sin señal',
    pasos: [
      'La campana avisa cuando un camión en ruta pasa más de 2 horas sin mandar su ubicación.',
      'Llama al chofer: puede ser solo la sierra, el teléfono sin pila o la app cerrada. Las ventas no se pierden: la app las sube al volver la señal.',
      'Si una jornada sigue abierta desde ayer, también aparece en la campana: hay que cerrarla en el teléfono.',
    ],
  },
  {
    id: 'nueva-caja',
    escena: 'cuenta',
    titulo: 'Conectar una caja nueva en una sucursal',
    pasos: [
      'En la computadora nueva abre el programa de la caja con internet.',
      'Entra con tu usuario y contraseña de administrador: la caja se conecta sola y baja todo.',
      'Después cualquier cajero entra normal, también sin internet.',
    ],
  },
]

/* ── Qué hay en cada pantalla ── */
export const PANTALLAS_GUIA = [
  { path: '/dashboard', texto: 'Resumen del día: ventas, tickets, cajas abiertas, camiones en ruta y lo que hay que reabastecer.' },
  { path: '/sucursales', texto: 'Cada tienda con sus ventas del mes, su meta y el crédito con el almacén.' },
  { path: '/cajas', texto: 'Turnos y cortes de caja: efectivo esperado contra contado, faltantes y sobrantes.' },
  { path: '/ventas', texto: 'Todas las ventas de las tiendas con su ticket completo y las canceladas.' },
  { path: '/compras', texto: 'Lo que se le compró a cada proveedor, con sus productos y costos.' },
  { path: '/inventario', texto: 'Existencias por sucursal, productos bajo mínimo, críticos y en promoción.' },
  { path: '/rutas', texto: 'Jornadas de los camiones (mapa, ventas, chequeo, efectivo), rutas, vehículos, puntos del chequeo y gasolina.' },
  { path: '/distribuidores', texto: 'Quién entra a la app del camión, con qué papel y PIN, y cuánto tiene a cargo cada chofer.' },
  { path: '/descarga-choferes', texto: 'Publicar la app de los choferes y compartir la página de descarga.' },
  { path: '/usuarios', texto: 'Personas del sistema y su cuenta para esta página. Con «Nuevo usuario» se dan de alta.' },
  { path: '/gastos', texto: 'Renta, servicios y sueldos de cada mes: cuánto se fue, en qué y en qué sucursal.' },
  { path: '/reportes', texto: 'Ventas, quién gana, cortes, inventario, mermas, métodos de pago y crédito, para revisar y exportar.' },
  { path: '/configuracion', texto: 'Tu cuenta y contraseña, y el historial de quién hizo qué.' },
]

/* ── Palabras que se usan en el sistema ── */
export const GLOSARIO = [
  ['Ruta', 'El recorrido de venta (Ruta Norte). Tiene su inventario, sus ventas y sus folios, como una sucursal.'],
  ['Vehículo', 'El camión. Puede cubrir cualquier ruta; tiene su kilometraje y sus chequeos.'],
  ['Jornada', 'Un día de trabajo de un camión: desde que sale con su carga hasta que cierra y entrega el efectivo.'],
  ['Chequeo', 'La revisión del vehículo antes de salir. «Falla crítica» = falló un punto marcado como crítico.'],
  ['Carga / surtido', 'Lo que el almacén le pasa a una tienda o a un camión. Se captura con el escáner en la caja del almacén.'],
  ['Fondo', 'El efectivo con el que sale el chofer para dar cambio.'],
  ['A cargo', 'Lo que el chofer debía entregar y no entregó (efectivo esperado − efectivo contado).'],
  ['Merma', 'Producto que se echó a perder o se dañó. Se descuenta del inventario con su costo.'],
  ['Folio de venta en ruta', 'Ruta, terminal y número, por ejemplo RNORTE-3F25-000001. El teléfono lo enseña con código de barras para buscar la venta.'],
  ['Terminal', 'El número de 4 caracteres que identifica cada teléfono; va dentro de los folios.'],
  ['Envío con error', 'Algo que mandó un teléfono y no se pudo registrar. Queda guardado para reintentarlo.'],
  ['Sin señal', 'Un camión en ruta que lleva más de 2 horas sin mandar su ubicación. La campana lo avisa.'],
]

/* ── Ayuda de cada pantalla (botón «¿Cómo se usa?» del encabezado) ──
   `tutoriales` son ids de TUTORIALES; `seccion` lleva a una sección de la Guía. */
export const AYUDA = {
  '/sucursales': {
    puntos: [
      'Cada tarjeta es una tienda: ventas del mes, avance contra su meta y cajas abiertas.',
      '«Lo que deben» es lo que la tienda le debe al almacén por lo que se le ha surtido.',
      'Cambia entre tarjetas y tabla con el botón de arriba.',
    ],
    seccion: 'tu-dia',
  },
  '/cajas': {
    puntos: [
      '«Estado de las cajas» dice cuál está en línea, cuál lleva más de una hora sin avisar («Desconectada») y cuál tiene ventas por subir. Se actualiza cada minuto.',
      'Si una caja lleva 3 días sin poder guardar su respaldo, lo dice en rojo ahí mismo, con qué hacer. Se quita solo.',
      'Cada turno muestra el fondo, las entradas, los retiros y el efectivo esperado contra el contado.',
      '«Con faltante» o «Con sobrante» es la diferencia al hacer el corte. Ábrelo para ver el detalle.',
      '«Sin corte» son cajas que se cerraron sin contar el efectivo.',
    ],
    tutoriales: ['nueva-caja'],
  },
  '/compras': {
    puntos: [
      'Lo que se le compró a cada proveedor en el periodo. Se captura en la caja del almacén; aquí se consulta.',
      'Toca una compra para ver sus productos, cuánto costó cada uno y lo que vino de regalo.',
    ],
  },
  '/gastos': {
    puntos: [
      'Con las flechas cambias de mes. Arriba está todo lo que se fue: gastos y sueldos juntos.',
      '«En qué sucursal» y «En qué se fue» te dicen dónde se va más dinero.',
      '«Nómina» suma las semanas de cada persona. Cada semana cuenta en el mes en que cae su lunes, igual que en la caja.',
      'Debajo de cada persona dice «Pagado» o cuánto falta por pagarle. Se marca en la caja, en «Nómina», con «Ya pagué».',
      'Se captura en la caja del almacén; aquí se consulta.',
    ],
  },
  '/ventas': {
    puntos: [
      '«Total vendido» ya no cuenta las canceladas ni lo que se devolvió a los clientes, igual que en la caja.',
      'Todas las ventas de las tiendas. Filtra por periodo y sucursal, busca por folio o cajero, o muestra solo las canceladas.',
      'Toca una venta para ver el ticket completo; las canceladas aparecen marcadas.',
      'Las ventas de los camiones están en Rutas → Jornadas: ahí se buscan por folio, también con el escáner.',
    ],
  },
  '/inventario': {
    puntos: [
      'Existencia de cada producto por sucursal.',
      '«Bajo mínimo» y «Críticos» te dicen qué surtir primero.',
      '«Promociones» sale si hay alguna: qué producto, cuánto baja y hasta cuándo. Se ponen en la caja del almacén.',
      'Lo que se surte a una tienda o a un camión se captura en la caja del almacén, con el escáner.',
    ],
    seccion: 'primeros-pasos',
  },
  '/rutas': {
    puntos: [
      'Jornadas: los camiones del día en el mapa, lo vendido, la merma, el chequeo y el efectivo «a cargo».',
      'Rutas y Vehículos: da de alta camiones y rutas; aquí también das de baja un teléfono perdido.',
      'Chequeo: los puntos que el chofer revisa antes de salir y si una falla crítica impide salir.',
      'Gasolina: cuánto se gastó en el mes y cuántos kilómetros da cada camión por litro. Se anota en la caja del almacén.',
      'Entregas: los pedidos a sucursales, si esperan en el almacén, en qué camión van y si ya los recibieron.',
      'Para encontrar una venta de ruta, escanea en Jornadas el código del folio que enseña el teléfono del chofer.',
      'Una venta de ruta mal hecha se cancela aquí (en la jornada): el chofer no puede cancelar.',
      '«Envíos con error» aparece solo si algo del teléfono no se pudo registrar: dice qué falta.',
    ],
    tutoriales: ['pedidos-sucursales', 'cancelar-venta-ruta', 'cerrar-jornada', 'sin-senal', 'envio-error', 'cambio-camion', 'telefono-perdido', 'notificaciones'],
    seccion: 'primeros-pasos',
  },
  '/distribuidores': {
    puntos: [
      'Aquí decides quién entra a la app del camión, con qué papel (chofer o almacén) y su PIN.',
      'Dos personas pueden tener el mismo PIN: en el teléfono cada quien entra con su usuario y su PIN.',
      'Dile a cada chofer su usuario (sale debajo de su nombre) y su PIN. El teléfono recuerda el último usuario.',
      '«A cargo» es el efectivo que cada chofer no ha entregado.',
    ],
    tutoriales: ['pin-olvidado', 'chofer-sale', 'cerrar-jornada'],
  },
  '/descarga-choferes': {
    puntos: [
      'Sube aquí cada versión de la app de los choferes (.apk).',
      'Los choferes la bajan de la página pública, sin contraseña: comparte el enlace o enseña el QR.',
      'Para actualizar, se instala la nueva encima de la anterior: no se pierden datos.',
    ],
    tutoriales: ['nueva-version'],
  },
  '/usuarios': {
    puntos: [
      'Si alguien quiso entrar a una caja fuera de su horario, arriba aparece con «Dejarlo entrar» (le sirve una sola vez) y «No dejar entrar» (hoy ya no entra; mañana entra a su hora).',
      'Los minutos de tolerancia, las vacaciones y los días libres se ponen en la caja, en «Usuarios y horarios».',
      '«Nuevo usuario» da de alta a una persona: su nombre, su usuario y contraseña para la caja, su puesto y su sucursal o ruta.',
      '¿Quedó en la sucursal equivocada? El lápiz («Cambiar puesto o sucursal») lo corrige.',
      'El administrador va siempre en el almacén central: ve todas las sucursales y no hay que elegirle una.',
      'El botón de la cadena sale solo en administradores y rutas: les crea su cuenta para esta página o para el teléfono del camión. A cajeros y supervisores les basta la caja.',
      'El PIN de los choferes se pone en Choferes.',
    ],
    seccion: 'primeros-pasos',
  },
  '/reportes': {
    puntos: [
      'Elige el reporte (ventas, quién gana, cortes, inventario, mermas, métodos de pago o crédito) y el periodo.',
      '«Quién gana» dice cuánto de la ganancia es del almacén y cuánto de cada tienda y ruta, antes de gastos y sueldos. Para compararlo con la caja elige «Este mes».',
      'Cada reporte se imprime (o se guarda como PDF) y su tabla se pasa a Excel con «Exportar a Excel».',
    ],
    seccion: 'tu-dia',
  },
  '/configuracion': {
    puntos: [
      '«Mi cuenta» para cambiar tu contraseña.',
      '«Historial» para ver quién hizo qué. Los tickets y los datos de la empresa se cambian en la caja del almacén.',
    ],
  },
}

// Recorrido en video por el panel, con voz y letreros (public/videos)
export const VIDEO = { titulo: 'El administrador en su teléfono', archivo: '/videos/administrador.mp4', dura: '1:11' }
