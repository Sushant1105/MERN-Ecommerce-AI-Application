// src/components/AiChatWidget.jsx
import { useState, useRef, useEffect } from 'react'
import { toast } from 'react-toastify'
import { sendAiChatMessage } from '../api/axios'
import { useCart } from '../context/CartContext'

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hi! I am the ShopMERN AI Shopping Assistant. Ask me for product recommendations by budget or category, or ask about shipping and orders.',
  products: [],
}

const QUICK_PROMPTS = [
  'Which laptop is good for programming?',
  'Suggest me a smartphone under ₹20,000',
  'What is your return policy?',
  'How much is shipping?',
]

const AiChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [addingId, setAddingId] = useState(null)

  const { addToCart } = useCart()
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, loading, isOpen])

  const handleClearChat = () => {
    setMessages([WELCOME_MESSAGE])
    setInput('')
  }

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim()
    if (!trimmed || loading) return

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      products: [],
    }

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    if (textToSend === undefined) {
      setInput('')
    }
    setLoading(true)

    try {
      const response = await sendAiChatMessage({
        message: trimmed,
        history: historyPayload,
      })

      const { reply, products = [], sources = [] } = response.data || {}
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: reply || 'Here is what I found for you.',
          products: Array.isArray(products) ? products : [],
          sources: Array.isArray(sources) ? sources : [],
        },
      ])
    } catch (err) {
      const errMsg =
        err.response?.data?.message ||
        (err.code === 'ECONNABORTED'
          ? 'Request timed out. Please try again.'
          : 'Unable to reach AI assistant right now. Please try again.')

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: errMsg,
          products: [],
          isError: true,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendMessage()
  }

  const handleAddToCart = async (product) => {
    if (!product?._id || product.stock <= 0) return
    setAddingId(product._id)
    const result = await addToCart(product._id, 1)
    setAddingId(null)

    if (result.success) {
      toast.success(`Added "${product.name}" to cart`)
    } else {
      toast.error(result.message || 'Please login to add items to cart')
    }
  }

  return (
    <>
      {isOpen && (
        <div
          role="dialog"
          aria-label="ShopMERN AI Shopping Assistant"
          style={panelStyle}
        >
          {/* Header */}
          <div style={headerStyle}>
            <div>
              <div style={{ fontWeight: 'bold', fontSize: '15px' }}>
                AI Shopping Assistant
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                Ask about products, budgets &amp; store policies
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handleClearChat}
                disabled={loading}
                style={headerBtnStyle}
                title="Clear chat"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                style={headerBtnStyle}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Messages */}
          <div style={messagesContainerStyle}>
            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                    marginBottom: '12px',
                  }}
                >
                  <div
                    style={{
                      ...bubbleBaseStyle,
                      background: isUser
                        ? '#3b82f6'
                        : msg.isError
                        ? '#fef2f2'
                        : '#ffffff',
                      color: isUser
                        ? '#ffffff'
                        : msg.isError
                        ? '#b91c1c'
                        : '#1e293b',
                      border: isUser
                        ? 'none'
                        : msg.isError
                        ? '1px solid #fecaca'
                        : '1px solid #e2e8f0',
                      borderBottomRightRadius: isUser ? '4px' : '14px',
                      borderBottomLeftRadius: isUser ? '14px' : '4px',
                    }}
                  >
                    {msg.content}
                  </div>

                  {/* Recommended Products */}
                  {!isUser && msg.products && msg.products.length > 0 && (
                    <div style={productListStyle}>
                      {msg.products.map((product) => {
                        const inStock = product.stock > 0
                        return (
                          <div key={product._id} style={productCardStyle}>
                            <img
                              src={product.image}
                              alt={product.name}
                              style={productImgStyle}
                              onError={(e) => {
                                e.target.src =
                                  'https://placehold.co/120x120/e2e8f0/475569?text=Product'
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={productNameStyle} title={product.name}>
                                {product.name}
                              </div>
                              <div style={productMetaRowStyle}>
                                <span style={{ fontWeight: 'bold', color: '#0f172a', fontSize: '13px' }}>
                                  ₹{Number(product.price).toLocaleString('en-IN')}
                                </span>
                                <span
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: '500',
                                    color: inStock ? '#16a34a' : '#dc2626',
                                  }}
                                >
                                  {inStock ? `${product.stock} in stock` : 'Out of Stock'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleAddToCart(product)}
                                disabled={!inStock || addingId === product._id}
                                style={{
                                  ...addBtnStyle,
                                  background: inStock ? '#2563eb' : '#94a3b8',
                                  cursor: inStock ? 'pointer' : 'not-allowed',
                                }}
                              >
                                {addingId === product._id
                                  ? 'Adding...'
                                  : inStock
                                  ? 'Add to Cart'
                                  : 'Unavailable'}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {/* Retrieved Sources */}
                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '4px',
                        marginTop: '6px',
                        maxWidth: '95%',
                      }}
                    >
                      {msg.sources.slice(0, 4).map((src, idx) => {
                        const label =
                          typeof src === 'string'
                            ? src
                            : `${src.sourceType === 'faq' ? 'FAQ' : 'Product'}: ${src.title}`
                        return (
                          <span
                            key={`${msg.id}-src-${idx}`}
                            style={{
                              fontSize: '10.5px',
                              color: '#475569',
                              background: '#e2e8f0',
                              borderRadius: '9999px',
                              padding: '2px 8px',
                            }}
                          >
                            {label}
                          </span>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Starter quick prompts when only welcome message is shown */}
            {messages.length === 1 && !loading && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    style={chipStyle}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Loading Indicator */}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
                <div
                  style={{
                    ...bubbleBaseStyle,
                    background: '#ffffff',
                    color: '#64748b',
                    border: '1px solid #e2e8f0',
                    fontStyle: 'italic',
                  }}
                >
                  Finding the best options for you...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} style={formStyle}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for products, budgets, categories..."
              maxLength={500}
              disabled={loading}
              style={inputStyle}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                ...sendBtnStyle,
                opacity: loading || !input.trim() ? 0.6 : 1,
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close AI Shopping Assistant' : 'Open AI Shopping Assistant'}
        style={fabStyle}
      >
        {isOpen ? '✕ Close' : '✨ AI Assistant'}
      </button>
    </>
  )
}

const fabStyle = {
  position: 'fixed',
  bottom: '20px',
  right: '20px',
  zIndex: 1000,
  background: '#1e293b',
  color: '#ffffff',
  border: 'none',
  borderRadius: '9999px',
  padding: '12px 18px',
  fontSize: '14px',
  fontWeight: 'bold',
  cursor: 'pointer',
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.25)',
}

const panelStyle = {
  position: 'fixed',
  bottom: '76px',
  right: '12px',
  zIndex: 1000,
  width: 'min(390px, calc(100vw - 24px))',
  height: 'min(560px, calc(100vh - 100px))',
  background: '#f8fafc',
  borderRadius: '16px',
  border: '1px solid #cbd5e1',
  boxShadow: '0 16px 40px rgba(15, 23, 42, 0.2)',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
}

const headerStyle = {
  background: '#1e293b',
  color: '#ffffff',
  padding: '12px 16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

const headerBtnStyle = {
  background: 'rgba(255, 255, 255, 0.14)',
  color: '#ffffff',
  border: 'none',
  borderRadius: '6px',
  padding: '4px 10px',
  fontSize: '12px',
  cursor: 'pointer',
}

const messagesContainerStyle = {
  flex: 1,
  padding: '14px',
  overflowY: 'auto',
}

const bubbleBaseStyle = {
  maxWidth: '86%',
  padding: '10px 13px',
  borderRadius: '14px',
  fontSize: '13.5px',
  lineHeight: '1.45',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
}

const productListStyle = {
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  marginTop: '8px',
}

const productCardStyle = {
  display: 'flex',
  gap: '10px',
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  padding: '8px',
  alignItems: 'center',
}

const productImgStyle = {
  width: '60px',
  height: '60px',
  objectFit: 'cover',
  borderRadius: '8px',
  flexShrink: 0,
}

const productNameStyle = {
  fontSize: '13px',
  fontWeight: '600',
  color: '#1e293b',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  marginBottom: '4px',
}

const productMetaRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: '8px',
  marginBottom: '6px',
}

const addBtnStyle = {
  width: '100%',
  padding: '5px 8px',
  color: '#ffffff',
  border: 'none',
  borderRadius: '6px',
  fontSize: '12px',
  fontWeight: '500',
}

const chipStyle = {
  background: '#ffffff',
  color: '#334155',
  border: '1px solid #cbd5e1',
  borderRadius: '9999px',
  padding: '6px 10px',
  fontSize: '12px',
  cursor: 'pointer',
  textAlign: 'left',
}

const formStyle = {
  display: 'flex',
  gap: '8px',
  padding: '10px 12px',
  background: '#ffffff',
  borderTop: '1px solid #e2e8f0',
}

const inputStyle = {
  flex: 1,
  padding: '9px 12px',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  fontSize: '13.5px',
  outline: 'none',
  minWidth: 0,
}

const sendBtnStyle = {
  padding: '9px 14px',
  background: '#3b82f6',
  color: '#ffffff',
  border: 'none',
  borderRadius: '8px',
  fontSize: '13.5px',
  fontWeight: '600',
}

export default AiChatWidget
