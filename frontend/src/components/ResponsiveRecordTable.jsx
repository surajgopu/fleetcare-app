import React from 'react'
import {Link} from 'react-router'

import {
  FiTool,
  FiTruck,
  FiCalendar,
  FiActivity,
  FiFileText
} from 'react-icons/fi'

import './ResponsiveRecordTable.css'

const statusLabels = {
  booked: 'Booked',
  in_service: 'In service',
  ready: 'Ready for collection',
  collected: 'Collected',
  cancelled: 'Cancelled'
}

function money(value) {
  if (value == null) return '—'

  return Number(value).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR'
  })
}

function formatDate(value) {
  if (!value) return 'Not recorded'

  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

function Status({status}) {
  return (
    <span className={`rr-status rr-${status}`}>
      {statusLabels[status] || status}
    </span>
  )
}

function InvoiceLink({record}) {
  if (
    record.status !== 'collected' ||
    record.final_cost == null
  ) {
    return null
  }

  return (
    <Link
      className="rr-invoice"
      to={`/invoices/${record.id}`}
    >
      <FiFileText /> View invoice
    </Link>
  )
}

export default function ResponsiveRecordTable({
  rows = []
}) {
  if (!rows.length) {
    return (
      <div className="rr-empty">
        <FiTool size={34} />

        <h3>No service records yet</h3>

        <p>
          Your completed services will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="rr-container">
      <div className="rr-desktop">
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Vehicle</th>
              <th>Date</th>
              <th>Odometer</th>
              <th>Final cost</th>
              <th>Status</th>
              <th>Invoice</th>
            </tr>
          </thead>

          <tbody>
            {rows.map(record => (
              <tr key={record.id}>
                <td>
                  <strong>{record.job_name}</strong>
                  <small>{record.workshop_name}</small>
                </td>

                <td>{record.registration}</td>

                <td>
                  {formatDate(
                    record.collected_on ||
                    record.scheduled_for
                  )}
                </td>

                <td>
                  {record.odometer_at_service == null
                    ? '—'
                    : `${Number(
                        record.odometer_at_service
                      ).toLocaleString('en-IN')} km`}
                </td>

                <td>{money(record.final_cost)}</td>

                <td>
                  <Status status={record.status} />
                </td>

                <td>
                  <InvoiceLink record={record} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rr-mobile">
        {rows.map(record => (
          <article
            className="rr-card"
            key={record.id}
          >
            <div className="rr-card-top">
              <div className="rr-icon">
                <FiTool />
              </div>

              <div className="rr-card-title">
                <h3>{record.job_name}</h3>
                <p>{record.workshop_name}</p>
              </div>
            </div>

            <div className="rr-card-status">
              <Status status={record.status} />

              <small>Service #{record.id}</small>
            </div>

            <div className="rr-details">
              <div>
                <span>
                  <FiTruck /> Vehicle
                </span>

                <strong>
                  {record.registration}
                </strong>
              </div>

              <div>
                <span>
                  <FiCalendar /> Service date
                </span>

                <strong>
                  {formatDate(
                    record.collected_on ||
                    record.scheduled_for
                  )}
                </strong>
              </div>

              <div>
                <span>
                  <FiActivity /> Odometer
                </span>

                <strong>
                  {record.odometer_at_service == null
                    ? '—'
                    : `${Number(
                        record.odometer_at_service
                      ).toLocaleString('en-IN')} km`}
                </strong>
              </div>

              <div>
                <span>Final cost</span>

                <strong className="rr-price">
                  {money(record.final_cost)}
                </strong>
              </div>
            </div>

            <InvoiceLink record={record} />
          </article>
        ))}
      </div>
    </div>
  )
}