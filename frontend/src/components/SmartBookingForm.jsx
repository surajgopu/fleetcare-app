import React, {useState} from 'react'
import './SmartBookingForm.css'
import {
  FiCalendar,
  FiCheckCircle,
  FiAlertCircle,
  FiTruck,
  FiTool,
  FiShield
} from 'react-icons/fi'

import {ClipLoader} from 'react-spinners'

import {request} from '../api'

import VehicleIcon, {
  getVehicleTypeLabel
} from './VehicleIcon'

import {
  getCompatibleServices,
  isScheduledService
} from '../utils/serviceCompatibility'


const money = value =>
  Number(value || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR'
  })


const localToday = () => {
  const date = new Date()

  const year = date.getFullYear()

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0')

  const day = String(
    date.getDate()
  ).padStart(2, '0')

  return `${year}-${month}-${day}`
}


export default function SmartBookingForm({
  vehicles,
  jobs,
  initialVehicle = '',
  initialJob = '',
  onBooked
}) {

  const startingVehicle = vehicles.find(
    vehicle =>
      String(vehicle.id) === String(initialVehicle)
  )

  const startingServices = getCompatibleServices(
    jobs,
    startingVehicle
  )

  const startingJob = startingServices.find(
    job => String(job.id) === String(initialJob)
  )

  const [vehicleId, setVehicleId] = useState(
    startingVehicle ? String(startingVehicle.id) : ''
  )

  const [jobId, setJobId] = useState(
    startingJob ? String(startingJob.id) : ''
  )

  const [date, setDate] = useState(localToday())

  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')

  const [success, setSuccess] = useState('')


  const vehicle = vehicles.find(
    item => String(item.id) === vehicleId
  )

  const compatibleJobs = getCompatibleServices(
    jobs,
    vehicle
  )

  const selectedJob = compatibleJobs.find(
    item => String(item.id) === jobId
  )


  function changeVehicle(value) {

    setVehicleId(value)

    const nextVehicle = vehicles.find(
      item => String(item.id) === value
    )

    const nextServices = getCompatibleServices(
      jobs,
      nextVehicle
    )

    const stillCompatible = nextServices.some(
      item => String(item.id) === jobId
    )

    if (!stillCompatible) {
      setJobId('')
    }

    setError('')
    setSuccess('')
  }


  async function submit(event) {

    event.preventDefault()

    if (busy) return

    setError('')
    setSuccess('')

    if (!vehicle || !selectedJob || !date) {

      setError(
        'Please select a vehicle, compatible service and date.'
      )

      return
    }

    if (date < localToday()) {

      setError(
        'Appointment date cannot be in the past.'
      )

      return
    }

    setBusy(true)

    try {

      await request(
        '/api/records/',
        'POST',
        {
          vehicle: Number(vehicleId),
          job: Number(jobId),
          scheduled_for: date
        }
      )

      setSuccess(
        `${selectedJob.name} booked successfully for ${vehicle.make} ${vehicle.model}.`
      )

      setJobId('')

      if (onBooked) {
        onBooked()
      }

    } catch (e) {

      setError(e.message)

    } finally {

      setBusy(false)
    }
  }


  return (
    <div className="smart-booking">

      <form
        className="panel smart-booking-form"
        onSubmit={submit}
      >

        <div className="sb-section-heading">

          <span className="sb-step">1</span>

          <div>
            <h3>Select your vehicle</h3>
            <p>Choose the vehicle requiring service.</p>
          </div>

        </div>

        <label className="sb-field">

          <span>Vehicle</span>

          <select
            value={vehicleId}
            onChange={e =>
              changeVehicle(e.target.value)
            }
            required
            disabled={busy}
          >

            <option value="">
              Select a vehicle
            </option>

            {vehicles.map(item => (

              <option
                key={item.id}
                value={item.id}
              >
                {item.registration} — {item.make} {item.model}
              </option>

            ))}

          </select>

        </label>

        {vehicles.length === 0 && (

          <div className="sb-notice">
            Register a vehicle before booking a service.
          </div>

        )}

        {vehicle && (

          <div className="sb-vehicle-preview">

            <div className="sb-vehicle-icon">

              <VehicleIcon
                type={vehicle.vehicle_type}
                size={30}
              />

            </div>

            <div>

              <strong>
                {vehicle.make} {vehicle.model}
              </strong>

              <p>
                {vehicle.registration}
              </p>

              <small>
                {getVehicleTypeLabel(vehicle.vehicle_type)}
                {' · '}
                {vehicle.fuel}
              </small>

            </div>

          </div>

        )}


        <div className="sb-section-heading">

          <span className="sb-step">2</span>

          <div>
            <h3>Select a service</h3>
            <p>Only compatible services are displayed.</p>
          </div>

        </div>

        {vehicle && (

          <div className="sb-compatible-count">

            <FiShield />

            <span>
              {compatibleJobs.length} of {jobs.length}
              {' '}services compatible with your vehicle
            </span>

          </div>

        )}

        <label className="sb-field">

          <span>Service</span>

          <select
            value={jobId}
            onChange={e => {
              setJobId(e.target.value)
              setError('')
              setSuccess('')
            }}
            disabled={
              !vehicle ||
              compatibleJobs.length === 0 ||
              busy
            }
            required
          >

            <option value="">

              {vehicle
                ? 'Select a compatible service'
                : 'Select a vehicle first'}

            </option>

            {compatibleJobs.map(job => (

              <option
                key={job.id}
                value={job.id}
              >
                {job.name} — {money(job.standard_cost)}
              </option>

            ))}

          </select>

        </label>

        {vehicle && compatibleJobs.length === 0 && (

          <div className="sb-notice">
            No compatible services are currently available.
          </div>

        )}

        {selectedJob && (

          <div className="sb-service-preview">

            <FiTool size={22} />

            <div>

              <strong>
                {selectedJob.name}
              </strong>

              <p>
                {selectedJob.workshop_name}
              </p>

              <span className="sb-service-type">

                {isScheduledService(selectedJob)
                  ? 'Scheduled maintenance'
                  : 'On-demand service'}

              </span>

            </div>

          </div>

        )}


        <div className="sb-section-heading">

          <span className="sb-step">3</span>

          <div>
            <h3>Choose appointment date</h3>
            <p>Select your preferred service date.</p>
          </div>

        </div>

        <label className="sb-field">

          <span>Appointment date</span>

          <input
            type="date"
            value={date}
            min={localToday()}
            disabled={busy}
            required
            onChange={e => {
              setDate(e.target.value)
              setError('')
              setSuccess('')
            }}
          />

        </label>


        {error && (

          <div
            className="sb-feedback sb-error"
            role="alert"
          >

            <FiAlertCircle />

            <span>{error}</span>

          </div>

        )}

        {success && (

          <div
            className="sb-feedback sb-success"
            role="status"
          >

            <FiCheckCircle />

            <span>{success}</span>

          </div>

        )}

        <button
          type="submit"
          className="sb-submit"
          disabled={
            busy ||
            !vehicle ||
            !selectedJob ||
            !date
          }
        >

          {busy ? (

            <>
              <ClipLoader
                size={17}
                color="#ffffff"
              />
              Booking service...
            </>

          ) : (

            <>
              <FiCheckCircle />
              Confirm booking
            </>

          )}

        </button>

      </form>


      <aside className="panel sb-summary">

        <h3>Booking summary</h3>

        <p>
          Review your appointment details.
        </p>

        <div className="sb-summary-row">

          <FiTruck />

          <div>

            <small>Vehicle</small>

            <strong>

              {vehicle
                ? `${vehicle.make} ${vehicle.model}`
                : 'Not selected'}

            </strong>

          </div>

        </div>

        <div className="sb-summary-row">

          <FiTool />

          <div>

            <small>Service</small>

            <strong>

              {selectedJob
                ? selectedJob.name
                : 'Not selected'}

            </strong>

          </div>

        </div>

        <div className="sb-summary-row">

          <FiCalendar />

          <div>

            <small>Appointment date</small>

            <strong>
              {date || 'Not selected'}
            </strong>

          </div>

        </div>

        <div className="sb-summary-total">

          <span>Estimated service cost</span>

          <strong>

            {selectedJob
              ? money(selectedJob.standard_cost)
              : '—'}

          </strong>

        </div>

        <div className="sb-summary-note">

          <FiShield />

          <span>
            The quoted price is saved when you book.
            The workshop will confirm the final cost
            after servicing.
          </span>

        </div>

      </aside>

    </div>
  )
}