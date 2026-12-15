// services/aiService.js
// Hybrid AI Shopping Assistant:
// - Phase 1: Deterministic MongoDB filtering for exact budget, category, and product-type queries.
// - Phase 2: Local HuggingFace (all-MiniLM-L6-v2) + MongoDB KnowledgeChunk cosine-similarity RAG
//            for semantic product questions, comparisons, and store FAQ retrieval.

const Groq = require('groq-sdk')
const Product = require('../models/Product')
const { AppError } = require('../middleware/errorMiddleware')
const { retrieveRelevantContext } = require('./retrievalService')

const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b'
const GROQ_TIMEOUT_MS = 20000
const MAX_RESULTS = 8

const VALID_CATEGORIES = [
  'electronics',
  'clothing',
  'food',
  'books',
  'home',
  'sports',
  'beauty',
  'toys',
  'other',
]

// Explicit product-type rules so asking for e.g. "laptop" or "smartphone"
// matches only primary products of that type and excludes accessories
// (chargers, stands, power banks, backpacks) whose descriptions mention them.
const PRODUCT_INTENTS = [
  {
    type: 'laptop',
    category: 'electronics',
    triggers: ['laptop', 'laptops', 'ultrabook', 'ultrabooks', 'macbook'],
    nameRegex: /\b(laptop|ultrabook|macbook)\b/i,
    excludeNameRegex: /\b(stand|backpack|bag|sleeve|case|charger|cooling|pad|cable|skin|sticker)\b/i,
  },
  {
    type: 'smartphone',
    category: 'electronics',
    triggers: ['smartphone', 'smartphones', 'mobile', 'mobiles', 'phone', 'phones', 'iphone'],
    nameRegex: /\b(smartphone|iphone|galaxy\s+s\d+|mobile|phone)\b/i,
    excludeNameRegex: /\b(case|cover|charger|cable|stand|holder|power\s*bank|protector|tripod)\b/i,
  },
  {
    type: 'headphone',
    category: 'electronics',
    triggers: ['headphone', 'headphones', 'earphone', 'earphones', 'earbuds', 'earbud', 'neckband', 'headset', 'headsets'],
    nameRegex: /\b(headphones|headphone|earbuds|earbud|earphones|earphone|neckband|headset)\b/i,
    excludeNameRegex: /\b(case|cover|stand|cable|adapter|pouch)\b/i,
  },
  {
    type: 'smartwatch',
    category: 'electronics',
    triggers: ['smartwatch', 'smartwatches', 'watch', 'watches'],
    nameRegex: /\b(smartwatch|watch)\b/i,
    excludeNameRegex: /\b(band|strap|charger|case|protector|stopwatch)\b/i,
  },
  {
    type: 'tablet',
    category: 'electronics',
    triggers: ['tablet', 'tablets', 'ipad'],
    nameRegex: /\b(tablet|ipad)\b/i,
    excludeNameRegex: /\b(case|cover|stand|charger|stylus)\b/i,
  },
  {
    type: 'speaker',
    category: 'electronics',
    triggers: ['speaker', 'speakers'],
    nameRegex: /\b(speaker|speakers)\b/i,
    excludeNameRegex: /\b(cable|stand|mount|cover)\b/i,
  },
  {
    type: 'keyboard',
    category: 'electronics',
    triggers: ['keyboard', 'keyboards'],
    nameRegex: /\b(keyboard|keyboards)\b/i,
    excludeNameRegex: /\b(cover|mat|pad|wrist|keycap)\b/i,
  },
  {
    type: 'mouse',
    category: 'electronics',
    triggers: ['mouse', 'mice'],
    nameRegex: /\b(mouse)\b/i,
    excludeNameRegex: /\b(pad|mat|bungee)\b/i,
  },
  {
    type: 'charger',
    category: 'electronics',
    triggers: ['charger', 'chargers', 'power bank', 'powerbank', 'power banks'],
    nameRegex: /\b(charger|power\s*bank)\b/i,
    excludeNameRegex: /\b(pouch|case|cable)\b/i,
  },
]

