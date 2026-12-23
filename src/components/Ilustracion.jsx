/* Escenas animadas de la Guía (SVG + CSS, sin librerías). Las animaciones están en index.css
   (clases ilus-*) y se apagan solas con "reducir movimiento" del sistema. Son decorativas: el texto
   de cada paso ya dice lo mismo, así que van con aria-hidden. */

const M = '#C2410C'   // marca
const S = '#FED7AA'   // marca suave
const G = '#8FA1B2'   // gris
const T = '#263442'   // texto
const V = '#047857'   // verde
const R = '#B4534A'   // rojo
const F = '#F7F8FA'   // fondo

function Camion({ x = 0, y = 0, escala = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <rect x="0" y="0" width="34" height="20" rx="3" fill={M} />
      <path d="M34 6h9l6 7v7H34z" fill={T} />
      <rect x="37" y="8" width="6" height="5" rx="1" fill="#fff" opacity=".85" />
      <g className="ilus-rueda"><circle cx="10" cy="22" r="4.5" fill={T} /><circle cx="10" cy="22" r="1.6" fill="#fff" /></g>
      <g className="ilus-rueda"><circle cx="41" cy="22" r="4.5" fill={T} /><circle cx="41" cy="22" r="1.6" fill="#fff" /></g>
    </g>
  )
}

function Telefono({ x, y, children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="0" width="40" height="70" rx="7" fill={T} />
      <rect x="3" y="7" width="34" height="56" rx="3" fill="#fff" />
      {children}
    </g>
  )
}

