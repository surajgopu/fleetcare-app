export default async function generateInvoice(invoice) {
  const {jsPDF} = await import('jspdf')

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  })

  const money = value =>
    `INR ${Number(value).toFixed(2)}`

  const text = value =>
    String(value ?? 'Not recorded')

  let y = 20

  function section(title) {
    doc.setTextColor(15, 118, 110)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(title, 18, y)
    y += 8
  }

  function line(label, value) {
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)

    doc.text(label, 18, y)

    doc.setTextColor(23, 53, 61)
    doc.setFont('helvetica', 'bold')

    const lines = doc.splitTextToSize(
      text(value),
      112
    )

    doc.text(lines, 80, y)

    y += Math.max(8, lines.length * 5 + 3)
  }

  function divider() {
    doc.setDrawColor(220, 229, 231)
    doc.line(18, y, 192, y)
    y += 10
  }

  doc.setFillColor(15, 118, 110)
  doc.rect(0, 0, 210, 7, 'F')

  doc.setTextColor(15, 118, 110)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(28)
  doc.text('FleetCare', 18, y)

  doc.setFontSize(15)
  doc.setTextColor(23, 53, 61)

  doc.text(
    'SERVICE INVOICE',
    192,
    y,
    {align: 'right'}
  )

  y += 10

  doc.setFontSize(10)

  doc.text(
    invoice.invoice_number,
    192,
    y,
    {align: 'right'}
  )

  y += 10

  divider()

  section('CUSTOMER & WORKSHOP')

  line('Customer', invoice.customer_name)
  line('Workshop', invoice.workshop_name)
  line('Garage operator', invoice.garage_name)

  divider()

  section('VEHICLE DETAILS')

  line('Vehicle', invoice.vehicle_name)
  line('Registration', invoice.registration)

  line(
    'Service odometer',
    invoice.odometer == null
      ? 'Not recorded'
      : `${invoice.odometer.toLocaleString('en-IN')} km`
  )

  divider()

  section('SERVICE DETAILS')

  line('Service', invoice.job_name)
  line('Appointment date', invoice.scheduled_for)
  line('Collection date', invoice.collected_on)
  line('Service status', 'Completed')

  divider()

  section('CHARGE SUMMARY')

  line('Quoted price', money(invoice.quoted_cost))

  line(
    'Price adjustment',
    money(invoice.price_adjustment)
  )

  if (y + 40 > 280) {
    doc.addPage()
    y = 20
  }

  doc.setFillColor(235, 248, 245)

  doc.roundedRect(
    18,
    y,
    174,
    22,
    3,
    3,
    'F'
  )

  doc.setTextColor(15, 118, 110)
  doc.setFontSize(11)

  doc.text(
    'FINAL SERVICE CHARGE',
    24,
    y + 13
  )

  doc.setFontSize(16)

  doc.text(
    money(invoice.final_cost),
    186,
    y + 13,
    {align: 'right'}
  )

  y += 32

  doc.setFontSize(10)

  doc.text(
    'Thank you for choosing FleetCare.',
    105,
    y,
    {align: 'center'}
  )

  doc.setTextColor(100, 116, 139)
  doc.setFontSize(8)

  doc.text(
    'Computer-generated service statement. Not proof of payment.',
    105,
    y + 7,
    {align: 'center'}
  )

  doc.save(`${invoice.invoice_number}.pdf`)
}