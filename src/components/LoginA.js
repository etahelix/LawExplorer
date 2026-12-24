import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useLanguage } from "@/context/LanguageContext";
import { sendOtp, signinUser } from "@/utils/rest";
import { getClientSession, saveClientSession } from "@/utils/auth";
import { completeGoogleRedirectSignIn } from "@/lib/firebase";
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
        if (!router.isReady) return;
        const safeGoChat = () => {
            if (router.pathname !== "/chat") {
                router.replace("/chat").catch(() => {});
            }
        };
        if (getClientSession()?.token) {
            safeGoChat();
            return;
        }
        let cancelled = false;
        completeGoogleRedirectSignIn()
            .then((session) => {
                if (cancelled || !session?.token) return;
                saveClientSession(session.token, session.user);
                safeGoChat();
            })
            .catch((err) => {
                if (cancelled) return;
                setError(
                    err?.message ||
                        "Could not complete Google Sign-In. Please try again.",
                );
            });
        return () => {
            cancelled = true;
        };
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
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mb-1 text-center lg:text-left">
                    {t.signIn}
                </h2>
                <p className="text-xs text-white/60 lg:text-purple-200/85 mb-4 leading-relaxed text-center lg:text-left">
                    Search Indian laws in plain language and keep your history synced.
                </p>

                {error && (
                    <div className="mb-3 rounded-xl bg-red-950/60 border border-red-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-200 leading-snug">
                        {error}
                    </div>
                )}
                {message && (
                    <div className="mb-3 rounded-xl bg-emerald-950/50 border border-emerald-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-200">
                        {message}
                    </div>
                )}
                {devOtp && (
                    <div className="mb-3 rounded-xl bg-[#1a1030] border border-[#E8C98A]/35 px-3.5 py-2.5 text-xs sm:text-sm text-white/90">
                        Verification OTP:{" "}
                        <span className="font-bold tracking-widest text-[#E8C98A]">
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

                <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 h-px bg-white/12 lg:bg-purple-400/25" />
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45 lg:text-purple-200/70">
                        or phone OTP
                    </span>
                    <div className="flex-1 h-px bg-white/12 lg:bg-purple-400/25" />
                </div>

                <div className="mb-3">
                    <label
                        htmlFor="phone"
                        className="block text-white/85 lg:text-purple-100 font-semibold mb-1.5 text-xs uppercase tracking-[0.06em]"
                    >
                        {t.phoneNumber}
                    </label>
                    <input
                        className="appearance-none bg-[#090414] lg:bg-transparent border border-white/15 lg:border-0 lg:border-b-2 lg:border-white/80 rounded-2xl lg:rounded-none w-full min-h-[52px] py-3 px-4 lg:py-2 lg:px-2 text-base text-white placeholder:text-white/30 leading-tight focus:outline-none focus:border-[#E8C98A] transition-colors"
                        id="phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                        placeholder={t.enterPhone}
                    />
                </div>

                <button
                    className="btn-shimmer bg-[#E8C98A] lg:bg-[#632282] lg:hover:bg-[#8233A8] active:scale-[0.985] disabled:opacity-50 text-[#0b0614] lg:text-white font-bold text-[15px] min-h-[52px] py-3 px-4 rounded-2xl lg:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C98A] w-full mb-2 transition cursor-pointer"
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
                    <div className="mt-2 mb-2">
                        <label
                            htmlFor="OTP"
                            className="block text-white/85 lg:text-purple-100 font-semibold mb-1.5 text-xs uppercase tracking-[0.06em]"
                        >
                            {t.otp}
                        </label>
                        <input
                            className="appearance-none bg-[#090414] lg:bg-transparent border border-white/15 lg:border-0 lg:border-b-2 lg:border-white/80 rounded-2xl lg:rounded-none w-full min-h-[52px] py-3 px-4 lg:py-2 lg:px-2 text-base text-white placeholder:text-white/30 leading-tight focus:outline-none focus:border-[#E8C98A] tracking-[0.25em] transition-colors"
                            id="OTP"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                            placeholder={t.enterOtp}
                        />
                        <button
                            className="btn-shimmer bg-[#8233A8] hover:bg-[#9b44c4] active:scale-[0.985] disabled:opacity-50 text-white font-bold text-[15px] min-h-[52px] py-3 px-4 rounded-2xl lg:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C98A] w-full mt-3 transition cursor-pointer"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "..." : t.signIn}
                        </button>
                    </div>
                )}

                <p className="text-white/75 text-center text-sm mt-4">
                    {t.dontHaveAccount}{" "}
                    <Link
                        className="text-[#E8C98A] hover:underline font-semibold"
                        href="/signup"
                    >
                        {t.signUp}
                    </Link>
                </p>
            </form>
        </AuthFrame>
    );
};

export default LoginAComponent;
