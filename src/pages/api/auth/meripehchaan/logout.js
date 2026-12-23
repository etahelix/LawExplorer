import {
    MERIPEHCHAAN_REVOKE_URL,
    SESSION_COOKIE_NAME,
    buildCookieString,
    deleteMeriPehchaanSession,
    getMeriPehchaanConfig,
    getMeriPehchaanSession,
    isAllowedRequestOrigin,
    parseCookies,
} from "@/lib/meripehchaan";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    // Strict CSRF origin check for SameSite=None cookie mutations
    if (!isAllowedRequestOrigin(req.headers?.origin)) {
        return res.status(403).json({ error: "Forbidden origin" });
    }

    const cookies = parseCookies(req.headers?.cookie || "");
    const sid = cookies[SESSION_COOKIE_NAME];
    const session = getMeriPehchaanSession(sid);

    if (session?.accessToken) {
        const config = getMeriPehchaanConfig();
        if (config.configured) {
            try {
                const basic = Buffer.from(
                    `${config.clientId}:${config.clientSecret}`,
                    "utf8",
                ).toString("base64");
                await fetch(MERIPEHCHAAN_REVOKE_URL, {
                    method: "POST",
                    headers: {
                        Authorization: `Basic ${basic}`,
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                    body: new URLSearchParams({
                        token: session.accessToken,
                        token_type_hint: "access_token",
                    }),
                });
            } catch {
                // Best-effort remote revocation
            }
        }
    }

    deleteMeriPehchaanSession(sid);
    res.setHeader(
        "Set-Cookie",
        buildCookieString(SESSION_COOKIE_NAME, "", {
            path: "/",
            maxAge: 0,
            httpOnly: true,
            secure: true,
            sameSite: "None",
        }),
    );

    return res.status(200).json({ ok: true });
}
