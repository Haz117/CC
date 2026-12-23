import { useCallback } from 'react'
import { useConsulta } from './useConsulta'
import { usePersistedState } from './usePersistedState'
import { obtenerEstadoGuia } from '../api/guia'
import { avancePasos } from '../lib/guia'

// Avance de los primeros pasos: lo que ya está en la base, más lo que la persona marcó a mano
// (se guarda en este navegador).
export function useAvanceGuia() {
  const consulta = useConsulta(obtenerEstadoGuia, [], { enVivo: ['ruta_envios'] })
  const [hechos, setHechos] = usePersistedState('guia:hechos', [])
  const alternar = useCallback((id) => {
    setHechos(lista => (lista.includes(id) ? lista.filter(x => x !== id) : [...lista, id]))
  }, [setHechos])
  return { ...avancePasos(consulta.datos, hechos), cargando: consulta.cargando, alternar }
}

// Para los botones "Ir a…": abre la pantalla en la pestaña indicada (Rutas recuerda su pestaña
// en sessionStorage con la clave rutas:vista).
export function irAPaso(navigate, { path, vista }) {
  if (vista) {
    try { sessionStorage.setItem(`${path.slice(1)}:vista`, JSON.stringify(vista)) } catch { /* modo privado */ }
  }
  navigate(path)
}
