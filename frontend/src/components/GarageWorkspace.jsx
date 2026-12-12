import React, {useState} from 'react'

import {
  Link,
  useParams
} from 'react-router'

import {
  FiUsers,
  FiTruck,
  FiTool,
  FiCheckCircle,
  FiCalendar,
  FiTrendingUp,
  FiArrowRight,
  FiSearch,
  FiClock,
  FiRefreshCw,
  FiAlertCircle,
  FiDollarSign,
  FiGrid
} from 'react-icons/fi'

import {ClipLoader} from 'react-spinners'

import useData from '../hooks/useData'
import {request} from '../api'
import VehicleIcon from './VehicleIcon'

import './GarageWorkspace.css'


const money = value =>
  Number(value || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR'
  })


const number = value =>
  Number(value || 0).toLocaleString('en-IN')


const statuses = [
  'booked',
  'in_service',
  'ready',
  'collected',
  'cancelled'
]


const statusLabels = {
  booked: 'Booked',
  in_service: 'In service',
  ready: 'Ready for collection',
  collected: 'Collected',
  cancelled: 'Cancelled'
}


function Status({status}) {

  return (
    <span className={`gw-status gw-${status}`}>
      {statusLabels[status] || status}
    </span>
  )
}


function Empty({message}) {

  return (
    <div className="gw-empty">
      <FiGrid size={30} />
      <p>{message}</p>
    </div>
  )
}


function Loading({state, children}) {

  if (state.error) {

    return (
      <div className="gw-error">

        <FiAlertCircle />

        <p>{state.error}</p>

        <button onClick={state.retry}>
          Try again
        </button>

      </div>
    )
  }

  if (!state.data) {

    return (
      <div className="gw-loading">
        <ClipLoader color="#16877d" size={32} />
        <p>Loading workshop information...</p>
      </div>
    )
  }

  return (
    <>
      {state.refreshError && (
        <div className="gw-warning">
          Automatic refresh failed. Showing the last
          available information.
        </div>
      )}

      {children(state.data)}
    </>
  )
}


function Header({title, description, state}) {

  return (
    <div className="gw-header">

      <div>

        <div className="gw-eyebrow">
          FLEETCARE / GARAGE WORKSPACE
        </div>

        <h1>{title}</h1>

        <p>{description}</p>

      </div>

      {state && (
        <div className="gw-refresh">

          <span className="gw-live">
            <i />
            Auto updates
          </span>

          <button
            className="gw-secondary"
            onClick={state.retry}
            disabled={state.isRefreshing}
            title="Refresh information"
            aria-label="Refresh information"
          >
            <FiRefreshCw />
          </button>

        </div>
      )}

    </div>
  )
}


function Metric({icon: Icon, label, value, detail}) {

  return (
    <article className="gw-metric">

      <div className="gw-metric-icon">
        <Icon size={21} />
      </div>

      <span>{label}</span>

      <strong>{value}</strong>

      {detail && <small>{detail}</small>}

    </article>
  )
}


function Panel({title, action, children}) {

  return (
    <section className="gw-panel">

      <div className="gw-panel-heading">

        <h2>{title}</h2>

        {action}

      </div>

      {children}

    </section>
  )
}


function RevenueChart({data}) {

  const [period, setPeriod] = useState('daily')

  const rows = period === 'daily'
    ? data.daily_revenue
    : data.monthly_revenue

  const maximum = Math.max(
    1,
    ...rows.map(row => Number(row.revenue))
  )

  const total = rows.reduce(
    (sum, row) => sum + Number(row.revenue),
    0
  )

  return (
    <Panel
      title="Revenue analytics"
      action={
        <div className="gw-segments">

          <button
            className={period === 'daily' ? 'active' : ''}
            onClick={() => setPeriod('daily')}
          >
            7 days
          </button>

          <button
            className={period === 'monthly' ? 'active' : ''}
            onClick={() => setPeriod('monthly')}
          >
            6 months
          </button>

        </div>
      }
    >

      <div className="gw-chart-total">

        <small>Revenue for selected period</small>

        <h2>{money(total)}</h2>

      </div>

      <div className="gw-chart">

        {rows.map(row => {

          const key = row.date || row.month

          const value = Number(row.revenue)

          const height = value / maximum * 100

          const label = row.date
            ? row.date.slice(8)
            : new Date(
                row.month + '-01T00:00:00'
              ).toLocaleDateString('en-IN', {
                month: 'short'
              })

          return (
            <div className="gw-chart-column" key={key}>

              <small>{money(value)}</small>

              <div className="gw-bar-track">

                <div
                  className="gw-bar"
                  style={{
                    height: `${height}%`,
                    minHeight: value > 0 ? 4 : 0
                  }}
                  title={`${key}: ${money(value)}`}
                />

              </div>

              <span>{label}</span>

            </div>
          )
        })}

      </div>

      <p className="gw-muted">
        Revenue is calculated from collected services.
      </p>

    </Panel>
  )
}


