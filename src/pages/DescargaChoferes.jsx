import { useEffect, useState } from 'react'
import { Download, Smartphone, Upload, Copy, ExternalLink, ShieldCheck } from 'lucide-react'
import QRCode from 'qrcode'
import PageHeader from '../components/PageHeader'
import AvisoError from '../components/AvisoError'
import FormField from '../components/FormField'
import { SkeletonTableRows } from '../components/Skeleton'
import { useConsulta } from '../hooks/useConsulta'
import { obtenerAppChoferes, publicarAppChoferes } from '../api/descargas'
import { fechaHora } from '../utils/fmt'
import toast from '../utils/toast'

/* Descarga de la app de los choferes (Android).
   - /descargas: página pública, sin iniciar sesión. Es la que se comparte con los choferes (enlace o QR).
   - Descarga choferes (menú del administrador): lo mismo, más publicar una versión nueva. */

export const RUTA_PUBLICA = '/descargas'
const enlacePublico = () => `${window.location.origin}${RUTA_PUBLICA}`
// En la computadora (localhost) la dirección de la página no sirve en un teléfono:
// ahí el QR y el enlace llevan directo al APK, que está en internet.
const esLocal = () => /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(window.location.hostname)
const enlaceParaTelefono = (app) => (esLocal() && app?.url && app.url !== '#' ? app.url : enlacePublico())
const megas = (bytes) => (bytes ? `${(bytes / 1_000_000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} MB` : null)

const PASOS = [
  'Abre esta página en el teléfono del camión (escanea el código QR con la cámara).',
  'Toca «Descargar la app». Si Android pregunta, permite instalar apps de esta fuente (Chrome → Instalar apps desconocidas).',
  'Abre el archivo descargado y toca «Instalar».',
  'Entra con la cuenta del camión que te dio el administrador. Después cada quien entra con su nombre y su PIN.',
]

function CodigoQR({ texto, tamano = 168 }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let vigente = true
    QRCode.toString(texto, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#263442', light: '#FFFFFF' } })
      .then(s => { if (vigente) setSvg(s) })
      .catch(() => {})
    return () => { vigente = false }
  }, [texto])
  return (
    <div role="img" aria-label={`Código QR para abrir ${texto}`} style={{ width: tamano, height: tamano }}
      dangerouslySetInnerHTML={{ __html: svg }} />
  )
}

function TarjetaApp({ consulta, Titulo = 'h2' }) {
  const { datos: app, cargando, error, recargar } = consulta
  return (
    <div className="card p-6 space-y-5" data-recorrido="app-chofer">
      <div className="flex flex-col sm:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex items-center gap-3">
            <Smartphone className="w-6 h-6 flex-shrink-0" style={{ color: '#C2410C' }} aria-hidden="true" />
            <div>
              <Titulo className="font-bold text-lg" style={{ color: '#263442' }}>App de ruta para choferes</Titulo>
              <p className="text-xs" style={{ color: '#627080' }}>Android · vende sin internet y sube todo al regresar la señal</p>
            </div>
          </div>
          <AvisoError error={error} onReintentar={recargar} />
          {cargando ? <SkeletonTableRows rows={2} /> : app ? (
            <>
              <p className="text-sm" style={{ color: '#263442' }}>
                Versión <strong>{app.version}</strong>
                <span style={{ color: '#627080' }}>{[megas(app.tamano_bytes), app.publicada_en && `publicada ${fechaHora(app.publicada_en)}`].filter(Boolean).map(t => ` · ${t}`).join('')}</span>
              </p>
              {app.notas && <p className="text-sm" style={{ color: '#627080' }}>{app.notas}</p>}
              <a href={app.url} download={app.archivo} className="btn-primary inline-flex" style={{ minHeight: 48, fontSize: '1rem' }}>
                <Download className="w-5 h-5" /> Descargar la app
              </a>
            </>
          ) : !error && (
            <p className="text-sm" style={{ color: '#627080' }}>Todavía no hay una versión publicada. Pídesela al administrador.</p>
          )}
        </div>
        <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
          <CodigoQR texto={enlaceParaTelefono(app)} />
          <span className="text-xs" style={{ color: '#627080' }}>{esLocal() && app ? 'Escanéalo: descarga la app directo' : 'Escanéalo con el teléfono'}</span>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #E8EBEF' }} className="pt-4">
        <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: '#627080' }}>Cómo instalarla</p>
        <ol className="space-y-1.5 list-decimal pl-5">
          {PASOS.map(p => <li key={p} className="text-sm" style={{ color: '#263442' }}>{p}</li>)}
        </ol>
      </div>
    </div>
  )
}

