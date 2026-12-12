import React, {
  useEffect,
  useRef,
  useState
} from 'react'

import {
  FiAlertTriangle,
  FiX
} from 'react-icons/fi'

import './Feedback.css'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Go back',
  danger = false,
  onConfirm,
  onClose
}) {
  const dialogRef = useRef(null)
  const pendingRef = useRef(false)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current

    if (dialog && !dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  function close() {
    if (!pendingRef.current) {
      onClose()
    }
  }

  async function confirm() {
    if (pendingRef.current) return

    pendingRef.current = true

    setBusy(true)
    setError('')

    try {
      await onConfirm()

      onClose()
    } catch (e) {
      setError(
        e.message || 'Unable to complete this action.'
      )
    } finally {
      pendingRef.current = false
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="fc-confirm-dialog"
      aria-labelledby="fc-confirm-title"
      aria-describedby="fc-confirm-description"
      onCancel={event => {
        event.preventDefault()
        close()
      }}
    >
      <div className="fc-confirm-content">
        <div className="fc-confirm-top">
          <div
            className={
              danger
                ? 'fc-confirm-icon danger'
                : 'fc-confirm-icon'
            }
          >
            <FiAlertTriangle />
          </div>

          <button
            type="button"
            className="fc-toast-close"
            onClick={close}
            disabled={busy}
            aria-label="Close confirmation"
          >
            <FiX />
          </button>
        </div>

        <h2 id="fc-confirm-title">
          {title}
        </h2>

        <p id="fc-confirm-description">
          {message}
        </p>

        {error && (
          <div
            className="fc-confirm-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="fc-confirm-actions">
          <button
            type="button"
            className="fc-feedback-secondary"
            onClick={close}
            disabled={busy}
            autoFocus
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            className={
              danger
                ? 'fc-feedback-danger'
                : 'fc-feedback-primary'
            }
            disabled={busy}
            onClick={confirm}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}