function Breakdown({data}) {

  const total = Object.values(data).reduce(
    (sum, value) => sum + value,
    0
  )

  return (
    <Panel title="Service breakdown">

      <div className="gw-breakdown">

        {statuses.map(status => {

          const count = data[status] || 0

          const percentage = total
            ? count / total * 100
            : 0

          return (
            <div key={status}>

              <div className="gw-breakdown-label">

                <Status status={status} />

                <strong>{count}</strong>

              </div>

              <div className="gw-progress-track">

                <div
                  className={`gw-progress gw-fill-${status}`}
                  style={{width: `${percentage}%`}}
                />

              </div>

            </div>
          )
        })}

      </div>

    </Panel>
  )
}


function Ranking({title, rows, nameKey}) {

  const maximum = Math.max(
    1,
    ...rows.map(row => row.count)
  )

  return (
    <Panel title={title}>

      {!rows.length && (
        <Empty message="No information available yet." />
      )}

      {rows.map((row, index) => (
        <div className="gw-ranking" key={row[nameKey]}>

          <div className="gw-ranking-label">

            <span>
              <b>{index + 1}.</b> {row[nameKey]}
            </span>

            <strong>{row.count}</strong>

          </div>

          <div className="gw-progress-track">

            <div
              className="gw-progress"
              style={{
                width: `${row.count / maximum * 100}%`
              }}
            />

          </div>

        </div>
      ))}

    </Panel>
  )
}


function RecordList({records, emptyMessage}) {

  if (!records.length) {

    return <Empty message={emptyMessage} />
  }

  return (
    <div className="gw-record-list">

      {records.map(record => (
        <article className="gw-record-row" key={record.id}>

          <div className="gw-record-icon">

            <VehicleIcon
              type={record.vehicle_type}
              size={25}
            />

          </div>

          <div className="gw-record-info">

            <strong>{record.job_name}</strong>

            <small>
              {record.vehicle_name} · {record.registration}
            </small>

            <small>
              {record.customer_name} · {record.scheduled_for}
            </small>

          </div>

          <div className="gw-record-right">

            <Status status={record.status} />

            <strong>
              {money(record.final_cost ?? record.cost)}
            </strong>

          </div>

        </article>
      ))}

    </div>
  )
}


// GARAGE DASHBOARD

