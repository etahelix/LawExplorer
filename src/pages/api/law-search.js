// Pure JavaScript direct BM25 search endpoint over the unified Indian law book
// Ported from https://github.com/Surya-Narayanan-K-S/12.git (/api/search)

import { searchLawBook, sanitizeHttpUrl } from "@/lib/lawBookEngine";
import { LAW_BOOK_META } from "@/data/lawBookCorpus";

const MAX_QUERY_CHARS = 1500;
const MAX_LIMIT = 50;

function safeStr(val, maxLen = 120) {
    if (typeof val !== "string") return "";
    return val.trim().slice(0, maxLen);
}

export default function handler(req, res) {
    if (req.method === "GET") {
        return res.status(200).json({
            success: true,
            engine: "lawbook-js",
            meta: {
                title: LAW_BOOK_META?.title || "Unified Indian Laws Corpus",
                version: LAW_BOOK_META?.version || "2.0.0",
                totalEntries: LAW_BOOK_META?.totalEntries || 0,
                totalActs: LAW_BOOK_META?.totalActs || 0,
            },
        });
    }

    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            message: "Method Not Allowed",
        });
    }

    try {
        const query = safeStr(req.body?.query, MAX_QUERY_CHARS);
        const rawLimit = Number(req.body?.limit);
        const limit = Number.isFinite(rawLimit)
            ? Math.max(1, Math.min(MAX_LIMIT, Math.floor(rawLimit)))
            : 15;

        const filters = {
            act: safeStr(req.body?.act, 80) || undefined,
            category: safeStr(req.body?.category, 120) || undefined,
            sectionType: safeStr(req.body?.sectionType, 40) || undefined,
            sourceType: safeStr(req.body?.sourceType, 40) || undefined,
        };

        const searchResult = searchLawBook(query, { limit, filters });

        return res.status(200).json({
            success: true,
            engine: "lawbook-js",
            directMatch: searchResult.directMatch,
            totalMatches: searchResult.totalMatches,
            expandedTerms: searchResult.expandedTerms,
            crosswalk: searchResult.crosswalk,
            results: searchResult.results.map((item) => ({
                score: item.score,
                matchType: item.matchType,
                snippet: item.snippet,
                matchedTerms: item.matchedTerms,
                entry: {
                    id: item.entry.id,
                    citation: item.entry.citation,
                    title: item.entry.title,
                    actId: item.entry.actId || "constitution",
                    actShortName: item.entry.actShortName || "Constitution of India",
                    category: item.entry.category || "Constitutional & Public Governance",
                    sectionType: item.entry.sectionType,
                    sourceType: item.entry.sourceType || "verbatim_pdf",
                    enforcementStatus: item.entry.enforcementStatus || item.entry.status || "in_force",
                    transitionNote: item.entry.transitionNote || "",
                    pageStart: item.entry.pageStart || null,
                    pdfAppUrl: item.entry.pageStart ? `/constitution?page=${item.entry.pageStart}` : "/constitution",
                    officialUrl: sanitizeHttpUrl(item.entry.officialUrl),
                },
            })),
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err?.message || "Search failed.",
        });
    }
}
