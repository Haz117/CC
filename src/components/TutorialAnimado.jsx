import { useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import Ilustracion from './Ilustracion'

/* Un tutorial de la Guía, paso a paso: arriba su escena animada, abajo un paso a la vez con su avance.
   Los pasos se anuncian (aria-live) al cambiar. «Ver todos» los muestra en lista para quien prefiera leerlos. */
export default function TutorialAnimado({ tutorial }) {
  const { pasos, escena } = tutorial
  const [i, setI] = useState(0)
  const [todos, setTodos] = useState(false)
  const [haciaAtras, setHaciaAtras] = useState(false)
  const ultimo = i === pasos.length - 1
  const ir = (n) => { setHaciaAtras(n < i); setI(n) }

  return (
    <div className="tutorial-animado">
      {escena && <Ilustracion escena={escena} className="tutorial-ilus" />}

      {todos ? (
        <ol className="list-decimal pl-5 space-y-1.5 mt-3">
          {pasos.map(p => <li key={p} className="text-sm" style={{ color: '#263442' }}>{p}</li>)}
        </ol>
      ) : (
        <>
          <div className="tutorial-avance" aria-hidden="true">
            {pasos.map((_, k) => <span key={k} className={k === i ? 'actual' : k < i ? 'hecho' : ''} />)}
          </div>
          <div aria-live="polite" className="tutorial-paso-caja">
            <p key={i} className={`tutorial-paso${haciaAtras ? ' desde-izquierda' : ''}`}>
              <span className="tutorial-numero" aria-hidden="true">{i + 1}</span>
              <span>
                <span className="sr-only">Paso {i + 1} de {pasos.length}: </span>
                {pasos[i]}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <button type="button" className="btn-secondary" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Paso anterior">
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            {ultimo ? (
              <button type="button" className="btn-secondary" onClick={() => ir(0)}>
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> Desde el principio
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => ir(i + 1)}>
                Siguiente paso <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <span className="flex-1" />
            <span className="text-xs" style={{ color: '#627080' }} aria-hidden="true">{i + 1} de {pasos.length}</span>
          </div>
        </>
      )}
      <button type="button" className="text-xs font-semibold mt-3 py-2 underline underline-offset-2" style={{ color: '#627080' }}
        onClick={() => setTodos(t => !t)}>
        {todos ? 'Ver paso a paso' : 'Ver todos los pasos'}
      </button>
    </div>
  )
}
