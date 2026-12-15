import GarageJobFilters from './components/GarageJobFilters'
import ConfirmProvider, {useConfirm} from './components/ConfirmProvider'
import {useToast} from './components/ToastProvider'

import ToastProvider from './components/ToastProvider'
import ErrorBoundary from './components/ErrorBoundary'
import LoadingSkeleton from './components/LoadingSkeleton'

import ResponsiveRecordTable from './components/ResponsiveRecordTable'
import {lazy, Suspense} from 'react'

import {FiFileText as InvoiceMenuIcon} from 'react-icons/fi'

import NotificationBell from './components/NotificationBell'


import {FiBell, FiClock} from 'react-icons/fi'




import SmartBookingForm from './components/SmartBookingForm'
import React, {
  useState,
  useEffect,
  createContext,
  useContext
} from 'react'

import {createRoot} from 'react-dom/client'

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams
} from 'react-router'

import {
  FiActivity,
  FiTruck,
  FiGrid,
  FiTool,
  FiLogOut,
  FiArrowRight,
  FiSearch,
  FiPlus,
  FiShield,
  FiMenu
} from 'react-icons/fi'

import {ClipLoader} from 'react-spinners'

import {
  request,
  saveTokens,
  clearTokens,
  getAccessToken,
  getRefreshToken
} from './api'

import PageNavigation from './components/PageNavigation'
import ScrollToTop from './components/ScrollToTop'
import {useLocation} from 'react-router'
import useData from './hooks/useData'
import './style.css'
import VehicleIcon, {getVehicleTypeLabel} from './components/VehicleIcon'
import DeleteVehicleDialog from './components/DeleteVehicleDialog'
import VehicleHealth from './components/VehicleHealth'
import ServiceCompatibility from './components/ServiceCompatibility'
import './components/VehicleHealth.css'
import {FiTrash2} from 'react-icons/fi'
import {useCallback} from 'react'

// LAZY LOADED PAGES

const OwnerDashboard = lazy(
  () => import('./components/OwnerDashboard')
)

const Notifications = lazy(
  () => import('./components/Notifications')
)

const MaintenanceReminders = lazy(
  () => import('./components/MaintenanceReminders')
)

const ServiceInvoice = lazy(
  () => import('./components/ServiceInvoice')
)

const InvoiceList = lazy(
  () => import('./components/ServiceInvoice')
    .then(module => ({
      default: module.InvoiceList
    }))
)

const GarageDashboard = lazy(
  () => import('./components/GarageWorkspace')
    .then(module => ({
      default: module.GarageDashboard
    }))
)

const GarageCustomers = lazy(
  () => import('./components/GarageWorkspace')
    .then(module => ({
      default: module.GarageCustomers
    }))
)

const GarageCustomerDetail = lazy(
  () => import('./components/GarageWorkspace')
    .then(module => ({
      default: module.GarageCustomerDetail
    }))
)

const GarageWorkshop = lazy(
  () => import('./components/GarageWorkspace')
    .then(module => ({
      default: module.GarageWorkshop
    }))
)

function PageLoader() {
  return (
    <div className="fc-page-loader" role="status">
      <ClipLoader color="#0f766e" size={32} />
      <strong>Loading your workspace...</strong>
      <span>Please wait a moment.</span>
    </div>
  )
}

// AUTHENTICATION CONTEXT

const Auth = createContext(null)

const money = n =>
  Number(n).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  })

const num = n => Number(n).toLocaleString('en-IN')

const today = () => new Date().toISOString().slice(0, 10)


// DATA FETCHING




// LOADING COMPONENT

function Load({state, children}) {
  if (state.error) {
    return (
      <div className="empty" role="alert">
        <FiActivity />
        <h3>Unable to load</h3>
        <p>{state.error}</p>
        <button onClick={state.retry}>
          Try again
        </button>
      </div>
    )
  }

  if (state.data === null) {
    return <LoadingSkeleton count={4} variant="cards" />
  }

  return children(state.data)
}


// PAGE HEADING

function Heading({
  tag = 'FLEETCARE / OVERVIEW',
  title,
  desc,
  action
}) {
  return (
    <div className="heading">
      <div>
        <small>{tag}</small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>

      {action}
    </div>
  )
}


// ROLE-BASED ROUTE PROTECTION

function Guard({children, role}) {
  const a = useContext(Auth)

  if (!getAccessToken()) {
    return <Navigate to="/login" replace />
  }

  if (!a.isUserLoaded) {
    return (
      <div className="empty">
        <ClipLoader color="#167d76" />
        <p>Loading profile...</p>
      </div>
    )
  }

  if (!a.user) {
    return <Navigate to="/login" replace />
  }

  if (role && a.user.user_type !== role) {
    return (
      <Navigate
        to={
          a.user.user_type === 'garage'
            ? '/garage'
            : '/owner'
        }
        replace
      />
    )
  }

  return children
}


// APPLICATION SHELL

