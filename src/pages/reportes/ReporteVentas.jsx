import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { SkeletonReport } from '../../components/Skeleton'
import ChartCard from '../../components/ChartCard'
import TableCard from '../../components/TableCard'
import AvisoError from '../../components/AvisoError'
import { descargarExcel } from '../../utils/excel'
import { useConsulta } from '../../hooks/useConsulta'
import { listarVentasResumen, listarDevoluciones } from '../../api/ventas'
import { Banknote, ShoppingCart, Wallet, XCircle } from 'lucide-react'
import { resumenVentas, ventasPorDia, ventasPorSucursal, esCompletada, soloLoCargado, notaIncompleto } from '../../lib/calculos'
import { pesos, diaCorto, fmtDec, mesLargo, diaLocal, inicioDelDia, sumarDias, plural } from '../../utils/fmt'
import { COLORS, EN_GRAFICA, tooltipStyle, ejeMiles, tick, totalRow, celdaTotal } from './constantes'
import { Kpis, Parcial, SinDatos } from './piezas'
import Grafica from '../../components/Grafica'
import { crecerBarras } from '../../lib/cifras'

// Junta los días en semanas (de lunes a domingo) o meses.
function agrupar(dias, groupBy) {
  if (groupBy === 'Día') return dias
  const grupos = new Map()
  for (const d of dias) {
    const f = inicioDelDia(d.dia)
    const lunes = sumarDias(f, -((f.getDay() + 6) % 7))
    const clave = groupBy === 'Mes' ? d.dia.slice(0, 7) : diaLocal(lunes)
    const g = grupos.get(clave) ?? { dia: clave, etiqueta: groupBy === 'Mes' ? mesLargo(f) : `Sem. ${diaCorto(lunes)}`, centavos: 0, tickets: 0 }
    g.centavos += d.centavos
    g.tickets += d.tickets
    grupos.set(clave, g)
  }
  return [...grupos.values()].map(g => ({ ...g, total: g.centavos / 100 }))
}

// El reporte se pide una vez y solo suma: caben más que en las pantallas que se actualizan solas
const TOPE_REPORTE = 60000

