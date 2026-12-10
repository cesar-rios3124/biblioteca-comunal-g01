
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from biblioteca.adaptadores.permisos import (
    puede_administrar_libros,
    puede_gestionar_prestamos,
)

from biblioteca.infrastructure.repositories.prestamo_repository_oracle import (
    PrestamoRepositoryOracle,
)
from biblioteca.infrastructure.repositories.socio_repository_oracle import (
    SocioRepositoryOracle,
)
from biblioteca.infrastructure.repositories.detalle_prestamo_repository_oracle import (
    DetallePrestamoRepositoryOracle,
)
from biblioteca.infrastructure.repositories.libro_repository_oracle import (
    LibroRepositoryOracle,
)

from biblioteca.adaptadores.serializers.prestamo_serializer import (
    PrestamoEntradaSerializer,
    PrestamoSalidaSerializer,
)
from biblioteca.adaptadores.serializers.detalle_prestamo_serializer import (
    DetallePrestamoEntradaSerializer,
)

from biblioteca.application.use_cases.crear_prestamo import CrearPrestamo
from biblioteca.application.use_cases.listar_prestamos import ListarPrestamos
from biblioteca.application.use_cases.actualizar_prestamo import ActualizarPrestamo
from biblioteca.application.use_cases.eliminar_prestamo import EliminarPrestamo
from biblioteca.application.use_cases.devolver_prestamo import DevolverPrestamo

from biblioteca.application.exceptions import (
    SocioNoEncontradoError,
    SocioInactivoError,
    SocioConPrestamoAtrasadoError,
    PrestamoNoEncontradoError,
    LibroNoEncontradoError,
    EjemplaresInsuficientesError,
    EstadoPrestamoInvalidoError,
    LimiteLibrosExcedidoError,
)


def respuesta_error(mensaje, codigo, campo=None):
    datos = {"mensaje": mensaje}

    if campo:
        datos["campo"] = campo

    return Response(datos, status=codigo)


