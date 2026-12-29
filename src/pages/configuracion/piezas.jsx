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
