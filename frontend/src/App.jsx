
import { Routes, Route } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Assistant from './pages/Assistant'
import Settings from './pages/Settings'
import ScanRecords from './pages/ScanRecords'

import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/AppLayout'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/home" element={<Home />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/settings" element={<Settings />} />
        <Route
          path="/scan-history"
          element={<ScanRecords mode="history" />}
        />
        <Route
          path="/reports"
          element={<ScanRecords mode="reports" />}
        />
      </Route>
    </Routes>
  )
}

export default App
