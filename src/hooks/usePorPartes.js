import { useState } from 'react'

// Listas que crecen con el negocio (30 sucursales, cientos de pedidos): se enseñan unas pocas y el resto
// con «Ver más». `pieza` son las propiedades para <VerMas />.
export function usePorPartes(lista, inicio = 6, paso = 20) {
  const [cuantas, setCuantas] = useState(inicio)
  return {
    visibles: lista.slice(0, cuantas),
    pieza: { faltan: Math.max(0, lista.length - cuantas), onMas: () => setCuantas(n => n + paso) },
  }
}

// Lo mismo, pero en páginas (tablas). Si la lista se achica, regresa sola a la última página que existe.
export function usePaginas(lista, perPage = 10) {
  const [elegida, setElegida] = useState(1)
  const page = Math.min(elegida, Math.max(1, Math.ceil(lista.length / perPage)))
  return {
    visibles: lista.slice((page - 1) * perPage, page * perPage),
    pieza: { total: lista.length, page, perPage, onChange: setElegida },
  }
}
