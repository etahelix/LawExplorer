// Pure JavaScript grounded Gemini legal synthesis engine
// Ported from https://github.com/Surya-Narayanan-K-S/12.git (server.ts & internal/ai/gemini.go)

import { getGeminiClient } from "@/lib/gemini";
import { sanitizeHttpUrl } from "@/lib/lawBookEngine";

export const LAW_BOOK_GEMINI_MODEL = "gemini-helium";

const LANG_NAME_MAP = {
    en: "English",
    hi: "Hindi (हिन्दी)",
    ta: "Tamil (தமிழ்)",
    te: "Telugu (తెలుగు)",
    kn: "Kannada (ಕನ್ನಡ)",
    ml: "Malayalam (മലയാളം)",
    bn: "Bengali (বাংলা)",
};

const MAX_ID_CHARS = 80;

function safeString(raw, maxLen) {
    if (typeof raw !== "string") return "";
    return raw.trim().slice(0, maxLen);
}

function stripJsonFences(rawText) {
    let s = String(rawText || "").trim();
    if (s.startsWith("```json")) {
        s = s.slice(7);
    } else if (s.startsWith("```")) {
        s = s.slice(3);
    }
    if (s.endsWith("```")) {
        s = s.slice(0, -3);
    }
    return s.trim();
}

function parseJsonObjectFromText(rawText) {
    const cleaned = stripJsonFences(rawText);
    try {
        const parsed = JSON.parse(cleaned);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return parsed;
        }
    } catch {
        // Attempt substring recovery below
    }
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
        try {
            const parsed = JSON.parse(cleaned.slice(start, end + 1));
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                return parsed;
            }
        } catch {
            return null;
        }
    }
    return null;
}

function extractInteractionText(interaction) {
    let text = "";
    if (Array.isArray(interaction?.steps)) {
        for (const step of interaction.steps) {
            if (step?.type === "model_output" && Array.isArray(step.content)) {
                for (const part of step.content) {
                    if (part?.type === "text" && part.text) {
                        text += part.text;
                    }
                }
            }
        }
    }
    if (!text && typeof interaction?.output_text === "string") {
        text = interaction.output_text;
    }
    return text.trim();
}

async function callGeminiWithRetry(gemini, payload, maxAttempts = 2) {
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await gemini.interactions.create(payload);
        } catch (err) {
            lastError = err;
            const status = err?.status || err?.statusCode || 0;
            const transient = status === 429 || status === 503 || status === 504 || status === 0;
            if (!transient || attempt === maxAttempts) break;
            const delayMs = 350 * Math.pow(2, attempt - 1);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
    }
    throw lastError;
}

