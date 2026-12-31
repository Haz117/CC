import { useEffect, useState } from 'react'
import { ListFilter } from 'lucide-react'
import Selector from '../../components/Selector'
import SelectorSucursal from '../../components/SelectorSucursal'
import Pagination from '../../components/Pagination'
import TablaGenerica from '../../components/TablaGenerica'
import AvisoError from '../../components/AvisoError'
import { SkeletonTableRows } from '../../components/Skeleton'
import { useConsulta } from '../../hooks/useConsulta'
import { useSucursales } from '../../hooks/useSucursales'
import { listarBitacora } from '../../api/sistema'
import { listarUsuarios } from '../../api/organizacion'
import { etiquetaCodigo } from '../../lib/calculos'
import { ACCIONES, TEMAS } from '../../lib/historial'
import { fecha, hora } from '../../utils/fmt'

const BITACORA_POR_PAGINA = 15

// Una acción nueva que aquí todavía no se conoce se arma con su código ("VENTA_CANCELADA" → "Venta cancelada")
const nombreAccion = (codigo) => ACCIONES[codigo] ?? etiquetaCodigo(codigo)

/* ── Bitácora: auditoría de cada acción (tabla bitacora) ───── */
export default function Bitacora() {
  const [page, setPage] = useState(1)
  const [sucursalId, setSucursalId] = useState('')
  const [tema, setTema] = useState('')
  useEffect(() => { setPage(1) }, [sucursalId, tema])
  const { sucursales, nombreCorto } = useSucursales()
  const usuarios = useConsulta(listarUsuarios)
  const { datos, cargando, error, recargar } = useConsulta(
    () => listarBitacora({ pagina: page - 1, porPagina: BITACORA_POR_PAGINA, sucursalId: sucursalId || undefined, acciones: TEMAS.find(t => t.valor === tema)?.acciones }),
    [page, sucursalId, tema],
  )
  const nombres = new Map((usuarios.datos ?? []).map(u => [u.id, u.nombre_completo]))

  return (
    <div className="card overflow-hidden animate-fade-in-up">
      <div className="px-6 pt-6">
        <div className="card-header">
          <div>
            <p className="section-title">Historial</p>
            <p className="section-sub">{datos ? `${datos.total.toLocaleString('es-MX')} registros · del más reciente al más antiguo` : 'Lo que se hace en las cajas'}</p>
          </div>
        </div>
        <div className="barra-filtros pb-4">
          <Selector value={tema} onChange={setTema} opciones={[{ valor: '', texto: 'Todo lo que se hizo' }, ...TEMAS]} etiqueta="Qué buscar" icono={ListFilter} />
          <SelectorSucursal value={sucursalId} onChange={setSucursalId} sucursales={sucursales} />
        </div>
      </div>
      <AvisoError error={error} onReintentar={recargar} className="mx-6 mb-6" />
      {cargando
        ? <div className="px-6 pb-6"><SkeletonTableRows rows={6} /></div>
        : datos?.filas.length > 0
          ? <>
            {/* En el teléfono, qué pasó y quién; la tabla con sus columnas es para la computadora */}
            <ul className="sm:hidden lista-movil">
              {datos.filas.map((b, i) => (
                <li key={b.id ?? b.folio ?? i} style={{ padding: '12px 16px' }}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold" style={{ color: '#20242A' }}>{nombreAccion(b.accion)}</span>
                    <span className="text-xs flex-shrink-0" style={{ color: '#59636F' }}>{fecha(b.fecha)} · {hora(b.fecha)}</span>
                  </span>
                  <span className="block text-xs mt-0.5" style={{ color: '#59636F' }}>{[nombres.get(b.usuario_id), b.sucursal_id && nombreCorto(b.sucursal_id), b.descripcion].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
            <div className="hidden sm:block"><TablaGenerica
              ocultar={['entidad']}
              filas={datos.filas}
              primero={['fecha', 'folio']}
              titulos={{ accion: 'Acción', descripcion: 'Descripción' }}
              resolver={{
                usuario_id: id => nombres.get(id) ?? '—',
                sucursal_id: nombreCorto,
                // La acción llega como código de la base; la fecha, en dos renglones como en las demás tablas
                accion: nombreAccion,
                folio: f => <span className="folio">{f}</span>,
                fecha: f => <span className="whitespace-nowrap"><span className="block" style={{ color: '#20242A' }}>{hora(f)}</span><span className="block text-xs">{fecha(f)}</span></span>,
              }}
            /></div></>
          : !error && <p className="px-6 pb-6 text-sm" style={{ color: '#59636F' }}>{sucursalId || tema ? 'Nada con esos filtros.' : 'Todavía no hay nada en el historial.'}</p>}
      <Pagination total={datos?.total ?? 0} page={page} perPage={BITACORA_POR_PAGINA} onChange={setPage} />
    </div>
  )
}
