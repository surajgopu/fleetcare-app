import React, {useState, useEffect, useRef} from 'react'

import {
  FiTrash2,
  FiX,
  FiShield,
  FiAlertCircle,
} from 'react-icons/fi'

import {ClipLoader} from 'react-spinners'

import {request} from '../api'

import VehicleIcon from './VehicleIcon'


export default function DeleteVehicleDialog({
  vehicle,
  onClose,
  onDeleted,
}) {

  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')

  const dialogRef = useRef(null)

  const cancelRef = useRef(null)

  const deletingRef = useRef(false)


  // Manage keyboard navigation and background scrolling.

  useEffect(() => {

    const previousFocus = document.activeElement

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    cancelRef.current?.focus()


    function handleKeyDown(event) {

      if (event.key === 'Escape') {

        if (!deletingRef.current) {
          onClose()
        }

        return
      }


      if (event.key === 'Tab') {

        const elements = dialogRef.current?.querySelectorAll(
          'button:not([disabled]), [tabindex="0"]'
        )

        if (!elements?.length) {

          event.preventDefault()

          dialogRef.current?.focus()

          return
        }

        const first = elements[0]

        const last = elements[elements.length - 1]


        if (
          event.shiftKey &&
          (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          )
        ) {

          event.preventDefault()

          last.focus()

        } else if (
          !event.shiftKey &&
          (
            document.activeElement === last ||
            !dialogRef.current.contains(document.activeElement)
          )
        ) {

          event.preventDefault()

          first.focus()
        }
      }
    }


    document.addEventListener(
      'keydown',
      handleKeyDown
    )


    return () => {

      document.body.style.overflow = previousOverflow

      document.removeEventListener(
        'keydown',
        handleKeyDown
      )

      previousFocus?.focus()
    }

  }, [onClose])


  // Delete the selected vehicle.

  async function handleDelete() {

    if (deletingRef.current) return

    deletingRef.current = true

    setBusy(true)

    setError('')

    dialogRef.current?.focus()

    try {

      await request(
        `/api/vehicles/${vehicle.id}/`,
        'DELETE'
      )

    } catch (e) {

      setError(
        e.message || 'Unable to delete this vehicle.'
      )

      deletingRef.current = false

      setBusy(false)

      return
    }

    deletingRef.current = false

    setBusy(false)

    onDeleted(vehicle.id)
  }


  // Prevent closing during an active deletion request.

  function handleClose() {

    if (!deletingRef.current) {

      onClose()
    }
  }


  return (

    <div
      className="delete-dialog-overlay"
      onClick={handleClose}
    >

      <section
        ref={dialogRef}
        className="delete-vehicle-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-vehicle-title"
        aria-describedby="delete-vehicle-description"
        aria-busy={busy}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >

        <button
          type="button"
          className="delete-dialog-close"
          onClick={handleClose}
          disabled={busy}
          aria-label="Close confirmation dialog"
        >

          <FiX size={22} />

        </button>


        <div className="delete-dialog-header">

          <div className="delete-dialog-icon">

            <FiTrash2 size={26} />

          </div>

          <div>

            <h2 id="delete-vehicle-title">

              Delete vehicle?

            </h2>

            <p>

              This action cannot be undone.

            </p>

          </div>

        </div>


        <div className="delete-vehicle-preview">

          <div className="delete-vehicle-preview-icon">

            <VehicleIcon
              type={vehicle.vehicle_type}
              size={38}
            />

          </div>


          <div className="delete-vehicle-preview-details">

            <h3>

              {vehicle.make} {vehicle.model}

            </h3>

            <span className="vehicle-registration">

              {vehicle.registration}

            </span>

            <p>

              {Number(
                vehicle.current_odometer
              ).toLocaleString('en-IN')} km
              {' · '}
              {vehicle.fuel}

            </p>

          </div>

        </div>


        <p
          id="delete-vehicle-description"
          className="delete-dialog-description"
        >

          Are you sure you want to remove this
          vehicle from your account?

        </p>


        <div className="delete-protection-note">

          <FiShield size={22} />

          <p>

            Vehicles with existing service records
            cannot be deleted. Your service history
            is protected.

          </p>

        </div>


        {error && (

          <div
            className="delete-dialog-error"
            role="alert"
          >

            <FiAlertCircle size={22} />

            <div>

              <strong>Unable to delete vehicle</strong>

              <p>{error}</p>

            </div>

          </div>

        )}


        <div className="delete-dialog-actions">

          <button
            ref={cancelRef}
            type="button"
            className="delete-cancel-button"
            onClick={handleClose}
            disabled={busy}
          >

            Cancel

          </button>


          <button
            type="button"
            className="delete-confirm-button"
            onClick={handleDelete}
            disabled={busy}
          >

            {busy ? (

              <>

                <ClipLoader
                  size={17}
                  color="#ffffff"
                />

                Deleting...

              </>

            ) : (

              <>

                <FiTrash2 size={17} />

                Delete Vehicle

              </>

            )}

          </button>

        </div>

      </section>

    </div>

  )
}