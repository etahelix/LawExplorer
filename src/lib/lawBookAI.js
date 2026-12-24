// Pure JavaScript PDF-grounded Gemini legal engine
// Grounds every answer in the complete 402-page Constitution of India PDF (May 2026)
// plus verified Central Act provisions (BNS/BNSS/BSA/IT/Consumer/Labour/Family/etc.).

import { getGeminiClient } from "@/lib/gemini";
import { getLawBookIndex, sanitizeHttpUrl } from "@/lib/lawBookEngine";

export const LAW_BOOK_GEMINI_MODEL = "gemini-helium";
export const CONSTITUTION_PDF_PATH =
    "/assets/aistudio/c9fe9c9b6840524844316f74bb1c556c_4c8e9368.pdf";

const BACKBONE_IDS = [
    "preamble",
    "art-14",
    "art-19",
    "art-21",
    "art-22",
    "art-32",
    "art-39a",
    "art-51a",
    "art-226",
    "art-300a",
];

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
    if (s.startsWith("```json")) s = s.slice(7);
    else if (s.startsWith("```")) s = s.slice(3);
    if (s.endsWith("```")) s = s.slice(0, -3);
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

function buildPdfLinks(entry) {
    const pageNum = Number(entry?.pageStart);
    if (Number.isFinite(pageNum) && pageNum >= 1 && pageNum <= 402) {
        return {
            pdfPage: pageNum,
            pdfAppUrl: `/constitution?page=${pageNum}`,
            directPdfUrl: `${CONSTITUTION_PDF_PATH}#page=${pageNum}`,
        };
    }
    return {
        pdfPage: null,
        pdfAppUrl: "/constitution",
        directPdfUrl: CONSTITUTION_PDF_PATH,
    };
}

/**
 * Ensures every single query — even unusual or conversational ones — always carries
 * verbatim passages from the Constitution of India PDF (May 2026).
 */
export function ensurePdfGroundedEntries(retrievedEntries = []) {
    const index = getLawBookIndex();
    const seen = new Set();
    const combined = [];

    for (const entry of retrievedEntries) {
        if (entry?.id && !seen.has(entry.id)) {
            seen.add(entry.id);
            combined.push(entry);
        }
    }

    // Guarantee at least 3 verbatim Constitution PDF excerpts are always in context
    const verbatimCount = combined.filter(
        (e) => e.sourceType === "verbatim_pdf" && e.pageStart,
    ).length;

    if (verbatimCount < 3 || combined.length < 5) {
        for (const id of BACKBONE_IDS) {
            if (combined.length >= 16) break;
            const entry = index.byId.get(id);
            if (entry && !seen.has(entry.id)) {
                seen.add(entry.id);
                combined.push(entry);
            }
        }
    }

    return combined;
}