export function GarageDashboard() {

  const state = useData(
    '/api/garage/overview/',
    10000
  )

  return (
    <div className="gw-workspace">

      <Header
        title="Workshop overview"
        description="Monitor your workshop, customers and performance."
        state={state}
      />

      <Loading state={state}>
        {data => {

          const summary = data.summary

          return (
            <>

              <section className="gw-hero">

                <div>

                  <span>YOUR WORKSHOP AT A GLANCE</span>

                  <h2>
                    Welcome back, {data.username}.
                  </h2>

                  <p>
                    You have {summary.active_services} active
                    services and {summary.today_appointments}
                    {' '}appointments scheduled for today.
                  </p>

                  <div className="gw-hero-actions">

                    <Link to="/garage/queue">
                      <FiTool />
                      Open workshop queue
                    </Link>

                    <Link to="/garage/customers">
                      <FiUsers />
                      View customers
                    </Link>

                  </div>

                </div>

                <FiTool className="gw-hero-art" />

              </section>

              <div className="gw-metrics">

                <Metric
                  icon={FiUsers}
                  label="Total customers"
                  value={number(summary.total_customers)}
                  detail={`${summary.returning_customers} returning customers`}
                />

                <Metric
                  icon={FiTruck}
                  label="Customer vehicles"
                  value={number(summary.total_vehicles)}
                />

                <Metric
                  icon={FiTool}
                  label="Active services"
                  value={number(summary.active_services)}
                />

                <Metric
                  icon={FiCheckCircle}
                  label="Completed services"
                  value={number(summary.completed_services)}
                />

                <Metric
                  icon={FiDollarSign}
                  label="Today's revenue"
                  value={money(summary.revenue_today)}
                />

                <Metric
                  icon={FiTrendingUp}
                  label="Monthly revenue"
                  value={money(summary.revenue_this_month)}
                />

                <Metric
                  icon={FiTrendingUp}
                  label="Yearly revenue"
                  value={money(summary.revenue_this_year)}
                />

                <Metric
                  icon={FiCheckCircle}
                  label="Completion rate"
                  value={`${summary.completion_rate}%`}
                  detail="Completed / all bookings"
                />

              </div>

              <div className="gw-quick-actions">

                <Link to="/garage/queue">
                  <FiCalendar />
                  <div>
                    <strong>{summary.today_appointments}</strong>
                    <span>Today's appointments</span>
                  </div>
                  <FiArrowRight />
                </Link>

                <Link to="/garage/queue">
                  <FiCheckCircle />
                  <div>
                    <strong>{summary.ready_for_collection}</strong>
                    <span>Ready for collection</span>
                  </div>
                  <FiArrowRight />
                </Link>

                <Link to="/garage/queue">
                  <FiClock />
                  <div>
                    <strong>{summary.overdue_bookings}</strong>
                    <span>Overdue bookings</span>
                  </div>
                  <FiArrowRight />
                </Link>

                <Link to="/garage/jobs">
                  <FiGrid />
                  <div>
                    <strong>{summary.total_jobs}</strong>
                    <span>Published services</span>
                  </div>
                  <FiArrowRight />
                </Link>

              </div>

              <div className="gw-two-columns gw-analytics">

                <RevenueChart data={data} />

                <Breakdown data={data.status_breakdown} />

              </div>

              <div className="gw-two-columns">

                <Panel title="Today's appointments">

                  <RecordList
                    records={data.today_appointments}
                    emptyMessage="No active appointments for today."
                  />

                </Panel>

                <Panel title="Upcoming appointments">

                  <RecordList
                    records={data.upcoming_appointments}
                    emptyMessage="No upcoming bookings in the next 30 days."
                  />

                </Panel>

              </div>

              {data.overdue_bookings.length > 0 && (
                <Panel title="Overdue appointments">

                  <RecordList
                    records={data.overdue_bookings}
                    emptyMessage="No overdue appointments."
                  />

                </Panel>
              )}

              <div className="gw-two-columns">

                <Ranking
                  title="Most popular services"
                  rows={data.top_jobs}
                  nameKey="job_name"
                />

                <Ranking
                  title="Service catalogue categories"
                  rows={data.categories}
                  nameKey="category"
                />

              </div>

              <Panel
                title="Recent bookings"
                action={
                  <Link to="/garage/queue">
                    View all <FiArrowRight />
                  </Link>
                }
              >

                <RecordList
                  records={data.recent_activity}
                  emptyMessage="No service bookings yet."
                />

              </Panel>

              <div className="gw-lifetime">

                <FiTrendingUp size={26} />

                <div>
                  <small>Lifetime workshop revenue</small>
                  <h2>{money(summary.total_revenue)}</h2>
                </div>

              </div>

            </>
          )
        }}
      </Loading>

    </div>
  )
}


// CUSTOMER DIRECTORY

