from datetime import date, timedelta
from decimal import Decimal

from django.test import TestCase, SimpleTestCase
from django.utils import timezone
from rest_framework.test import APIClient

from users.models import User
from jobs.models import JobType
from records.models import ServiceRecord

from .models import Vehicle
from .health import (
    get_health_status,
    calculate_health_summary,
    vehicle_health
)


class HealthCalculationTests(SimpleTestCase):

    def test_all_services_fine(self):

        rows = [{'urgency': 'fine'}] * 5

        result = calculate_health_summary(rows)

        self.assertEqual(result['health_score'], 100)
        self.assertEqual(result['health_status'], 'excellent')

    def test_all_services_due_soon(self):

        rows = [{'urgency': 'soon'}] * 5

        result = calculate_health_summary(rows)

        self.assertEqual(result['health_score'], 50)
        self.assertEqual(
            result['health_status'],
            'needs_attention'
        )

    def test_all_services_overdue(self):

        rows = [{'urgency': 'overdue'}] * 5

        result = calculate_health_summary(rows)

        self.assertEqual(result['health_score'], 0)
        self.assertEqual(result['health_status'], 'critical')

    def test_mixed_service_urgency(self):

        rows = (
            [{'urgency': 'fine'}] * 4
            + [{'urgency': 'soon'}] * 2
            + [{'urgency': 'overdue'}] * 4
        )

        result = calculate_health_summary(rows)

        self.assertEqual(result['health_score'], 50)
        self.assertEqual(
            result['health_status'],
            'needs_attention'
        )

    def test_no_scheduled_services(self):

        result = calculate_health_summary([])

        self.assertIsNone(result['health_score'])

        self.assertEqual(
            result['health_status'],
            'not_available'
        )

        self.assertEqual(result['total_services'], 0)

    def test_health_score_rounding(self):

        rows = [
            {'urgency': 'fine'},
            {'urgency': 'fine'},
            {'urgency': 'overdue'}
        ]

        result = calculate_health_summary(rows)

        self.assertEqual(result['health_score'], 67)

        rows = (
            [{'urgency': 'fine'}]
            + [{'urgency': 'soon'}]
            + [{'urgency': 'overdue'}] * 2
        )

        result = calculate_health_summary(rows)

        self.assertEqual(result['health_score'], 38)

    def test_service_category_counts(self):

        rows = (
            [{'urgency': 'fine'}] * 3
            + [{'urgency': 'soon'}] * 2
            + [{'urgency': 'overdue'}] * 5
        )

        result = calculate_health_summary(rows)

        self.assertEqual(result['total_services'], 10)
        self.assertEqual(result['fine_count'], 3)
        self.assertEqual(result['soon_count'], 2)
        self.assertEqual(result['overdue_count'], 5)

    def test_excellent_status_boundaries(self):

        self.assertEqual(get_health_status(90), 'excellent')
        self.assertEqual(get_health_status(100), 'excellent')

    def test_good_status_boundaries(self):

        self.assertEqual(get_health_status(75), 'good')
        self.assertEqual(get_health_status(89), 'good')

    def test_needs_attention_status_boundaries(self):

        self.assertEqual(
            get_health_status(50),
            'needs_attention'
        )

        self.assertEqual(
            get_health_status(74),
            'needs_attention'
        )

    def test_poor_status_boundaries(self):

        self.assertEqual(get_health_status(25), 'poor')
        self.assertEqual(get_health_status(49), 'poor')

    def test_critical_status_boundaries(self):

        self.assertEqual(get_health_status(0), 'critical')
        self.assertEqual(get_health_status(24), 'critical')


class VehicleHealthTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create_user(
            username='health_owner',
            password='TestPassword123',
            user_type='owner'
        )

        cls.garage = User.objects.create_user(
            username='health_garage',
            password='TestPassword123',
            user_type='garage'
        )

        cls.vehicle = Vehicle.objects.create(
            owner=cls.owner,
            registration='TS09HT1001',
            make='Toyota',
            model='Fortuner',
            vehicle_type='suv',
            year=2023,
            fuel='Diesel',
            registered_on=date(2024, 1, 1),
            current_odometer=1000
        )

        cls.job = JobType.objects.create(
            garage=cls.garage,
            name='Engine Oil Replacement',
            workshop_name='Health Test Garage',
            category='Periodic Service',
            standard_cost=Decimal('1000.00'),
            interval_km=5000,
            interval_months=None
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(
            user=self.owner
        )

        self.health_fields = [
            'health_score',
            'health_status',
            'total_services',
            'fine_count',
            'soon_count',
            'overdue_count'
        ]

    def create_service_record(self, status):

        collected = status == 'collected'

        return ServiceRecord.objects.create(
            vehicle=self.vehicle,
            job_type=self.job,
            garage=self.garage,
            status=status,
            scheduled_for=date(2025, 1, 1),
            odometer_at_service=(
                self.vehicle.current_odometer
                if collected else None
            ),
            cost=Decimal('1000.00'),
            final_cost=(
                Decimal('1000.00')
                if collected else None
            ),
            job_name=self.job.name,
            workshop_name=self.job.workshop_name,
            collected_on=(
                date(2025, 1, 1)
                if collected else None
            )
        )

    def test_vehicle_list_health_fields(self):

        response = self.client.get('/api/vehicles/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

        vehicle_data = response.data[0]

        for field in self.health_fields:

            self.assertIn(field, vehicle_data)

        self.assertEqual(
            vehicle_data['health_score'],
            100
        )

        self.assertEqual(
            vehicle_data['health_status'],
            'excellent'
        )

    def test_vehicle_detail_health_fields(self):

        response = self.client.get(
            f'/api/vehicles/{self.vehicle.pk}/'
        )

        self.assertEqual(response.status_code, 200)

        for field in self.health_fields:

            self.assertIn(field, response.data)

        self.assertEqual(
            response.data['health_score'],
            100
        )

        self.assertEqual(
            response.data['total_services'],
            1
        )

    def test_list_and_detail_health_consistency(self):

        list_response = self.client.get(
            '/api/vehicles/'
        )

        detail_response = self.client.get(
            f'/api/vehicles/{self.vehicle.pk}/'
        )

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(detail_response.status_code, 200)

        for field in self.health_fields:

            self.assertEqual(
                list_response.data[0][field],
                detail_response.data[field]
            )

    def test_odometer_increase_recalculates_health(self):

        initial = vehicle_health(self.vehicle)

        self.assertEqual(initial['health_score'], 100)

        response = self.client.patch(
            f'/api/vehicles/{self.vehicle.pk}/odometer/',
            {'current_odometer': 4000},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.vehicle.refresh_from_db()

        updated = vehicle_health(self.vehicle)

        self.assertEqual(updated['health_score'], 50)
        self.assertEqual(updated['soon_count'], 1)

        response = self.client.patch(
            f'/api/vehicles/{self.vehicle.pk}/odometer/',
            {'current_odometer': 5000},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.vehicle.refresh_from_db()

        final = vehicle_health(self.vehicle)

        self.assertEqual(final['health_score'], 0)
        self.assertEqual(final['overdue_count'], 1)

    def test_time_based_maintenance(self):

        self.job.interval_km = None
        self.job.interval_months = 12

        self.job.save(
            update_fields=[
                'interval_km',
                'interval_months'
            ]
        )

        self.vehicle.registered_on = date(2024, 1, 1)

        self.vehicle.save(
            update_fields=['registered_on']
        )

        fine = vehicle_health(
            self.vehicle,
            today=date(2024, 6, 1)
        )

        soon = vehicle_health(
            self.vehicle,
            today=date(2024, 11, 1)
        )

        overdue = vehicle_health(
            self.vehicle,
            today=date(2025, 1, 1)
        )

        self.assertEqual(fine['health_score'], 100)
        self.assertEqual(soon['health_score'], 50)
        self.assertEqual(overdue['health_score'], 0)

    def test_collected_service_resets_maintenance(self):

        self.vehicle.current_odometer = 6000

        self.vehicle.save(
            update_fields=['current_odometer']
        )

        before = vehicle_health(self.vehicle)

        self.assertEqual(before['health_score'], 0)

        self.create_service_record('collected')

        after = vehicle_health(self.vehicle)

        self.assertEqual(after['health_score'], 100)
        self.assertEqual(after['fine_count'], 1)
        self.assertEqual(after['overdue_count'], 0)

    def test_non_collected_services_do_not_reset(self):

        self.vehicle.current_odometer = 6000

        self.vehicle.save(
            update_fields=['current_odometer']
        )

        statuses = [
            'booked',
            'in_service',
            'ready',
            'cancelled'
        ]

        for status in statuses:

            with self.subTest(status=status):

                record = self.create_service_record(
                    status
                )

                result = vehicle_health(self.vehicle)

                self.assertEqual(
                    result['health_score'],
                    0
                )

                self.assertEqual(
                    result['overdue_count'],
                    1
                )

                record.delete()

    def test_services_without_intervals_are_excluded(self):

        JobType.objects.create(
            garage=self.garage,
            name='Emergency Repair',
            workshop_name='Health Test Garage',
            category='General Repair',
            standard_cost=Decimal('500.00'),
            interval_km=None,
            interval_months=None
        )

        result = vehicle_health(self.vehicle)

        self.assertEqual(result['total_services'], 1)
        self.assertEqual(result['health_score'], 100)

        self.job.interval_km = None
        self.job.interval_months = None

        self.job.save(
            update_fields=[
                'interval_km',
                'interval_months'
            ]
        )

        result = vehicle_health(self.vehicle)

        self.assertEqual(result['total_services'], 0)
        self.assertIsNone(result['health_score'])

        self.assertEqual(
            result['health_status'],
            'not_available'
        )