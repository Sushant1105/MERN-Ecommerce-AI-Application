// routes/orderRoutes.js
const express = require('express')
const router  = express.Router()

const {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
} = require('../controllers/orderController')

const { protect, adminOnly } = require('../middleware/authMiddleware')

router.use(protect)

router.post('/', placeOrder)        
router.get('/my', getMyOrders)        
router.get('/:id',getOrderById)      
router.put('/:id/cancel',cancelOrder)        

// Admin only
router.get('/', adminOnly,getAllOrders)      
router.put('/:id', adminOnly,updateOrderStatus)  

module.exports = router