function Shell() {
  const notify = useToast()
  const [user, setUser] = useState(null)

  const [isUserLoaded, setLoaded] = useState(
    !getAccessToken()
  )

  const [menu, setMenu] = useState(false)

  const location = useLocation()

  useEffect(() => {
    setMenu(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!menu) return

    const handleEscape = event => {
      if (event.key === 'Escape') {
        setMenu(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [menu])

  const nav = useNavigate()

  async function refresh() {
    setLoaded(false)

    try {
      const profile = getAccessToken()
        ? await request('/api/users/profile/')
        : null

      setUser(profile)

      return profile

    } catch {
      setUser(null)
      clearTokens()

      return null

    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  async function logout() {
    try {
      await request('/api/users/logout/', 'POST', {
        refresh: getRefreshToken()
      })
    } catch (e) {
      notify('warning', 'Signed out locally', 'The server could not confirm logout.')
    } finally {
      clearTokens()
      setUser(null)
      setMenu(false)
      nav('/jobs', {replace: true})
    }
  }

  return (
    <Auth.Provider value={{user, isUserLoaded, refresh}}>

      <div className="layout">

        {menu && (
          <div
            className="sidebar-overlay"
            onClick={() => setMenu(false)}
            aria-hidden="true"
          />
        )}

        <aside
          id="fleetcare-sidebar"
          className={menu ? 'open' : ''}
          onClick={event => {
            if (event.target.closest('a')) {
              setMenu(false)
            }
          }}
        >

          <Link className="brand" to="/jobs">
            <span>
              <FiActivity />
            </span>

            Fleet<span className="mint">Care</span>
          </Link>

          <div className="sidecaption">WORKSPACE</div>

          <NavLink to="/jobs">
            <FiGrid /> Service catalogue
          </NavLink>


          {/* OWNER NAVIGATION */}

          {user?.user_type === 'owner' && (
            <>
              <div className="sidecaption">OWNER</div>

              <NavLink end to="/owner">
                <FiActivity /> Dashboard
              </NavLink>

              <NavLink to="/owner/reminders">
                <FiClock /> Maintenance reminders
              </NavLink>

              <NavLink to="/vehicles">
                <FiTruck /> My vehicles
              </NavLink>

              <NavLink to="/records/new">
                <FiPlus /> Book a service
              </NavLink>
            </>
          )}


          {/* GARAGE NAVIGATION */}

          {user?.user_type === 'garage' && (
            <>
              <div className="sidecaption">GARAGE</div>

              <NavLink end to="/garage">
                <FiActivity /> Dashboard
              </NavLink>

              <NavLink to="/garage/queue">
                <FiTool /> Workshop queue
              </NavLink>

              <NavLink to="/garage/customers">
                <FiTruck /> Customers
              </NavLink>

              <NavLink to="/garage/jobs">
                <FiGrid /> My job menu
              </NavLink>
            </>
          )}

          {user && (
            <NavLink to="/notifications">
              <FiBell /> Notifications
            </NavLink>
          )}

          {user && (
            <NavLink to="/invoices">
              <InvoiceMenuIcon /> Service invoices
            </NavLink>
          )}

          <div className="sidebottom">
            <FiShield />

            <strong>Drive with confidence.</strong>

            <p>
              Every service. Every kilometre. All in one place.
            </p>
          </div>

        </aside>

        <main>

          <header>

            <button
              className="mobile"
              onClick={() => setMenu(previous => !previous)}
              aria-label={menu ? 'Close menu' : 'Open menu'}
              aria-expanded={menu}
              aria-controls="fleetcare-sidebar"
            >
              <FiMenu />
            </button>

            <span className="crumb" style={{display: "none"}}>
              FleetCare <span>/</span> Workspace
            </span>

            <div className="account">

              {user ? (
                <>
                  <span className="avatar">
                    {user.username[0]}
                  </span>

                  <span>
                    {user.username}
                    <small>{user.user_type}</small>
                  </span>

                  <button
                    className="ghost"
                    onClick={logout}
                    aria-label="Log out"
                  >
                    <FiLogOut />
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login">Sign in</Link>

                  <Link className="button" to="/register">
                    Get started
                  </Link>
                </>
              )}

            </div>

          {user && (
              <NotificationBell key={user.id} />
            )}

          </header>

          <div className="content"><PageNavigation />

            <Suspense fallback={<LoadingSkeleton count={4} />}><Routes>

              {/* PUBLIC ROUTES */}

              <Route
                path="/"
                element={<Navigate to="/jobs" replace />}
              />

              <Route
                path="/jobs"
                element={<Jobs />}
              />

              <Route
                path="/jobs/:id"
                element={<Job />}
              />

              <Route
                path="/login"
                element={<Account />}
              />

              <Route
                path="/register"
                element={<Account register />}
              />


              <Route
                path="/notifications"
                element={
                  <Guard>
                    <Notifications />
                  </Guard>
                }
              />

              <Route
                path="/owner/reminders"
                element={
                  <Guard role="owner">
                    <MaintenanceReminders />
                  </Guard>
                }
              />

              <Route
                path="/invoices"
                element={
                  <Guard>
                    <InvoiceList />
                  </Guard>
                }
              />

              <Route
                path="/invoices/:id"
                element={
                  <Guard>
                    <ServiceInvoice />
                  </Guard>
                }
              />

              {/* OWNER ROUTES */}

              <Route
                path="/owner"
                element={
                  <Guard role="owner">
                    <OwnerDashboard />
                  </Guard>
                }
              />

              <Route
                path="/vehicles"
                element={
                  <Guard role="owner">
                    <Vehicles />
                  </Guard>
                }
              />

              <Route
                path="/vehicles/new"
                element={
                  <Guard role="owner">
                    <VehicleForm />
                  </Guard>
                }
              />

              <Route
                path="/vehicles/:id"
                element={
                  <Guard role="owner">
                    <Due />
                  </Guard>
                }
              />
              <Route
                path="/vehicles/:id/edit"
                element={
                    <Guard role="owner">
                        <EditVehicle />
                    </Guard>
                }
              />
              <Route
                path="/vehicles/:id/odometer"
                element={
                  <Guard role="owner">
                    <Odometer />
                  </Guard>
                }
              />

              <Route
                path="/vehicles/:id/history"
                element={
                  <Guard role="owner">
                    <History />
                  </Guard>
                }
              />

              <Route
                path="/records/new"
                element={
                  <Guard role="owner">
                    <Booking />
                  </Guard>
                }
              />


              {/* GARAGE ROUTES */}

              <Route
                path="/garage"
                element={
                  <Guard role="garage">
                    <GarageDashboard />
                  </Guard>
                }
              />

              <Route
                path="/garage/queue"
                element={
                  <Guard role="garage">
                    <GarageWorkshop />
                  </Guard>
                }
              />

              <Route
                path="/garage/customers"
                element={
                  <Guard role="garage">
                    <GarageCustomers />
                  </Guard>
                }
              />

              <Route
                path="/garage/customers/:id"
                element={
                  <Guard role="garage">
                    <GarageCustomerDetail />
                  </Guard>
                }
              />

              <Route
                path="/garage/jobs"
                element={
                  <Guard role="garage">
                    <GarageJobs />
                  </Guard>
                }
              />


              {/* NOT FOUND */}

              <Route
                path="*"
                element={
                  <div className="empty">
                    <h1>404</h1>
                    <p>Page not found.</p>

                    <Link to="/jobs">
                      Back to catalogue
                    </Link>
                  </div>
                }
              />

            </Routes></Suspense>

            <footer>
              FleetCare · Your vehicle, in good hands.
            </footer>

          </div>

        </main>

      </div>

    </Auth.Provider>
  )
}


// SERVICE INTERVAL

const interval = (n, unit) =>
  n === null ? '—' : `${num(n)} ${unit}`


// SERVICE CARD

function JobCard({j, showViewService = true}) {
  return (
    <article className="job card">

      <div className="jobart">

        <FiTool />

        <span>{j.category}</span>

        {j.is_authorised_only && (
          <b>
            <FiShield /> Authorised
          </b>
        )}

      </div>

      <div className="jobbody">

        <div className="muted">

          {j.workshop_name}

          <span className="rating">
            ★ {j.rating}
          </span>

        </div>

        <h3>{j.name}</h3>

        <div className="chips">

          <span>
            {interval(j.interval_km, 'km')}
          </span>

          <span>
            {interval(j.interval_months, 'months')}
          </span>

        </div>

        <ServiceCompatibility job={j} />

<div className="cardfoot">

          <strong>{money(j.standard_cost)}</strong>

          {showViewService && (
            <Link to={`/jobs/${j.id}`}>
              View service <FiArrowRight />
            </Link>
          )}

        </div>

      </div>

    </article>
  )
}


// SERVICE CATALOGUE

function Jobs() {
  const [f, setF] = useState({
    search: '',
    category: '',
    rating: '',
    ordering: '',
    max_cost: 15000,
    scheduled: false,
    is_authorised_only: false,
    page: 1,
    page_size: 5
  })

  const a = useContext(Auth)

  const change = (k, v) =>
    setF(s => ({
      ...s,
      [k]: v,
      page: k === 'page' ? v : 1
    }))

  const query = new URLSearchParams(
    Object.entries(f).filter(
      ([k, v]) => v !== '' && v !== false
    )
  ).toString()

  const state = useData(
    '/api/jobs/?' + query + (a.user ? '&session=1' : '')
  )

  const cats = useData('/api/categories/')

  return (
    <>

      <Heading
        title="Service catalogue"
        desc="Find the right care for every mile ahead."
      />

      <section className="hero">

        <div>

          <small>MAINTENANCE MADE SIMPLE</small>

          <h2>
            Good care.<br />
            Great journeys.
          </h2>

          <p>
            Explore workshop services and stay ahead of
            your next maintenance milestone.
          </p>

        </div>

        <FiTool className="heroicon" />

      </section>

      <div className="catalog">

        <section className="card filters">

          <h3>Filters</h3>

          <label>

            Search

            <div className="search">

              <FiSearch />

              <input
                placeholder="Job or workshop"
                value={f.search}
                onChange={e =>
                  change('search', e.target.value)
                }
              />

            </div>

          </label>

          <label>

            Category

            <select
              value={f.category}
              onChange={e =>
                change('category', e.target.value)
              }
            >

              <option value="">
                All categories
              </option>

              {cats.data?.map(c => (
                <option key={c}>{c}</option>
              ))}

            </select>

          </label>

          <label>

            Maximum cost

            <strong>{money(f.max_cost)}</strong>

            <input
              type="range"
              min="0"
              max="15000"
              step="100"
              value={f.max_cost}
              onChange={e =>
                change('max_cost', e.target.value)
              }
            />

          </label>

          <label>

            Minimum rating

            <select
              value={f.rating}
              onChange={e =>
                change('rating', e.target.value)
              }
            >

              <option value="">Any rating</option>
              <option>3</option>
              <option>4</option>
              <option>5</option>

            </select>

          </label>

          <label className="check">

            <input
              type="checkbox"
              checked={f.scheduled}
              onChange={e =>
                change('scheduled', e.target.checked)
              }
            />

            Scheduled services

          </label>

        </section>

        <section>

          <div className="strip">

            <FiShield />

            <span>Authorised services</span>

            {a.user ? (
              <label className="check">

                <input
                  type="checkbox"
                  checked={f.is_authorised_only}
                  onChange={e =>
                    change(
                      'is_authorised_only',
                      e.target.checked
                    )
                  }
                />

                Only

              </label>
            ) : (
              <Link to="/login">
                Sign in to unlock
              </Link>
            )}

          </div>

          <div className="toolbar">

            <span>
              {state.data?.count ?? '—'} services
            </span>

            <select
              value={f.ordering}
              onChange={e =>
                change('ordering', e.target.value)
              }
            >

              <option value="">Recommended</option>

              <option value="standard_cost">
                Price: low to high
              </option>

              <option value="-standard_cost">
                Price: high to low
              </option>

              <option value="-rating">
                Top rated
              </option>

            </select>

          </div>

          <Load state={state}>
            {d => (
              <>

                {d.results.length ? (
                  <div className="cards">

                    {d.results.map(j => (
                      <JobCard key={j.id} j={j} />
                    ))}

                  </div>
                ) : (
                  <div className="empty">
                    No matching services.
                  </div>
                )}

                <div className="pager">

                  <button
                    disabled={!d.previous}
                    onClick={() =>
                      change('page', f.page - 1)
                    }
                  >
                    Previous
                  </button>

                  <span>
                    {f.page} / {d.total_pages}
                  </span>

                  <button
                    disabled={!d.next}
                    onClick={() =>
                      change('page', f.page + 1)
                    }
                  >
                    Next
                  </button>

                </div>

              </>
            )}
          </Load>

        </section>

      </div>

    </>
  )
}


// SERVICE DETAILS

function Job() {
  const {user} = useContext(Auth)
  const {id} = useParams()

  const s = useData('/api/jobs/' + id + '/')

  return (
    <Load state={s}>
      {j => (
        <>

          <Heading
            title={j.name}
            desc={j.workshop_name}
          />

          <div className="detail">

            <JobCard j={j} showViewService={false} />

            <div className="card panel">

              <h2>Service details</h2>

              <p>Category: {j.category}</p>

              <p>
                Mileage interval: {interval(j.interval_km, 'km')}
              </p>

              <p>
                Time interval: {interval(j.interval_months, 'months')}
              </p>

              {user?.user_type === 'owner' && (
                <Link
                  className="button"
                  to={'/records/new?job=' + id}
                >
                  Book this service
                </Link>
              )}

              {!user && (
                <Link className="button" to="/login">
                  Sign in to book
                </Link>
              )}

            </div>

          </div>

        </>
      )}
    </Load>
  )
}


// REUSABLE FORM

function Form({
  fields,
  initial = {},
  submit,
  label = 'Save',
  children
}) {
  const [values, set] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="card panel form"
      onSubmit={async e => {
        e.preventDefault()

        setBusy(true)
        setError('')

        try {
          await submit(values)
        } catch (e) {
          setError(e.message)
        } finally {
          setBusy(false)
        }
      }}
    >

      {fields.map(([key, title, type, options]) => (
        <label key={key}>

          {title}

          {type === 'multiselect' ? (
  <div className="compatibility-options">
    {options.map(o => {
      const value = o.value ?? o
      const selected = values[key] || []

      return (
        <label className="compatibility-option" key={value}>
          <input
            type="checkbox"
            checked={selected.includes(value)}
            onChange={e =>
              set(previous => ({
                ...previous,
                [key]: e.target.checked
                  ? [...(previous[key] || []), value]
                  : (previous[key] || []).filter(
                      item => item !== value
                    )
              }))
            }
          />
          <span>{o.label ?? o}</span>
        </label>
      )
    })}

    <small>
      No selection means all options are supported.
    </small>
  </div>
) : type === 'select' ? (
            <select
              required
              value={values[key] ?? ''}
              onChange={e =>
                set({
                  ...values,
                  [key]: e.target.value
                })
              }
            >

              <option value="">Select…</option>

              {options.map(o => (
                <option
                  key={o.value ?? o}
                  value={o.value ?? o}
                >
                  {o.label ?? o}
                </option>
              ))}

            </select>
          ) : (
            <input
              required={type !== 'optional'}
              type={
                type === 'optional'
                  ? 'text'
                  : type || 'text'
              }
              value={values[key] ?? ''}
              onChange={e =>
                set({
                  ...values,
                  [key]: e.target.value
                })
              }
            />
          )}

        </label>
      ))}

      {children}

      {error && (
        <p className="error">{error}</p>
      )}

      <button disabled={busy}>
        {busy ? 'Saving…' : label}
      </button>

    </form>
  )
}


// LOGIN AND REGISTRATION

function Account({register = false}) {
  const nav = useNavigate()

  const a = useContext(Auth)

  if (a.isUserLoaded && a.user) {
    return (
      <Navigate
        to={
          a.user.user_type === 'garage'
            ? '/garage'
            : '/owner'
        }
        replace
      />
    )
  }

  return (
    <>

      <Heading
        title={
          register
            ? 'Create your account'
            : 'Welcome back'
        }
        desc="Your maintenance journey starts here."
      />

      <Form
        key={String(register)}
        fields={[
          ['username', 'Username'],

          ...(register
            ? [
                [
                  'email',
                  'Email (optional)',
                  'optional'
                ],
                [
                  'user_type',
                  'Account type',
                  'select',
                  ['owner', 'garage']
                ]
              ]
            : []),

          ['password', 'Password', 'password']
        ]}
        label={
          register
            ? 'Create account'
            : 'Sign in'
        }
        submit={async v => {
          const d = await request(
            '/api/users/' +
              (register ? 'register' : 'login') +
              '/',
            'POST',
            v
          )

          if (register) {
            nav('/login', {replace: true})
          } else {
            saveTokens(d)

            const profile = await a.refresh()

            if (!profile) {
              throw new Error(
                'Unable to load your profile. Please sign in again.'
              )
            }

            if (profile.user_type === 'garage') {
              nav('/garage', {replace: true})
            } else {
              nav('/owner', {replace: true})
            }
          }
        }}
      />

      <p>

        {register ? (
          <Link to="/login">
            Already registered? Sign in
          </Link>
        ) : (
          <Link to="/register">
            New to FleetCare? Create an account
          </Link>
        )}

      </p>

    </>
  )
}


// OWNER VEHICLES

function Vehicles() {
  const s = useData('/api/vehicles/', 10000)

  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [deletedIds, setDeletedIds] = useState([])

  const initialFilters = {
    search: '',
    type: '',
    fuel: '',
    health: '',
    sort: 'default'
  }

  const [filters, setFilters] = useState(initialFilters)

  function changeFilter(key, value) {
    setFilters(previous => ({
      ...previous,
      [key]: value
    }))
  }

  function clearFilters() {
    setFilters(initialFilters)
  }

  const closeDeleteDialog = useCallback(() => {
    setSelectedVehicle(null)
  }, [])

  function openDeleteDialog(vehicle) {
    setSuccessMessage('')
    setSelectedVehicle(vehicle)
  }

  function handleVehicleDeleted(vehicleId) {
    setDeletedIds(previous => [...previous, vehicleId])
    setSelectedVehicle(null)
    setSuccessMessage('Vehicle deleted successfully.')
    s.retry()
  }

  useEffect(() => {
    if (!successMessage) return

    const timer = setTimeout(() => {
      setSuccessMessage('')
    }, 5000)

    return () => clearTimeout(timer)
  }, [successMessage])

  function getVisibleVehicles(vehicles) {
    const search = filters.search
      .trim()
      .toLowerCase()

    const normalizedSearch = search.replace(/[\s-]+/g, '')

    const result = vehicles.filter(v => {
      const name = `${v.make} ${v.model}`.toLowerCase()

      const registration = v.registration
        .toLowerCase()
        .replace(/[\s-]+/g, '')

      const matchesSearch =
        !search ||
        name.includes(search) ||
        registration.includes(normalizedSearch)

      const matchesType =
        !filters.type ||
        v.vehicle_type === filters.type

      const matchesFuel =
        !filters.fuel ||
        v.fuel === filters.fuel

      const matchesHealth =
        !filters.health ||
        v.health_status === filters.health

      return (
        !deletedIds.includes(v.id) &&
        matchesSearch &&
        matchesType &&
        matchesFuel &&
        matchesHealth
      )
    })

    switch (filters.sort) {
      case 'name':
        result.sort((a, b) =>
          `${a.make} ${a.model}`.localeCompare(
            `${b.make} ${b.model}`
          )
        )
        break

      case 'health_low':
        result.sort((a, b) =>
          (a.health_score ?? Infinity) -
          (b.health_score ?? Infinity)
        )
        break

      case 'health_high':
        result.sort((a, b) =>
          (b.health_score ?? -1) -
          (a.health_score ?? -1)
        )
        break

      case 'odometer_high':
        result.sort((a, b) =>
          b.current_odometer - a.current_odometer
        )
        break

      case 'odometer_low':
        result.sort((a, b) =>
          a.current_odometer - b.current_odometer
        )
        break

      case 'overdue':
        result.sort((a, b) =>
          b.overdue_count - a.overdue_count
        )
        break

      default:
        result.sort((a, b) => a.id - b.id)
    }

    return result
  }

  return (
    <>
      <Heading
        title="My vehicles"
        desc="Manage your vehicles and stay ahead of maintenance."
        action={
          <Link className="button" to="/vehicles/new">
            <FiPlus /> Add vehicle
          </Link>
        }
      />

      {successMessage && (
        <div className="vehicle-delete-success" role="status">
          <FiShield size={20} />
          <span>{successMessage}</span>

          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss success message"
          >
            &times;
          </button>
        </div>
      )}

      <Load state={s}>
        {d => {
          const allVehicles = d.filter(
            v => !deletedIds.includes(v.id)
          )

          const visibleVehicles = getVisibleVehicles(d)

          const activeFilters = Object.keys(initialFilters)
            .some(key => filters[key] !== initialFilters[key])

          return (
            <>
              <div className="vf-overview">

                <div className="card panel vf-metric">
                  <small>Total vehicles</small>
                  <strong>{allVehicles.length}</strong>
                </div>

                <div className="card panel vf-metric">
                  <small>Up-to-date services</small>
                  <strong className="vf-green">
                    {allVehicles.reduce(
                      (sum, v) => sum + (v.fine_count || 0), 0
                    )}
                  </strong>
                </div>

                <div className="card panel vf-metric">
                  <small>Due soon</small>
                  <strong className="vf-orange">
                    {allVehicles.reduce(
                      (sum, v) => sum + (v.soon_count || 0), 0
                    )}
                  </strong>
                </div>

                <div className="card panel vf-metric">
                  <small>Overdue services</small>
                  <strong className="vf-red">
                    {allVehicles.reduce(
                      (sum, v) => sum + (v.overdue_count || 0), 0
                    )}
                  </strong>
                </div>

              </div>

              {allVehicles.length > 0 && (
                <section className="card panel vf-filters">

                  <div className="vf-filter-heading">
                    <h3>Find your vehicle</h3>

                    {activeFilters && (
                      <button
                        type="button"
                        className="vf-reset"
                        onClick={clearFilters}
                      >
                        Clear filters
                      </button>
                    )}
                  </div>

                  <div className="vf-filter-grid">

                    <label className="vf-search-field">
                      Search vehicles

                      <div className="vf-search">
                        <FiSearch />

                        <input
                          type="search"
                          placeholder="Brand, model or registration"
                          value={filters.search}
                          onChange={e =>
                            changeFilter('search', e.target.value)
                          }
                        />
                      </div>
                    </label>

                    <label>
                      Vehicle type

                      <select
                        value={filters.type}
                        onChange={e =>
                          changeFilter('type', e.target.value)
                        }
                      >
                        <option value="">All types</option>

                        {[
                          'car', 'scooter', 'motorcycle',
                          'suv', 'van', 'truck', 'other'
                        ].map(type => (
                          <option key={type} value={type}>
                            {getVehicleTypeLabel(type)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Fuel type

                      <select
                        value={filters.fuel}
                        onChange={e =>
                          changeFilter('fuel', e.target.value)
                        }
                      >
                        <option value="">All fuels</option>

                        {[
                          'Petrol', 'Diesel', 'Electric',
                          'Hybrid', 'CNG'
                        ].map(fuel => (
                          <option key={fuel}>{fuel}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Maintenance status

                      <select
                        value={filters.health}
                        onChange={e =>
                          changeFilter('health', e.target.value)
                        }
                      >
                        <option value="">All statuses</option>
                        <option value="excellent">Excellent</option>
                        <option value="good">Good</option>
                        <option value="needs_attention">
                          Needs attention
                        </option>
                        <option value="poor">Poor</option>
                        <option value="critical">Critical</option>
                        <option value="not_available">
                          Not available
                        </option>
                      </select>
                    </label>

                    <label>
                      Sort by

                      <select
                        value={filters.sort}
                        onChange={e =>
                          changeFilter('sort', e.target.value)
                        }
                      >
                        <option value="default">Default</option>
                        <option value="name">Name: A to Z</option>
                        <option value="health_low">
                          Health: low to high
                        </option>
                        <option value="health_high">
                          Health: high to low
                        </option>
                        <option value="odometer_high">
                          Highest odometer
                        </option>
                        <option value="odometer_low">
                          Lowest odometer
                        </option>
                        <option value="overdue">
                          Most overdue services
                        </option>
                      </select>
                    </label>

                  </div>

                  <div className="vf-results" role="status">
                    Showing {visibleVehicles.length} of{' '}
                    {allVehicles.length} vehicles
                  </div>

                </section>
              )}

              {s.refreshError && (
                <p className="vf-refresh-warning" role="status">
                  Live refresh unavailable. Showing last loaded data.
                </p>
              )}

              <div className="cards vehicle-grid">

                {visibleVehicles.map(v => (
                  <article
                    className="card panel vehicle-card"
                    key={v.id}
                  >
                    <div className="vehicle-card-header">

                      <div className="vehicleart">
                        <VehicleIcon
                          type={v.vehicle_type}
                          size={36}
                        />
                      </div>

                      <div className="vehicle-card-header-actions">

                        <span className="vehicle-type-label">
                          {getVehicleTypeLabel(v.vehicle_type)}
                        </span>

                        <button
                          type="button"
                          className="vehicle-delete-button"
                          onClick={() => openDeleteDialog(v)}
                          title="Delete vehicle"
                          aria-label={`Delete ${v.make} ${v.model}`}
                        >
                          <FiTrash2 size={18} />
                        </button>

                      </div>
                    </div>

                    <div className="vehicle-card-details">

                      <h2>{v.make} {v.model}</h2>

                      <span className="vehicle-registration">
                        {v.registration}
                      </span>

                      <p className="vehicle-meta">
                        {v.year} &middot; {v.fuel}
                      </p>

                    </div>

                    <div className="vehicle-odometer">
                      <small>Current odometer</small>

                      <h3>
                        {num(v.current_odometer)}
                        <span> km</span>
                      </h3>
                    </div>

                    <VehicleHealth vehicle={v} />

                    <div className="cardfoot vehicle-card-footer">

                      <Link
                        className="vehicle-edit-button"
                        to={`/vehicles/${v.id}/edit`}
                      >
                        Edit vehicle
                      </Link>

                      <Link
                        className="vehicle-maintenance-button"
                        to={`/vehicles/${v.id}`}
                      >
                        View maintenance <FiArrowRight />
                      </Link>

                    </div>

                  </article>
                ))}

                {!visibleVehicles.length && (
                  <div className="empty vehicle-empty">

                    <VehicleIcon type="car" size={48} />

                    {allVehicles.length ? (
                      <>
                        <h3>No matching vehicles</h3>
                        <p>Try changing your search or filters.</p>

                        <button
                          type="button"
                          onClick={clearFilters}
                        >
                          Clear filters
                        </button>
                      </>
                    ) : (
                      <>
                        <h3>No vehicles registered</h3>

                        <p>
                          Register your first vehicle to start
                          tracking its maintenance.
                        </p>

                        <Link
                          className="button"
                          to="/vehicles/new"
                        >
                          <FiPlus /> Add your first vehicle
                        </Link>
                      </>
                    )}

                  </div>
                )}

              </div>
            </>
          )
        }}
      </Load>

      {selectedVehicle && (
        <DeleteVehicleDialog
          key={selectedVehicle.id}
          vehicle={selectedVehicle}
          onClose={closeDeleteDialog}
          onDeleted={handleVehicleDeleted}
        />
      )}
    </>
  )
}

// VEHICLE REGISTRATION

function VehicleForm() {
  const nav = useNavigate()

  return (
    <>
      <Heading
        title="Register a vehicle"
        desc="Add your vehicle details and current reading."
      />

      <Form
        fields={[
          ['registration', 'Registration number'],

          ['make', 'Brand'],

          ['model', 'Model'],

          [
            'vehicle_type',
            'Vehicle type',
            'select',
            [
              {value: 'car', label: 'Car'},
              {value: 'scooter', label: 'Scooter'},
              {value: 'motorcycle', label: 'Motorcycle'},
              {value: 'suv', label: 'SUV'},
              {value: 'van', label: 'Van'},
              {value: 'truck', label: 'Truck'},
              {value: 'other', label: 'Other'}
            ]
          ],

          ['year', 'Manufacturing year', 'number'],

          [
            'fuel',
            'Fuel type',
            'select',
            ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG']
          ],

          ['registered_on', 'Registration date', 'date'],

          [
            'current_odometer',
            'Current odometer (km)',
            'number'
          ]
        ]}

        label="Register vehicle"

        submit={async v => {
          await request('/api/vehicles/', 'POST', v)

          nav('/vehicles')
        }}
      />
    </>
  )
}
// EDIT VEHICLE

function EditVehicle() {
  const {id} = useParams()

  const nav = useNavigate()

  const s = useData(`/api/vehicles/${id}/`)

  return (
    <>
      <Heading
        title="Edit vehicle"
        desc="Update your vehicle information without affecting its service history."
      />

      <Load state={s}>
        {v => (
          <div className="vehicle-edit-container">

            <div className="card panel vehicle-edit-summary">

              <div className="vehicleart">
                <VehicleIcon
                  type={v.vehicle_type}
                  size={36}
                />
              </div>

              <div>
                <h2>
                  {v.make} {v.model}
                </h2>

                <p>{v.registration}</p>

                <span className="vehicle-type-label">
                  {getVehicleTypeLabel(v.vehicle_type)}
                </span>
              </div>

            </div>

            <Form
              key={v.id}

              initial={{
                registration: v.registration,
                make: v.make,
                model: v.model,
                vehicle_type: v.vehicle_type,
                year: v.year,
                fuel: v.fuel,
                registered_on: v.registered_on
              }}

              fields={[
                ['registration', 'Registration number'],

                ['make', 'Brand'],

                ['model', 'Model'],

                [
                  'vehicle_type',
                  'Vehicle type',
                  'select',
                  [
                    {value: 'car', label: 'Car'},
                    {value: 'scooter', label: 'Scooter'},
                    {value: 'motorcycle', label: 'Motorcycle'},
                    {value: 'suv', label: 'SUV'},
                    {value: 'van', label: 'Van'},
                    {value: 'truck', label: 'Truck'},
                    {value: 'other', label: 'Other'}
                  ]
                ],

                ['year', 'Manufacturing year', 'number'],

                [
                  'fuel',
                  'Fuel type',
                  'select',
                  [
                    'Petrol',
                    'Diesel',
                    'Electric',
                    'Hybrid',
                    'CNG'
                  ]
                ],

                ['registered_on', 'Registration date', 'date']
              ]}

              label="Save changes"

              submit={async values => {

                await request(
                  `/api/vehicles/${id}/`,
                  'PATCH',
                  values
                )

                nav('/vehicles', {replace: true})
              }}
            >

              <div className="vehicle-edit-odometer">

                <small>Current odometer</small>

                <h3>
                  {num(v.current_odometer)} km
                </h3>

                <p>
                  Odometer readings must be updated
                  separately to protect maintenance history.
                </p>

                <Link to={`/vehicles/${id}/odometer`}>
                  Update odometer <FiArrowRight />
                </Link>

              </div>

              <Link
                className="vehicle-edit-cancel"
                to="/vehicles"
              >
                Cancel editing
              </Link>

            </Form>

          </div>
        )}
      </Load>
    </>
  )
}


// MAINTENANCE REMAINING

function remaining(n, unit) {
  return n === null
    ? '—'
    : n < 0
      ? `${num(-n)} ${unit} overdue`
      : `Due in ${num(n)} ${unit}`
}


// MAINTENANCE CARD

function DueCard({r, id}) {
  return (
    <article className="card panel due">

      <div className="toolbar">

        <h3>{r.job_name}</h3>

        <span className={'pill ' + r.urgency}>
          {r.urgency}
        </span>

      </div>

      <div className="toolbar">

        <span>{money(r.standard_cost)}</span>

        <strong>
          {Math.round(Number(r.progress) * 100)}%
        </strong>

      </div>

      <div className="track">

        <div
          className={r.urgency}
          style={{
            width:
              Math.min(
                100,
                Math.max(0, Number(r.progress) * 100)
              ) + '%'
          }}
        />

      </div>

      <div className="chips">

        <span>
          {remaining(r.km_remaining, 'km')}
        </span>

        <span>
          {remaining(r.days_remaining, 'days')}
        </span>

      </div>

      <p className="muted">

        Driven by {
          r.due_because === 'km'
            ? 'mileage'
            : r.due_because === 'time'
              ? 'time'
              : 'both thresholds'
        }

      </p>

      <Link to={`/records/new?vehicle=${id}&job=${r.job}`}>
        Book service <FiArrowRight />
      </Link>

    </article>
  )
}


// VEHICLE MAINTENANCE DETAILS

function Due() {
  const {id} = useParams()

  const v = useData(`/api/vehicles/${id}/`, 10000)

  const s = useData(`/api/vehicles/${id}/due/`, 10000)

  return (
    <>

      <Load state={v}>
        {d => (
          <><Heading
            title={`${d.make} ${d.model}`}
            desc={`${d.registration} · ${num(d.current_odometer)} km`}
            action={
              <div className="vehicle-detail-actions">

                <Link
                  className="button vehicle-detail-edit"
                  to={`/vehicles/${id}/edit`}
                >
                  Edit vehicle
                </Link>

                <Link
                  className="button"
                  to={`/vehicles/${id}/odometer`}
                >
                  Update odometer
                </Link>

              </div>
            }
          /><div className="vf-detail-health"><VehicleHealth vehicle={d} /></div></>
        )}
      </Load>

      <Link to={`/vehicles/${id}/history`}>
        View service history →
      </Link>

      <Load state={s}>
        {d => (
          <>

            {['overdue', 'soon', 'fine'].map(k => (
              <details key={k} open={k !== 'fine'}>

                <summary>

                  <span className={'pill ' + k}>
                    {
                      {
                        overdue: 'Overdue',
                        soon: 'Due soon',
                        fine: 'Up to date'
                      }[k]
                    }
                  </span>

                  {' '}
                  {d.filter(r => r.urgency === k).length}
                  {' '}services

                </summary>

                <div className="cards">

                  {d
                    .filter(r => r.urgency === k)
                    .map(r => (
                      <DueCard
                        key={r.id}
                        r={r}
                        id={id}
                      />
                    ))}

                </div>

              </details>
            ))}

          </>
        )}
      </Load>

    </>
  )
}


// UPDATE ODOMETER

function Odometer() {
  const {id} = useParams()

  const v = useData(`/api/vehicles/${id}/`)

  const base = useData(`/api/vehicles/${id}/due/`)

  const [n, setN] = useState('')

  const [error, setError] = useState('')

  const nav = useNavigate()

  const preview = useData(
    n !== '' && Number(n) >= 0
      ? `/api/vehicles/${id}/due/?odometer=${n}`
      : null
  )

  return (
    <>

      <Heading
        title="Update odometer"
        desc="Preview maintenance changes before saving."
      />

      <Load state={v}>
        {d => (
          <form
            className="card panel form"
            onSubmit={async e => {
              e.preventDefault()

              try {
                await request(
                  `/api/vehicles/${id}/odometer/`,
                  'PATCH',
                  {
                    current_odometer: n
                  }
                )

                nav(`/vehicles/${id}`)

              } catch (e) {
                setError(e.message)
              }
            }}
          >

            <p>
              Current reading:{' '}

              <strong>
                {num(d.current_odometer)} km
              </strong>
            </p>

            <label>

              New reading

              <input
                type="number"
                required
                value={n}
                onChange={e => setN(e.target.value)}
              />

            </label>

            {preview.data && base.data && (
              <p className="strip">

                This will move{' '}

                {
                  preview.data.filter(
                    r =>
                      r.urgency === 'overdue' &&
                      base.data.find(b => b.id === r.id)
                        ?.urgency !== 'overdue'
                  ).length
                }

                {' '}jobs into overdue.

              </p>
            )}

            {error && (
              <p className="error">{error}</p>
            )}

            <button>Save reading</button>

          </form>
        )}
      </Load>

    </>
  )
}


// SERVICE HISTORY

function History() {
  const {id} = useParams()

  const s = useData(
    `/api/records/?status=collected&vehicle=${id}`, 10000
  )

  return (
    <>

      <Heading
        title="Service history"
        desc="Your completed maintenance logbook."
      />

      <Load state={s}>
        {d => <RecordTable rows={d} />}
      </Load>

    </>
  )
}


// SERVICE RECORD TABLE

function RecordTable({rows}) {
  return <ResponsiveRecordTable rows={rows} />
}


// SERVICE BOOKING

function Booking() {
  const notify = useToast()
  const confirm = useConfirm()

  const [p] = useSearchParams()

  const v = useData('/api/vehicles/')

  const j = useData('/api/jobs/?page_size=100')

  const s = useData('/api/records/', 5000)

  const [cancelling, setCancelling] = useState(null)

  const [bookingError, setBookingError] = useState('')

  const statusLabels = {
    booked: 'Booked',
    in_service: 'In service',
    ready: 'Ready for collection',
    collected: 'Collected',
    cancelled: 'Cancelled'
  }

  async function cancelBooking(id) {

    if (cancelling !== null) return

    const accepted = await confirm({
      title: 'Cancel service booking?',
      message: 'Your scheduled appointment will be cancelled.',
      confirmLabel: 'Cancel booking',
      cancelLabel: 'Keep booking',
      danger: true
    })

    if (!accepted) return

    setCancelling(id)
    setBookingError('')

    try {

      await request(
        `/api/records/${id}/cancel/`,
        'POST'
      )

      notify('success', 'Booking cancelled', 'Your appointment has been cancelled.')
      s.retry()

    } catch (e) {

      setBookingError(e.message)
      notify('error', 'Cancellation failed', e.message)

    } finally {

      setCancelling(null)
    }
  }

  return (
    <>

      <Heading
        title="Book a service"
        desc="Find compatible services and schedule your next appointment."
      />

      <Load state={v}>
        {vs => (

          <Load state={j}>
            {js => (

              <SmartBookingForm
                vehicles={vs}
                jobs={js.results}
                initialVehicle={p.get('vehicle') || ''}
                initialJob={p.get('job') || ''}
                onBooked={() => s.retry()}
              />

            )}
          </Load>

        )}
      </Load>

      <div className="sb-bookings-heading">

        <div>

          <h2>Your bookings</h2>

          <p>
            View and manage your service appointments.
          </p>

        </div>

        <span className="sb-live">
          <span />
          Auto updates
        </span>

      </div>

      {bookingError && (

        <div className="sb-feedback sb-error" role="alert">
          {bookingError}
        </div>

      )}

      {s.refreshError && (

        <div className="sb-notice">
          Could not refresh bookings. Retrying automatically.
        </div>

      )}

      <Load state={s}>
        {d => (

          d.length === 0 ? (

            <div className="panel sb-empty">

              <FiTool size={32} />

              <h3>No service bookings yet</h3>

              <p>
                Book your first service using the form above.
              </p>

            </div>

          ) : (

            <div className="sb-booking-grid">

              {d.map(r => (

                <div
                  className="panel sb-booking-card"
                  key={r.id}
                >

                  <div className="sb-booking-top">

                    <span className="sb-booking-id">
                      Booking #{r.id}
                    </span>

                    <span
                      className={`sb-status sb-status-${r.status}`}
                    >

                      {statusLabels[r.status] || r.status}

                    </span>

                  </div>

                  <h3>{r.job_name}</h3>

                  <p>{r.workshop_name}</p>

                  <div className="sb-booking-info">

                    <div>

                      <small>Appointment</small>

                      <strong>{r.scheduled_for}</strong>

                    </div>

                    <div>

                      <small>Quoted cost</small>

                      <strong>{money(r.cost)}</strong>

                    </div>

                    {r.final_cost != null && (

                      <div>

                        <small>Final cost</small>

                        <strong>{money(r.final_cost)}</strong>

                      </div>

                    )}

                  </div>

                  {r.status === 'booked' && (

                    <button
                      className="sb-cancel"
                      disabled={cancelling !== null}
                      onClick={() => cancelBooking(r.id)}
                    >

                      {cancelling === r.id
                        ? 'Cancelling...'
                        : 'Cancel booking'}

                    </button>

                  )}

                </div>

              ))}

            </div>

          )

        )}
      </Load>

    </>
  )
}

// GARAGE WORKSHOP QUEUE

function Queue() {
  const s = useData('/api/garage/records/', 5000)

  const [editing, setEditing] = useState(null)

  async function move(r, status, extra = {}) {
    await request(
      `/api/garage/records/${r.id}/status/`,
      'PATCH',
      {
        status,
        ...extra
      }
    )

    setEditing(null)

    s.retry()
  }

  return (
    <>

      <Heading
        title="Workshop queue"
        desc="Manage every job from booking to collection."
      />

      <Load state={s}>
        {d => (
          <div className="queue">

            {[
              'booked',
              'in_service',
              'ready',
              'collected',
              'cancelled'
            ].map(k => (
              <section key={k}>

                <h3>
                  {k.replace('_', ' ')} ·{' '}
                  {d.filter(r => r.status === k).length}
                </h3>

                {d
                  .filter(r => r.status === k)
                  .map(r => (
                    <article
                      className="card panel"
                      key={r.id}
                    >

                      <h3>{r.job_name}</h3>

                      <p>{r.registration}</p>

                      <p>{r.scheduled_for}</p>

                      {k === 'in_service' ? (
                        editing === r.id ? (
                          <Form
                            fields={[
                              [
                                'odometer_at_service',
                                'Odometer',
                                'number'
                              ],
                              [
                                'final_cost',
                                'Final cost',
                                'number'
                              ]
                            ]}
                            submit={x =>
                              move(r, 'ready', x)
                            }
                          />
                        ) : (
                          <button
                            onClick={() =>
                              setEditing(r.id)
                            }
                          >
                            Mark ready
                          </button>
                        )
                      ) : (
                        ['booked', 'ready'].includes(k) && (
                          <button
                            onClick={() =>
                              move(
                                r,
                                k === 'booked'
                                  ? 'in_service'
                                  : 'collected'
                              ).catch(e => alert(e.message))
                            }
                          >
                            {k === 'booked'
                              ? 'Start service'
                              : 'Mark collected'}
                          </button>
                        )
                      )}

                    </article>
                  ))}

              </section>
            ))}

          </div>
        )}
      </Load>

    </>
  )
}


// GARAGE JOB MANAGEMENT

function GarageJobs() {
  const s = useData('/api/garage/jobs/')

  const cats = useData('/api/categories/')

  const [edit, setEdit] = useState(null)

  return (
    <>

      <Heading
        title="My job menu"
        desc="Publish and maintain your workshop services."
        action={
          <button onClick={() => setEdit({})}>
            Add job
          </button>
        }
      />

      {edit && (
        <Form
          key={edit.id || 'new'}
          initial={{
  ...edit,
  applicable_vehicle_types:
    edit.applicable_vehicle_types || [],
  applicable_fuels:
    edit.applicable_fuels || [],
  include_in_maintenance:
    String(edit.include_in_maintenance ?? true)
}}
          fields={[
            ['name', 'Name'],

[
  'applicable_vehicle_types',
  'Compatible vehicle types',
  'multiselect',
  [
    {value: 'car', label: 'Car'},
    {value: 'scooter', label: 'Scooter'},
    {value: 'motorcycle', label: 'Motorcycle'},
    {value: 'suv', label: 'SUV'},
    {value: 'van', label: 'Van'},
    {value: 'truck', label: 'Truck'},
    {value: 'other', label: 'Other'}
  ]
],

[
  'applicable_fuels',
  'Compatible fuel types',
  'multiselect',
  ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG']
],

[
  'include_in_maintenance',
  'Include in maintenance tracking',
  'select',
  [
    {value: 'true', label: 'Yes - Scheduled maintenance'},
    {value: 'false', label: 'No - On-demand service'}
  ]
],
            ['workshop_name', 'Workshop'],
            [
              'category',
              'Category',
              'select',
              cats.data || []
            ],
            ['standard_cost', 'Price', 'number'],
            [
              'interval_km',
              'Mileage interval (optional)',
              'optional'
            ],
            [
              'interval_months',
              'Month interval (optional)',
              'optional'
            ],
            ['rating', 'Rating', 'text'],
            [
              'imageUrl',
              'Image URL (optional)',
              'optional'
            ],
            [
              'is_authorised_only',
              'Authorised only',
              'select',
              ['true', 'false']
            ]
          ]}
          submit={async x => {
            const body = {
              ...x,
              applicable_vehicle_types:
  x.applicable_vehicle_types || [],
applicable_fuels:
  x.applicable_fuels || [],
include_in_maintenance:
  String(x.include_in_maintenance) === 'true',
interval_km: x.interval_km || null,
              interval_months: x.interval_months || null,
              is_authorised_only:
                String(x.is_authorised_only) === 'true'
            }

            await request(
              edit.id
                ? `/api/jobs/${edit.id}/`
                : '/api/jobs/',
              edit.id ? 'PATCH' : 'POST',
              body
            )

            setEdit(null)

            s.retry()
          }}
        />
      )}

      <Load state={s}>
        {d => (
          <GarageJobFilters jobs={d}>
            {filteredJobs => (
              <div className="cards">

            {filteredJobs.map(j => (
              <div className="card panel" key={j.id}>

                <h3>{j.name}</h3><span className="gj-card-category">{j.category}</span>

                <p>{money(j.standard_cost)}</p>

                <p>
                  {j.booked_count} booked ·{' '}
                  {j.completed_count} completed
                </p>

                <div className="cardfoot">

                  <button
                    onClick={() =>
                      setEdit({
                        ...j,
                        imageUrl: j.image_url,
                        is_authorised_only:
                          String(j.is_authorised_only)
                      })
                    }
                  >
                    Edit
                  </button>

                  <button
                    className="ghost"
                    onClick={async () => {
                      if (confirm('Delete this job?')) {
                        try {
                          await request(
                            `/api/jobs/${j.id}/`,
                            'DELETE'
                          )

                          s.retry()

                        } catch (e) {
                          alert(e.message)
                        }
                      }
                    }}
                  >
                    Delete
                  </button>

                </div>

              </div>
            ))}

          </div>
        )}</GarageJobFilters>)}
      </Load>

    </>
  )
}


// GARAGE DASHBOARD

function Dashboard() {
  const s = useData('/api/garage/dashboard/', 10000)

  return (
    <>

      <Heading
        title="Garage dashboard"
        desc="Your workshop performance at a glance."
      />

      <Load state={s}>
        {d => (
          <>

            <div className="metrics">

              {Object.entries(d)
                .filter(([k, v]) => typeof v !== 'object')
                .map(([k, v]) => (
                  <div className="card panel" key={k}>

                    <small>
                      {k.replaceAll('_', ' ')}
                    </small>

                    <h2>
                      {k.includes('revenue') ? money(v) : v}
                      {k.includes('percent') ? '%' : ''}
                    </h2>

                  </div>
                ))}

            </div>

            <div className="card panel">

              <h2>Revenue · last 7 days</h2>

              <div className="chart">

                {d.daily_revenue.map(x => (
                  <div key={x.date}>

                    <small>{money(x.revenue)}</small>

                    <div
                      className="bar"
                      style={{
                        height: Math.max(
                          3,
                          Number(x.revenue) /
                            Math.max(
                              1,
                              ...d.daily_revenue.map(y =>
                                Number(y.revenue)
                              )
                            ) *
                            130
                        )
                      }}
                    />

                    <small>{x.date.slice(5)}</small>

                  </div>
                ))}

              </div>

            </div>

            <div className="cards">

              {[
                [
                  'Status breakdown',
                  Object.entries(d.status_breakdown).map(
                    ([name, count]) => ({
                      name,
                      count
                    })
                  )
                ],
                [
                  'Categories',
                  d.categories.map(x => ({
                    name: x.category,
                    count: x.count
                  }))
                ],
                [
                  'Top jobs',
                  d.top_jobs.map(x => ({
                    name: x.job_name,
                    count: x.count
                  }))
                ]
              ].map(([title, rows]) => (
                <div className="card panel" key={title}>

                  <h3>{title}</h3>

                  {rows.map(x => (
                    <p className="toolbar" key={x.name}>

                      <span>{x.name}</span>

                      <strong>{x.count}</strong>

                    </p>
                  ))}

                </div>
              ))}

            </div>

          </>
        )}
      </Load>

    </>
  )
}


// APPLICATION ENTRY POINT

createRoot(document.getElementById('root')).render(
  <ErrorBoundary><ToastProvider><ConfirmProvider><BrowserRouter>
    <ScrollToTop />
    <Shell />
  </BrowserRouter></ConfirmProvider></ToastProvider></ErrorBoundary>
)
