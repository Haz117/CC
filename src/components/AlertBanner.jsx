// `accion` opcional: { texto, onClick } pone un botón a la derecha (ej. «Ver canceladas»).
export default function AlertBanner({ icon: Icon, title, subtitle, className = '', accion = null }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl px-4 py-3.5${className ? ' ' + className : ''}`}
      style={{ background: 'rgba(180,35,24,.08)', border: '1px solid rgba(180,35,24,.25)' }}
    >
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#B42318' }} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold" style={{ color: '#B42318' }}>{title}</p>
        {subtitle && <p className="text-xs mt-0.5" style={{ color: '#B42318' }}>{subtitle}</p>}
      </div>
      {accion && (
        <button type="button" className="btn-secondary flex-shrink-0 self-center" onClick={accion.onClick}>{accion.texto}</button>
      )}
    </div>
  )
}
