from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta

from users.models import User
from jobs.models import JobType
from jobs.service_rules import SERVICE_RULES
from vehicles.models import Vehicle
from vehicles.utils import normalize_registration
from records.models import ServiceRecord


class Command(BaseCommand):

    def handle(self, *args, **kwargs):

        owner, _ = User.objects.get_or_create(
            username='Devika'
        )
        owner.set_password('secret123')
        owner.save()

        garage, _ = User.objects.get_or_create(
            username='Suresh',
            defaults={'user_type': 'garage'}
        )
        garage.set_password('secret123')
        garage.save()

        groups = {
            'Periodic Service': (
                'Engine oil and filter change|'
                'Full periodic service|'
                'Air filter replacement|'
                'Warranty inspection|'
                'Spark plug replacement|'
                'Coolant flush|'
                'Transmission fluid|'
                'Fuel filter replacement|'
                'Timing belt inspection|'
                'Cabin filter|'
                'Chain lubrication|'
                'Valve adjustment|'
                'Engine tune-up|'
                'Drive belt replacement|'
                'General inspection'
            ),

            'Brakes & Suspension': (
                'Brake pad replacement|'
                'Brake fluid replacement|'
                'Wheel balancing|'
                'Airbag inspection|'
                'Shock absorber replacement|'
                'Brake disc replacement|'
                'Suspension inspection|'
                'Steering inspection|'
                'Brake shoe replacement|'
                'ABS diagnosis|'
                'Wheel bearing replacement|'
                'Fork oil service|'
                'Brake cleaning|'
                'Alignment inspection'
            ),

            'Electrical & Battery': (
                'Battery test|'
                'Battery replacement|'
                'ECU remapping|'
                'Alternator test|'
                'Starter motor service|'
                'Headlight replacement|'
                'Wiring inspection|'
                'Fuse replacement|'
                'Horn repair|'
                'Warranty electrical service|'
                'Sensor diagnosis|'
                'Charging system test|'
                'Wiper motor repair'
            ),

            'Body & Detailing': (
                'Exterior wash|'
                'Interior detailing|'
                'Paint protection|'
                'Rust inspection|'
                'Windscreen chip repair|'
                'Airbag replacement|'
                'Polishing|'
                'Ceramic coating|'
                'Door seal replacement|'
                'Underbody cleaning|'
                'Warranty body repair|'
                'Glass treatment'
            )
        }

        i = 0

        for cat, names in groups.items():

            for name in names.split('|'):

                i += 1

                JobType.objects.get_or_create(
                    id=i,
                    defaults=dict(
                        name=name,
                        category=cat,
                        garage=garage,
                        workshop_name='AutoCare Point',
                        standard_cost=500 + i * 145,

                        **SERVICE_RULES[name],

                        interval_km=(
                            None if i in range(41, 55)
                            else 10000 + (i % 4) * 5000
                        ),

                        interval_months=(
                            None if i in [
                                3, 8, 13, 18, 23,
                                28, 43, 47, 52
                            ]
                            else 6 + (i % 4) * 6
                        ),

                        rating=3.5 + (i % 4) * 0.5,

                        imageUrl=(
                            f'https://picsum.photos/seed/job{i}/600/360'
                        ),

                        is_authorised_only=(
                            i in [4, 19, 27, 35, 48, 52]
                        )
                    )
                )

        today = timezone.localdate()

        demo_vehicles = [
            (
                'TS09EK4412',
                'Maruti',
                'Swift',
                'car',
                2021,
                52400,
                1095
            ),
            (
                'TS07AB1190',
                'Honda',
                'Activa',
                'scooter',
                2023,
                4100,
                426
            )
        ]

        for plate, make, model, vehicle_type, year, km, age in demo_vehicles:

            # Normalize registration before database lookup.
            plate = normalize_registration(plate)

            v, created = Vehicle.objects.get_or_create(
                registration=plate,
                defaults=dict(
                    owner=owner,
                    make=make,
                    model=model,
                    vehicle_type=vehicle_type,
                    year=year,
                    fuel='Petrol',
                    registered_on=today - timedelta(days=age),
                    current_odometer=km
                )
            )

            # Do not modify vehicles belonging to another owner.
            if v.owner_id != owner.id:

                self.stdout.write(
                    self.style.WARNING(
                        f'Skipping vehicle {plate}: '
                        f'it belongs to another owner.'
                    )
                )

                continue

            # Update classification only when necessary.
            if (
                not created
                and v.vehicle_type == 'other'
                and v.make == make
                and v.model == model
            ):
                Vehicle.objects.filter(pk=v.pk).update(
                    vehicle_type=vehicle_type
                )

            j = JobType.objects.get(pk=1)

            service_odometer = (
                1000 if model == 'Activa' else 39000
            )

            service_date = today - timedelta(
                days=400 if model == 'Activa' else 90
            )

            ServiceRecord.objects.get_or_create(
                vehicle=v,
                job_type=j,
                status='collected',
                odometer_at_service=service_odometer,
                defaults=dict(
                    garage=garage,
                    scheduled_for=service_date,
                    collected_on=service_date,
                    cost=j.standard_cost,
                    final_cost=j.standard_cost,
                    job_name=j.name,
                    workshop_name=j.workshop_name
                )
            )

        self.stdout.write(
            self.style.SUCCESS('FleetCare sample data ready')
        )