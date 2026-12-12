import React from 'react'

const statusConfig = {
  excellent: {
    label: 'Excellent',
    color: '#15803d'
  },
  good: {
    label: 'Good',
    color: '#0f766e'
  },
  needs_attention: {
    label: 'Needs attention',
    color: '#b45309'
  },
  poor: {
    label: 'Poor',
    color: '#c2410c'
  },
  critical: {
    label: 'Critical',
    color: '#dc2626'
  },
  not_available: {
    label: 'Not available',
    color: '#64748b'
  }
}

export default function VehicleHealth({vehicle}) {
  const {
    health_score,
    health_status,
    total_services = 0,
    fine_count = 0,
    soon_count = 0,
    overdue_count = 0
  } = vehicle

  const available = Number.isFinite(health_score)

  const score = available
    ? Math.min(100, Math.max(0, health_score))
    : 0

  const config = available
    ? statusConfig[health_status] ||
      statusConfig.not_available
    : statusConfig.not_available

  const radius = 46
  const circumference = 2 * Math.PI * radius

  const categories = [
    {
      label: 'Up to date',
      count: fine_count,
      color: '#15803d'
    },
    {
      label: 'Due soon',
      count: soon_count,
      color: '#d97706'
    },
    {
      label: 'Overdue',
      count: overdue_count,
      color: '#dc2626'
    }
  ]

  return (
    <section className="vh-panel">

      <div className="vh-heading">
        <h3>Maintenance health</h3>
        <span>{total_services} scheduled services</span>
      </div>

      <div className="vh-body">

        <div
          className="vh-gauge"
          role="img"
          aria-label={
            available
              ? `Maintenance score ${score} percent, ${config.label}`
              : 'Maintenance score unavailable'
          }
        >
          <svg viewBox="0 0 120 120" aria-hidden="true">

            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="10"
            />

            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={config.color}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={
                circumference * (1 - score / 100)
              }
              transform="rotate(-90 60 60)"
              className="vh-progress"
            />

          </svg>

          <div className="vh-gauge-value">
            <strong>
              {available ? `${score}%` : 'N/A'}
            </strong>

            <span style={{color: config.color}}>
              {config.label}
            </span>
          </div>

        </div>

        <div className="vh-breakdown">

          {categories.map(category => (
            <div
              className="vh-stat"
              key={category.label}
            >
              <span
                className="vh-dot"
                style={{
                  background: category.color
                }}
              />

              <span>{category.label}</span>

              <strong>
                {category.count}
              </strong>
            </div>
          ))}

        </div>

      </div>

      <div
        className="vh-track"
        aria-hidden="true"
      >
        {categories.map(category => (
          <span
            key={category.label}
            style={{
              background: category.color,
              width: total_services
                ? `${category.count / total_services * 100}%`
                : '0%'
            }}
          />
        ))}
      </div>

      <p className="vh-note">
        Schedule-based maintenance score, not a
        mechanical safety assessment.
      </p>

    </section>
  )
}