import { GoogleGenAI } from "@google/genai";

let cachedClient = null;
let cachedKey = "";

export function getGeminiApiKey() {
    const raw =
        process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_API_KEY ||
        process.env.GOOGLE_GENAI_API_KEY ||
        "";
    return String(raw).trim();
}

export function getGeminiClient() {
    const apiKey = getGeminiApiKey();
    if (!apiKey) return null;
    if (!cachedClient || cachedKey !== apiKey) {
        cachedKey = apiKey;
        cachedClient = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });
    }
    return cachedClient;
}
