// Pure JavaScript BM25 + exact-citation + legal-synonym search engine
// Ported from https://github.com/Surya-Narayanan-K-S/12.git (server.ts & bm25.go)

import { LAW_BOOK_ENTRIES, LAW_BOOK_META } from "@/data/lawBookCorpus";
import { LAW_BOOK_CROSSWALK } from "@/data/lawBookCrosswalk";

const STOP_WORDS = new Set([
    "the", "and", "for", "that", "this", "with", "from", "have", "has", "had",
    "are", "was", "were", "will", "would", "shall", "may", "can", "could",
    "should", "not", "but", "what", "which", "when", "where", "who", "whom",
    "why", "how", "any", "all", "each", "every", "such", "than", "then",
    "into", "onto", "upon", "under", "over", "about", "also", "been", "being",
    "does", "did", "done", "its", "his", "her", "our", "your", "their",
    "there", "here", "must", "need", "like", "just", "very", "give", "tell",
    "explain", "know", "want", "please", "india", "indian", "constitution",
    "constitutional", "act", "law", "laws", "legal", "right", "rights",
    "rule", "rules", "section", "sec", "clause", "me", "my", "mine", "you", "we", "us",
    "they", "them", "he", "she", "it", "am", "is", "be", "do", "if", "when", "get", "got",
    "someone", "something", "anything", "help", "say", "said", "ask", "asked",
]);

