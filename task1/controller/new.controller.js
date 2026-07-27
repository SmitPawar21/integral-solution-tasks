import { GoogleGenAI } from "@google/genai";
import { vectorStore } from "../utils/vectorStore.js";

const ai = new GoogleGenAI();

export const handleQuery = async (req, res) => {
    try {
        const userQuery = req.body.userQuery;
        if (!userQuery) {
            return res.status(400).json({ error: "userQuery is required" });
        }

        // STEP 1: RETRIEVAL
        // Instead of passing all documents, we retrieve only the top 2 most relevant chunks.
        const topChunks = await vectorStore.retrieve(userQuery, 2);
        
        let totalTokenUsage = {
            promptTokenCount: 0,
            candidatesTokenCount: 0,
            totalTokenCount: 0
        };

        // STEP 2: SUMMARIZATION
        // Summarize the retrieved chunks to remove unnecessary fluff and condense facts.
        let condensedContext = "";
        for (const chunk of topChunks) {
            const summaryPrompt = `Summarize the following text, extracting only key facts that might be relevant to answering queries. Text:\n${chunk.text}`;
            
            const summaryResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash-8b', // Using a cheaper model for summarization
                contents: summaryPrompt,
            });
            
            condensedContext += `- ${summaryResponse.text}\n`;
            
            // Accumulate token usage from the summarization step
            if (summaryResponse.usageMetadata) {
                totalTokenUsage.promptTokenCount += summaryResponse.usageMetadata.promptTokenCount || 0;
                totalTokenUsage.candidatesTokenCount += summaryResponse.usageMetadata.candidatesTokenCount || 0;
                totalTokenUsage.totalTokenCount += summaryResponse.usageMetadata.totalTokenCount || 0;
            }
        }

        // STEP 3: FINAL GENERATION
        // Build the final prompt with only the condensed context
        const finalPrompt = `You are a helpful assistant. Use the following condensed context to answer the user's question.\n\nCondensed Context:\n${condensedContext}\n\nQuestion: ${userQuery}`;

        const finalResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: finalPrompt,
        });

        // Add the final generation tokens to the total
        if (finalResponse.usageMetadata) {
            totalTokenUsage.promptTokenCount += finalResponse.usageMetadata.promptTokenCount || 0;
            totalTokenUsage.candidatesTokenCount += finalResponse.usageMetadata.candidatesTokenCount || 0;
            totalTokenUsage.totalTokenCount += finalResponse.usageMetadata.totalTokenCount || 0;
        }

        res.json({
            answer: finalResponse.text,
            tokenUsage: totalTokenUsage,
            retrievedChunks: topChunks.length // Just for visibility
        });

    } catch (error) {
        console.error("Error in new controller:", error);
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
};
