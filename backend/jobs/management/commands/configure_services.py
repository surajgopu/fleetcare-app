from django.core.management.base import BaseCommand
from django.db import transaction

from jobs.models import JobType
from jobs.service_rules import SERVICE_RULES


class Command(BaseCommand):

    help = 'Configure FleetCare service compatibility rules.'

    def add_arguments(self, parser):

        parser.add_argument(
            '--apply',
            action='store_true',
            help='Save compatibility changes to the database.'
        )

        parser.add_argument(
            '--garage',
            default='Suresh',
            help='Username of the garage whose jobs are configured.'
        )

    @transaction.atomic
    def handle(self, *args, **options):

        apply = options['apply']

        jobs = JobType.objects.filter(
            garage__username=options['garage']
        ).order_by('id')

        configured = 0
        scheduled = 0
        on_demand = 0
        unmatched = 0

        for job in jobs:

            rules = SERVICE_RULES.get(job.name)

            if rules is None:

                unmatched += 1

                self.stdout.write(
                    self.style.WARNING(
                        f'No rule found: {job.name}'
                    )
                )

                continue

            if apply:

                for field, value in rules.items():

                    setattr(job, field, value)

                job.save(
                    update_fields=list(rules.keys())
                )

            configured += 1

            if rules['include_in_maintenance']:

                scheduled += 1

            else:

                on_demand += 1

            vehicle_types = (
                ', '.join(rules['applicable_vehicle_types'])
                or 'All types'
            )

            fuels = (
                ', '.join(rules['applicable_fuels'])
                or 'All fuels'
            )

            maintenance = (
                'Scheduled'
                if rules['include_in_maintenance']
                else 'On demand'
            )

            self.stdout.write(
                f'{job.id} | {job.name} | '
                f'{vehicle_types} | {fuels} | '
                f'{maintenance}'
            )

        self.stdout.write('\nConfiguration summary')

        self.stdout.write(
            f'Matched services: {configured}'
        )

        self.stdout.write(
            f'Scheduled services: {scheduled}'
        )

        self.stdout.write(
            f'On-demand services: {on_demand}'
        )

        self.stdout.write(
            f'Unmatched services: {unmatched}'
        )

        if apply:

            self.stdout.write(
                self.style.SUCCESS(
                    'Service compatibility saved successfully.'
                )
            )

        else:

            self.stdout.write(
                self.style.WARNING(
                    'Preview only. No database changes made.'
                )
            )