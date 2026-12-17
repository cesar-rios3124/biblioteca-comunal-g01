
const API_URL = import.meta.env.VITE_API_URL

function obtenerCSRF() {
  const cookie = document.cookie
    .split('; ')
    .find((fila) => fila.startsWith('csrftoken='))

  return cookie ? cookie.split('=')[1] : null
}

export async function iniciarSesion(username, password) {
  // Solicitar primero la cookie CSRF
  await fetch(`${API_URL}/api/auth/csrf/`, {
    method: 'GET',
    credentials: 'include',
  })

  const csrfToken = obtenerCSRF()

  if (!csrfToken) {
    throw new Error('No se pudo obtener el token CSRF.')
  }

  const respuesta = await fetch(`${API_URL}/api/auth/login/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify({
      username,
      password,
    }),
  })

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || 'No se pudo iniciar sesión.')
  }

  return datos
}

export async function obtenerUsuario() {
  const respuesta = await fetch(`${API_URL}/api/auth/me/`, {
    method: 'GET',
    credentials: 'include',
  })

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || 'No se pudo obtener el usuario.')
  }

  return datos
}

export async function cerrarSesion() {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(`${API_URL}/api/auth/logout/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-CSRFToken': csrfToken,
    },
  })

  if (!respuesta.ok) {
    throw new Error('No se pudo cerrar la sesión.')
  }

  return true
}
