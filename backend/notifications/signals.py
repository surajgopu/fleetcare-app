from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver

from records.models import ServiceRecord

from .models import Notification

def notify(record, recipient, event, title, message):

    Notification.objects.get_or_create(
        recipient=recipient,
        service_record=record,
        notification_type=event,
        defaults={
            'title': title,
            'message': message
        }
    )

@receiver(pre_save, sender=ServiceRecord)
def remember_previous_status(sender, instance, **kwargs):

    instance._previous_status = None

    if instance.pk:

        instance._previous_status = (
            sender.objects.filter(pk=instance.pk)
            .values_list('status', flat=True)
            .first()
        )

@receiver(post_save, sender=ServiceRecord)
def create_service_notifications(
    sender,
    instance,
    created,
    raw=False,
    **kwargs
):

    if raw:
        return

    record = instance

    previous_status = getattr(
        record,
        '_previous_status',
        None
    )

    if not created and previous_status == record.status:
        return

    owner = record.vehicle.owner

    garage = record.garage

    vehicle_name = (
        f'{record.vehicle.make} '
        f'{record.vehicle.model}'
    )

    registration = record.vehicle.registration

    service = record.job_name

    if record.status == 'booked' and created:

        notify(
            record,
            owner,
            'booking',
            'Booking confirmed',
            (
                f'Your {service} appointment for '
                f'{vehicle_name} ({registration}) '
                f'is scheduled for {record.scheduled_for}.'
            )
        )

        notify(
            record,
            garage,
            'booking',
            'New service booking',
            (
                f'{owner.username} booked {service} '
                f'for {vehicle_name} ({registration}) '
                f'on {record.scheduled_for}.'
            )
        )

    elif not created and record.status == 'in_service':

        notify(
            record,
            owner,
            'service_started',
            'Service started',
            (
                f'Your {vehicle_name} is now being '
                f'serviced. Service: {service}.'
            )
        )

    elif not created and record.status == 'ready':

        notify(
            record,
            owner,
            'service_ready',
            'Vehicle ready for collection',
            (
                f'Your {vehicle_name} is ready '
                f'for collection. Final service cost: '
                f'INR {record.final_cost}.'
            )
        )

    elif not created and record.status == 'collected':

        notify(
            record,
            owner,
            'service_completed',
            'Service completed',
            (
                f'{service} for your {vehicle_name} '
                f'has been completed. Your service '
                f'invoice is now available.'
            )
        )

        notify(
            record,
            garage,
            'service_completed',
            'Vehicle collected',
            (
                f'{owner.username} collected '
                f'{vehicle_name} ({registration}).'
            )
        )

    elif not created and record.status == 'cancelled':

        notify(
            record,
            owner,
            'booking_cancelled',
            'Booking cancelled',
            (
                f'Your {service} booking for '
                f'{vehicle_name} has been cancelled.'
            )
        )

        notify(
            record,
            garage,
            'booking_cancelled',
            'Service booking cancelled',
            (
                f'{owner.username} cancelled '
                f'the {service} booking for '
                f'{vehicle_name} ({registration}).'
            )
        )