export function buildDeterministicLawGuide(
    query,
    retrievedEntries,
    crosswalk,
    noteText,
) {
    const groundedEntries = ensurePdfGroundedEntries(retrievedEntries);
    const provisions = groundedEntries.slice(0, 8).map((e) => {
        const links = buildPdfLinks(e);
        const excerpt = String(e.text || "").replace(/\s+/g, " ").trim().slice(0, 320);
        return {
            id: e.id,
            citation: e.citation || e.displayLabel || e.title,
            title: e.title,
            relevance:
                excerpt ||
                e.transitionNote ||
                (e.sourceType === "verbatim_pdf"
                    ? "Verbatim provision from the Constitution of India PDF."
                    : `Statutory summary from ${e.actShortName || e.actName || "Indian Law Corpus"}.`),
            actShortName: e.actShortName || "Constitution of India",
            sourceType: e.sourceType || "verbatim_pdf",
            enforcementStatus: e.enforcementStatus || e.status || "in_force",
            transitionNote: e.transitionNote || "",
            officialUrl: sanitizeHttpUrl(e.officialUrl),
            pdfPage: links.pdfPage,
            pdfAppUrl: links.pdfAppUrl,
            directPdfUrl: links.directPdfUrl,
        };
    });

    const topEntry = provisions[0];
    const pdfSummaryRef = topEntry?.pdfPage
        ? ` See page ${topEntry.pdfPage} of the Constitution of India PDF for the verbatim text.`
        : "";

    const notes = crosswalk.slice(0, 4).map(
        (m) =>
            `${m.fromAct} ${m.fromSection} -> ${m.toAct} ${m.toSection} (effective ${m.effectiveDate}): ${m.criticalWarning || "Updated statutory equivalent."}`,
    );

    if (provisions.some((p) => p.sourceType === "research_summary")) {
        notes.push(
            "Statutory summaries of non-constitutional Central Acts should also be cross-checked on India Code (indiacode.nic.in) before formal filing.",
        );
    }

    if (notes.length === 0) {
        notes.push(
            "All constitutional citations link straight to the bundled 402-page Constitution of India PDF (As on 1st May, 2026).",
        );
    }

    return {
        query,
        summary:
            noteText ||
            `Grounded legal guidance for "${query}" from the Constitution of India PDF and Central Acts.${pdfSummaryRef}`,
        applicableProvisions: provisions,
        remedies: [
            "Constitutional Remedy: Approach the High Court under Article 226 (PDF) or the Supreme Court under Article 32 (PDF) for violation of Fundamental Rights.",
            "Free Legal Aid: Claim free legal representation through DLSA / NALSA under Article 39A of the Constitution.",
            "Helplines: Emergency 112 | Cyber/UPI Fraud 1930 | Women 181 | Childline 1098 | Consumer 1915.",
        ],
        stepByStepGuide: [
            {
                step: 1,
                title: "Verify the Exact Provision in the PDF",
                description: topEntry?.pdfPage
                    ? `Open page ${topEntry.pdfPage} of the Constitution of India PDF to read ${topEntry.citation} verbatim, and note whether any post-1 July 2024 BNS/BNSS/BSA transition applies.`
                    : "Review the matched Articles and Central Act sections listed below and confirm the incident date (BNSS s. 531 saves pre-1 July 2024 proceedings).",
                authorityOrForum: "Constitution of India PDF / India Code",
            },
            {
                step: 2,
                title: "Preserve Evidence Properly",
                description:
                    "Keep receipts, messages, screenshots, notices, and FIR copies. For electronic evidence produced after 1 July 2024, attach a BSA Section 63 certificate (formerly IEA Section 65B).",
                authorityOrForum: "Police / Investigating Officer / Court",
            },
            {
                step: 3,
                title: "File Before the Proper Forum",
                description:
                    "Approach the local Police Station (Zero FIR / e-FIR under BNSS s. 173), Consumer Commission, Civil Court, Tribunal, High Court (Art. 226), or Supreme Court (Art. 32).",
                authorityOrForum: "Police / Magistrate / High Court / Tribunal",
            },
        ],
        requiredDocuments: [
            "Identity proof and chronological written summary of facts",
            "Supporting receipts, agreements, notices, or prior orders",
            "Electronic records with BSA Section 63 certification",
        ],
        limitationsAndNotes: notes,
        disclaimer:
            "Informational legal guidance grounded in the bundled Constitution of India PDF (402 pages, May 2026) and Indian Central Acts. Not formal legal advice.",
        groundedCount: provisions.length,
        engine: "lawbook-js",
        modelUsed: "pdf-rag-retrieval",
        generatedAt: new Date().toISOString(),
    };
}

/**
 * Generates a strictly PDF-grounded legal answer for ANY user query using
 * Gemini (`gemini-helium`) via `@google/genai` Interactions API.
 */
