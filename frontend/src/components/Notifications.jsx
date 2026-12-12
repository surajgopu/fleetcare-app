import React, {useState} from 'react'
import {
  FiBell,
  FiCheck,
  FiChevronLeft,
  FiChevronRight
} from 'react-icons/fi'

import useData from '../hooks/useData'
import {request} from '../api'

import {
  NotificationIcon,
  notificationTime
} from './NotificationBell'

import './Notifications.css'

export default function Notifications() {
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const path = `/api/notifications/?page=${page}${
    filter === 'unread' ? '&unread=true' : ''
  }`

  const result = useData(path, 5000)
  const data = result.data

  async function markRead(id) {
    setBusy(true)
    setError('')

    try {
      await request(
        `/api/notifications/${id}/read/`,
        'PATCH'
      )

      result.retry()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function markAll() {
    setBusy(true)
    setError('')

    try {
      await request(
        '/api/notifications/read-all/',
        'POST'
      )

      setPage(1)
      result.retry()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function changeFilter(value) {
    setFilter(value)
    setPage(1)
  }

  return (
    <div className="nt-page">
      <div className="nt-page-heading">
        <div>
          <span className="nt-eyebrow">
            YOUR ACTIVITY
          </span>

          <h1>Notifications</h1>

          <p>
            Stay informed about your bookings and
            service updates.
          </p>
        </div>

        <button
          className="nt-primary"
          disabled={busy || !data?.unread_count}
          onClick={markAll}
        >
          <FiCheck /> Mark all as read
        </button>
      </div>

      <div className="nt-metrics">
        <div className="nt-metric">
          <FiBell />
          <span>Unread notifications</span>
          <strong>{data?.unread_count ?? '—'}</strong>
        </div>

        <div className="nt-metric">
          <FiCheck />
          <span>Matching notifications</span>
          <strong>{data?.count ?? '—'}</strong>
        </div>
      </div>

      <div className="nt-panel">
        <div className="nt-filters">
          <button
            className={filter === 'all' ? 'active' : ''}
            onClick={() => changeFilter('all')}
          >
            All notifications
          </button>

          <button
            className={filter === 'unread' ? 'active' : ''}
            onClick={() => changeFilter('unread')}
          >
            Unread
          </button>
        </div>

        {(error || result.error || result.refreshError) && (
          <p className="nt-error">
            {error || result.error || result.refreshError}
          </p>
        )}

        {!data && !result.error && (
          <p className="nt-empty">Loading notifications...</p>
        )}

        {data?.results.length === 0 && (
          <div className="nt-empty">
            <FiBell />
            <h3>No notifications</h3>
            <p>There are no matching notifications.</p>
          </div>
        )}

        {data?.results.map(item => (
          <div
            key={item.id}
            className={`nt-item ${
              item.is_read ? '' : 'nt-unread'
            }`}
          >
            <NotificationIcon
              type={item.notification_type}
            />

            <div className="nt-item-content">
              <strong>{item.title}</strong>
              <span>{item.message}</span>
              <small>
                {notificationTime(item.created_at)}
              </small>
            </div>

            {!item.is_read && (
              <button
                className="nt-read-button"
                disabled={busy}
                onClick={() => markRead(item.id)}
                title="Mark as read"
                aria-label="Mark as read"
              >
                <FiCheck />
              </button>
            )}
          </div>
        ))}

        <div className="nt-pagination">
          <button
            disabled={page === 1 || busy}
            onClick={() => setPage(p => p - 1)}
          >
            <FiChevronLeft /> Previous
          </button>

          <span>Page {page}</span>

          <button
            disabled={!data?.has_next || busy}
            onClick={() => setPage(p => p + 1)}
          >
            Next <FiChevronRight />
          </button>
        </div>
      </div>
    </div>
  )
}