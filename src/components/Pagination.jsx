import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ total, page, perPage, onChange }) {
  const totalPages = Math.ceil(total / perPage)
  if (totalPages <= 1) return null

  const start = (page - 1) * perPage + 1
  const end   = Math.min(page * perPage, total)

  // Build compact page range: 1 … prev cur next … last
  const range = []
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
      range.push(i)
    } else if (range[range.length - 1] !== '…') {
      range.push('…')
    }
  }

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-3 no-imprimir"
      style={{ borderTop: '1px solid #E6DED6', background: '#fff' }}
    >
      <p className="text-xs font-medium whitespace-nowrap" style={{ color: '#59636F' }}>
        {start}–{end}{' '}
        <span style={{ color: '#59636F' }}>de</span>{' '}
        <strong style={{ color: '#59636F' }}>{total.toLocaleString('es-MX')}</strong>
      </p>

      <div className="flex items-center gap-1">
        {/* Prev */}
        <button
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          aria-label="Página anterior"
          className="boton-pagina boton-toque"
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </button>

        {/* En el teléfono no caben todos los números: «siguiente» se salía de la orilla */}
        <span className="sm:hidden text-xs font-semibold whitespace-nowrap px-2" style={{ color: '#20242A' }}>Pág. {page} de {totalPages}</span>

        {/* Pages */}
        <div className="hidden sm:flex items-center gap-1">
        {range.map((p, i) =>
          p === '…'
            ? <span key={`ellipsis-${i}`} style={{ width: 28, textAlign: 'center', fontSize: '.7rem', color: '#59636F' }}>…</span>
            : <button
                key={p}
                onClick={() => onChange(p)}
                aria-label={`Página ${p}`}
                className="boton-pagina boton-toque"
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </button>
        )}
        </div>

        {/* Next */}
        <button
          disabled={page === totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Página siguiente"
          className="boton-pagina boton-toque"
        >
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
