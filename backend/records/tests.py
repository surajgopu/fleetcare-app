from django.test import TestCase
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient
from users.models import User
from vehicles.models import Vehicle
from jobs.models import JobType

class FleetCareTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_jobs')

    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.get(username='Devika')
        self.garage = User.objects.get(username='Suresh')
        self.vehicle = Vehicle.objects.get(owner=self.owner, model='Swift')

    def test_catalogue_and_login(self):
        self.assertEqual(self.client.get('/api/jobs/').data['count'], 48)
        response = self.client.post('/api/users/login/', {'username':'Devika','password':'secret123'})
        self.assertEqual(response.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION='Bearer '+response.data['access'])
        self.assertEqual(self.client.get('/api/jobs/').data['count'], 54)
        self.assertEqual(self.client.get('/api/users/profile/').data['user_type'], 'owner')

    def test_lifecycle(self):
        self.client.force_authenticate(self.owner)
        base = f'/api/vehicles/{self.vehicle.pk}/'
        self.assertEqual(self.client.patch(base+'odometer/', {'current_odometer':53000}).status_code, 200)
        self.assertEqual(self.client.patch(base+'odometer/', {'current_odometer':52000}).status_code, 400)
        data = {'vehicle':self.vehicle.pk,'job':1,'scheduled_for':str(timezone.localdate())}
        booking = self.client.post('/api/records/',data)
        self.assertEqual(booking.status_code,201)
        self.assertEqual(self.client.post('/api/records/',data).status_code,409)
        url = f'/api/garage/records/{booking.data["id"]}/status/'
        self.assertEqual(self.client.patch(url,{'status':'in_service'}).status_code,403)
        self.client.force_authenticate(self.garage)
        self.assertEqual(self.client.get('/api/garage/records/').status_code,200)
        self.assertEqual(self.client.patch(url,{'status':'in_service'}).data['status'],'in_service')
        self.assertEqual(self.client.patch(url,{'status':'ready'}).status_code,400)
        self.assertEqual(self.client.patch(url,{'status':'ready','odometer_at_service':53500,'final_cost':'700'}).data['status'],'ready')
        self.assertEqual(self.client.patch(url,{'status':'collected'}).data['status'],'collected')
        self.assertEqual(self.client.get('/api/garage/dashboard/').status_code,200)
        self.assertEqual(self.client.get('/api/garage/jobs/').status_code,200)
        self.client.force_authenticate(self.owner)
        row = next(x for x in self.client.get(base+'due/').data if x['job']==1)
        self.assertEqual(row['next_due_km'],68500)
        self.assertEqual(row['progress'],0)
        history = self.client.get('/api/records/',{'vehicle':self.vehicle.pk,'status':'collected'}).data
        self.assertEqual(history[0]['final_cost'],'700.00')
        call_command('seed_jobs')
        self.assertEqual(len(self.client.get('/api/records/',{'vehicle':self.vehicle.pk,'status':'collected'}).data),2)
class RolePermissionTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        call_command('seed_jobs')

    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.get(username='Devika')
        self.garage = User.objects.get(username='Suresh')
        self.vehicle = Vehicle.objects.get(
            owner=self.owner,
            model='Swift'
        )

    def test_owner_can_access_vehicle_apis(self):
        self.client.force_authenticate(self.owner)

        base = f'/api/vehicles/{self.vehicle.pk}/'

        self.assertEqual(
            self.client.get('/api/vehicles/').status_code, 200
        )
        self.assertEqual(
            self.client.get(base).status_code, 200
        )
        self.assertEqual(
            self.client.get(base + 'due/').status_code, 200
        )

    def test_garage_cannot_access_vehicle_apis(self):
        self.client.force_authenticate(self.garage)

        base = f'/api/vehicles/{self.vehicle.pk}/'

        self.assertEqual(
            self.client.get('/api/vehicles/').status_code, 403
        )
        self.assertEqual(
            self.client.post('/api/vehicles/', {}).status_code, 403
        )
        self.assertEqual(
            self.client.get(base).status_code, 403
        )
        self.assertEqual(
            self.client.patch(base, {}).status_code, 403
        )
        self.assertEqual(
            self.client.get(base + 'due/').status_code, 403
        )
        self.assertEqual(
            self.client.patch(
                base + 'odometer/',
                {'current_odometer': 55000}
            ).status_code, 403
        )
        self.assertEqual(
            self.client.delete(base).status_code, 403
        )

    def test_garage_cannot_book_or_cancel_services(self):
        self.client.force_authenticate(self.owner)

        booking = self.client.post('/api/records/', {
            'vehicle': self.vehicle.pk,
            'job': 1,
            'scheduled_for': str(timezone.localdate())
        })

        self.assertEqual(booking.status_code, 201)

        record_id = booking.data['id']

        self.client.force_authenticate(self.garage)

        self.assertEqual(
            self.client.get('/api/records/').status_code, 403
        )
        self.assertEqual(
            self.client.post('/api/records/', {
                'vehicle': self.vehicle.pk,
                'job': 1,
                'scheduled_for': str(timezone.localdate())
            }).status_code, 403
        )
        self.assertEqual(
            self.client.post(
                f'/api/records/{record_id}/cancel/'
            ).status_code, 403
        )

    def test_owner_cannot_access_garage_apis(self):
        self.client.force_authenticate(self.owner)

        endpoints = [
            '/api/garage/dashboard/',
            '/api/garage/records/',
            '/api/garage/jobs/',
        ]

        for endpoint in endpoints:
            with self.subTest(endpoint=endpoint):
                self.assertEqual(
                    self.client.get(endpoint).status_code, 403
                )

    def test_garage_can_access_garage_apis(self):
        self.client.force_authenticate(self.garage)

        endpoints = [
            '/api/garage/dashboard/',
            '/api/garage/records/',
            '/api/garage/jobs/',
        ]

        for endpoint in endpoints:
            with self.subTest(endpoint=endpoint):
                self.assertEqual(
                    self.client.get(endpoint).status_code, 200
                )

    def test_unauthenticated_users_are_blocked(self):
        endpoints = [
            '/api/vehicles/',
            '/api/records/',
            '/api/garage/dashboard/',
            '/api/garage/records/',
            '/api/garage/jobs/',
        ]

        for endpoint in endpoints:
            with self.subTest(endpoint=endpoint):
                self.assertEqual(
                    self.client.get(endpoint).status_code, 401
                )
