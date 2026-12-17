
import { useEffect, useState } from 'react'
import {
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
} from 'react-router-dom'

import {
  iniciarSesion,
  obtenerUsuario,
  cerrarSesion,
} from './services/auth'

import {
  obtenerLibros,
  crearLibro,
  actualizarLibro,
  eliminarLibro,
} from './services/libros'

import {
  obtenerSocios,
  crearSocio,
  actualizarSocio,
  eliminarSocio,
} from './services/socios'

import {
  obtenerGeneros,
  crearGenero,
  actualizarGenero,
  eliminarGenero,
} from './services/generos'

import {
  obtenerPrestamos,
  crearPrestamo,
  devolverPrestamo,
} from './services/prestamos'

import {
  obtenerLibrosMasPrestados,
  obtenerPrestamosAtrasados,
} from './services/reportes'

import './App.css'

// PROTECCIÓN DE RUTAS
function RutaProtegida({ usuario, children }) {
  if (!usuario) {
    return <Navigate to="/login" replace />
  }

  return children
}

// VERIFICAR PERMISOS DE ADMINISTRACIÓN
function puedeAdministrar(usuario) {
  const roles = Array.isArray(usuario?.roles) ? usuario.roles : []

  return (
    usuario?.es_superusuario === true ||
    roles.includes('Bibliotecario')
  )
}

// PÁGINA DE INICIO
function Inicio() {
  return (
    <section className="section">
      <div className="hero">
        <div>
          <p className="eyebrow">BIBLIOTECA COMUNAL</p>
          <h1>Bienvenidos a Letras del Sur</h1>
          <p>
            Un espacio para descubrir historias, compartir conocimientos
            y fomentar la lectura en nuestra comunidad.
          </p>

          <Link className="primary-button" to="/libros">
            Explorar biblioteca
          </Link>
        </div>
      </div>

      <h2>Panel de administración</h2>
      <p>Accede rápidamente a las principales funciones.</p>

      <div className="cards">
        <article className="card">
          <span>📖</span>
          <h3>Libros</h3>
          <p>Gestionar el catálogo de libros.</p>
          <Link className="primary-button" to="/libros">
            Ver libros
          </Link>
        </article>

        <article className="card">
          <span>👥</span>
          <h3>Socios</h3>
          <p>Administrar los socios de la biblioteca.</p>
          <Link className="primary-button" to="/socios">
            Ver socios
          </Link>
        </article>

        <article className="card">
          <span>📚</span>
          <h3>Géneros</h3>
          <p>Administrar los géneros literarios.</p>
          <Link className="primary-button" to="/generos">
            Ver géneros
          </Link>
        </article>

        <article className="card">
          <span>📋</span>
          <h3>Préstamos</h3>
          <p>Registrar y consultar préstamos.</p>
          <Link className="primary-button" to="/prestamos">
            Ver préstamos
          </Link>
        </article>
      </div>
    </section>
  )
}

