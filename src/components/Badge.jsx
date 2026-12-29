const palette = {
  orange: { bg: '#FFF1E5',               text: '#B45309', dot: '#B45309' },
  blue:   { bg: '#FFF1E5',               text: '#B45309', dot: '#B45309' },
  green:  { bg: 'rgba(21,128,61,.1)',    text: '#146C34', dot: '#146C34' },
  red:    { bg: 'rgba(180,35,24,.13)', text: '#B42318', dot: '#B42318' },
  amber:  { bg: 'rgba(201,138,20,.11)',   text: '#8A5100', dot: '#8A5100' },
  gray:   { bg: '#EEF0F3',               text: '#475263', dot: '#59636F' },
  purple: { bg: 'rgba(29,90,158,.1)',   text: '#1D5A9E', dot: '#1D5A9E' },
  teal:   { bg: 'rgba(13,148,136,.1)',   text: '#0F766E', dot: '#0F766E' },
}

// Etiqueta de estado: texto normal (sin mayúsculas forzadas) sobre un tinte suave, como las
// etiquetas de una app de sistema. El punto de color queda solo para quien lo pida con `dot`.
export default function Badge({ label, color = 'orange', dot = false }) {
  const p = palette[color] || palette.orange
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '2px 10px',
        fontSize: '.75rem',
        fontWeight: 600,
        lineHeight: 1.5,
        borderRadius: '999px',
        whiteSpace: 'nowrap',
        background: p.bg,
        color: p.text,
      }}
    >
      {dot && <span style={{ width: 6, height: 6, borderRadius: '50%', background: p.dot, flexShrink: 0 }} />}
      {label}
    </span>
  )
}