export function GarageCustomers() {

  const state = useData(
    '/api/garage/customers/',
    10000
  )

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('name')

  return (
    <div className="gw-workspace">

      <Header
        title="Customers"
        description="Manage your workshop's customer relationships."
        state={state}
      />

      <Loading state={state}>
        {customers => {

          const query = search.trim().toLowerCase()

          const registrationQuery = query.replace(
            /[\s-]+/g,
            ''
          )

          const filtered = customers.filter(customer => {

            const matchesSearch =
              !query ||
              customer.username.toLowerCase().includes(query) ||
              customer.registrations.some(registration =>
                registrationQuery &&
                registration.toLowerCase().includes(
                  registrationQuery
                )
              )

            const matchesFilter =
              filter === 'all' ||
              (
                filter === 'active' &&
                customer.active_services > 0
              ) ||
              (
                filter === 'returning' &&
                customer.completed_services >= 2
              )

            return matchesSearch && matchesFilter

          }).sort((a, b) => {

            if (sort === 'spending') {

              return Number(b.total_spending) -
                Number(a.total_spending)
            }

            if (sort === 'services') {

              return b.total_services - a.total_services
            }

            return a.username.localeCompare(b.username)
          })

          return (
            <>

              <div className="gw-metrics">

                <Metric
                  icon={FiUsers}
                  label="Total customers"
                  value={customers.length}
                />

                <Metric
                  icon={FiTruck}
                  label="Customer vehicles"
                  value={customers.reduce(
                    (sum, customer) =>
                      sum + customer.total_vehicles,
                    0
                  )}
                />

                <Metric
                  icon={FiTool}
                  label="Active customers"
                  value={customers.filter(
                    customer => customer.active_services > 0
                  ).length}
                />

                <Metric
                  icon={FiCheckCircle}
                  label="Returning customers"
                  value={customers.filter(
                    customer => customer.completed_services >= 2
                  ).length}
                />

              </div>

              <div className="gw-filters">

                <label className="gw-search">

                  <FiSearch />

                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search name or registration"
                    aria-label="Search customers"
                  />

                </label>

                <select
                  value={filter}
                  onChange={event => setFilter(event.target.value)}
                  aria-label="Filter customers"
                >
                  <option value="all">All customers</option>
                  <option value="active">Active customers</option>
                  <option value="returning">Returning customers</option>
                </select>

                <select
                  value={sort}
                  onChange={event => setSort(event.target.value)}
                  aria-label="Sort customers"
                >
                  <option value="name">Name: A to Z</option>
                  <option value="spending">Highest spending</option>
                  <option value="services">Most bookings</option>
                </select>

                <button
                  className="gw-secondary"
                  onClick={() => {
                    setSearch('')
                    setFilter('all')
                    setSort('name')
                  }}
                >
                  Reset
                </button>

              </div>

              <p className="gw-muted">
                Showing {filtered.length} of {customers.length} customers
              </p>

              <div className="gw-customer-grid">

                {filtered.map(customer => (
                  <article
                    className="gw-customer-card"
                    key={customer.id}
                  >

                    <div className="gw-customer-heading">

                      <div className="gw-avatar">
                        {customer.username.slice(0, 2).toUpperCase()}
                      </div>

                      <div>

                        <h2>{customer.username}</h2>

                        <small>Customer #{customer.id}</small>

                      </div>

                    </div>

                    <div className="gw-customer-stats">

                      <div>
                        <small>Vehicles</small>
                        <strong>{customer.total_vehicles}</strong>
                      </div>

                      <div>
                        <small>Bookings</small>
                        <strong>{customer.total_services}</strong>
                      </div>

                      <div>
                        <small>Completed</small>
                        <strong>{customer.completed_services}</strong>
                      </div>

                    </div>

                    <div className="gw-registrations">

                      {customer.registrations.map(registration => (
                        <span key={registration}>
                          {registration}
                        </span>
                      ))}

                    </div>

                    <div className="gw-customer-spending">

                      <div>
                        <small>Total service spending</small>
                        <h2>{money(customer.total_spending)}</h2>
                      </div>

                      <small>
                        Last visit: {customer.last_visit || 'Not yet'}
                      </small>

                    </div>

                    <Link
                      className="gw-primary-link"
                      to={`/garage/customers/${customer.id}`}
                    >
                      View customer
                      <FiArrowRight />
                    </Link>

                  </article>
                ))}

              </div>

              {!filtered.length && (
                <Empty message="No matching customers found." />
              )}

            </>
          )
        }}
      </Loading>

    </div>
  )
}


// CUSTOMER DETAILS

