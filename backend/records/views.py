from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import serializers

from fleetcare.utils import error, garage
from fleetcare.permissions import IsOwner

from datetime import timedelta
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Count, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import ServiceRecord
from .serializers import RecordSerializer

from jobs.models import JobType
from jobs.compatibility import is_service_applicable

from vehicles.models import Vehicle


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsOwner])
@transaction.atomic
def records(r):

    if r.method == 'GET':

        q = ServiceRecord.objects.filter(
            vehicle__owner=r.user
        )

        for k in ['status', 'vehicle']:

            if r.query_params.get(k):

                q = q.filter(
                    **{k: r.query_params[k]}
                )

        return Response(
            RecordSerializer(
                q.order_by(
                    '-collected_on',
                    '-scheduled_for',
                    '-id'
                ),
                many=True
            ).data
        )

    v = get_object_or_404(
        Vehicle,
        pk=r.data.get('vehicle'),
        owner=r.user
    )

    j = get_object_or_404(
        JobType,
        pk=r.data.get('job')
    )

    # Validate vehicle and fuel compatibility.
    if not is_service_applicable(j, v):

        return error(
            f'{j.name} is not compatible with '
            f'your {v.make} {v.model}. '
            'Please select a compatible service.',
            400
        )

    # Prevent duplicate active bookings.
    if ServiceRecord.objects.filter(
        vehicle=v,
        job_type=j,
        status__in=[
            'booked',
            'in_service',
            'ready'
        ]
    ).exists():

        return error(
            'Job already in progress',
            409
        )

    f = serializers.DateField()

    try:

        day = f.run_validation(
            r.data.get('scheduled_for')
        )

    except serializers.ValidationError:

        return error(
            'Valid scheduled date required'
        )

    if day < timezone.localdate():

        return error(
            'Appointment date cannot be in the past.',
            400
        )

    x = ServiceRecord.objects.create(
        vehicle=v,
        job_type=j,
        garage=j.garage,
        scheduled_for=day,
        cost=j.standard_cost,
        job_name=j.name,
        workshop_name=j.workshop_name
    )

    return Response(
        RecordSerializer(x).data,
        201
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsOwner])
def cancel(r, pk):

    x = get_object_or_404(
        ServiceRecord,
        pk=pk,
        vehicle__owner=r.user
    )

    if x.status != 'booked':

        return error(
            'Only booked services can be cancelled'
        )

    x.status = 'cancelled'
    x.save()

    return Response(
        RecordSerializer(x).data
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def queue(r):

    if not garage(r.user):

        return error(
            'Garage access required',
            403
        )

    records = ServiceRecord.objects.filter(
        garage=r.user
    ).order_by('scheduled_for')

    return Response(
        RecordSerializer(
            records,
            many=True
        ).data
    )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def status(r, pk):

    x = get_object_or_404(
        ServiceRecord,
        pk=pk
    )

    if not garage(r.user) or x.garage_id != r.user.id:

        return error(
            'Not your workshop',
            403
        )

    target = r.data.get('status')

    transitions = {
        'booked': 'in_service',
        'in_service': 'ready',
        'ready': 'collected'
    }

    if not target or transitions.get(x.status) != target:

        return error(
            'Invalid status transition'
        )

    if target == 'ready':

        try:

            n = int(
                r.data['odometer_at_service']
            )

            c = Decimal(
                str(r.data['final_cost'])
            )

            if (
                n < x.vehicle.current_odometer
                or not c.is_finite()
                or c < 0
            ):

                raise ValueError

        except (
            KeyError,
            ValueError,
            TypeError,
            InvalidOperation
        ):

            return error(
                'Valid final cost and odometer '
                'at least the current reading are required'
            )

        x.odometer_at_service = n
        x.final_cost = c

        x.vehicle.current_odometer = n
        x.vehicle.save()

    if target == 'collected':

        x.collected_on = timezone.localdate()

    x.status = target
    x.save()

    return Response(
        RecordSerializer(x).data
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard(r):

    if not garage(r.user):

        return error(
            'Garage access required',
            403
        )

    q = ServiceRecord.objects.filter(
        garage=r.user
    )

    c = q.filter(
        status='collected'
    )

    today = timezone.localdate()

    month = c.filter(
        collected_on__year=today.year,
        collected_on__month=today.month
    )

    def total(qs, key):

        return qs.aggregate(
            v=Sum(key)
        )['v'] or Decimal(0)

    quoted = total(c, 'cost')
    final = total(c, 'final_cost')

    counts = {
        s: q.filter(status=s).count()
        for s in [
            'booked',
            'in_service',
            'ready',
            'collected',
            'cancelled'
        ]
    }

    return Response(
        dict(
            total_records=q.count(),

            total_jobs=JobType.objects.filter(
                garage=r.user
            ).count(),

            total_vehicles=q.values(
                'vehicle'
            ).distinct().count(),

            **counts,

            revenue_this_month=(
                f'{total(month, "final_cost"):.2f}'
            ),

            quoted_vs_final_percent=(
                f'{final / quoted * 100 if quoted else 0:.2f}'
            ),

            daily_revenue=[
                dict(
                    date=str(
                        today - timedelta(days=i)
                    ),

                    revenue=str(
                        total(
                            c.filter(
                                collected_on=(
                                    today - timedelta(days=i)
                                )
                            ),
                            'final_cost'
                        )
                    )
                )

                for i in range(6, -1, -1)
            ],

            status_breakdown=counts,

            categories=list(
                JobType.objects.filter(
                    garage=r.user
                ).values(
                    'category'
                ).annotate(
                    count=Count('id')
                )
            ),

            top_jobs=list(
                c.values(
                    'job_name'
                ).annotate(
                    count=Count('id')
                ).order_by('-count')[:5]
            )
        )
    )