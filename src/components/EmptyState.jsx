import IconoDibujado from './IconoDibujado'

// Estado vacío como el de las apps del teléfono: un ícono que se dibuja solo, el título y una
// línea que dice qué hacer. Sin recuadros ni adornos.
export default function EmptyState({ icon: Icon, title, subtitle, children, className = '', error = false }) {
  return (
    <div className={`empty-state${error ? ' error' : ''}${className ? ' ' + className : ''}`}>
      {Icon && <IconoDibujado icono={Icon} />}
      <p className="empty-state-title">{title}</p>
      {subtitle && <p className="empty-state-sub">{subtitle}</p>}
      {children}
    </div>
  )
}
