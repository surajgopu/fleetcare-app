import re

from django.db import migrations


def normalize_registrations(apps, schema_editor):

    Vehicle = apps.get_model('vehicles', 'Vehicle')

    db_alias = schema_editor.connection.alias

    vehicles = list(
        Vehicle.objects.using(db_alias).all()
    )

    seen = {}
    updates = []

    # Step 1: Check all registration numbers
    for vehicle in vehicles:

        normalized = re.sub(
            r'[\s-]+',
            '',
            vehicle.registration
        ).upper()

        # Validate the normalized registration
        if not re.fullmatch(r'[A-Z0-9]+', normalized):
            raise RuntimeError(
                f'Invalid registration number for '
                f'vehicle ID {vehicle.id}: '
                f'{vehicle.registration}'
            )

        # Check for duplicate registration numbers
        if normalized in seen:
            raise RuntimeError(
                f'Duplicate registration detected: '
                f'{normalized}. Vehicle IDs: '
                f'{seen[normalized]} and {vehicle.id}. '
                f'Resolve the duplicate before migrating.'
            )

        seen[normalized] = vehicle.id

        if vehicle.registration != normalized:
            updates.append((vehicle.id, normalized))

    # Step 2: Update only after all records pass validation
    for vehicle_id, registration in updates:

        Vehicle.objects.using(db_alias).filter(
            id=vehicle_id
        ).update(
            registration=registration
        )

    print(
        f'Successfully normalized '
        f'{len(updates)} registration number(s).'
    )


class Migration(migrations.Migration):

    dependencies = [
        ('vehicles', '0002_vehicle_vehicle_type'),
    ]

    operations = [
        migrations.RunPython(
            normalize_registrations,
            reverse_code=migrations.RunPython.noop
        ),
    ]