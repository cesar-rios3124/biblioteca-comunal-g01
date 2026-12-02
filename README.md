# Biblioteca comunal "Letras del Sur"

## Proyecto Final Back End - INACAP 2026

Sistema de gestión de préstamos de libros para una biblioteca comunal. Permite administrar socios, géneros, libros y préstamos, controlando la disponibilidad de ejemplares y las devoluciones.

## Información del grupo

- **Grupo:** G01
- **Sección:** P13-C1
- **Asignatura:** Back End

### Integrantes

- Ilse Gonzáles
- Abraham Silva
- Cesar Rios

## Tecnologías

- Python 3.12 o superior
- Django 5.2 LTS
- Django REST Framework
- Oracle Database 26ai (FreeSQL)
- React + Vite
- Git

## Entidades del sistema

1. **Socios:** registro de las personas que solicitan libros.
2. **Géneros:** clasificación de los libros.
3. **Libros:** información de títulos, autores y ejemplares disponibles.
4. **Préstamos:** registro de préstamos y fechas de devolución.
5. **Detalle de préstamo:** libros y cantidades incluidas en cada préstamo.

## Reglas de negocio

- **R1:** No se presta un libro sin ejemplares disponibles. Al prestar se descuentan y al devolver se reponen.
- **R2:** Un socio inactivo o con un préstamo atrasado no puede solicitar otro préstamo.
- **R3:** Se permite un máximo de 3 libros por préstamo y un plazo de devolución de 14 días.

## Roles del sistema

- **Bibliotecario:** acceso a las operaciones de gestión de la biblioteca.
- **Asistente:** registra préstamos y devoluciones, pero no puede editar ni eliminar libros.

## Reportes

- Reporte de los 5 libros más prestados.
- Reporte de préstamos atrasados.

## Responsabilidades del grupo

- **Ilse Gonzáles:** socios y géneros.
- **Abraham Silva:** libros.
- **Cesar Rios:** préstamos y detalle de préstamo.

## Estructura del proyecto

```text
Biblioteca comunal/
├── backEnd/
│   ├── biblioteca/
│   ├── biblioteca_project/
│   ├── sql/
│   ├── .env.example
│   ├── manage.py
│   └── requirements.txt
├── frontend/
├── docs/
├── evidencia/
├── .gitignore
└── README.md
```

## Base de datos

El sistema utiliza Oracle Database mediante Oracle FreeSQL.

Cada integrante configura su propio esquema y sus credenciales en un archivo `.env` local.

**Importante:** el archivo `.env` contiene información privada y no debe subirse al repositorio. Se debe utilizar `.env.example` como referencia para configurar las variables.


## Instalación y ejecución del backend

### Requisitos
- Python 3.12 o superior
- Git
- Visual Studio Code
- Acceso a Oracle FreeSQL

### Instalación

1. Clonar el repositorio desde GitHub.
2. Abrir una terminal PowerShell en la carpeta `backEnd`.
3. Crear el entorno virtual:

   ```powershell
   py -3.12 -m venv entorno
   ```

4. Activar el entorno virtual:

   ```powershell
   .\entorno\Scripts\Activate.ps1
   ```

5. Instalar las dependencias:

   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

6. Copiar el archivo de configuración:

   ```powershell
   Copy-Item .env.example .env
   ```

7. Completar las variables de conexión a Oracle en el archivo `.env`, utilizando las credenciales personales de cada integrante.

8. Verificar la configuración:

   ```powershell
   python manage.py check
   ```

9. Iniciar el servidor:

   ```powershell
   python manage.py runserver
   ```

El backend estará disponible en `http://127.0.0.1:8000/`.

### Usuarios de prueba

| Usuario | Rol |
|---|---|
| cesar | Superusuario |
| bibliotecario | Bibliotecario |
| administrador_biblioteca | Administrador de biblioteca |

Las contraseñas se mantienen fuera del repositorio.

### Scripts SQL

Los scripts de creación de tablas y datos de ejemplo se encuentran en `backEnd/sql/`.


## Estado del proyecto

El backend se encuentra en etapa de revisión y pruebas. Se han implementado las operaciones de gestión de socios, géneros, libros, préstamos y detalles de préstamo, junto con las reglas de negocio, permisos por roles y reportes.