export async function generateGroundedLawGuide({
    query,
    retrievedEntries = [],
    crosswalk = [],
    extraContext = "",
    lang = "en",
}) {
    const langName = LANG_NAME_MAP[lang] || "English";
    const groundedEntries = ensurePdfGroundedEntries(retrievedEntries);
    const byId = new Map();
    for (const entry of groundedEntries) {
        if (entry?.id) byId.set(entry.id, entry);
    }

    const gemini = getGeminiClient();
    if (!gemini) {
        const fallback = buildDeterministicLawGuide(
            query,
            groundedEntries,
            crosswalk,
            "",
        );
        return { guide: fallback, aiUsed: false };
    }

    const contextBlocks = groundedEntries.slice(0, 15).map((entry) => {
        const srcLabel =
            entry.sourceType === "research_summary"
                ? "CENTRAL_ACT_SUMMARY"
                : "CONSTITUTION_PDF_VERBATIM";
        const pageRef = entry.pageStart ? `PDF Page ${entry.pageStart}` : "N/A";
        const textSnippet = String(entry.text || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 1600);
        return [
            `ID: ${entry.id}`,
            `Citation: ${entry.citation || entry.displayLabel || entry.title}`,
            `PDF Page: ${pageRef}`,
            `Act: ${entry.actName || entry.actShortName || "Constitution of India"}`,
            `Provenance: ${srcLabel}`,
            `Status: ${entry.status || "active"}${entry.statusNote ? ` — ${entry.statusNote}` : ""}`,
            `Enforcement: ${entry.enforcementStatus || "in_force"}${entry.transitionNote ? ` — ${entry.transitionNote}` : ""}`,
            entry.equivalentProvision ? `Equivalent: ${entry.equivalentProvision}` : "",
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
        "You are NyayaPath, an expert Indian Constitutional & Legal AI assistant grounded strictly in the official 402-page Constitution of India PDF (As on 1st May, 2026, Sixth Pocket-Size Diglot Edition) and verified Indian Central Acts provided below.",
        `Write all citizen-facing prose clearly in ${langName}, keeping official citations exact (e.g., Constitution Art. 21, PDF p. 42, BNS s. 103, BNSS s. 528, BSA s. 63).`,
        "CRITICAL RULES:",
        "1. Answer ANY question the user asks — whether it is a specific crime, everyday problem, constitutional principle, rights inquiry, or broad/unusual question — by connecting it directly to the MOST relevant provisions in the provided PDF excerpts and Indian laws.",
        "2. Inside applicableProvisions, cite ONLY provision IDs that appear in the context below. Always include at least one CONSTITUTION_PDF_VERBATIM provision with its PDF page number when relevant.",
        "3. Quote or paraphrase the real law accurately from the provided excerpts, mention PDF page numbers in your summary (e.g., 'PDF p. 42'), and distinguish verbatim Constitution PDF text from curated Central Act summaries.",
        "4. Always alert the user to critical post-1 July 2024 criminal law re-numberings (IPC 302 -> BNS 103, IPC 420 -> BNS 318(4), IPC 498A -> BNS 85, CrPC 154 -> BNSS 173, CrPC 438 Anticipatory Bail -> BNSS 482, CrPC 482 Inherent Powers -> BNSS 528, IEA 65B -> BSA 63, BNSS 531 saves earlier proceedings).",
        "5. Give concrete, practical remedies, authorities/forums, required documents, and relevant helplines (112 emergency, 1930 cybercrime, 181 women, 1098 child, 1915 consumer, DLSA Art. 39A free legal aid).",
        "6. Never refuse a normal question with 'no match found'. Always educate the citizen using the closest applicable Constitutional Articles (e.g., Art. 14, 19, 21, 32, 39A, 51A, 226) and statutory laws.",
        "7. Return strictly valid JSON matching the requested schema with no markdown fences.",
    ].join("\n");

    const inputPrompt = [
        `USER QUESTION: ${query}`,
        "",
        "MATCHED LEGISLATIVE CROSSWALK / TRANSITION WARNINGS:",
        crosswalkBlock,
        "",
        "CONSTITUTION OF INDIA PDF (VERBATIM EXCERPTS) & CENTRAL ACTS:",
        contextBlocks.join("\n\n---\n\n"),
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
            '- "summary": string (clear plain-language legal answer citing Constitution PDF page numbers)',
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
            const links = buildPdfLinks(matched);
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
                pdfPage: links.pdfPage,
                pdfAppUrl: links.pdfAppUrl,
                directPdfUrl: links.directPdfUrl,
            });
        }

        if (safeProvisions.length === 0) {
            for (const e of groundedEntries.slice(0, 5)) {
                const links = buildPdfLinks(e);
                safeProvisions.push({
                    id: e.id,
                    citation: e.citation || e.displayLabel || e.title,
                    title: e.title,
                    relevance: `Grounded in ${e.actShortName || "Constitution of India"}${links.pdfPage ? ` (PDF p. ${links.pdfPage})` : ""}.`,
                    actShortName: e.actShortName || "Constitution of India",
                    sourceType: e.sourceType || "verbatim_pdf",
                    enforcementStatus: e.enforcementStatus || e.status || "in_force",
                    transitionNote: e.transitionNote || "",
                    officialUrl: sanitizeHttpUrl(e.officialUrl),
                    pdfPage: links.pdfPage,
                    pdfAppUrl: links.pdfAppUrl,
                    directPdfUrl: links.directPdfUrl,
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
                summary: safeString(parsed.summary, 2400),
                applicableProvisions: safeProvisions,
                remedies: toStringList(parsed.remedies, 10),
                stepByStepGuide: safeSteps,
                requiredDocuments: toStringList(parsed.requiredDocuments, 12),
                limitationsAndNotes: modelNotes,
                disclaimer:
                    "Informational legal guidance grounded in the official 402-page Constitution of India PDF (May 2026) and Indian Central Acts. Not formal legal advice.",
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
        const message = typeof detail === "string" ? detail : JSON.stringify(detail);
        console.warn("[lawBookAI] Gemini generation failed:", message);
        const fallback = buildDeterministicLawGuide(
            query,
            groundedEntries,
            crosswalk,
            "",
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
            const pdfTag = p.pdfPage ? ` [PDF p. ${p.pdfPage}]` : "";
            const transition = p.transitionNote ? ` — ${p.transitionNote}` : "";
            return `- ${p.citation} (${p.title})${pdfTag}: ${p.relevance}${transition}`;
        });
        blocks.push(`2. Exact Law & Constitution PDF Citations\n${lines.join("\n")}`);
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