const LEGAL_SYNONYMS = {
    police: ["arrest", "detention", "fir", "custody", "21", "22", "173", "bnss", "crpc", "magistrate", "bail"],
    cop: ["police", "arrest", "fir", "21", "22", "bnss"],
    cops: ["police", "arrest", "fir", "21", "22", "bnss"],
    officer: ["police", "public", "servant", "arrest", "22", "corruption", "bribe"],
    stop: ["arrest", "detention", "liberty", "21", "22", "movement", "19", "motor"],
    stopped: ["arrest", "detention", "liberty", "21", "22", "movement", "19", "motor"],
    check: ["search", "seizure", "privacy", "21", "arrest", "22", "bnss"],
    privacy: ["life", "liberty", "personal", "21", "dpdp", "data", "protection", "puttaswamy"],
    bail: ["arrest", "detention", "liberty", "custody", "482", "483", "438", "439", "bnss", "crpc", "anticipatory"],
    anticipatory: ["bail", "482", "438", "bnss", "crpc", "pre-arrest", "arrest"],
    quashing: ["quash", "inherent", "528", "482", "crpc", "bnss", "fir", "high", "court"],
    quash: ["quashing", "inherent", "528", "482", "crpc", "bnss", "fir"],
    arrest: ["detention", "custody", "magistrate", "22", "liberty", "bnss", "crpc", "bail", "fir"],
    detention: ["preventive", "detention", "article", "22", "habeas", "corpus"],
    writ: ["habeas", "corpus", "mandamus", "certiorari", "prohibition", "quo", "warranto", "32", "226", "pil"],
    pil: ["writ", "32", "226", "public", "interest", "litigation", "supreme", "high", "court"],
    speech: ["expression", "press", "media", "defamation", "19", "censorship", "sedition"],
    equality: ["discrimination", "14", "15", "16", "reservation", "ews", "equal"],
    reservation: ["scheduled", "castes", "tribes", "backward", "ews", "15", "16", "330", "332", "women"],
    education: ["school", "children", "21a", "45", "rte", "free", "compulsory"],
    emergency: ["352", "356", "360", "president", "proclamation", "suspension"],
    defection: ["tenth", "schedule", "disqualification", "102", "191", "party"],
    panchayat: ["gram", "sabha", "243", "eleventh", "municipalities"],
    municipality: ["municipal", "urban", "243p", "243w", "twelfth"],
    amendment: ["368", "parliament", "ratification"],
    property: ["300a", "acquisition", "land", "deprived", "rera", "transfer", "title"],
    citizenship: ["citizen", "migration", "overseas", "oci", "passport", "foreigners", "immigration"],
    murder: ["homicide", "302", "300", "103", "101", "death", "bns", "ipc", "killing"],
    homicide: ["murder", "culpable", "299", "300", "302", "304", "100", "101", "103", "105"],
    theft: ["stole", "stolen", "phone", "378", "379", "303", "snatching", "robbery", "bns", "ipc"],
    stole: ["theft", "stolen", "379", "303", "snatching", "robbery", "bns", "ipc"],
    stolen: ["theft", "379", "303", "snatching", "robbery", "bns", "ipc"],
    robbery: ["dacoity", "390", "392", "395", "309", "310", "bns"],
    cheating: ["fraud", "scam", "420", "415", "318", "dishonestly", "deceive", "bns", "ipc"],
    scam: ["upi", "fraud", "cheating", "cyber", "420", "318", "1930", "it"],
    upi: ["scam", "fraud", "cyber", "cheating", "it", "bank", "1930"],
    fraud: ["cheating", "420", "318", "forgery", "463", "misappropriation", "breach", "trust"],
    fir: ["173", "154", "zero", "efir", "cognizable", "police", "bnss", "crpc", "complaint"],
    zero: ["fir", "173", "efir", "bnss", "154", "crpc", "cognizable"],
    evidence: ["bsa", "iea", "63", "65b", "electronic", "certificate", "digital", "hash", "witness", "admissibility"],
    electronic: ["digital", "63", "65b", "bsa", "iea", "certificate", "cyber", "data", "record", "dpdp"],
    rape: ["sexual", "assault", "375", "376", "63", "64", "pocso", "consent", "bns", "ipc"],
    dowry: ["304b", "498a", "80", "85", "cruelty", "bns", "prohibition"],
    cruelty: ["498a", "85", "domestic", "violence", "dowry", "divorce", "bns"],
    domestic: ["pwdva", "protection", "officer", "498a", "85", "cruelty", "violence", "women", "181"],
    divorce: ["marriage", "cruelty", "maintenance", "alimony", "hindu", "special", "498a"],
    maintenance: ["alimony", "bnss", "144", "crpc", "125", "divorce", "domestic"],
    defamation: ["499", "500", "356", "reputation", "libel", "slander", "imputation"],
    sedition: ["124a", "152", "bns", "sovereignty"],
    cheque: ["bounce", "dishonour", "138", "negotiable", "instruments", "ni", "bank", "notice"],
    bounce: ["cheque", "dishonour", "138", "negotiable", "instruments", "ni"],
    contract: ["agreement", "breach", "damages", "indemnity", "specific", "relief", "arbitration"],
    arbitration: ["conciliation", "award", "dispute", "commercial", "contract", "mediation"],
    insolvency: ["bankruptcy", "ibc", "nclt", "cirp", "creditor", "debt", "liquidation"],
    company: ["companies", "director", "corporate", "shareholder", "csr", "nclt", "sebi", "llp"],
    tax: ["income", "gst", "cgst", "igst", "revenue", "tds", "265", "246a", "279a", "assessment", "customs"],
    gst: ["cgst", "igst", "246a", "279a", "indirect", "tax", "supply", "itc", "invoice", "council"],
    income: ["tax", "direct", "2025", "1961", "tds", "assessment", "return", "slab", "itr"],
    customs: ["import", "export", "duty", "tariff", "fema", "smuggling"],
    labour: ["wages", "worker", "employee", "salary", "epf", "esi", "gratuity", "industrial", "code", "factory"],
    wages: ["salary", "labour", "code", "50%", "minimum", "payment", "deduction", "gratuity", "bonus"],
    salary: ["wages", "labour", "code", "payment", "employer", "unpaid", "gratuity"],
    workplace: ["posh", "harassment", "sexual", "icc", "internal", "committee", "employee", "labour"],
    posh: ["workplace", "harassment", "sexual", "icc", "internal", "committee", "vishaka", "women"],
    harassment: ["posh", "workplace", "sexual", "354a", "509", "cruelty", "498a", "stalking"],
    maternity: ["benefit", "leave", "42", "women", "social", "security"],
    dpdp: ["data", "protection", "privacy", "personal", "breach", "fiduciary", "consent", "board"],
    data: ["dpdp", "protection", "privacy", "breach", "personal", "electronic", "it", "cyber"],
    cyber: ["it", "computer", "hacking", "phishing", "dpdp", "data", "online", "electronic", "intermediary"],
    telecom: ["telecommunications", "2023", "spectrum", "telegraph", "sim", "interception", "broadband"],
    copyright: ["ip", "intellectual", "trademark", "patent", "design", "infringement"],
    trademark: ["ip", "copyright", "patent", "brand", "infringement", "counterfeit"],
    patent: ["ip", "invention", "copyright", "trademark", "design"],
    consumer: ["complaint", "refund", "deficiency", "defect", "ecommerce", "redressal", "district", "commission"],
    refund: ["consumer", "complaint", "deficiency", "ecommerce", "rera", "builder", "delay"],
    builder: ["rera", "real", "estate", "homebuyer", "flat", "delay", "refund", "possession"],
    landlord: ["tenant", "rent", "deposit", "eviction", "lease", "transfer", "property"],
    deposit: ["landlord", "tenant", "rent", "eviction", "lease", "refund"],
    motor: ["vehicle", "accident", "challan", "driving", "mact", "traffic", "279", "rash"],
    aviation: ["vayuyan", "aircraft", "2024", "dgca", "airline", "flight", "civil"],
    immigration: ["foreigners", "2025", "visa", "passport", "overstay", "entry", "deportation", "oci"],
    foreigners: ["immigration", "2025", "visa", "passport", "overstay", "entry", "citizenship"],
    environment: ["pollution", "ngt", "forest", "wildlife", "green", "tribunal", "48a", "climate", "air", "water"],
    ngt: ["green", "tribunal", "environment", "pollution", "forest", "wildlife", "48a", "compensation"],
    pollution: ["air", "water", "environment", "ngt", "epa", "cpcb", "spcb", "noise"],
    rti: ["information", "transparency", "pio", "appeal", "cic", "sic", "public", "authority", "record"],
    appeal: ["rti", "cic", "high", "supreme", "132", "133", "134", "136", "slp", "limitation", "tribunal"],
    election: ["eci", "324", "326", "voter", "candidate", "rpa", "disqualification", "ballot", "campaign"],
    corruption: ["bribe", "lokpal", "pca", "public", "servant", "prevention", "money", "laundering", "pmla"],
    bribe: ["corruption", "lokpal", "pca", "public", "servant", "prevention"],
    pocso: ["child", "sexual", "abuse", "minor", "special", "court"],
    ndps: ["narcotic", "drugs", "psychotropic"],
    pmla: ["money", "laundering", "enforcement", "directorate", "attachment"],
    contempt: ["contempt", "court", "article", "129", "215"],
};

