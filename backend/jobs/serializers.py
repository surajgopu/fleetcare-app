from rest_framework import serializers

from .models import JobType
from vehicles.models import Vehicle

class JobSerializer(serializers.ModelSerializer):

    applicable_vehicle_types = serializers.ListField(
        child=serializers.ChoiceField(
            choices=Vehicle.VEHICLE_TYPES
        ),
        required=False,
        allow_empty=True
    )

    applicable_fuels = serializers.ListField(
        child=serializers.ChoiceField(
            choices=[
                'Petrol',
                'Diesel',
                'Electric',
                'Hybrid',
                'CNG'
            ]
        ),
        required=False,
        allow_empty=True
    )

    class Meta:
        model = JobType
        fields = '__all__'
        read_only_fields = ['garage']

    def validate_applicable_vehicle_types(self, value):
        return list(dict.fromkeys(value))

    def validate_applicable_fuels(self, value):
        return list(dict.fromkeys(value))