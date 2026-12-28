import { Download } from 'lucide-react'

export default function TableCard({ title, onExport, exportLabel = 'Exportar a Excel', className = '', children }) {
  return (
    <div className={`card overflow-hidden tabla-fija ${className}`}>
      <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid #E6DED6' }}>
        <h2 className="font-bold tracking-tight" style={{ color: '#20242A' }}>{title}</h2>
        {onExport && (
          <button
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
