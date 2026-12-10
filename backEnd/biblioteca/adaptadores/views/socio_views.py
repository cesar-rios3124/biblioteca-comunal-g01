
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from biblioteca.adaptadores.permisos import puede_administrar_libros

from biblioteca.infrastructure.repositories.socio_repository_oracle import (
    SocioRepositoryOracle,
)

from biblioteca.adaptadores.serializers.socio_serializer import (
    SocioEntradaSerializer,
    SocioSalidaSerializer,
)

from biblioteca.application.use_cases.crear_socio import CrearSocio
from biblioteca.application.use_cases.listar_socios import ListarSocios
from biblioteca.application.use_cases.actualizar_socio import ActualizarSocio
from biblioteca.application.use_cases.eliminar_socio import EliminarSocio

from biblioteca.application.exceptions import (
    RutDuplicadoError,
    SocioNoEncontradoError,
)


class SocioPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


def respuesta_error(mensaje, codigo, campo=None):
    respuesta = {"mensaje": mensaje}

    if campo is not None:
        respuesta["campo"] = campo

    return Response(respuesta, status=codigo)


def convertir_filtro_activo(valor):
    if valor is None or valor == "":
        return None

    valor = valor.lower().strip()

    if valor in ["true", "1", "activo"]:
        return True

    if valor in ["false", "0", "inactivo"]:
        return False

    return "invalido"


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def socios(request):
    repositorio = SocioRepositoryOracle()

    if request.method == "GET":
        busqueda = request.query_params.get("search")
        activo = convertir_filtro_activo(
            request.query_params.get("activo")
        )

        if activo == "invalido":
            return respuesta_error(
                "El filtro activo debe ser true, false, 1 o 0.",
                status.HTTP_400_BAD_REQUEST,
                "activo",
            )

        resultado = ListarSocios(repositorio).ejecutar(
            busqueda=busqueda,
            activo=activo,
        )

        paginador = SocioPagination()
        pagina = paginador.paginate_queryset(resultado, request)

        serializer = SocioSalidaSerializer(pagina, many=True)

        return paginador.get_paginated_response(serializer.data)

    if not puede_administrar_libros(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    serializer = SocioEntradaSerializer(data=request.data)

    if not serializer.is_valid():
        return respuesta_error(
            "Los datos enviados no son válidos.",
            status.HTTP_400_BAD_REQUEST,
            serializer.errors,
        )

    datos = serializer.validated_data.copy()
    datos.pop("activo", None)

    try:
        resultado = CrearSocio(repositorio).ejecutar(**datos)

        return Response(
            SocioSalidaSerializer(resultado).data,
            status=status.HTTP_201_CREATED,
        )

    except RutDuplicadoError as error:
        return respuesta_error(
            str(error),
            status.HTTP_409_CONFLICT,
            "rut",
        )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def socio_detalle(request, id_socio):
    repositorio = SocioRepositoryOracle()

    if request.method == "GET":
        socio = repositorio.obtener_por_id(id_socio)

        if socio is None:
            return respuesta_error(
                "Socio no encontrado.",
                status.HTTP_404_NOT_FOUND,
            )

        return Response(
            SocioSalidaSerializer(socio).data,
            status=status.HTTP_200_OK,
        )

    if not puede_administrar_libros(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    if request.method == "PUT":
        serializer = SocioEntradaSerializer(data=request.data)

        if not serializer.is_valid():
            return respuesta_error(
                "Los datos enviados no son válidos.",
                status.HTTP_400_BAD_REQUEST,
                serializer.errors,
            )

        datos = serializer.validated_data.copy()
        datos.pop("id_socio", None)

        try:
            resultado = ActualizarSocio(repositorio).ejecutar(
                id_socio=id_socio,
                **datos,
            )

            if resultado is None:
                return respuesta_error(
                    "No se encontró el socio para actualizar.",
                    status.HTTP_404_NOT_FOUND,
                )

            return Response(
                SocioSalidaSerializer(resultado).data,
                status=status.HTTP_200_OK,
            )

        except SocioNoEncontradoError as error:
            return respuesta_error(
                str(error),
                status.HTTP_404_NOT_FOUND,
            )

        except RutDuplicadoError as error:
            return respuesta_error(
                str(error),
                status.HTTP_409_CONFLICT,
                "rut",
            )

    try:
        EliminarSocio(repositorio).ejecutar(id_socio)

        return Response(status=status.HTTP_204_NO_CONTENT)

    except SocioNoEncontradoError as error:
        return respuesta_error(
            str(error),
            status.HTTP_404_NOT_FOUND,
        )

    except ValueError as error:
        return respuesta_error(
            str(error),
            status.HTTP_409_CONFLICT,
        )
