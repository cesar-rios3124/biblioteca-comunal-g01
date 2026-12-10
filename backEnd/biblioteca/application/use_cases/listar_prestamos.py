
"""
Caso de uso para listar los préstamos de la biblioteca.
Permite buscar y filtrar los préstamos.
"""

from typing import Optional

from biblioteca.domain.repositories.prestamo_repository import PrestamoRepository
from biblioteca.domain.entities import Prestamo


class ListarPrestamos:

    def __init__(self, repositorio: PrestamoRepository):
        self.repositorio = repositorio

    def ejecutar(
        self,
        busqueda: Optional[str] = None,
        estado: Optional[str] = None,
    ) -> list[Prestamo]:

        # Actualizar el estado de los préstamos vencidos.
        self.repositorio.marcar_atrasados()

        # Listar los préstamos aplicando búsqueda y filtro.
        return self.repositorio.listar(
            busqueda=busqueda,
            estado=estado,
        )
