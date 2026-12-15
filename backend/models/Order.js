const mongoose = require('mongoose')

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name:{ type: String, required: true }, 
  price:{ type: Number, required: true },
  quantity:{ type: Number, required: true },
  image:{ type: String },
})

const orderSchema = new mongoose.Schema(
  {
    user: {
      type:mongoose.Schema.Types.ObjectId,
      ref:'User',
      required: true,
    },
    items:[orderItemSchema],
    shippingAddress: {
      street:{ type: String, required: true },
      city:{ type: String, required: true },
      state:{ type: String, required: true },
      pincode:{ type: String, required: true },
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'online'],
      default: 'COD',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    orderStatus: {
      type: String,
      enum: ['processing', 'shipped', 'delivered', 'cancelled'],
      default: 'processing',
    },
    totalPrice:{ type: Number, required: true },
    shippingPrice:{ type: Number, default: 0 },
  },
  { timestamps: true }
)

const Order = mongoose.model('Order', orderSchema)
module.exports = Order