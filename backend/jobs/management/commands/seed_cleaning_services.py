from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.db import transaction

from jobs.models import JobType


VEHICLE_PACKAGES = [
    ("car", "Car", 299, 799, 1299),
    ("scooter", "Scooter", 149, 249, 399),
    ("motorcycle", "Motorcycle", 149, 299, 499),
    ("suv", "SUV", 399, 999, 1599),
    ("van", "Van", 499, 1199, 1799),
    ("truck", "Truck", 699, 1499, 2499),
    ("other", "Other Vehicle", 399, 899, 1499),
]


ALL_VEHICLES = [
    "car",
    "scooter",
    "motorcycle",
    "suv",
    "van",
    "truck",
    "other",
]


FOUR_WHEELERS = [
    "car",
    "suv",
    "van",
    "truck",
]


EXTRA_SERVICES = [
    (
        "Foam Wash",
        "Vehicle Wash",
        499,
        ALL_VEHICLES,
    ),
    (
        "Waterless Wash",
        "Vehicle Wash",
        399,
        ALL_VEHICLES,
    ),
    (
        "Wheel and Tyre Cleaning",
        "Exterior Cleaning",
        299,
        ALL_VEHICLES,
    ),
    (
        "Exterior Waxing",
        "Exterior Cleaning",
        599,
        ALL_VEHICLES,
    ),
    (
        "Underbody Wash",
        "Exterior Cleaning",
        399,
        FOUR_WHEELERS,
    ),
    (
        "Interior Vacuum Cleaning",
        "Interior Cleaning",
        299,
        FOUR_WHEELERS,
    ),
    (
        "Dashboard Cleaning and Polishing",
        "Interior Cleaning",
        349,
        FOUR_WHEELERS,
    ),
    (
        "Seat and Upholstery Cleaning",
        "Interior Cleaning",
        799,
        FOUR_WHEELERS,
    ),
    (
        "Carpet and Floor Mat Cleaning",
        "Interior Cleaning",
        399,
        FOUR_WHEELERS,
    ),
    (
        "AC Vent Cleaning",
        "Interior Cleaning",
        499,
        FOUR_WHEELERS,
    ),
    (
        "Complete Interior Deep Cleaning",
        "Interior Cleaning",
        1499,
        FOUR_WHEELERS,
    ),
    (
        "Cabin Sanitization",
        "Interior Cleaning",
        599,
        FOUR_WHEELERS,
    ),
]


class Command(BaseCommand):

    help = "Add compatible washing and cleaning services."

    def add_arguments(self, parser):
        parser.add_argument(
            "--garage",
            default="Suresh",
            help="Username of the garage owner.",
        )

    @transaction.atomic
    def handle(self, *args, **options):

        User = get_user_model()

        garage = User.objects.filter(
            username__iexact=options["garage"],
            user_type="garage",
        ).first()

        if garage is None:
            raise CommandError(
                "Garage account not found."
            )

        existing_job = JobType.objects.filter(
            garage=garage
        ).first()

        workshop_name = (
            existing_job.workshop_name
            if existing_job
            else garage.username
        )

        services = []

        for vehicle_type, label, basic, full, premium in VEHICLE_PACKAGES:

            services.extend([
                (
                    f"Basic {label} Wash",
                    "Vehicle Wash",
                    basic,
                    [vehicle_type],
                ),
                (
                    f"Full {label} Wash",
                    "Vehicle Wash",
                    full,
                    [vehicle_type],
                ),
                (
                    f"Premium {label} Wash",
                    "Vehicle Wash",
                    premium,
                    [vehicle_type],
                ),
            ])

        services.extend(EXTRA_SERVICES)

        created_count = 0
        existing_count = 0

        for name, category, price, types in services:

            if JobType.objects.filter(
                garage=garage,
                name__iexact=name,
            ).exists():

                existing_count += 1
                continue

            JobType.objects.create(
                garage=garage,
                name=name,
                workshop_name=workshop_name,
                category=category,
                standard_cost=price,
                interval_km=None,
                interval_months=None,
                rating=4.0,
                imageUrl="",
                is_authorised_only=False,
                applicable_vehicle_types=types,
                applicable_fuels=[],
                include_in_maintenance=False,
            )

            created_count += 1

            self.stdout.write(
                self.style.SUCCESS(f"Added: {name}")
            )

        self.stdout.write("")

        self.stdout.write(
            self.style.SUCCESS(
                f"New services created: {created_count}"
            )
        )

        self.stdout.write(
            f"Existing services skipped: {existing_count}"
        )

        self.stdout.write(
            f"Total catalogue services: {JobType.objects.count()}"
        )