// controllers/orderController.js
const Order   = require('../models/Order')
const Cart    = require('../models/Cart')
const Product = require('../models/Product')
const { AppError } = require('../middleware/errorMiddleware')

// ── @route   POST /api/orders ─────────────────────────────────
// ── @access  Private
// Place an order — this is the most important function
// It does 4 things atomically (one after another, all must succeed)
const placeOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod } = req.body

    // ── Step 1: Validate shipping address ────────────────────
    if (!shippingAddress || !shippingAddress.street ||
        !shippingAddress.city || !shippingAddress.state ||
        !shippingAddress.pincode) {
      return next(new AppError('Please provide complete shipping address', 400))
    }

    // ── Step 2: Fetch user's cart ─────────────────────────────
    const cart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'name price stock image')

    if (!cart || cart.items.length === 0) {
      return next(new AppError('Your cart is empty', 400))
    }

    // ── Step 3: Validate stock for every item ─────────────────
    // We check ALL items before charging — never partial orders
    // This is called "all or nothing" — a basic transaction concept
    for (const item of cart.items) {
      const product = item.product

      // product could be null if it was deleted from DB
      if (!product) {
        return next(new AppError('One of the products no longer exists', 400))
      }

      if (product.stock < item.quantity) {
        return next(
          new AppError(
            `Not enough stock for "${product.name}". Available: ${product.stock}`,
            400
          )
        )
      }
    }


    const orderItems = cart.items.map(item => ({
      product:  item.product._id,
      name:     item.product.name,     // snapshot
      price:    item.price,            // price at time of adding to cart
      quantity: item.quantity,
      image:    item.product.image,    // snapshot
    }))

    // ── Step 5: Calculate total ───────────────────────────────
    const itemsTotal   = cart.totalPrice
    const shippingPrice = itemsTotal > 999 ? 0 : 99  // free shipping over ₹999
    const totalPrice    = itemsTotal + shippingPrice

    // ── Step 6: Create the order in DB ───────────────────────
    const order = await Order.create({
      user:            req.user._id,
      items:           orderItems,
      shippingAddress,
      paymentMethod:   paymentMethod || 'COD',
      totalPrice,
      shippingPrice,
    })

    // ── Step 7: Reduce stock for each product ─────────────────
    // bulkWrite does multiple DB operations in one network call
    // This is more efficient than calling Product.save() in a loop
    // Concept: always minimize DB round-trips in production
    const bulkOps = cart.items.map(item => ({
      updateOne: {
        filter: { _id: item.product._id },
        update: { $inc: { stock: -item.quantity } }
        // $inc: { stock: -2 } means "decrease stock by 2"
      }
    }))
    await Product.bulkWrite(bulkOps)

    // ── Step 8: Clear the cart ────────────────────────────────
    cart.items      = []
    cart.totalPrice = 0
    await cart.save()

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order,
    })

  } catch (error) {
    next(error)
  }
}

// ── @route   GET /api/orders/my ──────────────────────────────
// ── @access  Private
// Get all orders of the logged-in user
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order
      .find({ user: req.user._id })
      .sort('-createdAt') // newest first
      .populate('items.product', 'name image')

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    })

  } catch (error) {
    next(error)
  }
}

// ── @route   GET /api/orders/:id ─────────────────────────────
// ── @access  Private
// Get single order — user can only see their own
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order
      .findById(req.params.id)
      .populate('user', 'name email')
      .populate('items.product', 'name image')

    if (!order) {
      return next(new AppError('Order not found', 404))
    }

    // Security check: regular users can only see their own orders
    // toString() needed because one is ObjectId, other is string
    if (
      order.user._id.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('Not authorized to view this order', 403))
    }

    res.status(200).json({ success: true, order })

  } catch (error) {
    next(error)
  }
}

// ── @route   GET /api/orders ──────────────────────────────────
// ── @access  Private + Admin
// Get ALL orders — admin only
const getAllOrders = async (req, res, next) => {
  try {
    // Pagination for admin dashboard
    const page  = Number(req.query.page)  || 1
    const limit = Number(req.query.limit) || 20
    const skip  = (page - 1) * limit

    // Filter by status if provided
    const filter = {}
    if (req.query.status) {
      filter.orderStatus = req.query.status
    }

    const total  = await Order.countDocuments(filter)
    const orders = await Order
      .find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email')

    // Calculate total revenue — useful for admin dashboard
    const revenueResult = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalPrice' } } }
      // aggregate() is MongoDB's powerful data pipeline
      // $match  = filter documents (like .find())
      // $group  = group + calculate (like SQL GROUP BY)
      // $sum    = add up all totalPrice values
    ])

    const totalRevenue = revenueResult[0]?.totalRevenue || 0

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      totalRevenue,
      orders,
    })

  } catch (error) {
    next(error)
  }
}

// ── @route   PUT /api/orders/:id ─────────────────────────────
// ── @access  Private + Admin
// Update order status — e.g. processing → shipped → delivered
const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, paymentStatus } = req.body

    const order = await Order.findById(req.params.id)
    if (!order) return next(new AppError('Order not found', 404))

    // Prevent updating a cancelled order
    if (order.orderStatus === 'cancelled') {
      return next(new AppError('Cannot update a cancelled order', 400))
    }

    if (orderStatus)   order.orderStatus   = orderStatus
    if (paymentStatus) order.paymentStatus = paymentStatus

    await order.save()

    res.status(200).json({ success: true, order })

  } catch (error) {
    next(error)
  }
}

// ── @route   PUT /api/orders/:id/cancel ──────────────────────
// ── @access  Private
// Cancel an order — user can cancel their own if still processing
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)

    if (!order) return next(new AppError('Order not found', 404))

    // Only the owner or admin can cancel
    if (
      order.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('Not authorized to cancel this order', 403))
    }

    // Can only cancel if still processing
    if (order.orderStatus !== 'processing') {
      return next(
        new AppError(`Cannot cancel order that is already ${order.orderStatus}`, 400)
      )
    }

    order.orderStatus = 'cancelled'
    await order.save()

    // Restore stock for each item (give back what was reserved)
    const bulkOps = order.items.map(item => ({
      updateOne: {
        filter: { _id: item.product },
        update: { $inc: { stock: item.quantity } }
        // $inc with positive number = increase stock
      }
    }))
    await Product.bulkWrite(bulkOps)

    res.status(200).json({
      success: true,
      message: 'Order cancelled and stock restored',
      order,
    })

  } catch (error) {
    next(error)
  }
}

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
}