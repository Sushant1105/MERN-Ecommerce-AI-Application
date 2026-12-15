// src/App.jsx
// This is the root of your React app
// It sets up all the routes — which URL shows which page

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'

import Navbar       from './components/Navbar'
import PrivateRoute from './components/PrivateRoute'
import AiChatWidget from './components/AiChatWidget'

import LoginPage    from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ProductsPage from './pages/ProductsPage'
import CartPage     from './pages/CartPage'
import OrdersPage   from './pages/OrdersPage'

const App = () => {
  return (
    // BrowserRouter — enables React Router in the whole app
    <BrowserRouter>
      {/* AuthProvider — makes auth state available everywhere */}
      <AuthProvider>
        {/* CartProvider — makes cart state available everywhere */}
        <CartProvider>

          <Navbar />

          {/* Routes — only ONE route matches at a time */}
          <Routes>
            {/* Public routes — anyone can access */}
            <Route path="/"         element={<ProductsPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Private routes — must be logged in */}
            <Route path="/cart" element={
              <PrivateRoute>
                <CartPage />
              </PrivateRoute>
            } />
            <Route path="/orders" element={
              <PrivateRoute>
                <OrdersPage />
              </PrivateRoute>
            } />
          </Routes>

          <AiChatWidget />

          {/* ToastContainer — renders toast notifications */}
          {/* position, autoClose are configuration options */}
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
          />

        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App