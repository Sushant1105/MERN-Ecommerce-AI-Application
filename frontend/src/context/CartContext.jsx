// src/context/CartContext.jsx

import { createContext, useContext, useState, useEffect } from 'react'
import { getCart, addToCart, removeFromCart, updateCartItem, clearCart } from '../api/axios'
import { useAuth } from './AuthContext'

const CartContext = createContext()

export const CartProvider = ({ children }) => {
//                           ^^^^^^^^^^^^  ← make sure this is here

  const { isLoggedIn } = useAuth()

  const [cart, setCart]       = useState({ items: [], totalPrice: 0 })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isLoggedIn) {
      fetchCart()
    } else {
      setCart({ items: [], totalPrice: 0 })
    }
  }, [isLoggedIn])

  const fetchCart = async () => {
    try {
      const response = await getCart()
      setCart(response.data.cart)
    } catch (err) {
      console.error('Failed to fetch cart:', err)
    }
  }

  const handleAddToCart = async (productId, quantity = 1) => {
    setLoading(true)
    try {
      const response = await addToCart({ productId, quantity })
      setCart(response.data.cart)
      return { success: true }
    } catch (err) {
      return { success: false, message: err.response?.data?.message }
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveFromCart = async (productId) => {
    try {
      const response = await removeFromCart(productId)
      setCart(response.data.cart)
    } catch (err) {
      console.error(err)
    }
  }

  const handleUpdateQuantity = async (productId, quantity) => {
    try {
      const response = await updateCartItem(productId, { quantity })
      setCart(response.data.cart)
    } catch (err) {
      console.error(err)
    }
  }

  const handleClearCart = async () => {
    try {
      await clearCart()
      setCart({ items: [], totalPrice: 0 })
    } catch (err) {
      console.error(err)
    }
  }

  const cartCount = cart?.items?.reduce(
    (total, item) => total + item.quantity, 0
  ) || 0

  const value = {
    cart,
    cartCount,
    loading,
    fetchCart,
    addToCart:      handleAddToCart,
    removeFromCart: handleRemoveFromCart,
    updateQuantity: handleUpdateQuantity,
    clearCart:      handleClearCart,
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)