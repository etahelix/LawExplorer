import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useLanguage } from "@/context/LanguageContext";
import { signupUser } from "@/utils/rest";
import { getClientSession } from "@/utils/auth";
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
        if (getClientSession()?.token) {
            router.replace("/chat");
        }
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
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mb-1.5">
                    {t.signUp}
                </h2>
                <p className="text-xs text-purple-200/85 mb-5 leading-relaxed">
                    Create your free account to ask about Indian laws in plain language and save your history.
                </p>

                {error && (
                    <div className="mb-4 rounded-md bg-red-950/60 border border-red-500/50 px-3 py-2 text-sm text-red-200">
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

                <div className="flex items-center gap-3 my-5">
                    <div className="flex-1 h-px bg-purple-400/25" />
                    <span className="text-[11px] uppercase tracking-wider text-purple-200/70">
                        or phone OTP
                    </span>
                    <div className="flex-1 h-px bg-purple-400/25" />
                </div>

                <div className="mb-4">
                    <label
                        htmlFor="name"
                        className="block text-white font-bold mb-2 text-sm"
                    >
                        {t.name}
                    </label>
                    <input
                        className="appearance-none bg-transparent border-b-2 border-white/80 w-full py-2 px-2 text-white leading-tight focus:outline-none focus:border-amber-300 transition-colors"
                        id="name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t.enterName}
                    />
                </div>

                <div className="mb-6">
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
                    className="btn-shimmer bg-[#8233A8] hover:bg-[#9b44c4] disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 w-full transition"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "..." : t.signUp}
                </button>

                <p className="text-white text-center text-sm mt-5">
                    {t.alreadyHaveAccount}{" "}
                    <Link className="text-amber-200 hover:text-amber-100 underline" href="/login">
                        {t.signIn}
                    </Link>
                </p>
            </form>
        </AuthFrame>
    );
};

export default SignupAComponent;
