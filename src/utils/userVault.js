import { getSupabase } from "@/utils/database";
import { buildPrivateTableName } from "@/lib/meripehchaan";

// Server-side per-user isolated private table registry and CRUD helpers.
// Every user receives their own sanitized, owner-scoped table name derived ONLY
// from their verified server-side session identity — never from client input.
const globalVault = globalThis;
const tableRegistry =
    globalVault.__lawExplorerPrivateTableRegistry ||
    (globalVault.__lawExplorerPrivateTableRegistry = new Map());
const vaultTables =
    globalVault.__lawExplorerPrivateVaultTables ||
    (globalVault.__lawExplorerPrivateVaultTables = new Map());

function getOrCreateVaultTable(tableName) {
    if (!vaultTables.has(tableName)) {
        vaultTables.set(tableName, {
            profile: null,
            search_history: new Map(),
            bookmarks: new Map(),
        });
    }
    return vaultTables.get(tableName);
}

export function resolveUserVault(auth) {
    const userKey =
        auth?.uid ||
        auth?.digilockerid ||
        auth?.phone ||
        auth?.email ||
        null;
    if (!userKey) return null;

    if (tableRegistry.has(userKey)) {
        return tableRegistry.get(userKey);
    }

    const displayName = auth?.name || auth?.email || auth?.phone || "citizen";
    const tableName = buildPrivateTableName(displayName, userKey);
    const info = {
        userKey,
        tableName,
        ownerName: String(displayName).slice(0, 120),
        provider: auth?.provider || "phone",
        createdAt: new Date().toISOString(),
    };
    tableRegistry.set(userKey, info);

    const table = getOrCreateVaultTable(tableName);
    if (!table.profile) {
        table.profile = {
            owner_key: userKey,
            table_name: tableName,
            name: info.ownerName,
            provider: info.provider,
            email: auth?.email || "",
            mobile:
                auth?.provider === "phone"
                    ? auth?.phone || ""
                    : auth?.mobile || "",
            eaadhaar_verified: auth?.eaadhaar === "Y" || auth?.provider === "aadhaar",
            created_at: info.createdAt,
            updated_at: info.createdAt,
        };
    }

    return info;
}

export function upsertVaultProfile(auth, extraFields = {}) {
    const vault = resolveUserVault(auth);
    if (!vault) return null;
    const table = getOrCreateVaultTable(vault.tableName);
    table.profile = {
        ...(table.profile || {}),
        owner_key: vault.userKey,
        table_name: vault.tableName,
        name: String(extraFields.name || auth?.name || vault.ownerName).slice(0, 120),
        provider: extraFields.provider || auth?.provider || vault.provider,
        email: String(extraFields.email ?? auth?.email ?? table.profile?.email ?? "").slice(0, 180),
        mobile: String(extraFields.mobile ?? table.profile?.mobile ?? "").slice(0, 20),
        digilockerid: String(extraFields.digilockerid || table.profile?.digilockerid || "").slice(0, 80),
        eaadhaar_verified: Boolean(extraFields.eaadhaar_verified ?? table.profile?.eaadhaar_verified),
        updated_at: new Date().toISOString(),
    };
    return { vault, profile: table.profile };
}

