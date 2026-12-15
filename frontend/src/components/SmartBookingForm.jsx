
import React, {useState, useEffect, useRef} from 'react'

import {
  FiCalendar,
  FiCheckCircle,
  FiAlertCircle,
  FiTruck,
  FiTool,
  FiShield,
  FiPlus,
  FiChevronDown,
  FiChevronUp,
  FiDroplet,
  FiX,
  FiClock
} from 'react-icons/fi'

import {ClipLoader} from 'react-spinners'
import {request} from '../api'

import VehicleIcon, {
  getVehicleTypeLabel
} from './VehicleIcon'

import {
  getCompatibleServices
} from '../utils/serviceCompatibility'

import './SmartBookingAddons.css'

const MAX_SERVICES = 20

const CLEANING_CATEGORIES = [
  'Vehicle Wash',
  'Interior Cleaning',
  'Exterior Cleaning'
]

const ACTIVE_STATUSES = [
  'booked',
  'in_service',
  'ready'
]

const money = value =>
  Number(value || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR'
  })

const number = value =>
  Number(value).toLocaleString('en-IN')

const isCleaning = job =>
  CLEANING_CATEGORIES.includes(job.category)

const isWashPackage = job =>
  job.category === 'Vehicle Wash' &&
  /^(basic|full|premium)\s.+\swash$/i.test(job.name)

function localToday() {

  const date = new Date()

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-')
}

function maintenanceReason(row) {

  if (!row) return ''

  const reasons = []

  if (row.km_remaining != null) {

    const km = Number(row.km_remaining)

    reasons.push(
      km < 0
        ? `${number(Math.abs(km))} km overdue`
        : km === 0
          ? 'Mileage limit reached'
          : `${number(km)} km remaining`
    )
  }

  if (row.days_remaining != null) {

    const days = Number(row.days_remaining)

    reasons.push(
      days < 0
        ? `${number(Math.abs(days))} days overdue`
        : days === 0
          ? 'Due today'
          : `${number(days)} days remaining`
    )
  }

  return reasons.join(' · ')
}

function SectionHeading({
  step,
  title,
  description
}) {

  return (
    <div className="sb-section-heading">

      <span className="sb-step">{step}</span>

      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

    </div>
  )
}

