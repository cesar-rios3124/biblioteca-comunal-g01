
const API_URL = import.meta.env.VITE_API_URL

// OBTENER TOKEN CSRF
function obtenerCSRF() {
  const cookie = document.cookie
    .split('; ')
    .find((fila) => fila.startsWith('csrftoken='))

  return cookie ? cookie.split('=')[1] : null
}

// OBTENER LISTADO DE GÉNEROS
export async function obtenerGeneros(parametros = {}) {
  const consulta = new URLSearchParams()

  if (parametros.search) {
    consulta.append('search', parametros.search)
  }

  if (parametros.page) {
    consulta.append('page', parametros.page)
  }

  const respuesta = await fetch(
    `${API_URL}/api/generos/?${consulta.toString()}`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error || datos.detail ||
      'No se pudieron obtener los géneros.'
    )
  }

  return datos
}

// REGISTRAR GÉNERO
export async function crearGenero(genero) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(`${API_URL}/api/generos/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify(genero),
  })

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo registrar el género.'
    )
  }

  return datos
}

// OBTENER UN GÉNERO POR ID
export async function obtenerGenero(idGenero) {
  const respuesta = await fetch(
    `${API_URL}/api/generos/${idGenero}/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo obtener el género.'
    )
  }

  return datos
}

// ACTUALIZAR GÉNERO
export async function actualizarGenero(idGenero, genero) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/generos/${idGenero}/`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify(genero),
    }
  )

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo actualizar el género.'
    )
  }

  return datos
}

// ELIMINAR GÉNERO
export async function eliminarGenero(idGenero) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/generos/${idGenero}/`,
    {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        'X-CSRFToken': csrfToken,
      },
    }
  )

  if (!respuesta.ok) {
    const datos = await respuesta.json()

    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo eliminar el género.'
    )
  }

  return true
}