/* ── VENTAS ──────────────────────────────────────────────── */
export default function ReporteVentas({ filtro, groupBy, nombreCorto }) {
  const q = useConsulta(async () => {
    const [ventas, devoluciones] = await Promise.all([listarVentasResumen(filtro, TOPE_REPORTE), listarDevoluciones(filtro)])
    return { ...ventas, devoluciones }
  }, [filtro.desde, filtro.hasta, filtro.sucursalId])
  const ventas = q.datos?.filas
  const { primerDia, devoluciones } = useMemo(() => soloLoCargado(q.datos, q.datos?.devoluciones, filtro.primerDia), [q.datos, filtro.primerDia])
  const r = useMemo(() => {
    const filas = ventas ?? []
    const porSucursal = [...ventasPorSucursal(filas, devoluciones).values()]
      .map(s => ({ ...s, nombre: nombreCorto(s.sucursal_id) }))
      .sort((a, b) => b.centavos - a.centavos)
    const dias = ventasPorDia(filas, primerDia, filtro.ultimoDia, devoluciones)
    // Para las notas de los indicadores: el mejor día y el ticket más alto
    const mejorDia = dias.reduce((m, d) => (d.centavos > (m?.centavos ?? 0) ? d : m), null)
    const maximo = filas.filter(esCompletada).reduce((m, v) => Math.max(m, v.total_centavos), 0)
    return { resumen: resumenVentas(filas, devoluciones), porSucursal, dias, mejorDia, maximo }
  }, [ventas, devoluciones, nombreCorto, primerDia, filtro.ultimoDia])

  if (q.cargando) return <SkeletonReport />
  // Sin respuesta no hay nada que resumir: solo el aviso, en vez de un reporte en ceros.
  if (q.datos === undefined) return <AvisoError error={q.error} onReintentar={q.recargar} />
  const { resumen, porSucursal } = r
  const serie = groupBy === 'Sucursal'
    ? porSucursal.slice(0, EN_GRAFICA).map(s => ({ dia: s.sucursal_id, etiqueta: s.nombre, total: s.centavos / 100 }))
    : agrupar(r.dias, groupBy)

  return (
    <>
      <AvisoError error={q.error} onReintentar={q.recargar} className="mb-6" />
      <Parcial consulta={q.datos} />
      <Kpis items={[
        { icon: Banknote,     label: 'Ventas del periodo', value: pesos(resumen.vendido), nota: r.mejorDia && r.dias.length > 1 ? `el mejor día, ${r.mejorDia.etiqueta}` : 'sin canceladas ni devoluciones' },
        { icon: ShoppingCart, label: 'Tickets',            value: resumen.completadas.toLocaleString('es-MX'),    nota: resumen.completadas ? `en ${plural(porSucursal.filter(s => s.tickets).length, 'sucursal', 'sucursales')}` : 'ninguno en el periodo' },
        { icon: Wallet,       label: 'Ticket promedio',    value: pesos(resumen.ticketPromedio), nota: r.maximo ? `el más alto, ${pesos(r.maximo)}` : 'sin ventas' },
        { icon: XCircle,      label: 'Canceladas',        value: resumen.canceladas,            nota: resumen.canceladas ? pesos(resumen.cancelado) : 'sin cancelaciones', mal: resumen.canceladas > 0 },
      ]} />
      <ChartCard title={`Ventas por ${groupBy.toLowerCase()}`} subtitle={`${groupBy === 'Sucursal' && porSucursal.length > EN_GRAFICA ? `Las ${EN_GRAFICA} que más venden; todas están abajo. ` : ''}Total: ${pesos(resumen.vendido)}${resumen.devuelto ? ` · ya sin ${pesos(resumen.devuelto)} de devoluciones` : ''} · sin lo vendido en camiones`}>
        {serie.every(s => !s.total) ? <SinDatos>Sin ventas en este periodo</SinDatos> : (
          <Grafica titulo="Ventas del periodo" datos={serie} etiqueta="etiqueta" valor="total">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={serie} barCategoryGap="30%" maxBarSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F6F2EE" vertical={false} />
              <XAxis dataKey="etiqueta" tick={tick} axisLine={false} tickLine={false} minTickGap={10} />
              <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={ejeMiles} width={52} />
              <Tooltip separator=": " formatter={v => [fmtDec(v), 'Ventas']} contentStyle={tooltipStyle} cursor={{ fill: '#FFF1E5' }} />
              <Bar {...crecerBarras()} dataKey="total" radius={[4, 4, 0, 0]}>
                {serie.map((s, i) => <Cell key={s.dia} fill={groupBy === 'Sucursal' ? COLORS[i % COLORS.length] : '#B45309'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          </Grafica>
        )}
      </ChartCard>
      <TableCard title="Detalle por sucursal" exportLabel="Exportar a Excel"
        onExport={() => descargarExcel(porSucursal.map(s => ({ sucursal: s.nombre, ventas: (s.centavos / 100).toFixed(2), tickets: s.tickets, ticket_promedio: s.tickets ? (s.centavos / s.tickets / 100).toFixed(2) : '0.00', canceladas: s.canceladas, devoluciones: (s.devuelto / 100).toFixed(2) })), 'reporte_ventas', 'Ventas por sucursal', filtro.detalle + notaIncompleto(q.datos))}>
        <ul className="sm:hidden lista-movil">
          {porSucursal.map(s => (
            <li key={s.sucursal_id} className="flex items-center justify-between gap-3" style={{ padding: '12px 14px' }}>
              <span className="min-w-0">
                <span className="block text-sm font-semibold" style={{ color: '#20242A' }}>{s.nombre}</span>
                <span className="block text-xs" style={{ color: '#59636F' }}>{plural(s.tickets, 'ticket')}{s.canceladas > 0 && <span style={{ color: '#B42318' }}> · {plural(s.canceladas, 'cancelada')}</span>}</span>
              </span>
              <span className="text-sm font-bold flex-shrink-0" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{pesos(s.centavos)}</span>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block overflow-x-auto table-card sin-acciones" tabIndex={0} role="region" aria-label="Tabla del reporte">
          <table className="table-modern">
            <thead><tr>{['Sucursal', 'Ventas', 'Tickets', 'Ticket prom.', 'Canceladas', 'Participación'].map(t => <th key={t}>{t}</th>)}</tr></thead>
            <tbody>
              {porSucursal.map(s => (
                <tr key={s.sucursal_id}>
                  <td data-label="Sucursal" className="font-semibold" style={{ color: '#20242A' }}>{s.nombre}</td>
                  <td data-label="Ventas" className="font-bold" style={{ color: '#20242A' }}>{pesos(s.centavos)}</td>
                  <td data-label="Tickets" style={{ color: '#20242A' }}>{s.tickets}</td>
                  <td data-label="Ticket prom." style={{ color: '#20242A' }}>{pesos(s.tickets ? s.centavos / s.tickets : 0)}</td>
                  <td data-label="Canceladas" className="font-medium" style={{ color: s.canceladas ? '#B42318' : '#59636F' }}>{s.canceladas}</td>
                  <td data-label="Participación" style={{ color: '#20242A' }}>{resumen.vendido ? Math.round(s.centavos / resumen.vendido * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
            {porSucursal.length > 0 && <tfoot>
              <tr style={totalRow}>
                <td data-label="" className={celdaTotal} style={{ color: '#20242A' }}>Total</td>
                <td data-label="Ventas" className={celdaTotal} style={{ color: '#20242A' }}>{pesos(resumen.vendido)}</td>
                <td data-label="Tickets" className={celdaTotal} style={{ color: '#20242A' }}>{resumen.completadas.toLocaleString('es-MX')}</td>
                <td data-label="Ticket prom." className={celdaTotal} style={{ color: '#20242A' }}>{pesos(resumen.ticketPromedio)}</td>
                <td data-label="Canceladas" className={celdaTotal} style={{ color: resumen.canceladas ? '#B42318' : '#20242A' }}>{resumen.canceladas}</td>
                <td />
              </tr>
            </tfoot>}
          </table>
        </div>
        {porSucursal.length === 0 && <SinDatos>Sin ventas en este periodo</SinDatos>}
      </TableCard>
    </>
  )
}
