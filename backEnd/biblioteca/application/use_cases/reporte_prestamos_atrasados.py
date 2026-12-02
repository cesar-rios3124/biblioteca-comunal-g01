
from biblioteca.domain.repositories.prestamo_repository import (
    PrestamoRepository,
)


class ReportePrestamosAtrasados:

    def __init__(self, repositorio: PrestamoRepository):
        self.repositorio = repositorio

    def ejecutar(self) -> list[dict]:
        self.repositorio.marcar_atrasados()
        return self.repositorio.listar_prestamos_atrasados()
