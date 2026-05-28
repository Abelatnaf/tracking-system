const BASE = '/api'

async function request(endpoint, options = {}) {
  const res = await fetch(`${BASE}/${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || 'Request failed')
  }
  return res.json()
}

export async function getMachines() {
  return request('machines')
}

export async function saveMachine(data) {
  return request('machines', { method: 'POST', body: JSON.stringify(data) })
}

export async function getClients() {
  return request('clients')
}

export async function saveClient(data) {
  return request('clients', { method: 'POST', body: JSON.stringify(data) })
}

export async function getRentals() {
  return request('rentals')
}

export async function saveRental(data) {
  return request('rentals', { method: 'POST', body: JSON.stringify(data) })
}

export async function completeRental(id, machineId) {
  return request('rentals', {
    method: 'POST',
    body: JSON.stringify({ id, machineId, action: 'complete' }),
  })
}

export async function getPayments(rentalId) {
  const query = rentalId ? `?rental_id=${rentalId}` : ''
  return request(`payments${query}`)
}

export async function savePayment(data) {
  return request('payments', { method: 'POST', body: JSON.stringify(data) })
}

export async function deleteMachine(id) {
  return request(`machines?id=${id}`, { method: 'DELETE' })
}

export async function deleteClient(id) {
  return request(`clients?id=${id}`, { method: 'DELETE' })
}

export async function deleteRental(id) {
  return request(`rentals?id=${id}`, { method: 'DELETE' })
}

export async function deletePayment(id) {
  return request(`payments?id=${id}`, { method: 'DELETE' })
}
