import { useId } from 'react'
import Selector from './Selector'

// Con más que estas (muchas rutas o sucursales) los botones se amontonan: se elige de una lista
const A_LA_VISTA = 6

// Elegir una opción entre pocas viéndolas todas, sin abrir una lista: cada una es un botón grande con su nombre
// y, si hace falta, qué significa. Por dentro son «radio» nativos: con teclado se recorren con las flechas.
// `opciones` es [{ valor, texto, detalle?, icono? }]; `value` vacío = todavía no se elige.
export default function ElegirUno({ titulo, opciones, value, onChange, error, ayuda }) {
  const id = useId()
  const enLista = opciones.length > A_LA_VISTA
  return (
    <fieldset aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined}>
      <legend className="block text-xs font-semibold mb-1.5" style={{ color: '#59636F' }}>{titulo}</legend>
      {enLista && <Selector value={value} onChange={onChange} etiqueta={titulo} className="w-full"
        opciones={opciones.some(o => o.valor === value) ? opciones : [{ valor: value, texto: 'Elige de la lista' }, ...opciones]} />}
      {!enLista && <div className="elegir-uno">
        {opciones.map(({ valor, texto, detalle, icono: Icono }) => (
          <label key={valor} className={`elegir-opcion${valor === value ? ' elegida' : ''}${error ? ' con-error' : ''}`}>
            <input type="radio" name={id} value={valor} checked={valor === value} onChange={() => onChange(valor)} />
            {Icono && <Icono className="w-4 h-4 flex-shrink-0" aria-hidden="true" />}
            <span className="min-w-0">
              <strong>{texto}</strong>
              {detalle && <small>{detalle}</small>}
            </span>
          </label>
        ))}
      </div>}
      {error ? <p id={`${id}-error`} role="alert" className="text-xs mt-1" style={{ color: '#B42318' }}>{error}</p>
        : ayuda && <p id={`${id}-ayuda`} className="text-xs mt-1.5" style={{ color: '#59636F' }}>{ayuda}</p>}
    </fieldset>
  )
}
