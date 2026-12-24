import jwt from "jsonwebtoken";
import firebaseConfig from "../../firebase-applet-config.json";

const TOKEN_KEY = "lawexplorer_token";
const USER_KEY = "lawexplorer_user";
const FIREBASE_CERTS_URL =
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts = null;
let cachedCertsExpiry = 0;

function parseMaxAgeSeconds(cacheControl) {
    if (!cacheControl || typeof cacheControl !== "string") return 3600;
    const match = cacheControl.match(/max-age=(\d+)/i);
    if (!match) return 3600;
    const parsed = Number(match[1]);
    if (!Number.isFinite(parsed) || parsed <= 0) return 300;
    return Math.max(60, Math.min(parsed, 86400));
}

async function getFirebasePublicCerts(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && cachedCerts && now < cachedCertsExpiry) {
        return cachedCerts;
    }
    const resp = await fetch(FIREBASE_CERTS_URL);
    if (!resp.ok) {
        throw new Error(`Failed to fetch Firebase public certs (${resp.status})`);
    }
    const certs = await resp.json();
    const maxAgeSec = parseMaxAgeSeconds(resp.headers.get("cache-control"));
    cachedCerts = certs;
    cachedCertsExpiry = now + maxAgeSec * 1000;
    return certs;
}

function getFirebaseProjectId() {
    return (
        firebaseConfig?.projectId ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
        ""
    );
}

export async function verifyFirebaseIdToken(token) {
    if (!token || typeof token !== "string") return null;
    if (token.split(".").length !== 3) return null;

    const projectId = getFirebaseProjectId();
    if (!projectId) return null;

    const decodedComplete = jwt.decode(token, { complete: true });
    const header = decodedComplete?.header;
    if (!header || header.alg !== "RS256" || typeof header.kid !== "string") {
        return null;
    }

    let certs = await getFirebasePublicCerts(false);
    let cert = certs?.[header.kid];
    if (!cert) {
        certs = await getFirebasePublicCerts(true);
        cert = certs?.[header.kid];
    }
    if (!cert) return null;

    const issuer = `https://securetoken.google.com/${projectId}`;
    const payload = jwt.verify(token, cert, {
        algorithms: ["RS256"],
        audience: projectId,
        issuer,
    });

    const uid =
        typeof payload?.sub === "string" && payload.sub.trim()
            ? payload.sub.trim()
            : typeof payload?.user_id === "string" && payload.user_id.trim()
              ? payload.user_id.trim()
              : "";
    if (!uid || uid.length > 128) return null;

    return {
        uid,
        phone: `google_${uid}`,
        email: typeof payload.email === "string" ? payload.email : "",
        name:
            typeof payload.name === "string" && payload.name.trim()
                ? payload.name.trim()
                : typeof payload.email === "string" && payload.email
                  ? payload.email
                  : "Citizen",
        provider: "google",
    };
}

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

    // 1. Check our app's OTP / Aadhaar JWT
    const localUser = verifyAuthRequest(req);
    if (localUser?.phone || localUser?.uid) {
        return localUser;
    }

    // 2. Cryptographically verify Firebase Auth ID token (RS256 Google x509 certs)
    try {
        return await verifyFirebaseIdToken(token);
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
