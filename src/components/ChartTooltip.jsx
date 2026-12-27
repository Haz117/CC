export default function ChartTooltip({ active, payload, label, format = v => v }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #E6DED6', borderRadius: 10, padding: '6px 12px', boxShadow: '0 4px 16px rgba(180,83,9,.12)' }}>
      <p style={{ fontSize: 11, color: '#59636F', fontWeight: 700 }}>{label}</p>
      <p style={{ fontSize: 13, color: '#B45309', fontWeight: 800 }}>{format(payload[0].value)}</p>
    </div>
  )
}
