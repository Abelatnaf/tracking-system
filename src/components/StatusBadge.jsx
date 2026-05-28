const styles = {
  Available: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  Rented: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400',
  'Under Maintenance': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  Active: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  Completed: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  )
}
