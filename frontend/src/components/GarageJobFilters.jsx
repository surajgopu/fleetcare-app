
import React, {useState} from 'react'

import {
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiTool,
  FiCalendar,
  FiDroplet
} from 'react-icons/fi'

import {isScheduledService} from '../utils/serviceCompatibility'

import './GarageJobFilters.css'

const DEFAULT_FILTERS = {
  search: '',
  category: '',
  vehicle: '',
  serviceType: '',
  sort: 'default'
}

const CLEANING_CATEGORIES = [
  'Vehicle Wash',
  'Exterior Cleaning',
  'Interior Cleaning'
]

const VEHICLE_TYPES = [
  ['car', 'Car'],
  ['scooter', 'Scooter'],
  ['motorcycle', 'Motorcycle'],
  ['suv', 'SUV'],
  ['van', 'Van'],
  ['truck', 'Truck'],
  ['other', 'Other']
]

export default function GarageJobFilters({
  jobs = [],
  children
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  const categories = [
    ...new Set(jobs.map(job => job.category))
  ].sort()

  const scheduledCount = jobs.filter(isScheduledService).length

  const cleaningCount = jobs.filter(job =>
    CLEANING_CATEGORIES.includes(job.category)
  ).length

  const search = filters.search.trim().toLowerCase()

  const filteredJobs = jobs.filter(job => {

    const matchesSearch =
      !search ||
      `${job.name} ${job.category} ${job.workshop_name}`
        .toLowerCase()
        .includes(search)

    const matchesCategory =
      !filters.category ||
      job.category === filters.category

    const types = job.applicable_vehicle_types || []

    const matchesVehicle =
      !filters.vehicle ||
      types.length === 0 ||
      types.includes(filters.vehicle)

    const matchesServiceType =
      !filters.serviceType ||
      (
        filters.serviceType === 'scheduled' &&
        isScheduledService(job)
      ) ||
      (
        filters.serviceType === 'on-demand' &&
        !isScheduledService(job)
      ) ||
      (
        filters.serviceType === 'cleaning' &&
        CLEANING_CATEGORIES.includes(job.category)
      )

    return (
      matchesSearch &&
      matchesCategory &&
      matchesVehicle &&
      matchesServiceType
    )
  })

  filteredJobs.sort((a, b) => {

    switch (filters.sort) {

      case 'name':
        return a.name.localeCompare(b.name)

      case 'price-low':
        return Number(a.standard_cost) -
          Number(b.standard_cost)

      case 'price-high':
        return Number(b.standard_cost) -
          Number(a.standard_cost)

      case 'popular':
        return (
          Number(b.booked_count || 0) +
          Number(b.completed_count || 0)
        ) - (
          Number(a.booked_count || 0) +
          Number(a.completed_count || 0)
        )

      case 'newest':
        return b.id - a.id

      default:
        return a.id - b.id
    }
  })

  function update(key, value) {
    setFilters(previous => ({
      ...previous,
      [key]: value
    }))
  }

  return (
    <>

      <div className="gj-metrics">

        <div className="panel gj-metric">
          <FiTool />
          <small>Total services</small>
          <strong>{jobs.length}</strong>
        </div>

        <div className="panel gj-metric">
          <FiCalendar />
          <small>Scheduled services</small>
          <strong>{scheduledCount}</strong>
        </div>

        <div className="panel gj-metric">
          <FiTool />
          <small>On-demand services</small>
          <strong>{jobs.length - scheduledCount}</strong>
        </div>

        <div className="panel gj-metric">
          <FiDroplet />
          <small>Cleaning services</small>
          <strong>{cleaningCount}</strong>
        </div>

      </div>

      <div className="panel gj-filters">

        <div className="gj-heading">

          <div>
            <h3><FiFilter /> Find your services</h3>
            <p>Search and manage your workshop catalogue.</p>
          </div>

          <button
            type="button"
            className="ghost"
            onClick={() => setFilters(DEFAULT_FILTERS)}
          >
            <FiRefreshCw /> Reset
          </button>

        </div>

        <label className="gj-search">
          <FiSearch />

          <input
            type="search"
            aria-label="Search services"
            placeholder="Search wash, oil, brakes, battery..."
            value={filters.search}
            onChange={e => update('search', e.target.value)}
          />
        </label>

        <div className="gj-filter-grid">

          <label>
            <span>Category</span>

            <select
              value={filters.category}
              onChange={e => update('category', e.target.value)}
            >
              <option value="">All categories</option>

              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Vehicle type</span>

            <select
              value={filters.vehicle}
              onChange={e => update('vehicle', e.target.value)}
            >
              <option value="">All vehicle types</option>

              {VEHICLE_TYPES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Service type</span>

            <select
              value={filters.serviceType}
              onChange={e => update('serviceType', e.target.value)}
            >
              <option value="">All services</option>
              <option value="scheduled">Scheduled maintenance</option>
              <option value="on-demand">On-demand services</option>
              <option value="cleaning">Washing and cleaning</option>
            </select>
          </label>

          <label>
            <span>Sort by</span>

            <select
              value={filters.sort}
              onChange={e => update('sort', e.target.value)}
            >
              <option value="default">Default order</option>
              <option value="newest">Newest first</option>
              <option value="name">Name A-Z</option>
              <option value="price-low">Price: Low to high</option>
              <option value="price-high">Price: High to low</option>
              <option value="popular">Most popular</option>
            </select>
          </label>

        </div>

        <div className="gj-result-count">
          Showing <strong>{filteredJobs.length}</strong> of{' '}
          <strong>{jobs.length}</strong> services
        </div>

      </div>

      {filteredJobs.length === 0 ? (
        <div className="panel gj-empty">
          <FiSearch size={32} />

          <h3>No matching services</h3>

          <p>Try a different search or reset your filters.</p>

          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
          >
            Clear filters
          </button>
        </div>
      ) : (
        children(filteredJobs)
      )}

    </>
  )
}
