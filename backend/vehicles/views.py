from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.shortcuts import get_object_or_404

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from fleetcare.utils import error
from fleetcare.permissions import IsOwner

from records.models import ServiceRecord

from .models import Vehicle
from .serializers import VehicleSerializer
from .due import due_list
from .health import vehicle_health


def duplicate_registration_response():

    return Response(
        {
            'registration': [
                'A vehicle with this registration number '
                'already exists.'
            ]
        },
        status=400
    )


def is_duplicate_registration_error(exc):

    return (
        'UNIQUE constraint failed: vehicles_vehicle.registration'
        in str(exc)
    )


def vehicle_with_health(v):

    return {
        **VehicleSerializer(v).data,
        **vehicle_health(v)
    }


def delete_vehicle(v):

    try:

        with transaction.atomic():

            record_count = ServiceRecord.objects.filter(
                vehicle=v
            ).count()

            if record_count > 0:

                return Response(
                    {
                        'detail': (
                            'This vehicle cannot be deleted because '
                            'it has existing service records. '
                            'Your service history is protected.'
                        ),
                        'service_record_count': record_count
                    },
                    status=409
                )

            v.delete()

    except ProtectedError:

        return Response(
            {
                'detail': (
                    'This vehicle cannot be deleted because '
                    'it has protected related records.'
                )
            },
            status=409
        )

    return Response(status=204)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsOwner])
def vehicles(r):

    if r.method == 'POST':

        s = VehicleSerializer(data=r.data)

        s.is_valid(raise_exception=True)

        try:

            with transaction.atomic():

                s.save(owner=r.user)

        except IntegrityError as exc:

            if is_duplicate_registration_error(exc):

                return duplicate_registration_response()

            raise

        return Response(s.data, status=201)

    q = Vehicle.objects.filter(owner=r.user)

    for k in ['make', 'fuel']:

        if r.query_params.get(k):

            q = q.filter(
                **{k: r.query_params[k]}
            )

    return Response([
        vehicle_with_health(v)
        for v in q
    ])


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsOwner])
def vehicle(r, pk):

    v = get_object_or_404(
        Vehicle,
        pk=pk,
        owner=r.user
    )

    if r.method == 'GET':

        return Response(
            vehicle_with_health(v)
        )

    if r.method == 'DELETE':

        return delete_vehicle(v)

    allowed_fields = [
        'registration',
        'make',
        'model',
        'vehicle_type',
        'year',
        'fuel',
        'registered_on'
    ]

    invalid_fields = (
        set(r.data.keys()) - set(allowed_fields)
    )

    if invalid_fields:

        return error(
            'These fields cannot be updated here: '
            + ', '.join(sorted(invalid_fields))
        )

    data = {
        field: r.data[field]
        for field in allowed_fields
        if field in r.data
    }

    if not data:

        return error(
            'No vehicle details provided.'
        )

    s = VehicleSerializer(
        v,
        data=data,
        partial=True
    )

    s.is_valid(raise_exception=True)

    try:

        with transaction.atomic():

            for field, value in s.validated_data.items():

                setattr(v, field, value)

            v.save(
                update_fields=list(
                    s.validated_data.keys()
                )
            )

    except IntegrityError as exc:

        if is_duplicate_registration_error(exc):

            return duplicate_registration_response()

        raise

    return Response(
        VehicleSerializer(v).data
    )


def update_odometer(r, v):

    s = VehicleSerializer(
        v,
        data={
            'current_odometer': r.data.get(
                'current_odometer'
            )
        },
        partial=True
    )

    if not s.is_valid():

        return error(
            str(s.errors['current_odometer'][0])
        )

    s.save()

    return Response(s.data)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated, IsOwner])
def odometer(r, pk):

    v = get_object_or_404(
        Vehicle,
        pk=pk,
        owner=r.user
    )

    return update_odometer(r, v)


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsOwner])
def due(r, pk):

    v = get_object_or_404(
        Vehicle,
        pk=pk,
        owner=r.user
    )

    try:

        n = int(
            r.query_params.get(
                'odometer',
                v.current_odometer
            )
        )

        assert n >= 0

    except (ValueError, AssertionError):

        return error('Invalid odometer')

    return Response(
        due_list(v, n)
    )