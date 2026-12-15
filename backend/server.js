require('dotenv').config()

const express=require('express')
const cors=require('cors')
const connectDB=require('./config/db')
const { errorHandler }=require('./middleware/errorMiddleware')
// const { AppError }     = require('./middleware/errorMiddleware')

const authRoutes    = require('./routes/authRoutes')
const productRoutes = require('./routes/productRoutes')
const cartRoutes    = require('./routes/cartRoutes')
const orderRoutes   = require('./routes/orderRoutes')
const aiRoutes      = require('./routes/aiRoutes')
const app=express()

connectDB();

app.use(cors())
app.use(express.json({ limit: '50kb' }))

app.use('/api/auth',authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/cart',   cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/ai',     aiRoutes)


app.get('/', (req, res) => {
  res.json({ message: '🛒 E-commerce API is running!' })
})



app.use((req, res, next) => {
  const { AppError } = require('./middleware/errorMiddleware')
  next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

app.use(errorHandler)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`)
})