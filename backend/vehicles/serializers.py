import re

from django.utils import timezone
from rest_framework import serializers

from .models import Vehicle
from .utils import normalize_registration


class VehicleSerializer(serializers.ModelSerializer):

    registration = serializers.CharField(
        max_length=30,
        validators=[]
    )

    class Meta:
        model = Vehicle
        fields = '__all__'

        read_only_fields = [
            'owner',
            'odometer_updated_on'
        ]

    def validate_registration(self, value):

        value = normalize_registration(value)

        if not value:
            raise serializers.ValidationError(
                'Registration number is required.'
            )

        if not re.fullmatch(r'[A-Z0-9]+', value):
            raise serializers.ValidationError(
                'Registration number must contain '
                'only letters and numbers.'
            )

        vehicles = Vehicle.objects.filter(
            registration=value
        )

        if self.instance:
            vehicles = vehicles.exclude(
                pk=self.instance.pk
            )

        if vehicles.exists():
            raise serializers.ValidationError(
                'A vehicle with this registration number '
                'already exists.'
            )

        return value

    def validate_make(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'Vehicle brand is required.'
            )

        return value

    def validate_model(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'Vehicle model is required.'
            )

        return value

    def validate_year(self, value):

        current_year = timezone.localdate().year

        if value < 1886 or value > current_year:
            raise serializers.ValidationError(
                f'Manufacturing year must be between '
                f'1886 and {current_year}.'
            )

        return value

    def validate_fuel(self, value):

        allowed_fuels = [
            'Petrol',
            'Diesel',
            'Electric',
            'Hybrid',
            'CNG'
        ]

        value = value.strip().title()

        if value.upper() == 'CNG':
            value = 'CNG'

        if value not in allowed_fuels:
            raise serializers.ValidationError(
                'Select a valid fuel type.'
            )

        return value

    def validate_registered_on(self, value):

        if value > timezone.localdate():
            raise serializers.ValidationError(
                'Registration date cannot be in the future.'
            )

        return value

    def validate_current_odometer(self, value):

        if value < 0:
            raise serializers.ValidationError(
                'Odometer reading cannot be negative.'
            )

        if (
            self.instance
            and value < self.instance.current_odometer
        ):
            raise serializers.ValidationError(
                f'The odometer reads '
                f'{self.instance.current_odometer:,} km. '
                f'A new reading cannot be lower.'
            )

        return value