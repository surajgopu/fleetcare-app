from datetime import timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from rest_framework.test import APIClient

from users.models import User
from vehicles.models import Vehicle
from jobs.models import JobType
from records.models import ServiceRecord

class GarageManagementTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.today = timezone.localdate()

        cls.garage = User.objects.create_user(
            username='workshop_one',
            password='testpassword123',
            user_type='garage'
        )

        cls.other_garage = User.objects.create_user(
            username='workshop_two',
            password='testpassword123',
            user_type='garage'
        )

        cls.owner = User.objects.create_user(
            username='CustomerOne',
            password='testpassword123',
            user_type='owner'
        )

        cls.other_owner = User.objects.create_user(
            username='CustomerTwo',
            password='testpassword123',
            user_type='owner'
        )

        cls.vehicle = Vehicle.objects.create(
            owner=cls.owner,
            registration='TS09AA1001',
            make='Maruti',
            model='Swift',
            vehicle_type='car',
            year=2023,
            fuel='Petrol',
            registered_on=cls.today - timedelta(days=365),
            current_odometer=15000
        )

        cls.other_vehicle = Vehicle.objects.create(
            owner=cls.other_owner,
            registration='TS09AA1002',
            make='Honda',
            model='City',
            vehicle_type='car',
            year=2023,
            fuel='Petrol',
            registered_on=cls.today - timedelta(days=365),
            current_odometer=12000
        )

        cls.job = JobType.objects.create(
            garage=cls.garage,
            name='Oil change',
            workshop_name='Workshop One',
            category='Periodic Service',
            standard_cost=Decimal('1000.00'),
            interval_km=10000,
            interval_months=12
        )

        cls.other_job = JobType.objects.create(
            garage=cls.other_garage,
            name='Other workshop service',
            workshop_name='Workshop Two',
            category='Periodic Service',
            standard_cost=Decimal('5000.00')
        )

        cls.completed = ServiceRecord.objects.create(
            vehicle=cls.vehicle,
            garage=cls.garage,
            job_type=cls.job,
            job_name=cls.job.name,
            workshop_name=cls.job.workshop_name,
            status='collected',
            scheduled_for=cls.today,
            collected_on=cls.today,
            odometer_at_service=15000,
            cost=Decimal('1000.00'),
            final_cost=Decimal('1200.00')
        )

        cls.booking = ServiceRecord.objects.create(
            vehicle=cls.vehicle,
            garage=cls.garage,
            job_type=cls.job,
            job_name=cls.job.name,
            workshop_name=cls.job.workshop_name,
            status='booked',
            scheduled_for=cls.today + timedelta(days=2),
            cost=Decimal('1000.00')
        )

        cls.private_record = ServiceRecord.objects.create(
            vehicle=cls.other_vehicle,
            garage=cls.other_garage,
            job_type=cls.other_job,
            job_name=cls.other_job.name,
            workshop_name=cls.other_job.workshop_name,
            status='collected',
            scheduled_for=cls.today,
            collected_on=cls.today,
            cost=Decimal('5000.00'),
            final_cost=Decimal('5000.00')
        )

    def setUp(self):

        self.client = APIClient()

        self.client.force_authenticate(
            user=self.garage
        )

    def test_dashboard_access(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(response.status_code, 200)

    def test_dashboard_record_count(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            response.data['summary']['total_records'],
            2
        )

    def test_dashboard_revenue(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            Decimal(response.data['summary']['total_revenue']),
            Decimal('1200.00')
        )

    def test_daily_revenue(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            Decimal(response.data['summary']['revenue_today']),
            Decimal('1200.00')
        )

    def test_monthly_revenue(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            Decimal(response.data['summary']['revenue_this_month']),
            Decimal('1200.00')
        )

    def test_yearly_revenue(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            Decimal(response.data['summary']['revenue_this_year']),
            Decimal('1200.00')
        )

    def test_revenue_chart_lengths(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            len(response.data['daily_revenue']), 7
        )

        self.assertEqual(
            len(response.data['monthly_revenue']), 6
        )

    def test_completion_rate(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            response.data['summary']['completion_rate'],
            50.0
        )

    def test_active_services(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            response.data['summary']['active_services'],
            1
        )

    def test_upcoming_appointments(self):

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(
            response.data['summary']['upcoming_appointments'],
            1
        )

    def test_customer_directory(self):

        response = self.client.get(
            '/api/garage/customers/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(len(response.data), 1)

        self.assertEqual(
            response.data[0]['username'],
            'CustomerOne'
        )

    def test_customer_spending(self):

        response = self.client.get(
            '/api/garage/customers/'
        )

        self.assertEqual(
            Decimal(response.data[0]['total_spending']),
            Decimal('1200.00')
        )

    def test_customer_search_by_name(self):

        response = self.client.get(
            '/api/garage/customers/?search=customerone'
        )

        self.assertEqual(len(response.data), 1)

    def test_customer_search_by_registration(self):

        response = self.client.get(
            '/api/garage/customers/?search=TS09AA1001'
        )

        self.assertEqual(len(response.data), 1)

    def test_customer_search_with_spaces(self):

        response = self.client.get(
            '/api/garage/customers/?search=TS09 AA 1001'
        )

        self.assertEqual(len(response.data), 1)

    def test_customer_search_no_match(self):

        response = self.client.get(
            '/api/garage/customers/?search=missing'
        )

        self.assertEqual(response.data, [])

    def test_customer_details(self):

        response = self.client.get(
            f'/api/garage/customers/{self.owner.id}/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            len(response.data['vehicles']), 1
        )

        self.assertEqual(
            len(response.data['service_history']), 2
        )

    def test_other_customer_not_accessible(self):

        response = self.client.get(
            f'/api/garage/customers/{self.other_owner.id}/'
        )

        self.assertEqual(response.status_code, 404)

    def test_shared_customer_history_isolation(self):

        ServiceRecord.objects.create(
            vehicle=self.vehicle,
            garage=self.other_garage,
            job_type=self.other_job,
            job_name=self.other_job.name,
            workshop_name=self.other_job.workshop_name,
            status='booked',
            scheduled_for=self.today,
            cost=Decimal('5000.00')
        )

        response = self.client.get(
            f'/api/garage/customers/{self.owner.id}/'
        )

        self.assertEqual(
            len(response.data['service_history']),
            2
        )

    def test_queue_access(self):

        response = self.client.get(
            '/api/garage/workshop/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(len(response.data), 2)

    def test_queue_status_filter(self):

        response = self.client.get(
            '/api/garage/workshop/?status=booked'
        )

        self.assertEqual(len(response.data), 1)

        self.assertEqual(
            response.data[0]['status'],
            'booked'
        )

    def test_queue_invalid_status(self):

        response = self.client.get(
            '/api/garage/workshop/?status=invalid'
        )

        self.assertEqual(response.status_code, 400)

    def test_queue_customer_search(self):

        response = self.client.get(
            '/api/garage/workshop/?search=CustomerOne'
        )

        self.assertEqual(len(response.data), 2)

    def test_queue_vehicle_search(self):

        response = self.client.get(
            '/api/garage/workshop/?search=Swift'
        )

        self.assertEqual(len(response.data), 2)

    def test_owner_cannot_access_garage_apis(self):

        self.client.force_authenticate(
            user=self.owner
        )

        for endpoint in [
            '/api/garage/overview/',
            '/api/garage/customers/',
            '/api/garage/workshop/',
            f'/api/garage/customers/{self.owner.id}/'
        ]:

            with self.subTest(endpoint=endpoint):

                response = self.client.get(endpoint)

                self.assertEqual(
                    response.status_code, 403
                )

    def test_anonymous_access_denied(self):

        self.client.force_authenticate(user=None)

        for endpoint in [
            '/api/garage/overview/',
            '/api/garage/customers/',
            '/api/garage/workshop/',
            f'/api/garage/customers/{self.owner.id}/'
        ]:

            with self.subTest(endpoint=endpoint):

                response = self.client.get(endpoint)

                self.assertEqual(
                    response.status_code, 401
                )

    def test_empty_workshop_dashboard(self):

        empty_garage = User.objects.create_user(
            username='empty_workshop',
            password='testpassword123',
            user_type='garage'
        )

        self.client.force_authenticate(
            user=empty_garage
        )

        response = self.client.get(
            '/api/garage/overview/'
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data['summary']['total_customers'],
            0
        )

        self.assertEqual(
            response.data['summary']['completion_rate'],
            0
        )

        self.assertEqual(
            Decimal(response.data['summary']['total_revenue']),
            Decimal('0.00')
        )