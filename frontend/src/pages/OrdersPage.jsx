// src/pages/OrdersPage.jsx
import { useState, useEffect } from 'react'
import { getMyOrders, cancelOrder } from '../api/axios'
import { toast }   from 'react-toastify'
import Spinner     from '../components/Spinner'

const statusColors = {
  processing: '#f59e0b',  // amber
  shipped:    '#3b82f6',  // blue
  delivered:  '#22c55e',  // green
  cancelled:  '#ef4444',  // red
}

const OrdersPage = () => {
  const [orders, setOrders]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrders()
  }, []) // [] = run only once on mount

  const fetchOrders = async () => {
    try {
      const response = await getMyOrders()
      setOrders(response.data.orders)
    } catch (err) {
      toast.error('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (orderId) => {
    // window.confirm = browser's built-in confirmation dialog
    if (!window.confirm('Cancel this order?')) return

    try {
      await cancelOrder(orderId)
      toast.success('Order cancelled')
      fetchOrders() // refresh the list
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel order')
    }
  }

  if (loading) return <Spinner />

  if (!orders.length) {
    return <div style={{ textAlign: 'center', padding: '80px' }}><h2>No orders yet!</h2></div>
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
      <h1>My Orders</h1>

      {orders.map(order => (
        <div key={order._id} style={{
          border: '1px solid #e2e8f0', borderRadius: '12px',
          padding: '20px', marginBottom: '16px', background: 'white',
        }}>
          {/* Order Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Order ID: </span>
              <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>{order._id}</span>
            </div>
            <span style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '12px',
              fontWeight: 'bold', color: 'white',
              background: statusColors[order.orderStatus] || '#64748b',
            }}>
              {order.orderStatus.toUpperCase()}
            </span>
          </div>

          {/* Order Items */}
          {order.items.map(item => (
            <div key={item._id} style={{ display: 'flex', gap: '12px', marginBottom: '8px', alignItems: 'center' }}>
              <img src={item.image} alt={item.name}
                style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
              />
              <span style={{ flex: 1 }}>{item.name}</span>
              <span style={{ color: '#64748b' }}>x{item.quantity}</span>
              <span style={{ fontWeight: 'bold' }}>₹{item.price * item.quantity}</span>
            </div>
          ))}

          {/* Order Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
            <span style={{ fontWeight: 'bold' }}>Total: ₹{order.totalPrice?.toLocaleString()}</span>

            {order.orderStatus === 'processing' && (
              <button onClick={() => handleCancel(order._id)} style={{
                padding: '6px 14px', background: '#ef4444',
                color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer',
              }}>
                Cancel Order
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export default OrdersPage