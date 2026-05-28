import { useState, useEffect } from 'react'
import { getRentals, getPayments } from '../lib/notion.js'
import { rentalAccruedValue, rentalPaymentsTotal } from '../lib/finance.js'

export default function Outstanding() {
  const [rentals, setRentals] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getRentals(), getPayments()])
      .then(([r, p]) => {
        setRentals(r.data || [])
        setPayments(p.data || [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const activeRentals = rentals.filter(r => r.status === 'Active')

  const rows = activeRentals.map(rental => {
    const totalValue = rentalAccruedValue(rental)
    const totalPaid = rentalPaymentsTotal(rental.id, payments)
    const balanceDue = totalValue - totalPaid
    return { ...rental, totalValue, totalPaid, balanceDue }
  })

  const grandTotalValue = rows.reduce((s, r) => s + r.totalValue, 0)
  const grandTotalPaid = rows.reduce((s, r) => s + r.totalPaid, 0)
  const grandBalanceDue = rows.reduce((s, r) => s + r.balanceDue, 0)

  const fmt = (n) => `ETB ${n.toLocaleString('en', { minimumFractionDigits: 2 })}`

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Outstanding Balances</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Accrued</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{fmt(grandTotalValue)}</p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Paid</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{fmt(grandTotalPaid)}</p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Balance Due</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{fmt(grandBalanceDue)}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        {loading ? (
          <div className="flex justify-center p-10">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-5 text-gray-500 dark:text-gray-400">No active rentals with outstanding balances.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">Rental ID</th>
                  <th className="px-5 py-3 font-medium">Machine</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Total Value</th>
                  <th className="px-5 py-3 font-medium">Total Paid</th>
                  <th className="px-5 py-3 font-medium">Balance Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {rows.map(r => (
                  <tr key={r.id} className="text-gray-700 dark:text-gray-300">
                    <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{r.rentalId}</td>
                    <td className="px-5 py-3">{r.machineName}</td>
                    <td className="px-5 py-3">{r.clientName}</td>
                    <td className="px-5 py-3">{fmt(r.totalValue)}</td>
                    <td className="px-5 py-3 text-green-700 dark:text-green-400">{fmt(r.totalPaid)}</td>
                    <td className={`px-5 py-3 font-semibold ${r.balanceDue > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                      {fmt(r.balanceDue)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 font-semibold text-gray-900 dark:text-white">
                  <td className="px-5 py-3" colSpan={3}>Totals</td>
                  <td className="px-5 py-3">{fmt(grandTotalValue)}</td>
                  <td className="px-5 py-3 text-green-700 dark:text-green-400">{fmt(grandTotalPaid)}</td>
                  <td className={`px-5 py-3 ${grandBalanceDue > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                    {fmt(grandBalanceDue)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
