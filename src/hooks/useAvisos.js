import { createContext, useEffect, useMemo } from 'react'
import { AlertTriangle, Info, PackageSearch, XCircle, ClipboardX, CloudOff, MapPinOff, Clock, Truck, LockOpen, MonitorX, DatabaseBackup } from 'lucide-react'
import { useConsulta } from './useConsulta'
import { useAuth } from '../auth/contexto'
import { contarAvisos } from '../api/sistema'
import { avisosDe } from '../lib/calculos'
import { inicioDelDia, diaLocal, diaCorto } from '../utils/fmt'

const ICONOS = {
  cargas: Truck, accesos: LockOpen, chequeos: ClipboardX, 'sin-senal': MapPinOff, 'sin-cerrar': Clock, envios: CloudOff,
  ordenes: PackageSearch, cortes: AlertTriangle, 'cortes-tarde': AlertTriangle, computadoras: MonitorX, respaldos: DatabaseBackup,
  canceladas: XCircle, cajas: Info,
}

// Los avisos se consultan una vez en Layout; la campana, el menú y el Inicio leen los mismos
export const AvisosContexto = createContext({ lista: [], listo: false, globos: {} })

// Avisos del encabezado y globos del menú. Salen de conteos sobre tablas que cambian en vivo,
// así que se actualizan solos cuando una caja sube una venta, un corte o un pedido.
export function useAvisos() {
  const { perfil } = useAuth()
  const { datos, copiaDe, recargar } = useConsulta(
    () => contarAvisos({ hoy: inicioDelDia().toISOString() }),
    [perfil.id],
    { enVivo: ['ventas', 'turnos_caja', 'ordenes_reabastecimiento', 'ruta_envios', 'bloqueos_acceso'], porDetras: true },
  )
  // "Sin señal" es justo que NO llega nada: no lo dispara el tiempo real, así que se revisa cada 5 min.
  useEffect(() => {
    const t = setInterval(recargar, 5 * 60000)
    return () => clearInterval(t)
  }, [recargar])

  return useMemo(() => {
    const c = datos ?? {}
    // Sin señal se ven los conteos de la última vez: si son de otro día, no se puede decir «hoy» ni «ahora».
    const viejo = copiaDe && diaLocal(copiaDe) !== diaLocal() ? `el ${diaCorto(copiaDe)}` : null
    const rojosRuta = (c.chequeosCriticos || 0) + (c.enviosConError || 0) + (c.sinSenal || 0) + (c.porContestar || 0)
    const lista = avisosDe(c, viejo).map(a => ({ ...a, Icon: ICONOS[a.id] }))

    return {
      lista,
      listo: datos !== undefined,   // ya llegaron los conteos (antes, la lista vacía no significa "sin avisos")
      // Globo de cada página del menú
      globos: {
        '/inventario': c.ordenesPendientes > 0 ? { n: c.ordenesPendientes, rojo: true } : null,
        '/cajas':      c.cajasAbiertas > 0 ? { n: c.cajasAbiertas } : null,
        '/usuarios':   c.fueraDeHorario > 0 ? { n: c.fueraDeHorario, rojo: true } : null,
        '/rutas':      rojosRuta > 0 ? { n: rojosRuta, rojo: true } : null,
      },
    }
  }, [datos, copiaDe])
}
