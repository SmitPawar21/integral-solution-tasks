import { GoogleGenAI } from '@google/genai';
import { documents } from '../data/documents.js';

function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] ** 2;
        normB += vecB[i] ** 2;
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

class VectorStore {
    constructor() {
        this.chunks = [];
        this.ai = new GoogleGenAI();
    }

    // A method to generate embeddings using Google GenAI SDK
    async getEmbedding(text) {
        const response = await this.ai.models.embedContent({
            model: 'text-embedding-004',
            contents: text,
        });
        return response.embeddings[0].values;
    }

    // Initialize the store by processing and embedding documents
    async initialize() {
        console.log("Initializing Vector Store...");
        for (const doc of documents) {
            // For simplicity, treat the entire document content as a single chunk.
            const chunkText = `Title: ${doc.title}\nContent: ${doc.content}`;
            const embedding = await this.getEmbedding(chunkText);
            this.chunks.push({
                text: chunkText,
                embedding: embedding,
                metadata: { id: doc.id, title: doc.title }
            });
            console.log(`Embedded document: ${doc.title}`);
        }
        console.log("Vector Store initialized!");
    }

    // Retrieve the top-k chunks most similar to a given query
    async retrieve(query, topK = 2) {
        const queryEmbedding = await this.getEmbedding(query);
        
        const scoredChunks = this.chunks.map(chunk => {
            const score = cosineSimilarity(queryEmbedding, chunk.embedding);
            return { ...chunk, score };
        });

        // Sort by descending score
        scoredChunks.sort((a, b) => b.score - a.score);

        return scoredChunks.slice(0, topK);
    }
}

// Export a singleton instance
export const vectorStore = new VectorStore();
