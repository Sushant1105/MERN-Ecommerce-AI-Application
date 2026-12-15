const jwt  = require('jsonwebtoken')
const User = require('../models/User')
// 'protect' is a middleware function
// It runs BEFORE the actual route handler
const protect = async (req, res, next) => {
  let token

  // Tokens are sent in the request header like this:
  // Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
  // We check if that header exists and starts with "Bearer"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Split "Bearer <token>" and grab just the token part
      token = req.headers.authorization.split(' ')[1]

      // jwt.verify() checks:
      //   1. Was this token signed with our JWT_SECRET?
      //   2. Has it expired?
      // If both pass, it returns the decoded payload
      const decoded = jwt.verify(token, process.env.JWT_SECRET)

      // decoded.id = the user ID we stored when creating the token
      // Fetch the full user from DB (excluding password)
      req.user = await User.findById(decoded.id).select('-password')

      // .select('-password') means "return all fields EXCEPT password"

      next() // token is valid — let the request continue

    } catch (error) {
      // Token is invalid or expired
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed',
      })
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
    })
  }
}

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next() 
  } else {
    res.status(403).json({
      success: false,
      message: 'Access denied. Admins only.',
    })
  }
}

module.exports = { protect, adminOnly }