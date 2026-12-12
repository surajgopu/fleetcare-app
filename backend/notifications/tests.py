from datetime import timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from rest_framework.test import APIClient

from users.models import User
from vehicles.models import Vehicle
from jobs.models import JobType
from records.models import ServiceRecord

from .models import Notification

class NotificationTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create_user(
            username='notification_owner',
            password='testpassword123',
            user_type='owner'
        )

        cls.garage = User.objects.create_user(
            username='notification_garage',
            password='testpassword123',
            user_type='garage'
        )

        cls.other_owner = User.objects.create_user(
            username='notification_other',
            password='testpassword123',
            user_type='owner'
        )

        cls.vehicle = Vehicle.objects.create(
            owner=cls.owner,
            registration='TS09NT1234',
            make='Maruti',
            model='Swift',
            vehicle_type='car',
            year=2023,
            fuel='Petrol',
            registered_on=(
                timezone.localdate()
                - timedelta(days=365)
            ),
            current_odometer=20000
        )

        cls.job = JobType.objects.create(
            garage=cls.garage,
            name='Engine oil change',
            workshop_name='Test Workshop',
            category='Periodic Service',
            standard_cost=Decimal('1000.00'),
            interval_km=10000,
            interval_months=6
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(
            user=self.owner
        )

    def book(self):

        return ServiceRecord.objects.create(
            vehicle=self.vehicle,
            garage=self.garage,
            job_type=self.job,
            job_name=self.job.name,
            workshop_name=self.job.workshop_name,
            status='booked',
            scheduled_for=timezone.localdate(),
            cost=Decimal('1000.00')
        )

    def move(self, record, status):

        record.status = status

        if status == 'ready':

            record.final_cost = Decimal('1200.00')

            record.odometer_at_service = 20000

        if status == 'collected':

            record.collected_on = timezone.localdate()

        record.save()

    def test_owner_booking_notification(self):

        record = self.book()

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.owner,
                service_record=record,
                notification_type='booking'
            ).exists()
        )

    def test_garage_booking_notification(self):

        record = self.book()

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.garage,
                service_record=record,
                notification_type='booking'
            ).exists()
        )

    def test_service_started_notification(self):

        record = self.book()

        self.move(record, 'in_service')

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='service_started'
            ).exists()
        )

    def test_ready_notification(self):

        record = self.book()

        self.move(record, 'in_service')

        self.move(record, 'ready')

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='service_ready'
            ).exists()
        )

    def test_completion_notifications(self):

        record = self.book()

        self.move(record, 'in_service')

        self.move(record, 'ready')

        self.move(record, 'collected')

        self.assertEqual(
            Notification.objects.filter(
                service_record=record,
                notification_type='service_completed'
            ).count(),
            2
        )

    def test_cancellation_notifications(self):

        record = self.book()

        self.move(record, 'cancelled')

        self.assertEqual(
            Notification.objects.filter(
                service_record=record,
                notification_type='booking_cancelled'
            ).count(),
            2
        )

    def test_duplicate_notifications_prevented(self):

        record = self.book()

        record.save()

        record.save()

        self.assertEqual(
            Notification.objects.filter(
                service_record=record
            ).count(),
            2
        )

    def test_notification_list(self):

        self.book()

        response = self.client.get(
            '/api/notifications/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['unread_count'],
            1
        )

        self.assertEqual(
            len(response.data['results']),
            1
        )

    def test_mark_notification_read(self):

        self.book()

        notification = Notification.objects.get(
            recipient=self.owner
        )

        response = self.client.patch(
            f'/api/notifications/{notification.id}/read/'
        )

        self.assertEqual(response.status_code, 200)

        notification.refresh_from_db()

        self.assertTrue(notification.is_read)

        self.assertIsNotNone(notification.read_at)

    def test_mark_all_read(self):

        record = self.book()

        self.move(record, 'in_service')

        response = self.client.post(
            '/api/notifications/read-all/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            Notification.objects.filter(
                recipient=self.owner,
                is_read=False
            ).count(),
            0
        )

        self.assertEqual(
            Notification.objects.filter(
                recipient=self.garage,
                is_read=False
            ).count(),
            1
        )

    def test_unread_filter(self):

        self.book()

        Notification.objects.filter(
            recipient=self.owner
        ).update(is_read=True)

        response = self.client.get(
            '/api/notifications/?unread=true'
        )

        self.assertEqual(
            response.data['results'],
            []
        )

    def test_notification_privacy(self):

        self.book()

        self.client.force_authenticate(
            user=self.other_owner
        )

        response = self.client.get(
            '/api/notifications/'
        )

        self.assertEqual(
            response.data['results'],
            []
        )

    def test_cannot_read_another_users_notification(self):

        self.book()

        notification = Notification.objects.get(
            recipient=self.garage
        )

        response = self.client.patch(
            f'/api/notifications/{notification.id}/read/'
        )

        self.assertEqual(response.status_code, 404)

    def test_anonymous_access_denied(self):

        self.client.force_authenticate(user=None)

        response = self.client.get(
            '/api/notifications/'
        )

        self.assertEqual(response.status_code, 401)

    def test_maintenance_reminders(self):

        response = self.client.get(
            '/api/owner/reminders/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['overdue_count'],
            1
        )

    def test_booked_service_excluded_from_reminders(self):

        self.book()

        response = self.client.get(
            '/api/owner/reminders/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['total'],
            0
        )

    def test_garage_cannot_access_owner_reminders(self):

        self.client.force_authenticate(
            user=self.garage
        )

        response = self.client.get(
            '/api/owner/reminders/'
        )

        self.assertEqual(response.status_code, 403)

    def test_reminders_owner_isolation(self):

        self.client.force_authenticate(
            user=self.other_owner
        )

        response = self.client.get(
            '/api/owner/reminders/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['total'],
            0
        )