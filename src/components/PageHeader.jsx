import { useEnfocarTitulo } from '../hooks/useEnfocarTitulo'
import AyudaPantalla from './AyudaPantalla'

// Encabezado de cada pantalla: título grande y, a la derecha, la ayuda (si la pantalla la tiene), `estado`
// (la nube de conexión) y los botones de acción. En el teléfono la ayuda y la nube van junto al título, para no
// gastar un renglón; los botones de acción, abajo.
// Sin ruta de migas ni ícono: la barra de arriba y el menú ya dicen dónde está la persona.
// `breadcrumb` se acepta por compatibilidad, pero ya no se muestra.
export default function PageHeader({ title, subtitle, estado, children }) {
  const titulo = useEnfocarTitulo()
  return (
    <div className="page-header mb-6 animate-fade-in">
      <div className="page-header-titulo">
        <h1 ref={titulo} className="font-bold leading-tight" style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', color: '#20242A', letterSpacing: '-.02em' }}>
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm mt-1 page-header-sub" style={{ color: '#59636F' }}>{subtitle}</p>
        )}
      </div>
      <div className="page-header-ayuda">
        <AyudaPantalla />
        {estado}
      </div>
      {children && <div className="page-header-acciones flex items-center gap-2 flex-wrap flex-shrink-0">{children}</div>}
    </div>
  )
}