export function buildDeterministicLawGuide(query, retrievedEntries, crosswalk, noteText) {
    const provisions = retrievedEntries.slice(0, 8).map((e) => ({
        id: e.id,
        citation: e.citation || e.displayLabel || e.title,
        title: e.title,
        relevance:
            e.transitionNote ||
            (e.sourceType === "verbatim_pdf"
                ? "Verbatim bare-act match from the Constitution of India."
                : `Matched statutory summary from ${e.actShortName || e.actName || "Indian Law Corpus"}.`),
        actShortName: e.actShortName || "Constitution of India",
        sourceType: e.sourceType || "verbatim_pdf",
        enforcementStatus: e.enforcementStatus || e.status || "in_force",
        transitionNote: e.transitionNote || "",
        officialUrl: sanitizeHttpUrl(e.officialUrl),
    }));

    const notes = crosswalk.slice(0, 4).map(
        (m) =>
            `${m.fromAct} ${m.fromSection} -> ${m.toAct} ${m.toSection} (effective ${m.effectiveDate}): ${m.criticalWarning || "Updated statutory equivalent."}`,
    );

    if (provisions.some((p) => p.sourceType === "research_summary")) {
        notes.push(
            "Some entries are curated statutory summaries; verify exact bare-act text on India Code (indiacode.nic.in) before filing.",
        );
    }

    if (notes.length === 0) {
        notes.push("Check applicable state amendments and Gazette notifications before relying on a provision.");
    }

    return {
        query,
        summary:
            noteText ||
            (provisions.length > 0
                ? `Retrieved ${provisions.length} directly matching provision(s) from the Indian law book for "${query}".`
                : `No direct statutory provision matched "${query}". Try searching with an Article number, Act name, or plain description.`),
        applicableProvisions: provisions,
        remedies: [
            "Emergency help: 112 | Cybercrime fraud: 1930 | Women helpline: 181 | Childline: 1098 | Consumer helpline: 1915.",
            "Consult a qualified advocate or claim free legal aid through DLSA/NALSA under Article 39A of the Constitution.",
        ],
        stepByStepGuide: [
            {
                step: 1,
                title: "Verify Governing Statute & Date",
                description:
                    "Check whether the incident occurred before or after 1 July 2024 (BNS/BNSS/BSA transition; BNSS s. 531 saves earlier proceedings).",
                authorityOrForum: "India Code / Gazette of India",
            },
            {
                step: 2,
                title: "Preserve Evidence Properly",
                description:
                    "Keep receipts, screenshots, FIR copies, and electronic records. For post-1 July 2024 digital evidence, obtain a BSA Section 63 certificate.",
                authorityOrForum: "Investigating Officer / Trial Court",
            },
            {
                step: 3,
                title: "Approach the Right Legal Forum",
                description:
                    "File a Zero FIR/e-FIR, consumer complaint, civil suit, tribunal claim, or High Court/Supreme Court writ (Art. 226/32) as applicable.",
                authorityOrForum: "Police Station / Magistrate / Court / Tribunal",
            },
        ],
        requiredDocuments: [
            "Identity proof and chronological written summary of facts",
            "Relevant notices, contracts, receipts, or prior orders",
            "Digital records with BSA Section 63 (formerly IEA 65B) certification",
        ],
        limitationsAndNotes: notes,
        disclaimer:
            "Informational guidance grounded in Indian law book provisions; not formal legal advice. Consult a licensed advocate.",
        groundedCount: provisions.length,
        engine: "lawbook-js",
        modelUsed: "bm25-retrieval-only",
        generatedAt: new Date().toISOString(),
    };
}

/**
 * Generates a strictly grounded legal answer using Gemini (`gemini-helium`) via
 * `@google/genai` Interactions API and structured JSON schema.
 */
