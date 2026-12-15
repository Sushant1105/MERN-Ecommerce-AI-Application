// src/pages/ProductsPage.jsx

import { useState, useEffect } from 'react'
import { getProducts }         from '../api/axios'
import { useCart }             from '../context/CartContext'
import { toast }               from 'react-toastify'
import Spinner                 from '../components/Spinner'

// ─────────────────────────────────────────────────────────────
// ProductCard Component
// A separate small component used inside ProductsPage
// It receives 'product' and 'onAddToCart' as props from parent
// Props = data passed from parent component to child component
// ─────────────────────────────────────────────────────────────
const ProductCard = ({ product, onAddToCart }) => {
  return (
    <div style={{
      border:       '1px solid #e2e8f0',
      borderRadius: '12px',
      overflow:     'hidden',         // hides image corners sticking out
      background:   'white',
      boxShadow:    '0 2px 8px rgba(0,0,0,0.06)',
      display:      'flex',
      flexDirection:'column',         // stack children vertically
    }}>

      {/* Product Image */}
      <img
        src={product.image}
        alt={product.name}
        style={{
          width:      '100%',
          height:     '200px',
          objectFit:  'cover',   // fill box, crop if needed
        }}
        // If image fails to load, show a placeholder
        onError={(e) => {
          e.target.src = 'https://via.placeholder.com/300x200?text=No+Image'
        }}
      />

      {/* Product Details */}
      <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>

        {/* Product Name */}
        <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#1e293b' }}>
          {product.name}
        </h3>

        {/* Category Badge */}
        <span style={{
          display:      'inline-block',
          background:   '#f1f5f9',
          color:        '#64748b',
          fontSize:     '11px',
          padding:      '2px 8px',
          borderRadius: '20px',
          marginBottom: '8px',
          textTransform:'capitalize',  // "electronics" → "Electronics"
          width:        'fit-content',
        }}>
          {product.category}
        </span>

        {/* Description — sliced to 80 characters to keep cards uniform */}
        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 12px', flex: 1 }}>
          {product.description.length > 80
            ? product.description.slice(0, 80) + '...'
            : product.description
          }
          {/* Ternary: if description > 80 chars, cut it. Otherwise show full */}
        </p>

        {/* Price + Stock Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#1e293b' }}>
            ₹{product.price.toLocaleString('en-IN')}
            {/* toLocaleString('en-IN') formats 129999 → 1,29,999 (Indian format) */}
          </span>
          <span style={{
            fontSize: '12px',
            fontWeight: '500',
            color: product.stock > 0 ? '#22c55e' : '#ef4444',
            // Ternary: green if in stock, red if out of stock
          }}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
          </span>
        </div>

        {/* Add to Cart Button */}
        <button
          onClick={onAddToCart}
          disabled={product.stock === 0}
          style={{
            width:        '100%',
            padding:      '10px',
            background:   product.stock > 0 ? '#3b82f6' : '#94a3b8',
            // blue if available, gray if out of stock
            color:        'white',
            border:       'none',
            borderRadius: '8px',
            cursor:       product.stock > 0 ? 'pointer' : 'not-allowed',
            fontSize:     '14px',
            fontWeight:   '500',
          }}
        >
          {product.stock > 0 ? '🛒 Add to Cart' : 'Out of Stock'}
        </button>

      </div>
    </div>
  )
}


