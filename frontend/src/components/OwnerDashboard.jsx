import React from 'react'
import {Link} from 'react-router'
import {
  FiActivity,
  FiTruck,
  FiTool,
  FiCalendar,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowRight,
  FiPlus,
  FiClock,
  FiCreditCard,
  FiRefreshCw
} from 'react-icons/fi'
import {ClipLoader} from 'react-spinners'

import useData from '../hooks/useData'
import VehicleIcon from './VehicleIcon'
import VehicleHealth from './VehicleHealth'

import './OwnerDashboard.css'

const money = value =>
  Number(value || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR'
  })

const number = value =>
  Number(value || 0).toLocaleString('en-IN')

const formatDate = value =>
  value
    ? new Date(value + 'T00:00:00').toLocaleDateString(
        'en-IN',
        {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }
      )
    : '—'

const statusLabels = {
  booked: 'Booked',
  in_service: 'In service',
  ready: 'Ready for collection',
  collected: 'Collected',
  cancelled: 'Cancelled'
}

const serviceSteps = [
  {key: 'booked', label: 'Booked'},
  {key: 'in_service', label: 'In service'},
  {key: 'ready', label: 'Ready'},
  {key: 'collected', label: 'Collected'}
]

function Metric({icon: Icon, label, value, tone = 'teal', desc}) {
  return (
    <article className="od-metric">
      <div className={`od-metric-icon od-${tone}`}>
        <Icon size={22} />
      </div>

      <span>{label}</span>
      <strong>{value}</strong>
      <small>{desc}</small>
    </article>
  )
}

function SectionHeading({title, desc, link, linkLabel}) {
  return (
    <div className="od-section-heading">
      <div>
        <h2>{title}</h2>
        <p>{desc}</p>
      </div>

      {link && (
        <Link to={link}>
          {linkLabel} <FiArrowRight />
        </Link>
      )}
    </div>
  )
}

function EmptyState({icon: Icon, title, desc, link, label}) {
  return (
    <div className="od-empty">
      <Icon size={32} />
      <h3>{title}</h3>
      <p>{desc}</p>

      {link && (
        <Link className="od-primary" to={link}>
          {label}
        </Link>
      )}
    </div>
  )
}

function StatusBadge({status}) {
  return (
    <span className={`od-status od-status-${status}`}>
      {statusLabels[status] || status}
    </span>
  )
}

function ServiceTracker({record, vehicles}) {
  const currentStep = serviceSteps.findIndex(
    step => step.key === record.status
  )

  const vehicle = vehicles.find(
    item => item.id === record.vehicle
  )

  return (
    <article className="od-tracker">

      <div className="od-tracker-top">
        <span>Booking #{record.id}</span>
        <StatusBadge status={record.status} />
      </div>

      <h3>{record.job_name}</h3>

      <p>
        {vehicle
          ? `${vehicle.make} ${vehicle.model}`
          : record.registration}
      </p>

      <small>{record.workshop_name}</small>

      <div className="od-timeline">
        {serviceSteps.map((step, index) => (
          <div
            key={step.key}
            className={[
              'od-step',
              index < currentStep ? 'completed' : '',
              index === currentStep ? 'current' : ''
            ].join(' ')}
            aria-current={
              index === currentStep ? 'step' : undefined
            }
          >
            <div className="od-step-circle">
              {index < currentStep
                ? <FiCheckCircle />
                : index + 1}
            </div>

            <span>{step.label}</span>
          </div>
        ))}
      </div>

      {record.status === 'ready' && (
        <div className="od-ready-message">
          <FiCheckCircle />
          Your vehicle is ready for collection.
        </div>
      )}

      <div className="od-tracker-details">
        <div>
          <small>Appointment</small>
          <strong>{formatDate(record.scheduled_for)}</strong>
        </div>

        <div>
          <small>
            {record.final_cost != null
              ? 'Final cost'
              : 'Quoted cost'}
          </small>

          <strong>
            {money(record.final_cost ?? record.cost)}
          </strong>
        </div>
      </div>

      <Link to="/records/new">
        View booking <FiArrowRight />
      </Link>
    </article>
  )
}

