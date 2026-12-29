import { useId } from 'react'

// El queso de Cremería: el mismo dibujo y naranja del sistema de la caja.
const QUESO = 'M235 75Q235 88 244 98Q253 107 267 107Q275 107 284 102L443 193Q431 215 414 237Q410 235 405 235Q397 235 390 241Q384 247 384 256Q384 261 388 268Q332 327 256 357Q254 341 242 330Q229 320 212 320Q196 320 184 332Q171 345 171 363Q171 371 174 380Q144 384 117 384Q110 384 107 383V255Q125 251 137 236Q149 222 149 202Q149 183 137 168Q125 154 107 150V0L235 74ZM299 256Q316 256 328 244Q341 231 341 214Q341 196 328 184Q316 171 298 171Q281 171 268 184Q256 196 256 214Q256 231 268 244Q281 256 299 256ZM192 107Q183 107 177 113Q171 119 171 128Q171 137 177 143Q183 149 192 149Q201 149 207 143Q213 137 213 128Q213 119 207 113Q201 107 192 107ZM192 235Q183 235 177 241Q171 247 171 256Q171 265 177 271Q183 277 192 277Q201 277 207 271Q213 265 213 256Q213 247 207 241Q201 235 192 235Z'

// Solo el queso, en blanco: va sobre el naranja de la marca, igual que en el arranque.
export function Queso({ className }) {
  return <svg viewBox="107 0 336 384" className={className} aria-hidden="true" focusable="false"><path transform="matrix(1 0 0 -1 0 384)" d={QUESO} fill="#FFFFFF" /></svg>
}

// Marca de la app, igual en el menú, la entrada, el arranque, el ticket y el ícono (public/icon-*.png).
// Como siempre va junto al nombre escrito, es decorativo para el lector de pantalla.
export default function Logo({ size = 48, redondeo = 22, className, style }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" className={className} style={style} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C4610F" /><stop offset="1" stopColor="#843C06" /></linearGradient>
      </defs>
      <rect width="512" height="512" rx={512 * redondeo / 100} fill={`url(#${id}f)`} />
      <g transform="translate(256 256) scale(0.5273 -0.5273) translate(-256 -192)"><path d={QUESO} fill="#FFFFFF" /></g>
    </svg>
  )
}
