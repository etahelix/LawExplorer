import jwt from "jsonwebtoken";

const TOKEN_KEY = "lawexplorer_token";
const USER_KEY = "lawexplorer_user";

export function getJwtSecret() {
    return (
        process.env.JWT_SECRET ||
        process.env.NEXT_PUBLIC_ARGON_SECRET ||
        "Hello@World"
    );
}

export function signAuthToken(payload) {
    return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyAuthRequest(req) {
    try {
        const authHeader = req?.headers?.authorization || "";
        const token = authHeader.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : null;
        if (!token) return null;
        return jwt.verify(token, getJwtSecret());
    } catch {
        return null;
    }
}

export async function verifyAuthRequestAsync(req) {
    const authHeader = req?.headers?.authorization || "";
    const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;
    if (!token) return null;

    // 1. Check our app's OTP JWT
    const localUser = verifyAuthRequest(req);
    if (localUser?.phone || localUser?.uid) {
        return localUser;
    }

    // 2. Verify Firebase Google ID token via Google's public tokeninfo endpoint
    try {
        const resp = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`,
        );
        if (!resp.ok) return null;
        const payload = await resp.json();
        const projectId =
            process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
            "tidal-sum-511616-b0";
        if (payload?.aud && payload.aud !== projectId) {
            return null;
        }
        const uid = payload.user_id || payload.sub;
        if (!uid) return null;
        return {
            uid,
            phone: `google_${uid}`,
            email: payload.email || "",
            name: payload.name || payload.email || "Citizen",
            provider: "google",
        };
    } catch {
        return null;
    }
}

export function saveClientSession(token, user) {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(TOKEN_KEY, token);
        window.localStorage.setItem(USER_KEY, JSON.stringify(user || {}));
    } catch {
        // Ignore storage errors
    }
}

export function getClientSession() {
    if (typeof window === "undefined") return null;
    try {
        const token = window.localStorage.getItem(TOKEN_KEY);
        if (!token) return null;
        const rawUser = window.localStorage.getItem(USER_KEY);
        const user = rawUser ? JSON.parse(rawUser) : {};
        return { token, user };
    } catch {
        return null;
    }
}

export function clearClientSession() {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(USER_KEY);
    } catch {
        // Ignore storage errors
    }
}

export function getAuthHeaders() {
    const session = getClientSession();
    if (!session?.token) return {};
    return { Authorization: `Bearer ${session.token}` };
}
