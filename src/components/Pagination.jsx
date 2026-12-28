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

  const btnBase = {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    width: 32, height: 32, borderRadius: 10,
    border: '1px solid #E6DED6', background: 'transparent',
    cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
  }

  return (
    <div
      className="flex items-center justify-between px-5 py-3 no-imprimir"
      style={{ borderTop: '1px solid #E6DED6', background: '#fff' }}
    >
      <p className="text-xs font-medium" style={{ color: '#59636F' }}>
        {start}–{end}{' '}
        <span style={{ color: '#59636F' }}>de</span>{' '}
        <strong style={{ color: '#59636F' }}>{total}</strong>
      </p>

      <div className="flex items-center gap-1">
        {/* Prev */}
        <button
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          aria-label="Página anterior"
          className="boton-toque"
          style={{ ...btnBase, opacity: page === 1 ? .35 : 1, color: '#59636F' }}
          onMouseEnter={e => { if (page > 1) { e.currentTarget.style.background = '#F6F2EE'; e.currentTarget.style.color = '#20242A'; e.currentTarget.style.borderColor = '#CFC5BB' } }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#59636F'; e.currentTarget.style.borderColor = '#E6DED6' }}
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </button>

        {/* Pages */}
        {range.map((p, i) =>
          p === '…'
            ? <span key={`ellipsis-${i}`} style={{ width: 28, textAlign: 'center', fontSize: '.7rem', color: '#59636F' }}>…</span>
            : <button
                key={p}
                onClick={() => onChange(p)}
                aria-label={`Página ${p}`}
                className="boton-toque"
                aria-current={p === page ? 'page' : undefined}
                style={{
                  ...btnBase,
                  fontSize: '.75rem', fontWeight: p === page ? 800 : 500,
                  ...(p === page
                    ? { background: '#B45309', color: '#fff', borderColor: '#B45309' }
                    : { color: '#59636F' }
                  ),
                }}
                onMouseEnter={e => { if (p !== page) { e.currentTarget.style.background = '#F6F2EE'; e.currentTarget.style.color = '#20242A'; e.currentTarget.style.borderColor = '#CFC5BB' } }}
                onMouseLeave={e => { if (p !== page) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#59636F'; e.currentTarget.style.borderColor = '#E6DED6' } }}
              >
                {p}
              </button>
        )}

        {/* Next */}
        <button
          disabled={page === totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Página siguiente"
          className="boton-toque"
          style={{ ...btnBase, opacity: page === totalPages ? .35 : 1, color: '#59636F' }}
          onMouseEnter={e => { if (page < totalPages) { e.currentTarget.style.background = '#F6F2EE'; e.currentTarget.style.color = '#20242A'; e.currentTarget.style.borderColor = '#CFC5BB' } }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#59636F'; e.currentTarget.style.borderColor = '#E6DED6' }}
        >
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
