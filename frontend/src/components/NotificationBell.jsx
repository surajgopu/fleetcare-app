import React, {useState, useEffect, useRef} from 'react'
import {Link, useLocation} from 'react-router'
import {
  FiBell,
  FiCheckCircle,
  FiCalendar,
  FiTool,
  FiXCircle,
  FiCheck,
  FiX
} from 'react-icons/fi'

import useData from '../hooks/useData'
import {request} from '../api'
import './Notifications.css'

export function NotificationIcon({type}) {
  const icons = {
    booking: FiCalendar,
    service_started: FiTool,
    service_ready: FiCheckCircle,
    service_completed: FiCheckCircle,
    booking_cancelled: FiXCircle
  }

  const Icon = icons[type] || FiBell

  return (
    <span className={`nt-icon nt-${type}`}>
      <Icon />
    </span>
  )
}

export function notificationTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const container = useRef(null)
  const location = useLocation()

  const notifications = useData(
    '/api/notifications/',
    5000
  )

  const data = notifications.data
  const count = data?.unread_count || 0
  const items = data?.results || []

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    function outside(event) {
      if (!container.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    function keyboard(event) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', keyboard)

    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('keydown', keyboard)
    }
  }, [])

  async function markRead(item) {
    if (item.is_read || busy) return

    setBusy(true)
    setError('')

    try {
      await request(
        `/api/notifications/${item.id}/read/`,
        'PATCH'
      )

      notifications.retry()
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

      notifications.retry()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="nt-bell-container" ref={container}>
      <button
        type="button"
        className="nt-bell-button"
        aria-label={`Notifications, ${count} unread`}
        aria-expanded={open}
        onClick={() => setOpen(previous => !previous)}
      >
        <FiBell />

        {count > 0 && (
          <span className="nt-badge">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="nt-dropdown">
          <div className="nt-dropdown-header">
            <div>
              <h3>Notifications</h3>
              <small>{count} unread notifications</small>
            </div>

            <button
              type="button"
              className="nt-close"
              aria-label="Close notifications"
              onClick={() => setOpen(false)}
            >
              <FiX />
            </button>
          </div>

          <div className="nt-toolbar">
            <button
              type="button"
              disabled={busy || count === 0}
              onClick={markAll}
            >
              <FiCheck /> Mark all as read
            </button>
          </div>

          {(error || notifications.error ||
            notifications.refreshError) && (
            <p className="nt-error">
              {error || notifications.error ||
                notifications.refreshError}
            </p>
          )}

          <div className="nt-dropdown-list">
            {!data && !notifications.error && (
              <p className="nt-empty">Loading notifications...</p>
            )}

            {data && items.length === 0 && (
              <div className="nt-empty">
                <FiBell />
                <h4>You are all caught up!</h4>
                <p>New service updates will appear here.</p>
              </div>
            )}

            {items.slice(0, 5).map(item => (
              <button
                type="button"
                key={item.id}
                disabled={busy}
                className={`nt-item ${
                  item.is_read ? '' : 'nt-unread'
                }`}
                onClick={() => markRead(item)}
              >
                <NotificationIcon
                  type={item.notification_type}
                />

                <span className="nt-item-content">
                  <strong>{item.title}</strong>
                  <span>{item.message}</span>
                  <small>
                    {notificationTime(item.created_at)}
                  </small>
                </span>

                {!item.is_read && (
                  <span className="nt-dot" />
                )}
              </button>
            ))}
          </div>

          <Link
            className="nt-view-all"
            to="/notifications"
            onClick={() => setOpen(false)}
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  )
}