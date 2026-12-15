const jwt  = require('jsonwebtoken')
const User = require('../models/User')

// ── Helper: Generate JWT Token ────────────────────────
// We call this function after signup and login
const generateToken = (userId) => {
  // jwt.sign() creates a token with:
  //   payload  = { id: userId } — data stored inside the token
  //   secret   = JWT_SECRET from .env — used to sign it
  //   options  = { expiresIn: '30d' } — token expires in 30 days
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  )
}

// ── @route   POST /api/auth/signup ────────────────────
// ── @access  Public (anyone can sign up)
const signup = async (req, res) => {
  try {
    // Destructure the fields from request body
    const { name, email, password } = req.body

    // 1. Validate — check all fields are present
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password',
      })
    }

    // 2. Check if email is already registered
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered',
      })
    }

    // 3. Create the user
    // The password gets automatically hashed by our pre-save hook
    const user = await User.create({ name, email, password })

    // 4. Generate a JWT token for the new user
    const token = generateToken(user._id)

    // 5. Send back user info + token
    // We don't send the password — even hashed
    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        _id:   user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    })

  } catch (error) {
    // Handle Mongoose validation errors nicely
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message)
      return res.status(400).json({ success: false, message: messages.join(', ') })
    }
    res.status(500).json({ success: false, message: 'Server error', error: error.message })
  }
}

// ── @route   POST /api/auth/login ─────────────────────
// ── @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body

    // 1. Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      })
    }

    // 2. Find user by email
    // We need '+password' because we used select:false in the schema
    // By default password is EXCLUDED from all queries
    // +password explicitly includes it for this one query
    const user = await User.findOne({ email }).select('+password')

    if (!user) {
      // Don't say "email not found" — that tells hackers which emails exist
      // Always say a generic message
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    // 3. Compare entered password with stored hash
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    // 4. Generate token and respond
    const token = generateToken(user._id)

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        _id:   user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    })

  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message })
  }
}

// ── @route   GET /api/auth/me ─────────────────────────
// ── @access  Private (requires token)
// Returns the currently logged-in user's profile
const getMe = async (req, res) => {
  try {
    // req.user is set by the 'protect' middleware
    // It already fetched the user from DB for us
    const user = await User.findById(req.user._id)

    res.status(200).json({
      success: true,
      user,
    })
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

module.exports = { signup, login, getMe }