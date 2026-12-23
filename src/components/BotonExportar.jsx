import { Download } from 'lucide-react'

// Botón «Exportar a Excel» de los encabezados de tabla (descarga un CSV que Excel abre con acentos).
export default function BotonExportar({ onClick, disabled = false, etiqueta = 'Exportar a Excel' }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors no-imprimir disabled:opacity-50"
      style={{ color: '#C2410C', background: '#FFF7ED' }}>
      <Download className="w-3.5 h-3.5" aria-hidden="true" /> {etiqueta}
    </button>
  )
}
