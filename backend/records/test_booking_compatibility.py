from io import StringIO

from django.core.management import call_command
from django.utils import timezone

from rest_framework.test import APITestCase

from users.models import User
from jobs.models import JobType
from vehicles.models import Vehicle
from records.models import ServiceRecord


class BookingCompatibilityTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        call_command(
            'seed_jobs',
            stdout=StringIO()
        )

        cls.owner = User.objects.get(
            username='Devika'
        )

        cls.car = Vehicle.objects.get(
            registration='TS09EK4412'
        )

        cls.scooter = Vehicle.objects.get(
            registration='TS07AB1190'
        )

    def setUp(self):

        self.client.force_authenticate(
            user=self.owner
        )

    def book(self, vehicle, job_name):

        job = JobType.objects.get(
            name=job_name
        )

        return self.client.post(
            '/api/records/',
            {
                'vehicle': vehicle.id,
                'job': job.id,
                'scheduled_for': str(
                    timezone.localdate()
                )
            },
            format='json'
        )

    def test_car_can_book_cabin_filter(self):

        response = self.book(
            self.car,
            'Cabin filter'
        )

        self.assertEqual(
            response.status_code,
            201
        )

    def test_scooter_cannot_book_cabin_filter(self):

        response = self.book(
            self.scooter,
            'Cabin filter'
        )

        self.assertEqual(
            response.status_code,
            400
        )

    def test_car_cannot_book_fork_oil(self):

        response = self.book(
            self.car,
            'Fork oil service'
        )

        self.assertEqual(
            response.status_code,
            400
        )

    def test_scooter_can_book_fork_oil(self):

        response = self.book(
            self.scooter,
            'Fork oil service'
        )

        self.assertEqual(
            response.status_code,
            201
        )

    def test_electric_car_cannot_book_engine_oil(self):

        self.car.fuel = 'Electric'
        self.car.save(update_fields=['fuel'])

        response = self.book(
            self.car,
            'Engine oil and filter change'
        )

        self.assertEqual(
            response.status_code,
            400
        )

    def test_diesel_car_cannot_book_spark_plug(self):

        self.car.fuel = 'Diesel'
        self.car.save(update_fields=['fuel'])

        response = self.book(
            self.car,
            'Spark plug replacement'
        )

        self.assertEqual(
            response.status_code,
            400
        )

    def test_on_demand_service_can_be_booked(self):

        response = self.book(
            self.car,
            'Horn repair'
        )

        self.assertEqual(
            response.status_code,
            201
        )

    def test_service_without_intervals_can_be_booked(self):

        response = self.book(
            self.car,
            'Exterior wash'
        )

        self.assertEqual(
            response.status_code,
            201
        )

    def test_rejected_booking_creates_no_record(self):

        before = ServiceRecord.objects.count()

        response = self.book(
            self.scooter,
            'Airbag inspection'
        )

        self.assertEqual(
            response.status_code,
            400
        )

        self.assertEqual(
            ServiceRecord.objects.count(),
            before
        )

    def test_duplicate_compatible_booking_rejected(self):

        first = self.book(
            self.car,
            'Cabin filter'
        )

        second = self.book(
            self.car,
            'Cabin filter'
        )

        self.assertEqual(
            first.status_code,
            201
        )

        self.assertEqual(
            second.status_code,
            409
        )