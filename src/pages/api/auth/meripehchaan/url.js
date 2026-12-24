import {
    MERIPEHCHAAN_AUTHORIZE_URL,
    STATE_COOKIE_NAME,
    buildCookieString,
    createMeriPehchaanState,
    getMeriPehchaanConfig,
    getMeriPehchaanRedirectUri,
} from "@/lib/meripehchaan";

export default function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    const config = getMeriPehchaanConfig();
    if (!config.configured) {
        return res.status(503).json({
            configured: false,
            redirectUri: getMeriPehchaanRedirectUri(req),
            error:
                "Aadhaar sign-in (Meri Pehchaan) is ready. Add MERIPEHCHAAN_CLIENT_ID and MERIPEHCHAAN_CLIENT_SECRET in Settings > Secrets to enable live login.",
        });
    }

    const flow = req.query?.flow === "signup" ? "signup" : "signin";
    const { state, nonce, codeChallenge } = createMeriPehchaanState(flow);
    const redirectUri = getMeriPehchaanRedirectUri(req);

    const params = new URLSearchParams({
        response_type: "code",
        client_id: config.clientId,
        redirect_uri: redirectUri,
        state,
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
        purpose: "Identity verification and private legal history",
        service_name: config.serviceName,
        scope: "openid",
        acr: "aadhaar",
    });

    if (flow === "signup") {
        params.set("dl_flow", "signup");
        params.set("amr", "aadhaar");
    }

    res.setHeader(
        "Set-Cookie",
        buildCookieString(STATE_COOKIE_NAME, nonce, {
            path: "/auth/callback",
            maxAge: 600,
            httpOnly: true,
            secure: true,
            sameSite: "None",
        }),
    );

    return res.status(200).json({
        configured: true,
        url: `${MERIPEHCHAAN_AUTHORIZE_URL}?${params.toString()}`,
    });
}
