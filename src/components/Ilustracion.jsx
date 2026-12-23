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

  // La campana suena y la notificación entra al teléfono (avisos push)
  campana: () => (
    <svg viewBox="0 0 360 120">
      <rect x="0" y="0" width="360" height="120" rx="12" fill={F} />
      <g transform="translate(92 26)">
        <path className="ilus-onda" d="M-18 18 a26 26 0 0 0 0 30" stroke={M} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path className="ilus-onda" d="M62 18 a26 26 0 0 1 0 30" stroke={M} strokeWidth="3" fill="none" strokeLinecap="round" style={{ animationDelay: '.3s' }} />
        <g className="ilus-campana">
          <path d="M22 4c-11 0-18 8-18 20v14l-6 8h48l-6-8V24C40 12 33 4 22 4z" fill={M} />
          <circle cx="22" cy="52" r="5" fill={T} />
          <circle cx="40" cy="8" r="7" fill={R} className="ilus-pop" />
        </g>
      </g>
      <line x1="150" y1="60" x2="208" y2="60" stroke={G} strokeWidth="2" strokeDasharray="5 6" className="ilus-camino" />
      <Telefono x={222} y={24}>
        <g className="ilus-notif">
          <rect x="5" y="12" width="30" height="16" rx="3" fill="#fff" stroke={M} strokeWidth="1.2" />
          <rect x="8" y="16" width="6" height="6" rx="1.5" fill={M} />
          <rect x="16" y="16" width="16" height="2.5" rx="1" fill={T} />
          <rect x="16" y="21" width="12" height="2.5" rx="1" fill={G} />
        </g>
        <rect x="9" y="38" width="22" height="4" rx="2" fill={S} />
        <rect x="9" y="46" width="16" height="4" rx="2" fill={S} />
      </Telefono>
    </svg>
  ),

  // Un camión pierde la señal: las rayitas se apagan, aparece "2 h" y suena la llamada al chofer
  senal: () => (
    <svg viewBox="0 0 360 120">
      <rect x="0" y="0" width="360" height="120" rx="12" fill={F} />
      <line x1="20" y1="98" x2="200" y2="98" stroke={G} strokeWidth="2" strokeDasharray="6 6" className="ilus-camino" />
      <g className="ilus-rebota"><Camion x={70} y={70} /></g>
      <g transform="translate(96 22)">
        {[0, 1, 2].map(k => (
          <rect key={k} x={k * 9} y={24 - k * 8} width="6" height={8 + k * 8} rx="1.5" fill={V} className="ilus-senal" style={{ animationDelay: `${k * 0.25}s` }} />
        ))}
        <g className="ilus-parpadeo"><line x1="-4" y1="-2" x2="30" y2="34" stroke={R} strokeWidth="3.5" strokeLinecap="round" /></g>
      </g>
      <g transform="translate(150 20)" className="ilus-parpadeo">
        <rect width="38" height="20" rx="10" fill={R} />
        <text x="19" y="14" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">2 h</text>
      </g>
      <Telefono x={250} y={24}>
        <g className="ilus-timbre">
          <circle cx="20" cy="32" r="11" fill={V} />
          <path d="M15 28c1 4 4 7 8 8l2-2 3 2-1 3c-6 0-12-6-12-12l3-1 2 3z" fill="#fff" />
        </g>
        <path className="ilus-onda" d="M34 22 a12 12 0 0 1 0 20" stroke={V} strokeWidth="2" fill="none" />
      </Telefono>
    </svg>
  ),

  // Cierre del camión: se cuentan los billetes, sale el total y la palomita
  cierre: () => (
    <svg viewBox="0 0 360 120">
      <rect x="0" y="0" width="360" height="120" rx="12" fill={F} />
      <g transform="translate(40 28)">
        {[0, 1, 2, 3].map(k => (
          <g key={k} className="ilus-fila" style={{ animationDelay: `${0.3 + k * 0.45}s` }}>
            <rect x={k * 6} y={44 - k * 12} width="70" height="28" rx="4" fill={k % 2 ? '#86EFAC' : '#BBF7D0'} stroke={V} strokeWidth="1.5" />
            <circle cx={k * 6 + 35} cy={58 - k * 12} r="7" fill="none" stroke={V} strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <text x="168" y="54" fontSize="12" fill={G}>Entregó</text>
      <text x="168" y="78" fontSize="24" fontWeight="800" fill={T} className="ilus-fila" style={{ animationDelay: '2.2s' }}>$1,655</text>
      <g transform="translate(300 60)" className="ilus-pop" style={{ animationDelay: '2.6s' }}>
        <circle r="18" fill={V} />
        <path d="M-8 0l5 6 11-12" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  ),

  // Un envío falla (nube con tacha), se reintenta (flecha que gira) y queda guardado (palomita)
  reintento: () => (
    <svg viewBox="0 0 360 120">
      <rect x="0" y="0" width="360" height="120" rx="12" fill={F} />
      <Telefono x={36} y={24}>
        <rect x="9" y="22" width="22" height="4" rx="2" fill={S} /><rect x="9" y="30" width="16" height="4" rx="2" fill={S} />
      </Telefono>
      <line x1="90" y1="60" x2="170" y2="60" stroke={G} strokeWidth="2" strokeDasharray="5 6" className="ilus-camino" />
      <g transform="translate(180 30)">
        <path d="M18 54h70a20 20 0 0 0 0-40 28 28 0 0 0-54-6A22 22 0 0 0 18 54z" fill="#fff" stroke="#E2E6EB" strokeWidth="2" />
        <g className="ilus-tacha"><path d="M42 22l22 22M64 22 42 44" stroke={R} strokeWidth="5" strokeLinecap="round" /></g>
        <g className="ilus-reintenta">
          <path d="M40 33a13 13 0 1 1 4 9" stroke={M} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M36 40l8 3 1-8" fill={M} />
        </g>
        <g className="ilus-palomita"><path d="M40 33l9 9 17-18" stroke={V} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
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
