import { useState, useEffect } from 'react'
import SummaryCard from '../components/SummaryCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { getMachines, getRentals, getPayments } from '../lib/notion.js'
import { activeHours, totalOutstandingBalance } from '../lib/finance.js'

export default function Dashboard() {
  const [machines, setMachines] = useState([])
  const [rentals, setRentals] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getMachines(), getRentals(), getPayments()])
      .then(([m, r, p]) => {
        setMachines(m.data || [])
        setRentals(r.data || [])
        setPayments(p.data || [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const totalMachines = machines.length
  const rented = machines.filter(m => m.status === 'Rented').length
  const available = machines.filter(m => m.status === 'Available').length

  const activeRentals = rentals.filter(r => r.status === 'Active')

  const totalOutstanding = totalOutstandingBalance(activeRentals, payments)

  if (loading) return <LoadingState />

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <SummaryCard title="Total Machines" value={totalMachines} color="blue" />
        <SummaryCard title="Currently Rented" value={rented} color="amber" />
        <SummaryCard title="Available" value={available} color="green" />
        <SummaryCard
          title="Outstanding Balance"
          value={`ETB ${totalOutstanding.toLocaleString('en', { minimumFractionDigits: 2 })}`}
          color="red"
        />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="p-5 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Active Rentals</h2>
        </div>
        {activeRentals.length === 0 ? (
          <p className="p-5 text-gray-500 dark:text-gray-400">No active rentals.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">Machine</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Start Date</th>
                  <th className="px-5 py-3 font-medium">Hours Elapsed</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {activeRentals.map(rental => {
                  const hours = activeHours(rental.startDate)
                  return (
                    <tr key={rental.id} className="text-gray-700 dark:text-gray-300">
                      <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{rental.machineName}</td>
                      <td className="px-5 py-3">{rental.clientName}</td>
                      <td className="px-5 py-3">{new Date(rental.startDate).toLocaleDateString()}</td>
                      <td className="px-5 py-3">{hours} hr{hours !== 1 ? 's' : ''}</td>
                      <td className="px-5 py-3"><StatusBadge status={rental.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
