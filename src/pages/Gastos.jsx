import { useEffect, useMemo, useState } from 'react'
import { HandCoins, Search, Banknote, ReceiptText, Users, Store, ChevronLeft, ChevronRight } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiBar from '../components/KpiBar'
import EnVivo from '../components/EnVivo'
import Segmentado from '../components/Segmentado'
import SelectorSucursal from '../components/SelectorSucursal'
import SearchInput from '../components/SearchInput'
import AvisoError from '../components/AvisoError'
import EmptyState from '../components/EmptyState'
import FilaDesglose from '../components/FilaDesglose'
import TituloTarjeta from '../components/TituloTarjeta'
import Pagination from '../components/Pagination'
import { usePorPartes } from '../hooks/usePorPartes'
import { SkeletonTableRows } from '../components/Skeleton'
import { useConsulta } from '../hooks/useConsulta'
import { useDebounce } from '../hooks/useDebounce'
import { useSucursales } from '../hooks/useSucursales'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import { listarGastos, listarNomina, listarSueldosPagados } from '../api/gastos'
import { hojaValida, resumenGastos, nominaPorPersona, CATEGORIA_GASTO } from '../lib/calculos'
import { pesos, plural, fecha, diaLocal, rangoISO, mesLargo, sinAcentos, contiene } from '../utils/fmt'

const PER_PAGE = 10

