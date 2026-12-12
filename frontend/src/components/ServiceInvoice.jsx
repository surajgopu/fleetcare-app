import {useToast} from './ToastProvider'
import {useRef as useDownloadRef} from 'react'

import React, {useState} from 'react'
import {Link, useParams} from 'react-router'

import {
  FiActivity,
  FiFileText,
  FiDownload,
  FiPrinter,
  FiSearch,
  FiArrowRight,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowLeft
} from 'react-icons/fi'

import useData from '../hooks/useData'
import generateInvoice from '../utils/generateInvoice'

import './ServiceInvoice.css'

function money(value) {
  return Number(value).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR'
  })
}

function date(value) {
  if (!value) return 'Not recorded'

  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

function DownloadButton({invoice}) {
  const notify = useToast()
  const downloading = useDownloadRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function download() {
    if (downloading.current) return

    downloading.current = true

    setBusy(true)
    setError('')

    try {
      await generateInvoice(invoice)

      notify(
        'success',
        'Invoice generated',
        'Your PDF download has been initiated.'
      )

    } catch (e) {
      const message = e.message || 'PDF download failed.'

      setError(message)

      notify(
        'error',
        'Invoice download failed',
        message
      )

    } finally {
      downloading.current = false
      setBusy(false)
    }
  }

  return (
    <div className="iv-download">
      <button
        className="iv-primary"
        disabled={busy}
        onClick={download}
      >
        <FiDownload />

        {busy ? 'Generating PDF...' : 'Download PDF'}
      </button>

      {error && (
        <small className="iv-error">{error}</small>
      )}
    </div>
  )
}

function ErrorMessage({message, retry}) {
  return (
    <div className="iv-error-panel">
      <FiAlertCircle />

      <p>{message}</p>

      <button
        className="iv-secondary"
        onClick={retry}
      >
        Try again
      </button>
    </div>
  )
}

export function InvoiceList() {
  const result = useData('/api/invoices/', 10000)

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')

  const data = result.data
  const items = data?.results || []

  const query = search.trim().toLowerCase()

  const normalizedQuery = query.replace(/[\s-]+/g, '')

  const filtered = items.filter(item => {
    const searchable = [
      item.invoice_number,
      item.customer_name,
      item.workshop_name,
      item.vehicle_name,
      item.registration,
      item.job_name
    ].join(' ').toLowerCase()

    return (
      searchable.includes(query) ||
      item.registration.toLowerCase()
        .replace(/[\s-]+/g, '')
        .includes(normalizedQuery)
    )
  })

  filtered.sort((a, b) => {
    if (sort === 'high') {
      return Number(b.final_cost) -
        Number(a.final_cost)
    }

    if (sort === 'low') {
      return Number(a.final_cost) -
        Number(b.final_cost)
    }

    return (
      (b.collected_on || '').localeCompare(
        a.collected_on || ''
      ) || b.id - a.id
    )
  })

  return (
    <div className="iv-page">
      <div className="iv-heading">
        <div>
          <span className="iv-eyebrow">
            SERVICE DOCUMENTS
          </span>

          <h1>Service invoices</h1>

          <p>
            View and download invoices for
            completed vehicle services.
          </p>
        </div>

        <FiFileText className="iv-heading-icon" />
      </div>

      <div className="iv-metrics">
        <div className="iv-metric">
          <FiFileText />
          <span>Available invoices</span>
          <strong>{data?.count ?? '—'}</strong>
        </div>

        <div className="iv-metric">
          <FiCheckCircle />
          <span>Total service charges</span>

          <strong>
            {data
              ? money(data.total_service_charges)
              : '—'}
          </strong>
        </div>
      </div>

      <div className="iv-filters">
        <div className="iv-search">
          <FiSearch />

          <input
            aria-label="Search invoices"
            placeholder="Search invoice, vehicle or service"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Sort invoices"
          value={sort}
          onChange={e => setSort(e.target.value)}
        >
          <option value="recent">Most recent</option>
          <option value="high">Highest charge</option>
          <option value="low">Lowest charge</option>
        </select>
      </div>

      {result.error && (
        <ErrorMessage
          message={result.error}
          retry={result.retry}
        />
      )}

      {result.refreshError && (
        <p className="iv-error">
          {result.refreshError}
        </p>
      )}

      {!data && !result.error && (
        <div className="iv-empty">
          Loading invoices...
        </div>
      )}

      {data && filtered.length === 0 && (
        <div className="iv-empty">
          <FiFileText />

          <h3>No invoices found</h3>

          <p>
            {items.length === 0
              ? 'Invoices become available after vehicle collection.'
              : 'Try a different search.'}
          </p>
        </div>
      )}

      <div className="iv-list">
        {filtered.map(invoice => (
          <article
            className="iv-list-card"
            key={invoice.id}
          >
            <div className="iv-list-top">
              <span className="iv-document-icon">
                <FiFileText />
              </span>

              <div>
                <strong>
                  {invoice.invoice_number}
                </strong>

                <small>
                  {date(invoice.collected_on)}
                </small>
              </div>

              <span className="iv-status">
                Completed
              </span>
            </div>

            <h3>{invoice.job_name}</h3>

            <p>{invoice.vehicle_name}</p>

            <small>{invoice.registration}</small>

            <div className="iv-list-details">
              <div>
                <small>Customer</small>
                <strong>{invoice.customer_name}</strong>
              </div>

              <div>
                <small>Workshop</small>
                <strong>{invoice.workshop_name}</strong>
              </div>
            </div>

            <div className="iv-list-total">
              <small>Final service charge</small>

              <strong>
                {money(invoice.final_cost)}
              </strong>
            </div>

            <div className="iv-list-actions">
              <Link
                className="iv-secondary"
                to={`/invoices/${invoice.id}`}
              >
                View invoice <FiArrowRight />
              </Link>

              <DownloadButton invoice={invoice} />
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}


export default function ServiceInvoice() {
  const {id} = useParams()

  const result = useData(
    `/api/invoices/${id}/`
  )

  const invoice = result.data

  if (result.error) {
    return (
      <ErrorMessage
        message={result.error}
        retry={result.retry}
      />
    )
  }

  if (!invoice) {
    return (
      <div className="iv-empty">
        Loading invoice...
      </div>
    )
  }

  return (
    <div className="iv-page">
      <div className="iv-preview-actions">
        <Link
          className="iv-secondary"
          to="/invoices"
        >
          <FiArrowLeft /> All invoices
        </Link>

        <div className="iv-action-group">
          <button
            className="iv-secondary"
            onClick={() => window.print()}
          >
            <FiPrinter /> Print
          </button>

          <DownloadButton invoice={invoice} />
        </div>
      </div>

      <div className="iv-paper" id="fleetcare-invoice">
        <div className="iv-paper-top">
          <div>
            <div className="iv-brand">
              <FiActivity /> FleetCare
            </div>

            <p>
              Vehicle maintenance & service management
            </p>
          </div>

          <div className="iv-invoice-number">
            <h2>SERVICE INVOICE</h2>

            <strong>
              {invoice.invoice_number}
            </strong>

            <span className="iv-status">
              <FiCheckCircle /> Service completed
            </span>
          </div>
        </div>

        <div className="iv-paper-parties">
          <div>
            <span className="iv-eyebrow">
              BILLED TO
            </span>

            <h3>{invoice.customer_name}</h3>

            <p>{invoice.vehicle_name}</p>

            <p>{invoice.registration}</p>
          </div>

          <div>
            <span className="iv-eyebrow">
              SERVICE PROVIDER
            </span>

            <h3>{invoice.workshop_name}</h3>

            <p>Garage: {invoice.garage_name}</p>
          </div>
        </div>

        <div className="iv-paper-details">
          <div>
            <small>Service record</small>
            <strong>#{invoice.id}</strong>
          </div>

          <div>
            <small>Appointment date</small>

            <strong>
              {date(invoice.scheduled_for)}
            </strong>
          </div>

          <div>
            <small>Collection date</small>

            <strong>
              {date(invoice.collected_on)}
            </strong>
          </div>

          <div>
            <small>Service odometer</small>

            <strong>
              {invoice.odometer == null
                ? 'Not recorded'
                : `${invoice.odometer.toLocaleString('en-IN')} km`}
            </strong>
          </div>
        </div>

        <div className="iv-table-wrapper">
          <table className="iv-table">
            <thead>
              <tr>
                <th>Service description</th>
                <th>Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>
                  <strong>{invoice.job_name}</strong>

                  <small>
                    Completed vehicle maintenance
                  </small>
                </td>

                <td>
                  {money(invoice.final_cost)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="iv-paper-totals">
          <div>
            <span>Original quoted price</span>

            <strong>
              {money(invoice.quoted_cost)}
            </strong>
          </div>

          <div>
            <span>Price adjustment</span>

            <strong>
              {money(invoice.price_adjustment)}
            </strong>
          </div>

          <div className="iv-grand-total">
            <span>Final service charge</span>

            <strong>
              {money(invoice.final_cost)}
            </strong>
          </div>
        </div>

        <div className="iv-paper-footer">
          <FiCheckCircle />

          <h3>Thank you for choosing FleetCare.</h3>

          <p>
            Keeping your vehicles maintained,
            one service at a time.
          </p>

          <small>
            Computer-generated service statement.
            Not proof of payment or a GST tax invoice.
          </small>
        </div>
      </div>
    </div>
  )
}