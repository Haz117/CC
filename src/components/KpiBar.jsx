import { SkeletonLine } from './Skeleton'

// Tarjetas de indicadores de una pantalla. Cada `item` lleva { label, value, sub, icon, good, alert }.
// Con `onClick` (y `ayuda`, lo que hace) la tarjeta es un botón: por ejemplo, filtra la lista de abajo.
// Arriba la etiqueta con su ícono chico, abajo la cifra: se lee primero qué es y luego cuánto.
// La cifra cambia de color solo cuando dice algo (verde bien, rojo alerta).
// `estado`: 'cargando' pinta un marcador mientras llega la primera respuesta; 'error' pone un guion.
export default function KpiBar({ items = [], estado = null }) {
  return (
    <div className="grid animate-fade-in kpi-bar" style={{ marginBottom: '1.5rem' }}>
      {items.map((item, i) => {
        const color = estado ? '#59636F' : item.alert ? '#B42318' : item.good ? '#146C34' : '#59636F'
        const valueColor = estado ? '#59636F' : item.alert ? '#B42318' : item.good ? '#146C34' : '#20242A'
        const Icon = item.icon
        const Caja = item.onClick ? 'button' : 'div'
        const extra = item.onClick
          ? { type: 'button', onClick: item.onClick, title: item.ayuda, 'aria-label': `${item.label}: ${item.value}. ${item.ayuda ?? ''}`.trim() }
          : {}
        return (
          <Caja key={item.label} {...extra}
            className={`card animate-fade-in-up kpi-cell${item.onClick ? ' kpi-enlace' : ''}`}
            style={{ animationDelay: `${Math.min(i * 55, 200)}ms` }}>
            <p className="kpi-cell-label">
              {Icon && <Icon size={15} style={{ color, flexShrink: 0 }} aria-hidden="true" />}
              {item.label}
            </p>
            {estado === 'cargando'
              ? <SkeletonLine w="w-2/3" h="h-6" />
              : <p className={`kpi-cell-value${String(item.value).length > 9 ? ' kpi-larga' : ''}`} style={{ color: valueColor }}>{estado === 'error' ? '—' : item.value}</p>}
            {item.sub && <p className="kpi-cell-sub">{estado ? ' ' : item.sub}</p>}
          </Caja>
        )
      })}
    </div>
  )
}
