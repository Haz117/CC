import { useEffect, useRef } from 'react'

// Control segmentado, como el de iOS: elegir una opción entre pocas que se ven todas a la vez.
// `opciones` es [{ valor, texto, icono?, cuenta? }]; si `value` no coincide con ninguna, no se marca nada.
export default function Segmentado({ opciones, value, onChange, etiqueta, className = '' }) {
  const caja = useRef(null)
  // En el teléfono las opciones no siempre caben: la elegida se recorre a la vista, sin mover la página.
  useEffect(() => {
    const c = caja.current
    const b = c?.querySelector('[aria-pressed="true"]')
    if (b && c.scrollWidth > c.clientWidth) c.scrollTo({ left: c.scrollLeft + b.getBoundingClientRect().left - c.getBoundingClientRect().left - (c.clientWidth - b.offsetWidth) / 2 })
  }, [value])
  return (
    <div ref={caja} className={`segmentado ${className}`} role="group" aria-label={etiqueta}>
      {opciones.map(({ valor, texto, icono: Icono, cuenta }) => (
        <button key={valor} type="button" onClick={() => onChange(valor)} aria-pressed={valor === value} className="segmentado-opcion">
          {Icono && <Icono className="segmentado-icono" aria-hidden="true" />}
          {texto}
          {cuenta !== undefined && <span className="segmentado-cuenta">{cuenta}</span>}
        </button>
      ))}
    </div>
  )
}
