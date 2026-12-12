from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from jobs.models import JobType
from jobs.service_rules import SERVICE_RULES
from vehicles.models import Vehicle
from vehicles.due import due_list
from vehicles.health import vehicle_health

class CompatibilityIntegrationTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        call_command(
            'seed_jobs',
            stdout=StringIO()
        )

        cls.car = Vehicle.objects.get(
            registration='TS09EK4412'
        )

        cls.scooter = Vehicle.objects.get(
            registration='TS07AB1190'
        )

    def test_seed_creates_all_services(self):

        self.assertEqual(
            JobType.objects.count(),
            54
        )

    def test_seed_applies_all_compatibility_rules(self):

        for job in JobType.objects.all():

            rules = SERVICE_RULES[job.name]

            for field, expected in rules.items():

                self.assertEqual(
                    getattr(job, field),
                    expected
                )

    def test_scheduled_service_count(self):

        self.assertEqual(
            JobType.objects.filter(
                include_in_maintenance=True
            ).count(),
            29
        )

    def test_on_demand_service_count(self):

        self.assertEqual(
            JobType.objects.filter(
                include_in_maintenance=False
            ).count(),
            25
        )

    def test_car_includes_cabin_filter(self):

        names = [
            row['job_name']
            for row in due_list(self.car)
        ]

        self.assertIn(
            'Cabin filter',
            names
        )

    def test_scooter_excludes_cabin_filter(self):

        names = [
            row['job_name']
            for row in due_list(self.scooter)
        ]

        self.assertNotIn(
            'Cabin filter',
            names
        )

    def test_scooter_includes_fork_oil(self):

        names = [
            row['job_name']
            for row in due_list(self.scooter)
        ]

        self.assertIn(
            'Fork oil service',
            names
        )

    def test_car_excludes_fork_oil(self):

        names = [
            row['job_name']
            for row in due_list(self.car)
        ]

        self.assertNotIn(
            'Fork oil service',
            names
        )

    def test_electric_vehicle_excludes_engine_oil(self):

        self.car.fuel = 'Electric'

        names = [
            row['job_name']
            for row in due_list(self.car)
        ]

        self.assertNotIn(
            'Engine oil and filter change',
            names
        )

    def test_on_demand_services_excluded(self):

        names = [
            row['job_name']
            for row in due_list(self.car)
        ]

        self.assertNotIn(
            'Horn repair',
            names
        )

        self.assertNotIn(
            'ECU remapping',
            names
        )

        self.assertNotIn(
            'Ceramic coating',
            names
        )

    def test_vehicle_health_uses_compatible_services(self):

        car_health = vehicle_health(self.car)

        scooter_health = vehicle_health(self.scooter)

        self.assertEqual(
            car_health['total_services'],
            27
        )

        self.assertEqual(
            scooter_health['total_services'],
            23
        )

    def test_seed_preserves_custom_compatibility(self):

        job = JobType.objects.get(
            name='Cabin filter'
        )

        job.applicable_vehicle_types = ['car']

        job.save(
            update_fields=['applicable_vehicle_types']
        )

        call_command(
            'seed_jobs',
            stdout=StringIO()
        )

        job.refresh_from_db()

        self.assertEqual(
            job.applicable_vehicle_types,
            ['car']
        )

    def test_seed_does_not_duplicate_services(self):

        call_command(
            'seed_jobs',
            stdout=StringIO()
        )

        self.assertEqual(
            JobType.objects.count(),
            54
        )