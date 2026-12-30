import { useMemo, useState } from 'react'
import { Fuel, Truck, ChevronLeft, ChevronRight } from 'lucide-react'
import KpiBar from './KpiBar'
import AvisoError from './AvisoError'
import EmptyState from './EmptyState'
import FilaDesglose from './FilaDesglose'
import TituloTarjeta from './TituloTarjeta'
import Pagination from './Pagination'
import { SkeletonTableRows } from './Skeleton'
import { useConsulta } from '../hooks/useConsulta'
import { listarCombustible } from '../api/rutas'
import { cargasConRendimiento, resumenGasolina } from '../lib/calculos'
import { pesos, plural, diaLocal, mesLargo, diaCorto } from '../utils/fmt'

const PER_PAGE = 10
const litros = (n) => `${Number(n).toLocaleString('es-MX', { maximumFractionDigits: 1 })} L`

/* Gasolina de cada camión, por mes. Se anota en la caja del almacén; aquí solo se consulta. */
export default function Gasolina() {
  const [atras, setAtras] = useState(0)
  const [page, setPage] = useState(1)
  const { datos, cargando, error, recargar } = useConsulta(listarCombustible, [])

  const hoy = new Date()
  const mes = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1)
  const clave = diaLocal(mes).slice(0, 7)
  // El rendimiento sale de la carga anterior, que puede ser de otro mes: se calcula con todas y luego se filtra.
  const cargas = useMemo(() => cargasConRendimiento(datos?.filas).filter(c => c.fecha.startsWith(clave)), [datos, clave])
  const resumen = useMemo(() => resumenGasolina(cargas), [cargas])
  const cambiarMes = (n) => { setAtras(a => a + n); setPage(1) }

  return (
    <div className="space-y-5">
      <div className="barra-filtros">
        <div className="mes-pasos" role="group" aria-label="Mes">
          <button type="button" onClick={() => cambiarMes(1)} aria-label="Mes anterior"><ChevronLeft className="w-5 h-5" aria-hidden="true" /></button>
          <span aria-live="polite">{mesLargo(mes)}</span>
          <button type="button" onClick={() => cambiarMes(-1)} disabled={atras === 0} aria-label="Mes siguiente"><ChevronRight className="w-5 h-5" aria-hidden="true" /></button>
        </div>
      </div>

      <KpiBar estado={cargando ? 'cargando' : datos ? null : 'error'} items={[
        { icon: Fuel, label: 'Se gastó', value: pesos(resumen.total), sub: cargas.length ? plural(cargas.length, 'carga') : 'ninguna este mes' },
        { label: 'Litros', value: litros(resumen.litros), sub: resumen.camiones.length ? `en ${plural(resumen.camiones.length, 'camión', 'camiones')}` : 'ninguno' },
      ]} />
      <AvisoError error={error} onReintentar={recargar} />

      {cargando ? <SkeletonTableRows rows={4} /> : cargas.length === 0 ? (
        <EmptyState error={!datos} icon={Fuel} title={datos ? 'Sin gasolina en este mes' : 'No se pudo cargar'}
          subtitle={datos ? 'Aparece aquí cuando se anota en la caja del almacén: «Rutas y camiones», botón «Gasolina».' : undefined} />
      ) : (
        <>
          <div className="card p-5">
            <TituloTarjeta icon={Truck} titulo="Cada camión" />
            <div className="flex flex-col gap-3">
              {resumen.camiones.map(c => (
                <FilaDesglose key={c.id} etiqueta={c.nombre} cuenta={c.rinde ? `${c.rinde.toFixed(1)} km por litro` : 'falta otra carga para saber cuánto rinde'}
                  derecha={pesos(c.centavos)} pct={Math.round(c.centavos / resumen.total * 100)} color="#B45309" />
              ))}
            </div>
          </div>
          <div className="card overflow-hidden">
            <ul>
              {cargas.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(c => (
                <li key={c.id} className="lista-movil-fila">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold" style={{ color: '#20242A' }}>{c.vehiculo}</span>
                    <span className="text-base font-bold flex-shrink-0" style={{ color: '#20242A' }}>{pesos(c.importe_centavos)}</span>
                  </span>
                  <span className="block text-xs mt-1" style={{ color: '#59636F' }}>
                    {[diaCorto(`${c.fecha}T12:00`), litros(c.litros), `${c.kilometraje.toLocaleString('es-MX')} km`, c.rinde && `${c.rinde.toFixed(1)} km por litro`, c.responsable].filter(Boolean).join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
            <Pagination total={cargas.length} page={page} perPage={PER_PAGE} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  )
}
