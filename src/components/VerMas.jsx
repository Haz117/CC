// Botón para seguir viendo una lista larga (ver usePorPartes). Si ya se ve todo, no aparece.
export default function VerMas({ faltan, onMas, className = '' }) {
  if (!faltan) return null
  return (
    <button type="button" onClick={onMas} className={`text-sm font-semibold py-2 accion-tactil no-imprimir ${className}`}
      style={{ color: '#9C4708', background: 'none', border: 0, cursor: 'pointer', textAlign: 'left' }}>
      Ver más ({faltan} {faltan === 1 ? 'falta' : 'faltan'})
    </button>
  )
}
