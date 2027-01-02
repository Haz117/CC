import { tranquilo } from '../lib/movimiento'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Check, ChevronDown, ArrowRight, Warehouse, Smartphone, LayoutDashboard, Sun, Clock, Moon, CalendarDays,
  ListChecks, GraduationCap, Map as MapIcon, BookA, RotateCcw, CirclePlay,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import TituloTarjeta from '../components/TituloTarjeta'
import Ilustracion from '../components/Ilustracion'
import TutorialAnimado from '../components/TutorialAnimado'
import { reiniciarRecorridos } from '../lib/recorridos'
import { useAvanceGuia, irAPaso } from '../hooks/useAvanceGuia'
import { RUTINA, TUTORIALES, PANTALLAS_GUIA, GLOSARIO, VIDEO } from '../lib/guia'
import { PAGINAS } from '../lib/navegacion'

const TEXTO = '#20242A'
const SUAVE = '#59636F'
const MARCA = '#B45309'
const VERDE = '#146C34'

const SECCIONES = [
  { id: 'como-funciona', texto: 'Cómo funciona' },
  { id: 'primeros-pasos', texto: 'Primeros pasos' },
  { id: 'tu-dia', texto: 'Tu día' },
  { id: 'tutoriales', texto: 'Tutoriales' },
  { id: 'pantallas', texto: 'Pantallas' },
  { id: 'glosario', texto: 'Glosario' },
]

// Ir a una sección sin cambiar la dirección (al cambiarla, el Layout vuelve a montar la pantalla y
// se pierde el desplazamiento). El foco pasa a la sección para que el teclado siga desde ahí.
function irASeccion(id) {
  const el = document.getElementById(id)
  if (!el) return
  if (el.tagName === 'DETAILS') el.open = true   // un tutorial: se abre
  const suave = !tranquilo()
  el.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' })
  el.focus({ preventScroll: true })
}

/* ── Cómo funciona: las tres piezas ── */
const PIEZAS = [
  { icon: Warehouse, titulo: '1. El almacén carga', texto: 'En la caja de escritorio del almacén se escanea lo que sube a cada camión (o se surte a cada tienda). Ese es el inventario de la ruta.' },
  { icon: Smartphone, titulo: '2. El chofer vende', texto: 'Con la app del teléfono: chequeo del vehículo, ventas, merma y cierre. Funciona sin internet y sube todo al volver la señal.' },
  { icon: LayoutDashboard, titulo: '3. Tú controlas', texto: 'Aquí, en la web: ves tiendas y camiones en vivo, configuras rutas, vehículos y accesos, y revisas el efectivo y los reportes.' },
]

function ComoFunciona() {
  const navigate = useNavigate()
  const [video, setVideo] = useState(false)
  const [falla, setFalla] = useState(false)
  // Borra los recorridos ya vistos y lleva al panel, donde arranca el primero
  const repetirRecorridos = () => { reiniciarRecorridos(); navigate('/dashboard') }
  return (
    <section id="como-funciona" tabIndex={-1} className="outline-none card p-6 scroll-mt-24">
      <TituloTarjeta icon={LayoutDashboard} titulo="Cómo funciona el sistema" />
      <Ilustracion escena="flujo" className="max-w-2xl mx-auto mb-5" />
      <button type="button" onClick={repetirRecorridos} className="ayuda-recorrido max-w-2xl mx-auto mb-5">
        <RotateCcw className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
        <span className="flex-1 text-left">
          <strong className="block text-sm">Volver a ver los recorridos guiados</strong>
          <span className="block text-xs">Empieza en Inicio. En las demás pantallas está en el botón «Ayuda»</span>
        </span>
      </button>
      {/* Se baja solo si lo piden: no gasta los datos de quien entra a leer */}
      <button type="button" onClick={() => { setVideo(!video); setFalla(false) }} aria-expanded={video} className="ayuda-recorrido max-w-2xl mx-auto mb-5">
        <CirclePlay className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
        <span className="flex-1 text-left">
          <strong className="block text-sm">{video ? 'Cerrar el video' : 'Verlo en video'}</strong>
          <span className="block text-xs">{VIDEO.titulo} · {VIDEO.dura} minutos</span>
        </span>
      </button>
      {video && (falla
        ? <p role="alert" className="text-sm text-center mb-5" style={{ color: SUAVE }}>No se pudo abrir el video. Revisa tu internet y vuelve a intentarlo.</p>
        : <video src={VIDEO.archivo} controls autoPlay playsInline onError={() => setFalla(true)} onLoadedData={e => e.currentTarget.scrollIntoView({ block: 'center' })} aria-label={VIDEO.titulo}
            className="block mx-auto mb-5 rounded-xl max-w-full" style={{ maxHeight: '65dvh', aspectRatio: '640 / 1420', background: '#1F2328' }} />)}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PIEZAS.map(({ icon: Icon, titulo, texto }) => (
          <div key={titulo} className="rounded-xl p-4" style={{ background: '#FBF8F5' }}>
            <Icon className="w-5 h-5 mb-2" style={{ color: MARCA }} aria-hidden="true" />
            <p className="font-semibold text-sm mb-1" style={{ color: TEXTO }}>{titulo}</p>
            <p className="text-sm" style={{ color: SUAVE }}>{texto}</p>
          </div>
        ))}
      </div>
      <p className="text-xs mt-4" style={{ color: SUAVE }}>
        La web es para consultar y controlar: aquí no se vende. Las ventas se hacen en las cajas de las tiendas y en la app de los camiones.
      </p>
    </section>
  )
}

