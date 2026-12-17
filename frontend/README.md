# Frontend - Biblioteca comunal "Letras del Sur"

## Descripción

Aplicación web desarrollada con React y Vite para gestionar las operaciones de la Biblioteca comunal "Letras del Sur".

Se conecta con el backend desarrollado en Django REST Framework mediante una API REST.

## Tecnologías

- React 19
- Vite
- React Router DOM
- JavaScript
- CSS

## Requisitos

- Node.js y npm.
- Backend Django ejecutándose en `http://localhost:8000`.

## Configuración

En la carpeta `frontend/`, crear un archivo `.env` con la siguiente variable:

```env
VITE_API_URL=http://localhost:8000
```

La dirección debe coincidir con la ubicación donde se encuentre ejecutándose el backend.

## Instalación

Abrir una terminal en la carpeta `frontend/` y ejecutar:

```powershell
npm install
```

## Ejecución

Iniciar el servidor de desarrollo:

```powershell
npm run dev
```

La aplicación estará disponible en la dirección indicada por Vite, normalmente:

`http://localhost:5173/`

## Compilación

Para generar la versión de producción:

```powershell
npm run build
```

## Revisión del código

Para ejecutar el análisis estático:

```powershell
npm run lint
```

## Funcionalidades

- Inicio y cierre de sesión.
- Recuperación y verificación de sesión.
- Control de acceso según el rol del usuario.
- Gestión y consulta de socios, géneros y libros.
- Registro y consulta de préstamos.
- Registro de devoluciones.
- Consulta de reportes.

