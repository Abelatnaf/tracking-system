const HOUR_IN_MS = 60 * 60 * 1000

export function activeHours(startDate, endDate = new Date()) {
  if (!startDate) return 0
  const start = new Date(startDate)
  if (Number.isNaN(start.getTime())) return 0
  const end = endDate instanceof Date ? endDate : new Date(endDate)
  if (Number.isNaN(end.getTime())) return 0
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / HOUR_IN_MS))
}

export function rentalAccruedValue(rental, now = new Date()) {
  const hours = activeHours(rental?.startDate, now)
  const hourlyRate = Number(rental?.hourlyRate) || 0
  return hours * hourlyRate
}

export function rentalPaymentsTotal(rentalId, payments = []) {
  return payments
    .filter((payment) => payment.rentalId === rentalId)
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0)
}

export function rentalOutstandingBalance(rental, payments = [], now = new Date()) {
  const accrued = rentalAccruedValue(rental, now)
  const paid = rentalPaymentsTotal(rental?.id, payments)
  return accrued - paid
}

export function totalOutstandingBalance(rentals = [], payments = [], now = new Date()) {
  return rentals.reduce((sum, rental) => sum + rentalOutstandingBalance(rental, payments, now), 0)
}
