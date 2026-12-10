
from rest_framework import serializers


class LibroEntradaSerializer(serializers.Serializer):
    """
    Valida los datos recibidos para crear o actualizar libros.
    """

    isbn = serializers.CharField(max_length=20)
    titulo = serializers.CharField(
        max_length=150,
        allow_blank=False,
        trim_whitespace=True,
    )
    autor = serializers.CharField(
        max_length=100,
        allow_blank=False,
        trim_whitespace=True,
    )
    anio = serializers.IntegerField()
    id_genero = serializers.IntegerField(min_value=1)
    ejemplares_disponibles = serializers.IntegerField(min_value=0)


class LibroSalidaSerializer(serializers.Serializer):
    """
    Define los datos que devuelve la API al consultar un libro.
    """

    id_libro = serializers.IntegerField(read_only=True)
    isbn = serializers.CharField()
    titulo = serializers.CharField()
    autor = serializers.CharField()
    anio = serializers.IntegerField()
    id_genero = serializers.IntegerField()
    ejemplares_disponibles = serializers.IntegerField()


# Compatibilidad temporal con las vistas actuales.
LibroSerializer = LibroEntradaSerializer
