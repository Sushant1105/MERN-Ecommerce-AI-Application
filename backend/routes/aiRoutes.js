// routes/aiRoutes.js
const express = require('express')
const router = express.Router()

const { chat } = require('../controllers/aiController')
const { createRateLimiter } = require('../middleware/rateLimitMiddleware')

const aiChatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
})

router.post('/chat', aiChatLimiter, chat)

module.exports = router
