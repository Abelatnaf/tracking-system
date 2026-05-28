import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal.jsx'
import { getPayments, savePayment, deletePayment, getRentals } from '../lib/notion.js'
import { activeHours, rentalAccruedValue, rentalPaymentsTotal, rentalOutstandingBalance } from '../lib/finance.js'
import { useToast } from '../context/ToastContext.jsx'

export default function Payments() {
  const [searchParams] = useSearchParams()
  const preselectedRentalId = searchParams.get('rental_id')
  const toast = useToast()

  const [rentals, setRentals] = useState([])
  const [selectedRentalId, setSelectedRentalId] = useState(preselectedRentalId || '')
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingPayments, setLoadingPayments] = useState(false)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ reference: '', amount: '', dateReceived: '', notes: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getRentals()
      .then(res => {
        setRentals(res.data || [])
        setLoading(false)
      })
      .catch(err => { console.error(err); setLoading(false) })
  }, [])

  useEffect(() => {
    const loadPayments = async () => {
      if (!selectedRentalId) {
        setPayments([])
        return
      }
      setLoadingPayments(true)
      try {
        const res = await getPayments(selectedRentalId)
        setPayments(res.data || [])
      } catch (error) {
        console.error(error)
      } finally {
        setLoadingPayments(false)
      }
    }
    loadPayments()
  }, [selectedRentalId])

  const selectedRental = rentals.find(r => r.id === selectedRentalId)

  const totalPaid = selectedRental ? rentalPaymentsTotal(selectedRental.id, payments) : 0
  const hoursElapsed = selectedRental ? activeHours(selectedRental.startDate) : 0
  const totalAccrued = selectedRental ? rentalAccruedValue(selectedRental) : 0
  const outstanding = selectedRental ? rentalOutstandingBalance(selectedRental, payments) : 0

  const openNew = () => {
    setForm({ reference: '', amount: '', dateReceived: new Date().toISOString().split('T')[0], notes: '' })
    setModal(true)
  }

  const openEdit = (p) => {
    setForm({ id: p.id, reference: p.reference, amount: p.amount, dateReceived: p.dateReceived, notes: p.notes })
    setModal(true)
  }

  const reloadPayments = async () => {
    try {
      const res = await getPayments(selectedRentalId)
      setPayments(res.data || [])
    } catch (err) {
      console.error(err)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await savePayment({ ...form, amount: Number(form.amount), rentalId: selectedRentalId })
      toast.success(form.id ? 'Payment updated' : 'Payment logged')
      setModal(false)
      await reloadPayments()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p) => {
    if (!confirm(`Delete payment "${p.reference}"? This action can be undone from Notion.`)) return
    try {
      await deletePayment(p.id)
      toast.success('Payment deleted')
      await reloadPayments()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Payments</h1>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Rental</label>
        <select
          value={selectedRentalId}
          onChange={e => setSelectedRentalId(e.target.value)}
          className="w-full max-w-md rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
        >
          <option value="">Choose a rental...</option>
          {rentals.map(r => (
            <option key={r.id} value={r.id}>
              {r.rentalId} — {r.machineName} ({r.clientName})
            </option>
          ))}
        </select>
      </div>

      {selectedRental && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Accrued</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">ETB {totalAccrued.toLocaleString('en', { minimumFractionDigits: 2 })}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{hoursElapsed} hrs x ETB {selectedRental.hourlyRate?.toLocaleString()}/hr</p>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Paid</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">ETB {totalPaid.toLocaleString('en', { minimumFractionDigits: 2 })}</p>
            </div>
            <div className={`rounded-xl p-4 border ${outstanding > 0 ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'}`}>
              <p className="text-sm text-gray-500 dark:text-gray-400">Outstanding</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">ETB {outstanding.toLocaleString('en', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Payment History</h2>
            <button onClick={openNew} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors">
              + Log Payment
            </button>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
            {loadingPayments ? (
              <div className="flex justify-center p-10">
                <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : payments.length === 0 ? (
              <p className="p-5 text-gray-500 dark:text-gray-400">No payments logged for this rental.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                      <th className="px-5 py-3 font-medium">Reference</th>
                      <th className="px-5 py-3 font-medium">Amount</th>
                      <th className="px-5 py-3 font-medium">Running Total</th>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-5 py-3 font-medium">Notes</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {payments.reduce((acc, p) => {
                      const runningTotal = (acc.length > 0 ? acc[acc.length - 1].runningTotal : 0) + (Number(p.amount) || 0)
                      acc.push({ ...p, runningTotal })
                      return acc
                    }, []).map(p => (
                      <tr key={p.id} className="text-gray-700 dark:text-gray-300">
                        <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{p.reference}</td>
                        <td className="px-5 py-3">ETB {p.amount?.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                        <td className="px-5 py-3 font-medium text-green-700 dark:text-green-400">ETB {p.runningTotal.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                        <td className="px-5 py-3">{p.dateReceived ? new Date(p.dateReceived).toLocaleDateString() : '-'}</td>
                        <td className="px-5 py-3">{p.notes}</td>
                        <td className="px-5 py-3">
                          <div className="flex gap-2">
                            <button onClick={() => openEdit(p)} className="text-amber-600 dark:text-amber-400 hover:underline text-sm font-medium">
                              Edit
                            </button>
                            <button onClick={() => handleDelete(p)} className="text-red-600 dark:text-red-400 hover:underline text-sm font-medium">
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {!selectedRental && !loading && (
        <p className="text-gray-500 dark:text-gray-400">Select a rental above to view and log payments.</p>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={form.id ? 'Edit Payment' : 'Log Payment'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Reference</label>
            <input
              required
              value={form.reference}
              onChange={e => setForm(f => ({ ...f, reference: e.target.value }))}
              placeholder="e.g. TXN-001"
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount (ETB)</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={form.amount}
              onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date Received</label>
            <input
              type="date"
              required
              value={form.dateReceived}
              onChange={e => setForm(f => ({ ...f, dateReceived: e.target.value }))}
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
              {saving ? 'Saving...' : form.id ? 'Update Payment' : 'Log Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
