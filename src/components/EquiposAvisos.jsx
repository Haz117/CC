import { useState } from 'react'
import { Smartphone, Monitor, AlertTriangle } from 'lucide-react'
import Modal from './Modal'
import { useConsulta } from '../hooks/useConsulta'
import { listarEquiposPush, quitarEquipoPush } from '../api/push'
import { fecha, fechaHora } from '../utils/fmt'

const esTelefono = (nombre = '') => /Android|iPhone|iPad/.test(nombre)

/* Equipos que reciben los avisos urgentes (de cualquier administrador). Sirve para quitar uno que ya no se
   usa o que se perdió. Quitar "este equipo" es lo mismo que «Desactivar» en la campana. */
export default function EquiposAvisos({ onClose, onQuitarEste }) {
  const { datos: equipos, cargando, error, recargar } = useConsulta(() => listarEquiposPush(), [])
  const [confirmar, setConfirmar] = useState(null)
  const [quitando, setQuitando] = useState(null)
  const [fallo, setFallo] = useState(null)

  async function quitar(e) {
    setQuitando(e.id)
    setFallo(null)
    try {
      if (e.es_este) await onQuitarEste?.()
      else await quitarEquipoPush(e.id)
      setConfirmar(null)
      await recargar()
    } catch (err) {
      setFallo(err.message || 'No se pudo quitar el equipo')
    } finally {
      setQuitando(null)
    }
  }

  return (
    <Modal title="Equipos que reciben los avisos" subtitle="Teléfonos y computadoras de los administradores" onClose={onClose}>
      <div className="p-5 sm:p-6">
      {cargando && !equipos && <p className="text-sm py-6 text-center" style={{ color: '#627080' }}>Cargando…</p>}
      {error && <p role="alert" className="text-sm py-4" style={{ color: '#8A4A42' }}>No se pudieron cargar los equipos: {error.message}</p>}
      {equipos?.length === 0 && (
        <p className="text-sm py-6 text-center" style={{ color: '#627080' }}>
          Ningún equipo recibe avisos todavía. Actívalos con «Activar», al final de la campana, en cada teléfono o computadora.
        </p>
      )}
      {fallo && <p role="alert" className="text-sm mb-3" style={{ color: '#8A4A42' }}>{fallo}</p>}

      {equipos?.length > 0 && (
        <ul className="divide-y divide-[#F2F3F5]">
          {equipos.map(e => {
            const Icono = esTelefono(e.dispositivo) ? Smartphone : Monitor
            return (
              <li key={e.id} className="py-3 flex items-start gap-3">
                <Icono className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#627080' }} aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold" style={{ color: '#263442' }}>
                    {e.dispositivo || 'Navegador'}
                    {e.es_este && <span className="ml-2 text-[0.6875rem] font-bold px-1.5 py-0.5 rounded" style={{ background: '#ECFDF5', color: '#047857' }}>Este equipo</span>}
                  </p>
                  <p className="text-xs" style={{ color: '#627080' }}>{e.usuario} · desde el {fecha(e.creado_en)}</p>
                  <p className="text-xs" style={{ color: '#627080' }}>
                    {e.ultimo_envio_en ? `Último aviso: ${fechaHora(e.ultimo_envio_en)}` : 'Todavía no le llega ningún aviso'}
                  </p>
                  {e.ultimo_error && (
                    <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: '#8A4A42' }}>
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      El último envío falló. Si no le llegan, quítalo y vuelve a activarlos en ese equipo.
                    </p>
                  )}
                </div>
                {confirmar === e.id ? (
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <button type="button" className="text-xs font-bold py-1" style={{ color: '#8A4A42' }}
                      disabled={quitando === e.id} onClick={() => quitar(e)}>
                      {quitando === e.id ? 'Quitando…' : 'Sí, quitar'}
                    </button>
                    <button type="button" className="text-xs py-1" style={{ color: '#627080' }} onClick={() => setConfirmar(null)}>
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button type="button" className="text-xs font-bold py-1 flex-shrink-0" style={{ color: '#C2410C' }}
                    aria-label={`Quitar ${e.dispositivo || 'equipo'} de ${e.usuario}`} onClick={() => setConfirmar(e.id)}>
                    Quitar
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-xs mt-4" style={{ color: '#627080' }}>
        Un equipo quitado deja de recibir avisos al momento. Para volver a recibirlos hay que activarlos desde ese equipo.
      </p>
      </div>
    </Modal>
  )
}
