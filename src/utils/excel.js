// Un archivo de Excel (.xlsx) con una hoja: arriba dice qué es y de qué fechas; abajo, la tabla con sus títulos en
// color, los importes y las fechas de verdad (se pueden sumar y ordenar) y lista para imprimirse en hojas carta.
// Un .xlsx es un ZIP con archivos XML: aquí se arma a mano para no cargar una librería completa en el teléfono.

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const HOJA = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PAQUETE = 'http://schemas.openxmlformats.org/package/2006'
const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
const MIME = `${TIPO}.sheet`
const LARGO = 46 // de aquí en adelante, el texto se acomoda en varios renglones
const ENCABEZADO = 4

const DINERO = /^-?\d+\.\d{2}$/

// Nombres que no salen bien con solo quitar los guiones bajos
const TITULOS = {
  categoria: 'Categoría', minimo: 'Mínimo', maximo: 'Máximo', metodo: 'Método', vehiculo: 'Vehículo', vendio: 'Vendió',
  gano_la_sucursal: 'Ganó la sucursal', gano_el_almacen: 'Ganó el almacén', a_cargo: 'A cargo del chofer',
  a_cargo_chofer: 'A cargo del chofer', en_telefono: 'En el teléfono', km_salida: 'Km de salida', km_cierre: 'Km de cierre',
  fallas_chequeo: 'Fallas del chequeo', merma: 'Merma en pesos',
}

export const tituloDe = (llave) => TITULOS[llave] ?? (llave.charAt(0).toUpperCase() + llave.slice(1)).replaceAll('_', ' ')

const escapar = (t) => String(t)
  // eslint-disable-next-line no-control-regex
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export const columna = (i) => i < 26 ? String.fromCharCode(65 + i) : columna(Math.floor(i / 26) - 1) + String.fromCharCode(65 + i % 26)

const dosCifras = (n) => String(n).padStart(2, '0')
const momento = (d) => `${dosCifras(d.getDate())}/${dosCifras(d.getMonth() + 1)}/${d.getFullYear()} ${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}`
const esFecha = (v) => v instanceof Date && !Number.isNaN(v.getTime())
const esDinero = (v) => typeof v === 'string' && DINERO.test(v)
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v)
const vacio = (v) => v == null || v === '' || v === '—'
const visible = (v) => vacio(v) ? '' : esFecha(v) ? momento(v) : esDinero(v) ? `$${v}` : String(v)

/* ── Estilos, en el orden en que los usan las celdas ───────── */
const S = { titulo: 1, tituloNumero: 2, texto: 3, largo: 4, numero: 5, dinero: 6, fecha: 7, nombre: 8, detalle: 9 }
const DERECHA = 'horizontal="right" indent="1"'
const IZQUIERDA = 'horizontal="left" indent="1"'
const xf = (formato, letra, relleno, acomodo = '') => `<xf numFmtId="${formato}" fontId="${letra}" fillId="${relleno}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" ${acomodo}/></xf>`
const letra = (tamano, color, negrita) => `<font>${negrita ? '<b/>' : ''}<sz val="${tamano}"/><color rgb="FF${color}"/><name val="Calibri"/></font>`
const pinta = (color) => `<dxf><fill><patternFill patternType="solid"><bgColor rgb="FF${color}"/></patternFill></fill><border><bottom style="thin"><color rgb="FFDDD5CC"/></bottom></border></dxf>`
const ESTILOS = `${XML}<styleSheet xmlns="${HOJA}">`
  + '<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;[Red]\\-&quot;$&quot;#,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts>'
  + `<fonts count="4">${letra(11, '20242A')}${letra(11, 'FFFFFF', true)}${letra(18, 'B45309', true)}${letra(10, '59636F')}</fonts>`
  + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFB45309"/></patternFill></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>'
  + `<cellXfs count="10">${xf(0, 0, 0)}${xf(0, 1, 2, `${IZQUIERDA} wrapText="1"`)}${xf(0, 1, 2, `${DERECHA} wrapText="1"`)}${xf(0, 0, 0, IZQUIERDA)}${xf(0, 0, 0, `${IZQUIERDA} wrapText="1"`)}${xf(0, 0, 0, DERECHA)}${xf(164, 0, 0, DERECHA)}${xf(165, 0, 0, IZQUIERDA)}${xf(0, 2, 0)}${xf(0, 3, 0)}</cellXfs>`
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
  + `<dxfs count="2">${pinta('FBF5EF')}${pinta('FFFFFF')}</dxfs></styleSheet>`

