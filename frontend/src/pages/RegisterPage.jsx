// src/pages/RegisterPage.jsx
import { useState }      from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth }       from '../context/AuthContext'
import { toast }         from 'react-toastify'
// toast = popup notification

const RegisterPage = () => {
  const { register, loading } = useAuth()
  const navigate = useNavigate()

  // Controlled form — React controls the input values
  // Every keystroke updates state, state drives the input value
  const [formData, setFormData] = useState({
    name: '', email: '', password: ''
  })

  // One handler for ALL inputs — reusable pattern
  const handleChange = (e) => {
    // e.target.name  = the 'name' attribute of the input
    // e.target.value = what the user typed
    setFormData(prev => ({
      ...prev,               // spread: keep all existing fields
      [e.target.name]: e.target.value
      // [computed key] = dynamically set key based on input name
      // If name='email', this sets formData.email = typed value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    // e.preventDefault() stops the browser's default form behavior
    // Default behavior = refresh the page (we never want that in React)

    const result = await register(formData.name, formData.email, formData.password)

    if (result.success) {
      toast.success('Account created! Welcome 🎉')
      navigate('/products') // redirect to products after signup
    } else {
      toast.error(result.message)
    }
  }

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h2 style={{ marginBottom: '24px', color: '#1e293b' }}>Create Account</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"           // ← matches handleChange's e.target.name
            placeholder="Full Name"
            value={formData.name} // ← controlled: state drives the value
            onChange={handleChange}
            style={inputStyle}
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            style={inputStyle}
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password (min 6 characters)"
            value={formData.password}
            onChange={handleChange}
            style={inputStyle}
            required
          />

          <button type="submit" disabled={loading} style={submitBtnStyle}>
            {loading ? 'Creating Account...' : 'Register'}
            {/* Ternary: if loading show one text, else the other */}
          </button>
        </form>

        <p style={{ marginTop: '16px', textAlign: 'center' }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  )
}

// Shared page styles
const pageStyle = {
  minHeight: '100vh',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  background: '#f1f5f9',
}
const cardStyle = {
  background: 'white',
  padding: '40px',
  borderRadius: '12px',
  boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
  width: '100%',
  maxWidth: '400px',
}
const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  marginBottom: '16px',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  fontSize: '14px',
  boxSizing: 'border-box',
}
const submitBtnStyle = {
  width: '100%',
  padding: '12px',
  background: '#3b82f6',
  color: 'white',
  border: 'none',
  borderRadius: '8px',
  fontSize: '16px',
  cursor: 'pointer',
}

export default RegisterPage