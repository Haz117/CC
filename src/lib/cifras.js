import { tranquilo } from './movimiento.js'

// Los totales que suben hasta su número: qué se puede contar y cómo se escribe cada número intermedio.
// Un solo número con su signo o «$» antes y su unidad después; una hora, un folio o «3 de 5» no son para contar.
const NUMERO = /^([-−+]?\$?[-−]?)(\d[\d,]*)(\.\d+)?(\s?%|\s?\p{L}{1,10})?$/u
const MES = /^\s?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)/i

/** Lo que trae escrito una cifra, o null si es mejor no moverla. */
export function partes(texto) {
  const m = NUMERO.exec(texto ?? '')
  if (!m) return null
  const [, antes, entero, fraccion = '', despues = ''] = m
  if ((entero.length > 1 && entero[0] === '0') || MES.test(despues)) return null // un código o una fecha
  const p = { antes, despues, decimales: Math.max(0, fraccion.length - 1), numero: Number(entero.replaceAll(',', '') + fraccion) }
  p.conSigno = /[-−]/.test(antes) ? -p.numero : p.numero
  return escribir(p, p.numero) === texto ? p : null
}

export const escribir = (p, valor) => p.antes
  + valor.toLocaleString('en-US', { minimumFractionDigits: p.decimales, maximumFractionDigits: p.decimales }) + p.despues

export const CONTAR_MS = 600
/** Arranca rápido y frena al llegar. `t` va de 0 a 1. */
export const frenando = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3

/** Para las barras de las gráficas: crecen parejo con los totales, y en modo tranquilo salen ya completas. */
export const crecerBarras = () => ({ isAnimationActive: !tranquilo(), animationDuration: CONTAR_MS, animationEasing: 'ease-out' })