// GESTIÓN DE LIBROS
function Libros({ usuario }) {
  const [libros, setLibros] = useState([])
  const [generos, setGeneros] = useState([])

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [busqueda, setBusqueda] = useState('')
  const [filtroGenero, setFiltroGenero] = useState('')
  const [filtros, setFiltros] = useState({
    search: '',
    id_genero: '',
  })

  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [libroEditando, setLibroEditando] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const [formulario, setFormulario] = useState({
    isbn: '',
    titulo: '',
    autor: '',
    anio: '',
    id_genero: '',
    ejemplares_disponibles: 0,
  })

  const PAGE_SIZE = 10
  const puedeAdministrarLibros = puedeAdministrar(usuario)

  // CARGAR GÉNEROS PARA EL FORMULARIO
  useEffect(() => {
    async function cargarGeneros() {
      try {
        const datos = await obtenerGeneros()
        setGeneros(
          Array.isArray(datos) ? datos : datos.results || []
        )
      } catch (err) {
        setError(err.message || 'No se pudieron cargar los géneros.')
      }
    }

    cargarGeneros()
  }, [])

  // CARGAR LIBROS
  async function cargarLibros() {
    setCargando(true)
    setError('')

    try {
      const datos = await obtenerLibros({
        search: filtros.search,
        id_genero: filtros.id_genero,
        page: pagina,
        page_size: PAGE_SIZE,
      })

      const resultados = Array.isArray(datos)
        ? datos
        : datos.results || []

      setLibros(resultados)
      setTotal(datos.count ?? resultados.length)
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los libros.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarLibros()
  }, [pagina, filtros])

  // MANEJAR CAMBIOS DEL FORMULARIO
  function cambiarCampo(event) {
    const { name, value } = event.target

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }))
  }

  // ABRIR FORMULARIO PARA REGISTRAR
  function abrirFormularioNuevo() {
    setLibroEditando(null)

    setFormulario({
      isbn: '',
      titulo: '',
      autor: '',
      anio: '',
      id_genero: '',
      ejemplares_disponibles: 0,
    })

    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  // ABRIR FORMULARIO PARA EDITAR
  function abrirFormularioEdicion(libro) {
    setLibroEditando(libro)

    setFormulario({
      isbn: libro.isbn || '',
      titulo: libro.titulo || '',
      autor: libro.autor || '',
      anio: libro.anio ?? '',
      id_genero: libro.id_genero ?? '',
      ejemplares_disponibles: libro.ejemplares_disponibles ?? 0,
    })

    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  // CANCELAR FORMULARIO
  function cancelarFormulario() {
    setMostrarFormulario(false)
    setLibroEditando(null)
  }

  // REGISTRAR O ACTUALIZAR LIBRO
  async function guardarLibro(event) {
    event.preventDefault()

    if (!formulario.id_genero) {
      setError('Debes seleccionar un género.')
      return
    }

    if (
      formulario.anio === '' ||
      !Number.isInteger(Number(formulario.anio))
    ) {
      setError('Debes ingresar un año válido.')
      return
    }

    if (
      formulario.ejemplares_disponibles === '' ||
      !Number.isInteger(Number(formulario.ejemplares_disponibles)) ||
      Number(formulario.ejemplares_disponibles) < 0
    ) {
      setError('La cantidad de ejemplares debe ser un número igual o mayor a cero.')
      return
    }

    const datosLibro = {
      isbn: formulario.isbn.trim(),
      titulo: formulario.titulo.trim(),
      autor: formulario.autor.trim(),
      anio: Number(formulario.anio),
      id_genero: Number(formulario.id_genero),
      ejemplares_disponibles: Number(
        formulario.ejemplares_disponibles
      ),
    }

    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      if (libroEditando) {
        await actualizarLibro(libroEditando.id_libro, datosLibro)
        setMensaje('Libro actualizado correctamente.')
      } else {
        await crearLibro(datosLibro)
        setMensaje('Libro registrado correctamente.')
        setPagina(1)
      }

      setMostrarFormulario(false)
      setLibroEditando(null)

      await cargarLibros()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el libro.')
    } finally {
      setGuardando(false)
    }
  }

  // ELIMINAR LIBRO
  async function manejarEliminar(libro) {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar el libro "${libro.titulo}"?`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await eliminarLibro(libro.id_libro)
      setMensaje('Libro eliminado correctamente.')
      await cargarLibros()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el libro.')
    }
  }

  // APLICAR BÚSQUEDA Y FILTROS
  function aplicarFiltros(event) {
    event.preventDefault()

    setPagina(1)
    setFiltros({
      search: busqueda.trim(),
      id_genero: filtroGenero,
    })
  }

  // OBTENER NOMBRE DEL GÉNERO
  function obtenerNombreGenero(idGenero) {
    const genero = generos.find(
      (item) => Number(item.id_genero) === Number(idGenero)
    )

    return genero ? genero.nombre : 'No especificado'
  }

  const totalPaginas = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  )

  return (
    <section className="section">
      <h1>Gestión de libros</h1>
      <p>Consulta y administra el catálogo de la biblioteca.</p>

      {mensaje && <p>{mensaje}</p>}
      {error && <p className="login-error">{error}</p>}

      <form onSubmit={aplicarFiltros}>
        <label htmlFor="buscar-libro">Buscar libro</label>

        <input
          id="buscar-libro"
          type="text"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar por ISBN, título o autor"
        />

        <label htmlFor="filtro-genero">Filtrar por género</label>

        <select
          id="filtro-genero"
          value={filtroGenero}
          onChange={(event) => setFiltroGenero(event.target.value)}
        >
          <option value="">Todos los géneros</option>

          {generos.map((genero) => (
            <option
              key={genero.id_genero}
              value={genero.id_genero}
            >
              {genero.nombre}
            </option>
          ))}
        </select>

        <button className="primary-button" type="submit">
          Buscar
        </button>
      </form>

      {puedeAdministrarLibros && (
        <button
          className="primary-button"
          type="button"
          onClick={abrirFormularioNuevo}
        >
          Registrar libro
        </button>
      )}

      {mostrarFormulario && puedeAdministrarLibros && (
        <div className="card login-card">
          <h2>
            {libroEditando ? 'Editar libro' : 'Registrar libro'}
          </h2>

          <form onSubmit={guardarLibro}>
            <label htmlFor="isbn-libro">ISBN</label>
            <input
              id="isbn-libro"
              name="isbn"
              value={formulario.isbn}
              onChange={cambiarCampo}
              maxLength={20}
              required
            />

            <label htmlFor="titulo-libro">Título</label>
            <input
              id="titulo-libro"
              name="titulo"
              value={formulario.titulo}
              onChange={cambiarCampo}
              maxLength={150}
              required
            />

            <label htmlFor="autor-libro">Autor</label>
            <input
              id="autor-libro"
              name="autor"
              value={formulario.autor}
              onChange={cambiarCampo}
              maxLength={100}
              required
            />

            <label htmlFor="anio-libro">Año de publicación</label>
            <input
              id="anio-libro"
              name="anio"
              type="number"
              value={formulario.anio}
              onChange={cambiarCampo}
              required
            />

            <label htmlFor="genero-libro">Género</label>
            <select
              id="genero-libro"
              name="id_genero"
              value={formulario.id_genero}
              onChange={cambiarCampo}
              required
            >
              <option value="">Seleccionar género</option>

              {generos.map((genero) => (
                <option
                  key={genero.id_genero}
                  value={genero.id_genero}
                >
                  {genero.nombre}
                </option>
              ))}
            </select>

            <label htmlFor="ejemplares-libro">
              Ejemplares disponibles
            </label>
            <input
              id="ejemplares-libro"
              name="ejemplares_disponibles"
              type="number"
              min="0"
              value={formulario.ejemplares_disponibles}
              onChange={cambiarCampo}
              required
            />

            <button
              className="primary-button"
              type="submit"
              disabled={guardando}
            >
              {guardando
                ? 'Guardando...'
                : libroEditando
                  ? 'Guardar cambios'
                  : 'Registrar libro'}
            </button>

            <button
              type="button"
              onClick={cancelarFormulario}
            >
              Cancelar
            </button>
          </form>
        </div>
      )}

      {cargando ? (
        <p>Cargando libros...</p>
      ) : libros.length === 0 ? (
        <p>No se encontraron libros.</p>
      ) : (
        <div className="cards">
          {libros.map((libro) => (
            <article
              className="card"
              key={libro.id_libro}
            >
              <span>📖</span>

              <h3>{libro.titulo}</h3>

              <p>Autor: {libro.autor}</p>
              <p>ISBN: {libro.isbn}</p>
              <p>Año: {libro.anio}</p>

              <p>
                Género: {obtenerNombreGenero(libro.id_genero)}
              </p>

              <p>
                Ejemplares disponibles:{' '}
                {libro.ejemplares_disponibles}
              </p>

              {puedeAdministrarLibros && (
                <>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => abrirFormularioEdicion(libro)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => manejarEliminar(libro)}
                  >
                    Eliminar
                  </button>
                </>
              )}
            </article>
          ))}
        </div>
      )}

      <div>
        <p>
          Página {pagina} de {totalPaginas} · Total de libros: {total}
        </p>

        <button
          type="button"
          disabled={pagina <= 1 || cargando}
          onClick={() => setPagina((anterior) => anterior - 1)}
        >
          Anterior
        </button>

        <button
          type="button"
          disabled={pagina >= totalPaginas || cargando}
          onClick={() => setPagina((anterior) => anterior + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  )
}

// GESTIÓN DE SOCIOS
function Socios({ usuario }) {
  const [socios, setSocios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [busqueda, setBusqueda] = useState('')
  const [filtroActivo, setFiltroActivo] = useState('')
  const [filtros, setFiltros] = useState({
    search: '',
    activo: '',
  })

  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [socioEditando, setSocioEditando] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const [formulario, setFormulario] = useState({
    rut: '',
    nombre: '',
    email: '',
    telefono: '',
    activo: true,
  })

  const PAGE_SIZE = 10
  const puedeAdministrarSocios = puedeAdministrar(usuario)

  async function cargarSocios() {
    setCargando(true)
    setError('')

    try {
      const datos = await obtenerSocios({
        search: filtros.search,
        activo: filtros.activo,
        page: pagina,
        page_size: PAGE_SIZE,
      })

      setSocios(Array.isArray(datos) ? datos : datos.results || [])
      setTotal(datos.count ?? (Array.isArray(datos) ? datos.length : 0))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los socios.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarSocios()
  }, [pagina, filtros])

  function cambiarCampo(event) {
    const { name, value, type, checked } = event.target

    setFormulario((anterior) => ({
      ...anterior,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  function abrirFormularioNuevo() {
    setSocioEditando(null)
    setFormulario({
      rut: '',
      nombre: '',
      email: '',
      telefono: '',
      activo: true,
    })
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  function abrirFormularioEdicion(socio) {
    setSocioEditando(socio)
    setFormulario({
      rut: socio.rut || '',
      nombre: socio.nombre || '',
      email: socio.email || '',
      telefono: socio.telefono || '',
      activo: socio.activo,
    })
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  function cancelarFormulario() {
    setMostrarFormulario(false)
    setSocioEditando(null)
  }

  async function guardarSocio(event) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')

    const datosSocio = {
      rut: formulario.rut.trim(),
      nombre: formulario.nombre.trim(),
      email: formulario.email.trim(),
      telefono: formulario.telefono.trim(),
    }

    try {
      if (socioEditando) {
        await actualizarSocio(socioEditando.id_socio, {
          ...datosSocio,
          activo: formulario.activo,
        })
        setMensaje('Socio actualizado correctamente.')
      } else {
        await crearSocio(datosSocio)
        setMensaje('Socio registrado correctamente.')
        setPagina(1)
      }

      setMostrarFormulario(false)
      setSocioEditando(null)
      await cargarSocios()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el socio.')
    } finally {
      setGuardando(false)
    }
  }

  async function manejarEliminar(socio) {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar al socio ${socio.nombre}?`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await eliminarSocio(socio.id_socio)
      setMensaje('Socio eliminado correctamente.')
      await cargarSocios()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el socio.')
    }
  }

  function aplicarFiltros(event) {
    event.preventDefault()

    setPagina(1)
    setFiltros({
      search: busqueda.trim(),
      activo: filtroActivo,
    })
  }

  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <section className="section">
      <h1>Gestión de socios</h1>
      <p>Consulta y administra los socios de la biblioteca.</p>

      {mensaje && <p>{mensaje}</p>}
      {error && <p className="login-error">{error}</p>}

      <form onSubmit={aplicarFiltros}>
        <label htmlFor="buscar-socio">Buscar socio</label>
        <input
          id="buscar-socio"
          type="text"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar por RUT o nombre"
        />

        <label htmlFor="filtro-activo">Estado del socio</label>
        <select
          id="filtro-activo"
          value={filtroActivo}
          onChange={(event) => setFiltroActivo(event.target.value)}
        >
          <option value="">Todos</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>

        <button className="primary-button" type="submit">
          Buscar
        </button>
      </form>

      {puedeAdministrarSocios && (
        <button
          className="primary-button"
          type="button"
          onClick={abrirFormularioNuevo}
        >
          Registrar socio
        </button>
      )}

      {mostrarFormulario && puedeAdministrarSocios && (
        <div className="card login-card">
          <h2>{socioEditando ? 'Editar socio' : 'Registrar socio'}</h2>

          <form onSubmit={guardarSocio}>
            <label htmlFor="rut">RUT</label>
            <input
              id="rut"
              name="rut"
              value={formulario.rut}
              onChange={cambiarCampo}
              placeholder="Ej: 12.345.678-9"
              maxLength={12}
              required
            />

            <label htmlFor="nombre">Nombre completo</label>
            <input
              id="nombre"
              name="nombre"
              value={formulario.nombre}
              onChange={cambiarCampo}
              maxLength={100}
              required
            />

            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formulario.email}
              onChange={cambiarCampo}
              required
            />

            <label htmlFor="telefono">Teléfono</label>
            <input
              id="telefono"
              name="telefono"
              value={formulario.telefono}
              onChange={cambiarCampo}
              maxLength={20}
              required
            />

            {socioEditando && (
              <label>
                <input
                  type="checkbox"
                  name="activo"
                  checked={Boolean(formulario.activo)}
                  onChange={cambiarCampo}
                />
                Socio activo
              </label>
            )}

            <button
              className="primary-button"
              type="submit"
              disabled={guardando}
            >
              {guardando
                ? 'Guardando...'
                : socioEditando
                  ? 'Guardar cambios'
                  : 'Registrar socio'}
            </button>

            <button type="button" onClick={cancelarFormulario}>
              Cancelar
            </button>
          </form>
        </div>
      )}

      {cargando ? (
        <p>Cargando socios...</p>
      ) : socios.length === 0 ? (
        <p>No se encontraron socios.</p>
      ) : (
        <div className="cards">
          {socios.map((socio) => (
            <article className="card" key={socio.id_socio}>
              <h3>{socio.nombre}</h3>
              <p>RUT: {socio.rut}</p>
              <p>Correo: {socio.email}</p>
              <p>Teléfono: {socio.telefono}</p>
              <p>Estado: {socio.activo ? 'Activo' : 'Inactivo'}</p>

              {puedeAdministrarSocios && (
                <>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => abrirFormularioEdicion(socio)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => manejarEliminar(socio)}
                  >
                    Eliminar
                  </button>
                </>
              )}
            </article>
          ))}
        </div>
      )}

      <div>
        <p>
          Página {pagina} de {totalPaginas} · Total de socios: {total}
        </p>

        <button
          type="button"
          disabled={pagina <= 1 || cargando}
          onClick={() => setPagina((anterior) => anterior - 1)}
        >
          Anterior
        </button>

        <button
          type="button"
          disabled={pagina >= totalPaginas || cargando}
          onClick={() => setPagina((anterior) => anterior + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  )
}

