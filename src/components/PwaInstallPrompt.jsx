import { useState, useEffect } from 'react'
import { Smartphone, X } from 'lucide-react'

// El navegador la ofrece una sola vez, a veces en la pantalla de entrar: se guarda para cuando este aviso ya exista
let oferta = null
let alOfrecer = null
if (typeof window !== 'undefined') window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  oferta = e
  alOfrecer?.(e)
})

export default function PwaInstallPrompt() {
  const [prompt, setPrompt] = useState(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return
    if (localStorage.getItem('pwa-install-dismissed') === '1') return
    // «Después» es después: se vuelve a ofrecer a la semana
    if (Date.now() < Number(localStorage.getItem('pwa-install-despues') ?? 0)) return

    let espera
    alOfrecer = (e) => {
      setPrompt(e)
      clearTimeout(espera)
      espera = setTimeout(() => setVisible(true), 4000)
    }
    if (oferta) alOfrecer(oferta)
    return () => { alOfrecer = null; clearTimeout(espera) }
  }, [])

  if (!visible || !prompt) return null

  const install = async () => {
    setVisible(false)
    prompt.prompt()
    await prompt.userChoice
    oferta = null
    setPrompt(null)
  }

  const despues = () => {
    setVisible(false)
    localStorage.setItem('pwa-install-despues', String(Date.now() + 7 * 86400_000))
  }

  const dismiss = () => {
    setVisible(false)
    localStorage.setItem('pwa-install-dismissed', '1')
  }

  return (
    <div
      className="fixed z-30 animate-fade-in-up lg:max-w-xs lg:left-auto"
      style={{
        bottom: 'calc(4.5rem + env(safe-area-inset-bottom))',
        left: 12, right: 12,
        background: '#fff',
        border: '1px solid #E6DED6',
        borderRadius: 18,
        boxShadow: '0 8px 32px rgba(180,83,9,.18)',
        padding: '14px 16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12, flexShrink: 0,
          background: '#FFF1E5', border: '1px solid #F2C7A1',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Smartphone size={19} style={{ color: '#B45309' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#20242A', lineHeight: 1.3 }}>
            Instalar Cremería
          </p>
          <p style={{ fontSize: 11, color: '#59636F', marginTop: 2, lineHeight: 1.5 }}>
            Agrega la app a tu pantalla de inicio para acceso rápido
          </p>
        </div>
        <button
          onClick={dismiss}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#59636F', flexShrink: 0 }}
          aria-label="No volver a ofrecerla"
        >
          <X size={14} />
        </button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button onClick={install} className="btn-primary" style={{ flex: 1, padding: '9px 16px', fontSize: '.8125rem', borderRadius: 10 }}>
          Instalar
        </button>
        <button onClick={despues} className="btn-ghost" style={{ padding: '9px 14px', fontSize: '.8125rem', borderRadius: 10 }}>
          Después
        </button>
      </div>
    </div>
  )
}
