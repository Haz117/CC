import { supabase } from '../lib/supabase'
import { esDemo, demo, filas } from './fuente'

// La ganancia del periodo por tienda y ruta, y cuánto de ella es del almacén. La cuenta la hace la nube,
// igual que «Quién gana» de la caja; solo la ve el administrador.
export async function listarQuienGana({ desde, hasta }) {
  if (esDemo()) return (await demo()).listarQuienGana({ desde, hasta })
  return filas(supabase.rpc('quien_gana', { p_desde: desde, p_hasta: hasta }))
}
