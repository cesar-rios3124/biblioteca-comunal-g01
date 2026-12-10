
from rest_framework import serializers


class PrestamoEntradaSerializer(serializers.Serializer):
    """
    Valida los datos que recibe la API para registrar un préstamo.
    """

    id_socio = serializers.IntegerField(min_value=1)


class DetallePrestamoAnidadoSerializer(serializers.Serializer):
    """
    Información de cada libro incluido en el préstamo.
    """

    id_libro = serializers.IntegerField()
    titulo_libro = serializers.CharField()
    cantidad = serializers.IntegerField(min_value=1)


class PrestamoSalidaSerializer(serializers.Serializer):
    """
    Información completa que devuelve la API.
    """

    id_prestamo = serializers.IntegerField()
    id_socio = serializers.IntegerField()
    nombre_socio = serializers.CharField()
    fecha_prestamo = serializers.DateTimeField()
    fecha_devolucion_esperada = serializers.DateTimeField()
    estado = serializers.CharField()

    detalles = DetallePrestamoAnidadoSerializer(many=True)


# Alias temporal para mantener compatibilidad con las vistas actuales.
PrestamoSerializer = PrestamoSalidaSerializer
