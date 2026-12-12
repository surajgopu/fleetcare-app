from datetime import timedelta
from decimal import Decimal
from io import StringIO

from django.core.management import call_command
from django.utils import timezone

from rest_framework.test import APITestCase

from users.models import User
from vehicles.models import Vehicle
from jobs.models import JobType
from records.models import ServiceRecord


class OwnerDashboardTests(APITestCase):

    endpoint = '/api/owner/dashboard/'

    @classmethod
    def setUpTestData(cls):

        call_command(
            'seed_jobs',
            stdout=StringIO()
        )

        cls.owner = User.objects.get(
            username='Devika'
        )

        cls.garage = User.objects.get(
            username='Suresh'
        )

        cls.car = Vehicle.objects.get(
            registration='TS09EK4412'
        )

        cls.job = JobType.objects.get(
            name='Cabin filter'
        )

        cls.today = timezone.localdate()

    def setUp(self):

        self.client.force_authenticate(
            user=self.owner
        )

    def create_booking(
        self,
        status='booked',
        days=1
    ):

        return ServiceRecord.objects.create(

            vehicle=self.car,

            job_type=self.job,

            garage=self.garage,

            status=status,

            scheduled_for=(
                self.today + timedelta(days=days)
            ),

            cost=self.job.standard_cost,

            job_name=self.job.name,

            workshop_name=self.job.workshop_name
        )

    def test_owner_dashboard_access(self):

        response = self.client.get(
            self.endpoint
        )

        self.assertEqual(
            response.status_code,
            200
        )

    def test_anonymous_access_denied(self):

        self.client.force_authenticate(
            user=None
        )

        response = self.client.get(
            self.endpoint
        )

        self.assertEqual(
            response.status_code,
            401
        )

    def test_garage_access_denied(self):

        self.client.force_authenticate(
            user=self.garage
        )

        response = self.client.get(
            self.endpoint
        )

        self.assertEqual(
            response.status_code,
            403
        )

    def test_dashboard_vehicle_count(self):

        data = self.client.get(
            self.endpoint
        ).data

        self.assertEqual(
            data['summary']['total_vehicles'],
            2
        )

    def test_vehicle_health_included(self):

        data = self.client.get(
            self.endpoint
        ).data

        for vehicle in data['vehicles']:

            self.assertIn(
                'health_score',
                vehicle
            )

            self.assertIn(
                'overdue_count',
                vehicle
            )

    def test_maintenance_counts_consistent(self):

        data = self.client.get(
            self.endpoint
        ).data

        overdue = sum(
            vehicle['overdue_count']
            for vehicle in data['vehicles']
        )

        self.assertEqual(
            data['summary']['overdue_maintenance'],
            overdue
        )

    def test_active_booking_count(self):

        self.create_booking()

        data = self.client.get(
            self.endpoint
        ).data

        self.assertEqual(
            data['summary']['active_services'],
            1
        )

    def test_cancelled_booking_not_active(self):

        self.create_booking(
            status='cancelled'
        )

        data = self.client.get(
            self.endpoint
        ).data

        self.assertEqual(
            data['summary']['active_services'],
            0
        )

    def test_ready_service_is_active(self):

        self.create_booking(
            status='ready'
        )

        data = self.client.get(
            self.endpoint
        ).data

        self.assertEqual(
            data['summary']['active_services'],
            1
        )

    def test_upcoming_appointment(self):

        booking = self.create_booking(
            days=5
        )

        data = self.client.get(
            self.endpoint
        ).data

        ids = [
            item['id']
            for item in data['upcoming_appointments']
        ]

        self.assertIn(
            booking.id,
            ids
        )

    def test_appointment_beyond_30_days(self):

        booking = self.create_booking(
            days=40
        )

        data = self.client.get(
            self.endpoint
        ).data

        ids = [
            item['id']
            for item in data['upcoming_appointments']
        ]

        self.assertNotIn(
            booking.id,
            ids
        )

    def test_spending_only_counts_collected(self):

        before = Decimal(
            self.client.get(
                self.endpoint
            ).data['summary']['total_spending']
        )

        booking = self.create_booking(
            status='ready'
        )

        booking.final_cost = Decimal('2000.00')

        booking.save(
            update_fields=['final_cost']
        )

        after = Decimal(
            self.client.get(
                self.endpoint
            ).data['summary']['total_spending']
        )

        self.assertEqual(
            before,
            after
        )

    def test_collected_service_updates_spending(self):

        before = Decimal(
            self.client.get(
                self.endpoint
            ).data['summary']['total_spending']
        )

        booking = self.create_booking(
            status='collected',
            days=0
        )

        booking.final_cost = Decimal('2000.00')

        booking.collected_on = self.today

        booking.save(
            update_fields=[
                'final_cost',
                'collected_on'
            ]
        )

        after = Decimal(
            self.client.get(
                self.endpoint
            ).data['summary']['total_spending']
        )

        self.assertEqual(
            after,
            before + Decimal('2000.00')
        )

    def test_six_month_spending_trend(self):

        data = self.client.get(
            self.endpoint
        ).data

        self.assertEqual(
            len(data['spending_trend']),
            6
        )

    def test_priority_recommendation_limit(self):

        data = self.client.get(
            self.endpoint
        ).data

        self.assertLessEqual(
            len(data['priority_maintenance']),
            8
        )

    def test_active_job_excluded_from_recommendations(self):

        self.create_booking()

        data = self.client.get(
            self.endpoint
        ).data

        for item in data['priority_maintenance']:

            self.assertFalse(

                item['vehicle_id'] == self.car.id

                and

                item['job_id'] == self.job.id
            )

    def test_new_owner_has_empty_dashboard(self):

        new_owner = User.objects.create_user(
            username='NewOwner',
            password='testpassword123',
            user_type='owner'
        )

        self.client.force_authenticate(
            user=new_owner
        )

        data = self.client.get(
            self.endpoint
        ).data

        self.assertEqual(
            data['summary']['total_vehicles'],
            0
        )

        self.assertEqual(
            data['summary']['active_services'],
            0
        )

        self.assertEqual(
            Decimal(
                data['summary']['total_spending']
            ),
            Decimal('0')
        )

        self.assertEqual(
            data['vehicles'],
            []
        )

        self.assertEqual(
            data['recent_activity'],
            []
        )

    def test_owner_cannot_view_other_owner_records(self):

        other_owner = User.objects.create_user(
            username='OtherOwner',
            password='testpassword123',
            user_type='owner'
        )

        vehicle = Vehicle.objects.create(

            owner=other_owner,

            registration='TS09ZZ1234',

            make='Toyota',

            model='Fortuner',

            vehicle_type='suv',

            year=2024,

            fuel='Diesel',

            registered_on=self.today,

            current_odometer=10000
        )

        booking = ServiceRecord.objects.create(

            vehicle=vehicle,

            job_type=self.job,

            garage=self.garage,

            status='booked',

            scheduled_for=self.today,

            cost=self.job.standard_cost,

            job_name=self.job.name,

            workshop_name=self.job.workshop_name
        )

        data = self.client.get(
            self.endpoint
        ).data

        vehicle_ids = [
            item['id']
            for item in data['vehicles']
        ]

        booking_ids = [
            item['id']
            for item in data['active_services']
        ]

        self.assertNotIn(
            vehicle.id,
            vehicle_ids
        )

        self.assertNotIn(
            booking.id,
            booking_ids
        )

    def test_past_appointment_rejected(self):

        response = self.client.post(

            '/api/records/',

            {
                'vehicle': self.car.id,

                'job': self.job.id,

                'scheduled_for': str(
                    self.today - timedelta(days=1)
                )
            },

            format='json'
        )

        self.assertEqual(
            response.status_code,
            400
        )