const ORDINAL_MAP = {
    first: "1", "1st": "1", second: "2", "2nd": "2", third: "3", "3rd": "3",
    fourth: "4", "4th": "4", fifth: "5", "5th": "5", sixth: "6", "6th": "6",
    seventh: "7", "7th": "7", eighth: "8", "8th": "8", ninth: "9", "9th": "9",
    tenth: "10", "10th": "10", eleventh: "11", "11th": "11", twelfth: "12", "12th": "12",
};

const ROMAN_VALUES = {
    i: "I", ii: "II", iii: "III", iv: "IV", iva: "IVA", v: "V", vi: "VI",
    vii: "VII", viii: "VIII", ix: "IX", ixa: "IXA", ixb: "IXB", x: "X",
    xi: "XI", xii: "XII", xiii: "XIII", xiv: "XIV", xiva: "XIVA", xv: "XV",
    xvi: "XVI", xvii: "XVII", xviii: "XVIII", xix: "XIX", xx: "XX", xxi: "XXI", xxii: "XXII",
};

const NAMED_ACT_PATTERNS = [
    { actId: "ipc-1860", shortRegex: /\b(?:ipc|indian\s+penal\s+code|penal\s+code)\b/i },
    { actId: "bns-2023", shortRegex: /\b(?:bns|bharatiya\s+nyaya\s+sanhita|nyaya\s+sanhita)\b/i },
    { actId: "bnss-2023", shortRegex: /\b(?:bnss|bharatiya\s+nagarik\s+suraksha\s+sanhita|nagarik\s+suraksha)\b/i },
    { actId: "crpc-1973", shortRegex: /\b(?:crpc|cr\.p\.c\.?|code\s+of\s+criminal\s+procedure)\b/i },
    { actId: "bsa-2023", shortRegex: /\b(?:bsa|bharatiya\s+sakshya\s+adhiniyam|sakshya\s+adhiniyam)\b/i },
    { actId: "iea-1872", shortRegex: /\b(?:iea|indian\s+evidence\s+act|evidence\s+act)\b/i },
    { actId: "ni-act-1881", shortRegex: /\b(?:ni\s+act|n\.i\.?\s*act|negotiable\s+instruments?)\b/i },
    { actId: "rti-2005", shortRegex: /\b(?:rti|right\s+to\s+information)\b/i },
    { actId: "cpc-1908", shortRegex: /\b(?:cpc|c\.p\.c\.?|code\s+of\s+civil\s+procedure)\b/i },
    { actId: "it-act-2000", shortRegex: /\b(?:it\s+act|i\.t\.?\s*act|information\s+technology\s+act)\b/i },
];

