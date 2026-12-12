import React, {useState} from 'react'
import {Link} from 'react-router'

import {
  FiAlertTriangle,
  FiClock,
  FiCalendar,
  FiSearch,
  FiCheckCircle,
  FiTruck,
  FiArrowRight,
  FiRefreshCw
} from 'react-icons/fi'

import useData from '../hooks/useData'
import VehicleIcon from './VehicleIcon'
import './Notifications.css'

function money(value) {
  return Number(value).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  })
}

function remaining(value, unit) {
  if (value === null || value === undefined) {
    return 'Not applicable'
  }

  const amount = Math.abs(value).toLocaleString('en-IN')

  if (value < 0) {
    return `${amount} ${unit} overdue`
  }

  if (value === 0) {
    return `Due now`
  }

  return `${amount} ${unit} remaining`
}

export default function MaintenanceReminders() {
  const result = useData('/api/owner/reminders/', 15000)

  const [search, setSearch] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [urgency, setUrgency] = useState('')
  const [sort, setSort] = useState('priority')

  const data = result.data
  const items = data?.results || []

  const vehicles = Array.from(
    new Map(
      items.map(item => [
        item.vehicle_id,
        {
          id: item.vehicle_id,
          name: item.vehicle_name,
          registration: item.registration
        }
      ])
    ).values()
  )

  const query = search.trim().toLowerCase()

  const filtered = items.filter(item => {
    const text = [
      item.job_name,
      item.vehicle_name,
      item.registration
    ].join(' ').toLowerCase()

    return (
      text.includes(query) &&
      (!vehicle || String(item.vehicle_id) === vehicle) &&
      (!urgency || item.urgency === urgency)
    )
  })

  filtered.sort((a, b) => {
    if (sort === 'cost_low') {
      return Number(a.standard_cost) -
        Number(b.standard_cost)
    }

    if (sort === 'cost_high') {
      return Number(b.standard_cost) -
        Number(a.standard_cost)
    }

    if (sort === 'name') {
      return a.job_name.localeCompare(b.job_name)
    }

    return (
      Number(b.urgency === 'overdue') -
      Number(a.urgency === 'overdue') ||
      b.progress - a.progress
    )
  })

  function resetFilters() {
    setSearch('')
    setVehicle('')
    setUrgency('')
    setSort('priority')
  }

  return (
    <div className="nt-page">
      <div className="nt-page-heading">
        <div>
          <span className="nt-eyebrow">
            PREVENTIVE MAINTENANCE
          </span>

          <h1>Maintenance reminders</h1>

          <p>
            Stay ahead of scheduled maintenance
            for all your vehicles.
          </p>
        </div>

        <button
          className="nt-secondary"
          disabled={result.isRefreshing}
          onClick={result.retry}
        >
          <FiRefreshCw /> Refresh
        </button>
      </div>

      <div className="nt-metrics">
        <div className="nt-metric">
          <FiCalendar />
          <span>Total reminders</span>
          <strong>{data?.total ?? '—'}</strong>
        </div>

        <div className="nt-metric nt-danger">
          <FiAlertTriangle />
          <span>Overdue services</span>
          <strong>{data?.overdue_count ?? '—'}</strong>
        </div>

        <div className="nt-metric nt-warning">
          <FiClock />
          <span>Due soon</span>
          <strong>{data?.soon_count ?? '—'}</strong>
        </div>
      </div>

      <div className="nt-panel">
        <div className="nt-reminder-filters">
          <label>
            Search services

            <div className="nt-search">
              <FiSearch />

              <input
                value={search}
                placeholder="Service or registration"
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </label>

          <label>
            Vehicle

            <select
              value={vehicle}
              onChange={e => setVehicle(e.target.value)}
            >
              <option value="">All vehicles</option>

              {vehicles.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name} — {item.registration}
                </option>
              ))}
            </select>
          </label>

          <label>
            Urgency

            <select
              value={urgency}
              onChange={e => setUrgency(e.target.value)}
            >
              <option value="">All reminders</option>
              <option value="overdue">Overdue</option>
              <option value="soon">Due soon</option>
            </select>
          </label>

          <label>
            Sort by

            <select
              value={sort}
              onChange={e => setSort(e.target.value)}
            >
              <option value="priority">Highest priority</option>
              <option value="cost_low">Lowest cost</option>
              <option value="cost_high">Highest cost</option>
              <option value="name">Service name</option>
            </select>
          </label>
        </div>

        <div className="nt-result-bar">
          <span>
            Showing {filtered.length} of {items.length} reminders
          </span>

          <button onClick={resetFilters}>
            Clear filters
          </button>
        </div>
      </div>

      {(result.error || result.refreshError) && (
        <p className="nt-error">
          {result.error || result.refreshError}
        </p>
      )}

      {!data && !result.error && (
        <p className="nt-empty">Loading maintenance reminders...</p>
      )}

      {data && filtered.length === 0 && (
        <div className="nt-panel nt-empty">
          <FiCheckCircle />

          <h3>
            {items.length === 0
              ? 'No pending maintenance reminders'
              : 'No matching reminders'}
          </h3>

          <p>
            {items.length === 0
              ? 'There are no unbooked services currently due.'
              : 'Try changing your search or filters.'}
          </p>
        </div>
      )}

      <div className="nt-reminder-grid">
        {filtered.map(item => (
          <article
            key={`${item.vehicle_id}-${item.job_id}`}
            className="nt-reminder-card"
          >
            <div className="nt-reminder-top">
              <VehicleIcon
                type={item.vehicle_type}
                size={30}
              />

              <span className={`nt-status ${item.urgency}`}>
                {item.urgency === 'overdue'
                  ? 'Overdue'
                  : 'Due soon'}
              </span>
            </div>

            <h3>{item.job_name}</h3>

            <p className="nt-vehicle-name">
              <FiTruck /> {item.vehicle_name}
            </p>

            <small>{item.registration}</small>

            <div className="nt-progress">
              <div
                className={item.urgency}
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, item.progress * 100)
                  )}%`
                }}
              />
            </div>

            <small>
              {Math.round(item.progress * 100)}% of service interval
            </small>

            <div className="nt-due-details">
              <span>
                {remaining(item.km_remaining, 'km')}
              </span>

              <span>
                {remaining(item.days_remaining, 'days')}
              </span>
            </div>

            <div className="nt-reminder-footer">
              <div>
                <small>Estimated cost</small>
                <strong>{money(item.standard_cost)}</strong>
              </div>

              <Link
                className="nt-primary"
                to={`/records/new?vehicle=${item.vehicle_id}&job=${item.job_id}`}
              >
                Book <FiArrowRight />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <p className="nt-disclaimer">
        Reminders are based on configured mileage and
        time intervals, not a physical vehicle inspection.
        Services with active bookings are excluded.
      </p>
    </div>
  )
}