export function GarageCustomerDetail() {

  const {id} = useParams()

  const state = useData(
    `/api/garage/customers/${id}/`,
    10000
  )

  const [filter, setFilter] = useState('all')

  return (
    <div className="gw-workspace">

      <Header
        title="Customer details"
        description="Vehicle information and workshop service history."
        state={state}
      />

      <Link
        className="gw-back-link"
        to="/garage/customers"
      >
        ← Back to customers
      </Link>

      <Loading state={state}>
        {data => {

          const customer = data.customer

          const history = data.service_history.filter(
            record => filter === 'all' ||
              record.status === filter
          )

          return (
            <>

              <section className="gw-hero">

                <div>

                  <span>CUSTOMER #{customer.id}</span>

                  <h2>{customer.username}</h2>

                  <p>
                    Last completed service:
                    {' '}{customer.last_visit || 'Not yet'}
                  </p>

                </div>

                <FiUsers className="gw-hero-art" />

              </section>

              <div className="gw-metrics">

                <Metric
                  icon={FiTruck}
                  label="Vehicles"
                  value={customer.total_vehicles}
                />

                <Metric
                  icon={FiTool}
                  label="Active services"
                  value={customer.active_services}
                />

                <Metric
                  icon={FiCheckCircle}
                  label="Completed services"
                  value={customer.completed_services}
                />

                <Metric
                  icon={FiDollarSign}
                  label="Total service spending"
                  value={money(customer.total_spending)}
                />

              </div>

              <Panel title="Customer vehicles">

                <div className="gw-customer-grid">

                  {data.vehicles.map(vehicle => (
                    <article
                      className="gw-vehicle-card"
                      key={vehicle.id}
                    >

                      <VehicleIcon
                        type={vehicle.vehicle_type}
                        size={42}
                      />

                      <h3>
                        {vehicle.make} {vehicle.model}
                      </h3>

                      <span className="gw-registration">
                        {vehicle.registration}
                      </span>

                      <p>
                        {vehicle.year} · {vehicle.fuel}
                      </p>

                      <p>
                        {vehicle.total_services} bookings
                        {' · '}
                        {vehicle.completed_services} completed
                      </p>

                    </article>
                  ))}

                </div>

              </Panel>

              <Panel
                title="Workshop service history"
                action={
                  <select
                    value={filter}
                    onChange={event => setFilter(event.target.value)}
                    aria-label="Filter service history"
                  >
                    <option value="all">All statuses</option>

                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                }
              >

                <RecordList
                  records={history}
                  emptyMessage="No services match this filter."
                />

              </Panel>

              <div className="gw-privacy">
                <FiAlertCircle />

                Only vehicles and service records associated
                with your workshop are displayed.
              </div>

            </>
          )
        }}
      </Loading>

    </div>
  )
}


// WORKSHOP SERVICE CARD

function WorkshopCard({record, onUpdate}) {

  const [editing, setEditing] = useState(false)
  const [odometer, setOdometer] = useState('')
  const [cost, setCost] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function update(status, extra = {}) {

    setBusy(true)
    setError('')

    try {

      await request(
        `/api/garage/records/${record.id}/status/`,
        'PATCH',
        {
          status,
          ...extra
        }
      )

      setEditing(false)

      onUpdate()

    } catch (error) {

      setError(error.message)

    } finally {

      setBusy(false)
    }
  }

  return (
    <article className="gw-workshop-card">

      <div className="gw-workshop-card-top">

        <small>Booking #{record.id}</small>

        <Status status={record.status} />

      </div>

      <h3>{record.job_name}</h3>

      <div className="gw-workshop-vehicle">

        <VehicleIcon
          type={record.vehicle_type}
          size={29}
        />

        <div>
          <strong>{record.vehicle_name}</strong>
          <small>{record.registration}</small>
        </div>

      </div>

      <Link
        className="gw-customer-link"
        to={`/garage/customers/${record.customer_id}`}
      >
        <FiUsers />
        {record.customer_name}
        <FiArrowRight />
      </Link>

      <div className="gw-workshop-details">

        <div>
          <small>Appointment</small>
          <strong>{record.scheduled_for}</strong>
        </div>

        <div>
          <small>Quoted cost</small>
          <strong>{money(record.cost)}</strong>
        </div>

        {record.final_cost !== null && (
          <div>
            <small>Final cost</small>
            <strong>{money(record.final_cost)}</strong>
          </div>
        )}

      </div>

      {error && (
        <div className="gw-warning" role="alert">
          {error}
        </div>
      )}

      {record.status === 'booked' && (
        <button
          className="gw-primary"
          disabled={busy}
          onClick={() => update('in_service')}
        >
          {busy ? 'Updating...' : 'Start service'}
        </button>
      )}

      {record.status === 'in_service' && !editing && (
        <button
          className="gw-primary"
          onClick={() => {
            setOdometer(String(record.current_odometer))
            setCost(String(record.cost))
            setEditing(true)
          }}
        >
          Mark ready
        </button>
      )}

      {record.status === 'in_service' && editing && (
        <form
          className="gw-ready-form"
          onSubmit={event => {

            event.preventDefault()

            update('ready', {
              odometer_at_service: Number(odometer),
              final_cost: cost
            })
          }}
        >

          <label>

            Final odometer (km)

            <input
              type="number"
              min={record.current_odometer}
              step="1"
              value={odometer}
              onChange={event => setOdometer(event.target.value)}
              required
              disabled={busy}
            />

          </label>

          <label>

            Final cost (₹)

            <input
              type="number"
              min="0"
              step="0.01"
              value={cost}
              onChange={event => setCost(event.target.value)}
              required
              disabled={busy}
            />

          </label>

          <button
            className="gw-primary"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Saving...' : 'Confirm ready'}
          </button>

          <button
            className="gw-secondary"
            type="button"
            disabled={busy}
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>

        </form>
      )}

      {record.status === 'ready' && (
        <button
          className="gw-primary"
          disabled={busy}
          onClick={() => update('collected')}
        >
          {busy ? 'Updating...' : 'Mark collected'}
        </button>
      )}

    </article>
  )
}