const NAMED_ACT_KEYWORD_BOOSTS = [
    { pattern: /\bposh\b|workplace\s+(?:sexual\s+)?harassment|\bicc\b/i, actIds: ["posh-2013"] },
    { pattern: /\bdpdp\b|personal\s+data\s+protection|data\s+protection\s+board|data\s+breach/i, actIds: ["dpdp-2023"] },
    { pattern: /\bcgst\b|\bigst\b|\bgst\b|goods\s+and\s+services\s+tax/i, actIds: ["cgst-2017", "igst-2017", "constitution-of-india"] },
    { pattern: /\bincome[\s-]*tax\s*(?:act\s*)?2025\b|\bnew\s+income[\s-]*tax\b/i, actIds: ["income-tax-2025", "income-tax-1961"] },
    { pattern: /\blabour\s+code\b|code\s+on\s+wages|\b50%\s*wage|basic\s+wages?\s+50/i, actIds: ["code-on-wages-2019", "industrial-relations-code-2020", "social-security-code-2020", "oshwc-code-2020"] },
    { pattern: /\bngt\b|national\s+green\s+tribunal/i, actIds: ["ngt-2010", "epa-1986"] },
    { pattern: /\bimmigration\b|\bforeigners\s*(?:act\s*)?2025\b|immigration\s+and\s+foreigners/i, actIds: ["immigration-foreigners-2025"] },
    { pattern: /\btelecom(?:munications?)?\s*(?:act\s*)?2023\b|\btelecommunications?\s+act\b/i, actIds: ["telecommunications-2023"] },
    { pattern: /\bvayuyan\b|bharatiya\s+vayuyan|\baviation\s*(?:act\s*)?2024\b/i, actIds: ["vayuyan-2024"] },
    { pattern: /\bconsumer\s+(?:protection|complaint|commission|forum|refund)\b/i, actIds: ["cpa-2019"] },
    { pattern: /\brera\b|real\s+estate\s+regulatory/i, actIds: ["rera-2016"] },
    { pattern: /\bpocso\b|protection\s+of\s+children\s+from\s+sexual/i, actIds: ["pocso-2012"] },
    { pattern: /\bpmla\b|money\s+laundering/i, actIds: ["pmla-2002"] },
    { pattern: /\bibc\b|insolvency\s+and\s+bankruptcy/i, actIds: ["ibc-2016"] },
    { pattern: /\bcheque\s+bounce\b|\bdishonour\s+of\s+cheque\b/i, actIds: ["ni-act-1881"] },
    { pattern: /\bzero\s+fir\b|\be-?fir\b/i, actIds: ["bnss-2023", "crpc-1973"] },
    { pattern: /\bupi\s+scam\b|\bonline\s+scam\b|\bcyber\s+(?:fraud|crime|scam)\b/i, actIds: ["it-act-2000", "bns-2023"] },
    { pattern: /\bdomestic\s+violence\b|\bdowry\b/i, actIds: ["pwdva-2005", "bns-2023"] },
    { pattern: /\bbribe\b|\bcorruption\b/i, actIds: ["pca-1988"] },
    { pattern: /\bsalary\b|\bunpaid\s+salary\b/i, actIds: ["code-on-wages-2019"] },
];

const YEAR_SKIP_SET = new Set([
    "1860", "1973", "1872", "2023", "2024", "2025", "2026", "2000", "2005", "1881", "1908", "1950",
]);

function tokenize(text) {
    if (!text) return [];
    const raw = String(text)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(/\s+/);
    const out = [];
    for (const tok of raw) {
        if (!tok) continue;
        if (tok.length === 1 && !/^\d$/.test(tok)) continue;
        out.push(tok);
    }
    return out;
}

function expandQueryTokens(baseTokens) {
    const seen = new Set();
    const searchTokens = [];
    const expandedTerms = [];
    for (const t of baseTokens) {
        if (STOP_WORDS.has(t)) continue;
        if (!seen.has(t)) {
            seen.add(t);
            searchTokens.push(t);
        }
        const syns = LEGAL_SYNONYMS[t];
        if (syns) {
            for (const s of syns) {
                if (!seen.has(s)) {
                    seen.add(s);
                    searchTokens.push(s);
                    expandedTerms.push(s);
                }
            }
        }
    }
    if (searchTokens.length === 0) {
        for (const t of baseTokens) {
            if (!seen.has(t)) {
                seen.add(t);
                searchTokens.push(t);
            }
        }
    }
    return { searchTokens, expandedTerms };
}