function SpendingChart({rows, summary}) {
  const max = Math.max(
    1,
    ...rows.map(row => Number(row.amount))
  )

  const total = rows.reduce(
    (sum, row) => sum + Number(row.amount),
    0
  )

  return (
    <section className="od-panel">

      <SectionHeading
        title="Service expenditure"
        desc="Your spending over the last six calendar months."
      />

      <div className="od-spending-total">
        <small>Six-month expenditure</small>
        <strong>{money(total)}</strong>
      </div>

      <div className="od-chart">
        {rows.map(row => {
          const amount = Number(row.amount)

          const month = new Date(
            row.month + '-01T00:00:00'
          ).toLocaleDateString('en-IN', {
            month: 'short'
          })

          return (
            <div className="od-chart-column" key={row.month}>

              <small>{money(amount)}</small>

              <div className="od-chart-track">
                <div
                  className="od-chart-bar"
                  style={{
                    height: `${amount / max * 100}%`
                  }}
                  title={`${row.month}: ${money(amount)}`}
                />
              </div>

              <span>{month}</span>

              <small>
                {row.services} service
                {row.services !== 1 ? 's' : ''}
              </small>
            </div>
          )
        })}
      </div>

      <div className="od-spending-footer">
        <div>
          <small>This month</small>
          <strong>{money(summary.monthly_spending)}</strong>
        </div>

        <div>
          <small>This year</small>
          <strong>{money(summary.yearly_spending)}</strong>
        </div>

        <div>
          <small>All time</small>
          <strong>{money(summary.total_spending)}</strong>
        </div>
      </div>
    </section>
  )
}