/* ── Primeros pasos ── */
function Paso({ paso, numero, abierto, onAbrir, onAlternar }) {
  const navigate = useNavigate()
  return (
    <li style={{ borderTop: '1px solid #E6DED6' }}>
      <button type="button" onClick={onAbrir} aria-expanded={abierto}
        className="w-full flex items-center gap-3 py-3.5 text-left">
        <span className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
          style={paso.listo ? { background: 'rgba(21,128,61,.12)', color: VERDE } : { background: '#EEF0F3', color: '#475263' }}>
          {paso.listo ? <Check className="w-4 h-4" aria-label="Hecho" /> : numero}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold" style={{ color: paso.listo ? SUAVE : TEXTO, textDecoration: paso.listo ? 'line-through' : 'none' }}>{paso.titulo}</span>
          {!abierto && <span className="block text-xs truncate" style={{ color: SUAVE }}>{paso.porque}</span>}
        </span>
        <ChevronDown className="w-4 h-4 flex-shrink-0 transition-transform" style={{ color: SUAVE, transform: abierto ? 'rotate(180deg)' : 'none' }} aria-hidden="true" />
      </button>
      {abierto && (
        <div className="pb-4 pl-10 grid grid-cols-1 md:grid-cols-[1fr_15rem] gap-4 items-start">
          <div className="space-y-3 min-w-0">
          <p className="text-sm" style={{ color: SUAVE }}>{paso.porque}</p>
          <ol className="list-decimal pl-5 space-y-1.5">
            {paso.como.map(t => <li key={t} className="text-sm" style={{ color: TEXTO }}>{t}</li>)}
          </ol>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {paso.ir && (
              <button type="button" className="btn-primary" onClick={() => irAPaso(navigate, paso.ir)}>
                {paso.ir.texto} <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {paso.automatico ? (
              <span className="text-xs" style={{ color: SUAVE }}>
                {paso.listo ? 'Listo: ya está en el sistema.' : 'Se marca solo cuando esté hecho.'}
              </span>
            ) : (
              <button type="button" className="btn-secondary" onClick={onAlternar}>
                {paso.listo ? <><RotateCcw className="w-4 h-4" /> Desmarcar</> : <><Check className="w-4 h-4" /> Ya lo hice</>}
              </button>
            )}
          </div>
          </div>
          <Ilustracion escena={paso.escena} className="w-full max-w-[15rem] order-first md:order-none" />
        </div>
      )}
    </li>
  )
}

function PrimerosPasos() {
  const { pasos, listos, total, completo, siguiente, cargando, alternar } = useAvanceGuia()
  const [abierto, setAbierto] = useState(null)
  const actual = abierto ?? siguiente?.id ?? null
  const pct = Math.round((listos / total) * 100)

  return (
    <section id="primeros-pasos" tabIndex={-1} className="outline-none card p-6 scroll-mt-24">
      <TituloTarjeta icon={ListChecks} titulo="Primeros pasos: poner a andar las rutas">
        {cargando ? 'Revisando…' : `${listos} de ${total} listos`}
      </TituloTarjeta>
      <div className="h-2 rounded-full overflow-hidden mb-2" style={{ background: '#EEF0F3' }}
        role="progressbar" aria-valuenow={listos} aria-valuemin={0} aria-valuemax={total} aria-label="Avance de los primeros pasos">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: completo ? VERDE : MARCA }} />
      </div>
      <p className="text-sm mb-3" style={{ color: completo ? VERDE : SUAVE }}>
        {completo
          ? '¡Todo listo! Las rutas ya pueden trabajar. Revisa «Tu día» para la operación diaria.'
          : `Sigue: ${siguiente?.titulo}. Hazlos en orden; los que se pueden revisar en el sistema se marcan solos.`}
      </p>
      <ol>
        {pasos.map((p, i) => (
          <Paso key={p.id} paso={p} numero={i + 1} abierto={actual === p.id}
            onAbrir={() => setAbierto(actual === p.id ? '' : p.id)} onAlternar={() => alternar(p.id)} />
        ))}
      </ol>
    </section>
  )
}

