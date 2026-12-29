import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { escucharTabla } from '../lib/tiempoReal'
import { esDemo, ErrorDatos } from '../api/fuente'
import { marcarSincronizado, marcarCopia, marcarSinRespuesta, marcarQueContesta } from '../lib/sincronizacion'
import { llaveCopia, leerCopia, guardarCopia } from '../lib/copiaLocal'

const ESPERA_EN_VIVO = 1500          // junta varios cambios seguidos en una sola recarga
const AL_VOLVER = 60000              // al regresar a la app se vuelve a consultar lo que tenga más de un minuto
// Con la nube caída se insiste solo, cada vez más espaciado para no gastar datos ni batería
const REINTENTOS = [30000, 60000, 120000, 300000]
const MINIMO_ENTRE_RECARGAS = 10000  // con muchas ventas seguidas no se recarga más de una vez cada 10 s

/**
 * Corre una consulta de src/api y la repite cuando cambian `deps` (valores simples),
 * cuando se pulsa "Actualizar" en el encabezado y cuando cambia alguna tabla de `enVivo`.
 * Al recargar conserva los datos anteriores (`actualizando`) para que la pantalla no parpadee.
 *
 * Sin señal no se queda en error: muestra la última copia guardada en el equipo y `copiaDe` dice de
 * qué hora es. Al abrir la pantalla también enseña esa copia mientras llega lo nuevo, y al volver
 * la conexión recarga sola. También al regresar a la app y a medianoche, para que «hoy» no se quede en ayer.
 * `porDetras`: consulta que no es la de la pantalla (la campana); no cambia la hora de «Actualizado».
 */
const esFaltaDeRed = (error) => error?.codigo === 'RED' || (typeof navigator !== 'undefined' && navigator.onLine === false)

