from datetime import timedelta
from unittest.mock import patch

from django.db import IntegrityError, transaction
from django.test import TestCase
from django.core.management import call_command
from django.utils import timezone

from rest_framework.test import APIClient

from users.models import User
from vehicles.models import Vehicle
from records.models import ServiceRecord


class VehicleAPITests(TestCase):

    @classmethod
    def setUpTestData(cls):

        call_command('seed_jobs')

        cls.owner = User.objects.get(username='Devika')

        cls.garage = User.objects.get(username='Suresh')

        cls.other_owner = User.objects.create_user(
            username='another_owner',
            password='testpassword123',
            user_type='owner'
        )

        cls.vehicle = Vehicle.objects.get(
            owner=cls.owner,
            model='Swift'
        )

        cls.second_vehicle = Vehicle.objects.get(
            owner=cls.owner,
            model='Activa'
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(self.owner)

        self.url = f'/api/vehicles/{self.vehicle.pk}/'

        self.odometer_url = self.url + 'odometer/'

    # TEST 1: Valid vehicle details update

    def test_owner_can_edit_vehicle(self):

        response = self.client.patch(
            self.url,
            {
                'make': 'Maruti Suzuki',
                'model': 'Swift VXI',
                'vehicle_type': 'car',
                'year': 2022,
                'fuel': 'Petrol',
                'registration': 'ts09 test 1001',
                'registered_on': '2022-06-15'
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.vehicle.refresh_from_db()

        self.assertEqual(self.vehicle.make, 'Maruti Suzuki')
        self.assertEqual(self.vehicle.model, 'Swift VXI')
        self.assertEqual(self.vehicle.vehicle_type, 'car')
        self.assertEqual(self.vehicle.year, 2022)
        self.assertEqual(self.vehicle.fuel, 'Petrol')

        self.assertEqual(
            self.vehicle.registration,
            'TS09TEST1001'
        )

        self.assertEqual(
            str(self.vehicle.registered_on),
            '2022-06-15'
        )

    # TEST 2: Another owner cannot edit the vehicle

    def test_another_owner_cannot_edit_vehicle(self):

        self.client.force_authenticate(self.other_owner)

        response = self.client.patch(
            self.url,
            {'make': 'BMW'},
            format='json'
        )

        self.assertEqual(response.status_code, 404)

    # TEST 3: Garage cannot edit vehicle details

    def test_garage_cannot_edit_vehicle(self):

        self.client.force_authenticate(self.garage)

        response = self.client.patch(
            self.url,
            {'make': 'BMW'},
            format='json'
        )

        self.assertEqual(response.status_code, 403)

    # TEST 4: Authentication is required

    def test_unauthenticated_user_cannot_edit(self):

        self.client.force_authenticate(user=None)

        response = self.client.patch(
            self.url,
            {'make': 'BMW'},
            format='json'
        )

        self.assertEqual(response.status_code, 401)

    # TEST 5: Duplicate registration is rejected

    def test_duplicate_registration_rejected(self):

        response = self.client.patch(
            self.url,
            {
                'registration':
                    self.second_vehicle.registration
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 6: Case-insensitive duplicate registration

    def test_case_insensitive_duplicate_registration(self):

        response = self.client.patch(
            self.url,
            {
                'registration':
                    self.second_vehicle.registration.lower()
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 7: Existing registration can remain unchanged

    def test_same_registration_allowed(self):

        response = self.client.patch(
            self.url,
            {'registration': self.vehicle.registration},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

    # TEST 8: Invalid vehicle type is rejected

    def test_invalid_vehicle_type_rejected(self):

        response = self.client.patch(
            self.url,
            {'vehicle_type': 'airplane'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 9: All supported vehicle types are accepted

    def test_all_vehicle_types_allowed(self):

        vehicle_types = [
            'car',
            'scooter',
            'motorcycle',
            'suv',
            'van',
            'truck',
            'other'
        ]

        for vehicle_type in vehicle_types:

            with self.subTest(vehicle_type=vehicle_type):

                response = self.client.patch(
                    self.url,
                    {'vehicle_type': vehicle_type},
                    format='json'
                )

                self.assertEqual(response.status_code, 200)

                self.vehicle.refresh_from_db()

                self.assertEqual(
                    self.vehicle.vehicle_type,
                    vehicle_type
                )

    # TEST 10: Invalid manufacturing year

    def test_invalid_manufacturing_year_rejected(self):

        invalid_years = [
            1800,
            timezone.localdate().year + 1
        ]

        for year in invalid_years:

            with self.subTest(year=year):

                response = self.client.patch(
                    self.url,
                    {'year': year},
                    format='json'
                )

                self.assertEqual(response.status_code, 400)

    # TEST 11: Invalid fuel type

    def test_invalid_fuel_type_rejected(self):

        response = self.client.patch(
            self.url,
            {'fuel': 'Invalid Fuel'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 12: Future registration date

    def test_future_registration_date_rejected(self):

        future_date = timezone.localdate() + timedelta(days=1)

        response = self.client.patch(
            self.url,
            {'registered_on': str(future_date)},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 13: Odometer cannot be edited here

    def test_odometer_blocked_in_details_api(self):

        original_odometer = self.vehicle.current_odometer

        response = self.client.patch(
            self.url,
            {'current_odometer': original_odometer + 1000},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.current_odometer,
            original_odometer
        )

    # TEST 14: Vehicle ownership cannot be changed

    def test_owner_field_cannot_be_modified(self):

        response = self.client.patch(
            self.url,
            {'owner': self.other_owner.pk},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

        self.vehicle.refresh_from_db()

        self.assertEqual(self.vehicle.owner_id, self.owner.pk)

    # TEST 15: Valid odometer update

    def test_valid_odometer_update(self):

        new_reading = self.vehicle.current_odometer + 1000

        response = self.client.patch(
            self.odometer_url,
            {'current_odometer': new_reading},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.current_odometer,
            new_reading
        )

    # TEST 16: Decreasing odometer is rejected

    def test_decreasing_odometer_rejected(self):

        response = self.client.patch(
            self.odometer_url,
            {
                'current_odometer':
                    self.vehicle.current_odometer - 1000
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 17: Editing details preserves odometer date

    def test_edit_preserves_odometer_date(self):

        original_date = (
            timezone.localdate() - timedelta(days=10)
        )

        Vehicle.objects.filter(
            pk=self.vehicle.pk
        ).update(
            odometer_updated_on=original_date
        )

        response = self.client.patch(
            self.url,
            {'model': 'Swift Updated'},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.odometer_updated_on,
            original_date
        )

    # TEST 18: Editing preserves service history

    def test_edit_preserves_service_history(self):

        original_records = list(
            ServiceRecord.objects.filter(
                vehicle=self.vehicle
            ).order_by('pk').values()
        )

        self.assertTrue(original_records)

        response = self.client.patch(
            self.url,
            {'model': 'Swift Updated'},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        updated_records = list(
            ServiceRecord.objects.filter(
                vehicle=self.vehicle
            ).order_by('pk').values()
        )

        self.assertEqual(
            original_records,
            updated_records
        )

    # TEST 19: Empty update request is rejected

    def test_empty_update_rejected(self):

        response = self.client.patch(
            self.url,
            {},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 20: Unknown fields are rejected

    def test_unknown_fields_rejected(self):

        response = self.client.patch(
            self.url,
            {'unknown_field': 'test'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 21: Negative odometer is rejected

    def test_negative_odometer_rejected(self):

        response = self.client.patch(
            self.odometer_url,
            {'current_odometer': -100},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # TEST 22: Register vehicles with all supported types

    def test_register_all_vehicle_types(self):

        vehicle_types = [
            'car',
            'scooter',
            'motorcycle',
            'suv',
            'van',
            'truck',
            'other'
        ]

        for index, vehicle_type in enumerate(vehicle_types):

            with self.subTest(vehicle_type=vehicle_type):

                response = self.client.post(
                    '/api/vehicles/',
                    {
                        'registration': f'TS09 TEST {2000 + index}',
                        'make': 'Test Brand',
                        'model': 'Test Model',
                        'vehicle_type': vehicle_type,
                        'year': 2024,
                        'fuel': 'Petrol',
                        'registered_on': '2024-06-15',
                        'current_odometer': 5000
                    },
                    format='json'
                )

                self.assertEqual(response.status_code, 201)

                vehicle = Vehicle.objects.get(
                    pk=response.data['id']
                )

                self.assertEqual(
                    vehicle.vehicle_type,
                    vehicle_type
                )

                self.assertEqual(
                    vehicle.owner_id,
                    self.owner.pk
                )


class RegistrationValidationTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        call_command('seed_jobs')

        cls.owner = User.objects.get(username='Devika')

        cls.other_owner = User.objects.create_user(
            username='registration_test_owner',
            password='testpassword123',
            user_type='owner'
        )

        cls.vehicle = Vehicle.objects.get(
            registration='TS09EK4412'
        )

        cls.second_vehicle = Vehicle.objects.get(
            registration='TS07AB1190'
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(self.owner)

        self.url = '/api/vehicles/'

        self.detail_url = (
            f'/api/vehicles/{self.vehicle.pk}/'
        )

    def vehicle_data(self, registration):

        return {
            'registration': registration,
            'make': 'Test Brand',
            'model': 'Test Model',
            'vehicle_type': 'car',
            'year': 2024,
            'fuel': 'Petrol',
            'registered_on': '2024-06-15',
            'current_odometer': 5000
        }

    def register_vehicle(self, registration):

        return self.client.post(
            self.url,
            self.vehicle_data(registration),
            format='json'
        )

    # TEST 23: Exact duplicate registration

    def test_exact_duplicate_registration(self):

        original_count = Vehicle.objects.count()

        response = self.register_vehicle('TS09EK4412')

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

        self.assertEqual(
            Vehicle.objects.count(),
            original_count
        )

    # TEST 24: Duplicate registration with spaces

    def test_duplicate_with_spaces(self):

        response = self.register_vehicle('TS09 EK 4412')

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

    # TEST 25: Duplicate registration with lowercase

    def test_duplicate_with_lowercase(self):

        response = self.register_vehicle('ts09ek4412')

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

    # TEST 26: Duplicate registration with hyphens

    def test_duplicate_with_hyphens(self):

        response = self.register_vehicle('TS-09-EK-4412')

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

    # TEST 27: Duplicate under a different owner

    def test_duplicate_across_different_owners(self):

        self.client.force_authenticate(self.other_owner)

        response = self.register_vehicle('ts09 ek 4412')

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

    # TEST 28: Same serial number, different state

    def test_different_state_allowed(self):

        response = self.register_vehicle('MH01EX4412')

        self.assertEqual(response.status_code, 201)

        self.assertEqual(
            response.data['registration'],
            'MH01EX4412'
        )

    # TEST 29: Same serial number, different RTO

    def test_different_rto_allowed(self):

        response = self.register_vehicle('TS15EK4412')

        self.assertEqual(response.status_code, 201)

        self.assertEqual(
            response.data['registration'],
            'TS15EK4412'
        )

    # TEST 30: Same serial number, different series

    def test_different_series_allowed(self):

        response = self.register_vehicle('TS09EA4412')

        self.assertEqual(response.status_code, 201)

        self.assertEqual(
            response.data['registration'],
            'TS09EA4412'
        )

    # TEST 31: Invalid symbols are rejected

    def test_invalid_registration_symbols(self):

        invalid_registrations = [
            'TS09@EK4412',
            'TS09#EK4412',
            'TS09/EK4412',
            'TS09.EK4412',
            'TS09_EK4412'
        ]

        for registration in invalid_registrations:

            with self.subTest(registration=registration):

                response = self.register_vehicle(
                    registration
                )

                self.assertEqual(response.status_code, 400)

                self.assertIn(
                    'registration',
                    response.data
                )

    # TEST 32: Empty normalized registration

    def test_empty_normalized_registration(self):

        invalid_registrations = [
            '',
            '   ',
            '---',
            ' - - - '
        ]

        for registration in invalid_registrations:

            with self.subTest(registration=registration):

                response = self.register_vehicle(
                    registration
                )

                self.assertEqual(response.status_code, 400)

                self.assertIn(
                    'registration',
                    response.data
                )

    # TEST 33: Valid registration is normalized

    def test_valid_registration_normalized(self):

        response = self.register_vehicle('mh 01-ex 4412')

        self.assertEqual(response.status_code, 201)

        vehicle = Vehicle.objects.get(
            pk=response.data['id']
        )

        self.assertEqual(
            vehicle.registration,
            'MH01EX4412'
        )

        self.assertEqual(
            response.data['registration'],
            'MH01EX4412'
        )

    # TEST 34: Editing to another vehicle's registration

    def test_edit_duplicate_registration(self):

        duplicate_registrations = [
            'TS07AB1190',
            'TS07 AB 1190',
            'ts07ab1190',
            'TS-07-AB-1190'
        ]

        for registration in duplicate_registrations:

            with self.subTest(registration=registration):

                response = self.client.patch(
                    self.detail_url,
                    {'registration': registration},
                    format='json'
                )

                self.assertEqual(response.status_code, 400)

                self.assertIn(
                    'registration',
                    response.data
                )

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.registration,
            'TS09EK4412'
        )

    # TEST 35: Editing own registration with formatting

    def test_edit_own_registration_with_formatting(self):

        response = self.client.patch(
            self.detail_url,
            {'registration': 'ts09-ek 4412'},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.registration,
            'TS09EK4412'
        )

    # TEST 36: Database rejects unnormalized registration

    def test_database_rejects_unnormalized_registration(self):

        invalid_registrations = [
            'TS09 EK 9999',
            'ts09ek9999',
            'TS09-EK-9999',
            'TS09@EK9999',
            ''
        ]

        for registration in invalid_registrations:

            with self.subTest(registration=registration):

                with self.assertRaises(IntegrityError):

                    with transaction.atomic():

                        Vehicle.objects.filter(
                            pk=self.vehicle.pk
                        ).update(
                            registration=registration
                        )

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.registration,
            'TS09EK4412'
        )

    # TEST 37: Database rejects direct duplicate insertion

    def test_database_rejects_duplicate_registration(self):

        original_count = Vehicle.objects.count()

        with self.assertRaises(IntegrityError):

            with transaction.atomic():

                Vehicle.objects.create(
                    owner=self.other_owner,
                    registration='ts09 ek 4412',
                    make='Test Brand',
                    model='Test Model',
                    vehicle_type='car',
                    year=2024,
                    fuel='Petrol',
                    registered_on=timezone.localdate(),
                    current_odometer=5000
                )

        self.assertEqual(
            Vehicle.objects.count(),
            original_count
        )

    # TEST 38: Seed command does not create duplicates

    def test_seed_command_is_idempotent(self):

        original_vehicles = list(
            Vehicle.objects.order_by('pk').values()
        )

        original_records = list(
            ServiceRecord.objects.order_by('pk').values()
        )

        call_command('seed_jobs')
        call_command('seed_jobs')

        updated_vehicles = list(
            Vehicle.objects.order_by('pk').values()
        )

        updated_records = list(
            ServiceRecord.objects.order_by('pk').values()
        )

        self.assertEqual(
            original_vehicles,
            updated_vehicles
        )

        self.assertEqual(
            original_records,
            updated_records
        )

    # TEST 39: Simulated duplicate database error

    def test_duplicate_integrity_error_handled(self):

        duplicate_error = IntegrityError(
            'UNIQUE constraint failed: '
            'vehicles_vehicle.registration'
        )

        original_count = Vehicle.objects.count()

        # Test the creation endpoint.

        with patch(
            'vehicles.views.VehicleSerializer.save',
            side_effect=duplicate_error
        ):

            response = self.register_vehicle(
                'MH01EX9999'
            )

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

        self.assertEqual(
            Vehicle.objects.count(),
            original_count
        )

        # Test the editing endpoint.

        with patch(
            'vehicles.views.Vehicle.save',
            side_effect=duplicate_error
        ):

            response = self.client.patch(
                self.detail_url,
                {'registration': 'MH01EX9999'},
                format='json'
            )

        self.assertEqual(response.status_code, 400)

        self.assertIn('registration', response.data)

        self.vehicle.refresh_from_db()

        self.assertEqual(
            self.vehicle.registration,
            'TS09EK4412'
        )