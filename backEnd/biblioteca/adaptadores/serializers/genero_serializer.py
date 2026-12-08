
from rest_framework import serializers


class GeneroEntradaSerializer(serializers.Serializer):
    """
    Valida los datos recibidos para crear o actualizar géneros.
    """

    nombre = serializers.CharField(
        max_length=50,
        allow_blank=False,
        trim_whitespace=True,
    )


class GeneroSalidaSerializer(serializers.Serializer):
    """
    Define los datos que devuelve la API al consultar un género.
    """

    id_genero = serializers.IntegerField(read_only=True)
    nombre = serializers.CharField()


# Compatibilidad temporal con las vistas actuales.
GeneroSerializer = GeneroEntradaSerializer
