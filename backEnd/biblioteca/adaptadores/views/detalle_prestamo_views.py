
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from biblioteca.adaptadores.permisos import (
    puede_administrar_libros,
    puede_gestionar_prestamos,
)

from biblioteca.infrastructure.repositories.prestamo_repository_oracle import (
    PrestamoRepositoryOracle,
)
from biblioteca.infrastructure.repositories.detalle_prestamo_repository_oracle import (
    DetallePrestamoRepositoryOracle,
)
from biblioteca.infrastructure.repositories.libro_repository_oracle import (
    LibroRepositoryOracle,
)

from biblioteca.adaptadores.serializers.detalle_prestamo_serializer import (
    DetallePrestamoEntradaSerializer,
    DetallePrestamoSalidaSerializer,
)

from biblioteca.application.use_cases.crear_detalle_prestamo import (
    CrearDetallePrestamo,
)
from biblioteca.application.use_cases.listar_detalles_prestamo import (
    ListarDetallesPrestamo,
)
from biblioteca.application.use_cases.actualizar_detalle_prestamo import (
    ActualizarDetallePrestamo,
)
from biblioteca.application.use_cases.eliminar_detalle_prestamo import (
    EliminarDetallePrestamo,
)

from biblioteca.application.exceptions import (
    PrestamoNoEncontradoError,
    LibroNoEncontradoError,
    DetallePrestamoNoEncontradoError,
    EstadoPrestamoInvalidoError,
    EjemplaresInsuficientesError,
    LimiteLibrosExcedidoError,
)


def respuesta_error(mensaje, codigo, campo=None):
    respuesta = {"mensaje": mensaje}

    if campo:
        respuesta["campo"] = campo

    return Response(respuesta, status=codigo)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def detalles_prestamo(request, id_prestamo):
    prestamo_repo = PrestamoRepositoryOracle()
    detalle_repo = DetallePrestamoRepositoryOracle()
    libro_repo = LibroRepositoryOracle()

    prestamo = prestamo_repo.obtener_por_id(id_prestamo)

    if prestamo is None:
        return respuesta_error(
            "El préstamo no existe.",
            status.HTTP_404_NOT_FOUND,
        )

    if request.method == "GET":
        resultado = ListarDetallesPrestamo(
            detalle_repo
        ).ejecutar(id_prestamo)

        return Response(
            DetallePrestamoSalidaSerializer(
                resultado,
                many=True,
            ).data,
            status=status.HTTP_200_OK,
        )

    if not puede_gestionar_prestamos(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    serializer = DetallePrestamoEntradaSerializer(data=request.data)

    if not serializer.is_valid():
        return respuesta_error(
            "Los datos enviados no son válidos.",
            status.HTTP_400_BAD_REQUEST,
            serializer.errors,
        )

    datos = serializer.validated_data

    try:
        resultado = CrearDetallePrestamo(
            detalle_repo,
            prestamo_repo,
            libro_repo,
        ).ejecutar(
            id_prestamo=id_prestamo,
            id_libro=datos["id_libro"],
            cantidad=datos["cantidad"],
        )

        return Response(
            DetallePrestamoSalidaSerializer(resultado).data,
            status=status.HTTP_201_CREATED,
        )

    except (PrestamoNoEncontradoError, LibroNoEncontradoError) as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except (
        EstadoPrestamoInvalidoError,
        EjemplaresInsuficientesError,
        LimiteLibrosExcedidoError,
    ) as error:
        return respuesta_error(str(error), status.HTTP_409_CONFLICT)

    except ValueError as error:
        return respuesta_error(str(error), status.HTTP_400_BAD_REQUEST)


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def detalle_prestamo(request, id_prestamo, id_libro):
    detalle_repo = DetallePrestamoRepositoryOracle()
    prestamo_repo = PrestamoRepositoryOracle()
    libro_repo = LibroRepositoryOracle()

    if not puede_administrar_libros(request.user):
        return respuesta_error(
            "No tienes permisos para realizar esta acción.",
            status.HTTP_403_FORBIDDEN,
        )

    if request.method == "PUT":
        serializer = DetallePrestamoEntradaSerializer(data=request.data)

        if not serializer.is_valid():
            return respuesta_error(
                "Los datos enviados no son válidos.",
                status.HTTP_400_BAD_REQUEST,
                serializer.errors,
            )

        cantidad = serializer.validated_data["cantidad"]

        try:
            resultado = ActualizarDetallePrestamo(
                detalle_repo,
                prestamo_repo,
                libro_repo,
            ).ejecutar(
                id_prestamo=id_prestamo,
                id_libro=id_libro,
                nueva_cantidad=cantidad,
            )

            return Response(
                DetallePrestamoSalidaSerializer(resultado).data,
                status=status.HTTP_200_OK,
            )

        except (
            PrestamoNoEncontradoError,
            LibroNoEncontradoError,
            DetallePrestamoNoEncontradoError,
        ) as error:
            return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

        except (
            EstadoPrestamoInvalidoError,
            EjemplaresInsuficientesError,
            LimiteLibrosExcedidoError,
        ) as error:
            return respuesta_error(str(error), status.HTTP_409_CONFLICT)

        except ValueError as error:
            return respuesta_error(str(error), status.HTTP_400_BAD_REQUEST)

    try:
        EliminarDetallePrestamo(
            detalle_repo,
            prestamo_repo,
            libro_repo,
        ).ejecutar(id_prestamo, id_libro)

        return Response(status=status.HTTP_204_NO_CONTENT)

    except (
        PrestamoNoEncontradoError,
        LibroNoEncontradoError,
        DetallePrestamoNoEncontradoError,
    ) as error:
        return respuesta_error(str(error), status.HTTP_404_NOT_FOUND)

    except EstadoPrestamoInvalidoError as error:
        return respuesta_error(str(error), status.HTTP_409_CONFLICT)
