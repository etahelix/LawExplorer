import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useLanguage } from "@/context/LanguageContext";
import { confirmOtp, sendOtp } from "@/utils/rest";
import { saveClientSession } from "@/utils/auth";
import AuthFrame from "@/components/AuthFrame";

const Otp = () => {
    const { t } = useLanguage();
    const router = useRouter();
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [devOtp, setDevOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        const queryPhone =
            typeof router.query?.phone === "string" ? router.query.phone : "";
        const storedPhone =
            typeof window !== "undefined"
                ? window.sessionStorage.getItem("lawexplorer_pending_phone") || ""
                : "";
        setPhone((queryPhone || storedPhone).replace(/\D/g, ""));

        if (typeof window !== "undefined") {
            setDevOtp(window.sessionStorage.getItem("lawexplorer_dev_otp") || "");
        }
    }, [router.query]);

    const handleVerify = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        if (!phone || !otp.trim()) {
            setError("Phone number and OTP are required.");
            return;
        }

        setLoading(true);
        try {
            const res = await confirmOtp({ phone, otp: otp.trim() });
            saveClientSession(res.token, res.user || { phone });
            if (typeof window !== "undefined") {
                window.sessionStorage.removeItem("lawexplorer_pending_phone");
                window.sessionStorage.removeItem("lawexplorer_dev_otp");
            }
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

    const handleResend = async () => {
        if (!phone) {
            router.push("/signup");
            return;
        }
        setError("");
        setMessage("");
        setLoading(true);
        try {
            const res = await sendOtp(phone);
            setMessage(res.message || "New OTP sent.");
            if (res.devOtp) {
                setDevOtp(res.devOtp);
                window.sessionStorage.setItem("lawexplorer_dev_otp", res.devOtp);
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "Could not resend OTP. Please try signing up again.",
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthFrame>
            <form
                onSubmit={handleVerify}
                className="animate-fade-up-delay-1 w-full max-w-md flex flex-col justify-center lg:bg-[#0b041c]/90 lg:backdrop-blur-md lg:border lg:border-purple-400/25 lg:shadow-2xl lg:rounded-2xl lg:p-8"
            >
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white mb-1 text-center lg:text-left">
                    Verify {t.otp}
                </h2>
                {phone && (
                    <p className="text-xs text-white/60 lg:text-purple-200/85 mb-4 text-center lg:text-left">
                        Enter the 6-digit OTP for +91 {phone}
                    </p>
                )}

                {error && (
                    <div className="mb-3 rounded-xl bg-red-950/60 border border-red-400/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-200">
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

                <div className="mb-4">
                    <label
                        htmlFor="otp"
                        className="block text-white/85 lg:text-purple-100 font-semibold mb-1.5 text-xs uppercase tracking-[0.06em]"
                    >
                        {t.otp}
                    </label>
                    <input
                        className="appearance-none bg-[#090414] lg:bg-transparent border border-white/15 lg:border-0 lg:border-b-2 lg:border-white/80 rounded-2xl lg:rounded-none w-full min-h-[52px] py-3 px-4 lg:py-2 lg:px-2 text-base text-white placeholder:text-white/30 leading-tight focus:outline-none focus:border-[#E8C98A] tracking-[0.3em] transition-colors"
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder={t.enterOtp}
                    />
                </div>

                <button
                    className="btn-shimmer bg-[#E8C98A] lg:bg-[#8233A8] lg:hover:bg-[#9b44c4] active:scale-[0.985] disabled:opacity-50 text-[#0b0614] lg:text-white font-bold text-[15px] min-h-[52px] py-3 px-4 rounded-2xl lg:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C98A] w-full transition cursor-pointer"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "..." : "Verify & Continue"}
                </button>

                <p className="text-white/75 text-center text-sm mt-4">
                    {t.didntReceiveOtp}{" "}
                    <button
                        type="button"
                        onClick={handleResend}
                        className="text-[#E8C98A] hover:underline font-semibold cursor-pointer"
                        disabled={loading}
                    >
                        {t.sendAgain}
                    </button>
                </p>
            </form>
        </AuthFrame>
    );
};

export default Otp;
