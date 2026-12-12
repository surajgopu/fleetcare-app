import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback
} from 'react'

import {
  FiCheckCircle,
  FiAlertCircle,
  FiAlertTriangle,
  FiInfo,
  FiX
} from 'react-icons/fi'

import './Feedback.css'

const ToastContext = createContext(null)

const icons = {
  success: FiCheckCircle,
  error: FiAlertCircle,
  warning: FiAlertTriangle,
  info: FiInfo
}

export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error(
      'useToast must be used inside ToastProvider'
    )
  }

  return context
}

export default function ToastProvider({children}) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)
  const timers = useRef(new Map())

  const dismiss = useCallback(id => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)

    setToasts(previous =>
      previous.filter(item => item.id !== id)
    )
  }, [])

  const notify = useCallback((
    type,
    title,
    message = ''
  ) => {
    const id = ++nextId.current

    setToasts(previous => [
      ...previous,
      {id, type, title, message}
    ])

    const timer = setTimeout(
      () => dismiss(id),
      type === 'error' ? 8000 : 5000
    )

    timers.current.set(id, timer)

    return id
  }, [dismiss])

  useEffect(() => {
    return () => {
      timers.current.forEach(timer =>
        clearTimeout(timer)
      )

      timers.current.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={notify}>
      {children}

      <div
        className="fc-toast-container"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map(toast => {
          const Icon = icons[toast.type] || FiInfo

          return (
            <div
              key={toast.id}
              className={`fc-toast fc-toast-${toast.type}`}
            >
              <Icon className="fc-toast-icon" />

              <div className="fc-toast-content">
                <strong>{toast.title}</strong>

                {toast.message && (
                  <p>{toast.message}</p>
                )}
              </div>

              <button
                type="button"
                className="fc-toast-close"
                aria-label="Dismiss notification"
                onClick={() => dismiss(toast.id)}
              >
                <FiX />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}