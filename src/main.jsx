import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { explicarAlPasar } from './lib/queHace'
import { vigilarMovimiento } from './lib/movimiento'

vigilarMovimiento()
explicarAlPasar()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
