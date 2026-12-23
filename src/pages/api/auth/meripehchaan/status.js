import {
    SESSION_COOKIE_NAME,
    getMeriPehchaanSession,
    parseCookies,
} from "@/lib/meripehchaan";
import { signAuthToken } from "@/utils/auth";
import { resolveUserVault } from "@/utils/userVault";

export default function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    const cookies = parseCookies(req.headers?.cookie || "");
    const sid = cookies[SESSION_COOKIE_NAME];
    const session = getMeriPehchaanSession(sid);

    if (!session?.user?.uid) {
        return res.status(200).json({ connected: false });
    }

    const vault = resolveUserVault(session.user);
    const safeUser = {
        uid: session.user.uid,
        name: session.user.name,
        email: session.user.email || "",
        mobile: session.user.mobile || "",
        eaadhaar: session.user.eaadhaar || "Y",
        provider: "aadhaar",
        tableName: vault?.tableName || session.user.tableName || "",
    };

    // Issue a short-lived app JWT (never exposing DigiLocker access/refresh tokens)
    const token = signAuthToken({
        uid: safeUser.uid,
        phone: safeUser.uid,
        name: safeUser.name,
        email: safeUser.email,
        provider: "aadhaar",
        eaadhaar: safeUser.eaadhaar,
        tableName: safeUser.tableName,
    });

    return res.status(200).json({
        connected: true,
        token,
        user: safeUser,
    });
}
