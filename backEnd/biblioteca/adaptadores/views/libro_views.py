from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from biblioteca.adaptadores.permisos import puede_administrar_libros

from biblioteca.infrastructure.repositories.libro_repository_oracle import (
    LibroRepositoryOracle,
)

from biblioteca.adaptadores.serializers.libro_serializer import (
    LibroEntradaSerializer,
    LibroSalidaSerializer,
)

from biblioteca.application.use_cases.crear_libro import CrearLibro
from biblioteca.application.use_cases.listar_libros import ListarLibros
from biblioteca.application.use_cases.actualizar_libro import ActualizarLibro
from biblioteca.application.use_cases.eliminar_libro import EliminarLibro

from biblioteca.application.exceptions import (
    LibroNoEncontradoError,
    IsbnDuplicadoError,
)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def libros(request):
    repositorio = LibroRepositoryOracle()

    if request.method == "GET":
        resultado = ListarLibros(repositorio).ejecutar()

        # Búsqueda por ISBN, título o autor
        busqueda = request.query_params.get("search", "").strip().lower()

        if busqueda:
            resultado = [
                libro for libro in resultado
                if busqueda in libro.isbn.lower()
                or busqueda in libro.titulo.lower()
                or busqueda in libro.autor.lower()
            ]

        # Filtro por género
        id_genero = request.query_params.get("id_genero")

        if id_genero:
            try:
                id_genero = int(id_genero)

                resultado = [
                    libro for libro in resultado
                    if libro.id_genero == id_genero
                ]

            except ValueError:
                return Response(
                    {"error": "El parámetro id_genero debe ser un número."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # Paginación
        paginador = PageNumberPagination()
        paginador.page_size = 10
        paginador.page_size_query_param = "page_size"
        paginador.max_page_size = 100

        pagina = paginador.paginate_queryset(resultado, request)

        datos = LibroSalidaSerializer(pagina, many=True).data

        return paginador.get_paginated_response(datos)

    # Permisos para registrar libros
    if not puede_administrar_libros(request.user):
        return Response(
            {"error": "No tienes permisos para realizar esta acción."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = LibroEntradaSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        resultado = CrearLibro(repositorio).ejecutar(
            **serializer.validated_data
        )

        return Response(
            LibroSalidaSerializer(resultado).data,
            status=status.HTTP_201_CREATED,
        )

    except IsbnDuplicadoError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_409_CONFLICT,
        )


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def libro_detalle(request, id_libro):
    repositorio = LibroRepositoryOracle()

    if request.method == "GET":
        libro = repositorio.obtener_por_id(id_libro)

        if libro is None:
            return Response(
                {"error": "El libro no existe."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            LibroSalidaSerializer(libro).data,
            status=status.HTTP_200_OK,
        )

    # Permisos para actualizar o eliminar libros
    if not puede_administrar_libros(request.user):
        return Response(
            {"error": "No tienes permisos para realizar esta acción."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "PUT":
        serializer = LibroEntradaSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            resultado = ActualizarLibro(repositorio).ejecutar(
                id_libro=id_libro,
                **serializer.validated_data,
            )

            if resultado is None:
                return Response(
                    {"error": "El libro no existe."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            return Response(
                LibroSalidaSerializer(resultado).data,
                status=status.HTTP_200_OK,
            )

        except LibroNoEncontradoError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_404_NOT_FOUND,
            )

        except IsbnDuplicadoError as error:
            return Response(
                {"error": str(error)},
                status=status.HTTP_409_CONFLICT,
            )

    try:
        EliminarLibro(repositorio).ejecutar(id_libro)

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )

    except LibroNoEncontradoError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_404_NOT_FOUND,
        )

    except ValueError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_409_CONFLICT,
        )