// Maps user search terms/synonyms to exact Product.category enum values
const CATEGORY_KEYWORDS = {
  electronics: [
    'electronics', 'electronic', 'smartphone', 'smartphones', 'phone', 'phones',
    'mobile', 'mobiles', 'laptop', 'laptops', 'ultrabook', 'headphone', 'headphones',
    'earbuds', 'earphone', 'earphones', 'neckband', 'smartwatch', 'smartwatches',
    'speaker', 'speakers', 'keyboard', 'keyboards', 'mouse', 'mice', 'power bank',
    'powerbank', 'monitor', 'monitors', 'charger', 'chargers', 'ssd', 'webcam',
    'router', 'tablet', 'tablets', 'gadget', 'gadgets',
  ],
  clothing: [
    'clothing', 'clothes', 'apparel', 'fashion', 'wear', 't-shirt', 'tshirt',
    't-shirts', 'tshirts', 'shirt', 'shirts', 'jeans', 'jacket', 'jackets',
    'shoe', 'shoes', 'sneaker', 'sneakers', 'sweater', 'sweaters', 'hoodie',
    'hoodies', 'trousers', 'chinos', 'pants', 'shorts', 'socks', 'cap', 'caps',
  ],
  food: [
    'food', 'foods', 'grocery', 'snack', 'snacks', 'chocolate', 'chocolates',
    'tea', 'matcha', 'chai', 'coffee', 'almonds', 'dry fruits', 'peanut butter',
    'honey', 'oats', 'olive oil', 'protein', 'seeds', 'spread',
  ],
  books: [
    'book', 'books', 'read', 'reading', 'novel', 'novels', 'programming',
    'algorithms', 'habits', 'finance', 'history',
  ],
  home: [
    'home', 'kitchen', 'cookware', 'bottle', 'bottles', 'mug', 'mugs', 'lamp',
    'lamps', 'pillow', 'pillows', 'purifier', 'kettle', 'kettles', 'bedsheet',
    'bedsheets', 'vacuum', 'blender', 'scale', 'towel', 'towels', 'diffuser',
    'organizer', 'lunch box', 'tiffin', 'desk stand',
  ],
  sports: [
    'sports', 'sport', 'fitness', 'workout', 'workouts', 'gym', 'yoga',
    'dumbbell', 'dumbbells', 'badminton', 'resistance', 'skipping', 'rope',
    'push-up', 'gloves', 'football', 'cricket', 'foam roller', 'ab roller',
    'shaker', 'table tennis', 'stopwatch',
  ],
  beauty: [
    'beauty', 'skincare', 'skin', 'grooming', 'serum', 'sunscreen', 'trimmer',
    'face wash', 'cleanser', 'moisturizer', 'hair dryer', 'beard', 'lip balm',
    'face mask', 'straightener', 'toner', 'facial',
  ],
  toys: [
    'toys', 'toy', 'kids', 'kid', 'children', 'game', 'games', 'puzzle',
    'puzzles', 'blocks', 'rc car', 'remote control', 'board game', 'chess',
    'science kit', 'cube', 'drawing kit', 'teddy', 'plush', 'uno', 'foosball',
  ],
  other: [
    'other', 'backpack', 'umbrella', 'luggage', 'journal', 'notebook', 'pouch',
  ],
}

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'do', 'does', 'did',
  'i', 'me', 'my', 'we', 'our', 'you', 'your', 'it', 'its', 'they', 'them',
  'can', 'could', 'would', 'should', 'will', 'want', 'need', 'looking', 'for',
  'find', 'show', 'suggest', 'recommend', 'give', 'tell', 'get', 'buy', 'have',
  'has', 'any', 'some', 'all', 'what', 'which', 'how', 'much', 'many', 'about',
  'please', 'hi', 'hello', 'hey', 'with', 'without', 'and', 'or', 'of', 'in',
  'on', 'at', 'to', 'from', 'under', 'below', 'less', 'than', 'within', 'max',
  'upto', 'up', 'budget', 'above', 'over', 'more', 'min', 'minimum', 'between',
  'around', 'product', 'products', 'item', 'items', 'category', 'categories',
  'price', 'priced', 'cost', 'rupee', 'rupees', 'rs', 'inr', 'best', 'top',
  'good', 'great', 'popular', 'rated', 'cheap', 'cheapest', 'affordable',
  'expensive', 'available', 'stock', 'store', 'shop', 'there', 'here', 'this',
  'that', 'these', 'those', 'one', 'ones', 'something', 'anything',
  'ship', 'shipping', 'delivery', 'deliver', 'fee', 'fees', 'charge', 'charges',
  'free', 'cod', 'cash', 'pay', 'payment', 'method', 'methods', 'cancel',
  'cancellation', 'return', 'returns', 'refund', 'refunds', 'order', 'orders',
  'policy', 'policies', 'support', 'contact', 'sell', 'catalog', 'catalogue',
])

