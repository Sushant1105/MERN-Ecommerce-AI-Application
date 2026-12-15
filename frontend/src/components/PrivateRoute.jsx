// src/components/PrivateRoute.jsx
// Protects pages that require login
// If user is not logged in, redirect them to /login
// This mirrors our backend's 'protect' middleware — same concept, frontend side
import { Navigate } from 'react-router-dom'
import { useAuth }  from '../context/AuthContext'

const PrivateRoute = ({ children, adminOnly = false }) => {
  // adminOnly = false means just login required
  // adminOnly = true means must be admin

  const { isLoggedIn, isAdmin } = useAuth()

  if (!isLoggedIn) {
    // Not logged in → go to login
    return <Navigate to="/login" replace />
  }

  if (adminOnly && !isAdmin) {
    // Logged in but not admin → go home
    return <Navigate to="/" replace />
  }

  // All checks passed → show the page
  return children
}

export default PrivateRoute