/* ── La hoja ───────────────────────────────────────────────── */
const texto = (donde, valor, estilo) => `<c r="${donde}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`
const numero = (donde, valor, estilo) => `<c r="${donde}" s="${estilo}"><v>${valor}</v></c>`

function celda(donde, v) {
  if (vacio(v)) return ''
  if (esNumero(v)) return numero(donde, v, S.numero)
  if (esDinero(v)) return numero(donde, v, S.dinero)
  // Excel cuenta los días desde 1900, en la hora de aquí
  if (esFecha(v)) return numero(donde, ((v.getTime() - v.getTimezoneOffset() * 60000) / 86400000 + 25569).toFixed(6), S.fecha)
  // Como texto nunca es una fórmula, aunque alguien haya escrito «=» en un motivo
  return texto(donde, v, String(v).length > LARGO ? S.largo : S.texto)
}

function hoja(filas, titulo, detalle) {
  const llaves = Object.keys(filas[0])
  const ultima = ENCABEZADO + filas.length
  const fin = columna(llaves.length - 1)
  const anchos = llaves.map(k => Math.max(12, Math.min(LARGO + 5, Math.max(tituloDe(k).length + 6, ...filas.map(f => visible(f[k]).length + 5)))))
  const deNumeros = llaves.map(k => {
    const llenas = filas.map(f => f[k]).filter(v => !vacio(v))
    return llenas.length > 0 && llenas.every(v => esNumero(v) || esDinero(v))
  })
  const renglones = filas.map((f, i) => {
    const r = ENCABEZADO + 1 + i
    const lineas = Math.max(1, ...llaves.map(k => Math.floor(visible(f[k]).length / LARGO) + 1))
    return `<row r="${r}" ht="${lineas > 1 ? 15.5 * lineas + 5 : 20}" customHeight="1">${llaves.map((k, c) => celda(columna(c) + r, f[k])).join('')}</row>`
  })
  const todo = `A${ENCABEZADO + 1}:${fin}${ultima}`
  // Con regla y no pintadas a mano: al ordenar o filtrar, los renglones siguen alternados
  const regla = (cuando, dxf, orden) => `<conditionalFormatting sqref="${todo}"><cfRule type="expression" dxfId="${dxf}" priority="${orden}" stopIfTrue="1"><formula>${cuando}</formula></cfRule></conditionalFormatting>`
  return `${XML}<worksheet xmlns="${HOJA}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>`
    + `<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${ENCABEZADO}" topLeftCell="A${ENCABEZADO + 1}" state="frozen"/></sheetView></sheetViews>`
    + '<sheetFormatPr defaultRowHeight="20" customHeight="1"/>'
    + `<cols>${anchos.map((a, c) => `<col min="${c + 1}" max="${c + 1}" width="${a}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData><row r="1" ht="28" customHeight="1">${texto('A1', titulo, S.nombre)}</row><row r="2">${texto('A2', detalle, S.detalle)}</row>`
    + `<row r="${ENCABEZADO}" ht="32" customHeight="1">${llaves.map((k, c) => texto(columna(c) + ENCABEZADO, tituloDe(k), deNumeros[c] ? S.tituloNumero : S.titulo)).join('')}</row>`
    + `${renglones.join('')}</sheetData><autoFilter ref="A${ENCABEZADO}:${fin}${ultima}"/>`
    + regla('MOD(ROW(),2)=0', 0, 1) + regla('TRUE', 1, 2)
    + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>'
    + `<pageSetup orientation="${anchos.reduce((a, b) => a + b, 0) > 95 ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>`
    + '<headerFooter><oddFooter>&amp;LCremería&amp;RHoja &amp;P de &amp;N</oddFooter></headerFooter>'
    + `<ignoredErrors><ignoredError sqref="A1:${fin}${ultima}" numberStoredAsText="1"/></ignoredErrors></worksheet>`
}

