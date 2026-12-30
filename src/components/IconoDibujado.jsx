import { useLayoutEffect, useRef } from 'react'

/** Un ícono que se traza solo al aparecer, como a mano. Se dibuja una vez y se queda quieto. */
export default function IconoDibujado({ icono: Icono, ...resto }) {
  const svg = useRef(null)
  // Con el mismo largo en todas sus líneas, todas acaban de trazarse juntas
  useLayoutEffect(() => { for (const linea of svg.current?.children ?? []) linea.setAttribute('pathLength', '1') }, [Icono])
  return <span className="icono-dibujado" aria-hidden="true"><Icono ref={svg} strokeWidth={1.7} {...resto} /></span>
}
