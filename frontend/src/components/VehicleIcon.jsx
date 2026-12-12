import React from 'react'

import {
  FaCar,
  FaMotorcycle,
  FaTruck,
  FaTruckPickup,
  FaShuttleVan,
  FaQuestionCircle
} from 'react-icons/fa'

import {MdTwoWheeler} from 'react-icons/md'

const vehicleTypes = {
  car: {
    label: 'Car',
    icon: FaCar
  },

  scooter: {
    label: 'Scooter',
    icon: MdTwoWheeler
  },

  motorcycle: {
    label: 'Motorcycle',
    icon: FaMotorcycle
  },

  suv: {
    label: 'SUV',
    icon: FaTruckPickup
  },

  van: {
    label: 'Van',
    icon: FaShuttleVan
  },

  truck: {
    label: 'Truck',
    icon: FaTruck
  },

  other: {
    label: 'Other',
    icon: FaQuestionCircle
  }
}

export function getVehicleTypeLabel(type) {
  return (vehicleTypes[type] || vehicleTypes.other).label
}

export default function VehicleIcon({
  type,
  size = 36,
  className = ''
}) {
  const vehicle = vehicleTypes[type] || vehicleTypes.other

  const Icon = vehicle.icon

  return (
    <Icon
      size={size}
      className={className}
      aria-hidden="true"
    />
  )
}