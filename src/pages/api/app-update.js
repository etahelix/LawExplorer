const SAFE_URL_PATTERN = /^(https?:\/\/|\/api\/app-update\/download)/i;

function sanitizeApkUrl(rawUrl, fallbackBase) {
    const clean = String(rawUrl || "").trim();
    if (!clean) return "";
    if (clean.startsWith("/api/app-update/download") && fallbackBase) {
        return `${fallbackBase.replace(/\/+$/, "")}${clean}`;
    }
    return SAFE_URL_PATTERN.test(clean) ? clean : "";
}

function parseSemver(version) {
    return String(version || "0.0.0")
        .replace(/^v/i, "")
        .split(".")
        .slice(0, 3)
        .map((n) => {
            const parsed = Number.parseInt(n, 10);
            return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
        });
}

function compareSemver(a, b) {
    const va = parseSemver(a);
    const vb = parseSemver(b);
    for (let i = 0; i < 3; i++) {
        if ((va[i] || 0) > (vb[i] || 0)) return 1;
        if ((va[i] || 0) < (vb[i] || 0)) return -1;
    }
    return 0;
}

export default async function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({
            success: false,
            message: "Method Not Allowed",
        });
    }

    const currentVersion =
        String(req.query?.current || "").trim() ||
        process.env.NEXT_PUBLIC_APP_VERSION ||
        "1.0.0";

    const goBase = String(process.env.GO_UPDATE_SERVER_URL || "").trim();
    res.setHeader("Cache-Control", "no-store");

    if (goBase) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        try {
            const target = `${goBase.replace(/\/+$/, "")}/api/app-update`;
            const response = await fetch(target, {
                method: "GET",
                signal: controller.signal,
            });
            clearTimeout(timeoutId);

            if (response.ok) {
                const data = await response.json();
                const latestVersion = String(data?.latestVersion || currentVersion).trim();
                const minVersion = String(data?.minVersion || "1.0.0").trim();
                const apkUrl = sanitizeApkUrl(data?.apkUrl, goBase);
                const updateAvailable =
                    Boolean(apkUrl) &&
                    (compareSemver(latestVersion, currentVersion) > 0 ||
                        compareSemver(minVersion, currentVersion) > 0 ||
                        Boolean(data?.forceUpdate));

                return res.status(200).json({
                    success: true,
                    connected: true,
                    source: "go-server",
                    currentVersion,
                    latestVersion,
                    minVersion,
                    forceUpdate:
                        Boolean(data?.forceUpdate) ||
                        compareSemver(minVersion, currentVersion) > 0,
                    updateAvailable,
                    apkUrl,
                    apkSizeLabel: String(data?.apkSizeLabel || ""),
                    publishedAt: String(data?.publishedAt || ""),
                    releaseNotes: Array.isArray(data?.releaseNotes)
                        ? data.releaseNotes.map((n) => String(n)).slice(0, 8)
                        : [],
                });
            }
        } catch {
            clearTimeout(timeoutId);
        }
    }

    // Optional direct env fallback if Go server isn't reachable yet
    const fallbackApk = sanitizeApkUrl(process.env.APP_APK_URL || "");
    const fallbackLatest = String(process.env.APP_LATEST_VERSION || currentVersion).trim();
    const fallbackMin = String(process.env.APP_MIN_VERSION || "1.0.0").trim();
    const fallbackForce =
        String(process.env.APP_FORCE_UPDATE || "false").toLowerCase() === "true";

    const updateAvailable =
        Boolean(fallbackApk) &&
        (compareSemver(fallbackLatest, currentVersion) > 0 ||
            compareSemver(fallbackMin, currentVersion) > 0 ||
            fallbackForce);

    return res.status(200).json({
        success: true,
        connected: false,
        source: "env-fallback",
        currentVersion,
        latestVersion: fallbackLatest,
        minVersion: fallbackMin,
        forceUpdate: fallbackForce,
        updateAvailable,
        apkUrl: fallbackApk,
        apkSizeLabel: "",
        publishedAt: String(process.env.APP_RELEASE_DATE || ""),
        releaseNotes: [],
    });
}
