

class AppError extends Error {
  constructor(message, statusCode) {
    super(message)          // call parent Error constructor with message
    this.statusCode = statusCode
    this.isOperational = true  // marks it as an expected, handled error

    // Captures where in the code this error was created
    // Useful for debugging stack traces
    Error.captureStackTrace(this, this.constructor)
  }
}


const errorHandler = (err, req, res, next) => {
  // Start with whatever statusCode the error has, or default 500
  let statusCode = err.statusCode || 500
  let message    = err.message    || 'Internal Server Error'
  if (err.name === 'CastError') {
    message    = `Resource not found with id: ${err.value}`
    statusCode = 404
  }

   if (err.name === 'ValidationError') {
    // Extract all validation messages into an array, then join
    message    = Object.values(err.errors).map(e => e.message).join(', ')
    statusCode = 400
  }


   if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0] // e.g. "email"
    message    = `${field} already exists. Please use a different value.`
    statusCode = 400
  }

  // JsonWebTokenError: invalid token format
  if (err.name === 'JsonWebTokenError') {
    message    = 'Invalid token. Please login again.'
    statusCode = 401
  }

  // TokenExpiredError: token has expired
  if (err.name === 'TokenExpiredError') {
    message    = 'Token expired. Please login again.'
    statusCode = 401
  }

  // Send the final error response
  res.status(statusCode).json({
    success: false,
    message,
    // Only show stack trace in development, never in production
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  })
}

module.exports = { AppError, errorHandler }