import { useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Building, Percent, CreditCard, Printer, ClipboardList, ChevronRight, Save, Upload, X, UserRound, SlidersHorizontal, FlaskConical } from 'lucide-react'
import toast from '../utils/toast'
import PageHeader from '../components/PageHeader'
import FormField from '../components/FormField'
import Segmentado from '../components/Segmentado'
import { Toggle, SettingRow } from './configuracion/piezas'
import MiCuenta from './configuracion/MiCuenta'
import Sistema from './configuracion/Sistema'
import Bitacora from './configuracion/Bitacora'

// `local: true` marca las secciones que la base todavía no respalda: lo que se cambia ahí no se guarda.
const sections = [
  { id: 'cuenta',    label: 'Mi cuenta',            icon: UserRound},
  { id: 'sistema',   label: 'Sistema y parámetros', icon: SlidersHorizontal},
  { id: 'bitacora',  label: 'Bitácora de acciones', icon: ClipboardList},
  { id: 'empresa',   label: 'Datos de la empresa',  icon: Building, local: true },
  { id: 'impuestos', label: 'Impuestos y precios',  icon: Percent, local: true },
  { id: 'pagos',     label: 'Métodos de pago',      icon: CreditCard, local: true },
  { id: 'tickets',   label: 'Tickets e impresión',  icon: Printer, local: true },
]

const payMethods = ['Efectivo', 'Tarjeta de crédito', 'Tarjeta de débito', 'Transferencia bancaria', 'Crédito interno']

