
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from biblioteca.infrastructure.repositories.prestamo_repository_oracle import (
    PrestamoRepositoryOracle,
)

from biblioteca.application.use_cases.reporte_libros_mas_prestados import (
    ReporteLibrosMasPrestados,
)

from biblioteca.application.use_cases.reporte_prestamos_atrasados import (
    ReportePrestamosAtrasados,
)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def reporte_libros_mas_prestados(request):
    repositorio = PrestamoRepositoryOracle()

    try:
        resultado = ReporteLibrosMasPrestados(
            repositorio
        ).ejecutar()

        return Response(resultado, status=status.HTTP_200_OK)

    except Exception:
        return Response(
            {"error": "No fue posible generar el reporte de libros más prestados."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def reporte_prestamos_atrasados(request):
    repositorio = PrestamoRepositoryOracle()

    try:
        resultado = ReportePrestamosAtrasados(
            repositorio
        ).ejecutar()

        return Response(resultado, status=status.HTTP_200_OK)

    except Exception:
        return Response(
            {"error": "No fue posible generar el reporte de préstamos atrasados."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