/* ── Tu día ── */
const ICONO_MOMENTO = [Sun, Clock, Moon, CalendarDays]

function TuDia() {
  return (
    <section id="tu-dia" tabIndex={-1} className="outline-none scroll-mt-24">
      <TituloTarjeta icon={Clock} titulo="Tu día con el panel" className="mb-3" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {RUTINA.map((r, i) => {
          const Icon = ICONO_MOMENTO[i]
          return (
            <div key={r.momento} className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Icon className="w-4 h-4" style={{ color: MARCA }} aria-hidden="true" />
                <h3 className="font-semibold text-sm" style={{ color: TEXTO }}>{r.momento}</h3>
              </div>
              <ul className="space-y-2">
                {r.tareas.map(t => (
                  <li key={t} className="text-sm flex gap-2" style={{ color: TEXTO }}>
                    <span aria-hidden="true" style={{ color: SUAVE }}>•</span><span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/* ── Tutoriales ── */
function Tutoriales() {
  return (
    <section id="tutoriales" tabIndex={-1} className="outline-none card p-6 scroll-mt-24">
      <TituloTarjeta icon={GraduationCap} titulo="Tutoriales">{TUTORIALES.length} situaciones comunes</TituloTarjeta>
      <div>
        {TUTORIALES.map(t => (
          <details key={t.id} id={t.id} className="group scroll-mt-24" style={{ borderTop: '1px solid #E6DED6' }}>
            <summary className="flex items-center gap-3 py-3.5 cursor-pointer list-none text-sm font-semibold" style={{ color: TEXTO }}>
              <span className="flex-1">{t.titulo}</span>
              <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" style={{ color: SUAVE }} aria-hidden="true" />
            </summary>
            <div className="pb-5 max-w-xl"><TutorialAnimado tutorial={t} /></div>
          </details>
        ))}
      </div>
    </section>
  )
}

/* ── Pantallas ── */
function Pantallas() {
  const paginas = Object.fromEntries(PAGINAS.map(p => [p.path, p]))
  return (
    <section id="pantallas" tabIndex={-1} className="outline-none card p-6 scroll-mt-24">
      <TituloTarjeta icon={MapIcon} titulo="Qué hay en cada pantalla" />
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
        {PANTALLAS_GUIA.filter(p => paginas[p.path]).map(p => {
          const { icon: Icon, label } = paginas[p.path]
          return (
            <li key={p.path} style={{ borderTop: '1px solid #E6DED6' }}>
              <Link to={p.path} className="flex items-start gap-3 py-3 group">
                <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: SUAVE }} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold group-hover:underline" style={{ color: TEXTO }}>{label}</span>
                  <span className="block text-sm" style={{ color: SUAVE }}>{p.texto}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ── Glosario ── */
function Glosario() {
  return (
    <section id="glosario" tabIndex={-1} className="outline-none card p-6 scroll-mt-24">
      <TituloTarjeta icon={BookA} titulo="Palabras que vas a ver" />
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
        {GLOSARIO.map(([palabra, significado]) => (
          <div key={palabra} className="py-3" style={{ borderTop: '1px solid #E6DED6' }}>
            <dt className="text-sm font-semibold" style={{ color: TEXTO }}>{palabra}</dt>
            <dd className="text-sm" style={{ color: SUAVE }}>{significado}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function Guia() {
  // Llegar con /guia#seccion (p. ej. desde el aviso de primeros pasos): esperar a que se pinte y bajar.
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => irASeccion(hash.slice(1)), 350)
    return () => clearTimeout(t)
  }, [hash])

  return (
    <div className="space-y-6">
      <PageHeader title="Guía del administrador" subtitle="Qué hacer, en qué orden y dónde" />
      <nav aria-label="Secciones de la guía" className="flex flex-wrap gap-2">
        {SECCIONES.map(s => (
          <a key={s.id} href={`#${s.id}`} onClick={e => { e.preventDefault(); irASeccion(s.id) }} className="text-sm font-semibold px-3 py-1.5 rounded-lg"
            style={{ background: '#FFFFFF', color: TEXTO, border: '1px solid #E6DED6' }}>{s.texto}</a>
        ))}
      </nav>
      <ComoFunciona />
      <PrimerosPasos />
      <TuDia />
      <Tutoriales />
      <Pantallas />
      <Glosario />
    </div>
  )
}
