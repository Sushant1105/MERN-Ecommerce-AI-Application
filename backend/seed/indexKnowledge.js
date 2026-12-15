// seed/indexKnowledge.js
// Run with: npm run index:knowledge
// Generates and stores embeddings for MongoDB products and store FAQs in KnowledgeChunk.
// Idempotent: updates chunks only when source content changes, avoids duplicates,
// and never deletes products, users, carts, or orders.

require('dotenv').config()
const crypto = require('crypto')
const mongoose = require('mongoose')
const connectDB = require('../config/db')
const Product = require('../models/Product')
const KnowledgeChunk = require('../models/KnowledgeChunk')
const faqs = require('../knowledge/faqs')
const { generateEmbedding } = require('../services/embeddingService')

const hashContent = (content, metadata) =>
  crypto
    .createHash('sha256')
    .update(JSON.stringify({ content, metadata }))
    .digest('hex')

const formatProductChunkContent = (product) => {
  const availability = product.stock > 0 ? `In stock (${product.stock} units available)` : 'Out of stock'
  return [
    `Product: ${product.name}`,
    `Category: ${product.category}`,
    `Price: ₹${product.price}`,
    `Availability: ${availability}`,
    `Rating: ${product.rating} out of 5 (${product.numReviews} reviews)`,
    `Description: ${product.description}`,
  ].join('\n')
}

const upsertChunk = async ({ sourceType, sourceId, content, metadata }, existingMap, stats) => {
  const contentHash = hashContent(content, metadata)
  const key = `${sourceType}:${sourceId}`
  const existing = existingMap.get(key)

  if (existing && existing.contentHash === contentHash) {
    stats.unchanged += 1
    return
  }

  const embedding = await generateEmbedding(content)

  await KnowledgeChunk.updateOne(
    { sourceType, sourceId },
    {
      $set: {
        content,
        contentHash,
        embedding,
        metadata,
      },
    },
    { upsert: true }
  )

  if (existing) {
    stats.updated += 1
  } else if (sourceType === 'product') {
    stats.productsIndexed += 1
  } else {
    stats.faqsIndexed += 1
  }
}

const run = async () => {
  const stats = {
    productsIndexed: 0,
    faqsIndexed: 0,
    updated: 0,
    unchanged: 0,
    errors: 0,
  }

  try {
    await connectDB()

    // Ensure unique index exists before upserts
    await KnowledgeChunk.syncIndexes()

    const [products, existingChunks] = await Promise.all([
      Product.find({}).lean(),
      KnowledgeChunk.find({}, 'sourceType sourceId contentHash').lean(),
    ])

    const existingMap = new Map(
      existingChunks.map((c) => [`${c.sourceType}:${c.sourceId}`, c])
    )

    console.log(`Indexing ${products.length} products and ${faqs.length} FAQ documents...`)

    for (const product of products) {
      try {
        const content = formatProductChunkContent(product)
        const metadata = {
          name: product.name,
          category: product.category,
          price: product.price,
          stock: product.stock,
          rating: product.rating,
          numReviews: product.numReviews,
          image: product.image,
        }
        await upsertChunk(
          {
            sourceType: 'product',
            sourceId: String(product._id),
            content,
            metadata,
          },
          existingMap,
          stats
        )
      } catch (err) {
        stats.errors += 1
        console.error(`Error indexing product ${product._id} (${product.name}): ${err.message}`)
      }
    }

    for (const faq of faqs) {
      try {
        const metadata = {
          title: faq.title,
          topic: faq.topic,
          confirmed: faq.confirmed,
        }
        await upsertChunk(
          {
            sourceType: 'faq',
            sourceId: faq.id,
            content: faq.content,
            metadata,
          },
          existingMap,
          stats
        )
      } catch (err) {
        stats.errors += 1
        console.error(`Error indexing FAQ ${faq.id}: ${err.message}`)
      }
    }

    const totalChunks = await KnowledgeChunk.countDocuments()
    console.log('Knowledge indexing complete:', {
      productsIndexed: stats.productsIndexed,
      faqsIndexed: stats.faqsIndexed,
      chunksUpdated: stats.updated,
      chunksUnchanged: stats.unchanged,
      errors: stats.errors,
      totalChunksInDB: totalChunks,
    })

    await mongoose.disconnect()
    process.exit(stats.errors > 0 ? 1 : 0)
  } catch (err) {
    console.error('Fatal indexing error:', err.message)
    process.exit(1)
  }
}

run()
