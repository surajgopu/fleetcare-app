from rest_framework import serializers
from .models import ServiceRecord

class RecordSerializer(serializers.ModelSerializer):
    job=serializers.IntegerField(source='job_type_id',read_only=True)
    registration=serializers.CharField(source='vehicle.registration',read_only=True)
    class Meta:
        model=ServiceRecord
        fields=['id','vehicle','job','garage','status','scheduled_for','odometer_at_service','cost','final_cost','job_name','workshop_name','collected_on','registration']


