import axios from "axios";
import { auth } from "@/lib/firebase";
import {
    getAuthHeaders,
    getClientSession,
    saveClientSession,
} from "@/utils/auth";

const instance = axios.create();

export async function getFreshAuthHeaders(forceRefresh = false) {
    try {
        const fbUser = auth?.currentUser;
        if (fbUser) {
            const freshToken = await fbUser.getIdToken(forceRefresh);
            if (freshToken) {
                const current = getClientSession();
                saveClientSession(freshToken, {
                    ...(current?.user || {}),
                    uid: fbUser.uid,
                    name: fbUser.displayName || current?.user?.name || "Citizen",
                    email: fbUser.email || current?.user?.email || "",
                    photoURL: fbUser.photoURL || current?.user?.photoURL || "",
                    provider: "google",
                });
                return { Authorization: `Bearer ${freshToken}` };
            }
        }
    } catch {
        // Fall back to cached session token if token refresh temporarily fails
    }
    return getAuthHeaders();
}

export const promptOpenAI = async (prompt, lang = "en", options = {}) => {
    const headers = await getFreshAuthHeaders(Boolean(options?.forceRefresh));
    const { data } = await instance.post(
        "/api/openai",
        { prompt, lang },
        { headers },
    );
    return data;
};

export const signupUser = async ({ name, phone }) => {
    const { data } = await instance.post("/api/auth/signup", { name, phone });
    return data;
};

export const sendOtp = async (phone) => {
    const { data } = await instance.post("/api/otp/send", { phone });
    return data;
};

export const confirmOtp = async ({ phone, otp }) => {
    const { data } = await instance.post(
        `/api/otp/confirm?phone=${encodeURIComponent(phone)}`,
        { phone, otp },
    );
    return data;
};

export const signinUser = async ({ phone, otp }) => {
    const { data } = await instance.post("/api/auth/signin", { phone, otp });
    return data;
};

export const fetchSearchHistory = async (options = {}) => {
    const headers = await getFreshAuthHeaders(Boolean(options?.forceRefresh));
    const { data } = await instance.get("/api/history", { headers });
    return data;
};

export const deleteSearchHistoryItem = async (id) => {
    const headers = await getFreshAuthHeaders();
    const { data } = await instance.delete(
        `/api/history?id=${encodeURIComponent(id)}`,
        { headers },
    );
    return data;
};

export const clearSearchHistory = async () => {
    const headers = await getFreshAuthHeaders();
    const { data } = await instance.delete("/api/history?all=true", {
        headers,
    });
    return data;
};

export const fetchUserVault = async (options = {}) => {
    const headers = await getFreshAuthHeaders(Boolean(options?.forceRefresh));
    const { data } = await instance.get("/api/vault", { headers });
    return data;
};

export const saveVaultBookmark = async (bookmark) => {
    const headers = await getFreshAuthHeaders();
    const { data } = await instance.post(
        "/api/vault",
        { action: "save_bookmark", bookmark },
        { headers },
    );
    return data;
};

export const deleteVaultBookmark = async (id) => {
    const headers = await getFreshAuthHeaders();
    const { data } = await instance.delete(
        `/api/vault?kind=bookmark&id=${encodeURIComponent(id)}`,
        { headers },
    );
    return data;
};

export const logoutMeriPehchaan = async () => {
    await instance.post("/api/auth/meripehchaan/logout", null, {
        withCredentials: true,
    });
};
