import { BadgePercent } from 'lucide-react'
import { useConsulta } from '../hooks/useConsulta'
import { usePorPartes } from '../hooks/usePorPartes'
import VerMas from './VerMas'
import { listarPromociones } from '../api/inventario'
import { pesos, plural, diaCorto, diaLocal } from '../utils/fmt'

const dia = (f) => diaCorto(`${f}T12:00`)

/* Promociones puestas en la caja del almacén. Solo sale si hay alguna; si no se pudo consultar, tampoco estorba. */
export default function Promociones({ sucursalId, nombreSucursal }) {
  const hoy = diaLocal()
  const { datos } = useConsulta(() => listarPromociones({ hoy }), [hoy])
  const promos = (datos ?? []).filter(p => !sucursalId || !p.sucursal_id || p.sucursal_id === sucursalId)
  const vistas = usePorPartes(promos, 5)
  if (promos.length === 0) return null
  return (
    <div className="card overflow-hidden" id="promociones">
      <div className="section-head">
        <div className="flex items-center gap-2">
          <BadgePercent className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
          <span className="section-head-text"><strong>Promociones</strong></span>
          <span style={{ fontSize: '.75rem', color: '#59636F' }}>{plural(promos.length, 'producto')}</span>
        </div>
      </div>
      <ul>
        {vistas.visibles.map(p => (
          <li key={p.id} className="flex items-center justify-between gap-3" style={{ padding: '12px 14px', borderTop: '1px solid #E6DED6' }}>
            <span className="min-w-0">
              <span className="block text-sm font-semibold" style={{ color: '#20242A' }}>
                {[p.productos?.nombre ?? 'Producto', p.presentaciones?.nombre].filter(Boolean).join(' · ')}
              </span>
              <span className="block text-xs" style={{ color: '#59636F' }}>
                {[p.sucursal_id ? nombreSucursal(p.sucursal_id) : 'Todas las sucursales',
                  p.vigente_desde > hoy && `empieza el ${dia(p.vigente_desde)}`,
                  p.vigente_hasta ? `hasta el ${dia(p.vigente_hasta)}` : 'sin fecha de fin'].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="text-sm font-bold flex-shrink-0" style={{ color: '#146C34' }}>
              {p.tipo === 'PRECIO_FIJO' ? pesos(p.precio_centavos) : `${Number(p.descuento_pct)} % menos`}
            </span>
          </li>
        ))}
        {vistas.pieza.faltan > 0 && <li style={{ padding: '4px 14px', borderTop: '1px solid #E6DED6' }}><VerMas {...vistas.pieza} /></li>}
      </ul>
    </div>
  )
}
