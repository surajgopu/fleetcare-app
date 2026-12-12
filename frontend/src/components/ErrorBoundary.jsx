import React from 'react'

import {
  FiAlertCircle,
  FiRefreshCw
} from 'react-icons/fi'

import './Feedback.css'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)

    this.state = {
      hasError: false
    }
  }

  static getDerivedStateFromError() {
    return {
      hasError: true
    }
  }

  componentDidCatch(error, info) {
    console.error(
      'FleetCare rendering error:',
      error,
      info
    )
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fc-error-page">
          <div className="fc-error-card">
            <div className="fc-error-icon">
              <FiAlertCircle />
            </div>

            <span>FLEETCARE</span>

            <h1>Something went wrong</h1>

            <p>
              We couldn't display this page correctly.
              Please reload the application and try again.
            </p>

            <button
              type="button"
              className="fc-feedback-primary"
              onClick={() => window.location.reload()}
            >
              <FiRefreshCw /> Reload application
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}