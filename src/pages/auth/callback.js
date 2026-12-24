import {
    MERIPEHCHAAN_TOKEN_V2_URL,
    MERIPEHCHAAN_USER_URL,
    SESSION_COOKIE_NAME,
    STATE_COOKIE_NAME,
    buildCookieString,
    consumeMeriPehchaanState,
    decodeJwtPayloadUnsafe,
    getMeriPehchaanConfig,
    getMeriPehchaanRedirectUri,
    parseCookies,
    renderOAuthCallbackHtml,
    saveMeriPehchaanSession,
} from "@/lib/meripehchaan";
import { upsertVaultProfile } from "@/utils/userVault";

function sendHtml(res, statusCode, html, cookies = []) {
    res.statusCode = statusCode;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    if (cookies.length > 0) {
        res.setHeader("Set-Cookie", cookies);
    }
    res.end(html);
}

export async function getServerSideProps({ req, res, query }) {
    const cookies = parseCookies(req.headers?.cookie || "");
    const stateNonce = cookies[STATE_COOKIE_NAME];
    const clearStateCookie = buildCookieString(STATE_COOKIE_NAME, "", {
        path: "/auth/callback",
        maxAge: 0,
        httpOnly: true,
        secure: true,
        sameSite: "None",
    });

    const errorParam =
        typeof query?.error === "string" ? query.error : undefined;
    const errorDesc =
        typeof query?.error_description === "string"
            ? query.error_description
            : undefined;
    const code = typeof query?.code === "string" ? query.code : undefined;
    const state = typeof query?.state === "string" ? query.state : undefined;

    if (errorParam || !code || !state) {
        sendHtml(
            res,
            400,
            renderOAuthCallbackHtml(
                false,
                errorDesc || errorParam || "Missing authorization code or state.",
            ),
            [clearStateCookie],
        );
        return { props: {} };
    }

    const stateRecord = consumeMeriPehchaanState(state, stateNonce);
    if (!stateRecord) {
        sendHtml(
            res,
            400,
            renderOAuthCallbackHtml(
                false,
                "Invalid or expired verification state. Please try again.",
            ),
            [clearStateCookie],
        );
        return { props: {} };
    }

    const config = getMeriPehchaanConfig();
    if (!config.configured) {
        sendHtml(
            res,
            500,
            renderOAuthCallbackHtml(
                false,
                "Meri Pehchaan credentials are not configured on the server.",
            ),
            [clearStateCookie],
        );
        return { props: {} };
    }

    try {
        const redirectUri = getMeriPehchaanRedirectUri(req);
        const tokenBody = new URLSearchParams({
            grant_type: "authorization_code",
            code,
            client_id: config.clientId,
            client_secret: config.clientSecret,
            redirect_uri: redirectUri,
            code_verifier: stateRecord.codeVerifier,
        });

        const tokenResp = await fetch(MERIPEHCHAAN_TOKEN_V2_URL, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: tokenBody,
        });

        const tokenRaw = await tokenResp.text();
        let tokenData = {};
        try {
            tokenData = JSON.parse(tokenRaw);
        } catch {
            tokenData = {};
        }

        if (!tokenResp.ok || !tokenData.access_token) {
            sendHtml(
                res,
                400,
                renderOAuthCallbackHtml(
                    false,
                    tokenData.error_description ||
                        tokenData.error ||
                        "Could not exchange authorization code.",
                ),
                [clearStateCookie],
            );
            return { props: {} };
        }

        // Fetch verified user profile (never store raw 12-digit Aadhaar number)
        let profile = {};
        try {
            const userResp = await fetch(MERIPEHCHAAN_USER_URL, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${tokenData.access_token}`,
                    Accept: "application/json",
                },
            });
            if (userResp.ok) {
                profile = await userResp.json();
            }
        } catch {
            // Fall back to OpenID Connect id_token claims if available
        }

        const idClaims = tokenData.id_token
            ? decodeJwtPayloadUnsafe(tokenData.id_token) || {}
            : {};

        const digilockerid = String(
            profile.digilockerid ||
                idClaims.user_sso_id ||
                idClaims.sub ||
                tokenData.digilockerid ||
                "",
        ).trim();
        const name = String(
            profile.name || idClaims.given_name || idClaims.name || "Verified Citizen",
        )
            .trim()
            .slice(0, 120);
        const email = String(profile.email || idClaims.email || "").trim();
        const mobile = String(
            profile.mobile || idClaims.phone_number || "",
        ).trim();
        const eaadhaar = String(profile.eaadhaar || "Y").toUpperCase() === "N" ? "N" : "Y";
        const uid = `aadhaar_${digilockerid || Date.now()}`;

        const authIdentity = {
            uid,
            phone: mobile || uid,
            name,
            email,
            mobile,
            digilockerid,
            eaadhaar,
            provider: "aadhaar",
        };

        const vaultResult = upsertVaultProfile(authIdentity, {
            name,
            email,
            mobile,
            digilockerid,
            eaadhaar_verified: eaadhaar === "Y",
            provider: "aadhaar",
        });

        const sessionId = saveMeriPehchaanSession({
            user: {
                uid,
                name,
                email,
                mobile,
                digilockerid,
                eaadhaar,
                provider: "aadhaar",
                tableName: vaultResult?.vault?.tableName || "",
            },
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token || "",
        });

        const sessionCookie = buildCookieString(
            SESSION_COOKIE_NAME,
            sessionId,
            {
                path: "/",
                maxAge: 60 * 60 * 24 * 7,
                httpOnly: true,
                secure: true,
                sameSite: "None",
            },
        );

        sendHtml(res, 200, renderOAuthCallbackHtml(true), [
            clearStateCookie,
            sessionCookie,
        ]);
        return { props: {} };
    } catch (err) {
        console.error("Meri Pehchaan callback error:", err?.message || err);
        sendHtml(
            res,
            500,
            renderOAuthCallbackHtml(
                false,
                "Verification service encountered an error. Please try again.",
            ),
            [clearStateCookie],
        );
        return { props: {} };
    }
}

export default function OAuthCallbackPage() {
    return null;
}
