import { searchLegalKnowledge } from "@/data/indianConstitution";
import { findPlainLanguageLaws } from "@/data/plainLanguageLaws";
import { verifyAuthRequestAsync } from "@/utils/auth";
import { saveSearchToUserVault } from "@/utils/userVault";
import { searchLawBook } from "@/lib/lawBookEngine";
import {
    formatGuideAsPlainText,
    generateGroundedLawGuide,
} from "@/lib/lawBookAI";

const MAX_PROMPT_CHARS = 1500;
const ALLOWED_LANGS = new Set(["en", "hi", "ta", "te", "kn", "ml", "bn"]);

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

        const rawPrompt =
            typeof req.body?.prompt === "string" ? req.body.prompt : "";
        const cleanPrompt = rawPrompt.trim().slice(0, MAX_PROMPT_CHARS);
        const requestedLang =
            typeof req.body?.lang === "string" ? req.body.lang.trim() : "en";
        const langCode = ALLOWED_LANGS.has(requestedLang) ? requestedLang : "en";

        if (!cleanPrompt) {
            return res.status(400).json({
                success: false,
                message: "Please type your question or problem.",
            });
        }

        // 1. Deterministic BM25 + exact-citation + transition crosswalk retrieval
        // from the unified Indian law book (679 entries across 102 Acts, pure .js).
        const lawBookResult = searchLawBook(cleanPrompt, { limit: 15 });
        const retrievedEntries = lawBookResult.results.map((r) => r.entry);
        const crosswalk = lawBookResult.crosswalk || [];

        // 2. Complement with citizen plain-language cards and curated crime/exception refs.
        const plainLaws = findPlainLanguageLaws(cleanPrompt);
        const { articles, crimes, loopholes } =
            searchLegalKnowledge(cleanPrompt);

        const extraContextParts = [];
        if (plainLaws.length > 0) {
            extraContextParts.push(
                "Plain-Language Citizen Law Matches:\n" +
                    plainLaws
                        .slice(0, 3)
                        .map(
                            (p) =>
                                `- ${p.title} [${p.law}]: ${p.plainSummary} | Punishment: ${p.punishment}`,
                        )
                        .join("\n"),
            );
        }
        if (crimes.length > 0) {
            extraContextParts.push(
                "Indian Criminal Law Summary:\n" +
                    crimes
                        .slice(0, 3)
                        .map(
                            (c) =>
                                `- ${c.crime} [${c.sections}]: ${c.details} | Punishment: ${c.punishment}`,
                        )
                        .join("\n"),
            );
        }
        if (loopholes.length > 0) {
            extraContextParts.push(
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

        // 3. Strictly grounded Gemini AI synthesis (gemini-helium via Interactions API).
        const { guide, aiUsed, aiError } = await generateGroundedLawGuide({
            query: cleanPrompt,
            retrievedEntries,
            crosswalk,
            extraContext: extraContextParts.join("\n\n"),
            lang: langCode,
        });

        const answer = formatGuideAsPlainText(guide);
        const source = aiUsed ? "gemini-lawbook-rag" : "lawbook-bm25-retrieval";

        const matchedPlain = plainLaws.slice(0, 3);
        const matchedArticles =
            articles.length > 0
                ? articles.slice(0, 4)
                : retrievedEntries
                      .filter((e) => e.sectionType === "article")
                      .slice(0, 4)
                      .map((e) => ({
                          article: e.citation || `Article ${e.articleNumber}`,
                          part: e.partTitle || e.part || "Constitution of India",
                          title: e.title,
                          summary: String(e.text || "")
                              .replace(/\s+/g, " ")
                              .trim()
                              .slice(0, 320),
                      }));
        const matchedCrimes = crimes.slice(0, 4);
        const matchedLoopholes = loopholes.slice(0, 3);

        const primaryTitle =
            guide.applicableProvisions?.[0]?.title ||
            matchedPlain[0]?.title ||
            matchedCrimes[0]?.crime ||
            matchedArticles[0]?.title ||
            "General Indian Law Guidance";
        const primarySection =
            guide.applicableProvisions?.[0]?.citation ||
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
            lawBookGuide: guide,
            crosswalk,
            directMatch: lawBookResult.directMatch,
            totalMatches: lawBookResult.totalMatches,
            modelUsed: guide.modelUsed,
            aiUsed,
            ...(aiError ? { aiError } : {}),
            historyEntry: savedEntry,
            source,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error?.message || "Failed to process legal query.",
        });
    }
}
