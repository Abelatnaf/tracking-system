import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Machines from './pages/Machines.jsx'
import Clients from './pages/Clients.jsx'
import Rentals from './pages/Rentals.jsx'
import Payments from './pages/Payments.jsx'
import Outstanding from './pages/Outstanding.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/machines" element={<Machines />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/rentals" element={<Rentals />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/outstanding" element={<Outstanding />} />
      </Route>
    </Routes>
  )
}
