import crypto from "crypto";
import {
    PRIMARY_PRODUCTION_ORIGIN,
    getAllowedOrigins,
    isOriginAllowed,
} from "@/config/domains";

// Meri Pehchaan / DigiLocker Requester API v2.4 (Sep 2026)
export const MERIPEHCHAAN_AUTHORIZE_URL =
    "https://digilocker.meripehchaan.gov.in/public/oauth2/1/authorize";
export const MERIPEHCHAAN_TOKEN_V2_URL =
    "https://digilocker.meripehchaan.gov.in/public/oauth2/2/token";
export const MERIPEHCHAAN_USER_URL =
    "https://digilocker.meripehchaan.gov.in/public/oauth2/1/user";
export const MERIPEHCHAAN_REVOKE_URL =
    "https://digilocker.meripehchaan.gov.in/public/oauth2/1/revoke";

export const STATE_COOKIE_NAME = "oauth_state_nonce";
export const SESSION_COOKIE_NAME = "oauth_session";

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;

const globalStore = globalThis;
const pendingStates =
    globalStore.__lawExplorerOAuthPendingStates ||
    (globalStore.__lawExplorerOAuthPendingStates = new Map());
const oauthSessions =
    globalStore.__lawExplorerOAuthSessions ||
    (globalStore.__lawExplorerOAuthSessions = new Map());

function resolveRequestOrigin(req) {
    if (!req?.headers) return null;
    const rawOrigin = req.headers.origin;
    if (rawOrigin && isOriginAllowed(rawOrigin)) {
        return new URL(rawOrigin).origin;
    }
    const rawHost = String(
        req.headers["x-forwarded-host"] || req.headers.host || "",
    )
        .split(",")[0]
        .trim();
    if (!rawHost) return null;
    const proto =
        String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() ||
        (rawHost.startsWith("localhost") || rawHost.startsWith("127.0.0.1")
            ? "http"
            : "https");
    const candidate = `${proto}://${rawHost}`;
    if (isOriginAllowed(candidate)) {
        return new URL(candidate).origin;
    }
    return null;
}

export function getAppUrl(req) {
    const fromRequest = resolveRequestOrigin(req);
    if (fromRequest) return fromRequest;

    const raw =
        process.env.APP_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
            : "") ||
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
        (process.env.NODE_ENV === "production"
            ? PRIMARY_PRODUCTION_ORIGIN
            : "http://localhost:3000");
    return String(raw).replace(/\/+$/, "");
}

export function getExpectedOrigin(req) {
    return new URL(getAppUrl(req)).origin;
}

export function getExpectedOrigins() {
    return getAllowedOrigins();
}

export function isAllowedRequestOrigin(originHeader) {
    return isOriginAllowed(originHeader);
}

export function getMeriPehchaanRedirectUri(req) {
    return `${getAppUrl(req)}/auth/callback`;
}

export function getMeriPehchaanConfig() {
    const clientId = (process.env.MERIPEHCHAAN_CLIENT_ID || "").trim();
    const clientSecret = (process.env.MERIPEHCHAAN_CLIENT_SECRET || "").trim();
    const rawServiceName = (
        process.env.MERIPEHCHAAN_SERVICE_NAME || "LawExplorer"
    ).trim();
    const serviceName =
        rawServiceName.replace(/[^A-Za-z0-9_ ]/g, "").trim() || "LawExplorer";
    return {
        clientId,
        clientSecret,
        serviceName,
        configured: Boolean(clientId && clientSecret),
    };
}

function sha256Hex(value) {
    return crypto.createHash("sha256").update(String(value), "utf8").digest("hex");
}

function base64UrlEncode(buffer) {
    return buffer
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
}

export function generatePkcePair() {
    // 48 random bytes -> 64 base64url chars (RFC 7636 requires 43..128 chars)
    const codeVerifier = base64UrlEncode(crypto.randomBytes(48));
    const challengeHash = crypto
        .createHash("sha256")
        .update(codeVerifier, "utf8")
        .digest();
    const codeChallenge = base64UrlEncode(challengeHash);
    return { codeVerifier, codeChallenge };
}

