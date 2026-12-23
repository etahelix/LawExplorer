import OpenAI from "openai";
import { searchLegalKnowledge } from "@/data/indianConstitution";
import { findPlainLanguageLaws } from "@/data/plainLanguageLaws";
import { buildFullConstitutionPromptContext } from "@/data/constitutionKnowledge";
import { verifyAuthRequestAsync } from "@/utils/auth";
import { getGeminiClient } from "@/lib/gemini";
import { saveSearchToUserVault } from "@/utils/userVault";

const LANG_NAME_MAP = {
    en: "English",
    hi: "Hindi (हिन्दी)",
    ta: "Tamil (தமிழ்)",
    te: "Telugu (తెలుగు)",
    kn: "Kannada (ಕನ್ನಡ)",
    ml: "Malayalam (മലയാളം)",
    bn: "Bengali (বাংলা)",
};

const FULL_CONSTITUTION_INDEX = buildFullConstitutionPromptContext();

function buildSystemInstruction(langCode) {
    const langName = LANG_NAME_MAP[langCode] || "English";
    return `You are LawExplorer, a clear, compassionate Senior Indian Legal Advocate trained on the ENTIRE Constitution of India (~400 pages: Preamble, Parts I–XXII, Articles 1–395, Schedules 1–12, Amendments 1–106) and major Indian laws (BNS/IPC, BNSS/CrPC, BSA/Evidence Act, IT Act, Consumer Protection Act, Labour Codes, Domestic Violence Act, Prevention of Corruption Act, Motor Vehicles Act, Negotiable Instruments Act).

Respond in **${langName}** so an everyday citizen who does not know legal jargon understands immediately.
Do NOT use raw markdown symbols like ### or ** in headings. Use clean numbered section headers:
1. Law in Plain Words
2. Exact Law & Section
3. Punishment & Rights
4. What To Do Right Now (numbered practical steps, including helplines like 112 emergency, 1930 cybercrime, 181 women helpline, 1098 child helpline, 1915 consumer helpline when relevant)
5. Key Exceptions & Safeguards

Keep the answer clear, accurate, concise, and strictly grounded in Indian law. End with a brief one-line reminder that this is general legal information, not formal legal advice.

${FULL_CONSTITUTION_INDEX}`;
}