// ─────────────────────────────────────────────────────────────
// ProductsPage — Main Component
// This is the page component that renders the full products page
// ─────────────────────────────────────────────────────────────
const ProductsPage = () => {

  // ── State Variables ───────────────────────────────────────
  // Each useState holds one piece of data for this page
  const [products,   setProducts]   = useState([])
  // products = array of product objects fetched from backend
  // starts as empty array []

  const [loading,    setLoading]    = useState(true)
  // loading = true while waiting for API response
  // used to show spinner instead of empty grid

  const [search,     setSearch]     = useState('')
  // search = what user typed in the search box
  // starts as empty string

  const [category,   setCategory]   = useState('')
  // category = which category filter is selected
  // empty string '' means "All Categories"

  const [page,       setPage]       = useState(1)
  // page = current pagination page number
  // starts at 1

  const [totalPages, setTotalPages] = useState(1)
  // totalPages = how many pages exist total
  // calculated from backend: Math.ceil(total / limit)

  const [totalCount, setTotalCount] = useState(0)
  // totalCount = total number of matching products

  // ── Get addToCart function from CartContext ───────────────
  const { addToCart } = useCart()

  // ── useEffect — Fetch products when filters change ────────
  // useEffect(function, [dependencies])
  // The function runs AFTER render
  // Dependencies array: re-run whenever these values change
  // So: whenever page, search, or category changes → fetch again
  useEffect(() => {

    // Debounce: don't call API on every single keystroke
    // Wait 400ms after user stops changing values, THEN fetch
    // This prevents 10 API calls while typing "iphone"
    const timer = setTimeout(() => {
      fetchProducts()
    }, 400)

    // Cleanup function — runs before the next effect
    // If user types again within 400ms, cancel the previous timer
    // This is the "debounce" pattern used in every real app
    return () => clearTimeout(timer)

  }, [page, search, category])
  // Every time page, search, OR category changes → timer starts → fetch


  // ── fetchProducts — Calls the backend API ─────────────────
  const fetchProducts = async () => {
    setLoading(true)   // show spinner

    try {
      // Build params object dynamically
      // Only include a param if user actually set it
      const params = {
        page,        // always send current page
        limit: 8,    // always send limit (8 products per page)
      }

      if (search)   params.search   = search
      // only add search if user typed something

      if (category) params.category = category
      // only add category if user selected one

      // getProducts({ params }) sends as query string automatically:
      // GET /api/products?page=1&limit=8&search=iphone&category=electronics
      const response = await getProducts(params)

      // Update all state with fresh data from backend
      setProducts(response.data.products)
      setTotalPages(response.data.pages)
      setTotalCount(response.data.total)

    } catch (err) {
      toast.error('Failed to load products. Is the backend running?')
      console.error('Products fetch error:', err)
    } finally {
      setLoading(false)  // hide spinner whether success or error
    }
  }


  // ── handleAddToCart — Called when Add to Cart is clicked ──
  const handleAddToCart = async (productId) => {
    const result = await addToCart(productId, 1)
    // addToCart returns { success: true } or { success: false, message }

    if (result.success) {
      toast.success('Added to cart! 🛒')
    } else {
      // If not logged in, addToCart will fail
      // Show the error message from backend
      toast.error(result.message || 'Please login to add items to cart')
    }
  }


  // ── handleSearchChange — Updates search state ─────────────
  const handleSearchChange = (e) => {
    setSearch(e.target.value)   // update search text
    setPage(1)                  // reset to page 1 on new search
    // (if you're on page 3 and search for something new,
    //  you want to start from page 1 of the new results)
  }


  // ── handleCategoryChange ──────────────────────────────────
  const handleCategoryChange = (e) => {
    setCategory(e.target.value)
    setPage(1)                  // reset to page 1 on filter change
  }


  // ── JSX — What Gets Rendered on Screen ───────────────────
  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>

      {/* Page Title + Product Count */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ margin: 0, color: '#1e293b' }}>Products</h1>
        {totalCount > 0 && (
          <span style={{ color: '#64748b', fontSize: '14px' }}>
            {totalCount} products found
          </span>
        )}
      </div>

      {/* ── Search + Filter Bar ── */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>

        {/* Search Input */}
        <input
          type="text"
          placeholder="🔍 Search products..."
          value={search}
          onChange={handleSearchChange}
          style={{
            flex:         1,       // take up all remaining space
            padding:      '10px 14px',
            border:       '1px solid #e2e8f0',
            borderRadius: '8px',
            fontSize:     '14px',
            outline:      'none',
          }}
        />

        {/* Category Dropdown */}
        <select
          value={category}
          onChange={handleCategoryChange}
          style={{
            padding:      '10px 14px',
            border:       '1px solid #e2e8f0',
            borderRadius: '8px',
            fontSize:     '14px',
            background:   'white',
            cursor:       'pointer',
          }}
        >
          <option value="">All Categories</option>
          <option value="electronics">Electronics</option>
          <option value="clothing">Clothing</option>
          <option value="food">Food</option>
          <option value="books">Books</option>
          <option value="other">Other</option>
        </select>

        {/* Clear Filters Button — only shown when filters are active */}
        {(search || category) && (
          <button
            onClick={() => {
              setSearch('')      // clear search
              setCategory('')    // clear category
              setPage(1)         // reset page
            }}
            style={{
              padding:      '10px 16px',
              border:       '1px solid #e2e8f0',
              borderRadius: '8px',
              background:   'white',
              cursor:       'pointer',
              fontSize:     '14px',
              color:        '#ef4444',
            }}
          >
            ✕ Clear
          </button>
        )}
      </div>

      {/* ── Products Grid or Spinner or Empty State ── */}
      {loading ? (

        // Show spinner while loading
        <Spinner />

      ) : products.length === 0 ? (

        // Show empty state if no products found
        <div style={{ textAlign: 'center', padding: '80px 24px', color: '#64748b' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
          <h3 style={{ margin: '0 0 8px' }}>No products found</h3>
          <p style={{ margin: 0 }}>
            {search || category
              ? 'Try a different search or category'
              : 'No products in the database yet. Add some via the API!'
            }
          </p>
        </div>

      ) : (

        // Show products grid
        <div style={{
          display:             'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
          // auto-fill = create as many columns as will fit
          // minmax(250px, 1fr) = each column is min 250px wide, max 1 fraction
          // On a 1200px screen = 4 columns
          // On a 768px screen  = 3 columns
          // On a 400px screen  = 1 column
          // This is responsive design without media queries!
          gap: '24px',
        }}>
          {products.map(product => (
            // .map() loops through products array
            // Returns one <ProductCard> for each product
            // key={product._id} — React needs unique key on each list item
            // to efficiently track which items changed
            <ProductCard
              key={product._id}
              product={product}
              onAddToCart={() => handleAddToCart(product._id)}
              // Arrow function so we can pass product._id as argument
              // Without arrow: onAddToCart={handleAddToCart} would not pass the id
            />
          ))}
        </div>

      )}

      {/* ── Pagination — only show if more than 1 page ── */}
      {totalPages > 1 && !loading && (
        <div style={{
          display:        'flex',
          justifyContent: 'center',
          alignItems:     'center',
          gap:            '12px',
          marginTop:      '40px',
        }}>

          {/* Previous Button */}
          <button
            onClick={() => setPage(p => p - 1)}
            // Functional update: p => p - 1
            // Uses the PREVIOUS state value to calculate new value
            // Safer than setPage(page - 1) in async situations
            disabled={page === 1}
            style={{
              ...paginationBtn,
              opacity: page === 1 ? 0.5 : 1,
              // 50% transparent if disabled
            }}
          >
            ← Prev
          </button>

          {/* Page Numbers */}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
            // Array.from({ length: 5 }, (_, i) => i + 1)
            // creates [1, 2, 3, 4, 5]
            // We render one button per page number
            <button
              key={num}
              onClick={() => setPage(num)}
              style={{
                ...paginationBtn,
                background:  page === num ? '#3b82f6' : 'white',
                color:       page === num ? 'white'   : '#1e293b',
                fontWeight:  page === num ? 'bold'    : 'normal',
                // Current page has blue background
              }}
            >
              {num}
            </button>
          ))}

          {/* Next Button */}
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page === totalPages}
            style={{
              ...paginationBtn,
              opacity: page === totalPages ? 0.5 : 1,
            }}
          >
            Next →
          </button>

        </div>
      )}

      {/* Page info text below pagination */}
      {!loading && products.length > 0 && (
        <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '13px', marginTop: '12px' }}>
          Showing page {page} of {totalPages} ({totalCount} total products)
        </p>
      )}

    </div>
  )
}

// ── Shared Styles ─────────────────────────────────────────────
// Defined outside component so they don't get recreated on every render
const paginationBtn = {
  padding:      '8px 14px',
  border:       '1px solid #e2e8f0',
  borderRadius: '8px',
  cursor:       'pointer',
  background:   'white',
  fontSize:     '14px',
  minWidth:     '40px',
}

export default ProductsPage