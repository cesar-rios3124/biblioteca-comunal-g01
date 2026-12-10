
from rest_framework.permissions import BasePermission


def es_superusuario(user):
    return user.is_authenticated and user.is_superuser


def pertenece_a(user, grupo):
    return (
        user.is_authenticated
        and (
            user.is_superuser
            or user.groups.filter(name=grupo).exists()
        )
    )


class EsBibliotecario(BasePermission):
    def has_permission(self, request, view):
        return (
            es_superusuario(request.user)
            or pertenece_a(request.user, "Bibliotecario")
        )


class EsAsistente(BasePermission):
    def has_permission(self, request, view):
        return (
            es_superusuario(request.user)
            or pertenece_a(request.user, "Asistente")
        )


def puede_administrar_libros(user):
    """
    Bibliotecario puede administrar libros.
    Asistente no puede editar ni eliminar libros.
    """
    return (
        es_superusuario(user)
        or pertenece_a(user, "Bibliotecario")
    )


def puede_gestionar_prestamos(user):
    """
    Bibliotecario y Asistente pueden registrar
    préstamos y devoluciones.
    """
    return (
        es_superusuario(user)
        or pertenece_a(user, "Bibliotecario")
        or pertenece_a(user, "Asistente")
    )