export default function SmartBookingForm({
  vehicles,
  jobs,
  initialVehicle = '',
  initialJob = '',
  onBooked
}) {

  const startingVehicle = vehicles.find(
    item => String(item.id) === String(initialVehicle)
  )

  const [vehicleId, setVehicleId] = useState(
    startingVehicle ? String(startingVehicle.id) : ''
  )

  const [selectedIds, setSelectedIds] = useState([])

  const [dueRows, setDueRows] = useState([])
  const [activeIds, setActiveIds] = useState([])

  const [loadedVehicle, setLoadedVehicle] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)

  const [filter, setFilter] = useState('overdue')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const [showCleaning, setShowCleaning] = useState(false)
  const [cleaningCategory, setCleaningCategory] = useState('All')

  const [date, setDate] = useState(localToday())
  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const submitting = useRef(false)

  const pendingInitialJob = useRef(
    initialJob ? Number(initialJob) : null
  )

  const vehicle = vehicles.find(
    item => String(item.id) === vehicleId
  )

  const compatibleJobs = vehicle
    ? getCompatibleServices(jobs, vehicle)
    : []

  useEffect(() => {

    setDueRows([])
    setActiveIds([])
    setLoadedVehicle('')
    setLoadError('')

    if (!vehicleId) {
      setLoading(false)
      return
    }

    let active = true

    const controller = new AbortController()

    setLoading(true)

    async function loadMaintenance() {

      try {

        const [maintenance, records] = await Promise.all([

          request(
            `/api/vehicles/${vehicleId}/due/`,
            'GET',
            undefined,
            {signal: controller.signal}
          ),

          request(
            `/api/records/?vehicle=${vehicleId}`,
            'GET',
            undefined,
            {signal: controller.signal}
          )

        ])

        if (!active) return

        if (
          !Array.isArray(maintenance) ||
          !Array.isArray(records)
        ) {
          throw new Error(
            'Unexpected maintenance response.'
          )
        }

        const booked = records
          .filter(record =>
            ACTIVE_STATUSES.includes(record.status)
          )
          .map(record => Number(record.job))

        setDueRows(maintenance)
        setActiveIds(booked)
        setLoadedVehicle(vehicleId)

      } catch (e) {

        if (active && e.name !== 'AbortError') {
          setLoadError(
            e.message || 'Could not load maintenance.'
          )
        }

      } finally {

        if (active) {
          setLoading(false)
        }

      }
    }

    loadMaintenance()

    return () => {
      active = false
      controller.abort()
    }

  }, [vehicleId, reload])

  const dataReady =
    Boolean(vehicleId) &&
    loadedVehicle === vehicleId &&
    !loading &&
    !loadError

  const dueMap = new Map(
    dueRows.map(row => [
      Number(row.job),
      row
    ])
  )

  const activeSet = new Set(activeIds)

  const overdueRows = dueRows.filter(
    row => row.urgency === 'overdue'
  )

  const soonRows = dueRows.filter(
    row => row.urgency === 'soon'
  )

  const fineRows = dueRows.filter(
    row => row.urgency === 'fine'
  )

  const bookedOverdueCount = overdueRows.filter(
    row => activeSet.has(Number(row.job))
  ).length

  const eligibleJobs = compatibleJobs.filter(job => {

    if (activeSet.has(job.id)) return false

    if (isCleaning(job)) return true

    const urgency = dueMap.get(job.id)?.urgency

    return (
      urgency === 'overdue' ||
      urgency === 'soon'
    )
  })

  const selectedServices = selectedIds
    .map(id => eligibleJobs.find(job => job.id === id))
    .filter(Boolean)

  const selectedGarage = selectedServices[0]?.garage

  const availableJobs = eligibleJobs.filter(job =>
    selectedServices.length === 0 ||
    job.garage === selectedGarage
  )

  const recommendedJobs = availableJobs
    .filter(job => !isCleaning(job))
    .sort((a, b) =>
      (dueMap.get(b.id)?.progress || 0) -
      (dueMap.get(a.id)?.progress || 0)
    )

  const categories = [
    'All',
    ...new Set(
      recommendedJobs.map(job => job.category)
    )
  ]

  const visibleJobs = recommendedJobs.filter(job => {

    const row = dueMap.get(job.id)

    const statusMatch =
      filter === 'all' ||
      (
        filter === 'selected'
          ? selectedIds.includes(job.id)
          : row?.urgency === filter
      )

    const searchMatch =
      `${job.name} ${job.category} ${job.workshop_name}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())

    const categoryMatch =
      category === 'All' ||
      job.category === category

    return statusMatch && searchMatch && categoryMatch

  })

  const cleaningJobs = availableJobs.filter(isCleaning)

  const visibleCleaning = cleaningJobs
    .filter(job =>
      cleaningCategory === 'All' ||
      job.category === cleaningCategory
    )
    .sort((a, b) =>
      Number(isWashPackage(b)) -
      Number(isWashPackage(a)) ||
      Number(a.standard_cost) -
      Number(b.standard_cost)
    )

  const selectedMaintenance = selectedServices.filter(
    job => !isCleaning(job)
  )

  const selectedCleaning = selectedServices.filter(
    isCleaning
  )

  const selectedOverdue = selectedMaintenance.filter(
    job => dueMap.get(job.id)?.urgency === 'overdue'
  ).length

  const selectedSoon = selectedMaintenance.filter(
    job => dueMap.get(job.id)?.urgency === 'soon'
  ).length

  const remainingOverdue = Math.max(
    0,
    overdueRows.length -
    bookedOverdueCount -
    selectedOverdue
  )

  const total = selectedServices.reduce(
    (sum, job) => sum + Number(job.standard_cost),
    0
  )

  useEffect(() => {

    if (!dataReady) return

    const allowedIds = new Set(
      eligibleJobs.map(job => job.id)
    )

    const initialId = pendingInitialJob.current

    pendingInitialJob.current = null

    setSelectedIds(previous => {

      const next = previous.filter(
        id => allowedIds.has(id)
      )

      if (
        initialId &&
        allowedIds.has(initialId) &&
        next.length === 0
      ) {
        return [initialId]
      }

      if (
        next.length === previous.length &&
        next.every((id, index) => id === previous[index])
      ) {
        return previous
      }

      return next

    })

    if (initialId && !allowedIds.has(initialId)) {

      setError(
        'The requested service is not currently recommended ' +
        'or already has an active booking.'
      )
    }

    if (initialId && allowedIds.has(initialId)) {

      const job = eligibleJobs.find(
        item => item.id === initialId
      )

      if (job && isCleaning(job)) {
        setShowCleaning(true)
      } else {

        const urgency = dueMap.get(initialId)?.urgency

        if (urgency === 'soon') {
          setFilter('soon')
        }
      }
    }

  }, [dataReady, dueRows, activeIds, jobs, vehicles])

  function resetFeedback() {
    setError('')
    setSuccess('')
  }

  function changeVehicle(value) {

    pendingInitialJob.current = null

    setVehicleId(value)
    setSelectedIds([])
    setDueRows([])
    setActiveIds([])
    setLoadedVehicle('')

    setFilter('overdue')
    setSearch('')
    setCategory('All')

    setShowCleaning(false)
    setCleaningCategory('All')

    resetFeedback()
  }

  function removeService(id) {

    setSelectedIds(previous =>
      previous.filter(item => item !== id)
    )

    resetFeedback()
  }

  function toggleService(job) {

    if (busy || !dataReady) return

    resetFeedback()

    if (selectedIds.includes(job.id)) {
      removeService(job.id)
      return
    }

    if (!eligibleJobs.some(item => item.id === job.id)) {
      setError('This service is not currently eligible.')
      return
    }

    if (
      selectedServices.length &&
      job.garage !== selectedGarage
    ) {
      setError(
        'All services must belong to the same garage.'
      )
      return
    }

    let next = [...selectedIds]

    if (isWashPackage(job)) {

      const washIds = compatibleJobs
        .filter(isWashPackage)
        .map(item => item.id)

      next = next.filter(
        id => !washIds.includes(id)
      )
    }

    if (next.length >= MAX_SERVICES) {
      setError('A maximum of 20 services can be selected.')
      return
    }

    setSelectedIds([...next, job.id])
  }

  function changeFilter(value) {

    setFilter(value)
    setCategory('All')
    setSearch('')
  }

  async function submit(event) {

    event.preventDefault()

    if (submitting.current) return

    resetFeedback()

    if (!dataReady) {
      setError('Load the vehicle maintenance information first.')
      return
    }

    if (!vehicle || !selectedServices.length || !date) {
      setError(
        'Select a vehicle, at least one service and a date.'
      )
      return
    }

    if (date < localToday()) {
      setError('Appointment date cannot be in the past.')
      return
    }

    if (selectedServices.length > MAX_SERVICES) {
      setError('A maximum of 20 services can be booked.')
      return
    }

    submitting.current = true
    setBusy(true)

    try {

      const result = await request(
        '/api/records/bulk/',
        'POST',
        {
          vehicle: Number(vehicleId),
          jobs: selectedServices.map(job => job.id),
          scheduled_for: date
        }
      )

      setSuccess(
        `${result.booking_count} service(s) booked successfully. ` +
        `Total quoted cost: ${money(result.total_cost)}.`
      )

      setSelectedIds([])
      setFilter('overdue')
      setSearch('')
      setCategory('All')
      setCleaningCategory('All')

      setReload(previous => previous + 1)

      if (onBooked) onBooked()

    } catch (e) {

      setError(e.message)

    } finally {

      submitting.current = false
      setBusy(false)

    }
  }

  return (
    <div className="smart-booking">

      <form
        className="panel smart-booking-form"
        onSubmit={submit}
      >

        <SectionHeading
          step={1}
          title="Select your vehicle"
          description="Get maintenance recommendations for your vehicle."
        />

        <label className="sb-field">

          <span>Vehicle</span>

          <select
            value={vehicleId}
            onChange={e => changeVehicle(e.target.value)}
            required
            disabled={busy}
          >

            <option value="">Select a vehicle</option>

            {vehicles.map(item => (
              <option key={item.id} value={item.id}>
                {item.registration} — {item.make} {item.model}
              </option>
            ))}

          </select>

        </label>

        {vehicles.length === 0 && (
          <div className="sb-notice">
            Register a vehicle before booking maintenance.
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

              <p>{vehicle.registration}</p>

              <small>
                {getVehicleTypeLabel(vehicle.vehicle_type)}
                {' · '}
                {vehicle.fuel}
                {' · '}
                {number(vehicle.current_odometer)} km
              </small>

            </div>

          </div>
        )}

        <SectionHeading
          step={2}
          title="Recommended maintenance"
          description="Choose the maintenance your vehicle currently needs."
        />

        {!vehicle && (
          <div className="sb-notice">
            Select a vehicle to view maintenance recommendations.
          </div>
        )}

        {vehicle && loading && (
          <div className="sm-loading">
            <ClipLoader size={20} color="#0f766e" />
            Analysing your vehicle maintenance...
          </div>
        )}

        {loadError && (
          <div className="sb-feedback sb-error">

            <FiAlertCircle />

            <div>
              <strong>Could not load maintenance</strong>
              <p>{loadError}</p>

              <button
                type="button"
                className="sm-text-button"
                onClick={() => setReload(n => n + 1)}
              >
                Retry
              </button>
            </div>

          </div>
        )}

        {dataReady && (
          <>

            <div className="sm-metrics">

              <div className="sm-metric sm-red">
                <FiAlertCircle />
                <small>Overdue</small>
                <strong>{overdueRows.length}</strong>
              </div>

              <div className="sm-metric sm-amber">
                <FiClock />
                <small>Due soon</small>
                <strong>{soonRows.length}</strong>
              </div>

              <div className="sm-metric sm-green">
                <FiCheckCircle />
                <small>Up to date</small>
                <strong>{fineRows.length}</strong>
              </div>

            </div>

            <div className="sm-advice">

              <FiShield />

              <div>
                <strong>Smart maintenance recommendations</strong>

                <p>
                  Only overdue and upcoming maintenance
                  is recommended. Up-to-date services are
                  excluded to avoid unnecessary spending.
                </p>
              </div>

            </div>

            {bookedOverdueCount > 0 && (
              <div className="sb-notice">
                {bookedOverdueCount} overdue service(s)
                already have active bookings and cannot
                be selected again.
              </div>
            )}

            <div className="sa-filters">

              {[
                ['overdue', 'Overdue'],
                ['soon', 'Due soon'],
                ['all', 'All recommended'],
                ['selected', 'Selected']
              ].map(([value, label]) => (

                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  className={`sa-filter ${
                    filter === value ? 'active' : ''
                  }`}
                  onClick={() => changeFilter(value)}
                  disabled={busy}
                >
                  {label}
                </button>

              ))}

            </div>

            <label className="sb-field">

              <span>Search recommended services</span>

              <input
                type="search"
                value={search}
                placeholder="Search oil, brakes, filters..."
                onChange={e => setSearch(e.target.value)}
                disabled={busy}
              />

            </label>

            <label className="sb-field">

              <span>Service category</span>

              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                disabled={busy}
              >

                {categories.map(item => (
                  <option key={item} value={item}>
                    {item === 'All'
                      ? 'All categories'
                      : item}
                  </option>
                ))}

              </select>

            </label>

            <div className="sm-list-heading">

              <span>
                {visibleJobs.length} services available
              </span>

              <strong>
                {selectedMaintenance.length} selected
              </strong>

            </div>

            <div className="sm-service-list">

              {visibleJobs.map(job => {

                const row = dueMap.get(job.id)

                const selected = selectedIds.includes(job.id)

                const overdue = row?.urgency === 'overdue'

                return (
                  <button
                    type="button"
                    key={job.id}
                    aria-pressed={selected}
                    disabled={busy}
                    onClick={() => toggleService(job)}
                    className={`sm-service ${
                      selected ? 'selected' : ''
                    }`}
                  >

                    <span className="sm-check">

                      {selected
                        ? <FiCheckCircle />
                        : <FiPlus />}

                    </span>

                    <span className="sm-service-info">

                      <strong>{job.name}</strong>

                      <small>
                        {job.category} · {job.workshop_name}
                      </small>

                      <span className={`sm-status ${
                        overdue ? 'overdue' : 'soon'
                      }`}>

                        {overdue ? 'Overdue' : 'Due soon'}

                      </span>

                      <small className="sm-reason">
                        {maintenanceReason(row)}
                      </small>

                    </span>

                    <span className="sm-price">
                      {money(job.standard_cost)}
                    </span>

                  </button>
                )

              })}

              {visibleJobs.length === 0 && (
                <div className="sm-empty">

                  <FiCheckCircle size={30} />

                  <strong>
                    No matching maintenance services
                  </strong>

                  <p>
                    {filter === 'overdue'
                      ? 'No available overdue services match your filters.'
                      : 'Try another maintenance filter.'}
                  </p>

                </div>
              )}

            </div>

            {selectedServices.length > 0 && (
              <div className="sa-note">

                <FiShield />

                All selected services must belong to
                the same garage.

              </div>
            )}

          </>
        )}

        <SectionHeading
          step={3}
          title="Optional vehicle cleaning"
          description="Add a wash or cleaning service if you wish."
        />

        {!dataReady ? (
          <div className="sb-notice">
            Select a vehicle to view compatible cleaning services.
          </div>
        ) : (

          <div className="sa-container">

            <button
              type="button"
              className="sa-toggle"
              aria-expanded={showCleaning}
              onClick={() => setShowCleaning(value => !value)}
            >

              <FiDroplet size={23} />

              <span>

                <strong>
                  Would you like a vehicle wash?
                </strong>

                <small>
                  Optional · {cleaningJobs.length} available
                  {' · '}
                  {selectedCleaning.length} selected
                </small>

              </span>

              {showCleaning
                ? <FiChevronUp />
                : <FiChevronDown />}

            </button>

            {showCleaning && (

              <div className="sa-content">

                <p className="sa-description">
                  Washing and cleaning are optional and
                  do not affect your maintenance health score.
                </p>

                <div className="sa-filters">

                  {[
                    'All',
                    ...CLEANING_CATEGORIES
                  ].map(item => (

                    <button
                      type="button"
                      key={item}
                      aria-pressed={cleaningCategory === item}
                      className={`sa-filter ${
                        cleaningCategory === item
                          ? 'active'
                          : ''
                      }`}
                      onClick={() => setCleaningCategory(item)}
                      disabled={busy}
                    >
                      {item}
                    </button>

                  ))}

                </div>

                <div className="sa-grid">

                  {visibleCleaning.map(job => {

                    const selected =
                      selectedIds.includes(job.id)

                    return (
                      <button
                        type="button"
                        key={job.id}
                        aria-pressed={selected}
                        disabled={busy}
                        onClick={() => toggleService(job)}
                        className={`sa-option ${
                          selected ? 'selected' : ''
                        }`}
                      >

                        <span className="sa-option-top">

                          <span className="sa-option-icon">
                            <FiDroplet />
                          </span>

                          {selected
                            ? <FiCheckCircle className="sa-check" />
                            : <FiPlus />}

                        </span>

                        <strong>{job.name}</strong>

                        <small>{job.category}</small>

                        <span className="sa-option-bottom">

                          <b>{money(job.standard_cost)}</b>

                          <span>
                            {selected ? 'Selected' : 'Add service'}
                          </span>

                        </span>

                      </button>
                    )
                  })}

                </div>

                {visibleCleaning.length === 0 && (
                  <div className="sb-notice">
                    No compatible cleaning services available.
                  </div>
                )}

                {selectedCleaning.length > 0 && (
                  <button
                    type="button"
                    className="sa-clear"
                    disabled={busy}
                    onClick={() => {

                      const cleaningIds = selectedCleaning.map(
                        job => job.id
                      )

                      setSelectedIds(previous =>
                        previous.filter(
                          id => !cleaningIds.includes(id)
                        )
                      )

                      resetFeedback()
                    }}
                  >

                    <FiX />
                    Remove all cleaning services

                  </button>
                )}

                <div className="sa-note">

                  <FiShield />

                  Select only one basic, full or premium
                  wash package. Choosing another replaces
                  your previous wash package.

                </div>

              </div>
            )}

          </div>
        )}

        <SectionHeading
          step={4}
          title="Choose appointment date"
          description="All selected services share the same appointment date."
        />

        <label className="sb-field">

          <span>Appointment date</span>

          <input
            type="date"
            value={date}
            min={localToday()}
            onChange={e => {
              setDate(e.target.value)
              resetFeedback()
            }}
            disabled={busy}
            required
          />

        </label>

        {error && (
          <div className="sb-feedback sb-error" role="alert">
            <FiAlertCircle />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="sb-feedback sb-success" role="status">
            <FiCheckCircle />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          className="sb-submit"
          disabled={
            busy ||
            !dataReady ||
            selectedServices.length === 0 ||
            !date
          }
        >

          {busy ? (
            <>
              <ClipLoader size={18} color="#ffffff" />
              Booking services...
            </>
          ) : (
            <>
              <FiCalendar />
              Confirm booking · {selectedServices.length} services
            </>
          )}

        </button>

      </form>

      <div className="panel sb-summary">

        <h3>Booking summary</h3>

        <p>Maintain your vehicle without unnecessary expenses.</p>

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
            <small>Workshop</small>
            <strong>
              {selectedServices[0]?.workshop_name ||
                'Not selected'}
            </strong>
          </div>

        </div>

        <div className="sb-summary-row">

          <FiCalendar />

          <div>
            <small>Appointment date</small>
            <strong>{date || 'Not selected'}</strong>
          </div>

        </div>

        {dataReady && (

          <div className="sm-impact">

            <h4>Maintenance plan</h4>

            <div className="sm-impact-row">
              <span>Currently overdue</span>
              <strong>{overdueRows.length}</strong>
            </div>

            <div className="sm-impact-row">
              <span>Already booked overdue</span>
              <strong>{bookedOverdueCount}</strong>
            </div>

            <div className="sm-impact-row">
              <span>Selected overdue</span>
              <strong>{selectedOverdue}</strong>
            </div>

            <div className="sm-impact-row">
              <span>Selected due soon</span>
              <strong>{selectedSoon}</strong>
            </div>

            <div className="sm-impact-result">

              <span>
                Estimated overdue after completion
              </span>

              <strong>{remainingOverdue}</strong>

            </div>

            <small>
              Assumes all active and selected overdue
              services are completed and no other
              maintenance becomes due.
            </small>

          </div>
        )}

        <div className="sm-summary-counts">

          <div>
            <strong>{selectedMaintenance.length}</strong>
            <small>Maintenance</small>
          </div>

          <div>
            <strong>{selectedCleaning.length}</strong>
            <small>Cleaning</small>
          </div>

        </div>

        <div className="sa-summary-items">

          <div className="sm-list-heading">

            <h4>
              Selected services ({selectedServices.length})
            </h4>

            {selectedServices.length > 0 && (
              <button
                type="button"
                className="sm-text-button"
                disabled={busy}
                onClick={() => {
                  setSelectedIds([])
                  setCategory('All')
                  resetFeedback()
                }}
              >
                Clear all
              </button>
            )}

          </div>

          {selectedServices.length === 0 && (
            <p>No services selected yet.</p>
          )}

          {selectedServices.map(job => (

            <div className="sa-summary-item" key={job.id}>

              <div>

                <small>
                  {isCleaning(job)
                    ? 'Optional cleaning'
                    : dueMap.get(job.id)?.urgency === 'overdue'
                      ? 'Overdue maintenance'
                      : 'Upcoming maintenance'}
                </small>

                <strong>{job.name}</strong>

              </div>

              <b>{money(job.standard_cost)}</b>

              <button
                type="button"
                aria-label={`Remove ${job.name}`}
                disabled={busy}
                onClick={() => removeService(job.id)}
              >
                <FiX size={17} />
              </button>

            </div>

          ))}

        </div>

        <div className="sb-summary-total">

          <span>Total estimated cost</span>

          <strong>{money(total)}</strong>

        </div>

        <div className="sb-summary-note">

          <FiShield />

          <span>
            Maintenance status improves after services
            are completed and collected, not immediately
            after booking.
          </span>

        </div>

      </div>

    </div>
  )
}
