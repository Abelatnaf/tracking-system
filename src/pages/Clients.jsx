/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import Modal from '../components/Modal.jsx'
import { getClients, saveClient, deleteClient } from '../lib/notion.js'
import { useToast } from '../context/ToastContext.jsx'

const emptyClient = { companyName: '', contactPerson: '', phone: '', location: '', notes: '' }

export default function Clients() {
  const toast = useToast()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(emptyClient)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    getClients()
      .then(res => setClients(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const openNew = () => { setForm(emptyClient); setModal(true) }
  const openEdit = (c) => {
    setForm({ id: c.id, companyName: c.companyName, contactPerson: c.contactPerson, phone: c.phone, location: c.location, notes: c.notes })
    setModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await saveClient(form)
      toast.success(form.id ? 'Client updated' : 'Client added')
      setModal(false)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (c) => {
    if (!confirm(`Delete client "${c.companyName}"? This action can be undone from Notion.`)) return
    try {
      await deleteClient(c.id)
      toast.success('Client deleted')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Clients</h1>
        <button onClick={openNew} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors">
          + Add Client
        </button>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        {loading ? (
          <div className="flex justify-center p-10">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <p className="p-5 text-gray-500 dark:text-gray-400">No clients yet. Add one to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">Company Name</th>
                  <th className="px-5 py-3 font-medium">Contact Person</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Location</th>
                  <th className="px-5 py-3 font-medium">Notes</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {clients.map(c => (
                  <tr key={c.id} className="text-gray-700 dark:text-gray-300">
                    <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{c.companyName}</td>
                    <td className="px-5 py-3">{c.contactPerson}</td>
                    <td className="px-5 py-3">{c.phone}</td>
                    <td className="px-5 py-3">{c.location}</td>
                    <td className="px-5 py-3 max-w-[200px] truncate">{c.notes}</td>
                    <td className="px-5 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(c)} className="text-amber-600 dark:text-amber-400 hover:underline text-sm font-medium">
                          Edit
                        </button>
                        <button onClick={() => handleDelete(c)} className="text-red-600 dark:text-red-400 hover:underline text-sm font-medium">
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

      <Modal open={modal} onClose={() => setModal(false)} title={form.id ? 'Edit Client' : 'Add Client'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Company Name" required value={form.companyName} onChange={v => setForm(f => ({ ...f, companyName: v }))} />
          <Field label="Contact Person" value={form.contactPerson} onChange={v => setForm(f => ({ ...f, contactPerson: v }))} />
          <Field label="Phone Number" type="tel" value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} />
          <Field label="Location" value={form.location} onChange={v => setForm(f => ({ ...f, location: v }))} />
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
