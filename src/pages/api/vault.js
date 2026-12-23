import { verifyAuthRequestAsync } from "@/utils/auth";
import {
    deleteBookmarkFromUserVault,
    deleteUserVaultHistory,
    getUserVaultSnapshot,
    saveBookmarkToUserVault,
} from "@/utils/userVault";

export default async function handler(req, res) {
    // Strictly authenticate caller; table name is ALWAYS derived from verified identity
    const auth = await verifyAuthRequestAsync(req);
    if (!auth?.uid && !auth?.phone) {
        return res.status(401).json({
            success: false,
            message: "Please sign in to access your private data table.",
        });
    }

    try {
        if (req.method === "GET") {
            const snapshot = await getUserVaultSnapshot(auth);
            return res.status(200).json({
                success: true,
                vault: snapshot,
            });
        }

        if (req.method === "POST") {
            const { action, bookmark } = req.body || {};
            if (action === "save_bookmark" && bookmark?.title) {
                const record = saveBookmarkToUserVault(auth, bookmark);
                return res.status(201).json({ success: true, bookmark: record });
            }
            return res.status(400).json({
                success: false,
                message: "Invalid vault action.",
            });
        }

        if (req.method === "DELETE") {
            const kind = String(req.query?.kind || "");
            const id = req.query?.id ? String(req.query.id) : "";
            const all = req.query?.all === "true";

            if (kind === "bookmark" && id) {
                deleteBookmarkFromUserVault(auth, id);
                return res.status(200).json({ success: true });
            }

            if (kind === "history" || all) {
                await deleteUserVaultHistory(auth, id, all);
                return res.status(200).json({ success: true });
            }

            return res.status(400).json({
                success: false,
                message: "Specify kind=history or kind=bookmark.",
            });
        }

        return res.status(405).json({
            success: false,
            message: "Method Not Allowed",
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err?.message || "Unable to access private vault.",
        });
    }
}
