import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useLanguage } from "@/context/LanguageContext";
import { sendOtp, signinUser } from "@/utils/rest";
import { getClientSession, saveClientSession } from "@/utils/auth";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import ContinueWithAadhaarButton from "@/components/ContinueWithAadhaarButton";
import AuthFrame from "@/components/AuthFrame";

const LoginAComponent = () => {
    const { t } = useLanguage();
    const router = useRouter();
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [otpVisible, setOtpVisible] = useState(false);
    const [devOtp, setDevOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (getClientSession()?.token) {
            router.replace("/chat");
        }
    }, [router]);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    const handleSendOtp = async () => {
        setError("");
        setMessage("");
        const cleanPhone = phone.replace(/\D/g, "");
        if (cleanPhone.length !== 10) {
            setError("Please enter a valid 10-digit phone number.");
            return;
        }

        setLoading(true);
        try {
            const res = await sendOtp(cleanPhone);
            setOtpVisible(true);
            setMessage(res.message || "OTP sent successfully.");
            setDevOtp(res.devOtp || "");
            setCooldown(30);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    "Could not send OTP. Please sign up first.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSignIn = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        const cleanPhone = phone.replace(/\D/g, "");
        if (!cleanPhone || !otp.trim()) {
            setError("Please enter both your phone number and OTP.");
            return;
        }

        setLoading(true);
        try {
            const res = await signinUser({ phone: cleanPhone, otp: otp.trim() });
            saveClientSession(res.token, res.user || { phone: cleanPhone });
            router.push("/chat");
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    "Invalid OTP. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthFrame>
            <form
                onSubmit={handleSignIn}
                className="animate-fade-up-delay-1 w-full max-w-md flex flex-col justify-center lg:bg-[#0b041c]/90 lg:backdrop-blur-md lg:border lg:border-purple-400/25 lg:shadow-2xl lg:rounded-2xl lg:p-8"
            >
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mb-1.5">
                    {t.signIn}
                </h2>
                <p className="text-xs text-purple-200/85 mb-5 leading-relaxed">
                    Sign in to ask Indian laws in simple words and sync your search history &amp; bookmarks.
                </p>

                {error && (
                    <div className="mb-4 rounded-md bg-red-950/60 border border-red-500/50 px-3 py-2 text-sm text-red-200">
                        {error}
                    </div>
                )}
                {message && (
                    <div className="mb-4 rounded-md bg-emerald-950/50 border border-emerald-500/40 px-3 py-2 text-sm text-emerald-200">
                        {message}
                    </div>
                )}
                {devOtp && (
                    <div className="mb-4 rounded-md bg-purple-950/80 border border-purple-400/50 px-3 py-2 text-sm text-purple-100">
                        Verification OTP:{" "}
                        <span className="font-bold tracking-widest text-white">
                            {devOtp}
                        </span>
                    </div>
                )}

                <div className="space-y-2.5">
                    <GoogleSignInButton
                        onSuccess={() => router.push("/chat")}
                        onError={(msg) => setError(msg)}
                    />
                    <ContinueWithAadhaarButton
                        flow="signin"
                        onSuccess={() => router.push("/chat")}
                        onError={(msg) => setError(msg)}
                    />
                </div>

                <div className="flex items-center gap-3 my-5">
                    <div className="flex-1 h-px bg-purple-400/25" />
                    <span className="text-[11px] uppercase tracking-wider text-purple-200/70">
                        or phone OTP
                    </span>
                    <div className="flex-1 h-px bg-purple-400/25" />
                </div>

                <div className="mb-4">
                    <label
                        htmlFor="phone"
                        className="block text-white font-bold mb-2 text-sm"
                    >
                        {t.phoneNumber}
                    </label>
                    <input
                        className="appearance-none bg-transparent border-b-2 border-white/80 w-full py-2 px-2 text-white leading-tight focus:outline-none focus:border-amber-300 transition-colors"
                        id="phone"
                        type="tel"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                        placeholder={t.enterPhone}
                    />
                </div>

                <button
                    className="btn-shimmer bg-[#632282] hover:bg-[#8233A8] disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 w-full mb-5 transition"
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || cooldown > 0}
                >
                    {cooldown > 0
                        ? `${t.sendOtp} (${cooldown}s)`
                        : loading && !otpVisible
                          ? "..."
                          : t.sendOtp}
                </button>

                {otpVisible && (
                    <div className="mb-5">
                        <label
                            htmlFor="OTP"
                            className="block text-white font-bold mb-2 text-sm"
                        >
                            {t.otp}
                        </label>
                        <input
                            className="appearance-none bg-transparent border-b-2 border-white/80 w-full py-2 px-2 text-white leading-tight focus:outline-none focus:border-amber-300 tracking-widest transition-colors"
                            id="OTP"
                            type="text"
                            maxLength={6}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                            placeholder={t.enterOtp}
                        />
                        <button
                            className="btn-shimmer bg-[#8233A8] hover:bg-[#9b44c4] disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 w-full mt-4 transition"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "..." : t.signIn}
                        </button>
                    </div>
                )}

                <p className="text-white text-center text-sm mt-4">
                    {t.dontHaveAccount}{" "}
                    <Link className="text-amber-200 hover:text-amber-100 underline" href="/signup">
                        {t.signUp}
                    </Link>
                </p>
            </form>
        </AuthFrame>
    );
};

export default LoginAComponent;
