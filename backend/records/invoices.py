from decimal import Decimal

from django.shortcuts import get_object_or_404

from rest_framework.decorators import (
    api_view,
    permission_classes
)

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import ServiceRecord


def accessible_records(user):

    records = ServiceRecord.objects.select_related(
        'vehicle',
        'vehicle__owner',
        'garage'
    )

    if user.user_type == 'owner':

        return records.filter(
            vehicle__owner=user
        )

    if user.user_type == 'garage':

        return records.filter(
            garage=user
        )

    return records.none()


def serialize_invoice(record):

    adjustment = (
        record.final_cost - record.cost
    )

    return {
        'id': record.id,

        'invoice_number': f'FC-{record.id:06d}',

        'customer_name': (
            record.vehicle.owner.username
        ),

        'garage_name': record.garage.username,

        'workshop_name': record.workshop_name,

        'vehicle_name': (
            f'{record.vehicle.make} '
            f'{record.vehicle.model}'
        ),

        'registration': record.vehicle.registration,

        'vehicle_type': record.vehicle.vehicle_type,

        'job_name': record.job_name,

        'scheduled_for': record.scheduled_for,

        'collected_on': record.collected_on,

        'odometer': record.odometer_at_service,

        'quoted_cost': str(record.cost),

        'final_cost': str(record.final_cost),

        'price_adjustment': str(adjustment),

        'status': record.status,

        'currency': 'INR'
    }


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def invoice_list(request):

    records = accessible_records(
        request.user
    ).filter(
        status='collected',
        final_cost__isnull=False
    ).order_by(
        '-collected_on',
        '-id'
    )

    results = [
        serialize_invoice(record)
        for record in records
    ]

    total = sum(
        (record.final_cost for record in records),
        Decimal('0.00')
    )

    return Response({
        'count': len(results),
        'total_service_charges': str(total),
        'results': results
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def invoice_detail(request, pk):

    record = get_object_or_404(
        accessible_records(request.user),
        pk=pk
    )

    if record.status != 'collected':

        return Response({
            'detail': (
                'Invoices are available only '
                'after vehicle collection.'
            )
        }, status=409)

    if record.final_cost is None:

        return Response({
            'detail': (
                'The final service cost '
                'has not been recorded.'
            )
        }, status=409)

    return Response(
        serialize_invoice(record)
    )