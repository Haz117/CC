import { useEffect, useMemo } from 'react'
import { AlertTriangle, Info, PackageSearch, XCircle, ClipboardX, CloudOff, SignalZero, Clock, Truck, LockOpen } from 'lucide-react'
import { useConsulta } from './useConsulta'
import { useAuth } from '../auth/contexto'
import { contarAvisos } from '../api/sistema'
import { inicioDelDia, diaLocal, diaCorto } from '../utils/fmt'

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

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
    const cuando = viejo ?? 'hoy'
    const rojosRuta = (c.chequeosCriticos || 0) + (c.enviosConError || 0) + (c.sinSenal || 0) + (c.porContestar || 0)
    const lista = [
      c.porContestar > 0 && {
        id: 'cargas', tipo: 'error', Icon: Truck, path: '/rutas',
        texto: `${plural(c.porContestar, 'pedido espera', 'pedidos esperan')} tu permiso para salir: no va${c.porContestar === 1 ? '' : 'n'} completo${c.porContestar === 1 ? '' : 's'}`,
      },
      c.fueraDeHorario > 0 && {
        id: 'accesos', tipo: 'error', Icon: LockOpen, path: '/usuarios',
        texto: `${plural(c.fueraDeHorario, 'persona quiere', 'personas quieren')} entrar fuera de su horario: decide si entra${c.fueraDeHorario === 1 ? '' : 'n'}`,
      },
      c.chequeosCriticos > 0 && {
        id: 'chequeos', tipo: 'error', Icon: ClipboardX, path: '/rutas',
        texto: `${plural(c.chequeosCriticos, 'camión salió', 'camiones salieron')} ${cuando} con una falla crítica en el chequeo`,
      },
      c.sinSenal > 0 && {
        id: 'sin-senal', tipo: 'error', Icon: SignalZero, path: '/rutas',
        texto: `${plural(c.sinSenal, 'camión lleva', 'camiones llevan')} más de 2 horas sin mandar su ubicación: llama al chofer`,
      },
      c.sinCerrar > 0 && {
        id: 'sin-cerrar', tipo: 'aviso', Icon: Clock, path: '/rutas',
        texto: `${plural(c.sinCerrar, 'jornada sigue abierta', 'jornadas siguen abiertas')} desde ayer: alguien tiene que cerrarla`,
      },
      c.enviosConError > 0 && {
        id: 'envios', tipo: 'error', Icon: CloudOff, path: '/rutas',
        texto: `${plural(c.enviosConError, 'envío de los teléfonos no se pudo', 'envíos de los teléfonos no se pudieron')} registrar: revísalos en Rutas`,
      },
      c.ordenesPendientes > 0 && {
        id: 'ordenes', tipo: 'error', Icon: PackageSearch, path: '/inventario',
        texto: `${plural(c.ordenesPendientes, 'pedido de sucursal', 'pedidos de sucursales')} por surtir: hay productos bajo el mínimo`,
      },
      c.cortesConDiferencia > 0 && {
        id: 'cortes', tipo: 'error', Icon: AlertTriangle, path: '/cajas',
        texto: `${plural(c.cortesConDiferencia, 'corte de caja cerró', 'cortes de caja cerraron')} ${cuando} con diferencia`,
      },
      c.cortesTarde > 0 && {
        id: 'cortes-tarde', tipo: 'error', Icon: AlertTriangle, path: '/cajas',
        texto: `${plural(c.cortesTarde, 'corte de un día anterior llegó', 'cortes de días anteriores llegaron')} hoy con diferencia: búscalo${c.cortesTarde === 1 ? '' : 's'} en Cortes con «Mes»`,
      },
      c.canceladasHoy > 0 && {
        id: 'canceladas', tipo: 'aviso', Icon: XCircle, path: '/ventas',
        texto: `${plural(c.canceladasHoy, 'venta cancelada', 'ventas canceladas')} ${cuando}`,
      },
      c.cajasAbiertas > 0 && {
        id: 'cajas', tipo: 'info', Icon: Info, path: '/cajas',
        texto: `${plural(c.cajasAbiertas, 'caja abierta', 'cajas abiertas')} ${viejo ?? 'en este momento'}`,
      },
    ].filter(Boolean)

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
