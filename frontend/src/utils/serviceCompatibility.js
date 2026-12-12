export function isServiceCompatible(job, vehicle) {
  if (!job || !vehicle) {
    return false
  }

  const types = job.applicable_vehicle_types || []
  const fuels = job.applicable_fuels || []

  const typeMatches =
    types.length === 0 ||
    types.includes(vehicle.vehicle_type)

  const fuelMatches =
    fuels.length === 0 ||
    fuels.includes(vehicle.fuel)

  return typeMatches && fuelMatches
}


export function getCompatibleServices(jobs, vehicle) {
  return jobs.filter(job =>
    isServiceCompatible(job, vehicle)
  )
}


export function isScheduledService(job) {
  return (
    job.include_in_maintenance !== false &&
    Boolean(job.interval_km || job.interval_months)
  )
}