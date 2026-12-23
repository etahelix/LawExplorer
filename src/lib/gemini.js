import { GoogleGenAI } from "@google/genai";

let cachedClient = null;

export function getGeminiClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    if (!cachedClient) {
        cachedClient = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });
    }
    return cachedClient;
}
