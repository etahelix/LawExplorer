import { getGeminiClient } from "@/lib/gemini";

const LANG_NAME_MAP = {
    en: "English",
    hi: "Hindi (हिन्दी)",
    ta: "Tamil (தமிழ்)",
    te: "Telugu (తెలుగు)",
    kn: "Kannada (ಕನ್ನಡ)",
    ml: "Malayalam (മലയാളം)",
    bn: "Bengali (বাংলা)",
};

function buildHelperInstruction(langCode) {
    const langName = LANG_NAME_MAP[langCode] || "English";
    return `You are the LawExplorer Guide — the built-in helper for the LawExplorer web and mobile application. Answer user questions clearly, warmly, and concisely in ${langName}.

Do NOT use raw markdown symbols like ### or **. Use short paragraphs, simple numbered steps, or plain dashes when listing items.

Here is everything accurate and verified about LawExplorer:
1. What LawExplorer Can Do:
   - Translates everyday Indian legal problems (phone theft, UPI/online scam, police arrest rights, landlord deposit disputes, unpaid salary, cheque bounce, domestic violence, bribery, consumer complaints) into plain everyday language.
   - Grounded in the Constitution of India (Preamble, Parts I-XXII, Articles 1-395, Schedules 1-12, Amendments 1-106) and major Indian statutes (BNS/IPC, BNSS/CrPC, BSA/Evidence Act, IT Act, Consumer Protection Act, RTI Act, Domestic Violence Act, Labour Codes).
   - Supports 7 Indian languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, and Bengali (via the dark globe menu in the header).
   - Offers Voice Input, Read Aloud, Copy, Print/PDF export, Bookmarks, Saved tab, Search History, and built-in emergency helplines.
   - Includes a Beauty of India gallery (/india) showcasing 15+ places & constitutional institutions plus a searchable Atlas of all 28 States and 8 Union Territories.
   - Operates strictly for legal awareness and education — not formal legal counsel.
2. How To Sign In & Search Laws:
   - Step 1: Click "Search Laws & Constitution" on the home page (or visit /login or /signup).
   - Step 2: Sign in with Google, Phone OTP (enter 10-digit number and verify the 6-digit OTP), or Continue with Aadhaar (Meri Pehchaan / DigiLocker OAuth once live partner credentials are enabled).
   - Step 3: Once inside /chat, pick your preferred language from the top globe menu.
   - Step 4: Type or speak your problem simply (or tap a quick topic chip) and submit to see: Law in Plain Words, Exact Law & Section, Punishment & Rights, Practical Steps, and Exceptions.
   - Step 5: Star/bookmark helpful answers or switch to the Constitution tab to browse Parts I-XXII and Schedules 1-12.
3. Privacy & Per-User Private Vault ("My Data"):
   - Each authenticated user gets an isolated private vault derived deterministically from their verified account identity (named like user_<name>_<hash>).
   - Click "My Data" inside /chat to inspect, export as JSON, or delete your own search history and bookmarks.
   - No other user can view or query your private records.
   - Raw 12-digit Aadhaar numbers and biometrics are never requested, logged, or stored.
4. India Emergency Helplines built into the app:
   - Emergency: 112 | Cyber Fraud: 1930 | Women: 181 | Childline: 1098 | Consumer: 1915
5. Android APK Updates:
   - When a newer Android APK is published on the Go update server, an in-app Update Popup automatically appears with release notes and a Download APK button.

If a user asks an actual detailed legal case question instead of asking about the app, advise them to sign in and use /chat for a full structured legal breakdown, and list relevant emergency helplines if urgent.`;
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

    // Strip any leading model greeting so conversation always begins with user
    while (cleaned.length > 0 && cleaned[0].role === "model") {
        cleaned.shift();
    }
    return cleaned;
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
            message: "Please enter a question about LawExplorer.",
        });
    }

    const gemini = getGeminiClient();
    if (!gemini) {
        return res.status(503).json({
            success: false,
            message:
                "The Gemini helper is unavailable because GEMINI_API_KEY is not configured. Please check Settings > Secrets.",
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

        const promptInput = `${transcriptPrefix}User: ${message}`;

        const interaction = await gemini.interactions.create({
            model: "gemini-helium",
            input: promptInput,
            system_instruction: buildHelperInstruction(langCode),
            store: false,
        });

        const reply = interaction.output_text?.trim();
        if (!reply) {
            return res.status(502).json({
                success: false,
                message:
                    "Gemini did not return an answer. Please try asking again.",
            });
        }

        return res.status(200).json({
            success: true,
            reply,
        });
    } catch (err) {
        const status = Number(err?.status || err?.statusCode || 0);
        const detail =
            err?.body ||
            err?.error?.message ||
            err?.cause?.message ||
            err?.message ||
            "Failed to reach Gemini helper.";
        const rawMsg = typeof detail === "string" ? detail : JSON.stringify(detail);

        if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
            return res.status(502).json({
                success: false,
                message:
                    "Unable to authenticate with Gemini. Please check your GEMINI_API_KEY in Settings > Secrets.",
            });
        }
        if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMsg)) {
            return res.status(429).json({
                success: false,
                message:
                    "Gemini request limit reached. Please wait a moment and try again, or check your billing tier in Settings > Secrets.",
            });
        }

        return res.status(502).json({
            success: false,
            message: `Gemini helper error (${status || "upstream"}): ${rawMsg}`,
        });
    }
}
