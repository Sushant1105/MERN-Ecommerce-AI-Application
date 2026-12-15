const mongoose = require('mongoose')

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    image: {
      type: String,        // stores the image URL
      default: 'https://via.placeholder.com/300',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['electronics', 'clothing', 'food', 'books', 'home', 'sports', 'beauty', 'toys', 'other'],
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    rating: {
      type: Number,
      default:0,
      min:0,
      max:5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    // Reference to the admin who created this product
    // mongoose.Schema.Types.ObjectId = MongoDB's unique ID type
    // ref: 'User' = this ID belongs to the User collection
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
)

const Product = mongoose.model('Product', productSchema)
module.exports = Product