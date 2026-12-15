// services/retrievalService.js
// Semantic retrieval over KnowledgeChunk embeddings stored in local MongoDB
// using Node.js cosine similarity and configurable thresholds.

const KnowledgeChunk = require('../models/KnowledgeChunk')
const Product = require('../models/Product')
const { generateEmbedding, cosineSimilarity } = require('./embeddingService')

const DEFAULT_TOP_K = Number(process.env.RAG_TOP_K) || 6
const DEFAULT_SIMILARITY_THRESHOLD =
  process.env.RAG_SIMILARITY_THRESHOLD !== undefined
    ? Number(process.env.RAG_SIMILARITY_THRESHOLD)
    : 0.26

/**
 * Retrieves the most relevant product and/or FAQ chunks for a customer query.
 * Applies optional structured constraints (productIntent, category, price bounds)
 * without padding results with unrelated below-threshold chunks.
 */
const retrieveRelevantContext = async ({
  query,
  limit = DEFAULT_TOP_K,
  similarityThreshold = DEFAULT_SIMILARITY_THRESHOLD,
  sourceTypes = ['product', 'faq'],
  productIntent = null,
  category = null,
  explicitCategory = false,
  minPrice = null,
  maxPrice = null,
} = {}) => {
  if (typeof query !== 'string' || !query.trim()) {
    return { chunks: [], productChunks: [], faqChunks: [], products: [], sources: [] }
  }

  const queryEmbedding = await generateEmbedding(query)
  const storedChunks = await KnowledgeChunk.find({
    sourceType: { $in: sourceTypes },
  }).lean()

  const scored = []
  for (const chunk of storedChunks) {
    // Apply structured constraints to product chunks so unrelated accessories or
    // wrong-category items cannot sneak in through weak semantic overlap
    if (chunk.sourceType === 'product') {
      const meta = chunk.metadata || {}
      const name = meta.name || ''

      if (explicitCategory && category && meta.category !== category) {
        continue
      }
      if (minPrice !== null && typeof meta.price === 'number' && meta.price < minPrice) {
        continue
      }
      if (maxPrice !== null && typeof meta.price === 'number' && meta.price > maxPrice) {
        continue
      }
      if (productIntent) {
        if (!productIntent.nameRegex.test(name)) continue
        if (productIntent.excludeNameRegex && productIntent.excludeNameRegex.test(name)) {
          continue
        }
      }
    }

    const score = cosineSimilarity(queryEmbedding, chunk.embedding)
    if (score >= similarityThreshold) {
      scored.push({
        _id: chunk._id,
        sourceType: chunk.sourceType,
        sourceId: chunk.sourceId,
        content: chunk.content,
        metadata: chunk.metadata || {},
        score: Number(score.toFixed(4)),
      })
    }
  }

  scored.sort((a, b) => b.score - a.score)
  const topChunks = scored.slice(0, Math.max(1, limit))

  const productChunks = topChunks.filter((c) => c.sourceType === 'product')
  const faqChunks = topChunks.filter((c) => c.sourceType === 'faq')

  // Hydrate live Product documents from MongoDB so price, stock, and images are always current
  let products = []
  if (productChunks.length > 0) {
    const productIds = productChunks.map((c) => c.sourceId)
    const liveProducts = await Product.find(
      { _id: { $in: productIds } },
      '_id name description price image category stock rating numReviews'
    ).lean()

    const byId = new Map(liveProducts.map((p) => [String(p._id), p]))
    products = productIds.map((id) => byId.get(id)).filter(Boolean)
  }

  const sources = topChunks.map((c) => ({
    sourceType: c.sourceType,
    sourceId: c.sourceId,
    title: c.sourceType === 'product' ? c.metadata?.name : c.metadata?.title,
    score: c.score,
  }))

  return {
    chunks: topChunks,
    productChunks,
    faqChunks,
    products,
    sources,
  }
}

module.exports = {
  retrieveRelevantContext,
  DEFAULT_TOP_K,
  DEFAULT_SIMILARITY_THRESHOLD,
}
