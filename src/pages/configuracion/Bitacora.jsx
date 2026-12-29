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
import { fecha, hora } from '../../utils/fmt'

const BITACORA_POR_PAGINA = 15

// Nombre de las acciones que ya conocemos; las demás se arman con el código ("VENTA_CANCELADA" → "Venta cancelada")
const ACCIONES = {
  CORTE_CAJA: "Corte de caja",
  USUARIO_ALTA: "Alta de usuario",
  USUARIO_BAJA: "Baja de usuario",
  PRECIO_CAMBIO: "Cambio de precio",
  RETIRO_EFECTIVO: "Retiro de efectivo",
  ENTRADA_EFECTIVO: "Entrada de efectivo",
}
const nombreAccion = (codigo) => ACCIONES[codigo] ?? etiquetaCodigo(codigo)

// Lo que se quiere averiguar, con palabras de la tienda; cada uno junta sus acciones
const TEMAS = [
  { valor: 'precios', texto: 'Precios', acciones: ['PRECIO_CAMBIO', 'PRECIO_EN_TIENDA', 'REGLA_PRECIO_GUARDADA', 'REGLA_PRECIO_DESACTIVADA', 'ESCALA_PRECIO_GUARDADA', 'ESCALA_PRECIO_DESACTIVADA'] },
  { valor: 'canceladas', texto: 'Canceladas y devoluciones', acciones: ['VENTA_CANCELADA', 'DEVOLUCION_VENTA'] },
  { valor: 'caja', texto: 'Cortes y efectivo', acciones: ['CORTE_CAJA', 'MOVIMIENTO_CAJA', 'RETIRO_EFECTIVO', 'ENTRADA_EFECTIVO'] },
  { valor: 'inventario', texto: 'Ajustes, conteos y mermas', acciones: ['AJUSTE_INVENTARIO', 'CONTEO', 'INICIAL_DISTINTO', 'TRANSFORMACION', 'MERMA'] },
  { valor: 'surtidos', texto: 'Compras y surtidos', acciones: ['ENTRADA_ALMACEN', 'COMPRA', 'DEVOLUCION_PROVEEDOR', 'SURTIDO', 'RECEPCION_SURTIDO', 'ACLARACION_SURTIDO', 'CANCELACION_SURTIDO', 'DEVOLUCION_SUCURSAL', 'ORDEN_GENERADA', 'ORDEN_RECHAZADA'] },
  { valor: 'productos', texto: 'Productos', acciones: ['PRODUCTO_CREADO', 'PRODUCTO_EDITADO', 'PRODUCTO_HABILITADO', 'PRODUCTO_DESHABILITADO', 'PRODUCTO_ELIMINADO', 'LIMITES_ACTUALIZADOS'] },
  { valor: 'usuarios', texto: 'Usuarios y entradas', acciones: ['USUARIO_ALTA', 'USUARIO_BAJA', 'USUARIO_CREADO', 'USUARIO_EDITADO', 'USUARIO_PASSWORD', 'USUARIO_HABILITADO', 'USUARIO_DESHABILITADO', 'USUARIO_ELIMINADO', 'HORARIO_ACTUALIZADO', 'ACCESO_BLOQUEADO', 'ACCESO_AUTORIZADO', 'ACCESO_RECHAZADO'] },
  { valor: 'pagos', texto: 'Gastos, sueldos y créditos', acciones: ['GASTO_CREADO', 'GASTO_EDITADO', 'GASTO_ELIMINADO', 'COMBUSTIBLE', 'NOMINA_CAPTURADA', 'NOMINA_EDITADA', 'PAGO_MARCADO', 'PAGO_QUITADO', 'REGLA_COMISION_CREADA', 'REGLA_COMISION_EDITADA', 'REGLA_COMISION_ELIMINADA', 'ABONO_CREDITO', 'NOTA_CREDITO'] },
]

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
            <p className="section-title">Bitácora de acciones</p>
            <p className="section-sub">{datos ? `${datos.total.toLocaleString('es-MX')} registros · del más reciente al más antiguo` : 'Auditoría de lo que se hace en las cajas'}</p>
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
          : !error && <p className="px-6 pb-6 text-sm" style={{ color: '#59636F' }}>{sucursalId || tema ? 'Nada con esos filtros.' : 'Sin registros en la bitácora.'}</p>}
      <Pagination total={datos?.total ?? 0} page={page} perPage={BITACORA_POR_PAGINA} onChange={setPage} />
    </div>
  )
}
