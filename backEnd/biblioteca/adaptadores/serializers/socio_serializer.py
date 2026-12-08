
from rest_framework import serializers
import re


class SocioEntradaSerializer(serializers.Serializer):
    """
    Valida los datos que recibe la API para crear o actualizar socios.
    """

    rut = serializers.CharField(max_length=12)
    nombre = serializers.CharField(max_length=100)
    email = serializers.EmailField()
    telefono = serializers.CharField(max_length=20)
    activo = serializers.BooleanField(required=False)

    def validate_rut(self, value):
        """
        Valida el formato y dígito verificador del RUT chileno.
        Acepta RUT con o sin puntos.
        """

        rut = value.strip().upper()

        if not re.fullmatch(r"\d{1,2}(?:\.?\d{3}){2}-[\dK]", rut):
            raise serializers.ValidationError(
                "El RUT debe tener un formato válido. Ejemplo: 12.345.678-5."
            )

        rut_limpio = rut.replace(".", "").replace("-", "")
        cuerpo = rut_limpio[:-1]
        digito_verificador = rut_limpio[-1]

        suma = 0
        multiplicador = 2

        for digito in reversed(cuerpo):
            suma += int(digito) * multiplicador
            multiplicador = 2 if multiplicador == 7 else multiplicador + 1

        resultado = 11 - (suma % 11)

        if resultado == 11:
            esperado = "0"
        elif resultado == 10:
            esperado = "K"
        else:
            esperado = str(resultado)

        if digito_verificador != esperado:
            raise serializers.ValidationError(
                "El dígito verificador del RUT no es válido."
            )

        return rut


class SocioSalidaSerializer(serializers.Serializer):
    """
    Define los datos que devuelve la API al consultar un socio.
    """

    id_socio = serializers.IntegerField(read_only=True)
    rut = serializers.CharField()
    nombre = serializers.CharField()
    email = serializers.EmailField()
    telefono = serializers.CharField()
    activo = serializers.BooleanField()


# Compatibilidad temporal con las vistas antiguas.
SocioSerializer = SocioEntradaSerializer