const ESCENAS = {
  // Almacén → camión → teléfono → panel
  flujo: () => (
    <svg viewBox="0 0 360 120">
      <rect x="0" y="0" width="360" height="120" rx="12" fill={F} />
      <g transform="translate(18 34)">
        <path d="M0 22 26 6l26 16v34H0z" fill={S} /><path d="M-3 22 26 3l29 19" stroke={M} strokeWidth="3" fill="none" />
        <rect x="18" y="34" width="16" height="22" fill={M} />
        <rect className="ilus-caja" x="38" y="44" width="10" height="10" rx="1.5" fill={M} />
      </g>
      <line x1="76" y1="98" x2="218" y2="98" stroke={G} strokeWidth="2" strokeDasharray="6 6" className="ilus-camino" />
      <g className="ilus-recorre"><Camion x={76} y={70} escala={0.9} /></g>
      <Telefono x={228} y={26}>
        <text x="20" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill={M} className="ilus-pop">$</text>
        <rect x="9" y="38" width="22" height="4" rx="2" fill={S} className="ilus-fila" style={{ animationDelay: '1.2s' }} />
        <rect x="9" y="46" width="16" height="4" rx="2" fill={S} className="ilus-fila" style={{ animationDelay: '1.6s' }} />
      </Telefono>
      <g transform="translate(284 30)">
        <rect x="0" y="0" width="62" height="62" rx="8" fill="#fff" stroke="#E2E6EB" />
        <rect className="ilus-barra" x="10" y="16" width="10" height="36" rx="2" fill={S} style={{ animationDelay: '.2s' }} />
        <rect className="ilus-barra" x="26" y="16" width="10" height="36" rx="2" fill={M} style={{ animationDelay: '.5s' }} />
        <rect className="ilus-barra" x="42" y="16" width="10" height="36" rx="2" fill={S} style={{ animationDelay: '.8s' }} />
      </g>
    </svg>
  ),

  // Camión con ruedas girando y el kilometraje subiendo
  camion: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <line x1="10" y1="92" x2="230" y2="92" stroke={G} strokeWidth="2" strokeDasharray="10 8" className="ilus-camino" />
      <g className="ilus-rebota"><Camion x={70} y={56} escala={1.6} /></g>
      <g className="ilus-viento" stroke={G} strokeWidth="2.5" strokeLinecap="round">
        <line x1="40" y1="66" x2="58" y2="66" /><line x1="30" y1="76" x2="58" y2="76" />
      </g>
      <rect x="160" y="14" width="66" height="24" rx="6" fill="#fff" stroke="#E2E6EB" />
      <text x="193" y="31" textAnchor="middle" fontSize="12" fontWeight="700" fill={T}>85,420 km</text>
    </svg>
  ),

  // Mapa: el camión sigue la ruta y marca los clientes
  mapa: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <path d="M20 95 C60 20, 110 110, 150 50 S210 30, 222 80" stroke={S} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M20 95 C60 20, 110 110, 150 50 S210 30, 222 80" stroke={M} strokeWidth="2" fill="none" strokeDasharray="5 6" />
      {[[62, 50], [128, 76], [190, 42]].map(([x, y], i) => (
        <g key={i} className="ilus-pin" style={{ animationDelay: `${0.8 + i * 1.1}s` }}>
          <path d={`M${x} ${y}c-6 0-9 4-9 8 0 6 9 14 9 14s9-8 9-14c0-4-3-8-9-8z`} fill={V} />
          <circle cx={x} cy={y + 8} r="3" fill="#fff" />
        </g>
      ))}
      <circle r="7" fill={T} className="ilus-sigue" style={{ offsetPath: "path('M20 95 C60 20, 110 110, 150 50 S210 30, 222 80')" }} />
    </svg>
  ),

  // Checklist que se va marcando; un punto crítico falla
  chequeo: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <rect x="62" y="10" width="116" height="102" rx="8" fill="#fff" stroke="#E2E6EB" />
      <rect x="100" y="5" width="40" height="12" rx="4" fill={G} />
      {['Llantas', 'Aceite', 'Frenos', 'Luces'].map((p, i) => {
        const y = 30 + i * 20
        const falla = p === 'Frenos'
        return (
          <g key={p}>
            <rect x="74" y={y - 8} width="14" height="14" rx="3" fill="none" stroke={G} strokeWidth="1.5" />
            {falla ? (
              <path d={`M77 ${y - 5}l8 8M85 ${y - 5}l-8 8`} stroke={R} strokeWidth="2.5" strokeLinecap="round"
                className="ilus-traza" style={{ animationDelay: `${0.5 + i * 0.6}s` }} pathLength="1" />
            ) : (
              <path d={`M76 ${y}l4 4 7-8`} stroke={V} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"
                className="ilus-traza" style={{ animationDelay: `${0.5 + i * 0.6}s` }} pathLength="1" />
            )}
            <text x="96" y={y + 4} fontSize="10" fill={falla ? R : T} fontWeight={falla ? 700 : 500}>{p}</text>
            {falla && <text x="140" y={y + 4} fontSize="8" fontWeight="700" fill={R} className="ilus-parpadeo">CRÍTICO</text>}
          </g>
        )
      })}
    </svg>
  ),

  // Elegir a la persona y escribir su PIN
  pin: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <Telefono x={100} y={25}>
        {[0, 1, 2].map(i => (
          <g key={i} className={i === 1 ? 'ilus-elige' : undefined}>
            <circle cx={11 + i * 9} cy="19" r="3.6" fill={i === 1 ? M : G} />
          </g>
        ))}
        {[0, 1, 2, 3].map(i => (
          <circle key={i} cx={9 + i * 7.3} cy="38" r="2.6" fill={M} className="ilus-punto" style={{ animationDelay: `${1 + i * 0.35}s` }} />
        ))}
        <path d="M13 50l5 5 9-9" stroke={V} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"
          className="ilus-traza" style={{ animationDelay: '2.6s' }} pathLength="1" />
      </Telefono>
      <text x="40" y="52" fontSize="10" fill={T} fontWeight="600">1. Tu nombre</text>
      <text x="150" y="68" fontSize="10" fill={T} fontWeight="600">2. Tu PIN</text>
    </svg>
  ),

  // Una cuenta por camión: la llave abre el candado
  cuenta: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <Telefono x={150} y={25}>
        <g className="ilus-candado">
          <path d="M14 30v-6a6 6 0 0 1 12 0v6" stroke={T} strokeWidth="2.5" fill="none" className="ilus-arco" />
          <rect x="11" y="30" width="18" height="15" rx="3" className="ilus-cuerpo" />
        </g>
      </Telefono>
      <g className="ilus-llave">
        <circle cx="50" cy="60" r="10" fill="none" stroke={M} strokeWidth="4" />
        <path d="M60 60h46M96 60v8M104 60v6" stroke={M} strokeWidth="4" strokeLinecap="round" />
      </g>
      <text x="120" y="110" textAnchor="middle" fontSize="9" fill={T} fontWeight="600">ruta-norte@cremerias.local</text>
    </svg>
  ),

  // Publicar y descargar la app
  descarga: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <g transform="translate(30 30)">
        {[0, 1, 2, 3, 4].flatMap(r => [0, 1, 2, 3, 4].map(c => ((r * 7 + c * 3) % 4 !== 0 || (r % 4 === 0 && c % 4 === 0)) && (
          <rect key={`${r}-${c}`} x={c * 11} y={r * 11} width="9" height="9" rx="1.5" fill={T} />
        )))}
      </g>
      <g className="ilus-baja"><path d="M120 34v24m-9-9 9 9 9-9" stroke={M} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
      <Telefono x={160} y={25}>
        <rect x="8" y="26" width="24" height="5" rx="2.5" fill="#EEF0F3" />
        <rect x="8" y="26" width="24" height="5" rx="2.5" fill={M} className="ilus-progreso" />
        <text x="20" y="46" textAnchor="middle" fontSize="7" fontWeight="700" fill={T}>.apk</text>
      </Telefono>
    </svg>
  ),

  // El teléfono se conecta y aparece en el panel
  telefono: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <Telefono x={40} y={25}>
        <text x="20" y="38" textAnchor="middle" fontSize="9" fontWeight="700" fill={T}>3F25</text>
      </Telefono>
      {[0, 1, 2].map(i => (
        <path key={i} d={`M${92 + i * 12} ${46 - i * 6}a${14 + i * 8} ${14 + i * 8} 0 0 1 0 ${28 + i * 12}`} stroke={M} strokeWidth="3" fill="none"
          strokeLinecap="round" className="ilus-onda" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      <g transform="translate(150 34)">
        <rect width="70" height="50" rx="8" fill="#fff" stroke="#E2E6EB" />
        <rect x="8" y="10" width="40" height="5" rx="2.5" fill={S} />
        <g className="ilus-fila" style={{ animationDelay: '1.3s' }}>
          <circle cx="12" cy="30" r="4" fill={V} /><rect x="20" y="27" width="40" height="6" rx="3" fill={T} opacity=".75" />
        </g>
      </g>
    </svg>
  ),

  // Escanear y ver la lista de la carga
  escaner: () => (
    <svg viewBox="0 0 240 120">
      <rect width="240" height="120" rx="12" fill={F} />
      <g transform="translate(22 26)">
        <rect width="80" height="64" rx="6" fill="#fff" stroke="#E2E6EB" />
        {[6, 10, 13, 18, 21, 26, 30, 32, 37, 42, 45, 50, 54, 58, 62, 66, 70].map((x, i) => (
          <rect key={x} x={x} y="10" width={i % 3 === 0 ? 3 : 1.6} height="44" fill={T} />
        ))}
        <rect x="2" y="10" width="76" height="2.5" rx="1" fill="#E11D48" className="ilus-laser" />
      </g>
      <g transform="translate(122 22)">
        <rect width="100" height="76" rx="8" fill="#fff" stroke="#E2E6EB" />
        {['Crema 1 L', 'Queso', 'Yogurt'].map((p, i) => (
          <g key={p} className="ilus-fila" style={{ animationDelay: `${0.7 + i * 0.8}s` }}>
            <text x="8" y={20 + i * 20} fontSize="9" fill={T}>{p}</text>
            <text x="92" y={20 + i * 20} fontSize="9" fontWeight="700" fill={V} textAnchor="end">{['+12', '+0.8 kg', '+6'][i]}</text>
          </g>
        ))}
        <rect x="8" y="62" width="84" height="9" rx="4.5" fill={M} className="ilus-fila" style={{ animationDelay: '3.1s' }} />
      </g>
    </svg>
  ),
}

export default function Ilustracion({ escena, className = '', style }) {
  const Escena = ESCENAS[escena]
  if (!Escena) return null
  return (
    <div className={`ilus ${className}`} style={style} aria-hidden="true">
      <Escena />
    </div>
  )
}
