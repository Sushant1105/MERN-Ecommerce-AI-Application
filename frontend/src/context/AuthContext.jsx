// src/context/AuthContext.jsx

import { createContext, useContext, useState } from 'react'
import { loginUser, registerUser } from '../api/axios'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
//                           ^^^^^^^^^^^^  ← THIS was missing

  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('user')) || null
  )

  const [token, setToken] = useState(
    localStorage.getItem('token') || null
  )

  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const login = async (email, password) => {
    setLoading(true)
    setError(null)
    try {
      const response = await loginUser({ email, password })
      const { token, user } = response.data

      setToken(token)
      setUser(user)
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))

      return { success: true }
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed'
      setError(message)
      return { success: false, message }
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password) => {
    setLoading(true)
    setError(null)
    try {
      const response = await registerUser({ name, email, password })
      const { token, user } = response.data

      setToken(token)
      setUser(user)
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))

      return { success: true }
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed'
      setError(message)
      return { success: false, message }
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const value = {
    user,
    token,
    loading,
    error,
    login,
    register,
    logout,
    isLoggedIn: !!user,
    isAdmin: user?.role === 'admin',
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}