// ENHANCED WORKSHOP QUEUE

export function GarageWorkshop() {

  const state = useData(
    '/api/garage/workshop/',
    5000
  )

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('active')

  return (
    <div className="gw-workspace">

      <Header
        title="Workshop queue"
        description="Manage appointments and track every service."
        state={state}
      />

      <Loading state={state}>
        {records => {

          const query = search.trim().toLowerCase()

          const registrationQuery = query.replace(
            /[\s-]+/g,
            ''
          )

          const filtered = records.filter(record => {

            const matchesSearch =
              !query ||
              [
                record.customer_name,
                record.vehicle_name,
                record.job_name
              ].some(value =>
                String(value || '').toLowerCase().includes(query)
              ) ||
              (
                registrationQuery &&
                record.registration.toLowerCase().includes(
                  registrationQuery
                )
              )

            const matchesFilter =
              filter === 'all' ||
              (
                filter === 'active' &&
                ['booked', 'in_service', 'ready'].includes(
                  record.status
                )
              ) ||
              record.status === filter

            return matchesSearch && matchesFilter
          })

          return (
            <>

              <div className="gw-metrics">

                <Metric
                  icon={FiCalendar}
                  label="Booked"
                  value={records.filter(
                    record => record.status === 'booked'
                  ).length}
                />

                <Metric
                  icon={FiTool}
                  label="In service"
                  value={records.filter(
                    record => record.status === 'in_service'
                  ).length}
                />

                <Metric
                  icon={FiClock}
                  label="Ready"
                  value={records.filter(
                    record => record.status === 'ready'
                  ).length}
                />

                <Metric
                  icon={FiCheckCircle}
                  label="Collected"
                  value={records.filter(
                    record => record.status === 'collected'
                  ).length}
                />

              </div>

              <div className="gw-filters">

                <label className="gw-search">

                  <FiSearch />

                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search customer, vehicle or service"
                    aria-label="Search workshop records"
                  />

                </label>

                <select
                  value={filter}
                  onChange={event => setFilter(event.target.value)}
                  aria-label="Filter workshop records"
                >

                  <option value="active">Active services</option>

                  <option value="all">All services</option>

                  {statuses.map(status => (
                    <option key={status} value={status}>
                      {statusLabels[status]}
                    </option>
                  ))}

                </select>

                <button
                  className="gw-secondary"
                  onClick={() => {
                    setSearch('')
                    setFilter('active')
                  }}
                >
                  Reset
                </button>

              </div>

              <p className="gw-muted">
                Showing {filtered.length} of {records.length} records
              </p>

              {statuses.map(status => {

                const group = filtered.filter(
                  record => record.status === status
                )

                if (!group.length) return null

                return (
                  <section
                    className="gw-workshop-section"
                    key={status}
                  >

                    <div className="gw-section-heading">

                      <h2>{statusLabels[status]}</h2>

                      <span>{group.length}</span>

                    </div>

                    <div className="gw-workshop-grid">

                      {group.map(record => (
                        <WorkshopCard
                          key={record.id}
                          record={record}
                          onUpdate={state.retry}
                        />
                      ))}

                    </div>

                  </section>
                )
              })}

              {!filtered.length && (
                <Empty message="No matching workshop services." />
              )}

            </>
          )
        }}
      </Loading>

    </div>
  )
}