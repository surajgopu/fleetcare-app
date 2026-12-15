from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from rest_framework import serializers
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from fleetcare.permissions import IsOwner

from jobs.models import JobType
from jobs.compatibility import is_service_applicable

from vehicles.models import Vehicle

from .models import ServiceRecord
from .serializers import RecordSerializer


ACTIVE_STATUSES = [
    "booked",
    "in_service",
    "ready",
]


class BulkBookingSerializer(serializers.Serializer):

    vehicle = serializers.IntegerField(
        min_value=1
    )

    jobs = serializers.ListField(
        child=serializers.IntegerField(
            min_value=1
        ),
        min_length=1,
        max_length=20,
    )

    scheduled_for = serializers.DateField()

    def validate_jobs(self, value):

        if len(value) != len(set(value)):
            raise serializers.ValidationError(
                "Duplicate services are not allowed."
            )

        return value

    def validate_scheduled_for(self, value):

        if value < timezone.localdate():
            raise serializers.ValidationError(
                "Appointment date cannot be in the past."
            )

        return value


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsOwner])
@transaction.atomic
def bulk_booking(request):

    serializer = BulkBookingSerializer(
        data=request.data
    )

    serializer.is_valid(
        raise_exception=True
    )

    data = serializer.validated_data

    vehicle = Vehicle.objects.select_for_update().filter(
        pk=data["vehicle"],
        owner=request.user,
    ).first()

    if vehicle is None:

        return Response(
            {
                "detail": "Vehicle not found."
            },
            status=404,
        )

    job_ids = data["jobs"]

    job_map = JobType.objects.in_bulk(
        job_ids
    )

    if len(job_map) != len(job_ids):

        return Response(
            {
                "detail": "One or more services were not found."
            },
            status=404,
        )

    jobs = [
        job_map[job_id]
        for job_id in job_ids
    ]

    primary_job = jobs[0]

    for job in jobs:

        if job.garage_id != primary_job.garage_id:

            return Response(
                {
                    "detail": (
                        "All selected services must "
                        "belong to the same garage."
                    )
                },
                status=400,
            )

        if not is_service_applicable(
            job,
            vehicle,
        ):

            return Response(
                {
                    "detail": (
                        f"{job.name} is not compatible "
                        "with your selected vehicle."
                    )
                },
                status=400,
            )

    wash_packages = [
        job
        for job in jobs
        if (
            job.category == "Vehicle Wash"
            and job.name.lower().startswith(
                ("basic ", "full ", "premium ")
            )
            and job.name.lower().endswith(" wash")
        )
    ]

    if len(wash_packages) > 1:

        return Response(
            {
                "detail": (
                    "Select only one basic, full "
                    "or premium wash package."
                )
            },
            status=400,
        )

    existing = ServiceRecord.objects.filter(
        vehicle=vehicle,
        job_type_id__in=job_ids,
        status__in=ACTIVE_STATUSES,
    )

    if existing.exists():

        names = list(
            existing.values_list(
                "job_name",
                flat=True,
            )
        )

        return Response(
            {
                "detail": (
                    "Active bookings already exist for: "
                    + ", ".join(names)
                )
            },
            status=409,
        )

    bookings = []

    total_cost = Decimal("0.00")

    for job in jobs:

        booking = ServiceRecord.objects.create(
            vehicle=vehicle,
            job_type=job,
            garage=job.garage,
            status="booked",
            scheduled_for=data["scheduled_for"],
            cost=job.standard_cost,
            job_name=job.name,
            workshop_name=job.workshop_name,
        )

        bookings.append(booking)

        total_cost += job.standard_cost

    return Response(
        {
            "message": (
                f"{len(bookings)} service(s) "
                "booked successfully."
            ),
            "booking_count": len(bookings),
            "total_cost": str(total_cost),
            "bookings": RecordSerializer(
                bookings,
                many=True,
            ).data,
        },
        status=201,
    )