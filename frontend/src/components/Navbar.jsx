// src/components/Navbar.jsx
import { Link, useNavigate } from 'react-router-dom'
// Link = renders an <a> tag that doesn't reload the page
// useNavigate = hook that gives you a function to navigate programmatically

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const Navbar = () => {
  const { isLoggedIn, logout, isAdmin } = useAuth()
  const { cartCount } = useCart()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()           // clears token, user from state + localStorage
    navigate('/login') // redirect to login page
  }

  return (
    <nav style={{
      background: '#1e293b',  // dark blue
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px',
      position: 'sticky', // stays at top when you scroll
      top: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <Link to="/" style={{ color: '#60a5fa', fontWeight: 'bold', fontSize: '20px', textDecoration: 'none' }}>
        🛒 ShopMERN
      </Link>

      {/* Navigation Links */}
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        <Link to="/products" style={linkStyle}>Products</Link>

        {isLoggedIn ? (
          <>
            {/* Cart with item count badge */}
            <Link to="/cart" style={linkStyle}>
              Cart
              {cartCount > 0 && (
                <span style={{
                  background: '#ef4444',   // red
                  color: 'white',
                  borderRadius: '50%',
                  padding: '2px 6px',
                  fontSize: '11px',
                  marginLeft: '4px',
                }}>
                  {cartCount}
                </span>
              )}
            </Link>

            <Link to="/orders" style={linkStyle}>My Orders</Link>

            {/* Only show Admin link if user is admin */}
            {isAdmin && (
              <Link to="/admin" style={{ ...linkStyle, color: '#fbbf24' }}>
                Admin
              </Link>
            )}

            <button onClick={handleLogout} style={btnStyle}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login"    style={linkStyle}>Login</Link>
            <Link to="/register" style={linkStyle}>Register</Link>
          </>
        )}
      </div>
    </nav>
  )
}

// Styles as plain objects (inline CSS in React)
const linkStyle = {
  color: '#e2e8f0',
  textDecoration: 'none',
  fontSize: '14px',
}

const btnStyle = {
  background: '#ef4444',
  color: 'white',
  border: 'none',
  padding: '6px 14px',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '14px',
}

export default Navbar