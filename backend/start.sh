#!/usr/bin/env bash

set -e

echo "========================================"
echo "Starting FleetCare V2.1"
echo "========================================"

echo "Applying database migrations..."
python manage.py migrate --noinput

echo "Checking application configuration..."
python manage.py check

echo "Checking demonstration data..."
python manage.py shell -c "from jobs.models import JobType; from django.core.management import call_command; JobType.objects.exists() or call_command('seed_jobs')"

echo "Checking vehicle cleaning catalogue..."
python manage.py seed_cleaning_services

echo "Collecting static files..."
python manage.py collectstatic --noinput

echo "Starting Gunicorn..."

exec gunicorn fleetcare.wsgi:application \
    --bind "0.0.0.0:${PORT:-8000}" \
    --access-logfile - \
    --error-logfile -