const Product=require('../models/Product')
const { AppError }=require('../middleware/errorMiddleware')

const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, category, stock, image } = req.body

    const product = await Product.create({
      name,
      description,
      price,
      category,
      stock,
      image,
      createdBy: req.user._id,
    })

    res.status(201).json({ success: true, product })

  } catch (error) {
    next(error)
  }
}

const getProducts=async(req,res,next)=>{
    try{
        const queryObj={}
        if (req.query.category) {
          queryObj.category = req.query.category
    }
    if (req.query.minPrice || req.query.maxPrice) {
      queryObj.price = {}
      if (req.query.minPrice) queryObj.price.$gte = Number(req.query.minPrice)
      if (req.query.maxPrice) queryObj.price.$lte = Number(req.query.maxPrice)
    }
        if (req.query.search) {
      queryObj.name = {
        $regex: req.query.search,
        $options: 'i',
      }
    }

      let sortBy = '-createdAt' // default
    if (req.query.sort) {
      // User sends "price" or "-price" — Mongoose understands this directly
      sortBy = req.query.sort.replace(',', ' ') // allow "price,name" format
    }

    const page  = Number(req.query.page)  || 1   // default page 1
    const limit = Number(req.query.limit) || 10  // default 10 per page
    const skip  = (page - 1) * limit 

     
    const total = await Product.countDocuments(queryObj)

    const products = await Product
      .find(queryObj)          // filter
      .sort(sortBy)            // sort
      .skip(skip)              // pagination: skip previous pages
      .limit(limit)            // pagination: max items this page
      .populate('createdBy', 'name email')

       res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit), // total number of pages
      count: products.length,
      products,
    })

    } catch(error){
        next(error)
    }
}

const getProductById = async (req, res, next) => {
  try {
    const product = await Product
      .findById(req.params.id)
      .populate('createdBy', 'name email')

    // If no product found, throw our custom AppError
    // This goes to the central error handler automatically
    if (!product) {
      return next(new AppError('Product not found', 404))
    }

    res.status(200).json({ success: true, product })

  } catch (error) {
    next(error)
  }
}

const updateProduct = async (req, res, next) => {
  try {
    // findByIdAndUpdate — finds by ID and updates in one operation
    // { new: true }           → return the UPDATED document, not the old one
    // { runValidators: true } → run schema validators on the updated data
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )

    if (!product) {
      return next(new AppError('Product not found', 404))
    }

    res.status(200).json({ success: true, product })

  } catch (error) {
    next(error)
  }
}

const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)

    if (!product) {
      return next(new AppError('Product not found', 404))
    }

    // findByIdAndDelete removes the document from DB permanently
    await Product.findByIdAndDelete(req.params.id)

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    })

  } catch (error) {
    next(error)
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
}