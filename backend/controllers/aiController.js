// controllers/aiController.js
const { chatWithAssistant } = require('../services/aiService')
const { AppError } = require('../middleware/errorMiddleware')

const MAX_MESSAGE_LENGTH = 500

// @route   POST /api/ai/chat
// @access  Public
const chat = async (req, res, next) => {
  try {
    const { message, history } = req.body || {}

    if (typeof message !== 'string' || message.trim().length === 0) {
      return next(new AppError('Please enter a message.', 400))
    }

    const trimmedMessage = message.trim()
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return next(
        new AppError(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`, 400)
      )
    }

    const result = await chatWithAssistant({
      message: trimmedMessage,
      history: Array.isArray(history) ? history : [],
    })

    return res.status(200).json({
      reply: result.reply,
      products: result.products,
      sources: result.sources,
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { chat }
