from types import SimpleNamespace

from django.test import SimpleTestCase

from jobs.compatibility import (
    is_service_applicable,
    is_scheduled_maintenance
)

from jobs.service_rules import SERVICE_RULES


class ServiceCompatibilityTests(SimpleTestCase):

    def vehicle(self, vehicle_type='car', fuel='Petrol'):

        return SimpleNamespace(
            vehicle_type=vehicle_type,
            fuel=fuel
        )

    def job(self, name):

        return SimpleNamespace(
            interval_km=10000,
            interval_months=12,
            **SERVICE_RULES[name]
        )

    def test_all_54_services_configured(self):

        self.assertEqual(len(SERVICE_RULES), 54)

    def test_engine_oil_petrol_car(self):

        self.assertTrue(
            is_scheduled_maintenance(
                self.job('Engine oil and filter change'),
                self.vehicle()
            )
        )

    def test_engine_oil_electric_car(self):

        self.assertFalse(
            is_scheduled_maintenance(
                self.job('Engine oil and filter change'),
                self.vehicle(fuel='Electric')
            )
        )

    def test_spark_plug_petrol(self):

        self.assertTrue(
            is_service_applicable(
                self.job('Spark plug replacement'),
                self.vehicle(fuel='Petrol')
            )
        )

    def test_spark_plug_diesel(self):

        self.assertFalse(
            is_service_applicable(
                self.job('Spark plug replacement'),
                self.vehicle(fuel='Diesel')
            )
        )

    def test_cabin_filter_car(self):

        self.assertTrue(
            is_service_applicable(
                self.job('Cabin filter'),
                self.vehicle('car')
            )
        )

    def test_cabin_filter_scooter(self):

        self.assertFalse(
            is_service_applicable(
                self.job('Cabin filter'),
                self.vehicle('scooter')
            )
        )

    def test_chain_lubrication_motorcycle(self):

        self.assertTrue(
            is_service_applicable(
                self.job('Chain lubrication'),
                self.vehicle('motorcycle')
            )
        )

    def test_chain_lubrication_scooter(self):

        self.assertFalse(
            is_service_applicable(
                self.job('Chain lubrication'),
                self.vehicle('scooter')
            )
        )

    def test_fork_oil_motorcycle(self):

        self.assertTrue(
            is_service_applicable(
                self.job('Fork oil service'),
                self.vehicle('motorcycle')
            )
        )

    def test_fork_oil_car(self):

        self.assertFalse(
            is_service_applicable(
                self.job('Fork oil service'),
                self.vehicle('car')
            )
        )

    def test_airbag_inspection_scooter(self):

        self.assertFalse(
            is_scheduled_maintenance(
                self.job('Airbag inspection'),
                self.vehicle('scooter')
            )
        )

    def test_horn_repair_available(self):

        self.assertTrue(
            is_service_applicable(
                self.job('Horn repair'),
                self.vehicle()
            )
        )

    def test_horn_repair_not_scheduled(self):

        self.assertFalse(
            is_scheduled_maintenance(
                self.job('Horn repair'),
                self.vehicle()
            )
        )

    def test_ceramic_coating_not_scheduled(self):

        self.assertFalse(
            is_scheduled_maintenance(
                self.job('Ceramic coating'),
                self.vehicle()
            )
        )

    def test_general_inspection_electric(self):

        self.assertTrue(
            is_scheduled_maintenance(
                self.job('General inspection'),
                self.vehicle(fuel='Electric')
            )
        )

    def test_missing_intervals(self):

        job = self.job('General inspection')

        job.interval_km = None
        job.interval_months = None

        self.assertFalse(
            is_scheduled_maintenance(
                job,
                self.vehicle()
            )
        )

    def test_both_type_and_fuel_must_match(self):

        job = self.job('Timing belt inspection')

        self.assertFalse(
            is_service_applicable(
                job,
                self.vehicle('car', 'Electric')
            )
        )

        self.assertFalse(
            is_service_applicable(
                job,
                self.vehicle('scooter', 'Petrol')
            )
        )

        self.assertTrue(
            is_service_applicable(
                job,
                self.vehicle('car', 'Petrol')
            )
        )