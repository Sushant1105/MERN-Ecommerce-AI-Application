// services/embeddingService.js
// Singleton local embedding generator using @huggingface/transformers (all-MiniLM-L6-v2)
// and pure Node.js cosine similarity.

const EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2'

let extractorPromise = null

/**
 * Loads the Transformers.js feature-extraction pipeline once and reuses it.
 */
const getExtractor = async () => {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline } = await import('@huggingface/transformers')
      return await pipeline('feature-extraction', EMBEDDING_MODEL, { dtype: 'fp32' })
    })().catch((err) => {
      // Reset promise on failure so subsequent calls can retry
      extractorPromise = null
      throw err
    })
  }
  return extractorPromise
}

/**
 * Generates a 384-dimensional L2-normalized embedding vector for input text.
 * @param {string} text
 * @returns {Promise<number[]>}
 */
const generateEmbedding = async (text) => {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Cannot generate embedding for empty text')
  }

  const extractor = await getExtractor()
  const output = await extractor(text.trim(), { pooling: 'mean', normalize: true })
  return Array.from(output.data)
}

/**
 * Computes cosine similarity between two numeric vectors in Node.js.
 * Returns a value in [-1, 1] (or 0 if invalid/zero-magnitude).
 */
const cosineSimilarity = (vecA, vecB) => {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0
  }

  let dot = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i]
    const b = vecB[i]
    dot += a * b
    normA += a * a
    normB += b * b
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB)
  if (denominator === 0) return 0
  return dot / denominator
}

module.exports = {
  EMBEDDING_MODEL,
  getExtractor,
  generateEmbedding,
  cosineSimilarity,
}