/* ── El ZIP, sin comprimir ─────────────────────────────────── */
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
function crc32(bytes) {
  let c = 0xFFFFFFFF
  for (const b of bytes) c = CRC[(c ^ b) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

function zip(archivos) {
  const partes = []
  const indice = []
  let donde = 0
  for (const [nombre, contenido] of archivos) {
    const n = new TextEncoder().encode(nombre)
    const datos = new TextEncoder().encode(contenido)
    // Lo que se repite en los dos encabezados: versión, letras en UTF-8, sin comprimir, fecha fija, suma y tamaños
    const comun = new DataView(new ArrayBuffer(26))
    comun.setUint16(0, 20, true); comun.setUint16(2, 0x0800, true); comun.setUint16(8, 0x21, true)
    comun.setUint32(10, crc32(datos), true); comun.setUint32(14, datos.length, true); comun.setUint32(18, datos.length, true)
    comun.setUint16(22, n.length, true)
    const c = new Uint8Array(comun.buffer)
    partes.push(Uint8Array.of(0x50, 0x4B, 3, 4), c, n, datos)
    const resto = new DataView(new ArrayBuffer(14))
    resto.setUint32(10, donde, true)
    indice.push(Uint8Array.of(0x50, 0x4B, 1, 2, 20, 0), c, new Uint8Array(resto.buffer), n)
    donde += 30 + n.length + datos.length
  }
  const largoIndice = indice.reduce((s, p) => s + p.length, 0)
  const cierre = new DataView(new ArrayBuffer(22))
  cierre.setUint32(0, 0x06054B50, true)
  cierre.setUint16(8, archivos.length, true); cierre.setUint16(10, archivos.length, true)
  cierre.setUint32(12, largoIndice, true); cierre.setUint32(16, donde, true)
  const todo = [...partes, ...indice, new Uint8Array(cierre.buffer)]
  const salida = new Uint8Array(donde + largoIndice + 22)
  let p = 0
  for (const parte of todo) { salida.set(parte, p); p += parte.length }
  return salida
}

/** Los bytes del archivo. Las filas son objetos con las mismas llaves; un «12.50» en texto es dinero y un Date, fecha. */
export function libroExcel(filas, titulo, detalle = '', ahora = new Date()) {
  const nombre = escapar(titulo.replace(/[\\/?*[\]:']/g, ' ').trim().slice(0, 31) || 'Hoja')
  const relacion = (id, tipo, destino) => `<Relationship Id="rId${id}" Type="${REL}/${tipo}" Target="${destino}"/>`
  return zip([
    ['[Content_Types].xml', `${XML}<Types xmlns="${PAQUETE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
      + `<Override PartName="/xl/workbook.xml" ContentType="${TIPO}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TIPO}.worksheet+xml"/>`
      + `<Override PartName="/xl/styles.xml" ContentType="${TIPO}.styles+xml"/></Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${PAQUETE}/relationships">${relacion(1, 'officeDocument', 'xl/workbook.xml')}</Relationships>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${PAQUETE}/relationships">${relacion(1, 'worksheet', 'worksheets/sheet1.xml')}${relacion(2, 'styles', 'styles.xml')}</Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${HOJA}" xmlns:r="${REL}"><sheets><sheet name="${nombre}" sheetId="1" r:id="rId1"/></sheets>`
      + `<definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'${nombre}'!$${ENCABEZADO}:$${ENCABEZADO}</definedName></definedNames></workbook>`],
    ['xl/styles.xml', ESTILOS],
    ['xl/worksheets/sheet1.xml', hoja(filas, titulo, `${detalle ? `${detalle}  ·  ` : ''}Sacado el ${momento(ahora)}`)],
  ])
}

/** Descarga las filas en un Excel. @param {string} archivo nombre sin extensión */
export function descargarExcel(filas, archivo, titulo, detalle) {
  if (!filas?.length) return
  const url = URL.createObjectURL(new Blob([libroExcel(filas, titulo, detalle)], { type: MIME }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${archivo}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000) // en el iPhone, soltarlo de inmediato cancelaba la descarga
}