function buildClearPlainResponse(
    prompt,
    plainLaws,
    articles,
    crimes,
    loopholes,
) {
    const sections = [];

    if (plainLaws.length > 0) {
        const top = plainLaws[0];
        sections.push(
            `1. Law in Plain Words\n${top.title}: ${top.plainSummary}`,
        );
        sections.push(`2. Exact Law & Section\n${top.law}`);
        sections.push(`3. Punishment & Legal Protection\n${top.punishment}`);
        sections.push(
            `4. What To Do Right Now\n${top.whatToDo.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
        );
    } else if (crimes.length > 0) {
        const top = crimes[0];
        sections.push(`1. Law in Plain Words\n${top.crime}: ${top.details}`);
        sections.push(`2. Exact Law & Section\n${top.sections}`);
        sections.push(`3. Punishment\n${top.punishment}`);
        sections.push(
            `4. What To Do Right Now\n1. Call 112 in an emergency or visit the nearest police station to file an FIR (or Zero FIR).\n2. Keep all proof such as messages, receipts, photos, or witness details.\n3. You have the right to consult a lawyer (Article 22) or request free legal aid (Article 39A).`,
        );
    } else if (articles.length > 0) {
        const topArt = articles[0];
        sections.push(
            `1. Law in Plain Words\n${topArt.title}: ${topArt.summary}`,
        );
        sections.push(
            `2. Exact Law & Section\nConstitution of India — ${topArt.article} (${topArt.part})`,
        );
        sections.push(
            `3. What To Do Right Now\n1. Keep written proof of any violation of this right.\n2. Contact your District Legal Services Authority for free legal aid (Article 39A).\n3. You can seek protection from a High Court (Article 226) or the Supreme Court (Article 32).`,
        );
    }

    if (loopholes.length > 0) {
        const topLoop = loopholes[0];
        sections.push(
            `5. Key Exceptions & Safeguards\n${topLoop.title} (${topLoop.law}): ${topLoop.loopholeOrException}`,
        );
    }

    if (sections.length === 0) {
        return (
            `1. Law in Plain Words\n` +
            `We could not find an exact local match for "${prompt}". Try describing your situation simply — e.g., "someone stole my phone", "online UPI scam", "police arrested my brother", "landlord not returning deposit", "unpaid salary", "cheque bounced", "husband beating wife", or "officer asking for bribe".\n\n` +
            `2. Emergency & Legal Aid\n` +
            `Under Article 22 and Article 39A of the Constitution of India, every citizen has the right to a lawyer and free legal aid. Emergency: 112 | Cybercrime: 1930 | Women: 181 | Child: 1098 | Consumer: 1915.`
        );
    }

    sections.push(
        `Note: This is general Indian legal information for awareness, not formal legal advice. Consult a qualified advocate for your specific case.`,
    );

    return sections.join("\n\n");
}

async function saveSearchHistory(auth, payload) {
    try {
        return await saveSearchToUserVault(auth, {
            query: payload.query,
            lawTitle: payload.lawTitle,
            lawSection: payload.lawSection,
            response: payload.response,
            matched_plain_laws: payload.matchedPlainLaws,
            matched_articles: payload.matchedArticles,
            matched_crimes: payload.matchedCrimes,
            matched_loopholes: payload.matchedLoopholes,
        });
    } catch (err) {
        console.warn("Could not persist search history:", err.message);
        return null;
    }
}

export default async function handler(req, res) {
    try {
        if (req.method !== "POST") {
            return res.status(405).json({
                success: false,
                message: "Method Not Allowed",
            });
        }

        const auth = await verifyAuthRequestAsync(req);
        if (!auth?.phone && !auth?.uid) {
            return res.status(401).json({
                success: false,
                message: "Please sign in to search laws and save your history.",
            });
        }

        const cleanPrompt = String(req.body?.prompt || "").trim();
        const langCode = String(req.body?.lang || "en").trim();
        if (!cleanPrompt) {
            return res.status(400).json({
                success: false,
                message: "Please type your question or problem.",
            });
        }

        const plainLaws = findPlainLanguageLaws(cleanPrompt);
        const { articles, crimes, loopholes } =
            searchLegalKnowledge(cleanPrompt);

        const contextParts = [];
        if (plainLaws.length > 0) {
            contextParts.push(
                "Plain-Language Citizen Law Matches:\n" +
                    plainLaws
                        .map(
                            (p) =>
                                `- ${p.title} [${p.law}]: ${p.plainSummary} | Punishment: ${p.punishment}`,
                        )
                        .join("\n"),
            );
        }
        if (articles.length > 0) {
            contextParts.push(
                "Constitution of India Articles:\n" +
                    articles
                        .slice(0, 4)
                        .map((a) => `- ${a.article} (${a.title}): ${a.summary}`)
                        .join("\n"),
            );
        }
        if (crimes.length > 0) {
            contextParts.push(
                "Indian Criminal Law Reference:\n" +
                    crimes
                        .slice(0, 4)
                        .map(
                            (c) =>
                                `- ${c.crime} [${c.sections}]: ${c.details} | Punishment: ${c.punishment}`,
                        )
                        .join("\n"),
            );
        }
        if (loopholes.length > 0) {
            contextParts.push(
                "Key Exceptions & Constitutional Safeguards:\n" +
                    loopholes
                        .slice(0, 3)
                        .map(
                            (l) =>
                                `- ${l.title} (${l.law}): ${l.loopholeOrException}`,
                        )
                        .join("\n"),
            );
        }

        const userContent =
            contextParts.length > 0
                ? `Citizen's Question: ${cleanPrompt}\n\nMatched Legal References:\n${contextParts.join("\n\n")}`
                : `Citizen's Question: ${cleanPrompt}`;

        const systemInstruction = buildSystemInstruction(langCode);
        let answer = "";
        let source = "plain-knowledge";

        // 1. Primary AI engine: server-side Gemini (gemini-helium) via Interactions API
        const gemini = getGeminiClient();
        if (gemini) {
            try {
                const interaction = await gemini.interactions.create({
                    model: "gemini-helium",
                    input: userContent,
                    system_instruction: systemInstruction,
                    generation_config: { thinking_level: "low" },
                    store: false,
                });
                const text = interaction.output_text?.trim();
                if (text) {
                    answer = text;
                    source = "gemini-advocate";
                }
            } catch (geminiErr) {
                console.warn(
                    "Gemini request failed:",
                    geminiErr?.message || geminiErr,
                );
            }
        }

        // 2. Optional OpenAI fallback if configured and Gemini didn't return text
        if (!answer) {
            const apiKey =
                process.env.OPENAI_API_KEY ||
                process.env.NEXT_PUBLIC_OPENAI_API_KEY;
            if (apiKey && apiKey !== "your-openai-api-key") {
                try {
                    const openai = new OpenAI({ apiKey });
                    const chat = await openai.chat.completions.create({
                        messages: [
                            { role: "system", content: systemInstruction },
                            { role: "user", content: userContent },
                        ],
                        model: "gpt-3.5-turbo",
                        temperature: 0.25,
                    });
                    answer = chat.choices[0].message.content || "";
                    source = "openai-advocate";
                } catch {
                    // Fall through to structured local legal guide
                }
            }
        }

        // 3. Structured plain-language Constitution & Statutes fallback
        if (!answer) {
            answer = buildClearPlainResponse(
                cleanPrompt,
                plainLaws,
                articles,
                crimes,
                loopholes,
            );
            source = "plain-constitution-index";
        }

        const matchedPlain = plainLaws.slice(0, 3);
        const matchedArticles = articles.slice(0, 4);
        const matchedCrimes = crimes.slice(0, 4);
        const matchedLoopholes = loopholes.slice(0, 3);

        const primaryTitle =
            matchedPlain[0]?.title ||
            matchedCrimes[0]?.crime ||
            matchedArticles[0]?.title ||
            "General Indian Law Guidance";
        const primarySection =
            matchedPlain[0]?.law ||
            matchedCrimes[0]?.sections ||
            matchedArticles[0]?.article ||
            "Constitution of India";

        const savedEntry = await saveSearchHistory(auth, {
            query: cleanPrompt,
            lawTitle: primaryTitle,
            lawSection: primarySection,
            response: answer,
            matchedPlainLaws: matchedPlain,
            matchedArticles,
            matchedCrimes,
            matchedLoopholes,
        });

        return res.status(200).json({
            success: true,
            data: answer,
            matchedPlainLaws: matchedPlain,
            matchedArticles,
            matchedCrimes,
            matchedLoopholes,
            historyEntry: savedEntry,
            source,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message || String(error),
        });
    }
}