function extractCitationPrefix(token) {
    return String(token || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
}

function normalizeSectionKey(raw) {
    return String(raw || "")
        .trim()
        .toLowerCase()
        .replace(/\(.*?\)/g, "")
        .replace(/[^0-9a-z-]/g, "")
        .replace(/^-+|-+$/g, "");
}

function buildSnippet(text, terms) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (clean.length <= 280) return clean;
    const lower = clean.toLowerCase();
    let bestIdx = -1;
    for (const term of terms) {
        if (!term || term.length < 2) continue;
        const idx = lower.indexOf(term.toLowerCase());
        if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
            bestIdx = idx;
        }
    }
    if (bestIdx === -1) return `${clean.slice(0, 277).trimEnd()}...`;
    const start = Math.max(0, bestIdx - 80);
    const end = Math.min(clean.length, start + 280);
    const prefix = start > 0 ? "..." : "";
    const suffix = end < clean.length ? "..." : "";
    return `${prefix}${clean.slice(start, end).trim()}${suffix}`;
}

export function sanitizeHttpUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    try {
        const parsed = new URL(raw.trim());
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
            return parsed.toString();
        }
        return "";
    } catch {
        return "";
    }
}

class LawBookIndex {
    constructor() {
        this.meta = LAW_BOOK_META;
        this.entries = LAW_BOOK_ENTRIES;
        this.crosswalk = Array.isArray(LAW_BOOK_CROSSWALK?.mappings)
            ? LAW_BOOK_CROSSWALK.mappings
            : [];
        this.byId = new Map();
        this.byArticle = new Map();
        this.byPart = new Map();
        this.byActNum = new Map();
        this.docs = [];
        this.df = new Map();
        this.avgDocLen = 1;
        this.build();
    }