export function useConsulta(consultar, deps = [], { enVivo = [], activo = true, porDetras = false } = {}) {
  const [estado, setEstado] = useState({ datos: undefined, error: null, cargando: activo, actualizando: false, copiaDe: null, de: null })
  const consultaRef = useRef(consultar)
  const pedido = useRef(0)
  const ultimaCarga = useRef(0)
  const reintento = useRef(null)
  const fallas = useRef(0)

  useLayoutEffect(() => { consultaRef.current = consultar })

  // Hora de lo que hay en pantalla, para decir "datos de las 10:32" si después se cae la red
  const ultimaBuena = useRef(null)
  useEffect(() => { if (estado.datos !== undefined && !estado.copiaDe && !estado.actualizando) ultimaBuena.current = Date.now() }, [estado])

  const clave = JSON.stringify(deps)
  const llave = useRef(null)
  llave.current = esDemo() ? null : llaveCopia(String(consultar), clave)
  // De qué filtro son los datos en pantalla: sin señal, los de «Hoy» no pueden quedarse diciendo que son del mes
  const filtro = useRef(clave)
  filtro.current = clave

  const recargar = useCallback(async () => {
    const id = ++pedido.current
    const miLlave = llave.current
    const de = filtro.current
    ultimaCarga.current = Date.now()
    clearTimeout(reintento.current)
    setEstado(e => ({ ...e, cargando: e.datos === undefined, actualizando: e.datos !== undefined }))
    // Mientras llega la respuesta, lo de la vez pasada (solo si la pantalla sigue vacía)
    const copia = leerCopia(miLlave).catch(() => null)
    copia.then(c => {
      if (c && id === pedido.current && !navigator.onLine) marcarCopia(c.en)
      if (c && id === pedido.current) setEstado(e => (e.datos === undefined || e.de !== de
        ? { ...e, datos: c.datos, cargando: false, actualizando: true, copiaDe: c.en, de } : e))
    })
    // Con otro filtro, los números de antes solo se dejan un momento (para no parpadear): si la respuesta tarda
    // o no hay señal, se quitan. Dirían «Mes» con lo de hoy.
    const quitarLosDeOtro = () => {
      if (id === pedido.current) setEstado(e => (e.datos !== undefined && e.de !== de ? { datos: undefined, error: null, cargando: true, actualizando: false, copiaDe: null, de } : e))
    }
    const tarda = setTimeout(quitarLosDeOtro, navigator.onLine ? 1200 : 150)
    try {
      // Sin internet no se le pregunta a la nube: con la sesión vencida tardaba medio minuto en decir que no hay
      if (!esDemo() && navigator.onLine === false) throw new ErrorDatos('No se pudo conectar. Revisa tu conexión a internet.', 'RED')
      const datos = await consultaRef.current()
      fallas.current = 0
      if (porDetras) marcarQueContesta()
      else marcarSincronizado()
      guardarCopia(miLlave, datos).catch(() => {})
      if (id === pedido.current) setEstado({ datos, error: null, cargando: false, actualizando: false, copiaDe: null, de })
    } catch (error) {
      if (id !== pedido.current) return
      if (esFaltaDeRed(error)) {
        marcarSinRespuesta()
        if (navigator.onLine) reintento.current = setTimeout(() => recargarRef.current?.(), REINTENTOS[Math.min(fallas.current++, REINTENTOS.length - 1)])
      }
      const guardada = esFaltaDeRed(error) ? await copia : null
      if (id !== pedido.current) return
      setEstado(e => {
        const mismos = e.datos !== undefined && e.de === de
        const vacio = { datos: undefined, error, cargando: false, actualizando: false, copiaDe: null, de }
        if (!esFaltaDeRed(error)) return mismos ? { ...e, error, cargando: false, actualizando: false } : vacio
        // Sin señal: se queda lo que ya estaba en pantalla si es de este filtro, o la copia del equipo; error solo si no hay nada
        if (mismos) return { ...e, error: null, cargando: false, actualizando: false, copiaDe: e.copiaDe ?? ultimaBuena.current }
        if (guardada) { marcarCopia(guardada.en); return { datos: guardada.datos, error: null, cargando: false, actualizando: false, copiaDe: guardada.en, de } }
        return vacio
      })
    } finally { clearTimeout(tarda) }
  }, [porDetras])
  const recargarRef = useRef(null)
  useLayoutEffect(() => { recargarRef.current = recargar })
  useEffect(() => () => clearTimeout(reintento.current), [])


  useEffect(() => {
    if (activo) recargar()
    // Al cambiar los filtros o salir de la pantalla, la respuesta que venga en camino se descarta.
    const contador = pedido
    return () => { contador.current++ }
  }, [activo, recargar, clave])

  useEffect(() => {
    if (!activo) return
    window.addEventListener('app:refrescar', recargar)
    // Al volver la señal se trae lo nuevo sin que haya que tocar nada
    window.addEventListener('online', recargar)
    return () => {
      window.removeEventListener('app:refrescar', recargar)
      window.removeEventListener('online', recargar)
    }
  }, [activo, recargar])

  // La app se queda abierta de un día para otro: al regresar a ella y al pasar la medianoche se consulta otra vez
  useEffect(() => {
    if (!activo) return
    let medianoche
    const programar = () => {
      const manana = new Date()
      manana.setHours(24, 0, 5, 0)
      medianoche = setTimeout(() => { recargar(); programar() }, manana - Date.now())
    }
    const alVolver = () => { if (document.visibilityState === 'visible' && Date.now() - ultimaCarga.current > AL_VOLVER) recargar() }
    programar()
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('focus', alVolver)
    return () => { clearTimeout(medianoche); document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('focus', alVolver) }
  }, [activo, recargar])

  const tablas = enVivo.join(',')
  // Si la base todavía no tiene la tabla (las de ruta, antes de la migración), no se escucha:
  // Realtime reintentaría suscribirse a ella sin fin.
  const sinTablas = estado.error?.codigo === 'SIN_TABLAS'
  useEffect(() => {
    if (!activo || !tablas || esDemo() || sinTablas) return
    let temporizador
    const programar = () => {
      clearTimeout(temporizador)
      const desdeUltima = Date.now() - ultimaCarga.current
      temporizador = setTimeout(recargar, Math.max(ESPERA_EN_VIVO, MINIMO_ENTRE_RECARGAS - desdeUltima))
    }
    const bajas = tablas.split(',').map(tabla => escucharTabla(tabla, programar))
    return () => {
      clearTimeout(temporizador)
      bajas.forEach(baja => baja())
    }
  }, [activo, tablas, recargar, sinTablas])

  return { ...estado, recargar }
}
