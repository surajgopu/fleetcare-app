from collections import Counter
from datetime import timedelta
from decimal import Decimal

from django.utils import timezone
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from fleetcare.permissions import IsGarage
from jobs.models import JobType
from users.models import User

from .models import ServiceRecord
from .serializers import RecordSerializer


STATUSES = [
    'booked',
    'in_service',
    'ready',
    'collected',
    'cancelled'
]

ACTIVE_STATUSES = [
    'booked',
    'in_service',
    'ready'
]


def workshop_records(user):

    return ServiceRecord.objects.filter(
        garage=user
    ).select_related(
        'vehicle',
        'vehicle__owner',
        'job_type'
    )


def revenue(records):

    return sum(
        (
            record.final_cost
            if record.final_cost is not None
            else record.cost
        )
        for record in records
    ) if records else Decimal('0.00')


def serialize_workshop_record(record):

    data = dict(RecordSerializer(record).data)

    data.update({
        'customer_id': record.vehicle.owner_id,
        'customer_name': record.vehicle.owner.username,
        'vehicle_name': (
            f'{record.vehicle.make} '
            f'{record.vehicle.model}'
        ),
        'vehicle_type': record.vehicle.vehicle_type,
        'current_odometer': record.vehicle.current_odometer
    })

    return data


def customer_summary(records):

    customers = {}

    for record in records:

        owner = record.vehicle.owner

        if owner.id not in customers:

            customers[owner.id] = {
                'id': owner.id,
                'username': owner.username,
                'vehicle_ids': set(),
                'registrations': set(),
                'total_services': 0,
                'completed_services': 0,
                'active_services': 0,
                'cancelled_services': 0,
                'total_spending': Decimal('0.00'),
                'last_visit': None
            }

        customer = customers[owner.id]

        customer['vehicle_ids'].add(
            record.vehicle_id
        )

        customer['registrations'].add(
            record.vehicle.registration
        )

        customer['total_services'] += 1

        if record.status in ACTIVE_STATUSES:

            customer['active_services'] += 1

        elif record.status == 'cancelled':

            customer['cancelled_services'] += 1

        elif record.status == 'collected':

            customer['completed_services'] += 1

            customer['total_spending'] += (
                record.final_cost
                if record.final_cost is not None
                else record.cost
            )

            if record.collected_on:

                previous = customer['last_visit']

                if (
                    previous is None
                    or record.collected_on > previous
                ):
                    customer['last_visit'] = record.collected_on

    result = []

    for customer in customers.values():

        customer['total_vehicles'] = len(
            customer.pop('vehicle_ids')
        )

        customer['registrations'] = sorted(
            customer['registrations']
        )

        customer['total_spending'] = str(
            customer['total_spending']
        )

        result.append(customer)

    return sorted(
        result,
        key=lambda customer: customer['username'].lower()
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsGarage])
def customers(request):

    records = list(
        workshop_records(request.user)
    )

    result = customer_summary(records)

    search = request.query_params.get(
        'search', ''
    ).strip().lower()

    normalized_search = ''.join(
        character
        for character in search
        if not character.isspace()
        and character != '-'
    )

    if search:

        result = [
            customer
            for customer in result
            if search in customer['username'].lower()
            or (
                normalized_search
                and any(
                    normalized_search in registration.lower()
                    for registration in customer['registrations']
                )
            )
        ]

    return Response(result)


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsGarage])
def customer_detail(request, pk):

    records = list(
        workshop_records(request.user)
        .filter(vehicle__owner_id=pk)
        .order_by('-id')
    )

    if not records:

        return Response(
            {'detail': 'Customer not found.'},
            status=404
        )

    customer = customer_summary(records)[0]

    vehicles = {}

    for record in records:

        vehicle = record.vehicle

        if vehicle.id not in vehicles:

            vehicles[vehicle.id] = {
                'id': vehicle.id,
                'registration': vehicle.registration,
                'make': vehicle.make,
                'model': vehicle.model,
                'vehicle_type': vehicle.vehicle_type,
                'fuel': vehicle.fuel,
                'year': vehicle.year,
                'total_services': 0,
                'completed_services': 0
            }

        vehicles[vehicle.id]['total_services'] += 1

        if record.status == 'collected':

            vehicles[vehicle.id]['completed_services'] += 1

    return Response({
        'customer': customer,
        'vehicles': list(vehicles.values()),
        'service_history': [
            serialize_workshop_record(record)
            for record in records
        ]
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsGarage])
def enhanced_dashboard(request):

    today = timezone.localdate()

    records = list(
        workshop_records(request.user)
        .order_by('-id')
    )

    collected = [
        record
        for record in records
        if record.status == 'collected'
    ]

    active = [
        record
        for record in records
        if record.status in ACTIVE_STATUSES
    ]

    today_appointments = [
        record
        for record in active
        if record.scheduled_for == today
    ]

    upcoming = sorted(
        [
            record
            for record in records
            if record.status == 'booked'
            and today < record.scheduled_for
            <= today + timedelta(days=30)
        ],
        key=lambda record: record.scheduled_for
    )

    overdue_bookings = [
        record
        for record in records
        if record.status == 'booked'
        and record.scheduled_for < today
    ]

    daily_records = [
        record
        for record in collected
        if record.collected_on == today
    ]

    monthly_records = [
        record
        for record in collected
        if record.collected_on
        and record.collected_on.year == today.year
        and record.collected_on.month == today.month
    ]

    yearly_records = [
        record
        for record in collected
        if record.collected_on
        and record.collected_on.year == today.year
    ]

    counts = {
        status: sum(
            record.status == status
            for record in records
        )
        for status in STATUSES
    }

    total_records = len(records)

    completion_rate = round(
        len(collected) / total_records * 100,
        1
    ) if total_records else 0

    customer_data = customer_summary(records)

    returning_customers = sum(
        customer['completed_services'] >= 2
        for customer in customer_data
    )

    daily_revenue = []

    for offset in range(6, -1, -1):

        day = today - timedelta(days=offset)

        day_records = [
            record
            for record in collected
            if record.collected_on == day
        ]

        daily_revenue.append({
            'date': str(day),
            'revenue': str(revenue(day_records)),
            'services': len(day_records)
        })

    monthly_revenue = []

    for offset in range(5, -1, -1):

        month_index = (
            today.year * 12
            + today.month - 1
            - offset
        )

        year, month = divmod(month_index, 12)

        month += 1

        month_records = [
            record
            for record in collected
            if record.collected_on
            and record.collected_on.year == year
            and record.collected_on.month == month
        ]

        monthly_revenue.append({
            'month': f'{year}-{month:02d}',
            'revenue': str(revenue(month_records)),
            'services': len(month_records)
        })

    popular_jobs = Counter(
        record.job_name
        for record in collected
    )

    jobs = JobType.objects.filter(
        garage=request.user
    )

    return Response({

        'username': request.user.username,

        'date': str(today),

        'summary': {
            'total_customers': len(customer_data),

            'returning_customers': returning_customers,

            'total_vehicles': len({
                record.vehicle_id
                for record in records
            }),

            'total_records': total_records,

            'total_jobs': jobs.count(),

            'active_services': len(active),

            'completed_services': len(collected),

            'ready_for_collection': counts['ready'],

            'today_appointments': len(today_appointments),

            'upcoming_appointments': len(upcoming),

            'overdue_bookings': len(overdue_bookings),

            'completion_rate': completion_rate,

            'revenue_today': str(revenue(daily_records)),

            'revenue_this_month': str(revenue(monthly_records)),

            'revenue_this_year': str(revenue(yearly_records)),

            'total_revenue': str(revenue(collected))
        },

        'status_breakdown': counts,

        'daily_revenue': daily_revenue,

        'monthly_revenue': monthly_revenue,

        'top_jobs': [
            {
                'job_name': name,
                'count': count
            }
            for name, count in popular_jobs.most_common(5)
        ],

        'categories': list(
            jobs.values('category')
            .annotate(count=Count('id'))
            .order_by('-count', 'category')
        ),

        'today_appointments': [
            serialize_workshop_record(record)
            for record in today_appointments
        ],

        'upcoming_appointments': [
            serialize_workshop_record(record)
            for record in upcoming[:10]
        ],

        'overdue_bookings': [
            serialize_workshop_record(record)
            for record in overdue_bookings
        ],

        'active_services': [
            serialize_workshop_record(record)
            for record in active
        ],

        'recent_activity': [
            serialize_workshop_record(record)
            for record in records[:10]
        ]
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsGarage])
def enhanced_queue(request):

    records = workshop_records(
        request.user
    ).order_by('scheduled_for', 'id')

    status = request.query_params.get('status')

    search = request.query_params.get(
        'search', ''
    ).strip()

    if status:

        if status not in STATUSES:

            return Response(
                {'detail': 'Invalid service status.'},
                status=400
            )

        records = records.filter(status=status)

    if search:

        registration_search = ''.join(
            character
            for character in search
            if not character.isspace()
            and character != '-'
        )

        condition = (
            Q(job_name__icontains=search)
            | Q(vehicle__owner__username__icontains=search)
            | Q(vehicle__make__icontains=search)
            | Q(vehicle__model__icontains=search)
        )

        if registration_search:

            condition |= Q(
                vehicle__registration__icontains=registration_search
            )

        records = records.filter(condition)

    return Response([
        serialize_workshop_record(record)
        for record in records
    ])