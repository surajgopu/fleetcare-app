import React from 'react'

import {
  Link,
  useLocation
} from 'react-router'

import {
  FiArrowLeft,
  FiChevronRight,
  FiHome
} from 'react-icons/fi'


function getBreadcrumbs(pathname) {
  const parts = pathname.split('/').filter(Boolean)

  const breadcrumbs = [
    {
      label: 'FleetCare',
      path: '/jobs'
    }
  ]

  // SERVICE CATALOGUE

  if (parts[0] === 'jobs') {
    breadcrumbs.push({
      label: 'Service catalogue',
      path: '/jobs'
    })

    if (parts[1]) {
      breadcrumbs.push({
        label: 'Service details',
        path: `/jobs/${parts[1]}`
      })
    }
  }

// VEHICLE MANAGEMENT

else if (parts[0] === 'vehicles') {
  breadcrumbs.push({
    label: 'My vehicles',
    path: '/vehicles'
  })

  if (parts[1] === 'new') {
    breadcrumbs.push({
      label: 'Add vehicle',
      path: '/vehicles/new'
    })
  }

  else if (parts[1]) {
    const vehicleId = parts[1]

    breadcrumbs.push({
      label: 'Maintenance',
      path: `/vehicles/${vehicleId}`
    })

    if (parts[2] === 'edit') {
      breadcrumbs.push({
        label: 'Edit vehicle',
        path: `/vehicles/${vehicleId}/edit`
      })
    }

    if (parts[2] === 'odometer') {
      breadcrumbs.push({
        label: 'Update odometer',
        path: `/vehicles/${vehicleId}/odometer`
      })
    }

    if (parts[2] === 'history') {
      breadcrumbs.push({
        label: 'Service history',
        path: `/vehicles/${vehicleId}/history`
      })
    }
  }
}

  // SERVICE BOOKING

  else if (parts[0] === 'records') {
    breadcrumbs.push({
      label: 'Book a service',
      path: '/records/new'
    })
  }

  // GARAGE MANAGEMENT

  else if (parts[0] === 'garage') {
    breadcrumbs.push({
      label: 'Dashboard',
      path: '/garage'
    })

    if (parts[1] === 'queue') {
      breadcrumbs.push({
        label: 'Workshop queue',
        path: '/garage/queue'
      })
    }

    if (parts[1] === 'customers') {
      breadcrumbs.push({
        label: 'Customers',
        path: '/garage/customers'
      })

      if (parts[2]) {
        breadcrumbs.push({
          label: 'Customer details',
          path: `/garage/customers/${parts[2]}`
        })
      }
    }

    if (parts[1] === 'jobs') {
      breadcrumbs.push({
        label: 'My job menu',
        path: '/garage/jobs'
      })
    }
  }

  // LOGIN

  else if (parts[0] === 'login') {
    breadcrumbs.push({
      label: 'Sign in',
      path: '/login'
    })
  }

  // REGISTRATION

  else if (parts[0] === 'register') {
    breadcrumbs.push({
      label: 'Create account',
      path: '/register'
    })
  }

  // OWNER DASHBOARD

  else if (parts[0] === 'owner') {
    breadcrumbs.push({
      label: 'Owner dashboard',
      path: '/owner'
    })

    if (parts[1] === 'reminders') {
      breadcrumbs.push({
        label: 'Maintenance reminders',
        path: '/owner/reminders'
      })
    }
  }

  else if (parts[0] === 'notifications') {
    breadcrumbs.push({
      label: 'Notifications',
      path: '/notifications'
    })
  }

  else if (parts[0] === 'invoices') {
    breadcrumbs.push({
      label: 'Service invoices',
      path: '/invoices'
    })

    if (parts[1]) {
      breadcrumbs.push({
        label: 'Invoice details',
        path: `/invoices/${parts[1]}`
      })
    }
  }

  // UNKNOWN PAGE

  else if (parts.length > 0) {
    breadcrumbs.push({
      label: 'Page not found',
      path: pathname
    })
  }

  return breadcrumbs
}


// BREADCRUMB COMPONENT

export function Breadcrumbs() {
  const {pathname} = useLocation()

  const breadcrumbs = getBreadcrumbs(pathname)

  return (
    <nav
      className="breadcrumbs"
      aria-label="Breadcrumb"
    >
      {breadcrumbs.map((item, index) => {
        const isLast = index === breadcrumbs.length - 1

        return (
          <React.Fragment key={index}>

            {index > 0 && (
              <FiChevronRight
                className="breadcrumb-separator"
                aria-hidden="true"
              />
            )}

            {isLast ? (
              <span
                className="breadcrumb-current"
                aria-current="page"
              >
                {item.label}
              </span>
            ) : (
              <Link
                className="breadcrumb-link"
                to={item.path}
              >
                {index === 0 && <FiHome />}

                {item.label}
              </Link>
            )}

          </React.Fragment>
        )
      })}
    </nav>
  )
}


// BACK BUTTON COMPONENT

export function BackButton() {
  const {pathname, search} = useLocation()

  const breadcrumbs = getBreadcrumbs(pathname)

  // Return to the relevant vehicle or service
  // when opening a booking from another page.

  if (pathname === '/records/new') {
    const params = new URLSearchParams(search)

    const vehicleId = params.get('vehicle')
    const jobId = params.get('job')

    if (vehicleId) {
      return (
        <Link
          className="page-back"
          to={`/vehicles/${vehicleId}`}
        >
          <FiArrowLeft />
          Back to maintenance
        </Link>
      )
    }

    if (jobId) {
      return (
        <Link
          className="page-back"
          to={`/jobs/${jobId}`}
        >
          <FiArrowLeft />
          Back to service details
        </Link>
      )
    }
  }

  // Hide the back button on main pages.

  if (breadcrumbs.length <= 2) {
    return null
  }

  const parent = breadcrumbs[breadcrumbs.length - 2]

  return (
    <Link
      className="page-back"
      to={parent.path}
    >
      <FiArrowLeft />

      Back to {parent.label.toLowerCase()}
    </Link>
  )
}


// COMPLETE PAGE NAVIGATION

export default function PageNavigation() {
  return (
    <div className="page-navigation">
      <Breadcrumbs />
      <BackButton />
    </div>
  )
}