export default function InfoCell({ label, value, color = '#20242A', bold = false, center = false, bg, className = '' }) {
  return (
    <div
      className={`rounded-xl p-3${center ? ' text-center' : ''}${className ? ' ' + className : ''}`}
      style={{ background: bg || '#F6F2EE' }}
    >
      <p className="text-xs mb-0.5" style={{ color: '#59636F' }}>{label}</p>
      <p className={`text-sm ${bold ? 'font-bold' : 'font-semibold'}`} style={{ color }}>{value}</p>
    </div>
  )
}
