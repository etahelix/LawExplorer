import { getGeminiClient } from "@/lib/gemini";
import { searchLawBook } from "@/lib/lawBookEngine";
import { ensurePdfGroundedEntries } from "@/lib/lawBookAI";

const LANG_NAME_MAP = {
    en: "English",
    hi: "Hindi (हिन्दी)",
    ta: "Tamil (தமிழ்)",
    te: "Telugu (తెలుగు)",
    kn: "Kannada (ಕನ್ನಡ)",
    ml: "Malayalam (മലയാളം)",
    bn: "Bengali (বাংলা)",
};

function buildPdfContextSnippet(message) {
    const { results } = searchLawBook(message, { limit: 6 });
    const entries = ensurePdfGroundedEntries(results.map((r) => r.entry)).slice(0, 6);
    return entries.map((e) => {
        const page = e.pageStart ? `PDF p. ${e.pageStart}` : "Central Act Summary";
        const snippet = String(e.text || "").replace(/\s+/g, " ").trim().slice(0, 420);
        return `- ${e.citation || e.title} [${page}]: ${snippet}`;
    });
}

function buildHelperInstruction(langCode, pdfLines = []) {
    const langName = LANG_NAME_MAP[langCode] || "English";
    return `You are NyayaPath Guide, grounded in the official 402-page Constitution of India PDF (May 2026) and Indian Central Acts. Answer clearly and concisely in ${langName}.
Do NOT use raw markdown symbols like ### or **. Use short paragraphs or simple numbered steps.
Always cite the exact Article, Act/section, and Constitution PDF page number when answering any legal question.
Relevant excerpts from the Constitution of India PDF & Central Acts:
${pdfLines.join("\n")}

Helplines: Emergency 112 | Cyber Fraud 1930 | Women 181 | Childline 1098 | Consumer 1915.`;
}

function normalizeHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    const cleaned = rawHistory
        .slice(-10)
        .map((item) => {
            const role = item?.role === "model" ? "model" : "user";
            const text = String(item?.text || "").trim().slice(0, 1500);
            if (!text) return null;
            return { role, text };
        })
        .filter(Boolean);

    while (cleaned.length > 0 && cleaned[0].role === "model") {
        cleaned.shift();
    }
    return cleaned;
}

function buildLocalGuideReply(message, pdfLines = []) {
    const q = String(message || "").toLowerCase();
    if (/language|hindi|tamil|telugu|kannada|malayalam|bengali|translate/.test(q)) {
        return "NyayaPath supports 7 Indian languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, and Bengali. Select your language from the globe menu in the top navbar.";
    }
    if (/helpline|sos|emergency|112|1930|181|1098|1915/.test(q)) {
        return "India Emergency Helplines:\n1. Emergency: 112\n2. Cyber & UPI Fraud: 1930\n3. Women Helpline: 181\n4. Childline: 1098\n5. Consumer Helpline: 1915";
    }
    if (pdfLines.length > 0) {
        return `Relevant provisions from the Constitution of India PDF & Indian law:\n${pdfLines.slice(0, 4).join("\n")}\n\nOpen Constitution PDF from the navbar to inspect these pages verbatim.`;
    }
    return "Ask any legal question in Ask Law to get exact Indian law sections and clickable pages from the 402-page Constitution of India PDF.";
}

export default async function handler(req, res) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            message: "Method Not Allowed",
        });
    }

    const message = String(req.body?.message || "").trim().slice(0, 1200);
    const langCode = String(req.body?.lang || "en").trim();
    const history = normalizeHistory(req.body?.history);

    if (!message) {
        return res.status(400).json({
            success: false,
            message: "Please enter a question.",
        });
    }

    const pdfLines = buildPdfContextSnippet(message);
    const gemini = getGeminiClient();
    if (!gemini) {
        return res.status(200).json({
            success: true,
            reply: buildLocalGuideReply(message, pdfLines),
            mode: "pdf-local",
        });
    }

    try {
        const transcriptPrefix =
            history.length > 0
                ? history
                      .map((turn) =>
                          `${turn.role === "model" ? "Guide" : "User"}: ${turn.text}`,
                      )
                      .join("\n\n") + "\n\n"
                : "";

        const interaction = await gemini.interactions.create({
            model: "gemini-helium",
            input: `${transcriptPrefix}User: ${message}`,
            system_instruction: buildHelperInstruction(langCode, pdfLines),
            store: false,
        });

        const reply = interaction.output_text?.trim();
        if (!reply) {
            return res.status(200).json({
                success: true,
                reply: buildLocalGuideReply(message, pdfLines),
                mode: "pdf-local",
            });
        }

        return res.status(200).json({
            success: true,
            reply,
            mode: "gemini-pdf",
        });
    } catch (err) {
        console.warn("[app-helper] Gemini fallback triggered:", err?.message || err);
        return res.status(200).json({
            success: true,
            reply: buildLocalGuideReply(message, pdfLines),
            mode: "pdf-local",
        });
    }
}


