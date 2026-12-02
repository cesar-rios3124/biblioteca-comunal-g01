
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


class EsAdministradorBiblioteca(BasePermission):
    def has_permission(self, request, view):
        return (
            es_superusuario(request.user)
            or pertenece_a(request.user, "Administrador de Biblioteca")
        )


class EsAsistente(BasePermission):
    def has_permission(self, request, view):
        return (
            es_superusuario(request.user)
            or pertenece_a(request.user, "Asistente")
        )


def puede_administrar_libros(user):
    return (
        es_superusuario(user)
        or pertenece_a(user, "Bibliotecario")
        or pertenece_a(user, "Administrador de Biblioteca")
    )


def puede_gestionar_prestamos(user):
    return (
        es_superusuario(user)
        or pertenece_a(user, "Bibliotecario")
        or pertenece_a(user, "Administrador de Biblioteca")
        or pertenece_a(user, "Asistente")
    )
