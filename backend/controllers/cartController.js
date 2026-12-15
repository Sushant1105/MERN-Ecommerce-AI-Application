// controllers/cartController.js
const Cart    = require('../models/Cart')
const Product = require('../models/Product')
const { AppError } = require('../middleware/errorMiddleware')

// ── @route   GET /api/cart ────────────────────────────────────
// ── @access  Private
// Get the logged-in user's cart
const getCart = async (req, res, next) => {
  try {
    // Find cart belonging to this user
    // populate replaces product ObjectId with actual product data
    // so frontend gets full product details, not just an ID
    const cart = await Cart.findOne({ user: req.user._id })
      .populate('items.product', 'name price image stock')

    // If user has no cart yet, return empty cart
    if (!cart) {
      return res.status(200).json({
        success: true,
        cart: { items: [], totalPrice: 0 }
      })
    }

    res.status(200).json({ success: true, cart })

  } catch (error) {
    next(error)
  }
}

// ── @route   POST /api/cart ───────────────────────────────────
// ── @access  Private
// Add item to cart — or increase quantity if already exists
// Concept: "Upsert" pattern — update if exists, insert if not
const addToCart = async (req, res,next) => {
  try {
    const { productId, quantity = 1 } = req.body

    // ── Validate product exists and has enough stock ──────────
    const product = await Product.findById(productId)
    if (!product) {
      return next(new AppError('Product not found', 404))
    }
    if (product.stock < quantity) {
      return next(new AppError(`Only ${product.stock} items in stock`, 400))
    }

    // ── Find or create cart for this user ─────────────────────
    // findOne({ user }) — try to find existing cart
    let cart = await Cart.findOne({ user: req.user._id })

    if (!cart) {
      // User has no cart yet — create a fresh one
      cart = new Cart({
        user: req.user._id,
        items: [],
      })
    }

    // ── Check if product already in cart ─────────────────────
    // .some() returns true if at least one item matches
    // We use .toString() because MongoDB IDs are objects, not strings
    const existingItemIndex = cart.items.findIndex(
      item => item.product.toString() === productId
    )

    if (existingItemIndex > -1) {
      // Product already in cart — just increase quantity
      cart.items[existingItemIndex].quantity += quantity

      // Make sure updated quantity doesn't exceed stock
      if (cart.items[existingItemIndex].quantity > product.stock) {
        return next(new AppError(`Cannot add more. Only ${product.stock} in stock`, 400))
      }
    } else {
      // New product — push a new item to the cart
      // We store the price at time of adding
      // (price could change later, we want to honor the original price)
      cart.items.push({
        product: productId,
        quantity,
        price: product.price,
      })
    }

    // .save() triggers our pre-save hook which recalculates totalPrice
    await cart.save()

    // Populate before sending response
    await cart.populate('items.product', 'name price image stock')

    res.status(200).json({ success: true, cart })

  } catch (error) {
    next(error)
  }
}

// ── @route   PUT /api/cart/:productId ────────────────────────
// ── @access  Private
// Update quantity of a specific item in the cart
const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body
    const { productId } = req.params

    if (quantity < 1) {
      return next(new AppError('Quantity must be at least 1', 400))
    }

    const product = await Product.findById(productId)
    if (!product) return next(new AppError('Product not found', 404))

    if (quantity > product.stock) {
      return next(new AppError(`Only ${product.stock} items in stock`, 400))
    }

    const cart = await Cart.findOne({ user: req.user._id })
    if (!cart) return next(new AppError('Cart not found', 404))

    const itemIndex = cart.items.findIndex(
      item => item.product.toString() === productId
    )

    if (itemIndex === -1) {
      return next(new AppError('Item not found in cart', 404))
    }

    // Update the quantity directly
    cart.items[itemIndex].quantity = quantity

    await cart.save()
    await cart.populate('items.product', 'name price image stock')

    res.status(200).json({ success: true, cart })

  } catch (error) {
    next(error)
  }
}

// ── @route   DELETE /api/cart/:productId ─────────────────────
// ── @access  Private
// Remove a specific item from cart
const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params

    const cart = await Cart.findOne({ user: req.user._id })
    if (!cart) return next(new AppError('Cart not found', 404))

    // filter() keeps all items EXCEPT the one we want to remove
    const beforeLength = cart.items.length
    cart.items = cart.items.filter(
      item => item.product.toString() !== productId
    )

    if (cart.items.length === beforeLength) {
      return next(new AppError('Item not found in cart', 404))
    }

    await cart.save()
    await cart.populate('items.product', 'name price image stock')

    res.status(200).json({ success: true, cart })

  } catch (error) {
    next(error)
  }
}

// ── @route   DELETE /api/cart ─────────────────────────────────
// ── @access  Private
// Clear the entire cart
const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id })
    if (!cart) return next(new AppError('Cart not found', 404))

    cart.items     = []
    cart.totalPrice = 0
    await cart.save()

    res.status(200).json({ success: true, message: 'Cart cleared', cart })

  } catch (error) {
    next(error)
  }
}

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart }