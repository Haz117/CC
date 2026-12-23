import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { escucharTabla } from '../lib/tiempoReal'
import { esDemo } from '../api/fuente'
import { marcarSincronizado, marcarCopia } from '../lib/sincronizacion'
import { llaveCopia, leerCopia, guardarCopia } from '../lib/copiaLocal'

const ESPERA_EN_VIVO = 1500          // junta varios cambios seguidos en una sola recarga
const MINIMO_ENTRE_RECARGAS = 10000  // con muchas ventas seguidas no se recarga más de una vez cada 10 s

/**
 * Corre una consulta de src/api y la repite cuando cambian `deps` (valores simples),
 * cuando se pulsa "Actualizar" en el encabezado y cuando cambia alguna tabla de `enVivo`.
 * Al recargar conserva los datos anteriores (`actualizando`) para que la pantalla no parpadee.
 *
 * Sin señal no se queda en error: muestra la última copia guardada en el equipo y `copiaDe` dice de
 * qué hora es. Al abrir la pantalla también enseña esa copia mientras llega lo nuevo, y al volver
 * la conexión recarga sola.
 */
const esFaltaDeRed = (error) => error?.codigo === 'RED' || (typeof navigator !== 'undefined' && navigator.onLine === false)

export function useConsulta(consultar, deps = [], { enVivo = [], activo = true } = {}) {
  const [estado, setEstado] = useState({ datos: undefined, error: null, cargando: activo, actualizando: false, copiaDe: null })
  const consultaRef = useRef(consultar)
  const pedido = useRef(0)
  const ultimaCarga = useRef(0)

  useLayoutEffect(() => { consultaRef.current = consultar })

  // Hora de lo que hay en pantalla, para decir "datos de las 10:32" si después se cae la red
  const ultimaBuena = useRef(null)
  useEffect(() => { if (estado.datos !== undefined && !estado.copiaDe && !estado.actualizando) ultimaBuena.current = Date.now() }, [estado])

  const clave = JSON.stringify(deps)
  const llave = useRef(null)
  llave.current = esDemo() ? null : llaveCopia(String(consultar), clave)

  const recargar = useCallback(async () => {
    const id = ++pedido.current
    const miLlave = llave.current
    ultimaCarga.current = Date.now()
    setEstado(e => ({ ...e, cargando: e.datos === undefined, actualizando: e.datos !== undefined }))
    // Mientras llega la respuesta, lo de la vez pasada (solo si la pantalla sigue vacía)
    const copia = leerCopia(miLlave).catch(() => null)
    copia.then(c => {
      if (c && id === pedido.current && !navigator.onLine) marcarCopia(c.en)
      if (c && id === pedido.current) setEstado(e => (e.datos === undefined ? { ...e, datos: c.datos, cargando: false, actualizando: true, copiaDe: c.en } : e))
    })
    try {
      const datos = await consultaRef.current()
      marcarSincronizado()
      guardarCopia(miLlave, datos).catch(() => {})
      if (id === pedido.current) setEstado({ datos, error: null, cargando: false, actualizando: false, copiaDe: null })
    } catch (error) {
      if (id !== pedido.current) return
      const guardada = esFaltaDeRed(error) ? await copia : null
      if (id !== pedido.current) return
      setEstado(e => {
        if (!esFaltaDeRed(error)) return { ...e, error, cargando: false, actualizando: false }
        // Sin señal: se queda lo que ya estaba en pantalla, o la copia del equipo; error solo si no hay nada
        if (e.datos !== undefined) return { ...e, error: null, cargando: false, actualizando: false, copiaDe: e.copiaDe ?? ultimaBuena.current }
        if (guardada) { marcarCopia(guardada.en); return { datos: guardada.datos, error: null, cargando: false, actualizando: false, copiaDe: guardada.en } }
        return { ...e, error, cargando: false, actualizando: false }
      })
    }
  }, [])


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
