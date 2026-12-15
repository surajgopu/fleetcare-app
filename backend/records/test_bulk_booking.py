from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from rest_framework.test import APIClient

from jobs.models import JobType
from vehicles.models import Vehicle

from .models import ServiceRecord


class BulkBookingTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        call_command(
            "seed_jobs",
            verbosity=0,
        )

        call_command(
            "seed_cleaning_services",
            verbosity=0,
        )

        User = get_user_model()

        cls.owner = User.objects.get(
            username__iexact="Devika"
        )

        cls.garage = User.objects.get(
            username__iexact="Suresh"
        )

        cls.vehicle = Vehicle.objects.filter(
            owner=cls.owner,
            vehicle_type="car",
        ).first()

        cls.basic = JobType.objects.get(
            garage=cls.garage,
            name="Basic Car Wash",
        )

        cls.full = JobType.objects.get(
            garage=cls.garage,
            name="Full Car Wash",
        )

        cls.interior = JobType.objects.get(
            garage=cls.garage,
            name="Interior Vacuum Cleaning",
        )

        cls.truck = JobType.objects.get(
            garage=cls.garage,
            name="Basic Truck Wash",
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(
            user=self.owner
        )

        self.url = "/api/records/bulk/"

        self.date = str(
            timezone.localdate()
            + timedelta(days=1)
        )

    def book(self, jobs, **extra):

        data = {
            "vehicle": self.vehicle.id,
            "jobs": jobs,
            "scheduled_for": self.date,
        }

        data.update(extra)

        return self.client.post(
            self.url,
            data,
            format="json",
        )

    def test_multiple_services_created(self):

        before = ServiceRecord.objects.count()

        response = self.book([
            self.basic.id,
            self.interior.id,
        ])

        self.assertEqual(
            response.status_code,
            201,
        )

        self.assertEqual(
            response.data["booking_count"],
            2,
        )

        self.assertEqual(
            ServiceRecord.objects.count(),
            before + 2,
        )

        self.assertEqual(
            Decimal(response.data["total_cost"]),
            self.basic.standard_cost
            + self.interior.standard_cost,
        )

    def test_incompatible_service_rejected(self):

        before = ServiceRecord.objects.count()

        response = self.book([
            self.basic.id,
            self.truck.id,
        ])

        self.assertEqual(
            response.status_code,
            400,
        )

        self.assertEqual(
            ServiceRecord.objects.count(),
            before,
        )

    def test_duplicate_ids_rejected(self):

        response = self.book([
            self.basic.id,
            self.basic.id,
        ])

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_multiple_wash_packages_rejected(self):

        response = self.book([
            self.basic.id,
            self.full.id,
        ])

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_past_date_rejected(self):

        response = self.book(
            [self.basic.id],
            scheduled_for=str(
                timezone.localdate()
                - timedelta(days=1)
            ),
        )

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_active_duplicate_rejected(self):

        first = self.book([
            self.basic.id
        ])

        self.assertEqual(
            first.status_code,
            201,
        )

        second = self.book([
            self.basic.id
        ])

        self.assertEqual(
            second.status_code,
            409,
        )

    def test_missing_service_rejected(self):

        response = self.book([
            self.basic.id,
            999999,
        ])

        self.assertEqual(
            response.status_code,
            404,
        )

    def test_garage_cannot_book(self):

        self.client.force_authenticate(
            user=self.garage
        )

        response = self.book([
            self.basic.id
        ])

        self.assertEqual(
            response.status_code,
            403,
        )

    def test_anonymous_cannot_book(self):

        self.client.force_authenticate(
            user=None
        )

        response = self.book([
            self.basic.id
        ])

        self.assertEqual(
            response.status_code,
            401,
        )

    def test_empty_services_rejected(self):

        response = self.book([])

        self.assertEqual(
            response.status_code,
            400,
        )

    def test_invalid_vehicle_rejected(self):

        response = self.book(
            [self.basic.id],
            vehicle=999999,
        )

        self.assertEqual(
            response.status_code,
            404,
        )

    def test_cleaning_services_are_on_demand(self):

        self.assertFalse(
            self.basic.include_in_maintenance
        )

        self.assertIsNone(
            self.basic.interval_km
        )

        self.assertIsNone(
            self.basic.interval_months
        )

    def test_all_vehicle_types_have_packages(self):

        types = [
            "car",
            "scooter",
            "motorcycle",
            "suv",
            "van",
            "truck",
            "other",
        ]

        packages = JobType.objects.filter(
            category="Vehicle Wash"
        )

        for vehicle_type in types:

            matching = [
                job
                for job in packages
                if job.applicable_vehicle_types
                == [vehicle_type]
            ]

            self.assertEqual(
                len(matching),
                3,
            )

    def test_cleaning_seed_is_idempotent(self):

        before = JobType.objects.count()

        call_command(
            "seed_cleaning_services",
            verbosity=0,
        )

        self.assertEqual(
            JobType.objects.count(),
            before,
        )

    def test_same_garage_required(self):

        User = get_user_model()

        other_garage = User.objects.create_user(
            username="another_garage",
            password="testpassword123",
            user_type="garage",
        )

        other_job = JobType.objects.create(
            name="Another Garage Wash",
            workshop_name="Another Workshop",
            category="Vehicle Wash",
            standard_cost=300,
            garage=other_garage,
            include_in_maintenance=False,
        )

        response = self.book([
            self.basic.id,
            other_job.id,
        ])

        self.assertEqual(
            response.status_code,
            400,
        )