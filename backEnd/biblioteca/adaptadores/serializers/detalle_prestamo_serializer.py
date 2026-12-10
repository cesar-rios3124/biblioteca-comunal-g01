
from rest_framework import serializers


class DetallePrestamoEntradaSerializer(serializers.Serializer):
    """
    Valida los datos recibidos para registrar o modificar
    un detalle de préstamo.
    """

    id_libro = serializers.IntegerField(min_value=1)

    cantidad = serializers.IntegerField(min_value=1)


class DetallePrestamoSalidaSerializer(serializers.Serializer):
    """
    Define los datos que devuelve la API para un detalle.
    """

    id_prestamo = serializers.IntegerField(read_only=True)

    id_libro = serializers.IntegerField(read_only=True)

    cantidad = serializers.IntegerField(read_only=True)


# Alias temporal para mantener compatibilidad con las vistas actuales.
DetallePrestamoSerializer = DetallePrestamoEntradaSerializer
