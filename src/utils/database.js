import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const mockStore = globalThis.__lawExplorerMockDb || {
    users: new Map(),
    search_history: new Map(),
};
if (!mockStore.users) mockStore.users = new Map();
if (!mockStore.search_history) mockStore.search_history = new Map();
globalThis.__lawExplorerMockDb = mockStore;

function getTable(tableName) {
    if (!mockStore[tableName]) {
        mockStore[tableName] = new Map();
    }
    return mockStore[tableName];
}

function createMockSupabase() {
    return {
        from(tableName) {
            const table = getTable(tableName);

            return {
                select() {
                    const filters = [];
                    let orderField = null;
                    let orderAsc = true;
                    let maxRows = null;

                    const getMatches = () => {
                        let rows = Array.from(table.values());
                        for (const f of filters) {
                            rows = rows.filter((row) => row[f.field] === f.value);
                        }
                        if (orderField) {
                            rows.sort((a, b) => {
                                const av = a[orderField] ?? "";
                                const bv = b[orderField] ?? "";
                                if (av < bv) return orderAsc ? -1 : 1;
                                if (av > bv) return orderAsc ? 1 : -1;
                                return 0;
                            });
                        }
                        if (typeof maxRows === "number") {
                            rows = rows.slice(0, maxRows);
                        }
                        return rows;
                    };

                    const chain = {
                        eq(field, value) {
                            filters.push({ field, value });
                            return chain;
                        },
                        order(field, opts = {}) {
                            orderField = field;
                            orderAsc = opts.ascending !== false;
                            return chain;
                        },
                        limit(count) {
                            maxRows = count;
                            return chain;
                        },
                        async maybeSingle() {
                            const rows = getMatches();
                            return { data: rows[0] || null, error: null };
                        },
                        then(resolve, reject) {
                            return Promise.resolve({
                                data: getMatches(),
                                error: null,
                            }).then(resolve, reject);
                        },
                    };
                    return chain;
                },
                async insert(record) {
                    const id =
                        record.id ||
                        (tableName === "users" && record.phone
                            ? record.phone
                            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
                    const row = { id, ...record };
                    table.set(id, row);
                    return { data: row, error: null };
                },
                update(patch) {
                    return {
                        async eq(field, value) {
                            for (const [key, row] of table.entries()) {
                                if (row[field] === value) {
                                    table.set(key, { ...row, ...patch });
                                }
                            }
                            return { data: null, error: null };
                        },
                    };
                },
                delete() {
                    const filters = [];
                    const chain = {
                        eq(field, value) {
                            filters.push({ field, value });
                            return chain;
                        },
                        then(resolve, reject) {
                            for (const [key, row] of table.entries()) {
                                const matches = filters.every(
                                    (f) => row[f.field] === f.value,
                                );
                                if (matches) {
                                    table.delete(key);
                                }
                            }
                            return Promise.resolve({
                                data: null,
                                error: null,
                            }).then(resolve, reject);
                        },
                    };
                    return chain;
                },
            };
        },
    };
}

let realClient = null;
let warnedMissing = false;

function isValidSupabaseConfig(url, key) {
    if (!url || !key) return false;
    const lowerUrl = url.toLowerCase();
    if (
        lowerUrl.includes("your-") ||
        lowerUrl.includes("placeholder") ||
        lowerUrl.includes("example.com")
    ) {
        return false;
    }
    try {
        const parsed = new URL(url);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
        return false;
    }
}

function isFallbackError(err) {
    if (!err) return false;
    const msg = String(err.message || err).toLowerCase();
    return (
        msg.includes("fetch failed") ||
        msg.includes("does not exist") ||
        msg.includes("schema cache")
    );
}

export function getSupabase() {
    if (!isValidSupabaseConfig(supabaseUrl, supabaseKey)) {
        if (!warnedMissing) {
            console.warn(
                "Supabase not configured — using in-memory store for development.",
            );
            warnedMissing = true;
        }
        return createMockSupabase();
    }
    if (!realClient) {
        realClient = createClient(supabaseUrl, supabaseKey);
    }

    const mockClient = createMockSupabase();

    return {
        from(tableName) {
            const realTable = realClient.from(tableName);
            const mockTable = mockClient.from(tableName);

            return {
                select(...args) {
                    const realQuery = realTable.select(...args);
                    const filters = [];
                    let orderSpec = null;
                    let maxRows = null;

                    const replayMock = () => {
                        let mq = mockTable.select(...args);
                        for (const f of filters) {
                            mq = mq.eq(f.field, f.value);
                        }
                        if (orderSpec) {
                            mq = mq.order(orderSpec.field, orderSpec.opts);
                        }
                        if (typeof maxRows === "number") {
                            mq = mq.limit(maxRows);
                        }
                        return mq;
                    };

                    const chain = {
                        eq(field, value) {
                            filters.push({ field, value });
                            realQuery.eq(field, value);
                            return chain;
                        },
                        order(field, opts) {
                            orderSpec = { field, opts };
                            realQuery.order(field, opts);
                            return chain;
                        },
                        limit(count) {
                            maxRows = count;
                            realQuery.limit(count);
                            return chain;
                        },
                        async maybeSingle() {
                            try {
                                const res = await realQuery.maybeSingle();
                                if (isFallbackError(res?.error)) {
                                    return replayMock().maybeSingle();
                                }
                                return res;
                            } catch (err) {
                                if (isFallbackError(err)) {
                                    return replayMock().maybeSingle();
                                }
                                throw err;
                            }
                        },
                        then(resolve, reject) {
                            return realQuery
                                .then((res) => {
                                    if (isFallbackError(res?.error)) {
                                        return replayMock();
                                    }
                                    return res;
                                })
                                .catch((err) => {
                                    if (isFallbackError(err)) {
                                        return replayMock();
                                    }
                                    throw err;
                                })
                                .then(resolve, reject);
                        },
                    };
                    return chain;
                },
                async insert(record) {
                    try {
                        const res = await realTable.insert(record);
                        if (isFallbackError(res?.error)) {
                            return mockTable.insert(record);
                        }
                        return res;
                    } catch (err) {
                        if (isFallbackError(err)) {
                            return mockTable.insert(record);
                        }
                        throw err;
                    }
                },
                update(patch) {
                    return {
                        async eq(field, value) {
                            try {
                                const res = await realTable
                                    .update(patch)
                                    .eq(field, value);
                                if (isFallbackError(res?.error)) {
                                    return mockTable
                                        .update(patch)
                                        .eq(field, value);
                                }
                                return res;
                            } catch (err) {
                                if (isFallbackError(err)) {
                                    return mockTable
                                        .update(patch)
                                        .eq(field, value);
                                }
                                throw err;
                            }
                        },
                    };
                },
                delete() {
                    const realQuery = realTable.delete();
                    const filters = [];
                    const replayMock = () => {
                        let mq = mockTable.delete();
                        for (const f of filters) {
                            mq = mq.eq(f.field, f.value);
                        }
                        return mq;
                    };
                    const chain = {
                        eq(field, value) {
                            filters.push({ field, value });
                            realQuery.eq(field, value);
                            return chain;
                        },
                        then(resolve, reject) {
                            return realQuery
                                .then((res) => {
                                    if (isFallbackError(res?.error)) {
                                        return replayMock();
                                    }
                                    return res;
                                })
                                .catch((err) => {
                                    if (isFallbackError(err)) {
                                        return replayMock();
                                    }
                                    throw err;
                                })
                                .then(resolve, reject);
                        },
                    };
                    return chain;
                },
            };
        },
    };
}

export const supabase = isValidSupabaseConfig(supabaseUrl, supabaseKey)
    ? createClient(supabaseUrl, supabaseKey)
    : null;
