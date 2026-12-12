from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.decorators import (
    api_view,
    permission_classes
)

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from fleetcare.permissions import IsOwner

from vehicles.models import Vehicle
from records.models import ServiceRecord
from vehicles.due import due_list

from .models import Notification
from .serializers import NotificationSerializer

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notification_list(request):

    notifications = Notification.objects.filter(
        recipient=request.user
    )

    unread_count = notifications.filter(
        is_read=False
    ).count()

    unread_only = (
        request.query_params.get('unread') == 'true'
    )

    if unread_only:

        notifications = notifications.filter(
            is_read=False
        )

    total = notifications.count()

    try:

        page = int(
            request.query_params.get('page', 1)
        )

    except (ValueError, TypeError):

        return Response(
            {'detail': 'Invalid page number.'},
            status=400
        )

    if page < 1:

        return Response(
            {'detail': 'Invalid page number.'},
            status=400
        )

    page_size = 20

    start = (page - 1) * page_size

    end = start + page_size

    serializer = NotificationSerializer(
        notifications[start:end],
        many=True
    )

    return Response({
        'unread_count': unread_count,
        'count': total,
        'page': page,
        'has_next': end < total,
        'results': serializer.data
    })

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def mark_read(request, pk):

    notification = get_object_or_404(
        Notification,
        pk=pk,
        recipient=request.user
    )

    if not notification.is_read:

        notification.is_read = True

        notification.read_at = timezone.now()

        notification.save(
            update_fields=[
                'is_read',
                'read_at'
            ]
        )

    return Response(
        NotificationSerializer(notification).data
    )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_read(request):

    updated = Notification.objects.filter(
        recipient=request.user,
        is_read=False
    ).update(
        is_read=True,
        read_at=timezone.now()
    )

    return Response({
        'message': 'All notifications marked as read.',
        'updated': updated,
        'unread_count': 0
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated, IsOwner])
def maintenance_reminders(request):

    vehicles = Vehicle.objects.filter(
        owner=request.user
    )

    reminders = []

    today = timezone.localdate()

    for vehicle in vehicles:

        rows = due_list(
            vehicle,
            today=today
        )

        active_job_ids = set(
            ServiceRecord.objects.filter(
                vehicle=vehicle,
                status__in=[
                    'booked',
                    'in_service',
                    'ready'
                ]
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

            reminders.append({
                'vehicle_id': vehicle.id,
                'vehicle_name': (
                    f'{vehicle.make} {vehicle.model}'
                ),
                'registration': vehicle.registration,
                'vehicle_type': vehicle.vehicle_type,
                'job_id': row['id'],
                'job_name': row['job_name'],
                'urgency': row['urgency'],
                'progress': row['progress'],
                'due_because': row['due_because'],
                'km_remaining': row['km_remaining'],
                'days_remaining': row['days_remaining'],
                'standard_cost': row['standard_cost']
            })

    reminders.sort(
        key=lambda item: (
            item['urgency'] == 'overdue',
            item['progress']
        ),
        reverse=True
    )

    return Response({
        'total': len(reminders),

        'overdue_count': sum(
            reminder['urgency'] == 'overdue'
            for reminder in reminders
        ),

        'soon_count': sum(
            reminder['urgency'] == 'soon'
            for reminder in reminders
        ),

        'results': reminders
    })