def representar_prestamo(
    prestamo,
    socio_repo,
    detalle_repo,
    libro_repo,
):
    socio = socio_repo.obtener_por_id(prestamo.id_socio)
    detalles = detalle_repo.listar_por_prestamo(prestamo.id_prestamo)

    detalles_salida = []

    for detalle in detalles:
        libro = libro_repo.obtener_por_id(detalle.id_libro)

        detalles_salida.append({
            "id_libro": detalle.id_libro,
            "titulo_libro": libro.titulo,
            "cantidad": detalle.cantidad,
        })

    datos = {
        "id_prestamo": prestamo.id_prestamo,
        "id_socio": prestamo.id_socio,
        "nombre_socio": socio.nombre,
        "fecha_prestamo": prestamo.fecha_prestamo,
        "fecha_devolucion_esperada": prestamo.fecha_devolucion_esperada,
        "estado": prestamo.estado,
        "detalles": detalles_salida,
    }

    return PrestamoSalidaSerializer(datos).data


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def prestamos(request):
    prestamo_repo = PrestamoRepositoryOracle()
    socio_repo = SocioRepositoryOracle()
    detalle_repo = DetallePrestamoRepositoryOracle()
    libro_repo = LibroRepositoryOracle()

    # LISTAR, BUSCAR, FILTRAR Y PAGINAR PRÉSTAMOS
    if request.method == "GET":

        busqueda = request.query_params.get("search")
        estado = request.query_params.get("estado")

        estados_validos = ["activo", "atrasado", "devuelto"]

        if estado and estado.lower() not in estados_validos:
            return respuesta_error(
                "El estado debe ser activo, atrasado o devuelto.",
                status.HTTP_400_BAD_REQUEST,
                "estado",
            )

        resultado = ListarPrestamos(prestamo_repo).ejecutar(
            busqueda=busqueda,
            estado=estado,
        )

        paginador = PageNumberPagination()
        pagina = paginador.paginate_queryset(resultado, request)

        datos = [
            representar_prestamo(
                prestamo,
                socio_repo,
                detalle_repo,
                libro_repo,
            )
            for prestamo in pagina
        ]

        return paginador.get_paginated_response(datos)

    # CREAR PRÉSTAMO
    if not puede_gestionar_prestamos(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    serializer_socio = PrestamoEntradaSerializer(data=request.data)

    if not serializer_socio.is_valid():
        return respuesta_error(
            "Los datos del préstamo no son válidos.",
            status.HTTP_400_BAD_REQUEST,
            "id_socio",
        )

    detalles = request.data.get("detalles")

    if not isinstance(detalles, list) or not detalles:
        return respuesta_error(
            "Debe incluir al menos un libro en el préstamo.",
            status.HTTP_400_BAD_REQUEST,
            "detalles",
        )

    serializer_detalles = DetallePrestamoEntradaSerializer(
        data=detalles,
        many=True,
    )

    if not serializer_detalles.is_valid():
        return Response(
            {
                "mensaje": "Los datos de los libros no son válidos.",
                "campo": "detalles",
                "errores": serializer_detalles.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        resultado = CrearPrestamo(
            prestamo_repo,
            socio_repo,
            detalle_repo,
            libro_repo,
        ).ejecutar(
            id_socio=serializer_socio.validated_data["id_socio"],
            detalles=[
                (detalle["id_libro"], detalle["cantidad"])
                for detalle in serializer_detalles.validated_data
            ],
        )

        datos = representar_prestamo(
            resultado,
            socio_repo,
            detalle_repo,
            libro_repo,
        )

        return Response(datos, status=status.HTTP_201_CREATED)

    except SocioNoEncontradoError as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except LibroNoEncontradoError as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except (
        SocioInactivoError,
        SocioConPrestamoAtrasadoError,
        EjemplaresInsuficientesError,
        LimiteLibrosExcedidoError,
        EstadoPrestamoInvalidoError,
        ValueError,
    ) as error:
        return respuesta_error(str(error), status.HTTP_409_CONFLICT)


# CONSULTAR, ACTUALIZAR Y ELIMINAR UN PRÉSTAMO
@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def prestamo_detalle(request, id_prestamo):
    prestamo_repo = PrestamoRepositoryOracle()
    socio_repo = SocioRepositoryOracle()
    detalle_repo = DetallePrestamoRepositoryOracle()
    libro_repo = LibroRepositoryOracle()

    if request.method == "GET":
        prestamo = prestamo_repo.obtener_por_id(id_prestamo)

        if prestamo is None:
            return respuesta_error(
                "El préstamo no existe.",
                status.HTTP_404_NOT_FOUND,
            )

        datos = representar_prestamo(
            prestamo,
            socio_repo,
            detalle_repo,
            libro_repo,
        )

        return Response(datos, status=status.HTTP_200_OK)

    if not puede_administrar_libros(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    if request.method == "PUT":
        fecha = request.data.get("fecha_devolucion_esperada")

        if not fecha:
            return respuesta_error(
                "Debe indicar la fecha de devolución esperada.",
                status.HTTP_400_BAD_REQUEST,
                "fecha_devolucion_esperada",
            )

        try:
            fecha_validada = serializers.DateTimeField().run_validation(fecha)

        except serializers.ValidationError as error:
            return Response(
                {
                    "mensaje": "La fecha de devolución no es válida.",
                    "campo": "fecha_devolucion_esperada",
                    "errores": error.detail,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            resultado = ActualizarPrestamo(prestamo_repo).ejecutar(
                id_prestamo,
                fecha_validada,
            )

            datos = representar_prestamo(
                resultado,
                socio_repo,
                detalle_repo,
                libro_repo,
            )

            return Response(datos, status=status.HTTP_200_OK)

        except PrestamoNoEncontradoError as error:
            return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

        except EstadoPrestamoInvalidoError as error:
            return respuesta_error(str(error), status.HTTP_409_CONFLICT)

    try:
        EliminarPrestamo(prestamo_repo, detalle_repo).ejecutar(id_prestamo)

        return Response(status=status.HTTP_204_NO_CONTENT)

    except PrestamoNoEncontradoError as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except ValueError as error:
        return respuesta_error(str(error), status.HTTP_409_CONFLICT)


# DEVOLVER PRÉSTAMO
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def devolver_prestamo(request, id_prestamo):
    if not puede_gestionar_prestamos(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    prestamo_repo = PrestamoRepositoryOracle()
    detalle_repo = DetallePrestamoRepositoryOracle()
    libro_repo = LibroRepositoryOracle()
    socio_repo = SocioRepositoryOracle()

    try:
        resultado = DevolverPrestamo(
            prestamo_repo,
            detalle_repo,
            libro_repo,
        ).ejecutar(id_prestamo)

        datos = representar_prestamo(
            resultado,
            socio_repo,
            detalle_repo,
            libro_repo,
        )

        return Response(datos, status=status.HTTP_200_OK)

    except PrestamoNoEncontradoError as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except LibroNoEncontradoError as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except EstadoPrestamoInvalidoError as error:
        return respuesta_error(str(error), status.HTTP_409_CONFLICT)
