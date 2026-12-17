
const API_URL = import.meta.env.VITE_API_URL

function obtenerCSRF() {
  const cookie = document.cookie
    .split('; ')
    .find((fila) => fila.startsWith('csrftoken='))

  return cookie ? cookie.split('=')[1] : null
}

async function procesarRespuesta(respuesta, mensajeError) {
  if (respuesta.status === 204) {
    return true
  }

  let datos = {}

  try {
    datos = await respuesta.json()
  } catch {
    datos = {}
  }

  if (!respuesta.ok) {
    const mensaje =
      datos.mensaje ||
      datos.error ||
      datos.detail ||
      (typeof datos === 'object'
        ? Object.values(datos).flat().join(' ')
        : '') ||
      mensajeError

    throw new Error(mensaje)
  }

  return datos
}

// LISTAR Y BUSCAR PRÉSTAMOS
export async function obtenerPrestamos(parametros = {}) {
  const consulta = new URLSearchParams()

  if (parametros.search) {
    consulta.append('search', parametros.search)
  }

  if (parametros.estado) {
    consulta.append('estado', parametros.estado)
  }

  if (parametros.page) {
    consulta.append('page', parametros.page)
  }

  if (parametros.page_size) {
    consulta.append('page_size', parametros.page_size)
  }

  const url = `${API_URL}/api/prestamos/${consulta.toString() ? `?${consulta}` : ''}`

  const respuesta = await fetch(url, {
    method: 'GET',
    credentials: 'include',
  })

  return procesarRespuesta(
    respuesta,
    'No se pudieron obtener los préstamos.'
  )
}

// CONSULTAR UN PRÉSTAMO
export async function obtenerPrestamo(idPrestamo) {
  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo obtener el préstamo.'
  )
}

// REGISTRAR PRÉSTAMO CON VARIOS LIBROS
export async function crearPrestamo(prestamo) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(`${API_URL}/api/prestamos/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify({
      id_socio: prestamo.id_socio,
      detalles: prestamo.detalles,
    }),
  })

  return procesarRespuesta(
    respuesta,
    'No se pudo registrar el préstamo.'
  )
}

// ACTUALIZAR FECHA DE DEVOLUCIÓN ESPERADA
export async function actualizarPrestamo(idPrestamo, datos) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify({
        fecha_devolucion_esperada: datos.fecha_devolucion_esperada,
      }),
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo actualizar el préstamo.'
  )
}

// ELIMINAR PRÉSTAMO
export async function eliminarPrestamo(idPrestamo) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/`,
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
    'No se pudo eliminar el préstamo.'
  )
}

// REGISTRAR DEVOLUCIÓN
export async function devolverPrestamo(idPrestamo) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/devolver/`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-CSRFToken': csrfToken,
      },
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo registrar la devolución.'
  )
}

// LISTAR DETALLES DE UN PRÉSTAMO
export async function obtenerDetallesPrestamo(idPrestamo) {
  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/detalles/`,
    {
      method: 'GET',
      credentials: 'include',
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudieron obtener los detalles del préstamo.'
  )
}

// AGREGAR LIBRO A UN PRÉSTAMO
export async function crearDetallePrestamo(idPrestamo, detalle) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/detalles/`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify({
        id_libro: detalle.id_libro,
        cantidad: detalle.cantidad,
      }),
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo agregar el libro al préstamo.'
  )
}

// MODIFICAR CANTIDAD DE UN LIBRO DEL PRÉSTAMO
export async function actualizarDetallePrestamo(
  idPrestamo,
  idLibro,
  detalle
) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/detalles/${idLibro}/`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify({
        id_libro: idLibro,
        cantidad: detalle.cantidad,
      }),
    }
  )

  return procesarRespuesta(
    respuesta,
    'No se pudo actualizar el detalle del préstamo.'
  )
}

// ELIMINAR LIBRO DEL PRÉSTAMO
export async function eliminarDetallePrestamo(idPrestamo, idLibro) {
  const csrfToken = obtenerCSRF()

  const respuesta = await fetch(
    `${API_URL}/api/prestamos/${idPrestamo}/detalles/${idLibro}/`,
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
    'No se pudo eliminar el detalle del préstamo.'
  )
}
