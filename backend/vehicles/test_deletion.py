from unittest.mock import patch

from django.test import TestCase
from django.core.management import call_command
from django.db.models.deletion import ProtectedError
from django.utils import timezone

from rest_framework.test import APIClient

from users.models import User
from vehicles.models import Vehicle
from records.models import ServiceRecord
from jobs.models import JobType


class VehicleDeletionTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        call_command('seed_jobs')

        cls.owner = User.objects.get(username='Devika')

        cls.garage = User.objects.get(username='Suresh')

        cls.other_owner = User.objects.create_user(
            username='deletion_test_owner',
            password='testpassword123',
            user_type='owner'
        )

        cls.job = JobType.objects.get(pk=1)

        cls.protected_vehicle = Vehicle.objects.get(
            registration='TS09EK4412'
        )

        cls.empty_vehicle = Vehicle.objects.create(
            owner=cls.owner,
            registration='TS09EX9999',
            make='BMW',
            model='M4',
            vehicle_type='car',
            year=2024,
            fuel='Petrol',
            registered_on=timezone.localdate(),
            current_odometer=5000
        )

        cls.other_vehicle = Vehicle.objects.create(
            owner=cls.other_owner,
            registration='MH01EX9999',
            make='Audi',
            model='R8',
            vehicle_type='car',
            year=2024,
            fuel='Petrol',
            registered_on=timezone.localdate(),
            current_odometer=7000
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(self.owner)

        self.empty_url = (
            f'/api/vehicles/{self.empty_vehicle.pk}/'
        )

        self.protected_url = (
            f'/api/vehicles/{self.protected_vehicle.pk}/'
        )

    def create_service_record(self, vehicle, status):

        completed = status in ['ready', 'collected']

        return ServiceRecord.objects.create(
            vehicle=vehicle,
            job_type=self.job,
            garage=self.garage,
            status=status,
            scheduled_for=timezone.localdate(),
            cost=self.job.standard_cost,
            final_cost=(
                self.job.standard_cost
                if completed else None
            ),
            odometer_at_service=(
                vehicle.current_odometer
                if completed else None
            ),
            job_name=self.job.name,
            workshop_name=self.job.workshop_name,
            collected_on=(
                timezone.localdate()
                if status == 'collected' else None
            )
        )

    def assert_deletion_blocked(self, status):

        record = self.create_service_record(
            self.empty_vehicle,
            status
        )

        response = self.client.delete(self.empty_url)

        self.assertEqual(response.status_code, 409)

        self.assertIn('detail', response.data)

        self.assertEqual(
            response.data['service_record_count'],
            1
        )

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.empty_vehicle.pk
            ).exists()
        )

        self.assertTrue(
            ServiceRecord.objects.filter(
                pk=record.pk
            ).exists()
        )

        record.refresh_from_db()

        self.assertEqual(record.status, status)

    # TEST 1: Delete vehicle without service records

    def test_delete_vehicle_without_records(self):

        vehicle_id = self.empty_vehicle.pk

        original_count = Vehicle.objects.count()

        original_records = ServiceRecord.objects.count()

        response = self.client.delete(self.empty_url)

        self.assertEqual(response.status_code, 204)

        self.assertFalse(
            Vehicle.objects.filter(
                pk=vehicle_id
            ).exists()
        )

        self.assertEqual(
            Vehicle.objects.count(),
            original_count - 1
        )

        self.assertEqual(
            ServiceRecord.objects.count(),
            original_records
        )

    # TEST 2: Vehicle with booked service

    def test_delete_vehicle_with_booked_service(self):

        self.assert_deletion_blocked('booked')

    # TEST 3: Vehicle with ongoing service

    def test_delete_vehicle_with_in_service_record(self):

        self.assert_deletion_blocked('in_service')

    # TEST 4: Vehicle with ready service

    def test_delete_vehicle_with_ready_service(self):

        self.assert_deletion_blocked('ready')

    # TEST 5: Vehicle with collected service

    def test_delete_vehicle_with_collected_service(self):

        self.assert_deletion_blocked('collected')

    # TEST 6: Vehicle with cancelled service

    def test_delete_vehicle_with_cancelled_service(self):

        self.assert_deletion_blocked('cancelled')

    # TEST 7: Another owner's vehicle cannot be deleted

    def test_cannot_delete_another_owners_vehicle(self):

        url = f'/api/vehicles/{self.other_vehicle.pk}/'

        response = self.client.delete(url)

        self.assertEqual(response.status_code, 404)

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.other_vehicle.pk
            ).exists()
        )

    # TEST 8: Garage cannot delete vehicles

    def test_garage_cannot_delete_vehicle(self):

        self.client.force_authenticate(self.garage)

        response = self.client.delete(self.empty_url)

        self.assertEqual(response.status_code, 403)

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.empty_vehicle.pk
            ).exists()
        )

    # TEST 9: Authentication is required

    def test_unauthenticated_user_cannot_delete(self):

        self.client.force_authenticate(user=None)

        response = self.client.delete(self.empty_url)

        self.assertEqual(response.status_code, 401)

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.empty_vehicle.pk
            ).exists()
        )

    # TEST 10: Nonexistent vehicle

    def test_delete_nonexistent_vehicle(self):

        response = self.client.delete(
            '/api/vehicles/999999/'
        )

        self.assertEqual(response.status_code, 404)

    # TEST 11: Direct ORM deletion is protected

    def test_direct_orm_deletion_is_protected(self):

        vehicle_id = self.protected_vehicle.pk

        original_records = ServiceRecord.objects.count()

        with self.assertRaises(ProtectedError):

            self.protected_vehicle.delete()

        self.assertTrue(
            Vehicle.objects.filter(
                pk=vehicle_id
            ).exists()
        )

        self.assertEqual(
            ServiceRecord.objects.count(),
            original_records
        )

    # TEST 12: Existing service history is preserved

    def test_service_history_preserved(self):

        original_records = list(
            ServiceRecord.objects.filter(
                vehicle=self.protected_vehicle
            ).order_by('pk').values()
        )

        self.assertTrue(original_records)

        response = self.client.delete(
            self.protected_url
        )

        self.assertEqual(response.status_code, 409)

        updated_records = list(
            ServiceRecord.objects.filter(
                vehicle=self.protected_vehicle
            ).order_by('pk').values()
        )

        self.assertEqual(
            original_records,
            updated_records
        )

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.protected_vehicle.pk
            ).exists()
        )

    # TEST 13: Correct service record count

    def test_correct_service_record_count(self):

        statuses = [
            'booked',
            'in_service',
            'ready',
            'collected',
            'cancelled'
        ]

        for status in statuses:

            self.create_service_record(
                self.empty_vehicle,
                status
            )

        response = self.client.delete(self.empty_url)

        self.assertEqual(response.status_code, 409)

        self.assertEqual(
            response.data['service_record_count'],
            5
        )

        self.assertEqual(
            ServiceRecord.objects.filter(
                vehicle=self.empty_vehicle
            ).count(),
            5
        )

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.empty_vehicle.pk
            ).exists()
        )

    # TEST 14: Simulated ProtectedError handling

    def test_protected_error_handled_by_api(self):

        original_count = Vehicle.objects.count()

        protected_error = ProtectedError(
            'Cannot delete protected vehicle.',
            []
        )

        with patch(
            'vehicles.views.Vehicle.delete',
            side_effect=protected_error
        ):

            response = self.client.delete(
                self.empty_url
            )

        self.assertEqual(response.status_code, 409)

        self.assertIn('detail', response.data)

        self.assertEqual(
            Vehicle.objects.count(),
            original_count
        )

        self.assertTrue(
            Vehicle.objects.filter(
                pk=self.empty_vehicle.pk
            ).exists()
        )