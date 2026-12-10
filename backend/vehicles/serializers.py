from rest_framework import serializers
from .models import Vehicle

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model=Vehicle
        fields='__all__'
        read_only_fields=['owner','odometer_updated_on']
    def validate_current_odometer(self,value):
        if self.instance and value<self.instance.current_odometer:
            raise serializers.ValidationError(f'The odometer reads {self.instance.current_odometer:,} km. A new reading cannot be lower.')
        return value


