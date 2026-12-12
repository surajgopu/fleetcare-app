from datetime import timedelta
from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone

from rest_framework.decorators import (
    api_view,
    permission_classes
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from fleetcare.permissions import IsOwner

from vehicles.models import Vehicle
from vehicles.due import due_list
from vehicles.health import calculate_health_summary

from .models import ServiceRecord
from .serializers import RecordSerializer


ACTIVE_STATUSES = [
    'booked',
    'in_service',
    'ready'
]


def total_spending(queryset):

    return queryset.aggregate(
        total=Sum('final_cost')
    )['total'] or Decimal('0.00')


def serialize_records(queryset):

    return RecordSerializer(
        queryset,
        many=True
    ).data


def monthly_spending(records, today):

    result = []

    for offset in range(5, -1, -1):

        month_index = (
            today.year * 12
            + today.month - 1
            - offset
        )

        year, month = divmod(
            month_index,
            12
        )

        month += 1

        monthly_records = records.filter(
            collected_on__year=year,
            collected_on__month=month
        )

        result.append({
            'month': f'{year}-{month:02d}',
            'amount': str(
                total_spending(monthly_records)
            ),
            'services': monthly_records.count()
        })

    return result


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsOwner])
def owner_dashboard(request):

    today = timezone.localdate()

    vehicles = Vehicle.objects.filter(
        owner=request.user
    ).order_by('id')

    records = ServiceRecord.objects.filter(
        vehicle__owner=request.user
    ).select_related(
        'vehicle',
        'garage',
        'job_type'
    )

    collected = records.filter(
        status='collected'
    )

    active = records.filter(
        status__in=ACTIVE_STATUSES
    )

    upcoming = records.filter(
        status='booked',
        scheduled_for__gte=today,
        scheduled_for__lte=today + timedelta(days=30)
    ).order_by(
        'scheduled_for',
        'id'
    )

    current_month = collected.filter(
        collected_on__year=today.year,
        collected_on__month=today.month
    )

    current_year = collected.filter(
        collected_on__year=today.year
    )

    vehicle_overview = []

    recommendations = []

    overdue_count = 0

    soon_count = 0

    fine_count = 0

    for vehicle in vehicles:

        rows = due_list(
            vehicle,
            today=today
        )

        health = calculate_health_summary(rows)

        overdue_count += health['overdue_count']

        soon_count += health['soon_count']

        fine_count += health['fine_count']

        vehicle_overview.append({

            'id': vehicle.id,

            'registration': vehicle.registration,

            'make': vehicle.make,

            'model': vehicle.model,

            'vehicle_type': vehicle.vehicle_type,

            'fuel': vehicle.fuel,

            'year': vehicle.year,

            'current_odometer': vehicle.current_odometer,

            **health
        })

        active_job_ids = set(
            active.filter(
                vehicle=vehicle
            ).values_list(
                'job_type_id',
                flat=True
            )
        )

        for row in rows:

            if row['urgency'] not in [
                'overdue',
                'soon'
            ]:

                continue

            if row['id'] in active_job_ids:

                continue

            recommendations.append({

                'vehicle_id': vehicle.id,

                'vehicle_name': (
                    f'{vehicle.make} {vehicle.model}'
                ),

                'registration': vehicle.registration,

                'job_id': row['id'],

                'job_name': row['job_name'],

                'urgency': row['urgency'],

                'progress': row['progress'],

                'due_because': row['due_because'],

                'km_remaining': row['km_remaining'],

                'days_remaining': row['days_remaining'],

                'standard_cost': row['standard_cost']
            })

    recommendations.sort(
        key=lambda item: (
            item['urgency'] == 'overdue',
            item['progress']
        ),
        reverse=True
    )

    status_counts = {
        status: records.filter(
            status=status
        ).count()

        for status in [
            'booked',
            'in_service',
            'ready',
            'collected',
            'cancelled'
        ]
    }

    return Response({

        'username': request.user.username,

        'date': str(today),

        'summary': {

            'total_vehicles': len(vehicle_overview),

            'active_services': active.count(),

            'upcoming_appointments': upcoming.count(),

            'completed_services': collected.count(),

            'overdue_maintenance': overdue_count,

            'due_soon_maintenance': soon_count,

            'up_to_date_maintenance': fine_count,

            'total_spending': str(
                total_spending(collected)
            ),

            'monthly_spending': str(
                total_spending(current_month)
            ),

            'yearly_spending': str(
                total_spending(current_year)
            )
        },

        'status_counts': status_counts,

        'vehicles': vehicle_overview,

        'active_services': serialize_records(
            active.order_by(
                'scheduled_for',
                'id'
            )
        ),

        'upcoming_appointments': serialize_records(
            upcoming[:10]
        ),

        'recent_activity': serialize_records(
            records.order_by('-id')[:8]
        ),

        'priority_maintenance': recommendations[:8],

        'spending_trend': monthly_spending(
            collected,
            today
        )
    })