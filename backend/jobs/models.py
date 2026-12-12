from django.db import models
from django.conf import settings
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator
)

class JobType(models.Model):

    name = models.CharField(max_length=160)

    workshop_name = models.CharField(max_length=160)

    category = models.CharField(max_length=80)

    standard_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    interval_km = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1)]
    )

    interval_months = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1)]
    )

    rating = models.DecimalField(
        max_digits=2,
        decimal_places=1,
        default=4,
        validators=[
            MinValueValidator(3),
            MaxValueValidator(5)
        ]
    )

    imageUrl = models.URLField(blank=True)

    is_authorised_only = models.BooleanField(
        default=False
    )

    garage = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )

    applicable_vehicle_types = models.JSONField(
        default=list,
        blank=True
    )

    applicable_fuels = models.JSONField(
        default=list,
        blank=True
    )

    include_in_maintenance = models.BooleanField(
        default=True
    )

    def __str__(self):
        return self.name