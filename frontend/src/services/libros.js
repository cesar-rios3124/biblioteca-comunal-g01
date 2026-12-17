const API_URL = import.meta.env.VITE_API_URL

// OBTENER TOKEN CSRF
function obtenerCSRF() {
  const cookie = document.cookie
    .split('; ')
    .find((fila) => fila.startsWith('csrftoken='))

  return cookie ? cookie.split('=')[1] : null
}

// PROCESAR RESPUESTAS DE LA API
async function procesarRespuesta(respuesta, mensajeError) {
  if (respuesta.status === 204) {
    return true
  }

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const mensaje =
      datos.mensaje ||
      datos.error ||
      datos.detail ||
      Object.values(datos).flat().join(' ') ||
      mensajeError

    throw new Error(mensaje)
  }

  return datos
}

// OBTENER LISTADO DE LIBROS
export async function obtenerLibros(parametros = {}) {
  const consulta = new URLSearchParams()

  if (parametros.search) {
    consulta.append('search', parametros.search)
  }

  if (parametros.id_genero) {
    consulta.append('id_genero', parametros.id_genero)
  }

  if (parametros.page) {
    consulta.append('page', parametros.page)
  }

  const respuesta = await fetch(
    `${API_URL}/api/libros/?${consulta.toString()}`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudieron obtener los libros.'
  )
}

// OBTENER UN LIBRO POR ID
export async function obtenerLibro(idLibro) {
  const respuesta = await fetch(
    `${API_URL}/api/libros/${idLibro}/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo obtener el libro.'
  )
}

// REGISTRAR LIBRO
export async function crearLibro(libro) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(`${API_URL}/api/libros/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify(libro),
  })

  return procesarRespuesta(
    respuesta,
    'No se pudo registrar el libro.'
  )
}

// ACTUALIZAR LIBRO
export async function actualizarLibro(idLibro, libro) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/libros/${idLibro}/`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify(libro),
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo actualizar el libro.'
  )
}

// ELIMINAR LIBRO
export async function eliminarLibro(idLibro) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/libros/${idLibro}/`,
    {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        'X-CSRFToken': csrfToken,
      },
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo eliminar el libro.'
  )
}