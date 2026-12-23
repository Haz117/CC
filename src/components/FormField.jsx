import { Children, cloneElement, isValidElement, useId } from 'react'

// Etiqueta + campo. Si el campo es un input/select/textarea nativo, se liga a la etiqueta (htmlFor/id)
// para que el lector de pantalla diga su nombre y tocar la etiqueta enfoque el campo; el error se
// anuncia con aria-describedby / aria-invalid.
export default function FormField({ label, required, error, children, className = '' }) {
  const base = useId()
  const unico = Children.count(children) === 1 && isValidElement(children) && typeof children.type === 'string'
    && ['input', 'select', 'textarea'].includes(children.type) ? children : null
  const idCampo = unico ? (unico.props.id ?? `${base}-campo`) : undefined
  const idError = error ? `${base}-error` : undefined

  const campo = unico
    ? cloneElement(unico, {
        id: idCampo,
        'aria-required': required || undefined,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [unico.props['aria-describedby'], idError].filter(Boolean).join(' ') || undefined,
      })
    : children

  return (
    <div className={className || undefined}>
      <label htmlFor={idCampo} className="block text-xs font-semibold mb-1.5" style={{ color: '#627080' }}>
        {label}{required && <span style={{ color: '#8A4A42' }} aria-hidden="true"> *</span>}
      </label>
      {campo}
      {error && <p id={idError} className="text-xs mt-1" style={{ color: '#8A4A42' }}>{error}</p>}
    </div>
  )
}
