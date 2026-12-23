import axios from "axios";
import { getAuthHeaders } from "@/utils/auth";

const instance = axios.create();

export const promptOpenAI = async (prompt, lang = "en") => {
    const { data } = await instance.post(
        "/api/openai",
        { prompt, lang },
        { headers: getAuthHeaders() },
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

export const fetchSearchHistory = async () => {
    const { data } = await instance.get("/api/history", {
        headers: getAuthHeaders(),
    });
    return data;
};

export const deleteSearchHistoryItem = async (id) => {
    const { data } = await instance.delete(
        `/api/history?id=${encodeURIComponent(id)}`,
        { headers: getAuthHeaders() },
    );
    return data;
};

export const clearSearchHistory = async () => {
    const { data } = await instance.delete("/api/history?all=true", {
        headers: getAuthHeaders(),
    });
    return data;
};

export const fetchUserVault = async () => {
    const { data } = await instance.get("/api/vault", {
        headers: getAuthHeaders(),
    });
    return data;
};

export const saveVaultBookmark = async (bookmark) => {
    const { data } = await instance.post(
        "/api/vault",
        { action: "save_bookmark", bookmark },
        { headers: getAuthHeaders() },
    );
    return data;
};

export const deleteVaultBookmark = async (id) => {
    const { data } = await instance.delete(
        `/api/vault?kind=bookmark&id=${encodeURIComponent(id)}`,
        { headers: getAuthHeaders() },
    );
    return data;
};

export const logoutMeriPehchaan = async () => {
    await instance.post("/api/auth/meripehchaan/logout", null, {
        withCredentials: true,
    });
};
