
"""
Caso de uso para listar y filtrar los socios de la biblioteca.
"""

from biblioteca.domain.repositories.socio_repository import SocioRepository
from biblioteca.domain.entities import Socio


class ListarSocios:

    def __init__(self, repositorio: SocioRepository):
        self.repositorio = repositorio

    def ejecutar(
        self,
        busqueda: str = None,
        activo: bool = None,
    ) -> list[Socio]:
        return self.repositorio.listar(
            busqueda=busqueda,
            activo=activo,
        )
