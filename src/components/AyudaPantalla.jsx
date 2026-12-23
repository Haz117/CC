import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { HelpCircle, ArrowRight, BookOpen } from 'lucide-react'
import Modal from './Modal'
import { AYUDA, TUTORIALES } from '../lib/guia'
import { tituloDe } from '../lib/navegacion'

const SECCION = { 'primeros-pasos': 'Primeros pasos', 'tu-dia': 'Tu día con el panel' }

// Botón «¿Cómo se usa?» del encabezado: consejos de la pantalla y sus tutoriales, sin salir de ella.
// Solo aparece en las pantallas que tienen ayuda en lib/guia.js (AYUDA).
export default function AyudaPantalla() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [abierta, setAbierta] = useState(false)
  const ayuda = AYUDA[pathname]
  if (!ayuda) return null

  const tutoriales = (ayuda.tutoriales ?? []).map(id => TUTORIALES.find(t => t.id === id)).filter(Boolean)
  const ir = (destino) => { setAbierta(false); navigate(`/guia#${destino}`) }

  return (
    <>
      <button type="button" className="btn-secondary" onClick={() => setAbierta(true)} aria-haspopup="dialog">
        <HelpCircle className="w-4 h-4" aria-hidden="true" /> ¿Cómo se usa?
      </button>
      {abierta && (
        <Modal title={`Cómo se usa: ${tituloDe(pathname)}`} onClose={() => setAbierta(false)} maxWidth="lg">
          <div className="p-6 space-y-5">
            <ul className="space-y-2.5">
              {ayuda.puntos.map(p => (
                <li key={p} className="flex gap-2.5 text-sm" style={{ color: '#263442' }}>
                  <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#C2410C' }} />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            {(tutoriales.length > 0 || ayuda.seccion) && (
              <div>
                <p className="text-xs font-semibold mb-2" style={{ color: '#627080' }}>Paso a paso en la Guía</p>
                <div className="flex flex-col gap-1.5">
                  {tutoriales.map(t => (
                    <button key={t.id} type="button" onClick={() => ir(t.id)}
                      className="flex items-center gap-2 text-sm font-semibold text-left py-1.5" style={{ color: '#C2410C' }}>
                      <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> {t.titulo}
                    </button>
                  ))}
                  {ayuda.seccion && (
                    <button type="button" onClick={() => ir(ayuda.seccion)}
                      className="flex items-center gap-2 text-sm font-semibold text-left py-1.5" style={{ color: '#C2410C' }}>
                      <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> {SECCION[ayuda.seccion] ?? 'Ver en la Guía'}
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className="flex justify-end pt-1">
              <button type="button" className="btn-secondary" onClick={() => { setAbierta(false); navigate('/guia') }}>
                <BookOpen className="w-4 h-4" aria-hidden="true" /> Abrir la guía completa
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
