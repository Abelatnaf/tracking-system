/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/Modal.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { getRentals, saveRental, completeRental, deleteRental, getMachines, getClients } from '../lib/notion.js'
import { activeDays, rentalAccruedValue } from '../lib/finance.js'
import { useToast } from '../context/ToastContext.jsx'

const emptyRental = { rentalId: '', machineId: '', clientId: '', startDate: '', expectedEndDate: '', dailyRate: '', notes: '' }

export default function Rentals() {
  const navigate = useNavigate()
  const toast = useToast()
  const [rentals, setRentals] = useState([])
  const [machines, setMachines] = useState([])
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(emptyRental)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([getRentals(), getMachines(), getClients()])
      .then(([r, m, c]) => {
        setRentals(r.data || [])
        setMachines(m.data || [])
        setClients(c.data || [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const availableMachines = machines.filter(m => m.status === 'Available')

  const openNew = () => {
    setForm({
      ...emptyRental,
      startDate: new Date().toISOString().split('T')[0],
    })
    setModal(true)
  }

  const openEdit = (r) => {
    setForm({
      id: r.id,
      rentalId: r.rentalId,
      machineId: r.machineId,
      clientId: r.clientId,
      startDate: r.startDate,
      expectedEndDate: r.expectedEndDate,
      dailyRate: r.dailyRate,
      notes: r.notes,
    })
    setModal(true)
  }

  // When editing, show the current machine plus all available ones
  const machineOptions = form.id
    ? machines.filter(m => m.status === 'Available' || m.id === form.machineId)
    : availableMachines

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await saveRental({ ...form, dailyRate: Number(form.dailyRate) })
      toast.success(form.id ? 'Rental updated' : 'Rental created')
      setModal(false)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleComplete = async (rental) => {
    if (!confirm(`Complete rental ${rental.rentalId}? The machine will be set back to Available.`)) return
    try {
      await completeRental(rental.id, rental.machineId)
      toast.success('Rental completed')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleDelete = async (rental) => {
    if (!confirm(`Delete rental "${rental.rentalId}"? This action can be undone from Notion.`)) return
    try {
      await deleteRental(rental.id)
      toast.success('Rental deleted')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Rentals</h1>
        <button onClick={openNew} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors">
          + New Rental
        </button>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        {loading ? (
          <div className="flex justify-center p-10">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : rentals.length === 0 ? (
          <p className="p-5 text-gray-500 dark:text-gray-400">No rentals yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">Rental ID</th>
                  <th className="px-5 py-3 font-medium">Machine</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Start</th>
                  <th className="px-5 py-3 font-medium">Expected End</th>
                  <th className="px-5 py-3 font-medium">Daily Rate</th>
                  <th className="px-5 py-3 font-medium">Days</th>
                  <th className="px-5 py-3 font-medium">Accrued</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {rentals.map(r => {
                  const start = new Date(r.startDate)
                  const isActive = r.status === 'Active'
                  const days = isActive ? activeDays(r.startDate) : 0
                  const accrued = isActive ? rentalAccruedValue(r) : 0
                  return (
                    <tr key={r.id} className="text-gray-700 dark:text-gray-300">
                      <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{r.rentalId}</td>
                      <td className="px-5 py-3">{r.machineName}</td>
                      <td className="px-5 py-3">{r.clientName}</td>
                      <td className="px-5 py-3">{start.toLocaleDateString()}</td>
                      <td className="px-5 py-3">{r.expectedEndDate ? new Date(r.expectedEndDate).toLocaleDateString() : '-'}</td>
                      <td className="px-5 py-3">ETB {r.dailyRate?.toLocaleString()}</td>
                      <td className="px-5 py-3">{isActive ? days : '-'}</td>
                      <td className="px-5 py-3 font-medium">{isActive ? `ETB ${accrued.toLocaleString()}` : '-'}</td>
                      <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                      <td className="px-5 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(r)} className="text-amber-600 dark:text-amber-400 hover:underline text-sm font-medium">
                            Edit
                          </button>
                          {r.status === 'Active' && (
                            <button onClick={() => handleComplete(r)} className="text-green-600 dark:text-green-400 hover:underline text-sm font-medium">
                              Complete
                            </button>
                          )}
                          <button onClick={() => navigate(`/payments?rental_id=${r.id}`)} className="text-blue-600 dark:text-blue-400 hover:underline text-sm font-medium">
                            Payments
                          </button>
                          <button onClick={() => handleDelete(r)} className="text-red-600 dark:text-red-400 hover:underline text-sm font-medium">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={form.id ? 'Edit Rental' : 'New Rental'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rental ID</label>
            <input
              required
              value={form.rentalId}
              onChange={e => setForm(f => ({ ...f, rentalId: e.target.value }))}
              placeholder="e.g. R-001"
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Machine</label>
            <select
              required
              value={form.machineId}
              onChange={e => setForm(f => ({ ...f, machineId: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
            >
              <option value="">Select a machine</option>
              {machineOptions.map(m => (
                <option key={m.id} value={m.id}>{m.name} — {m.model}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client</label>
            <select
              required
              value={form.clientId}
              onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
            >
              <option value="">Select a client</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.companyName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expected End Date</label>
              <input
                type="date"
                value={form.expectedEndDate}
                onChange={e => setForm(f => ({ ...f, expectedEndDate: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Daily Rate (ETB)</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={form.dailyRate}
              onChange={e => setForm(f => ({ ...f, dailyRate: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <input
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
              {saving ? 'Saving...' : form.id ? 'Update Rental' : 'Create Rental'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
