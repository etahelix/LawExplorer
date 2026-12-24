export const PRIMARY_PRODUCTION_DOMAIN = "lawexplorer-ochre.vercel.app";
export const PRIMARY_PRODUCTION_ORIGIN = `https://${PRIMARY_PRODUCTION_DOMAIN}`;

export const BUILTIN_ALLOWED_ORIGINS = [
    PRIMARY_PRODUCTION_ORIGIN,
    `https://www.${PRIMARY_PRODUCTION_DOMAIN}`,
    "https://lawexplorer-git-main-etahelix.vercel.app",
    "https://ais-dev-fske62sxq37wcskjeiufuz-132172619170.asia-southeast1.run.app",
    "https://ais-pre-fske62sxq37wcskjeiufuz-132172619170.asia-southeast1.run.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
];

function normalizeOrigin(value) {
    if (!value || typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
    try {
        return new URL(withProtocol).origin;
    } catch {
        return null;
    }
}

export function getAllowedOrigins() {
    const origins = new Set(BUILTIN_ALLOWED_ORIGINS);

    const singleCandidates = [
        process.env.APP_URL,
        process.env.NEXT_PUBLIC_APP_URL,
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
        process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
            : "",
    ];

    for (const candidate of singleCandidates) {
        const origin = normalizeOrigin(candidate);
        if (origin) origins.add(origin);
    }

    const listCandidates = [
        process.env.ALLOWED_ORIGINS,
        process.env.NEXT_PUBLIC_ALLOWED_DOMAINS,
    ];

    for (const rawList of listCandidates) {
        if (!rawList) continue;
        for (const item of String(rawList).split(",")) {
            const origin = normalizeOrigin(item);
            if (origin) origins.add(origin);
        }
    }

    return Array.from(origins);
}

export function getAllowedHostnames() {
    const hosts = new Set();
    for (const origin of getAllowedOrigins()) {
        try {
            hosts.add(new URL(origin).hostname.toLowerCase());
        } catch {
            // Ignore malformed entry
        }
    }
    hosts.add(PRIMARY_PRODUCTION_DOMAIN);
    return Array.from(hosts);
}

export function isOriginAllowed(originOrUrl) {
    const normalized = normalizeOrigin(originOrUrl);
    if (!normalized) return false;
    return getAllowedOrigins().includes(normalized);
}