export async function generateGroundedLawGuide({
    query,
    retrievedEntries = [],
    crosswalk = [],
    extraContext = "",
    lang = "en",
}) {
    const langName = LANG_NAME_MAP[lang] || "English";
    const byId = new Map();
    for (const entry of retrievedEntries) {
        if (entry?.id) byId.set(entry.id, entry);
    }

    const gemini = getGeminiClient();
    if (!gemini) {
        const fallback = buildDeterministicLawGuide(
            query,
            retrievedEntries,
            crosswalk,
            "AI synthesis is currently unavailable because GEMINI_API_KEY is not configured on the server. Below are the exact retrieved provisions from the Indian law book.",
        );
        return { guide: fallback, aiUsed: false, aiError: "GEMINI_API_KEY not configured on server" };
    }

    const contextBlocks = retrievedEntries.slice(0, 12).map((entry) => {
        const srcLabel =
            entry.sourceType === "research_summary" ? "RESEARCH_SUMMARY" : "VERBATIM_PDF";
        const textSnippet = String(entry.text || "").replace(/\s+/g, " ").trim().slice(0, 1800);
        return [
            `ID: ${entry.id}`,
            `Citation: ${entry.citation || entry.displayLabel || entry.title}`,
            `Act: ${entry.actName || entry.actShortName || "Constitution of India"}`,
            `Provenance: ${srcLabel}`,
            `Status: ${entry.status || "active"}${entry.statusNote ? ` — ${entry.statusNote}` : ""}`,
            `Enforcement: ${entry.enforcementStatus || "in_force"}${entry.transitionNote ? ` — ${entry.transitionNote}` : ""}`,
            entry.equivalentProvision ? `Equivalent: ${entry.equivalentProvision}` : "",
            entry.officialUrl ? `Official URL: ${entry.officialUrl}` : "",
            `Title: ${entry.title}`,
            `Text: ${textSnippet}`,
        ]
            .filter(Boolean)
            .join("\n");
    });

    const crosswalkBlock =
        crosswalk.length > 0
            ? crosswalk
                  .map(
                      (m) =>
                          `- [${m.domain}] ${m.fromAct} ${m.fromSection} -> ${m.toAct} ${m.toSection} (effective ${m.effectiveDate}): ${m.criticalWarning || ""}`,
                  )
                  .join("\n")
            : "None directly matched.";

    const systemInstruction = [
        "You are LawExplorer, an Indian legal research assistant grounded STRICTLY in the provided statutory law book excerpts and legislative crosswalk.",
        `Write all citizen-facing prose (summary, relevance, remedies, stepByStepGuide, requiredDocuments, limitationsAndNotes) clearly in ${langName}, while keeping official section citations accurate (e.g., Article 21, BNS s. 103, BNSS s. 528, BSA s. 63).`,
        "Rules:",
        "1. Cite ONLY provision IDs that appear in the provided context inside applicableProvisions. Never invent IDs, section numbers, or case holdings.",
        "2. Distinguish provenance honestly: VERBATIM_PDF entries are verbatim from the official Constitution of India PDF; RESEARCH_SUMMARY entries are curated statutory summaries — explicitly note they should be verified on India Code (indiacode.nic.in).",
        "3. Respect enforcement status and transition traps strictly. Explicitly warn about major re-numberings (e.g., CrPC 482 Inherent Powers -> BNSS 528, NOT BNSS 482; CrPC 438 Anticipatory Bail -> BNSS 482; CrPC 154 -> BNSS 173; IEA 65B -> BSA 63; IPC 302 -> BNS 103; IPC 420 -> BNS 318(4); IPC 498A -> BNS 85; BNSS 531 saves pre-1 July 2024 proceedings).",
        "4. Never fabricate verbatim bare-act quotations for RESEARCH_SUMMARY statutes.",
        "5. Give practical, citizen-friendly steps referencing real forums and helplines (112 emergency, 1930 cybercrime, 181 women, 1098 child, 1915 consumer, Police/Magistrate, High Court Art. 226, Supreme Court Art. 32, Consumer Commission, NCLT, NGT, ICC/POSH, DLSA Art. 39A).",
        "6. Return strictly valid JSON matching the requested schema with no markdown fences.",
    ].join("\n");

    const inputPrompt = [
        `USER QUERY: ${query}`,
        "",
        "MATCHED LEGISLATIVE CROSSWALK / TRANSITION WARNINGS:",
        crosswalkBlock,
        "",
        "RETRIEVED STATUTORY PROVISIONS FROM LAW BOOK:",
        contextBlocks.join("\n\n---\n\n") || "No exact entries matched.",
        extraContext ? `\nADDITIONAL CITIZEN REFERENCE NOTES:\n${extraContext}` : "",
    ]
        .filter(Boolean)
        .join("\n");

    const schema = {
        type: "object",
        properties: {
            summary: { type: "string" },
            applicableProvisions: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        id: { type: "string" },
                        citation: { type: "string" },
                        title: { type: "string" },
                        relevance: { type: "string" },
                    },
                    required: ["id", "citation", "title", "relevance"],
                },
            },
            remedies: { type: "array", items: { type: "string" } },
            stepByStepGuide: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        step: { type: "number" },
                        title: { type: "string" },
                        description: { type: "string" },
                        authorityOrForum: { type: "string" },
                    },
                    required: ["step", "title", "description", "authorityOrForum"],
                },
            },
            requiredDocuments: { type: "array", items: { type: "string" } },
            limitationsAndNotes: { type: "array", items: { type: "string" } },
        },
        required: [
            "summary",
            "applicableProvisions",
            "remedies",
            "stepByStepGuide",
            "requiredDocuments",
            "limitationsAndNotes",
        ],
    };

    try {
        const schemaInstructionSuffix = [
            "",
            "Output ONLY a single valid JSON object (no markdown fences, no commentary) with these exact keys:",
            '- "summary": string (clear plain-language answer)',
            '- "applicableProvisions": array of { "id": string, "citation": string, "title": string, "relevance": string }',
            '- "remedies": array of strings',
            '- "stepByStepGuide": array of { "step": number, "title": string, "description": string, "authorityOrForum": string }',
            '- "requiredDocuments": array of strings',
            '- "limitationsAndNotes": array of strings',
        ].join("\n");

        let interaction;
        try {
            interaction = await callGeminiWithRetry(gemini, {
                model: LAW_BOOK_GEMINI_MODEL,
                store: false,
                system_instruction: systemInstruction,
                input: inputPrompt,
                response_format: {
                    type: "text",
                    mime_type: "application/json",
                    schema,
                },
            });
        } catch (firstErr) {
            const firstStatus = Number(firstErr?.status || firstErr?.statusCode || 0);
            if (firstStatus === 400) {
                interaction = await callGeminiWithRetry(gemini, {
                    model: LAW_BOOK_GEMINI_MODEL,
                    store: false,
                    system_instruction: systemInstruction + schemaInstructionSuffix,
                    input: inputPrompt,
                });
            } else {
                throw firstErr;
            }
        }

        const rawText = extractInteractionText(interaction);
        const parsed = parseJsonObjectFromText(rawText);
        if (!parsed) {
            throw new Error("AI model returned invalid structured JSON");
        }

        const safeProvisions = [];
        const rawProvisions = Array.isArray(parsed.applicableProvisions)
            ? parsed.applicableProvisions
            : [];
        for (const p of rawProvisions) {
            if (!p || typeof p !== "object") continue;
            const id = safeString(p.id, MAX_ID_CHARS);
            const matched = byId.get(id);
            if (!matched) continue;
            safeProvisions.push({
                id: matched.id,
                citation: matched.citation || matched.displayLabel || matched.title,
                title: matched.title,
                relevance: safeString(p.relevance, 600) || matched.subheading || matched.title,
                actShortName: matched.actShortName || "Constitution of India",
                sourceType: matched.sourceType || "verbatim_pdf",
                enforcementStatus: matched.enforcementStatus || matched.status || "in_force",
                transitionNote: matched.transitionNote || "",
                officialUrl: sanitizeHttpUrl(matched.officialUrl),
            });
        }

        if (safeProvisions.length === 0) {
            for (const e of retrievedEntries.slice(0, 4)) {
                safeProvisions.push({
                    id: e.id,
                    citation: e.citation || e.displayLabel || e.title,
                    title: e.title,
                    relevance: `Retrieved from ${e.actShortName || e.actName || "Indian Law Corpus"}.`,
                    actShortName: e.actShortName || "Constitution of India",
                    sourceType: e.sourceType || "verbatim_pdf",
                    enforcementStatus: e.enforcementStatus || e.status || "in_force",
                    transitionNote: e.transitionNote || "",
                    officialUrl: sanitizeHttpUrl(e.officialUrl),
                });
            }
        }

        const rawSteps = Array.isArray(parsed.stepByStepGuide) ? parsed.stepByStepGuide : [];
        const safeSteps = rawSteps
            .filter((s) => s && typeof s === "object")
            .map((s, idx) => ({
                step: typeof s.step === "number" && Number.isFinite(s.step) ? s.step : idx + 1,
                title: safeString(s.title, 180),
                description: safeString(s.description, 1000),
                authorityOrForum: safeString(s.authorityOrForum, 220),
            }))
            .filter((s) => s.title && s.description);

        const toStringList = (val, maxItems = 12) =>
            Array.isArray(val)
                ? val.map((v) => safeString(v, 500)).filter(Boolean).slice(0, maxItems)
                : [];

        const modelNotes = toStringList(parsed.limitationsAndNotes, 12);
        for (const cw of crosswalk.slice(0, 2)) {
            const note = `Crosswalk (${cw.fromAct} ${cw.fromSection} -> ${cw.toAct} ${cw.toSection}): ${cw.criticalWarning || ""}`.trim();
            if (!modelNotes.some((n) => n.includes(cw.toSection) && n.includes(cw.fromSection))) {
                modelNotes.push(note);
            }
        }

        return {
            aiUsed: true,
            aiError: "",
            guide: {
                query,
                summary: safeString(parsed.summary, 2000),
                applicableProvisions: safeProvisions,
                remedies: toStringList(parsed.remedies, 10),
                stepByStepGuide: safeSteps,
                requiredDocuments: toStringList(parsed.requiredDocuments, 12),
                limitationsAndNotes: modelNotes,
                disclaimer:
                    "Informational legal guidance grounded in retrieved Indian law book provisions; not formal legal advice. Verify statutory summaries on India Code (indiacode.nic.in) and consult a licensed advocate.",
                groundedCount: safeProvisions.length,
                engine: "lawbook-js",
                modelUsed: LAW_BOOK_GEMINI_MODEL,
                generatedAt: new Date().toISOString(),
            },
        };
    } catch (err) {
        const detail =
            err?.body ||
            err?.error?.message ||
            err?.cause?.message ||
            err?.message ||
            "Temporary AI service error";
        const message =
            typeof detail === "string" ? detail : JSON.stringify(detail);
        console.warn("[lawBookAI] Gemini generation failed:", message);
        const fallback = buildDeterministicLawGuide(
            query,
            retrievedEntries,
            crosswalk,
            retrievedEntries.length > 0
                ? `Here are the exact matching Indian law provisions for "${query}".`
                : `No direct provision matched "${query}". Try describing your issue in a few simple words or an Article/section number.`,
        );
        return { guide: fallback, aiUsed: false, aiError: message };
    }
}

