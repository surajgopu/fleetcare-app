from rest_framework import serializers
from .models import JobType

class JobSerializer(serializers.ModelSerializer):
    class Meta:
        model=JobType
        fields='__all__'
        read_only_fields=['garage']


