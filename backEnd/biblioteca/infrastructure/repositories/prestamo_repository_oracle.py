
from django.db import connections

from biblioteca.domain.entities import Prestamo
from biblioteca.domain.repositories.prestamo_repository import PrestamoRepository


class PrestamoRepositoryOracle(PrestamoRepository):

    def guardar(self, prestamo: Prestamo) -> Prestamo:
        with connections["negocio"].cursor() as cursor:
            id_prestamo = cursor.var(int)

            cursor.execute(
                """
                INSERT INTO PRESTAMOS (
                    ID_SOCIO,
                    FECHA_PRESTAMO,
                    FECHA_DEVOLUCION_ESPERADA,
                    ESTADO
                )
                VALUES (%s, %s, %s, %s)
                RETURNING ID_PRESTAMO INTO %s
                """,
                [
                    prestamo.id_socio,
                    prestamo.fecha_prestamo,
                    prestamo.fecha_devolucion_esperada,
                    prestamo.estado,
                    id_prestamo,
                ],
            )

            valor_id = id_prestamo.getvalue()
            prestamo.id_prestamo = (
                valor_id[0] if isinstance(valor_id, list) else valor_id
            )

        return prestamo

    def obtener_por_id(self, id_prestamo: int):
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    ID_PRESTAMO,
                    ID_SOCIO,
                    FECHA_PRESTAMO,
                    FECHA_DEVOLUCION_ESPERADA,
                    ESTADO
                FROM PRESTAMOS
                WHERE ID_PRESTAMO = %s
                """,
                [id_prestamo],
            )

            fila = cursor.fetchone()

        if fila is None:
            return None

        return Prestamo(
            id_prestamo=fila[0],
            id_socio=fila[1],
            fecha_prestamo=fila[2],
            fecha_devolucion_esperada=fila[3],
            estado=fila[4],
        )

    def listar(
        self,
        busqueda: str = None,
        estado: str = None,
    ) -> list[Prestamo]:

        consulta = """
            SELECT
                P.ID_PRESTAMO,
                P.ID_SOCIO,
                P.FECHA_PRESTAMO,
                P.FECHA_DEVOLUCION_ESPERADA,
                P.ESTADO
            FROM PRESTAMOS P
            INNER JOIN SOCIOS S
                ON S.ID_SOCIO = P.ID_SOCIO
        """

        condiciones = []
        parametros = []

        if busqueda and busqueda.strip():
            termino = busqueda.strip()

            condiciones.append("""
                (
                    TO_CHAR(P.ID_PRESTAMO) LIKE %s
                    OR UPPER(S.RUT) LIKE UPPER(%s)
                    OR UPPER(S.NOMBRE) LIKE UPPER(%s)
                )
            """)

            parametros.extend([
                f"%{termino}%",
                f"%{termino}%",
                f"%{termino}%",
            ])

        if estado:
            condiciones.append("LOWER(P.ESTADO) = LOWER(%s)")
            parametros.append(estado.strip())

        if condiciones:
            consulta += " WHERE " + " AND ".join(condiciones)

        consulta += " ORDER BY P.ID_PRESTAMO DESC"

        with connections["negocio"].cursor() as cursor:
            cursor.execute(consulta, parametros)
            filas = cursor.fetchall()

        return [
            Prestamo(
                id_prestamo=fila[0],
                id_socio=fila[1],
                fecha_prestamo=fila[2],
                fecha_devolucion_esperada=fila[3],
                estado=fila[4],
            )
            for fila in filas
        ]

    def listar_por_socio(self, id_socio: int):
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    ID_PRESTAMO,
                    ID_SOCIO,
                    FECHA_PRESTAMO,
                    FECHA_DEVOLUCION_ESPERADA,
                    ESTADO
                FROM PRESTAMOS
                WHERE ID_SOCIO = %s
                ORDER BY ID_PRESTAMO
                """,
                [id_socio],
            )

            filas = cursor.fetchall()

        return [
            Prestamo(
                id_prestamo=fila[0],
                id_socio=fila[1],
                fecha_prestamo=fila[2],
                fecha_devolucion_esperada=fila[3],
                estado=fila[4],
            )
            for fila in filas
        ]

    def actualizar(self, prestamo: Prestamo) -> Prestamo:
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                UPDATE PRESTAMOS
                SET
                    ID_SOCIO = %s,
                    FECHA_PRESTAMO = %s,
                    FECHA_DEVOLUCION_ESPERADA = %s,
                    ESTADO = %s
                WHERE ID_PRESTAMO = %s
                """,
                [
                    prestamo.id_socio,
                    prestamo.fecha_prestamo,
                    prestamo.fecha_devolucion_esperada,
                    prestamo.estado,
                    prestamo.id_prestamo,
                ],
            )

            if cursor.rowcount == 0:
                return None

        return prestamo

    def marcar_atrasados(self) -> int:
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                UPDATE PRESTAMOS
                SET ESTADO = 'atrasado'
                WHERE ESTADO = 'activo'
                  AND FECHA_DEVOLUCION_ESPERADA <
                      CAST(SYS_EXTRACT_UTC(SYSTIMESTAMP) AS TIMESTAMP)
                """
            )

            return cursor.rowcount

    def listar_libros_mas_prestados(self) -> list[dict]:
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                SELECT *
                FROM (
                    SELECT
                        L.ID_LIBRO,
                        L.TITULO,
                        L.AUTOR,
                        SUM(D.CANTIDAD) AS TOTAL_PRESTAMOS
                    FROM DETALLE_PRESTAMO D
                    INNER JOIN LIBROS L
                        ON L.ID_LIBRO = D.ID_LIBRO
                    GROUP BY
                        L.ID_LIBRO,
                        L.TITULO,
                        L.AUTOR
                    ORDER BY
                        TOTAL_PRESTAMOS DESC,
                        L.TITULO ASC
                )
                WHERE ROWNUM <= 5
                """
            )

            filas = cursor.fetchall()

        return [
            {
                "id_libro": fila[0],
                "titulo": fila[1],
                "autor": fila[2],
                "total_prestamos": fila[3],
            }
            for fila in filas
        ]

    def listar_prestamos_atrasados(self) -> list[dict]:
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    P.ID_PRESTAMO,
                    P.ID_SOCIO,
                    S.NOMBRE,
                    P.FECHA_PRESTAMO,
                    P.FECHA_DEVOLUCION_ESPERADA,
                    P.ESTADO
                FROM PRESTAMOS P
                INNER JOIN SOCIOS S
                    ON S.ID_SOCIO = P.ID_SOCIO
                WHERE P.ESTADO = 'atrasado'
                ORDER BY P.FECHA_DEVOLUCION_ESPERADA ASC
                """
            )

            filas = cursor.fetchall()

        return [
            {
                "id_prestamo": fila[0],
                "id_socio": fila[1],
                "nombre_socio": fila[2],
                "fecha_prestamo": fila[3],
                "fecha_devolucion_esperada": fila[4],
                "estado": fila[5],
            }
            for fila in filas
        ]

    def eliminar(self, id_prestamo: int) -> bool:
        with connections["negocio"].cursor() as cursor:
            cursor.execute(
                """
                DELETE FROM PRESTAMOS
                WHERE ID_PRESTAMO = %s
                """,
                [id_prestamo],
            )

            return cursor.rowcount > 0
