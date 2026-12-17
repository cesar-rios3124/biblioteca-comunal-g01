
const API_URL = import.meta.env.VITE_API_URL

async function procesarRespuesta(respuesta, mensajeError) {
  let datos = {}

  try {
    datos = await respuesta.json()
  } catch {
    datos = {}
  }

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje ||
      datos.error ||
      datos.detail ||
      mensajeError
    )
  }

  return datos
}

export async function obtenerLibrosMasPrestados() {
  const respuesta = await fetch(
    `${API_URL}/api/reportes/libros-mas-prestados/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return procesarRespuesta(
    respuesta,
    'No fue posible obtener los libros más prestados.'
  )
}

export async function obtenerPrestamosAtrasados() {
  const respuesta = await fetch(
    `${API_URL}/api/reportes/prestamos-atrasados/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return procesarRespuesta(
    respuesta,
    'No fue posible obtener los préstamos atrasados.'
  )
}
