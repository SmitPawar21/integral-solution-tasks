import { GoogleGenAI } from "@google/genai";
import { documents } from "../data/documents.js";

const ai = new GoogleGenAI();

export const handleQuery = async (req, res) => {
    try {
        const userQuery = req.body.userQuery;
        if (!userQuery) {
            return res.status(400).json({ error: "userQuery is required" });
        }

        // BAD PRACTICE: Concatenate ALL documents into one massive string
        // This will consume a massive amount of tokens and increase latency/cost.
        let allContext = "";
        for (const doc of documents) {
            allContext += `Title: ${doc.title}\nContent: ${doc.content}\n\n`;
        }

        const prompt = `You are a helpful assistant. Use the following context to answer the user's question.\n\nContext:\n${allContext}\n\nQuestion: ${userQuery}`;

        // Call the model
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        res.json({
            answer: response.text,
            tokenUsage: response.usageMetadata
        });

    } catch (error) {
        console.error("Error in old controller:", error);
        res.status(500).json({ error: "Internal Server Error", details: error.message });
    }
};
