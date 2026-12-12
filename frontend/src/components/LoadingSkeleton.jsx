import React from 'react'
import './Feedback.css'

export default function LoadingSkeleton({
  count = 4,
  variant = 'dashboard'
}) {
  return (
    <div
      className="fc-skeleton-page"
      role="status"
      aria-label="Loading content"
      aria-busy="true"
    >
      <div aria-hidden="true">
        <div className="fc-skeleton-heading">
          <div className="fc-skeleton fc-sk-title" />
          <div className="fc-skeleton fc-sk-subtitle" />
        </div>

        <div className={`fc-skeleton-grid fc-sk-${variant}`}>
          {Array.from({length: count}, (_, index) => (
            <div
              className="fc-skeleton-card"
              key={index}
            >
              <div className="fc-skeleton fc-sk-icon" />
              <div className="fc-skeleton fc-sk-label" />
              <div className="fc-skeleton fc-sk-value" />
              <div className="fc-skeleton fc-sk-line" />
            </div>
          ))}
        </div>

        {variant === 'dashboard' && (
          <div className="fc-skeleton-card fc-sk-panel">
            <div className="fc-skeleton fc-sk-title" />

            {Array.from({length: 4}, (_, index) => (
              <div
                className="fc-skeleton fc-sk-row"
                key={index}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}