/* ═══════════════════════════════════════════════════════════ */
export default function Configuracion() {
  const [params] = useSearchParams()
  // Las secciones `local` mostraban opciones que no se guardan (la base no tiene dónde): se ocultan,
  // igual que los módulos de ejemplo. Su código se queda para cuando Luis agregue las tablas.
  const visibles = sections.filter(s => !s.local)
  // El menú de perfil abre una sección concreta con ?seccion=
  const [activeSection, setActiveSection] = useState(() => {
    const pedida = params.get('seccion')
    return visibles.some(s => s.id === pedida) ? pedida : 'cuenta'
  })
  const esLocal = sections.find(s => s.id === activeSection)?.local

  const [logoSrc,          setLogoSrc]          = useState(null)
  const logoInputRef = useRef(null)
  const [enabledPayments,  setEnabledPayments]  = useState(['Efectivo', 'Tarjeta de crédito', 'Tarjeta de débito', 'Transferencia bancaria'])
  const [iva,              setIva]              = useState('16')
  const [descMax,          setDescMax]          = useState('15')
  const [preciosConIva,    setPreciosConIva]    = useState(true)
  const [reqAutorizacion,  setReqAutorizacion]  = useState(true)
  const [ticketOpts,       setTicketOpts]       = useState({ logo: true, rfc: true, copia: false })

  /* ── Ticket preview state ── */
  const [ticketNombre,   setTicketNombre]   = useState('Cremerías El Rancho')
  const [ticketMensaje,  setTicketMensaje]  = useState('¡Gracias por su compra!')
  const [ticketTel,      setTicketTel]      = useState('442-100-2000')
  const [ticketDir,      setTicketDir]      = useState('Av. Morelos 145, Centro')
  const ticketRfc = 'XAXX010101000'

  const togglePayment = (m) => setEnabledPayments(p => p.includes(m) ? p.filter(x => x !== m) : [...p, m])
  const handleGuardar = () => toast.info('Esta sección es una vista previa', 'Aún no tiene tabla en la base: los cambios no se guardan al salir de la pantalla')

  const btnLocalStyle = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '8px 16px', borderRadius: 10, fontSize: '.875rem', fontWeight: 600, cursor: 'pointer',
    background: 'rgba(29,90,158,.1)', color: '#1D5A9E', border: '1px solid rgba(29,90,158,.3)',
    transition: 'background .15s',
  }

  return (
    <div>

      <PageHeader breadcrumb="Configuración" title="Mi cuenta y sistema" />

      {/* ── Mobile horizontal tab nav ── */}
      <div className="lg:hidden mb-2">
        <div className="card overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <div className="flex gap-1 p-2" style={{ minWidth: 'max-content' }}>
            {visibles.map(s => {
              const active = activeSection === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0"
                  style={active
                    ? { background: '#FFF1E5', color: '#B45309', border: '1px solid #F2C7A1' }
                    : { color: '#59636F', border: '1px solid transparent' }
                  }
                >
                  <s.icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: active ? '#B45309' : '#59636F' }} aria-hidden="true" />
                  {s.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">

        {/* ── Desktop vertical section nav ── */}
        <div className="hidden lg:block lg:w-60 flex-shrink-0">
          <div className="card overflow-hidden">
            {visibles.map((s, i) => {
              const active = activeSection === s.id
              return (
                <div key={s.id}>
                  {s.local && !visibles[i - 1]?.local && (
                    <p className="px-4 pt-3 pb-1.5 text-xs font-semibold" style={{ color: '#1D5A9E', background: 'rgba(29,90,158,.05)' }}>
                      Sin conexión a la base
                    </p>
                  )}
                  <button
                    onClick={() => setActiveSection(s.id)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium transition-all"
                    style={{
                      color:      active ? '#B45309' : '#59636F',
                      background: active ? '#FFF1E5' : 'transparent',
                      borderLeft: `3px solid ${active ? '#B45309' : 'transparent'}`,
                      borderBottom: i < visibles.length - 1 ? '1px solid #F6F2EE' : 'none',
                    }}
                  >
                    <s.icon
                      className="w-4 h-4 flex-shrink-0"
                      style={{ color: active ? '#B45309' : '#59636F' }}
                    />
                    <span className="flex-1 text-left">{s.label}</span>
                    <ChevronRight
                      className="w-3.5 h-3.5"
                      style={{ color: active ? '#B45309' : '#CFC5BB', transform: active ? 'translateX(1px)' : 'none' }}
                    />
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Content ── */}
        <div className="flex-1 min-w-0">

          {activeSection === 'cuenta'   && <MiCuenta />}
          {activeSection === 'sistema'  && <Sistema />}
          {activeSection === 'bitacora' && <Bitacora />}

          {esLocal && (
            <div role="note" className="flex items-start gap-3 rounded-2xl px-4 py-3.5 mb-4" style={{ background: 'rgba(29,90,158,.06)', border: '1px solid rgba(29,90,158,.22)' }}>
              <FlaskConical className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#1D5A9E' }} />
              <div>
                <p className="text-sm font-bold" style={{ color: '#1D5A9E' }}>Vista previa: esta sección todavía no se guarda</p>
                <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>
                  La base no tiene tablas para estos ajustes, así que lo que cambies aquí no llega a las cajas.
                </p>
              </div>
            </div>
          )}

          {/* EMPRESA */}
          {activeSection === 'empresa' && (
            <div className="card p-6 animate-fade-in-up">
              <div className="card-header">
                <div>
                  <p className="section-title">Datos de la empresa</p>
                  <p className="section-sub">Información fiscal y de contacto</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-6 mb-6">
                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const url = URL.createObjectURL(file)
                        setLogoSrc(url)
                        toast.success('Logo actualizado', file.name)
                      }
                    }}
                  />
                  <div
                    className="w-24 h-24 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden flex-shrink-0"
                    style={{ background: logoSrc ? 'transparent' : '#FFF1E5', border: '2px dashed #FFE0C7' }}
                    onClick={() => logoInputRef.current?.click()}
                    onMouseEnter={e => { if (!logoSrc) { e.currentTarget.style.borderColor='#B45309'; e.currentTarget.style.background='#F2C7A1' } }}
                    onMouseLeave={e => { if (!logoSrc) { e.currentTarget.style.borderColor='#FFE0C7'; e.currentTarget.style.background='#FFF1E5' } }}
                  >
                    {logoSrc
                      ? <img src={logoSrc} alt="Logo" className="w-full h-full object-contain" />
                      : <>
                          <Upload className="w-6 h-6 mb-1" style={{ color: '#B45309' }} />
                          <span className="text-xs font-semibold" style={{ color: '#B45309' }}>Subir logo</span>
                        </>
                    }
                  </div>
                  {logoSrc && (
                    <button
                      onClick={() => { setLogoSrc(null); if (logoInputRef.current) logoInputRef.current.value = '' }}
                      className="text-xs font-semibold flex items-center gap-1 px-2 py-0.5 rounded-lg transition-colors"
                      style={{ color: '#B42318', background: 'rgba(180,35,24,.1)' }}
                    >
                      <X className="w-3 h-3" /> Quitar
                    </button>
                  )}
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Nombre de la empresa">
                    <input type="text" defaultValue="Cremerías El Rancho" className="input-field" />
                  </FormField>
                  <FormField label="RFC">
                    <input type="text" defaultValue="XAXX010101000" className="input-field" />
                  </FormField>
                  <FormField label="Dirección fiscal" className="sm:col-span-2">
                    <input type="text" defaultValue="Calle Morelos 145, Centro" className="input-field" />
                  </FormField>
                  <FormField label="Teléfono">
                    <input type="tel" defaultValue="442-100-2000" className="input-field" />
                  </FormField>
                  <FormField label="Correo">
                    <input type="email" defaultValue="admin@cremeria.mx" className="input-field" />
                  </FormField>
                  <FormField label="Sitio web">
                    <input type="url" defaultValue="www.cremeria.mx" className="input-field" />
                  </FormField>
                </div>
              </div>
              <div className="flex justify-end">
                <button style={btnLocalStyle} onClick={handleGuardar}>
                  <Save className="w-4 h-4" /> Guardar cambios
                </button>
              </div>
            </div>
          )}

          {/* IMPUESTOS */}
          {activeSection === 'impuestos' && (
            <div className="card p-6 animate-fade-in-up">
              <div className="card-header">
                <div>
                  <p className="section-title">Impuestos y política de precios</p>
                  <p className="section-sub">Parámetros aplicados a todas las ventas</p>
                </div>
              </div>
              <div className="space-y-5 max-w-md">
                <FormField label="IVA aplicado">
                  <Segmentado
                    opciones={['0', '8', '16'].map(v => ({ valor: v, texto: `${v}%` }))}
                    value={iva}
                    onChange={setIva}
                    etiqueta="IVA aplicado"
                    className="segmentado-ancho"
                  />
                </FormField>
                <FormField label="Descuento máximo (%)">
                  <input
                    type="number" value={descMax}
                    onChange={e => setDescMax(e.target.value)}
                    min="0" max="100" className="input-field"
                  />
                  <p className="text-xs mt-1.5 font-medium" style={{ color: '#59636F' }}>
                    Los cajeros no podrán superar este porcentaje sin autorización
                  </p>
                </FormField>
                <SettingRow
                  label="Precio con IVA incluido"
                  sub="Mostrar precios al público con IVA ya incluido"
                  on={preciosConIva}
                  onChange={() => setPreciosConIva(v => !v)}
                />
                <SettingRow
                  label="Requerir autorización para descuentos"
                  sub="Cajeros necesitan aprobación del administrador"
                  on={reqAutorizacion}
                  onChange={() => setReqAutorizacion(v => !v)}
                />
              </div>
              <div className="flex justify-end mt-6">
                <button style={btnLocalStyle} onClick={handleGuardar}><Save className="w-4 h-4" /> Guardar cambios</button>
              </div>
            </div>
          )}

          {/* PAGOS */}
          {activeSection === 'pagos' && (
            <div className="card p-6 animate-fade-in-up">
              <div className="card-header">
                <div>
                  <p className="section-title">Métodos de pago aceptados</p>
                  <p className="section-sub">{enabledPayments.length} de {payMethods.length} habilitados</p>
                </div>
              </div>
              <div className="space-y-2.5">
                {payMethods.map(m => {
                  const on = enabledPayments.includes(m)
                  return (
                    <div
                      key={m}
                      onClick={() => togglePayment(m)}
                      className="flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all"
                      style={{
                        background:   on ? '#FFF1E5' : '#F6F2EE',
                        borderColor:  on ? '#F2C7A1' : '#E6DED6',
                        opacity:      on ? 1 : 0.65,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center"
                          style={{ background: on ? 'rgba(180,83,9,.15)' : '#F6F2EE' }}
                        >
                          <CreditCard className="w-4 h-4" style={{ color: on ? '#B45309' : '#59636F' }} />
                        </div>
                        <span className="text-sm font-semibold" style={{ color: on ? '#20242A' : '#59636F' }}>{m}</span>
                      </div>
                      <Toggle on={on} onChange={() => togglePayment(m)} etiqueta={m} />
                    </div>
                  )
                })}
              </div>
              <div className="flex justify-end mt-6">
                <button style={btnLocalStyle} onClick={handleGuardar}><Save className="w-4 h-4" /> Guardar cambios</button>
              </div>
            </div>
          )}

          {/* TICKETS */}
          {activeSection === 'tickets' && (
            <div className="card p-6 animate-fade-in-up">
              <div className="card-header">
                <div>
                  <p className="section-title">Configuración de tickets e impresión</p>
                  <p className="section-sub">Personalización del comprobante de venta</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <FormField label="Encabezado del ticket">
                    <input type="text" value={ticketNombre} onChange={e => setTicketNombre(e.target.value)} className="input-field" />
                  </FormField>
                  <FormField label="Mensaje de pie">
                    <input type="text" value={ticketMensaje} onChange={e => setTicketMensaje(e.target.value)} className="input-field" />
                  </FormField>
                  <FormField label="Teléfono en ticket">
                    <input type="tel" value={ticketTel} onChange={e => setTicketTel(e.target.value)} className="input-field" />
                  </FormField>
                  <FormField label="Dirección en ticket">
                    <input type="text" value={ticketDir} onChange={e => setTicketDir(e.target.value)} className="input-field" />
                  </FormField>
                  <div className="space-y-2.5">
                    {[
                      { label: 'Mostrar logotipo',          key: 'logo'  },
                      { label: 'Mostrar RFC',                key: 'rfc'   },
                      { label: 'Imprimir copia del cliente', key: 'copia' },
                    ].map(({ label, key }) => (
                      <SettingRow
                        key={key}
                        label={label}
                        on={ticketOpts[key]}
                        onChange={() => setTicketOpts(o => ({ ...o, [key]: !o[key] }))}
                      />
                    ))}
                  </div>
                </div>

                {/* Ticket preview */}
                <div
                  className="rounded-2xl p-4"
                  style={{ background: '#F6F2EE', border: '1.5px dashed #CFC5BB' }}
                >
                  <p className="text-[13px] font-semibold text-center mb-3" style={{ color: '#59636F' }}>
                    Vista previa
                  </p>
                  <div className="bg-white rounded-xl p-4 font-mono text-xs" style={{ color: '#20242A', border: '1px solid #E6DED6', boxShadow: '0 1px 4px rgba(32,36,42,.06)' }}>
                    <p className="text-center font-bold text-sm mb-0.5">{ticketNombre || 'Nombre de empresa'}</p>
                    <p className="text-center text-[10px]" style={{ color: '#59636F' }}>{ticketDir || 'Dirección'}</p>
                    <p className="text-center text-[10px]" style={{ color: '#59636F' }}>Tel: {ticketTel || '—'}</p>
                    {ticketOpts.rfc && <p className="text-center text-[10px]" style={{ color: '#59636F' }}>RFC: {ticketRfc || '—'}</p>}
                    <div className="my-2 border-t border-dashed" style={{ borderColor: '#E6DED6' }} />
                    <p>Venta: V-00522</p>
                    <p>Fecha: 29/07/2026 09:45</p>
                    <p>Cajero: María López</p>
                    <p>Caja: Caja 1 - Centro</p>
                    <div className="my-2 border-t border-dashed" style={{ borderColor: '#E6DED6' }} />
                    <p>Queso Oaxaca 500g x2 &nbsp;$90.00</p>
                    <p>Crema Ácida 1L x1 &nbsp;&nbsp;&nbsp;&nbsp;$38.00</p>
                    <div className="my-2 border-t border-dashed" style={{ borderColor: '#E6DED6' }} />
                    <p className="font-bold" style={{ color: '#B45309' }}>TOTAL: $128.00</p>
                    <p className="text-[10px]" style={{ color: '#59636F' }}>IVA incluido (16%): $17.66</p>
                    <div className="my-2 border-t border-dashed" style={{ borderColor: '#E6DED6' }} />
                    <p className="text-center font-medium" style={{ color: '#B45309' }}>{ticketMensaje || 'Mensaje de pie'}</p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end mt-6">
                <button style={btnLocalStyle} onClick={handleGuardar}><Save className="w-4 h-4" /> Guardar configuración</button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
