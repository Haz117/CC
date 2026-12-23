// Qué hace Enter en un campo según lo que sigue.
export function accionEnter(campos, actual, hayConfirmar) {
  const i = campos.indexOf(actual)
  if (i === -1) return null
  const siguiente = campos.slice(i + 1).find(c => c.tagName !== 'TEXTAREA') ?? null
  if (siguiente) return { tipo: 'siguiente', campo: siguiente }
  return hayConfirmar ? { tipo: 'guardar' } : null
}
