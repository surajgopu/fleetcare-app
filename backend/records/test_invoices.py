from datetime import timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from rest_framework.test import APIClient

from users.models import User
from vehicles.models import Vehicle
from jobs.models import JobType
from records.models import ServiceRecord


class InvoiceTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create_user(
            username='invoice_owner',
            password='testpassword123',
            user_type='owner'
        )

        cls.garage = User.objects.create_user(
            username='invoice_garage',
            password='testpassword123',
            user_type='garage'
        )

        cls.other_owner = User.objects.create_user(
            username='other_invoice_owner',
            password='testpassword123',
            user_type='owner'
        )

        cls.other_garage = User.objects.create_user(
            username='other_invoice_garage',
            password='testpassword123',
            user_type='garage'
        )

        cls.vehicle = Vehicle.objects.create(
            owner=cls.owner,
            registration='TS09IV1234',
            make='Maruti',
            model='Swift',
            vehicle_type='car',
            year=2023,
            fuel='Petrol',
            registered_on=(
                timezone.localdate()
                - timedelta(days=365)
            ),
            current_odometer=25000
        )

        cls.job = JobType.objects.create(
            garage=cls.garage,
            name='Engine oil change',
            workshop_name='Invoice Test Workshop',
            category='Periodic Service',
            standard_cost=Decimal('1000.00'),
            interval_km=10000,
            interval_months=6
        )

        cls.record = ServiceRecord.objects.create(
            vehicle=cls.vehicle,
            garage=cls.garage,
            job_type=cls.job,
            job_name=cls.job.name,
            workshop_name=cls.job.workshop_name,
            status='collected',
            scheduled_for=timezone.localdate(),
            collected_on=timezone.localdate(),
            odometer_at_service=25000,
            cost=Decimal('1000.00'),
            final_cost=Decimal('1200.00')
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(
            user=self.owner
        )

        self.url = (
            f'/api/invoices/{self.record.id}/'
        )

    def test_owner_invoice_access(self):

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)

    def test_garage_invoice_access(self):

        self.client.force_authenticate(
            user=self.garage
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)

    def test_other_owner_denied(self):

        self.client.force_authenticate(
            user=self.other_owner
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 404)

    def test_other_garage_denied(self):

        self.client.force_authenticate(
            user=self.other_garage
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 404)

    def test_anonymous_access_denied(self):

        self.client.force_authenticate(user=None)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 401)

    def test_invoice_number(self):

        response = self.client.get(self.url)

        self.assertEqual(
            response.data['invoice_number'],
            f'FC-{self.record.id:06d}'
        )

    def test_invoice_costs(self):

        response = self.client.get(self.url)

        self.assertEqual(
            response.data['quoted_cost'],
            '1000.00'
        )

        self.assertEqual(
            response.data['final_cost'],
            '1200.00'
        )

        self.assertEqual(
            response.data['price_adjustment'],
            '200.00'
        )

    def test_invoice_vehicle_details(self):

        response = self.client.get(self.url)

        self.assertEqual(
            response.data['registration'],
            'TS09IV1234'
        )

        self.assertEqual(
            response.data['odometer'],
            25000
        )

    def test_owner_invoice_list(self):

        response = self.client.get(
            '/api/invoices/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['count'],
            1
        )

    def test_garage_invoice_list(self):

        self.client.force_authenticate(
            user=self.garage
        )

        response = self.client.get(
            '/api/invoices/'
        )

        self.assertEqual(
            response.data['count'],
            1
        )

    def test_invoice_list_isolation(self):

        self.client.force_authenticate(
            user=self.other_owner
        )

        response = self.client.get(
            '/api/invoices/'
        )

        self.assertEqual(
            response.data['count'],
            0
        )

    def test_invoice_total(self):

        response = self.client.get(
            '/api/invoices/'
        )

        self.assertEqual(
            response.data['total_service_charges'],
            '1200.00'
        )

    def test_uncollected_service_rejected(self):

        ServiceRecord.objects.filter(
            pk=self.record.pk
        ).update(status='ready')

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 409)

    def test_uncollected_service_excluded(self):

        ServiceRecord.objects.filter(
            pk=self.record.pk
        ).update(status='booked')

        response = self.client.get(
            '/api/invoices/'
        )

        self.assertEqual(
            response.data['count'],
            0
        )

    def test_missing_final_cost(self):

        ServiceRecord.objects.filter(
            pk=self.record.pk
        ).update(final_cost=None)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 409)

    def test_zero_cost_invoice(self):

        ServiceRecord.objects.filter(
            pk=self.record.pk
        ).update(final_cost=Decimal('0.00'))

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['final_cost'],
            '0.00'
        )

    def test_invoice_is_read_only(self):

        response = self.client.patch(
            self.url,
            {'final_cost': '1.00'},
            format='json'
        )

        self.assertEqual(response.status_code, 405)