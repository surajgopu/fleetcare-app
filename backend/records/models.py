from django.db import models
from django.conf import settings

from vehicles.models import Vehicle
from jobs.models import JobType


class ServiceRecord(models.Model):

    vehicle = models.ForeignKey(
        Vehicle,
        on_delete=models.PROTECT
    )

    job_type = models.ForeignKey(
        JobType,
        null=True,
        on_delete=models.SET_NULL
    )

    garage = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )

    status = models.CharField(
        max_length=20,
        default='booked',
        choices=[
            (x, x) for x in [
                'booked',
                'in_service',
                'ready',
                'collected',
                'cancelled'
            ]
        ]
    )

    scheduled_for = models.DateField()

    odometer_at_service = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    cost = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    final_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )

    job_name = models.CharField(max_length=160)

    workshop_name = models.CharField(max_length=160)

    collected_on = models.DateField(
        null=True,
        blank=True
    )