export function createMeriPehchaanState(flow = "signin") {
    const now = Date.now();
    for (const [key, entry] of pendingStates.entries()) {
        if (entry.expiresAt <= now) pendingStates.delete(key);
    }
    while (pendingStates.size >= MAX_PENDING_STATES) {
        const oldestKey = pendingStates.keys().next().value;
        if (!oldestKey) break;
        pendingStates.delete(oldestKey);
    }

    const state = crypto.randomBytes(32).toString("hex");
    const nonce = crypto.randomBytes(32).toString("hex");
    const { codeVerifier, codeChallenge } = generatePkcePair();

    pendingStates.set(state, {
        nonceHash: sha256Hex(nonce),
        codeVerifier,
        flow: flow === "signup" ? "signup" : "signin",
        expiresAt: now + STATE_TTL_MS,
    });

    return { state, nonce, codeChallenge };
}

export function consumeMeriPehchaanState(incomingState, cookieNonce) {
    if (!incomingState || !cookieNonce) return null;
    const entry = pendingStates.get(incomingState);
    if (!entry) return null;
    pendingStates.delete(incomingState); // Single-use CSRF defense
    if (entry.expiresAt <= Date.now()) return null;

    const expectedBuf = Buffer.from(entry.nonceHash, "utf8");
    const actualBuf = Buffer.from(sha256Hex(cookieNonce), "utf8");
    if (
        expectedBuf.length !== actualBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
        return null;
    }

    return { codeVerifier: entry.codeVerifier, flow: entry.flow };
}

export function saveMeriPehchaanSession(sessionData) {
    const now = Date.now();
    for (const [key, entry] of oauthSessions.entries()) {
        if (entry.expiresAt <= now) oauthSessions.delete(key);
    }
    while (oauthSessions.size >= MAX_SESSIONS) {
        const oldestKey = oauthSessions.keys().next().value;
        if (!oldestKey) break;
        oauthSessions.delete(oldestKey);
    }

    const sessionId = crypto.randomBytes(32).toString("hex");
    oauthSessions.set(sessionId, {
        ...sessionData,
        expiresAt: now + SESSION_TTL_MS,
    });
    return sessionId;
}

export function getMeriPehchaanSession(sessionId) {
    if (!sessionId || typeof sessionId !== "string") return null;
    const entry = oauthSessions.get(sessionId);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
        oauthSessions.delete(sessionId);
        return null;
    }
    return entry;
}

export function deleteMeriPehchaanSession(sessionId) {
    if (sessionId) oauthSessions.delete(sessionId);
}

export function parseCookies(cookieHeader = "") {
    const out = {};
    if (!cookieHeader) return out;
    const pairs = String(cookieHeader).split(";");
    for (const pair of pairs) {
        const idx = pair.indexOf("=");
        if (idx === -1) continue;
        const name = pair.slice(0, idx).trim();
        const val = pair.slice(idx + 1).trim();
        if (name) {
            try {
                out[name] = decodeURIComponent(val);
            } catch {
                out[name] = val;
            }
        }
    }
    return out;
}

export function buildCookieString(name, value, options = {}) {
    const parts = [`${name}=${encodeURIComponent(value || "")}`];
    parts.push(`Path=${options.path || "/"}`);
    if (typeof options.maxAge === "number") {
        parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
    }
    if (options.httpOnly !== false) parts.push("HttpOnly");
    if (options.secure !== false) parts.push("Secure");
    parts.push(`SameSite=${options.sameSite || "None"}`);
    return parts.join("; ");
}

export function buildPrivateTableName(displayName, userKey) {
    const safeName = String(displayName || "citizen")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 22);
    const shortHash = sha256Hex(userKey || "anonymous").slice(0, 8);
    return `user_${safeName || "citizen"}_${shortHash}`;
}

export function decodeJwtPayloadUnsafe(jwtToken) {
    try {
        const parts = String(jwtToken || "").split(".");
        if (parts.length !== 3) return null;
        const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const decoded = Buffer.from(padded, "base64").toString("utf8");
        return JSON.parse(decoded);
    } catch {
        return null;
    }
}

export function renderOAuthCallbackHtml(success, errorMessage) {
    const payload = success
        ? { type: "OAUTH_AUTH_SUCCESS" }
        : {
              type: "OAUTH_AUTH_ERROR",
              error: String(errorMessage || "Authentication failed").slice(0, 200),
          };
    const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
    const statusText = success
        ? "Aadhaar verification via Meri Pehchaan succeeded. Closing this window..."
        : "Verification could not be completed. You can close this window and try again.";

    return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Meri Pehchaan Verification</title></head>
  <body style="background:#080214;color:#f5f3ff;font-family:system-ui,sans-serif;padding:24px;text-align:center;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
