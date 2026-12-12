from django.conf import settings
from django.db import models


class Notification(models.Model):

    TYPES = [
        ('booking', 'New booking'),
        ('service_started', 'Service started'),
        ('service_ready', 'Service ready'),
        ('service_completed', 'Service completed'),
        ('booking_cancelled', 'Booking cancelled'),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications'
    )

    notification_type = models.CharField(
        max_length=30,
        choices=TYPES
    )

    title = models.CharField(max_length=200)

    message = models.TextField()

    service_record = models.ForeignKey(
        'records.ServiceRecord',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='notifications'
    )

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    read_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:

        ordering = ['-created_at', '-id']

        indexes = [
            models.Index(
                fields=[
                    'recipient',
                    'is_read',
                    '-created_at'
                ]
            )
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    'recipient',
                    'service_record',
                    'notification_type'
                ],
                name='unique_service_notification'
            )
        ]

    def __str__(self):

        return (
            f'{self.recipient.username}: '
            f'{self.title}'
        )