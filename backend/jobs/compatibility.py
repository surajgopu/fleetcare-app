def is_service_applicable(job, vehicle):

    if (
        job.applicable_vehicle_types
        and vehicle.vehicle_type
        not in job.applicable_vehicle_types
    ):
        return False

    if (
        job.applicable_fuels
        and vehicle.fuel
        not in job.applicable_fuels
    ):
        return False

    return True

def is_scheduled_maintenance(job, vehicle):

    if not job.include_in_maintenance:
        return False

    if not job.interval_km and not job.interval_months:
        return False

    return is_service_applicable(job, vehicle)