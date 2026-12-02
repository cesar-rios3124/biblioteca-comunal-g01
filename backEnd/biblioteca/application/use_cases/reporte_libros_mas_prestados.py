
from biblioteca.domain.repositories.prestamo_repository import (
    PrestamoRepository,
)


class ReporteLibrosMasPrestados:

    def __init__(self, repositorio: PrestamoRepository):
        self.repositorio = repositorio

    def ejecutar(self) -> list[dict]:
        return self.repositorio.listar_libros_mas_prestados()