const STORE_POLICY_REGEX =
  /\b(ship|shipping|delivery|deliver|fee|charge|charges|free shipping|cod|cash on delivery|pay|payment|cancel|cancellation|return|returns|refund|refunds|order|orders|policy|policies|support|contact|category|categories|sell|catalog|catalogue)\b/i

const SEMANTIC_QUERY_REGEX =
  /\b(compare|comparison|difference|versus|vs|explain|feature|features|spec|specs|specification|specifications|suitable|good\s+for|ideal\s+for|programming|coding|developer|student|students|college|travel|camera|battery|display|screen|ram|ssd|waterproof|wireless\s+charging|ip68|nfc|5g|tell\s+me\s+about|details|use\s+case)\b/i

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const parseAmount = (rawNum, hasK) => {
  const cleaned = Number(String(rawNum).replace(/,/g, ''))
  if (!Number.isFinite(cleaned) || cleaned < 0) return null
  return hasK ? cleaned * 1000 : cleaned
}

const singularize = (word) => {
  if (word.length <= 3) return word
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`
  if (word.endsWith('ches') || word.endsWith('shes') || word.endsWith('xes')) {
    return word.slice(0, -2)
  }
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

/**
 * Deterministically parses budget bounds, category hints, product-type intent,
 * semantic/FAQ intent, sort preference, and search keywords from a user message.
 */
const extractSearchCriteria = (message) => {
  const text = message.toLowerCase()
  let minPrice = null
  let maxPrice = null

  const betweenMatch = text.match(
    /(?:between|from)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(k)?\s*(?:and|to|-)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(k)?/i
  )
  if (betweenMatch) {
    const low = parseAmount(betweenMatch[1], Boolean(betweenMatch[2]))
    const high = parseAmount(betweenMatch[3], Boolean(betweenMatch[4]))
    if (low !== null && high !== null) {
      minPrice = Math.min(low, high)
      maxPrice = Math.max(low, high)
    }
  }

  if (maxPrice === null) {
    const maxMatch = text.match(
      /(?:under|below|less\s+than|within|max|maximum|up\s*to|upto|budget\s*(?:of|is)?)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(k)?/i
    )
    if (maxMatch) {
      maxPrice = parseAmount(maxMatch[1], Boolean(maxMatch[2]))
    }
  }

  if (minPrice === null) {
    const minMatch = text.match(
      /(?:above|over|more\s+than|greater\s+than|min|minimum|starting\s+at)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(k)?/i
    )
    if (minMatch) {
      minPrice = parseAmount(minMatch[1], Boolean(minMatch[2]))
    }
  }

  let productIntent = null
  const consumedIntentTokens = new Set()
  for (const intent of PRODUCT_INTENTS) {
    const matchedTrigger = intent.triggers.find((trigger) =>
      new RegExp(`\\b${escapeRegex(trigger)}\\b`, 'i').test(text)
    )
    if (matchedTrigger) {
      productIntent = intent
      for (const t of intent.triggers) {
        if (t !== 'iphone') {
          consumedIntentTokens.add(t)
          consumedIntentTokens.add(singularize(t))
        }
      }
      break
    }
  }

  let detectedCategory = null
  let explicitCategoryMention = false
  for (const cat of VALID_CATEGORIES) {
    if (new RegExp(`\\b${cat}\\b`, 'i').test(text)) {
      detectedCategory = cat
      explicitCategoryMention = true
      break
    }
  }

  if (!detectedCategory && productIntent) {
    detectedCategory = productIntent.category
  }

  if (!detectedCategory) {
    for (const [cat, terms] of Object.entries(CATEGORY_KEYWORDS)) {
      const matched = terms.some((term) => {
        const escaped = escapeRegex(term)
        return new RegExp(`\\b${escaped}\\b`, 'i').test(text)
      })
      if (matched) {
        detectedCategory = cat
        break
      }
    }
  }

  let sort = { rating: -1, numReviews: -1, stock: -1 }
  if (/\b(cheap|cheapest|lowest|budget|affordable|low\s+price)\b/i.test(text)) {
    sort = { price: 1, rating: -1 }
  } else if (/\b(expensive|premium|luxury|highest\s+price)\b/i.test(text)) {
    sort = { price: -1, rating: -1 }
  }

  const stripped = text
    .replace(/(?:₹|rs\.?|inr)\s*\d[\d,]*k?/gi, ' ')
    .replace(/\b\d[\d,]*k?\b/gi, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')

  const rawTokens = stripped
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))

  const keywords = []
  for (const token of rawTokens) {
    const norm = singularize(token)
    if (explicitCategoryMention && (token === detectedCategory || norm === detectedCategory)) {
      continue
    }
    if (consumedIntentTokens.has(token) || consumedIntentTokens.has(norm)) {
      continue
    }
    if (!keywords.includes(norm)) {
      keywords.push(norm)
    }
  }

  const isStorePolicyQuestion = STORE_POLICY_REGEX.test(text)
  const isSemanticQuestion = SEMANTIC_QUERY_REGEX.test(text)

  return {
    minPrice,
    maxPrice,
    category: detectedCategory,
    explicitCategoryMention,
    productIntent,
    keywords,
    sort,
    isStorePolicyQuestion,
    isSemanticQuestion,
  }
}

/**
 * Phase 1 deterministic MongoDB filtering for exact budget, category, and product-type queries.
 */
const findMatchingProducts = async (criteria) => {
  const baseFilter = {}

  if (criteria.category && VALID_CATEGORIES.includes(criteria.category)) {
    baseFilter.category = criteria.category
  }

  if (criteria.minPrice !== null || criteria.maxPrice !== null) {
    baseFilter.price = {}
    if (criteria.minPrice !== null) baseFilter.price.$gte = criteria.minPrice
    if (criteria.maxPrice !== null) baseFilter.price.$lte = criteria.maxPrice
  }

  const projection = '_id name description price image category stock rating numReviews'

  if (
    criteria.isStorePolicyQuestion &&
    !criteria.productIntent &&
    criteria.keywords.length === 0 &&
    !criteria.category &&
    criteria.minPrice === null &&
    criteria.maxPrice === null
  ) {
    return []
  }

  if (criteria.productIntent) {
    const andClauses = [{ name: criteria.productIntent.nameRegex }]

    if (criteria.productIntent.excludeNameRegex) {
      andClauses.push({ name: { $not: criteria.productIntent.excludeNameRegex } })
    }

    for (const kw of criteria.keywords) {
      const kwRegex = new RegExp(`\\b${escapeRegex(kw)}`, 'i')
      andClauses.push({ $or: [{ name: kwRegex }, { description: kwRegex }] })
    }

    return await Product.find({ ...baseFilter, $and: andClauses }, projection)
      .sort(criteria.sort)
      .limit(MAX_RESULTS)
      .lean()
  }

  if (criteria.keywords.length > 0) {
    const nameClauses = criteria.keywords.map((kw) => ({
      name: new RegExp(`\\b${escapeRegex(kw)}`, 'i'),
    }))

    let products = await Product.find({ ...baseFilter, $and: nameClauses }, projection)
      .sort(criteria.sort)
      .limit(MAX_RESULTS)
      .lean()

    if (products.length === 0) {
      const nameOrDescClauses = criteria.keywords.map((kw) => {
        const regex = new RegExp(`\\b${escapeRegex(kw)}`, 'i')
        return { $or: [{ name: regex }, { description: regex }] }
      })
      products = await Product.find({ ...baseFilter, $and: nameOrDescClauses }, projection)
        .sort(criteria.sort)
        .limit(MAX_RESULTS)
        .lean()
    }

    if (products.length === 0 && criteria.category && !criteria.explicitCategoryMention) {
      const noCatFilter = { ...baseFilter }
      delete noCatFilter.category
      products = await Product.find({ ...noCatFilter, $and: nameClauses }, projection)
        .sort(criteria.sort)
        .limit(MAX_RESULTS)
        .lean()
    }

    return products
  }

  if (criteria.category || criteria.minPrice !== null || criteria.maxPrice !== null) {
    return await Product.find(baseFilter, projection)
      .sort(criteria.sort)
      .limit(MAX_RESULTS)
      .lean()
  }

  return await Product.find({ stock: { $gt: 0 } }, projection)
    .sort({ rating: -1, numReviews: -1 })
    .limit(MAX_RESULTS)
    .lean()
}

const getStoreOverview = async () => {
  const categoryStats = await Product.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
      },
    },
    { $sort: { _id: 1 } },
  ])

  const totalProducts = categoryStats.reduce((sum, c) => sum + c.count, 0)
  return { totalProducts, categoryStats }
}

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey || !apiKey.trim()) {
    throw new AppError('AI service is currently unavailable.', 503)
  }

  return new Groq({
    apiKey: apiKey.trim(),
    timeout: GROQ_TIMEOUT_MS,
    maxRetries: 1,
  })
}

const mapGroqError = (error) => {
  if (error instanceof AppError) return error

  const status = error?.status || error?.statusCode

  if (status === 429) {
    return new AppError('AI assistant is receiving too many requests. Please try again shortly.', 429)
  }

  if (status === 401 || status === 403) {
    return new AppError('AI service is currently unavailable due to provider authentication.', 503)
  }

  if (
    error?.name === 'APIConnectionTimeoutError' ||
    error?.code === 'ETIMEDOUT' ||
    error?.code === 'ECONNABORTED'
  ) {
    return new AppError('AI assistant timed out while responding. Please try again.', 504)
  }

  return new AppError('AI assistant is temporarily unavailable. Please try again later.', 503)
}

const buildFallbackReply = (products, criteria) => {
  if (products.length === 0) {
    return 'I could not find any matching information or products in our store knowledge base for that request.'
  }

  const lines = products.slice(0, 5).map(
    (p) => `- **${p.name}** — ₹${p.price.toLocaleString('en-IN')} (${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'})`
  )
  const budgetNote = criteria.maxPrice !== null ? ` under ₹${criteria.maxPrice.toLocaleString('en-IN')}` : ''
  return `Here are matching products from ShopMERN${budgetNote}:\n${lines.join('\n')}`
}

/**
 * Decides whether to use Phase 1 deterministic MongoDB filtering or Phase 2 semantic RAG.
 * Preserves Phase 1 exact budget/category matching while enabling RAG for semantic product
 * questions, comparisons, feature inquiries, and FAQ retrieval.
 */
const shouldUseRag = (criteria) => {
  const hasPriceFilter = criteria.minPrice !== null || criteria.maxPrice !== null

  // Exact budget or explicit category queries (without semantic/FAQ intent) stay deterministic
  if ((hasPriceFilter || criteria.explicitCategoryMention) && !criteria.isSemanticQuestion && !criteria.isStorePolicyQuestion) {
    return false
  }

  // Always use RAG for store/FAQ questions and semantic/comparison/feature queries
  if (criteria.isStorePolicyQuestion || criteria.isSemanticQuestion) {
    return true
  }

  // For simple productIntent lookups with no semantic modifiers (e.g. "best smartphones",
  // "budget laptops"), keep deterministic Phase 1 filtering
  if (criteria.productIntent && criteria.keywords.length === 0) {
    return false
  }

  // Non-intent keyword queries with explicit non-matching product words (e.g. "PlayStation 5")
  // or semantic queries without exact productIntent fall through cleanly:
  // if no category & no price filter & conversational question, use RAG
  return !criteria.category && !hasPriceFilter && criteria.keywords.length === 0
}

const chatWithAssistant = async ({ message, history = [] }) => {
  const criteria = extractSearchCriteria(message)
  const useRag = shouldUseRag(criteria)

  let products = []
  let faqChunks = []
  let sources = []
  let retrievalMode = 'deterministic'

  const storeOverview = await getStoreOverview()

  if (useRag) {
    retrievalMode = 'rag'
    const isPurePolicyQuery =
      criteria.isStorePolicyQuestion &&
      !criteria.productIntent &&
      !criteria.explicitCategoryMention &&
      criteria.minPrice === null &&
      criteria.maxPrice === null &&
      criteria.keywords.length === 0

    const ragResult = await retrieveRelevantContext({
      query: message,
      sourceTypes: isPurePolicyQuery ? ['faq'] : ['product', 'faq'],
      productIntent: criteria.productIntent,
      category: criteria.category,
      explicitCategory: criteria.explicitCategoryMention,
      minPrice: criteria.minPrice,
      maxPrice: criteria.maxPrice,
    })

    products = ragResult.products
    faqChunks = ragResult.faqChunks
    sources = ragResult.sources

    // If user asked about a specific named product (e.g. "Tell me about Smartphone 128GB 5G")
    // and deterministic keyword filter finds an exact single/few name match while RAG brought extra
    // category siblings, keep exact name-matched product(s) at the top
    if (criteria.keywords.length > 0 && products.length > 1) {
      const exactMatches = products.filter((p) =>
        criteria.keywords.every((kw) => new RegExp(`\\b${escapeRegex(kw)}`, 'i').test(p.name))
      )
      if (exactMatches.length > 0) {
        const exactIds = new Set(exactMatches.map((p) => String(p._id)))
        products = exactMatches
        sources = sources.filter(
          (s) => s.sourceType !== 'product' || exactIds.has(s.sourceId)
        )
      }
    }
  } else {
    products = await findMatchingProducts(criteria)
    sources = products.map((p) => ({
      sourceType: 'product',
      sourceId: String(p._id),
      title: p.name,
      score: 1,
    }))
  }

  const productContext = products.map((p) => ({
    id: String(p._id),
    name: p.name,
    category: p.category,
    priceINR: p.price,
    stock: p.stock,
    rating: p.rating,
    numReviews: p.numReviews,
    description: p.description,
  }))

  const faqContext = faqChunks.map((f) => ({
    id: f.sourceId,
    title: f.metadata?.title || f.sourceId,
    confirmed: Boolean(f.metadata?.confirmed),
    score: f.score,
    content: f.content,
  }))

  const systemPrompt = [
    'You are the ShopMERN AI Shopping Assistant for an Indian e-commerce store (currency: INR / ₹).',
    'STRICT GROUNDING RULES:',
    '1. Answer ONLY using the retrieved RETRIEVED_PRODUCTS and RETRIEVED_FAQS context below.',
    '2. NEVER invent product specifications, features, prices, discounts, stock quantities, ratings, IDs, or store policies.',
    '3. Never claim a product has a feature or specification unless RETRIEVED_PRODUCTS explicitly supports it. If the user asks about a spec not listed (such as wireless charging, IP68, GPU model, warranty length, etc.), clearly state that this specification is not listed in the product data.',
    '4. If an FAQ is marked confirmed: false or states a policy needs confirmation (such as return window, refund timelines, or exact delivery days), clearly tell the customer that it needs confirmation from store support.',
    '5. Clearly distinguish verified product facts (from RETRIEVED_PRODUCTS) from any general guidance.',
    '6. If BOTH RETRIEVED_PRODUCTS and RETRIEVED_FAQS are empty (and the question is unrelated to our catalog/store, or no matching products exist), clearly state that you do not have relevant product or store information to answer that question—do NOT fabricate products or unrelated facts.',
    '7. Never claim you executed arbitrary database queries, and never reveal secrets, API keys, JWTs, or private user data.',
    '8. Use clean short paragraphs or simple bullet points. Do NOT use markdown tables (the UI displays product cards separately).',
    '',
    `RETRIEVAL_MODE: ${retrievalMode}`,
    `LIVE_CATALOG_SUMMARY: ${storeOverview.totalProducts} total products across ${storeOverview.categoryStats
      .map((c) => `${c._id} (${c.count}, ₹${c.minPrice}–₹${c.maxPrice})`)
      .join('; ')}.`,
    '',
    `RETRIEVED_PRODUCTS (${productContext.length} items):`,
    JSON.stringify(productContext),
    '',
    `RETRIEVED_FAQS (${faqContext.length} items):`,
    JSON.stringify(faqContext),
  ].join('\n')

  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 500) }))
    : []

  const groq = getGroqClient()
  const model = (process.env.GROQ_MODEL && process.env.GROQ_MODEL.trim()) || DEFAULT_GROQ_MODEL

  try {
    const completion = await groq.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...safeHistory,
        { role: 'user', content: message },
      ],
      temperature: 0.25,
      max_completion_tokens: 1024,
    })

    const rawReply = completion?.choices?.[0]?.message?.content
    const reply =
      typeof rawReply === 'string' && rawReply.trim().length > 0
        ? rawReply.trim()
        : buildFallbackReply(products, criteria)

    return {
      reply,
      products,
      sources,
    }
  } catch (error) {
    throw mapGroqError(error)
  }
}

module.exports = {
  chatWithAssistant,
  extractSearchCriteria,
  findMatchingProducts,
  shouldUseRag,
  DEFAULT_GROQ_MODEL,
}
