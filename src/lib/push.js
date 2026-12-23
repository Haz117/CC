/* Notificaciones push (llegan aunque el panel esté cerrado).
   La llave pública VAPID identifica al servidor que manda los avisos (la función avisos-push de Supabase);
   es pública por diseño. La privada vive solo en los secretos de esa función. */
export const LLAVE_PUBLICA_PUSH = 'BCxleamxC7E-s0oMUPax82xAIntRCAuLLj8B-fLkqXjG3raawtwGQ3H5DvpEMpsw3EBzOOyIDsfsEuN7XaO5B_Y'

// base64url → bytes, como lo pide pushManager.subscribe({ applicationServerKey })
export function llaveABytes(base64url) {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=')
  const bin = atob(b64)
  return Uint8Array.from(bin, c => c.charCodeAt(0))
}

// ¿La suscripción del navegador se hizo con esta llave? (si se cambia la llave hay que suscribirse de nuevo)
export function mismaLlave(llaveDeLaSuscripcion, llave = LLAVE_PUBLICA_PUSH) {
  if (!llaveDeLaSuscripcion) return true // el navegador no la expone: se da por buena
  const a = new Uint8Array(llaveDeLaSuscripcion)
  const b = llaveABytes(llave)
  return a.length === b.length && a.every((x, i) => x === b[i])
}

// Lo que se guarda en la base: subscription.toJSON() → parámetros de push_suscribir
export function datosSuscripcion(json, dispositivo = '') {
  return { p_endpoint: json?.endpoint, p_p256dh: json?.keys?.p256dh, p_auth: json?.keys?.auth, p_dispositivo: nombreEquipo(dispositivo) }
}

// "Chrome en Android", "Safari en iPhone"… para reconocer el equipo
export function nombreEquipo(ua = '') {
  const so = /iPhone|iPad/.test(ua) ? (ua.includes('iPad') ? 'iPad' : 'iPhone')
    : /Android/.test(ua) ? 'Android'
      : /Windows/.test(ua) ? 'Windows'
        : /Mac OS X|Macintosh/.test(ua) ? 'Mac'
          : /Linux/.test(ua) ? 'Linux' : ''
  const nav = /Edg\//.test(ua) ? 'Edge'
    : /OPR\/|Opera/.test(ua) ? 'Opera'
      : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
        : /Firefox\//.test(ua) ? 'Firefox'
          : /Chrome\//.test(ua) ? 'Chrome'
            : /Safari\//.test(ua) ? 'Safari' : ''
  return [nav, so].filter(Boolean).join(' en ') || 'Navegador'
}