// GESTIÓN DE GÉNEROS
function Generos({ usuario }) {
  const [generos, setGeneros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [busqueda, setBusqueda] = useState('')
  const [filtroBusqueda, setFiltroBusqueda] = useState('')

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [generoEditando, setGeneroEditando] = useState(null)
  const [nombre, setNombre] = useState('')
  const [guardando, setGuardando] = useState(false)

  const puedeAdministrarGeneros = puedeAdministrar(usuario)

  async function cargarGeneros() {
    setCargando(true)
    setError('')

    try {
      const datos = await obtenerGeneros({
        search: filtroBusqueda,
      })

      setGeneros(Array.isArray(datos) ? datos : datos.results || [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los géneros.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarGeneros()
  }, [filtroBusqueda])

  function abrirFormularioNuevo() {
    setGeneroEditando(null)
    setNombre('')
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  function abrirFormularioEdicion(genero) {
    setGeneroEditando(genero)
    setNombre(genero.nombre || '')
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
  }

  function cancelarFormulario() {
    setMostrarFormulario(false)
    setGeneroEditando(null)
    setNombre('')
  }

  async function guardarGenero(event) {
    event.preventDefault()

    if (!nombre.trim()) {
      setError('Debes ingresar el nombre del género.')
      return
    }

    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      if (generoEditando) {
        await actualizarGenero(generoEditando.id_genero, {
          nombre: nombre.trim(),
        })
        setMensaje('Género actualizado correctamente.')
      } else {
        await crearGenero({
          nombre: nombre.trim(),
        })
        setMensaje('Género registrado correctamente.')
      }

      setMostrarFormulario(false)
      setGeneroEditando(null)
      setNombre('')
      await cargarGeneros()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el género.')
    } finally {
      setGuardando(false)
    }
  }

  async function manejarEliminar(genero) {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar el género ${genero.nombre}?`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await eliminarGenero(genero.id_genero)
      setMensaje('Género eliminado correctamente.')
      await cargarGeneros()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el género.')
    }
  }

  function aplicarBusqueda(event) {
    event.preventDefault()
    setFiltroBusqueda(busqueda.trim())
  }

  return (
    <section className="section">
      <h1>Gestión de géneros</h1>
      <p>Consulta y administra los géneros de la biblioteca.</p>

      {mensaje && <p>{mensaje}</p>}
      {error && <p className="login-error">{error}</p>}

      <form onSubmit={aplicarBusqueda}>
        <label htmlFor="buscar-genero">Buscar género</label>
        <input
          id="buscar-genero"
          type="text"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar por nombre"
        />

        <button className="primary-button" type="submit">
          Buscar
        </button>
      </form>

      {puedeAdministrarGeneros && (
        <button
          className="primary-button"
          type="button"
          onClick={abrirFormularioNuevo}
        >
          Registrar género
        </button>
      )}

      {mostrarFormulario && puedeAdministrarGeneros && (
        <div className="card login-card">
          <h2>
            {generoEditando ? 'Editar género' : 'Registrar género'}
          </h2>

          <form onSubmit={guardarGenero}>
            <label htmlFor="nombre-genero">Nombre del género</label>
            <input
              id="nombre-genero"
              type="text"
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              maxLength={50}
              required
            />

            <button
              className="primary-button"
              type="submit"
              disabled={guardando}
            >
              {guardando
                ? 'Guardando...'
                : generoEditando
                  ? 'Guardar cambios'
                  : 'Registrar género'}
            </button>

            <button type="button" onClick={cancelarFormulario}>
              Cancelar
            </button>
          </form>
        </div>
      )}

      {cargando ? (
        <p>Cargando géneros...</p>
      ) : generos.length === 0 ? (
        <p>No se encontraron géneros.</p>
      ) : (
        <div className="cards">
          {generos.map((genero) => (
            <article className="card" key={genero.id_genero}>
              <span>📚</span>
              <h3>{genero.nombre}</h3>

              {puedeAdministrarGeneros && (
                <>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => abrirFormularioEdicion(genero)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => manejarEliminar(genero)}
                  >
                    Eliminar
                  </button>
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

// GESTIÓN DE PRÉSTAMOS
function Prestamos({ usuario }) {
  const [prestamos, setPrestamos] = useState([])
  const [socios, setSocios] = useState([])
  const [libros, setLibros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtros, setFiltros] = useState({ search: '', estado: '' })
  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [idSocio, setIdSocio] = useState('')
  const [detalles, setDetalles] = useState([
    { id_libro: '', cantidad: 1 },
  ])

  const PAGE_SIZE = 10
  const roles = Array.isArray(usuario?.roles) ? usuario.roles : []
  const puedeGestionar = usuario?.es_superusuario === true ||
    roles.includes('Bibliotecario') || roles.includes('Asistente')

  async function cargarPrestamos() {
    setCargando(true)
    setError('')
    try {
      const datos = await obtenerPrestamos({
        search: filtros.search,
        estado: filtros.estado,
        page: pagina,
        page_size: PAGE_SIZE,
      })
      const resultados = Array.isArray(datos) ? datos : datos.results || []
      setPrestamos(resultados)
      setTotal(datos.count ?? resultados.length)
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los préstamos.')
    } finally {
      setCargando(false)
    }
  }

  async function cargarDatosFormulario() {
    try {
      const [datosSocios, datosLibros] = await Promise.all([
        obtenerSocios({ page_size: 100 }),
        obtenerLibros({ page_size: 100 }),
      ])
      const listaSocios = Array.isArray(datosSocios)
        ? datosSocios
        : datosSocios.results || []
      const listaLibros = Array.isArray(datosLibros)
        ? datosLibros
        : datosLibros.results || []
      setSocios(listaSocios.filter((socio) => socio.activo))
      setLibros(listaLibros)
    } catch (err) {
      setError(err.message || 'No se pudieron cargar socios y libros.')
    }
  }

  useEffect(() => {
    cargarPrestamos()
  }, [pagina, filtros])

  function abrirFormulario() {
    setIdSocio('')
    setDetalles([{ id_libro: '', cantidad: 1 }])
    setError('')
    setMensaje('')
    setMostrarFormulario(true)
    cargarDatosFormulario()
  }

  function cambiarDetalle(indice, campo, valor) {
    setDetalles((anteriores) =>
      anteriores.map((detalle, i) =>
        i === indice
          ? {
              ...detalle,
              [campo]: campo === 'cantidad' ? valor : valor,
            }
          : detalle
      )
    )
  }

  function agregarDetalle() {
    if (detalles.length >= 3) {
      setError('Un préstamo puede contener como máximo 3 libros.')
      return
    }
    setDetalles((anteriores) => [
      ...anteriores,
      { id_libro: '', cantidad: 1 },
    ])
    setError('')
  }

  function quitarDetalle(indice) {
    setDetalles((anteriores) =>
      anteriores.filter((_, i) => i !== indice)
    )
  }

  async function guardarPrestamo(event) {
    event.preventDefault()
    setError('')
    setMensaje('')

    if (!idSocio) {
      setError('Debes seleccionar un socio.')
      return
    }

    if (detalles.some((detalle) => !detalle.id_libro)) {
      setError('Debes seleccionar un libro en cada detalle.')
      return
    }

    const idsLibros = detalles.map((detalle) => Number(detalle.id_libro))
    if (new Set(idsLibros).size !== idsLibros.length) {
      setError('No puedes agregar el mismo libro más de una vez.')
      return
    }

    if (detalles.some((detalle) =>
      !Number.isInteger(Number(detalle.cantidad)) ||
      Number(detalle.cantidad) < 1
    )) {
      setError('Todas las cantidades deben ser mayores que cero.')
      return
    }

    setGuardando(true)
    try {
      await crearPrestamo({
        id_socio: Number(idSocio),
        detalles: detalles.map((detalle) => ({
          id_libro: Number(detalle.id_libro),
          cantidad: Number(detalle.cantidad),
        })),
      })
      setMensaje('Préstamo registrado correctamente.')
      setMostrarFormulario(false)
      setPagina(1)
      setFiltros({ search: '', estado: '' })
      setBusqueda('')
      setFiltroEstado('')
      await cargarPrestamos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar el préstamo.')
    } finally {
      setGuardando(false)
    }
  }

  async function manejarDevolucion(prestamo) {
    const confirmar = window.confirm(
      `¿Confirmas la devolución del préstamo #${prestamo.id_prestamo}?`
    )
    if (!confirmar) return

    setError('')
    setMensaje('')
    try {
      await devolverPrestamo(prestamo.id_prestamo)
      setMensaje('Devolución registrada correctamente.')
      await cargarPrestamos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar la devolución.')
    }
  }

  function aplicarFiltros(event) {
    event.preventDefault()
    setPagina(1)
    setFiltros({
      search: busqueda.trim(),
      estado: filtroEstado,
    })
  }

  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <section className="section">
      <h1>Gestión de préstamos</h1>
      <p>Registra préstamos, consulta su estado y administra las devoluciones.</p>

      {mensaje && <p>{mensaje}</p>}
      {error && <p className="login-error">{error}</p>}

      <form onSubmit={aplicarFiltros}>
        <label htmlFor="buscar-prestamo">Buscar préstamo</label>
        <input
          id="buscar-prestamo"
          type="text"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar por socio o identificador"
        />

        <label htmlFor="estado-prestamo">Filtrar por estado</label>
        <select
          id="estado-prestamo"
          value={filtroEstado}
          onChange={(event) => setFiltroEstado(event.target.value)}
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activo</option>
          <option value="atrasado">Atrasado</option>
          <option value="devuelto">Devuelto</option>
        </select>

        <button className="primary-button" type="submit">
          Buscar
        </button>
      </form>

      {puedeGestionar && (
        <button
          className="primary-button"
          type="button"
          onClick={abrirFormulario}
        >
          Registrar préstamo
        </button>
      )}

      {mostrarFormulario && puedeGestionar && (
        <div className="card login-card">
          <h2>Registrar préstamo</h2>
          <form onSubmit={guardarPrestamo}>
            <label htmlFor="socio-prestamo">Socio</label>
            <select
              id="socio-prestamo"
              value={idSocio}
              onChange={(event) => setIdSocio(event.target.value)}
              required
            >
              <option value="">Seleccionar socio activo</option>
              {socios.map((socio) => (
                <option key={socio.id_socio} value={socio.id_socio}>
                  {socio.nombre} — {socio.rut}
                </option>
              ))}
            </select>

            <h3>Libros del préstamo</h3>
            {detalles.map((detalle, indice) => (
              <div className="card" key={indice}>
                <label htmlFor={`libro-prestamo-${indice}`}>
                  Libro {indice + 1}
                </label>
                <select
                  id={`libro-prestamo-${indice}`}
                  value={detalle.id_libro}
                  onChange={(event) =>
                    cambiarDetalle(indice, 'id_libro', event.target.value)
                  }
                  required
                >
                  <option value="">Seleccionar libro</option>
                  {libros
                    .filter((libro) =>
                      Number(libro.ejemplares_disponibles) > 0
                    )
                    .map((libro) => (
                      <option
                        key={libro.id_libro}
                        value={libro.id_libro}
                      >
                        {libro.titulo} — disponibles: {libro.ejemplares_disponibles}
                      </option>
                    ))}
                </select>

                <label htmlFor={`cantidad-prestamo-${indice}`}>
                  Cantidad
                </label>
                <input
                  id={`cantidad-prestamo-${indice}`}
                  type="number"
                  min="1"
                  value={detalle.cantidad}
                  onChange={(event) =>
                    cambiarDetalle(indice, 'cantidad', event.target.value)
                  }
                  required
                />

                {detalles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => quitarDetalle(indice)}
                  >
                    Quitar libro
                  </button>
                )}
              </div>
            ))}

            {detalles.length < 3 && (
              <button type="button" onClick={agregarDetalle}>
                Agregar otro libro
              </button>
            )}

            <p>El préstamo permite registrar hasta 3 libros diferentes.</p>

            <button
              className="primary-button"
              type="submit"
              disabled={guardando}
            >
              {guardando ? 'Registrando...' : 'Confirmar préstamo'}
            </button>
            <button
              type="button"
              onClick={() => setMostrarFormulario(false)}
            >
              Cancelar
            </button>
          </form>
        </div>
      )}

      {cargando ? (
        <p>Cargando préstamos...</p>
      ) : prestamos.length === 0 ? (
        <p>No se encontraron préstamos.</p>
      ) : (
        <div className="cards">
          {prestamos.map((prestamo) => (
            <article className="card" key={prestamo.id_prestamo}>
              <span>📋</span>
              <h3>Préstamo #{prestamo.id_prestamo}</h3>
              <p>Socio: {prestamo.nombre_socio}</p>
              <p>Fecha de préstamo: {prestamo.fecha_prestamo}</p>
              <p>
                Fecha esperada de devolución:{' '}
                {prestamo.fecha_devolucion_esperada}
              </p>
              <p>Estado: {prestamo.estado}</p>

              <h4>Libros</h4>
              {prestamo.detalles?.length ? (
                <ul>
                  {prestamo.detalles.map((detalle) => (
                    <li key={detalle.id_libro}>
                      {detalle.titulo_libro} — Cantidad: {detalle.cantidad}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Este préstamo no tiene detalles registrados.</p>
              )}

              {puedeGestionar &&
                ['activo', 'atrasado'].includes(
                  String(prestamo.estado).toLowerCase()
                ) && (
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => manejarDevolucion(prestamo)}
                  >
                    Registrar devolución
                  </button>
                )}
            </article>
          ))}
        </div>
      )}

      <div>
        <p>
          Página {pagina} de {totalPaginas} · Total de préstamos: {total}
        </p>
        <button
          type="button"
          disabled={pagina <= 1 || cargando}
          onClick={() => setPagina((anterior) => anterior - 1)}
        >
          Anterior
        </button>
        <button
          type="button"
          disabled={pagina >= totalPaginas || cargando}
          onClick={() => setPagina((anterior) => anterior + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  )
}

// FORMATO DE FECHAS PARA LOS REPORTES
function formatearFecha(fecha) {
  if (!fecha) return 'No disponible'

  const fechaConvertida = new Date(fecha)
  if (Number.isNaN(fechaConvertida.getTime())) return 'No disponible'

  return fechaConvertida.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// REPORTES DE LA BIBLIOTECA
function Reportes() {
  const [libros, setLibros] = useState([])
  const [atrasados, setAtrasados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  async function cargarReportes() {
    setCargando(true)
    setError('')

    try {
      const [datosLibros, datosAtrasados] = await Promise.all([
        obtenerLibrosMasPrestados(),
        obtenerPrestamosAtrasados(),
      ])

      setLibros(Array.isArray(datosLibros) ? datosLibros : [])
      setAtrasados(Array.isArray(datosAtrasados) ? datosAtrasados : [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los reportes.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarReportes()
  }, [])

  return (
    <section className="section">
      <h1>Reportes de la biblioteca</h1>
      <p>Consulta los libros más solicitados y los préstamos atrasados.</p>

      {error && <p className="login-error">{error}</p>}

      {cargando ? (
        <p>Cargando reportes...</p>
      ) : (
        <>
          <h2>📚 Los 5 libros más prestados</h2>

          {libros.length === 0 ? (
            <p>No hay datos disponibles.</p>
          ) : (
            <div className="cards">
              {libros.map((libro) => (
                <article className="card" key={libro.id_libro}>
                  <span>📖</span>
                  <h3>{libro.titulo}</h3>
                  <p>Autor: {libro.autor}</p>
                  <p>
                    Total de préstamos:{' '}
                    <strong>{libro.total_prestamos}</strong>
                  </p>
                </article>
              ))}
            </div>
          )}

          <h2>⚠️ Préstamos atrasados</h2>

          {atrasados.length === 0 ? (
            <p>No existen préstamos atrasados.</p>
          ) : (
            <div className="cards">
              {atrasados.map((prestamo) => (
                <article className="card" key={prestamo.id_prestamo}>
                  <span>📋</span>
                  <h3>Préstamo #{prestamo.id_prestamo}</h3>
                  <p>Socio: {prestamo.nombre_socio}</p>
                  <p>
                    Fecha del préstamo:{' '}
                    {formatearFecha(prestamo.fecha_prestamo)}
                  </p>
                  <p>
                    Fecha esperada de devolución:{' '}
                    {formatearFecha(prestamo.fecha_devolucion_esperada)}
                  </p>
                  <p>Estado: {prestamo.estado}</p>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <button
        className="primary-button"
        type="button"
        onClick={cargarReportes}
        disabled={cargando}
      >
        Actualizar reportes
      </button>
    </section>
  )
}

// INICIO DE SESIÓN
function Login({ alIniciarSesion }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const navigate = useNavigate()

  async function manejarLogin(event) {
    event.preventDefault()
    setError('')
    setCargando(true)

    try {
      await iniciarSesion(username, password)
      const usuario = await obtenerUsuario()
      alIniciarSesion(usuario)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <section className="section">
      <div className="card login-card">
        <h1>Iniciar sesión</h1>
        <p>Ingresa tus datos para acceder a la biblioteca.</p>

        <form onSubmit={manejarLogin}>
          <label htmlFor="username">Usuario</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Ingresa tu usuario"
            required
          />

          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Ingresa tu contraseña"
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button
            className="primary-button"
            type="submit"
            disabled={cargando}
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </section>
  )
}

// APLICACIÓN PRINCIPAL
function App() {
  const [usuario, setUsuario] = useState(null)
  const [comprobando, setComprobando] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    async function comprobarSesion() {
      try {
        const datos = await obtenerUsuario()
        setUsuario(datos)
      } catch {
        setUsuario(null)
      } finally {
        setComprobando(false)
      }
    }

    comprobarSesion()
  }, [])

  async function manejarCierreSesion() {
    try {
      await cerrarSesion()
      setUsuario(null)
      navigate('/login')
    } catch (error) {
      alert(error.message)
    }
  }

  if (comprobando) {
    return <p className="section">Comprobando sesión...</p>
  }

  const roles = Array.isArray(usuario?.roles)
    ? usuario.roles.join(', ')
    : 'No especificado'

  return (
    <div className="app">
      <header className="navbar">
        <h2>📚 Letras del Sur</h2>

        <nav>
          <Link to="/">Inicio</Link>
          <Link to="/libros">Libros</Link>
          <Link to="/socios">Socios</Link>
          <Link to="/generos">Géneros</Link>
          <Link to="/prestamos">Préstamos</Link>
          <Link to="/reportes">Reportes</Link>

          {usuario ? (
            <button type="button" onClick={manejarCierreSesion}>
              Cerrar sesión
            </button>
          ) : (
            <Link to="/login">Iniciar sesión</Link>
          )}
        </nav>
      </header>

      {usuario && (
        <div className="user-info">
          Sesión iniciada: {usuario.username || 'Usuario'}
          {' | '}
          Rol: {roles}
          {usuario.es_superusuario ? ' | Superusuario' : ''}
        </div>
      )}

      <main>
        <Routes>
          <Route path="/" element={<Inicio />} />

          <Route
            path="/libros"
            element={
              <RutaProtegida usuario={usuario}>
                <Libros usuario={usuario} />
              </RutaProtegida>
            }
          />

          <Route
            path="/socios"
            element={
              <RutaProtegida usuario={usuario}>
                <Socios usuario={usuario} />
              </RutaProtegida>
            }
          />

          <Route
            path="/generos"
            element={
              <RutaProtegida usuario={usuario}>
                <Generos usuario={usuario} />
              </RutaProtegida>
            }
          />

          <Route
            path="/prestamos"
            element={
              <RutaProtegida usuario={usuario}>
                <Prestamos usuario={usuario} />
              </RutaProtegida>
            }
          />

          <Route
            path="/reportes"
            element={
              <RutaProtegida usuario={usuario}>
                <Reportes />
              </RutaProtegida>
            }
          />

          <Route
            path="/login"
            element={
              usuario
                ? <Navigate to="/" replace />
                : <Login alIniciarSesion={setUsuario} />
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer>
        <p>© 2026 Biblioteca comunal Letras del Sur</p>
      </footer>
    </div>
  )
}

export default App
