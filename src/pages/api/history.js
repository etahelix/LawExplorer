import { verifyAuthRequestAsync } from "@/utils/auth";
import {
    deleteUserVaultHistory,
    listUserVaultHistory,
    resolveUserVault,
    saveSearchToUserVault,
} from "@/utils/userVault";

export default async function handler(req, res) {
    const auth = await verifyAuthRequestAsync(req);
    if (!auth?.phone && !auth?.uid) {
        return res.status(401).json({
            success: false,
            message: "Please sign in to access your search history.",
        });
    }

    const vault = resolveUserVault(auth);

    try {
        if (req.method === "GET") {
            const history = await listUserVaultHistory(auth);
            return res.status(200).json({
                success: true,
                tableName: vault?.tableName || "",
                history,
            });
        }

        if (req.method === "POST") {
            const {
                query,
                lawTitle = "",
                lawSection = "",
                response = "",
                matchedPlainLaws = [],
                matchedArticles = [],
                matchedCrimes = [],
                matchedLoopholes = [],
            } = req.body || {};

            const cleanQuery = String(query || "").trim();
            if (!cleanQuery) {
                return res.status(400).json({
                    success: false,
                    message: "Search query is required.",
                });
            }

            const entry = await saveSearchToUserVault(auth, {
                query: cleanQuery,
                lawTitle,
                lawSection,
                response,
                matched_plain_laws: matchedPlainLaws,
                matched_articles: matchedArticles,
                matched_crimes: matchedCrimes,
                matched_loopholes: matchedLoopholes,
            });

            return res.status(201).json({
                success: true,
                tableName: vault?.tableName || "",
                entry,
            });
        }

        if (req.method === "DELETE") {
            const id = req.query?.id;
            const clearAll = req.query?.all === "true";

            if (clearAll) {
                await deleteUserVaultHistory(auth, null, true);
                return res.status(200).json({
                    success: true,
                    message: "Search history cleared from your private table.",
                });
            }

            if (!id) {
                return res.status(400).json({
                    success: false,
                    message: "History item id is required.",
                });
            }

            await deleteUserVaultHistory(auth, String(id), false);
            return res.status(200).json({
                success: true,
                message: "Search entry deleted from your private table.",
            });
        }

        return res.status(405).json({
            success: false,
            message: "Method Not Allowed",
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to update search history.",
        });
    }
}
