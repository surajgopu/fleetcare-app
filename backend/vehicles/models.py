from django.db import models
from django.conf import settings

from .utils import normalize_registration


class Vehicle(models.Model):

    VEHICLE_TYPES = [
        ('car', 'Car'),
        ('scooter', 'Scooter'),
        ('motorcycle', 'Motorcycle'),
        ('suv', 'SUV'),
        ('van', 'Van'),
        ('truck', 'Truck'),
        ('other', 'Other')
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )

    registration = models.CharField(
        max_length=30,
        unique=True
    )

    make = models.CharField(max_length=80)

    model = models.CharField(max_length=80)

    vehicle_type = models.CharField(
        max_length=20,
        choices=VEHICLE_TYPES,
        default='other'
    )

    year = models.PositiveIntegerField()

    fuel = models.CharField(max_length=30)

    registered_on = models.DateField()

    current_odometer = models.PositiveIntegerField(
        default=0
    )

    odometer_updated_on = models.DateField(
        auto_now=True
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    registration__regex=r'\A[A-Z0-9]+\Z'
                ),
                name='vehicle_registration_normalized'
            )
        ]

    def save(self, *args, **kwargs):

        self.registration = normalize_registration(
            self.registration
        )

        super().save(*args, **kwargs)

    def __str__(self):
        return self.registration