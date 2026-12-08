
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from biblioteca.adaptadores.permisos import puede_administrar_libros

from biblioteca.infrastructure.repositories.genero_repository_oracle import (
    GeneroRepositoryOracle,
)

from biblioteca.adaptadores.serializers.genero_serializer import (
    GeneroEntradaSerializer,
    GeneroSalidaSerializer,
)

from biblioteca.application.use_cases.crear_genero import CrearGenero
from biblioteca.application.use_cases.listar_generos import ListarGeneros
from biblioteca.application.use_cases.actualizar_genero import ActualizarGenero
from biblioteca.application.use_cases.eliminar_genero import EliminarGenero

from biblioteca.application.exceptions import (
    GeneroNoEncontradoError,
    GeneroDuplicadoError,
)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def generos(request):
    repositorio = GeneroRepositoryOracle()

    if request.method == "GET":
        resultado = ListarGeneros(repositorio).ejecutar()

        # Búsqueda por nombre
        busqueda = request.query_params.get("search", "").strip()

        if busqueda:
            resultado = [
                genero for genero in resultado
                if busqueda.lower() in genero.nombre.lower()
            ]

        # Paginación
        paginador = PageNumberPagination()
        pagina = paginador.paginate_queryset(resultado, request)

        datos = GeneroSalidaSerializer(pagina, many=True).data

        return paginador.get_paginated_response(datos)

    if not puede_administrar_libros(request.user):
        return Response(
            {"error": "No tienes permisos para realizar esta acción."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = GeneroEntradaSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        resultado = CrearGenero(repositorio).ejecutar(
            **serializer.validated_data
        )

        return Response(
            GeneroSalidaSerializer(resultado).data,
            status=status.HTTP_201_CREATED,
        )

    except GeneroDuplicadoError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_409_CONFLICT,
        )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def genero_detalle(request, id_genero):
    repositorio = GeneroRepositoryOracle()

    if request.method == "GET":
        genero = repositorio.obtener_por_id(id_genero)

        if genero is None:
            return Response(
                {"error": "Género no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            GeneroSalidaSerializer(genero).data,
            status=status.HTTP_200_OK,
        )

    if not puede_administrar_libros(request.user):
        return Response(
            {"error": "No tienes permisos para realizar esta acción."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "PUT":
        serializer = GeneroEntradaSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            resultado = ActualizarGenero(repositorio).ejecutar(
                id_genero=id_genero,
                **serializer.validated_data,
            )

            return Response(
                GeneroSalidaSerializer(resultado).data,
                status=status.HTTP_200_OK,
            )

        except GeneroNoEncontradoError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_404_NOT_FOUND,
            )

        except GeneroDuplicadoError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_409_CONFLICT,
            )

    try:
        EliminarGenero(repositorio).ejecutar(id_genero)

        return Response(status=status.HTTP_204_NO_CONTENT)

    except GeneroNoEncontradoError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_404_NOT_FOUND,
        )

    except ValueError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_409_CONFLICT,
        )
