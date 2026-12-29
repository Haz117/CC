// Supabase Auth exige contraseñas de mínimo 8 caracteres.
export const validarContrasena = (nueva, repetida) => {
  const problema = problemaDeContrasena(nueva, '', 8)
  if (problema) return problema
  if (nueva !== repetida) return 'Las contraseñas no coinciden.'
  return ''
}

export const esCorreo = (texto) => /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(texto.trim())

// Las mismas reglas que la caja: ni corta, ni demasiado larga, ni fácil de adivinar.
export function problemaDeContrasena(clave, usuario, minimo) {
  if (clave.length < minimo) return `Al menos ${minimo} letras o números.`
  if (new TextEncoder().encode(clave).length > 72) return 'Es demasiado larga. Usa una más corta.'
  const pasos = [...clave].slice(1).map((letra, i) => letra.charCodeAt(0) - clave.charCodeAt(i))
  const seguida = Math.abs(pasos[0]) <= 1 && pasos.every(p => p === pasos[0])
  if (seguida || clave.toLowerCase() === usuario.toLowerCase()) return 'Es muy fácil de adivinar. Usa otra que no sea el usuario, ni letras repetidas, ni números seguidos.'
  return null
}
