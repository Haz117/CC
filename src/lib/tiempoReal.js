import { supabase } from './supabase'

// Un canal por tabla, compartido entre todas las pantallas que la escuchan.
const canales = new Map() // tabla → { canal, oyentes, cierre }

export function escucharTabla(tabla, alCambiar) {
  if (!supabase) return () => {}

  let entrada = canales.get(tabla)
  if (!entrada) {
    const oyentes = new Set()
    let yaEstuvo = false
    const canal = supabase
      .channel(`web-${tabla}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: tabla }, (cambio) => {
        oyentes.forEach(fn => fn(cambio))
      })
      .subscribe(estado => {
        // Si el aviso se cortó y volvió, lo que pasó mientras tanto no llega: se consulta otra vez
        if (estado !== 'SUBSCRIBED') return
        if (yaEstuvo) oyentes.forEach(fn => fn())
        yaEstuvo = true
      })
    entrada = { canal, oyentes, cierre: null }
    canales.set(tabla, entrada)
  }
  clearTimeout(entrada.cierre)
  entrada.oyentes.add(alCambiar)

  return () => {
    entrada.oyentes.delete(alCambiar)
    if (entrada.oyentes.size > 0) return
    // Se espera un momento antes de cerrar: al cambiar de página la siguiente suele escuchar la misma tabla.
    entrada.cierre = setTimeout(() => {
      if (entrada.oyentes.size > 0 || canales.get(tabla) !== entrada) return
      canales.delete(tabla)
      supabase.removeChannel(entrada.canal)
    }, 3000)
  }
}

export function cerrarCanales() {
  canales.forEach(entrada => clearTimeout(entrada.cierre))
  canales.clear()
  supabase?.removeAllChannels()
}
