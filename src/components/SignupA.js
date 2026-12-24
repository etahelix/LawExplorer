import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useLanguage } from "@/context/LanguageContext";
import { signupUser } from "@/utils/rest";
import { getClientSession, saveClientSession } from "@/utils/auth";
import { completeGoogleRedirectSignIn } from "@/lib/firebase";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import ContinueWithAadhaarButton from "@/components/ContinueWithAadhaarButton";
import AuthFrame from "@/components/AuthFrame";

const SignupAComponent = () => {
    const { t } = useLanguage();
    const router = useRouter();
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        const cleanName = name.trim();
        const cleanPhone = phone.replace(/\D/g, "");

        if (!cleanName) {
            setError("Please enter your name.");
            return;
        }
        if (cleanPhone.length !== 10) {
            setError("Please enter a valid 10-digit phone number.");
            return;
        }

        setLoading(true);
        try {
            const res = await signupUser({ name: cleanName, phone: cleanPhone });
            if (typeof window !== "undefined") {
                window.sessionStorage.setItem("lawexplorer_pending_phone", cleanPhone);
                if (res.devOtp) {
                    window.sessionStorage.setItem("lawexplorer_dev_otp", res.devOtp);
                } else {
                    window.sessionStorage.removeItem("lawexplorer_dev_otp");
                }
            }
            router.push(`/isVerified?phone=${encodeURIComponent(cleanPhone)}`);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    "Could not create account. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthFrame>
            <form
                onSubmit={handleSubmit}
                className="animate-fade-up-delay-1 w-full max-w-md flex flex-col justify-center lg:bg-[#0b041c]/90 lg:backdrop-blur-md lg:border lg:border-purple-400/25 lg:shadow-2xl lg:rounded-2xl lg:p-8"
            >
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mb-1 text-center lg:text-left">
                    {t.signUp}
                </h2>
                <p className="text-xs text-white/60 lg:text-purple-200/85 mb-4 leading-relaxed text-center lg:text-left">
                    Create your free account to search Indian laws and save history.
                </p>

                {error && (
                    <div className="mb-3 rounded-xl bg-red-950/60 border border-red-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-200 leading-snug">
                        {error}
                    </div>
                )}

                <div className="space-y-2.5">
                    <GoogleSignInButton
                        onSuccess={() => router.push("/chat")}
                        onError={(msg) => setError(msg)}
                    />
                    <ContinueWithAadhaarButton
                        flow="signup"
                        label="Sign up with Aadhaar"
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
                        htmlFor="name"
                        className="block text-white/85 lg:text-purple-100 font-semibold mb-1.5 text-xs uppercase tracking-[0.06em]"
                    >
                        {t.name}
                    </label>
                    <input
                        className="appearance-none bg-[#090414] lg:bg-transparent border border-white/15 lg:border-0 lg:border-b-2 lg:border-white/80 rounded-2xl lg:rounded-none w-full min-h-[52px] py-3 px-4 lg:py-2 lg:px-2 text-base text-white placeholder:text-white/30 leading-tight focus:outline-none focus:border-[#E8C98A] transition-colors"
                        id="name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t.enterName}
                    />
                </div>

                <div className="mb-4">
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
                    className="btn-shimmer bg-[#E8C98A] lg:bg-[#8233A8] lg:hover:bg-[#9b44c4] active:scale-[0.985] disabled:opacity-50 text-[#0b0614] lg:text-white font-bold text-[15px] min-h-[52px] py-3 px-4 rounded-2xl lg:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C98A] w-full transition cursor-pointer"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "..." : t.signUp}
                </button>

                <p className="text-white/75 text-center text-sm mt-4">
                    {t.alreadyHaveAccount}{" "}
                    <Link
                        className="text-[#E8C98A] hover:underline font-semibold"
                        href="/login"
                    >
                        {t.signIn}
                    </Link>
                </p>
            </form>
        </AuthFrame>
    );
};

export default SignupAComponent;
