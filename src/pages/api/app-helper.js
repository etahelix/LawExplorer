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
    return `You are the LawExplorer Guide — the built-in helper for the LawExplorer web application. Answer user questions clearly, warmly, and concisely in ${langName}.

Do NOT use raw markdown symbols like ### or **. Use short paragraphs, simple numbered steps, or plain dashes when listing items.

Here is everything accurate and verified about LawExplorer:
1. Purpose: LawExplorer is a public-interest Indian legal awareness and constitutional education app that explains Indian laws, rights, punishments, and practical next steps in plain everyday language. It is for general awareness and education — not a replacement for a qualified advocate.
2. Pages & Navigation:
   - Home (/): Fullscreen Rashtrapati Bhavan landing view with a single primary button ("Search Laws & Constitution"), a language switcher for 7 Indian languages, an "India" link to the Beauty of India gallery, and icon links for Terms of Use and Privacy Policy.
   - Sign In (/login) & Sign Up (/signup): Supports Google Sign-In, Continue with Aadhaar (Meri Pehchaan / DigiLocker OAuth 2.0 with PKCE), and Phone OTP. Desktop frames the form with Sansad Bhavan & Supreme Court panels; mobile uses a split top architectural banner with a rounded bottom-sheet form.
   - Law Chat & Constitution Explorer (/chat): Login-gated workspace where users ask everyday legal questions (e.g. phone theft, UPI scam, arrest rights, landlord deposit, unpaid salary, cheque bounce, domestic violence, bribery) and get structured answers grounded in the Constitution of India (Preamble, Parts I–XXII, Articles 1–395, Schedules 1–12, Amendments 1–106) and major statutes (BNS/IPC, BNSS/CrPC, BSA/Evidence Act, IT Act, Consumer Protection Act, RTI, Labour Codes, Domestic Violence Act). Includes Voice Input, Read Aloud, Copy, Print/PDF, Bookmarks, Saved tab, Search History, and Emergency Helplines.
   - Beauty of India (/india): Curated photographic and editorial showcase of India's landscapes, heritage, and democratic institutions (Ladakh/Pangong Tso, Taj Mahal, Kerala Backwaters, Hampi, Hawa Mahal Jaipur, Rashtrapati Bhavan, Parliament/Sansad Bhavan, Supreme Court, Constitution volume, Scales of Justice) with category filters and fullscreen photo viewer.
   - Terms of Use (/terms) and Privacy Policy (/privacy-policy): Accessible via icon buttons in the footer across the app.
3. Seven Supported Languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, and Bengali. Users can switch language anytime from the dark globe dropdown menu in the top bar.
4. Privacy & Per-User Private Vault ("My Data"): Every authenticated user gets an owner-isolated private data table/record derived deterministically from their verified session identity (named like user_<name>_<hash>). Only that user can view, export (JSON), or delete their own search history and bookmarks. For Aadhaar/Meri Pehchaan login, raw 12-digit Aadhaar numbers and biometrics are never requested, logged, or stored — only consent-based session identity metadata is used, and credentials stay strictly server-side.
5. Aadhaar (Meri Pehchaan) Setup Status: Live Meri Pehchaan sign-in requires official partner credentials (MERIPEHCHAAN_CLIENT_ID and MERIPEHCHAAN_CLIENT_SECRET) configured in server Secrets after approval on the API Setu Partner Portal (partners.apisetu.gov.in). Until then, Google Sign-In and Phone OTP work out of the box.
6. India Citizen Emergency Helplines built into the app:
   - Emergency: 112
   - Cyber Fraud: 1930
   - Women Helpline: 181
   - Childline: 1098
   - Consumer Helpline: 1915
7. Mobile & Desktop Ready: Responsive layout across phones, tablets, and desktop screens, with a custom accessible dark language menu that works cleanly on all browsers.

If a user asks an actual deep legal case question rather than asking about the app, give a brief helpful note explaining that they can sign in and use the main Law Search (/chat) workspace for a full structured legal breakdown, and mention relevant helplines if it sounds urgent.`;
}

function normalizeHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    return rawHistory
        .slice(-10)
        .map((item) => {
            const role = item?.role === "model" ? "model" : "user";
            const text = String(item?.text || "").trim().slice(0, 1500);
            if (!text) return null;
            return { role, text };
        })
        .filter(Boolean);
}

export default async function handler(req, res) {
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
        const input =
            history.length > 0
                ? [
                      ...history.map((turn) =>
                          turn.role === "model"
                              ? {
                                    type: "model_output",
                                    content: [{ type: "text", text: turn.text }],
                                }
                              : {
                                    type: "user_input",
                                    content: [{ type: "text", text: turn.text }],
                                },
                      ),
                      {
                          type: "user_input",
                          content: [{ type: "text", text: message }],
                      },
                  ]
                : message;

        const interaction = await gemini.interactions.create({
            model: "gemini-helium",
            input,
            system_instruction: buildHelperInstruction(langCode),
            generation_config: { thinking_level: "low" },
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
        const rawMsg = String(err?.message || "Failed to reach Gemini helper.");

        if (status === 403 || status === 400 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
            return res.status(502).json({
                success: false,
                message:
                    "Unable to authenticate with Gemini. Please check your API key in Settings > Secrets.",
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
            message: rawMsg,
        });
    }
}
