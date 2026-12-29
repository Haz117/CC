import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, ChevronLeft, BookOpen, Footprints } from 'lucide-react'
import Modal from './Modal'
import { enVentana } from '../lib/atras'
import TutorialAnimado from './TutorialAnimado'
import { AYUDA, TUTORIALES } from '../lib/guia'
import { RECORRIDOS, pedirRecorrido } from '../lib/recorridos'
import { tituloDe } from '../lib/navegacion'

// Botón «¿Cómo se usa?» del encabezado: el recorrido guiado de la pantalla, sus consejos y sus tutoriales
// animados, sin salir de ella. Solo aparece en las pantallas con ayuda en lib/guia.js (AYUDA).
export default function AyudaPantalla() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [abierta, setAbierta] = useState(false)
  const [tutorial, setTutorial] = useState(null)
  const ayuda = AYUDA[pathname]
  if (!ayuda) return null

  const tutoriales = (ayuda.tutoriales ?? []).map(id => TUTORIALES.find(t => t.id === id)).filter(Boolean)
  const cerrar = () => { setAbierta(false); setTutorial(null) }
  const recorrido = () => { cerrar(); setTimeout(pedirRecorrido, 50) } // después de que el modal regrese el foco

  return (
    <>
      <button type="button" className="btn-secondary no-imprimir" data-recorrido="ayuda" onClick={() => setAbierta(true)} aria-haspopup="dialog" title="Explica para qué sirve esta pantalla y cómo se usa">
        <BookOpen className="w-4 h-4" aria-hidden="true" />
        <span className="solo-ancho">¿Cómo se usa?</span><span className="solo-movil">Ayuda</span>
      </button>
      {abierta && (
        <Modal title={tutorial ? tutorial.titulo : `Cómo se usa: ${tituloDe(pathname)}`} onClose={cerrar} maxWidth="lg">
          <div className="p-5 sm:p-6 space-y-5">
            {tutorial ? (
              <>
                <TutorialAnimado tutorial={tutorial} />
                <button type="button" onClick={() => setTutorial(null)}
                  className="flex items-center gap-1.5 text-sm font-semibold py-2" style={{ color: '#B45309' }}>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Volver a la ayuda
                </button>
              </>
            ) : (
              <>
                {RECORRIDOS[pathname] && (
                  <button type="button" onClick={recorrido} className="ayuda-recorrido">
                    <Footprints className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-left">
                      <strong className="block text-sm">Recorrido guiado</strong>
                      <span className="block text-xs opacity-80">Te señalamos en la pantalla qué es cada cosa</span>
                    </span>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  </button>
                )}
                <ul className="space-y-2.5">
                  {ayuda.puntos.map(p => (
                    <li key={p} className="flex gap-2.5 text-sm" style={{ color: '#20242A' }}>
                      <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#B45309' }} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                {tutoriales.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold mb-1" style={{ color: '#59636F' }}>Tutoriales paso a paso</p>
                    <div className="flex flex-col">
                      {tutoriales.map(t => (
                        <button key={t.id} type="button" onClick={() => setTutorial(t)}
                          className="flex items-center gap-2 text-sm font-semibold text-left py-2.5 min-h-[44px]" style={{ color: '#B45309' }}>
                          <span className="flex-1">{t.titulo}</span>
                          <ChevronRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex justify-end pt-1">
                  <button type="button" className="btn-secondary" onClick={() => { cerrar(); navigate('/guia', { replace: enVentana() }) }}>
                    <BookOpen className="w-4 h-4" aria-hidden="true" /> Abrir la guía completa
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
