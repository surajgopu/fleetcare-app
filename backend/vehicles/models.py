from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator

class Vehicle(models.Model):
    owner=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE)
    registration=models.CharField(max_length=30,unique=True)
    make=models.CharField(max_length=80)
    model=models.CharField(max_length=80)
    year=models.PositiveIntegerField()
    fuel=models.CharField(max_length=30)
    registered_on=models.DateField()
    current_odometer=models.PositiveIntegerField(default=0)
    odometer_updated_on=models.DateField(auto_now=True)
    def __str__(self): return self.registration


