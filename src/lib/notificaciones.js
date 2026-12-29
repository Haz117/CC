// Qué avisos urgentes merecen notificación: los tipo 'error' que no estaban antes o cuyo texto
// (su número) cambió. `antes` es un Map id → texto, o null en la primera carga (no se avisa nada:
// lo que ya había al abrir el panel no es noticia).
// Lo que la nube manda por push. Lo demás todavía no lo conoce: ese aviso lo da el panel aunque el push esté activo.
const POR_PUSH = new Set(['chequeos', 'sin-senal', 'envios', 'cortes', 'ordenes'])
export const loQueNoMandaLaNube = (nuevos) => nuevos.filter(a => !POR_PUSH.has(a.id))

export function porNotificar(antes, avisos) {
  const urgentes = avisos.filter(a => a.tipo === 'error')
  const ahora = new Map(urgentes.map(a => [a.id, a.texto]))
  const nuevos = antes === null ? [] : urgentes.filter(a => antes.get(a.id) !== a.texto)
  return { ahora, nuevos }
}
