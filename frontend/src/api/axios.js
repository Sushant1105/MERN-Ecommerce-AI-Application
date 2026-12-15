import axios from 'axios'
const API=axios.create({
    baseURL:'http://localhost:5000/api',
})
API.interceptors.request.use((config)=>{
    const token=localStorage.getItem('token')

    if(token){
        config.headers.Authorization=`Bearer ${token}`
    }
    return config
})

API.interceptors.response.use(
  (response) => response,
   (error) => {
    if (error.response?.status === 401) {
      // 401 = Unauthorized = token expired or invalid
      // Auto logout the user
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
      // Redirect to login page
    }

    return Promise.reject(error)
}
)


export const registerUser  = (data) => API.post('/auth/signup', data)
export const loginUser     = (data) => API.post('/auth/login',  data)
export const getMyProfile  = ()     => API.get('/auth/me')

// PRODUCTS
export const getProducts    = (params) => API.get('/products', { params })
// { params } = sends params as query string: ?category=electronics&page=2
export const getProductById = (id)     => API.get(`/products/${id}`)
export const createProduct  = (data)   => API.post('/products', data)
export const updateProduct  = (id, data) => API.put(`/products/${id}`, data)
export const deleteProduct  = (id)     => API.delete(`/products/${id}`)

// CART
export const getCart        = ()       => API.get('/cart')
export const addToCart      = (data)   => API.post('/cart', data)
export const updateCartItem = (productId, data) => API.put(`/cart/${productId}`, data)
export const removeFromCart = (productId) => API.delete(`/cart/${productId}`)
export const clearCart      = ()       => API.delete('/cart')

// ORDERS
export const placeOrder     = (data)   => API.post('/orders', data)
export const getMyOrders    = ()       => API.get('/orders/my')
export const getOrderById   = (id)     => API.get(`/orders/${id}`)
export const cancelOrder    = (id)     => API.put(`/orders/${id}/cancel`)

// ADMIN — ORDERS
export const getAllOrders       = (params) => API.get('/orders', { params })
export const updateOrderStatus = (id, data) => API.put(`/orders/${id}`, data)

// AI ASSISTANT
export const sendAiChatMessage = (data) =>
  API.post('/ai/chat', data, { timeout: 30000 })