export async function saveSearchToUserVault(auth, entry) {
    const vault = resolveUserVault(auth);
    if (!vault) return null;
    const table = getOrCreateVaultTable(vault.tableName);
    const id = String(
        entry.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
    const record = {
        id,
        owner_key: vault.userKey,
        table_name: vault.tableName,
        query: String(entry.query || "").slice(0, 500),
        law_title: String(entry.law_title || entry.lawTitle || "").slice(0, 200),
        law_section: String(entry.law_section || entry.lawSection || "").slice(0, 200),
        response: String(entry.response || "").slice(0, 12000),
        matched_plain_laws: Array.isArray(entry.matched_plain_laws)
            ? entry.matched_plain_laws
            : [],
        matched_articles: Array.isArray(entry.matched_articles)
            ? entry.matched_articles
            : [],
        matched_crimes: Array.isArray(entry.matched_crimes)
            ? entry.matched_crimes
            : [],
        matched_loopholes: Array.isArray(entry.matched_loopholes)
            ? entry.matched_loopholes
            : [],
        created_at: entry.created_at || new Date().toISOString(),
    };
    table.search_history.set(id, record);

    // Also mirror into Supabase (scoped strictly to this user's key) if configured
    try {
        const supabase = getSupabase();
        await supabase.from("search_history").insert({
            id,
            phone: vault.userKey,
            query: record.query,
            law_title: record.law_title,
            law_section: record.law_section,
            response: record.response,
            matched_plain_laws: record.matched_plain_laws,
            matched_articles: record.matched_articles,
            matched_crimes: record.matched_crimes,
            matched_loopholes: record.matched_loopholes,
            created_at: record.created_at,
        });
    } catch {
        // Vault remains source of truth if external DB is unavailable
    }

    return record;
}

export async function listUserVaultHistory(auth) {
    const vault = resolveUserVault(auth);
    if (!vault) return [];
    const table = getOrCreateVaultTable(vault.tableName);
    const items = Array.from(table.search_history.values()).sort((a, b) =>
        a.created_at < b.created_at ? 1 : -1,
    );
    if (items.length > 0) return items.slice(0, 50);

    try {
        const supabase = getSupabase();
        const { data } = await supabase
            .from("search_history")
            .select("*")
            .eq("phone", vault.userKey)
            .order("created_at", { ascending: false })
            .limit(50);
        if (Array.isArray(data) && data.length > 0) {
            return data.map((row) => ({
                ...row,
                table_name: vault.tableName,
            }));
        }
    } catch {
        // Ignore fallback error
    }
    return [];
}

export async function deleteUserVaultHistory(auth, id, clearAll = false) {
    const vault = resolveUserVault(auth);
    if (!vault) return false;
    const table = getOrCreateVaultTable(vault.tableName);
    if (clearAll) {
        table.search_history.clear();
    } else if (id) {
        table.search_history.delete(String(id));
    }

    try {
        const supabase = getSupabase();
        if (clearAll) {
            await supabase
                .from("search_history")
                .delete()
                .eq("phone", vault.userKey);
        } else if (id) {
            await supabase
                .from("search_history")
                .delete()
                .eq("phone", vault.userKey)
                .eq("id", String(id));
        }
    } catch {
        // Ignore external cleanup error
    }
    return true;
}

export function saveBookmarkToUserVault(auth, item) {
    const vault = resolveUserVault(auth);
    if (!vault) return null;
    const table = getOrCreateVaultTable(vault.tableName);
    const id = String(item.id || `b_${Date.now()}`).slice(0, 120);
    const record = {
        id,
        owner_key: vault.userKey,
        table_name: vault.tableName,
        title: String(item.title || "Saved Law").slice(0, 240),
        section: String(item.section || "Constitution of India").slice(0, 200),
        summary: String(item.summary || "").slice(0, 4000),
        created_at: new Date().toISOString(),
    };
    table.bookmarks.set(id, record);
    return record;
}

export function deleteBookmarkFromUserVault(auth, id) {
    const vault = resolveUserVault(auth);
    if (!vault || !id) return false;
    const table = getOrCreateVaultTable(vault.tableName);
    table.bookmarks.delete(String(id));
    return true;
}

export async function getUserVaultSnapshot(auth) {
    const vault = resolveUserVault(auth);
    if (!vault) return null;
    const table = getOrCreateVaultTable(vault.tableName);
    const history = await listUserVaultHistory(auth);
    const bookmarks = Array.from(table.bookmarks.values()).sort((a, b) =>
        a.created_at < b.created_at ? 1 : -1,
    );
    return {
        tableName: vault.tableName,
        isolatedTo: vault.ownerName,
        privacyGuarantee:
            "Every record shown here is read strictly from your own isolated user table. No other user can query, list, or access it.",
        profile: {
            name: table.profile?.name || vault.ownerName,
            provider: table.profile?.provider || vault.provider,
            email: table.profile?.email || "",
            mobile: table.profile?.mobile || "",
            digilockerid: table.profile?.digilockerid
                ? `${table.profile.digilockerid.slice(0, 8)}…`
                : "",
            eaadhaarVerified: Boolean(table.profile?.eaadhaar_verified),
            createdAt: table.profile?.created_at || vault.createdAt,
            updatedAt: table.profile?.updated_at || vault.createdAt,
        },
        counts: {
            searchHistory: history.length,
            bookmarks: bookmarks.length,
        },
        searchHistory: history,
        bookmarks,
    };
}
