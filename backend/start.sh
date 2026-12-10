#!/usr/bin/env bash
set -e

python manage.py migrate --noinput

python manage.py collectstatic --noinput

python manage.py shell -c "from jobs.models import JobType; from django.core.management import call_command; JobType.objects.exists() or call_command('seed_jobs')"

exec gunicorn fleetcare.wsgi:application --bind "0.0.0.0:${PORT:-8000}"