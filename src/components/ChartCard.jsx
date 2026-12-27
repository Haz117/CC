import { Download } from 'lucide-react'

export default function ChartCard({ title, subtitle, onExport, exportLabel = 'Exportar', className = '', style = {}, children }) {
  return (
    <div className={`card p-5 mb-6 ${className}`} style={style}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-bold tracking-tight" style={{ color: '#20242A' }}>{title}</h2>
          {subtitle && <p className="text-xs" style={{ color: '#59636F' }}>{subtitle}</p>}
        </div>
        {onExport && (
          <button
            aria-label={exportLabel}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors no-imprimir"
            style={{ color: '#B45309', background: '#FFF1E5' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(180,83,9,.15)'}
            onMouseLeave={e => e.currentTarget.style.background = '#FFF1E5'}
            onClick={onExport}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> {exportLabel}
          </button>
        )}
      </div>
      {children}
    </div>
  )
}
