/* ── Toggle switch ──────────────────────────────────────────── */
// El renglón que lo contiene también cambia el ajuste al tocarlo: sin detener el clic aquí,
// tocar el interruptor lo cambiaba dos veces y se quedaba igual.
export function Toggle({ on, onChange, etiqueta }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={etiqueta}
      onClick={e => { e.stopPropagation(); onChange() }}
      className="w-11 h-6 rounded-full relative transition-all duration-200 flex-shrink-0"
      style={{ background: on ? '#B45309' : '#CFC5BB', boxShadow: on ? '0 0 0 3px rgba(180,83,9,.15)' : 'none' }}
    >
      <div
        className="absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-200"
        style={{ left: on ? 'calc(100% - 20px)' : '4px', boxShadow: '0 1px 3px rgba(32,36,42,.12)' }}
      />
    </button>
  )
}

/* ── Setting row (label + toggle) ───────────────────────────── */
export function SettingRow({ label, sub, on, onChange }) {
  return (
    <div
      className="flex items-center justify-between p-4 rounded-xl cursor-pointer select-none transition-colors"
      style={{ background: on ? '#FFF1E5' : '#F6F2EE', border: `1px solid ${on ? '#F2C7A1' : '#E6DED6'}` }}
      onClick={onChange}
    >
      <div className="min-w-0 mr-4">
        <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{label}</p>
        {sub && <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>{sub}</p>}
      </div>
      <Toggle on={on} onChange={onChange} etiqueta={label} />
    </div>
  )
}

/* ── Dato con etiqueta ──────────────────────────────────────── */
export function Dato({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl" style={{ background: '#F6F2EE' }}>
      <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#59636F' }} />
      <div className="min-w-0">
        <p className="text-xs font-semibold" style={{ color: '#59636F' }}>{label}</p>
        <p className="text-sm font-semibold break-words" style={{ color: '#20242A' }}>{children}</p>
      </div>
    </div>
  )
}
