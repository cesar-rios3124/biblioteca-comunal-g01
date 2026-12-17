
const API_URL = import.meta.env.VITE_API_URL

// OBTENER TOKEN CSRF
function obtenerCSRF() {
  const cookie = document.cookie
    .split('; ')
    .find((fila) => fila.startsWith('csrftoken='))

  return cookie ? cookie.split('=')[1] : null
}

// OBTENER LISTADO DE SOCIOS
export async function obtenerSocios(parametros = {}) {
  const consulta = new URLSearchParams()

  if (parametros.search) {
    consulta.append('search', parametros.search)
  }

  if (parametros.activo !== undefined && parametros.activo !== '') {
    consulta.append('activo', parametros.activo)
  }

  if (parametros.page) {
    consulta.append('page', parametros.page)
  }

  if (parametros.page_size) {
    consulta.append('page_size', parametros.page_size)
  }

  const respuesta = await fetch(
    `${API_URL}/api/socios/?${consulta.toString()}`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error || datos.detail ||
      'No se pudieron obtener los socios.'
    )
  }

  return datos
}

// REGISTRAR SOCIO
export async function crearSocio(socio) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(`${API_URL}/api/socios/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify(socio),
  })

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo registrar el socio.'
    )
  }

  return datos
}

// OBTENER UN SOCIO POR ID
export async function obtenerSocio(idSocio) {
  const respuesta = await fetch(
    `${API_URL}/api/socios/${idSocio}/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo obtener el socio.'
    )
  }

  return datos
}

// ACTUALIZAR SOCIO
export async function actualizarSocio(idSocio, socio) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/socios/${idSocio}/`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify(socio),
    }
  )

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(
      datos.mensaje || datos.error ||
      'No se pudo actualizar el socio.'
    )
  }

  return datos
}

// ELIMINAR SOCIO
export async function eliminarSocio(idSocio) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/socios/${idSocio}/`,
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
      'No se pudo eliminar el socio.'
    )
  }

  return true
}
