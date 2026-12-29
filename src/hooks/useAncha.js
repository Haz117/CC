import { useSyncExternalStore } from 'react'

// Desde este ancho el menú está siempre a la vista (igual que `xl:` en los estilos)
const ANCHA = '(min-width: 1280px)'
const suscribir = (avisar) => {
  const m = window.matchMedia(ANCHA)
  m.addEventListener('change', avisar)
  return () => m.removeEventListener('change', avisar)
}
export const useAncha = () => useSyncExternalStore(suscribir, () => window.matchMedia(ANCHA).matches)
