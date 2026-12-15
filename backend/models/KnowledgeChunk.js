// models/KnowledgeChunk.js
// Stores vector embeddings and normalized text chunks for products and store FAQs
// in local MongoDB without modifying the existing Product schema.

const mongoose = require('mongoose')

const knowledgeChunkSchema = new mongoose.Schema(
  {
    sourceType: {
      type: String,
      enum: ['product', 'faq'],
      required: true,
    },
    sourceId: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    contentHash: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
)

// Prevent duplicate chunks for the same product or FAQ document
knowledgeChunkSchema.index({ sourceType: 1, sourceId: 1 }, { unique: true })

const KnowledgeChunk = mongoose.model('KnowledgeChunk', knowledgeChunkSchema)
module.exports = KnowledgeChunk
