import { useState, useEffect, useRef } from 'react'
import { WifiOff, Wifi } from 'lucide-react'
import { useSincronizacion } from '../lib/sincronizacion'
import { deCuando } from '../utils/fmt'

export default function OfflineIndicator() {
  const [online, setOnline] = useState(() => navigator.onLine)
  const [showOnline, setShowOnline] = useState(false)
  const timer = useRef(null)
  const { desde } = useSincronizacion()

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true)
      setShowOnline(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setShowOnline(false), 3000)
    }
    const handleOffline = () => {
      setOnline(false)
      setShowOnline(false)
      clearTimeout(timer.current)
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearTimeout(timer.current)
    }
  }, [])

  if (online && !showOnline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="aviso-red"
      style={{ background: online ? '#146C34' : '#B42318' }}
    >
      {online
        ? <><Wifi size={13} /> Conexión restablecida</>
        : <><WifiOff size={13} /> Sin conexión · {desde ? `lo que ves es de ${deCuando(desde)}` : 'lo que ves puede no estar al día'}</>
      }
    </div>
  )
}
