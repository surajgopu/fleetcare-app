import React from 'react'
import {FiTruck, FiZap, FiCalendar} from 'react-icons/fi'
import {getVehicleTypeLabel} from './VehicleIcon'

export default function ServiceCompatibility({job}) {
  const types = job.applicable_vehicle_types || []
  const fuels = job.applicable_fuels || []

  const scheduled =
    job.include_in_maintenance !== false &&
    Boolean(job.interval_km || job.interval_months)

  return (
    <div className="service-compatibility">

      <div className="service-compatibility-row">
        <FiTruck />

        <div>
          <small>Compatible vehicles</small>

          <span>
            {types.length
              ? types.map(getVehicleTypeLabel).join(', ')
              : 'All vehicle types'}
          </span>
        </div>
      </div>

      <div className="service-compatibility-row">
        <FiZap />

        <div>
          <small>Fuel compatibility</small>

          <span>
            {fuels.length
              ? fuels.join(', ')
              : 'All fuel types'}
          </span>
        </div>
      </div>

      <div className="service-compatibility-row">
        <FiCalendar />

        <div>
          <small>Service type</small>

          <span
            className={
              scheduled
                ? 'compatibility-scheduled'
                : 'compatibility-on-demand'
            }
          >
            {scheduled
              ? 'Scheduled maintenance'
              : 'On-demand service'}
          </span>
        </div>
      </div>

    </div>
  )
}