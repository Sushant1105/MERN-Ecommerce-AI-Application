// src/pages/CartPage.jsx
import { useState }      from 'react'
import { useNavigate }   from 'react-router-dom'
import { useCart }       from '../context/CartContext'
import { placeOrder }    from '../api/axios'
import { toast }         from 'react-toastify'

const CartPage = () => {
  const { cart, removeFromCart, updateQuantity, clearCart } = useCart()
  const navigate = useNavigate()

  const [showCheckout, setShowCheckout] = useState(false)
  const [address, setAddress] = useState({
    street: '', city: '', state: '', pincode: ''
  })
  const [placing, setPlacing] = useState(false)

  const handleAddressChange = (e) => {
    setAddress(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handlePlaceOrder = async () => {
    // Validate address before calling API
    if (!address.street || !address.city || !address.state || !address.pincode) {
      toast.error('Please fill all address fields')
      return // stop execution early
    }

    setPlacing(true)
    try {
      const response = await placeOrder({
        shippingAddress: address,
        paymentMethod: 'COD',
      })
      toast.success('Order placed successfully! 🎉')
      navigate('/orders') // go to orders page
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order')
    } finally {
      setPlacing(false)
    }
  }

  // Empty cart state
  if (!cart?.items?.length) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 24px' }}>
        <h2>Your cart is empty 🛒</h2>
        <button onClick={() => navigate('/products')} style={btnStyle}>
          Browse Products
        </button>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
      <h1>Your Cart</h1>

      {/* Cart Items */}
      {cart.items.map(item => (
        <div key={item._id} style={{
          display: 'flex', alignItems: 'center', gap: '16px',
          border: '1px solid #e2e8f0', borderRadius: '12px',
          padding: '16px', marginBottom: '12px', background: 'white',
        }}>
          <img src={item.product?.image} alt={item.product?.name}
            style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }}
          />

          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 4px' }}>{item.product?.name}</h3>
            <p style={{ color: '#64748b', margin: 0 }}>₹{item.price} each</p>
          </div>

          {/* Quantity controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => updateQuantity(item.product?._id, item.quantity - 1)}
              disabled={item.quantity <= 1}
              style={qtyBtn}
            >−</button>
            <span style={{ minWidth: '24px', textAlign: 'center' }}>{item.quantity}</span>
            <button
              onClick={() => updateQuantity(item.product?._id, item.quantity + 1)}
              style={qtyBtn}
            >+</button>
          </div>

          <span style={{ fontWeight: 'bold', minWidth: '80px', textAlign: 'right' }}>
            ₹{(item.price * item.quantity).toLocaleString()}
          </span>

          <button
            onClick={() => removeFromCart(item.product?._id)}
            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '20px' }}
          >✕</button>
        </div>
      ))}

      {/* Total */}
      <div style={{ textAlign: 'right', fontSize: '20px', fontWeight: 'bold', margin: '16px 0' }}>
        Total: ₹{cart.totalPrice?.toLocaleString()}
      </div>

      {/* Checkout Form */}
      {!showCheckout ? (
        <button onClick={() => setShowCheckout(true)} style={btnStyle}>
          Proceed to Checkout
        </button>
      ) : (
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '24px', background: 'white' }}>
          <h3>Shipping Address</h3>
          {['street', 'city', 'state', 'pincode'].map(field => (
            <input
              key={field}
              name={field}
              placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
              // .charAt(0).toUpperCase() = capitalize first letter
              value={address[field]}
              onChange={handleAddressChange}
              style={{ ...inputStyle, marginBottom: '12px' }}
            />
          ))}
          <button onClick={handlePlaceOrder} disabled={placing} style={btnStyle}>
            {placing ? 'Placing Order...' : '✅ Place Order (Cash on Delivery)'}
          </button>
        </div>
      )}
    </div>
  )
}

const btnStyle   = { padding: '12px 24px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px' }
const qtyBtn     = { width: '32px', height: '32px', border: '1px solid #e2e8f0', borderRadius: '6px', cursor: 'pointer', background: 'white', fontSize: '16px' }
const inputStyle = { width: '100%', padding: '10px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }

export default CartPage