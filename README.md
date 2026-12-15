# MERN AI-Powered E-Commerce Application

An intelligent full-stack e-commerce platform built using the MERN stack, integrated with Generative AI, Retrieval-Augmented Generation (RAG), and personalized shopping assistance.

The application combines traditional e-commerce functionality with AI-powered product discovery and semantic search to provide a smarter shopping experience.

## Features

### E-Commerce Features
- User registration and authentication using JWT.
- Product listing and category-based browsing.
- Product search and filtering.
- Shopping cart management.
- Order placement and management.
- MongoDB-based product and user data storage.

### AI Shopping Assistant
- Conversational shopping assistant powered by Groq.
- Natural-language product recommendations.
- Budget-based product suggestions.
- Category-based product discovery.
- Store-related question answering.
- Real-time product information retrieved from MongoDB.
- Product recommendations with Add to Cart functionality.

### RAG-Based Product Intelligence
- Product knowledge base using embeddings.
- FAQ and store policy knowledge base.
- Semantic search using vector embeddings.
- Cosine similarity-based document retrieval.
- Retrieval-Augmented Generation using Groq.
- Context-grounded AI responses.
- Product-specific question answering.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| AI Model | Groq API |
| Embeddings | Hugging Face Transformers.js |
| Embedding Model | all-MiniLM-L6-v2 |
| Retrieval | Cosine Similarity |
| Version Control | Git, GitHub |

## Project Architecture

```text
MERN-AI-Ecommerce/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── context/
│       └── ...
│
├── ecommerce-app/
│   └── backend/
│       ├── controllers/
│       ├── models/
│       ├── routes/
│       ├── services/
│       ├── middleware/
│       └── ...
│
└── README.md
```

*Note: The architecture above is a high-level representation. Refer to the actual project folders for the complete structure.*

## AI Architecture

The application uses a multi-stage AI pipeline.

### Phase 1: AI Shopping Assistant

- Customer submits a natural-language query.
- Backend identifies product category, keywords, and budget.
- Matching products are retrieved from MongoDB.
- Relevant product information is passed to Groq.
- AI generates a response using actual product data.

### Phase 2: RAG-Based Product Intelligence

- Product descriptions and FAQ documents are converted into embeddings.
- Embeddings are stored in MongoDB.
- Customer queries are converted into embeddings.
- Cosine similarity retrieves relevant knowledge.
- Retrieved context is passed to Groq.
- The LLM generates context-grounded responses.

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB
- Groq API key

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/MERN-AI-Ecommerce.git
cd MERN-AI-Ecommerce
```

### 2. Backend Setup

```bash
cd ecommerce-app/backend
npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm start
```

### 4. Database Setup

Ensure MongoDB is running.

To seed the product catalog:

```bash
cd ecommerce-app/backend
npm run seed
```

To generate or update the RAG knowledge base:

```bash
npm run index:knowledge
```

Run the knowledge indexing command only after configuring the embedding model and database.

## Environment Variables

| Variable | Description |
|---|---|
| PORT | Backend server port |
| MONGO_URI | MongoDB connection URI |
| JWT_SECRET | JWT authentication secret |
| NODE_ENV | Application environment |
| GROQ_API_KEY | Groq API authentication key |
| GROQ_MODEL | Groq model identifier (optional if a default is configured) |

**Security:** Never commit `.env` files, API keys, database credentials, or JWT secrets to GitHub.


## Future Enhancements

- Personalized product recommendations.
- Recently viewed product tracking.
- Similar product recommendations.
- Frequently bought together suggestions.
- AI-powered review summarization.
- Review sentiment analysis.
- Natural-language product search.

## Learning Outcomes

Through this project, I am exploring and implementing:

- Full-stack development using MERN.
- REST API development.
- JWT-based authentication.
- LLM API integration.
- Prompt engineering and context injection.
- Text embeddings and semantic search.
- Cosine similarity.
- Retrieval-Augmented Generation (RAG).
- AI integration into real-world applications.

## Author

Developed as a full-stack project to explore the integration of Generative AI and RAG into a practical e-commerce application.