function MaintenanceOverview({summary}) {
  const items = [
    {
      label: 'Up to date',
      value: summary.up_to_date_maintenance,
      color: '#16a34a'
    },
    {
      label: 'Due soon',
      value: summary.due_soon_maintenance,
      color: '#f59e0b'
    },
    {
      label: 'Overdue',
      value: summary.overdue_maintenance,
      color: '#dc2626'
    }
  ]

  const total = items.reduce(
    (sum, item) => sum + item.value,
    0
  )

  let offset = 0

  const gradient = total
    ? items.map(item => {
        const start = offset
        offset += item.value / total * 100

        return `${item.color} ${start}% ${offset}%`
      }).join(', ')
    : '#e2e8f0 0% 100%'

  return (
    <section className="od-panel">

      <SectionHeading
        title="Maintenance overview"
        desc="Scheduled services across your vehicles."
      />

      <div
        className="od-donut"
        style={{
          background: `conic-gradient(${gradient})`
        }}
        role="img"
        aria-label={
          items.map(
            item => `${item.label}: ${item.value}`
          ).join(', ')
        }
      >
        <div className="od-donut-center">
          <strong>{total}</strong>
          <small>Scheduled services</small>
        </div>
      </div>

      <div className="od-legend">
        {items.map(item => (
          <div key={item.label}>
            <span
              className="od-legend-dot"
              style={{background: item.color}}
            />

            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      <p className="od-note">
        Based on configured maintenance schedules,
        not a mechanical safety assessment.
      </p>
    </section>
  )
}

function PriorityMaintenance({items}) {
  return (
    <section className="od-panel">

      <SectionHeading
        title="Priority maintenance"
        desc="Services that need your attention."
        link="/vehicles"
        linkLabel="All vehicles"
      />

      {!items.length ? (
        <EmptyState
          icon={FiCheckCircle}
          title="No pending recommendations"
          desc="No unbooked overdue or due-soon services."
        />
      ) : (
        <div className="od-priority-list">
          {items.map(item => (
            <article
              className="od-priority-item"
              key={`${item.vehicle_id}-${item.job_id}`}
            >
              <div className={`od-priority-icon ${item.urgency}`}>
                <FiTool />
              </div>

              <div className="od-priority-info">
                <h3>{item.job_name}</h3>
                <p>{item.vehicle_name}</p>

                <small>
                  {item.km_remaining != null &&
                    item.km_remaining < 0 &&
                    `${number(-item.km_remaining)} km overdue`}

                  {item.km_remaining < 0 &&
                    item.days_remaining < 0 &&
                    ' · '}

                  {item.days_remaining != null &&
                    item.days_remaining < 0 &&
                    `${number(-item.days_remaining)} days overdue`}

                  {item.urgency === 'soon' &&
                    'Approaching service interval'}
                </small>
              </div>

              <div className="od-priority-action">
                <span className={`od-urgency ${item.urgency}`}>
                  {item.urgency === 'overdue'
                    ? 'Overdue'
                    : 'Due soon'}
                </span>

                <strong>{money(item.standard_cost)}</strong>

                <Link
                  to={
                    `/records/new?vehicle=${item.vehicle_id}` +
                    `&job=${item.job_id}`
                  }
                >
                  Book service <FiArrowRight />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function RecentActivity({records}) {
  return (
    <section className="od-panel">

      <SectionHeading
        title="Recent bookings"
        desc="Your latest service records."
        link="/records/new"
        linkLabel="All bookings"
      />

      {!records.length ? (
        <EmptyState
          icon={FiClock}
          title="No service records"
          desc="Your service bookings will appear here."
        />
      ) : (
        <div className="od-table-wrap">
          <table className="od-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Vehicle</th>
                <th>Appointment</th>
                <th>Cost</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {records.map(record => (
                <tr key={record.id}>
                  <td>
                    <strong>{record.job_name}</strong>
                    <small>{record.workshop_name}</small>
                  </td>

                  <td>{record.registration}</td>

                  <td>
                    {formatDate(record.scheduled_for)}
                  </td>

                  <td>
                    {money(record.final_cost ?? record.cost)}
                  </td>

                  <td>
                    <StatusBadge status={record.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function OwnerDashboard() {
  const state = useData('/api/owner/dashboard/', 15000)

  if (state.error) {
    return (
      <div className="od-empty" role="alert">
        <FiAlertCircle size={36} />
        <h2>Unable to load dashboard</h2>
        <p>{state.error}</p>

        <button onClick={state.retry}>
          Try again
        </button>
      </div>
    )
  }

  if (!state.data) {
    return (
      <div className="od-empty">
        <ClipLoader color="#167d76" />
        <p>Preparing your dashboard...</p>
      </div>
    )
  }

  const data = state.data
  const summary = data.summary

  return (
    <div className="owner-dashboard">

      <div className="od-page-heading">
        <div>
          <small>FLEETCARE / OWNER WORKSPACE</small>
          <h1>Overview</h1>
          <p>Your vehicles, maintenance and services in one place.</p>
        </div>

        <button
          className="od-refresh"
          onClick={state.retry}
          disabled={state.isRefreshing}
        >
          <FiRefreshCw />
          Refresh
        </button>
      </div>

      {state.refreshError && (
        <div className="od-warning" role="status">
          Automatic refresh failed. Showing last loaded data.
        </div>
      )}

      <section className="od-hero">
        <div>
          <span>YOUR PERSONAL VEHICLE WORKSPACE</span>

          <h2>Welcome back, {data.username}.</h2>

          <p>
            Stay ahead of maintenance, track your services
            and keep every journey organized.
          </p>

          <div className="od-hero-actions">
            <Link className="od-primary" to="/records/new">
              <FiPlus /> Book a service
            </Link>

            <Link className="od-secondary" to="/vehicles/new">
              <FiTruck /> Add vehicle
            </Link>
          </div>
        </div>

        <FiActivity className="od-hero-art" />
      </section>

      <div className="od-update-info">
        <span className="od-live-dot" />

        <span>
          {state.isRefreshing
            ? 'Updating dashboard...'
            : 'Automatic updates every 15 seconds'}
        </span>

        {state.lastUpdated && (
          <small>
            Last updated: {
              state.lastUpdated.toLocaleTimeString()
            }
          </small>
        )}
      </div>

      <div className="od-metrics">
        <Metric
          icon={FiTruck}
          label="My vehicles"
          value={summary.total_vehicles}
          desc="Registered vehicles"
        />

        <Metric
          icon={FiTool}
          label="Active services"
          value={summary.active_services}
          tone="blue"
          desc="Booked, in service or ready"
        />

        <Metric
          icon={FiAlertCircle}
          label="Overdue maintenance"
          value={summary.overdue_maintenance}
          tone="red"
          desc="Scheduled services overdue"
        />

        <Metric
          icon={FiCreditCard}
          label="Total expenditure"
          value={money(summary.total_spending)}
          tone="purple"
          desc="Completed services"
        />
      </div>

      <section className="od-panel">
        <SectionHeading
          title="Track your services"
          desc="Follow your vehicle through every service stage."
          link="/records/new"
          linkLabel="Manage bookings"
        />

        {data.active_services.length ? (
          <div className="od-tracker-grid">
            {data.active_services.map(record => (
              <ServiceTracker
                key={record.id}
                record={record}
                vehicles={data.vehicles}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FiTool}
            title="No active services"
            desc="Book a service to track its progress here."
            link="/records/new"
            label="Book a service"
          />
        )}
      </section>

      <div className="od-chart-grid">
        <SpendingChart
          rows={data.spending_trend}
          summary={summary}
        />

        <MaintenanceOverview summary={summary} />
      </div>

      <section className="od-panel">
        <SectionHeading
          title="My vehicles"
          desc="Maintenance health at a glance."
          link="/vehicles"
          linkLabel="Manage vehicles"
        />

        {data.vehicles.length ? (
          <div className="od-vehicle-grid">
            {data.vehicles.map(vehicle => (
              <article className="od-vehicle" key={vehicle.id}>

                <div className="od-vehicle-header">
                  <div className="od-vehicle-icon">
                    <VehicleIcon
                      type={vehicle.vehicle_type}
                      size={30}
                    />
                  </div>

                  <div>
                    <h3>{vehicle.make} {vehicle.model}</h3>
                    <p>{vehicle.registration}</p>
                  </div>
                </div>

                <div className="od-vehicle-reading">
                  <small>Current odometer</small>
                  <strong>
                    {number(vehicle.current_odometer)} km
                  </strong>
                </div>

                <VehicleHealth vehicle={vehicle} />

                <Link to={`/vehicles/${vehicle.id}`}>
                  View maintenance <FiArrowRight />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FiTruck}
            title="Register your first vehicle"
            desc="Start building your maintenance history."
            link="/vehicles/new"
            label="Add vehicle"
          />
        )}
      </section>

      <div className="od-lower-grid">
        <PriorityMaintenance
          items={data.priority_maintenance}
        />

        <section className="od-panel">
          <SectionHeading
            title="Upcoming appointments"
            desc="Your appointments for the next 30 days."
          />

          {data.upcoming_appointments.length ? (
            data.upcoming_appointments.map(record => (
              <article
                className="od-appointment"
                key={record.id}
              >
                <div className="od-appointment-icon">
                  <FiCalendar size={22} />
                </div>

                <div>
                  <h3>{record.job_name}</h3>
                  <p>{record.registration}</p>
                  <strong>
                    {formatDate(record.scheduled_for)}
                  </strong>
                </div>
              </article>
            ))
          ) : (
            <EmptyState
              icon={FiCalendar}
              title="No upcoming appointments"
              desc="Your scheduled appointments will appear here."
            />
          )}

          <div className="od-completed-summary">
            <FiCheckCircle size={26} />

            <div>
              <strong>{summary.completed_services}</strong>
              <span>Completed services</span>
            </div>
          </div>

          <Link className="od-primary" to="/records/new">
            <FiPlus /> Schedule appointment
          </Link>
        </section>
      </div>

      <RecentActivity records={data.recent_activity} />

    </div>
  )
}