    build() {
        let totalLen = 0;

        for (const raw of this.entries) {
            const entry = {
                ...raw,
                citation:
                    raw.citation ||
                    raw.displayLabel ||
                    (raw.articleNumber ? `Article ${raw.articleNumber}` : raw.title),
            };
            this.byId.set(entry.id, entry);

            if (entry.articleNumber) {
                this.byArticle.set(extractCitationPrefix(entry.articleNumber), entry);
            }
            if (entry.part) {
                const pKey = String(entry.part).toUpperCase();
                if (!this.byPart.has(pKey)) this.byPart.set(pKey, []);
                this.byPart.get(pKey).push(entry);
            }
            if (entry.actId && entry.number) {
                const key = `${entry.actId}:${normalizeSectionKey(entry.number)}`;
                if (!this.byActNum.has(key)) this.byActNum.set(key, []);
                this.byActNum.get(key).push(entry);
            }

            const tf = new Map();
            let docLen = 0;
            const addField = (val, weight) => {
                if (!val) return;
                const text = Array.isArray(val) ? val.join(" ") : String(val);
                const toks = tokenize(text);
                for (const tok of toks) {
                    tf.set(tok, (tf.get(tok) || 0) + weight);
                    docLen += weight;
                }
            };

            addField(entry.title, 4.0);
            addField(entry.citation, 4.0);
            addField(entry.displayLabel, 4.5);
            addField(entry.number, 3.5);
            addField(entry.articleNumber, 3.5);
            addField(entry.actShortName, 3.5);
            addField(entry.actName, 2.5);
            addField(entry.equivalentProvision, 3.0);
            addField(entry.topics, 3.0);
            addField(entry.keywords, 2.8);
            addField(entry.category, 2.2);
            addField(entry.chapterTitle, 2.0);
            addField(entry.partTitle, 2.0);
            addField(entry.subheading, 2.0);
            addField(entry.transitionNote, 2.0);
            addField(entry.statusNote, 1.4);
            addField(entry.text, 1.0);
            addField(entry.amendmentNotes, 0.6);

            const seenToks = new Set(tf.keys());
            for (const tok of seenToks) {
                this.df.set(tok, (this.df.get(tok) || 0) + 1);
            }

            totalLen += docLen;
            this.docs.push({
                entry,
                tf,
                length: Math.max(1, docLen),
                lowerTitle: String(entry.title || "").toLowerCase(),
                lowerCombined: [
                    entry.title,
                    entry.citation,
                    entry.actShortName,
                    entry.actName,
                    entry.subheading,
                    entry.text,
                    entry.transitionNote,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase(),
            });
        }

        this.avgDocLen = Math.max(1, totalLen / Math.max(1, this.docs.length));
    }

    matchesFilters(entry, filters) {
        if (!filters) return true;
        if (filters.act && entry.actId !== filters.act) return false;
        if (filters.category && entry.category !== filters.category) return false;
        if (filters.sectionType && entry.sectionType !== filters.sectionType) return false;
        if (filters.sourceType && entry.sourceType !== filters.sourceType) return false;
        return true;
    }

    extractDirectLookup(query) {
        const exactIds = [];
        const actBoostSet = new Set();
        const sectionNumSet = new Set();
        const seenIds = new Set();

        const pushId = (id) => {
            if (id && this.byId.has(id) && !seenIds.has(id)) {
                seenIds.add(id);
                exactIds.push(id);
            }
        };
        const pushActNum = (actId, num) => {
            const key = `${actId}:${normalizeSectionKey(num)}`;
            const matches = this.byActNum.get(key) || [];
            for (const m of matches) pushId(m.id);
        };

        const trimmed = String(query || "").trim();
        const isTrapCrpc482 =
            /\bcr\.?p\.?c\.?\s*(?:s\.?|sec\.?|section)?\s*482\b/i.test(trimmed) ||
            /\b482\s*cr\.?p\.?c\.?\b/i.test(trimmed);
        const isTrapBnss482 =
            /\bbnss\s*(?:s\.?|sec\.?|section)?\s*482\b/i.test(trimmed) ||
            /\b482\s*bnss\b/i.test(trimmed);

        if (/\bpreamble\b/i.test(trimmed)) pushId("preamble");

        const artRegex = /\b(?:articles?|arts?\.?)\s*(\d{1,3}(?:-[A-Z]|[A-Z]{1,2})?)\b/gi;
        let m;
        while ((m = artRegex.exec(trimmed)) !== null) {
            const hit = this.byArticle.get(extractCitationPrefix(m[1]));
            if (hit) pushId(hit.id);
        }

        const partRegex = /\bpart\s+([ivx]+[a-b]?|\d{1,2}[a-b]?)\b/gi;
        while ((m = partRegex.exec(trimmed)) !== null) {
            const roman = ROMAN_VALUES[m[1].toLowerCase()];
            if (roman) {
                const list = this.byPart.get(roman) || [];
                for (const item of list.slice(0, 3)) pushId(item.id);
            }
        }

        const schedRegex =
            /\b(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th|seventh|7th|eighth|8th|ninth|9th|tenth|10th|eleventh|11th|twelfth|12th|\d{1,2})\s+schedule\b|\bschedule\s+(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|\d{1,2})\b/gi;
        while ((m = schedRegex.exec(trimmed)) !== null) {
            const word = (m[1] || m[2] || "").toLowerCase();
            const num = ORDINAL_MAP[word] || word;
            if (num) pushId(`schedule-${num}`);
        }

        for (const rule of NAMED_ACT_PATTERNS) {
            if (rule.shortRegex.test(trimmed)) {
                actBoostSet.add(rule.actId);
                const forwardRe = new RegExp(
                    `(?:${rule.shortRegex.source})\\s*(?:,|-|\\s)*(?:s\\.|sec\\.?|section)?\\s*(\\d{1,3}[a-z]{0,2})`,
                    "gi",
                );
                let fm;
                while ((fm = forwardRe.exec(trimmed)) !== null) {
                    const sec = fm[1];
                    if (!YEAR_SKIP_SET.has(sec)) {
                        sectionNumSet.add(sec.toLowerCase());
                        pushActNum(rule.actId, sec);
                    }
                }
                const reverseRe = new RegExp(
                    `\\b(\\d{1,3}[a-z]{0,2})\\s*(?:of\\s+(?:the\\s+)?)?(?:${rule.shortRegex.source})`,
                    "gi",
                );
                let rm;
                while ((rm = reverseRe.exec(trimmed)) !== null) {
                    const sec = rm[1];
                    if (!YEAR_SKIP_SET.has(sec)) {
                        sectionNumSet.add(sec.toLowerCase());
                        pushActNum(rule.actId, sec);
                    }
                }
            }
        }

        // Critical re-numbering trap handling (CrPC 482 -> BNSS 528, CrPC 438 -> BNSS 482, IEA 65B -> BSA 63)
        if (isTrapCrpc482) {
            actBoostSet.add("bnss-2023");
            actBoostSet.add("crpc-1973");
            pushActNum("bnss-2023", "528");
            pushId("crpc-1973-overview");
        }
        if (isTrapBnss482) {
            actBoostSet.add("bnss-2023");
            pushActNum("bnss-2023", "482");
        }
        if (/\bcr\.?p\.?c\.?\s*(?:s\.?|sec\.?|section)?\s*438\b|\b438\s*cr\.?p\.?c\.?\b/i.test(trimmed)) {
            actBoostSet.add("bnss-2023");
            pushActNum("bnss-2023", "482");
        }
        if (/\bcr\.?p\.?c\.?\s*(?:s\.?|sec\.?|section)?\s*439\b|\b439\s*cr\.?p\.?c\.?\b/i.test(trimmed)) {
            actBoostSet.add("bnss-2023");
            pushActNum("bnss-2023", "483");
        }
        if (/\bcr\.?p\.?c\.?\s*(?:s\.?|sec\.?|section)?\s*154\b|\b154\s*cr\.?p\.?c\.?\b/i.test(trimmed)) {
            actBoostSet.add("bnss-2023");
            pushActNum("bnss-2023", "173");
        }
        if (/\b(?:iea|evidence(?:\s+act)?)\s*(?:s\.?|sec\.?|section)?\s*65\s*b\b|\b65\s*b\b/i.test(trimmed)) {
            actBoostSet.add("bsa-2023");
            pushActNum("bsa-2023", "63");
        }

        for (const boost of NAMED_ACT_KEYWORD_BOOSTS) {
            if (boost.pattern.test(trimmed)) {
                for (const aid of boost.actIds) actBoostSet.add(aid);
            }
        }

        return {
            exactIds,
            actBoosts: Array.from(actBoostSet),
            sectionNums: Array.from(sectionNumSet),
            isTrapCrpc482,
            isTrapBnss482,
        };
    }

    matchCrosswalk(query) {
        const lower = String(query || "").toLowerCase();
        const toks = tokenize(query).filter((t) => !STOP_WORDS.has(t));
        const scored = [];
        for (const cw of this.crosswalk) {
            const hay = `${cw.domain} ${cw.fromAct} ${cw.fromSection} ${cw.toAct} ${cw.toSection} ${cw.criticalWarning || ""}`.toLowerCase();
            let hits = 0;
            for (const tok of toks) {
                if (tok.length >= 2 && hay.includes(tok)) hits += 1;
            }
            if (lower.includes("482") && (cw.fromSection === "482" || cw.toSection === "482")) {
                hits += 4;
            }
            if (lower.includes("65b") && (cw.fromSection === "65B" || cw.toSection === "63")) {
                hits += 4;
            }
            if (lower.includes("302") && cw.fromSection === "302") hits += 4;
            if (lower.includes("420") && cw.fromSection === "420") hits += 4;
            if (hits >= 2) scored.push({ cw, hits });
        }
        scored.sort((a, b) => b.hits - a.hits);
        return scored.slice(0, 6).map((x) => x.cw);
    }

    search(query, options = {}) {
        const cleanQuery = String(query || "").trim().slice(0, 1500);
        const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(options.limit) || 10)));
        const filters = options.filters || null;
        const crosswalk = this.matchCrosswalk(cleanQuery);

        if (!cleanQuery) {
            const items = this.entries
                .filter((e) => this.matchesFilters(e, filters))
                .slice(0, safeLimit)
                .map((entry) => ({
                    entry,
                    score: 1,
                    matchType: "topic_match",
                    snippet: buildSnippet(entry.text, []),
                    matchedTerms: [],
                }));
            return {
                results: items,
                totalMatches: items.length,
                directMatch: false,
                expandedTerms: [],
                crosswalk,
            };
        }

        const baseTokens = tokenize(cleanQuery);
        const { searchTokens, expandedTerms } = expandQueryTokens(baseTokens);
        const baseTokenSet = new Set(baseTokens.filter((t) => !STOP_WORDS.has(t)));
        const lookup = this.extractDirectLookup(cleanQuery);
        const exactIdSet = new Set(lookup.exactIds);
        const actBoostSet = new Set(lookup.actBoosts);
        const lowerQuery = cleanQuery.toLowerCase();

        const k1 = 1.5;
        const b = 0.75;
        const N = Math.max(1, this.docs.length);
        const scored = [];
        const seen = new Set();

        for (let idx = 0; idx < lookup.exactIds.length; idx++) {
            const id = lookup.exactIds[idx];
            const entry = this.byId.get(id);
            if (!entry || !this.matchesFilters(entry, filters)) continue;
            if (
                lookup.isTrapCrpc482 &&
                !lookup.isTrapBnss482 &&
                entry.actId === "bnss-2023" &&
                String(entry.number || "").startsWith("482")
            ) {
                continue;
            }
            seen.add(entry.id);
            let boostScore = 100 - idx * 1.5;
            if (entry.actId && actBoostSet.has(entry.actId)) boostScore += 25;
            if (entry.status === "active") boostScore += 4;
            if (entry.sourceType === "verbatim_pdf") boostScore += 2;
            if (lookup.isTrapCrpc482 && entry.actId === "bnss-2023" && String(entry.number || "").startsWith("528")) {
                boostScore += 40;
            }
            if (lookup.isTrapBnss482 && entry.actId === "bnss-2023" && String(entry.number || "").startsWith("482")) {
                boostScore += 40;
            }
            scored.push({
                entry,
                score: Number(boostScore.toFixed(2)),
                matchType: "exact_citation",
                snippet: buildSnippet(entry.text, [...baseTokens, ...searchTokens]),
                matchedTerms: baseTokens.slice(0, 6),
            });
        }

        for (const doc of this.docs) {
            if (seen.has(doc.entry.id)) continue;
            if (!this.matchesFilters(doc.entry, filters)) continue;

            const isPenalizedTrap =
                lookup.isTrapCrpc482 &&
                !lookup.isTrapBnss482 &&
                doc.entry.actId === "bnss-2023" &&
                String(doc.entry.number || "").startsWith("482");

            let score = 0;
            const matched = [];
            for (const tok of searchTokens) {
                const tfVal = doc.tf.get(tok);
                if (!tfVal) continue;
                const dfVal = this.df.get(tok) || 1;
                const idf = Math.log(1 + (N - dfVal + 0.5) / (dfVal + 0.5));
                const denom = tfVal + k1 * (1 - b + (b * doc.length) / this.avgDocLen);
                const weight = baseTokenSet.has(tok) ? 1.0 : 0.42;
                score += weight * idf * ((tfVal * (k1 + 1)) / denom);
                if (matched.length < 8) matched.push(tok);
            }

            if (doc.entry.actId && actBoostSet.has(doc.entry.actId)) {
                score += score > 0 ? 14.0 : 10.0;
                if (doc.entry.sectionType === "statute") score += 5.0;
            }
            if (lowerQuery.length >= 4 && doc.lowerCombined.includes(lowerQuery)) score += 10.0;
            if (lowerQuery.length >= 4 && doc.lowerTitle.includes(lowerQuery)) score += 8.0;
            if (doc.entry.actId && exactIdSet.has(doc.entry.id)) score += 50.0;
            if (score > 0 && doc.entry.status === "active") score += 0.3;
            if (isPenalizedTrap) score = Math.min(score, 0.5);

            if (score > 0.2) {
                scored.push({
                    entry: doc.entry,
                    score: Number(score.toFixed(2)),
                    matchType: matched.length > 0 ? "keyword_bm25" : "topic_match",
                    snippet: buildSnippet(doc.entry.text, matched.length > 0 ? matched : baseTokens),
                    matchedTerms: matched,
                });
            }
        }

        scored.sort((a, b) => {
            if (a.matchType === "exact_citation" && b.matchType !== "exact_citation") return -1;
            if (b.matchType === "exact_citation" && a.matchType !== "exact_citation") return 1;
            return b.score - a.score;
        });

        return {
            results: scored.slice(0, safeLimit),
            totalMatches: scored.length,
            directMatch: lookup.exactIds.length > 0,
            expandedTerms,
            crosswalk,
        };
    }
}

let cachedIndex = null;

export function getLawBookIndex() {
    if (!cachedIndex) {
        cachedIndex = new LawBookIndex();
    }
    return cachedIndex;
}

export function searchLawBook(query, options = {}) {
    return getLawBookIndex().search(query, options);
}