/* Lo que se gastó y se pagó de sueldos en el mes. Va por mes, como en la caja. */
export default function Gastos() {
  const [atras, setAtras] = useState(0) // cuántos meses hacia atrás
  const [sucursal, setSucursal] = useEstadoSesion('gastos-sucursal', '')
  const [ver, setVer] = useEstadoSesion('gastos-ver', 'gastos')
  const [search, setSearch] = useState('')
  const buscado = useDebounce(search)
  const [hoja, setPage] = useState(1)
  const { sucursales, nombreSucursal } = useSucursales()

  const hoy = new Date()
  const mes = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1)
  const primerDia = diaLocal(mes)
  const ultimoDia = diaLocal(new Date(mes.getFullYear(), mes.getMonth() + 1, 0))
  const nombreMes = mesLargo(mes)

  const { datos, cargando, error, actualizando, recargar } = useConsulta(async () => {
    const { desde, hasta } = rangoISO(primerDia, ultimoDia)
    const [gastos, nomina, pagados] = await Promise.all([
      listarGastos({ desde, hasta, sucursalId: sucursal }),
      listarNomina({ primerDia, ultimoDia, sucursalId: sucursal }),
      listarSueldosPagados({ primerDia, ultimoDia, sucursalId: sucursal }),
    ])
    return { mes: primerDia, sucursal, gastos, nomina, pagados }
  }, [primerDia, ultimoDia, sucursal])

  // Al cambiar de mes o de tienda no se dejan las cifras de antes bajo el título nuevo
  const vigentes = datos?.mes === primerDia && datos.sucursal === sucursal ? datos : undefined
  const esperando = cargando || (!vigentes && !error)
  const resumen = useMemo(() => resumenGastos(vigentes?.gastos.filas, vigentes?.nomina.filas), [vigentes])
  const personas = useMemo(() => nominaPorPersona(vigentes?.nomina.filas, vigentes?.pagados ?? null), [vigentes])
  const porPagar = vigentes?.pagados ? personas.reduce((s, p) => s + p.porPagar, 0) : null
  const enGastos = ver === 'gastos'
  const todos = useMemo(() => (enGastos ? vigentes?.gastos.filas ?? [] : personas), [enGastos, vigentes, personas])
  const visibles = useMemo(() => {
    const q = sinAcentos(buscado.trim())
    return !q ? todos : todos.filter(x => (enGastos
      ? [x.concepto, CATEGORIA_GASTO[x.categoria], x.nota, nombreSucursal(x.sucursal_id)]
      : [x.nombre, nombreSucursal(x.sucursal_id)]).some(t => contiene(t ?? '', q)))
  }, [todos, buscado, enGastos, nombreSucursal])
  const sucursalesVistas = usePorPartes(resumen.sucursales)
  const page = hojaValida(hoja, visibles.length, PER_PAGE)
  const pagina = visibles.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  useEffect(() => { setPage(1) }, [buscado, primerDia, sucursal, ver])

  return (
    <div className="space-y-6">
      <PageHeader title="Gastos y sueldos" subtitle="Lo que se fue en renta, servicios y sueldos. Se captura en la caja del almacén."
        estado={<EnVivo actualizando={actualizando} error={error} />} />

      <div className="barra-filtros">
        <div className="mes-pasos" role="group" aria-label="Mes">
          <button type="button" onClick={() => setAtras(n => n + 1)} aria-label="Mes anterior"><ChevronLeft className="w-5 h-5" aria-hidden="true" /></button>
          <span aria-live="polite">{nombreMes}</span>
          <button type="button" onClick={() => setAtras(n => n - 1)} disabled={atras === 0} aria-label="Mes siguiente"><ChevronRight className="w-5 h-5" aria-hidden="true" /></button>
        </div>
        <SelectorSucursal value={sucursal} onChange={setSucursal} sucursales={sucursales} />
      </div>

      <KpiBar estado={esperando ? 'cargando' : vigentes ? null : 'error'} items={[
        { icon: Banknote, label: 'Total del mes', value: pesos(resumen.total), sub: 'gastos y sueldos' },
        { icon: ReceiptText, label: 'Gastos', value: pesos(resumen.gastos), sub: resumen.gastos ? `fijos ${pesos(resumen.fijos)}` : 'ninguno este mes' },
        { icon: Users, label: 'Sueldos', value: pesos(resumen.sueldos), sub: !resumen.personas ? 'nada capturado' : porPagar === null ? plural(resumen.personas, 'persona') : porPagar > 0 ? `falta pagar ${pesos(porPagar)}` : 'todo pagado' },
      ]} />

      <AvisoError error={error} onReintentar={recargar} />
      {(vigentes?.gastos.truncado || vigentes?.nomina.truncado) && <p className="text-sm font-semibold" style={{ color: '#8A5100' }}>Son demasiados registros y no se sumaron todos. Elige una sola sucursal.</p>}

      {(resumen.sucursales.length > 1 || resumen.categorias.length > 1) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {resumen.sucursales.length > 1 && (
            <div className="card p-5">
              <TituloTarjeta icon={Store} titulo="En qué sucursal" />
              <div className="flex flex-col gap-3">
                {sucursalesVistas.visibles.map(s => <FilaDesglose key={s.id} etiqueta={nombreSucursal(s.id)} derecha={pesos(s.centavos)} pct={Math.round(s.centavos / resumen.total * 100)} color="#B45309" />)}
              </div>
            </div>
          )}
          {resumen.categorias.length > 1 && (
            <div className="card p-5">
              <TituloTarjeta icon={HandCoins} titulo="En qué se fue" />
              <div className="flex flex-col gap-3">
                {resumen.categorias.map(c => <FilaDesglose key={c.id} etiqueta={c.nombre} derecha={pesos(c.centavos)} pct={Math.round(c.centavos / resumen.total * 100)} color="#B45309" />)}
              </div>
            </div>
          )}
        </div>
      )}

      <Segmentado etiqueta="Qué ver" value={ver} onChange={setVer} opciones={[{ valor: 'gastos', texto: 'Gastos' }, { valor: 'nomina', texto: 'Nómina' }]} />

      {esperando ? <SkeletonTableRows /> : (
        <div className="card overflow-hidden">
          <div className="data-toolbar">
            <SearchInput value={search} onChange={setSearch} placeholder={enGastos ? 'Buscar gasto o categoría…' : 'Buscar empleado…'} resultCount={visibles.length} />
          </div>
          <ul className="lista-movil">
            {pagina.map(x => (
              <li key={x.id} className="lista-movil-fila">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold" style={{ color: '#20242A' }}>{enGastos ? x.concepto : x.nombre}</span>
                  <span className="text-base font-bold flex-shrink-0" style={{ color: '#20242A' }}>{pesos(enGastos ? x.monto_centavos : x.salario + x.comida)}</span>
                </span>
                <span className="block text-xs mt-1" style={{ color: '#59636F' }}>
                  {(enGastos
                    ? [fecha(x.fecha), nombreSucursal(x.sucursal_id), CATEGORIA_GASTO[x.categoria] ?? x.categoria, x.nota]
                    : [nombreSucursal(x.sucursal_id), plural(x.semanas, 'semana'), x.comida > 0 && `comida ${pesos(x.comida)}`]).filter(Boolean).join(' · ')}
                </span>
                {!enGastos && x.porPagar !== null && (
                  <span className="block text-sm font-semibold mt-1" style={{ color: x.porPagar > 0 ? '#8A5100' : '#15803D' }}>
                    {x.porPagar > 0 ? `Por pagar ${pesos(x.porPagar)} · ${plural(x.semanasPorPagar, 'semana')}` : 'Pagado'}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {visibles.length === 0 && (
            <EmptyState icon={todos.length ? Search : HandCoins}
              title={!vigentes ? 'No se pudieron cargar' : todos.length ? 'Sin resultados' : enGastos ? 'Sin gastos en este mes' : 'Sin nómina en este mes'}
              subtitle={vigentes && !todos.length ? 'Aparecen aquí cuando se capturan en la caja del almacén.' : undefined} />
          )}
          <Pagination total={visibles.length} page={page} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}
    </div>
  )
}