export function formatGuideAsPlainText(guide) {
    if (!guide) return "";
    const blocks = [];

    if (guide.summary) {
        blocks.push(`1. Law in Plain Words\n${guide.summary}`);
    }

    if (Array.isArray(guide.applicableProvisions) && guide.applicableProvisions.length > 0) {
        const lines = guide.applicableProvisions.map((p) => {
            const tag = p.sourceType === "verbatim_pdf" ? "[Bare Act]" : "[Summary]";
            const transition = p.transitionNote ? ` — ${p.transitionNote}` : "";
            return `- ${p.citation} (${p.title}) ${tag}: ${p.relevance}${transition}`;
        });
        blocks.push(`2. Exact Law & Section\n${lines.join("\n")}`);
    }

    if (Array.isArray(guide.remedies) && guide.remedies.length > 0) {
        blocks.push(
            `3. Rights & Legal Remedies\n${guide.remedies.map((r, i) => `${i + 1}. ${r}`).join("\n")}`,
        );
    }

    if (Array.isArray(guide.stepByStepGuide) && guide.stepByStepGuide.length > 0) {
        const stepLines = guide.stepByStepGuide.map(
            (s, i) =>
                `${s.step || i + 1}. ${s.title} (${s.authorityOrForum}): ${s.description}`,
        );
        blocks.push(`4. What To Do Right Now\n${stepLines.join("\n")}`);
    }

    if (Array.isArray(guide.requiredDocuments) && guide.requiredDocuments.length > 0) {
        blocks.push(
            `5. Required Documents\n${guide.requiredDocuments.map((d) => `- ${d}`).join("\n")}`,
        );
    }

    if (Array.isArray(guide.limitationsAndNotes) && guide.limitationsAndNotes.length > 0) {
        blocks.push(
            `6. Transition Notes & Safeguards\n${guide.limitationsAndNotes.map((n) => `- ${n}`).join("\n")}`,
        );
    }

    if (guide.disclaimer) {
        blocks.push(`Note: ${guide.disclaimer}`);
    }

    return blocks.join("\n\n");
}
