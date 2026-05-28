/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import Modal from '../components/Modal.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { getMachines, saveMachine, deleteMachine } from '../lib/notion.js'
import { useToast } from '../context/ToastContext.jsx'

const emptyMachine = { name: '', model: '', year: '', status: 'Available', lastServiceDate: '', notes: '' }

export default function Machines() {
  const toast = useToast()
  const [machines, setMachines] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(emptyMachine)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    getMachines()
      .then(res => setMachines(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const openNew = () => { setForm(emptyMachine); setModal(true) }
  const openEdit = (m) => {
    setForm({ id: m.id, name: m.name, model: m.model, year: m.year, status: m.status, lastServiceDate: m.lastServiceDate, notes: m.notes })
    setModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await saveMachine({ ...form, year: form.year ? Number(form.year) : undefined })
      toast.success(form.id ? 'Machine updated' : 'Machine added')
      setModal(false)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m) => {
    if (!confirm(`Delete machine "${m.name}"? This action can be undone from Notion.`)) return
    try {
      await deleteMachine(m.id)
      toast.success('Machine deleted')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Machines</h1>
        <button onClick={openNew} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors">
          + Add Machine
        </button>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        {loading ? (
          <div className="flex justify-center p-10">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : machines.length === 0 ? (
          <p className="p-5 text-gray-500 dark:text-gray-400">No machines yet. Add one to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Model</th>
                  <th className="px-5 py-3 font-medium">Year</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Last Service Date</th>
                  <th className="px-5 py-3 font-medium">Notes</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {machines.map(m => (
                  <tr key={m.id} className="text-gray-700 dark:text-gray-300">
                    <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{m.name}</td>
                    <td className="px-5 py-3">{m.model}</td>
                    <td className="px-5 py-3">{m.year}</td>
                    <td className="px-5 py-3"><StatusBadge status={m.status} /></td>
                    <td className="px-5 py-3">{m.lastServiceDate ? new Date(m.lastServiceDate).toLocaleDateString() : '—'}</td>
                    <td className="px-5 py-3 max-w-[200px] truncate">{m.notes}</td>
                    <td className="px-5 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(m)} className="text-amber-600 dark:text-amber-400 hover:underline text-sm font-medium">Edit</button>
                        <button onClick={() => handleDelete(m)} className="text-red-600 dark:text-red-400 hover:underline text-sm font-medium">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={form.id ? 'Edit Machine' : 'Add Machine'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Name" required value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} />
          <Field label="Model" value={form.model} onChange={v => setForm(f => ({ ...f, model: v }))} />
          <Field label="Year" type="number" value={form.year} onChange={v => setForm(f => ({ ...f, year: v }))} />
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white"
            >
              <option>Available</option>
              <option>Rented</option>
              <option>Under Maintenance</option>
            </select>
          </div>
          <Field label="Last Service Date" type="date" value={form.lastServiceDate} onChange={v => setForm(f => ({ ...f, lastServiceDate: v }))} />
          <Field label="Notes" value={form.notes} onChange={v => setForm(f => ({ ...f, notes: v }))} />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function Field({ label, required, type = 'text', value, onChange }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400"
      />
    </div>
  )
}