/* ── Página pública (sin sesión) ── */
export function DescargaPublica() {
  const consulta = useConsulta(obtenerAppChoferes)
  useEffect(() => { document.title = 'Descargar app de choferes · Cremerías' }, [])
  return (
    <main className="min-h-screen p-4 sm:p-8" style={{ background: '#F2F3F5' }}>
      <div className="max-w-2xl mx-auto space-y-4">
        <p className="text-sm font-semibold" style={{ color: '#627080' }}>Cremerías · Descarga para choferes</p>
        <TarjetaApp consulta={consulta} Titulo="h1" />
      </div>
    </main>
  )
}

/* ── Publicar una versión (solo administrador) ── */
function Publicar({ actual, onPublicada }) {
  const [archivo, setArchivo] = useState(null)
  const [version, setVersion] = useState('')
  const [notas, setNotas] = useState('')
  const [error, setError] = useState('')
  const [subiendo, setSubiendo] = useState(false)

  const publicar = async () => {
    setError('')
    setSubiendo(true)
    try {
      await publicarAppChoferes({ archivo, version, notas })
      toast.success('Versión publicada', `La ${version.trim()} ya se puede descargar`)
      setArchivo(null); setVersion(''); setNotas('')
      onPublicada()
    } catch (e) {
      setError(e.message)
    } finally {
      setSubiendo(false)
    }
  }

  return (
    <div className="card p-6 space-y-4" data-recorrido="publicar">
      <div className="flex items-center gap-2">
        <Upload className="w-4 h-4" style={{ color: '#627080' }} aria-hidden="true" />
        <h3 className="font-semibold" style={{ color: '#263442' }}>Publicar una versión nueva</h3>
      </div>
      <p className="text-xs" style={{ color: '#627080' }}>
        Sube el APK que compiló Luis. Reemplaza a la versión vigente{actual ? ` (${actual.version})` : ''} en la página de descarga; los teléfonos que ya la tienen se actualizan instalando la nueva encima.
      </p>
      <FormField label="Archivo de la app (.apk)" required>
        <input type="file" accept=".apk,application/vnd.android.package-archive" className="input-field"
          onChange={e => { setArchivo(e.target.files?.[0] ?? null); setError('') }} />
      </FormField>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormField label="Versión" required>
          <input className="input-field" placeholder="1.4.0" inputMode="decimal" autoCorrect="off" spellCheck={false} value={version} onChange={e => { setVersion(e.target.value.replace(/[^\d.]/g, '')); setError('') }} />
        </FormField>
        <FormField label="Qué cambió" className="sm:col-span-2">
          <input className="input-field" placeholder="Chequeo del vehículo al salir" value={notas} onChange={e => setNotas(e.target.value)} />
        </FormField>
      </div>
      {error && <p className="text-sm font-semibold" role="alert" style={{ color: '#8A4A42' }}>{error}</p>}
      <div className="flex justify-end">
        <button className="btn-primary" onClick={publicar} disabled={subiendo || !archivo || !version}>
          <Upload className="w-4 h-4" /> {subiendo ? 'Subiendo…' : 'Publicar'}
        </button>
      </div>
    </div>
  )
}

/* ── Apartado del menú del administrador ── */
export default function DescargaChoferes() {
  const consulta = useConsulta(obtenerAppChoferes)
  const enlace = enlaceParaTelefono(consulta.datos)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace)
      toast.success('Enlace copiado', 'Mándaselo a los choferes por WhatsApp')
    } catch {
      toast.error('No se pudo copiar', enlace)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Descarga choferes" />
      <div className="card p-4 flex flex-wrap items-center gap-3" data-recorrido="enlace-publico">
        <ShieldCheck className="w-4 h-4 flex-shrink-0" style={{ color: '#627080' }} aria-hidden="true" />
        <span className="text-sm flex-1 min-w-0" style={{ color: '#627080' }}>
          {esLocal()
            ? <>Estás en la copia de esta computadora: el enlace lleva directo al APK. Para los choferes usa la página publicada (tu panel en internet + <strong>/descargas</strong>).</>
            : <>Página para los choferes, sin iniciar sesión: <strong style={{ color: '#263442', wordBreak: 'break-all' }}>{enlace}</strong></>}
        </span>
        <button className="action-btn" onClick={copiar} title="Copiar enlace" aria-label="Copiar enlace"><Copy className="w-4 h-4" /></button>
        <a className="action-btn" href={RUTA_PUBLICA} target="_blank" rel="noreferrer" title="Abrir la página" aria-label="Abrir la página pública"><ExternalLink className="w-4 h-4" /></a>
      </div>
      <TarjetaApp consulta={consulta} />
      <Publicar actual={consulta.datos} onPublicada={consulta.recargar} />
    </div>
  )
}
