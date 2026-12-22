
"""
Django settings for biblioteca_project project.
"""

import os
from pathlib import Path
from dotenv import load_dotenv


# =====================================================
# CONFIGURACION PRINCIPAL
# =====================================================

BASE_DIR = Path(__file__).resolve().parent.parent

# Cargar variables del archivo .env local.
# En Render se utilizan las variables del panel.
load_dotenv(BASE_DIR / ".env")


# =====================================================
# SEGURIDAD
# =====================================================

DEBUG = os.getenv("DJANGO_DEBUG", "True").strip().lower() in (
    "true", "1", "yes", "on"
)

SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")

# Clave de respaldo únicamente para desarrollo local.
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = "django-insecure-solo-desarrollo-local"
    else:
        raise ValueError(
            "Falta configurar DJANGO_SECRET_KEY en producción."
        )

ALLOWED_HOSTS = []

# Direcciones permitidas en desarrollo local.
if DEBUG:
    ALLOWED_HOSTS.extend([
        "localhost",
        "127.0.0.1",

        # IP del computador que aloja la aplicación.
        "10.50.48.32",
    ])

# Hostname asignado automáticamente por Render.
RENDER_EXTERNAL_HOSTNAME = os.getenv(
    "RENDER_EXTERNAL_HOSTNAME"
)

if RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)

# Hosts adicionales configurados por variables de entorno.
EXTRA_HOSTS = os.getenv("DJANGO_ALLOWED_HOSTS", "")

ALLOWED_HOSTS.extend([
    host.strip()
    for host in EXTRA_HOSTS.split(",")
    if host.strip()
])

ALLOWED_HOSTS = list(dict.fromkeys(ALLOWED_HOSTS))


# =====================================================
# APLICACIONES INSTALADAS
# =====================================================

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Django REST Framework
    "rest_framework",
    "rest_framework.authtoken",

    # CORS
    "corsheaders",

    # Aplicacion principal
    "biblioteca",
]


# =====================================================
# MIDDLEWARE
# =====================================================

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",

    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# =====================================================
# CONFIGURACION DE URLS
# =====================================================

ROOT_URLCONF = "biblioteca_project.urls"


# =====================================================
# PLANTILLAS
# =====================================================

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


WSGI_APPLICATION = "biblioteca_project.wsgi.application"


# =====================================================
# BASES DE DATOS
# SQLITE + ORACLE FREESQL
# =====================================================

DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT", "1521")
DB_SERVICE = os.getenv("DB_SERVICE")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")

# Verificar las credenciales de Oracle.
if not all([DB_HOST, DB_SERVICE, DB_USER, DB_PASSWORD]):
    raise ValueError(
        "Faltan credenciales de Oracle. "
        "Configura DB_HOST, DB_SERVICE, DB_USER y DB_PASSWORD."
    )

DATABASES = {

    # Base de datos interna de Django.
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    },

    # Base de datos de negocio en Oracle FreeSQL.
    "negocio": {
        "ENGINE": "django.db.backends.oracle",
        "NAME": f"{DB_HOST}:{DB_PORT}/{DB_SERVICE}",
        "USER": DB_USER,
        "PASSWORD": DB_PASSWORD,
        "HOST": "",
        "PORT": "",
    },
}


# =====================================================
# ROUTER DE BASES DE DATOS
# =====================================================

DATABASE_ROUTERS = [
    "biblioteca_project.routers.NegocioRouter"
]


# =====================================================
# VALIDACION DE CONTRASEÑAS
# =====================================================

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME":
        "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME":
        "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME":
        "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME":
        "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


# =====================================================
# IDIOMA Y ZONA HORARIA
# =====================================================

LANGUAGE_CODE = "es-cl"

TIME_ZONE = "America/Santiago"

USE_I18N = True

USE_TZ = True


# =====================================================
# ARCHIVOS ESTATICOS
# =====================================================

STATIC_URL = "static/"

STATIC_ROOT = BASE_DIR / "staticfiles"


# =====================================================
# CLAVE PRIMARIA
# =====================================================

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# =====================================================
# DJANGO REST FRAMEWORK
# =====================================================

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "biblioteca_project.autenticacion.CookieTokenAuthentication",
        "rest_framework.authentication.TokenAuthentication",
    ],

    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],

    "DEFAULT_PAGINATION_CLASS":
        "rest_framework.pagination.PageNumberPagination",

    "PAGE_SIZE": 10,
}


# =====================================================
# CORS - CONEXION CON REACT
# =====================================================

FRONTEND_URL = os.getenv(
    "FRONTEND_URL", ""
).strip().rstrip("/")

CORS_ALLOWED_ORIGINS = []

# Direcciones permitidas para desarrollo local.
if DEBUG:
    CORS_ALLOWED_ORIGINS.extend([
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:4200",

        # Frontend compartido por la red institucional.
        "http://10.50.48.32:5173",
    ])

# Dirección pública del frontend en Render.
if FRONTEND_URL:
    CORS_ALLOWED_ORIGINS.append(FRONTEND_URL)

CORS_ALLOWED_ORIGINS = list(dict.fromkeys(CORS_ALLOWED_ORIGINS))

# Permitir el envío de cookies.
CORS_ALLOW_CREDENTIALS = True


# =====================================================
# PROTECCION CSRF
# =====================================================

CSRF_TRUSTED_ORIGINS = list(CORS_ALLOWED_ORIGINS)

CSRF_EXTRA_ORIGINS = os.getenv(
    "CSRF_TRUSTED_ORIGINS", ""
)

CSRF_TRUSTED_ORIGINS.extend([
    origin.strip().rstrip("/")
    for origin in CSRF_EXTRA_ORIGINS.split(",")
    if origin.strip()
])

CSRF_TRUSTED_ORIGINS = list(
    dict.fromkeys(CSRF_TRUSTED_ORIGINS)
)


# =====================================================
# CONFIGURACION HTTPS Y PROXY DE RENDER
# =====================================================

SECURE_PROXY_SSL_HEADER = (
    "HTTP_X_FORWARDED_PROTO",
    "https"
)

SECURE_SSL_REDIRECT = not DEBUG

SESSION_COOKIE_SECURE = not DEBUG

CSRF_COOKIE_SECURE = not DEBUG

SESSION_COOKIE_SAMESITE = "Lax"

CSRF_COOKIE_SAMESITE = "Lax"


# =====================================================
# CONFIGURACION DE COOKIE HTTPONLY
# =====================================================

AUTH_COOKIE = {
    "NAME": "auth_token",
    "MAX_AGE": 60 * 60 * 8,
    "PATH": "/api/",
    "SAMESITE": "Lax",
    "SECURE": not DEBUG,
}
