import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import logo from "../assets/logo_white.svg";
import rashtrapatiImg from "../assets/images/goi_rashtrapati_twilight_1798049857426.jpg";
import { Typewriter } from "react-simple-typewriter";
import { ArrowRight, Globe, LogOut, PhoneCall } from "lucide-react";
import { LANGUAGES, useLanguage } from "@/context/LanguageContext";
import { getClientSession, clearClientSession } from "@/utils/auth";
import { signOutFirebase } from "@/lib/firebase";
import { logoutMeriPehchaan } from "@/utils/rest";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import ContinueWithAadhaarButton from "@/components/ContinueWithAadhaarButton";

const FONT_CLASS_BY_LANG = {
    en: "font-editorial",
    hi: "font-['Noto_Sans_Devanagari',sans-serif]",
    ta: "font-['Noto_Sans_Tamil',sans-serif]",
    te: "font-['Noto_Sans_Telugu',sans-serif]",
    kn: "font-['Noto_Sans_Kannada',sans-serif]",
    ml: "font-['Noto_Sans_Malayalam',sans-serif]",
    bn: "font-['Noto_Sans_Bengali',sans-serif]",
};

const HELPLINES = [
    { label: "Emergency", number: "112" },
    { label: "Cyber", number: "1930" },
    { label: "Women", number: "181" },
    { label: "Child", number: "1098" },
    { label: "Consumer", number: "1915" },
];

const LandingA = () => {
    const router = useRouter();
    const { lang, setLang, t } = useLanguage();
    const [session, setSession] = useState(null);
    const [authError, setAuthError] = useState("");
    const isLatin = lang === "en";
    const heroFontClass = FONT_CLASS_BY_LANG[lang] || "font-sans";

    useEffect(() => {
        setSession(getClientSession());
    }, []);

    const handleSignOut = async () => {
        if (session?.user?.provider === "aadhaar") {
            await logoutMeriPehchaan().catch(() => null);
        }
        await signOutFirebase();
        clearClientSession();
        setSession(null);
    };

    const searchTarget = session?.token ? "/chat" : "/login";

    return (
        <div className="relative min-h-screen w-full flex flex-col overflow-hidden bg-[#070214]">
            {/* Fullscreen Main Background Image */}
            <Image
                src={rashtrapatiImg}
                alt="Rashtrapati Bhavan and Kartavya Path in New Delhi at twilight"
                fill
                sizes="100vw"
                priority
                referrerPolicy="no-referrer"
                className="object-cover object-center"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070214]/70 via-[#090318]/45 to-[#070214]/88"
            />

            {/* Compact Top Bar */}
            <header className="relative z-10 w-full max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 px-5 sm:px-8 py-5 shrink-0">
                <Link href="/" className="flex items-center gap-3 shrink-0 group">
                    <Image
                        src={logo}
                        alt="LawExplorer Scales of Justice logo"
                        className="h-11 w-11 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="font-display font-bold text-xl sm:text-2xl tracking-wide bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent whitespace-nowrap">
                        {t.brand}
                    </span>
                </Link>

                <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-amber-300/90 hidden sm:block" />
                    <select
                        id="website-language"
                        value={lang}
                        onChange={(e) => setLang(e.target.value)}
                        aria-label={t.languageLabel}
                        className="bg-[#1b0b34]/85 backdrop-blur-md text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg border border-purple-300/35 focus:outline-none focus:border-amber-300 cursor-pointer"
                    >
                        {LANGUAGES.map((item) => (
                            <option
                                key={item.code}
                                value={item.code}
                                className="bg-[#150a29] text-white"
                            >
                                {item.nativeLabel}
                            </option>
                        ))}
                    </select>
                </div>
            </header>

            {/* Centered Fullscreen Hero Content */}
            <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto flex items-center px-6 sm:px-10 py-8">
                <div className="w-full grid grid-cols-1 lg:grid-cols-[1.25fr_minmax(320px,400px)] gap-10 lg:gap-12 items-center">
                    {/* Minimal Headline */}
                    <div className="flex flex-col items-start gap-2 text-white drop-shadow-lg">
                        <h1
                            className={`${heroFontClass} font-bold ${
                                isLatin
                                    ? "text-4xl sm:text-5xl lg:text-6xl leading-[1.12]"
                                    : "text-2xl sm:text-4xl lg:text-[2.75rem] leading-[1.55]"
                            } break-words`}
                        >
                            {t.tellMeAbout}
                        </h1>
                        <div
                            className={`${heroFontClass} font-bold bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent ${
                                isLatin
                                    ? "text-3xl sm:text-5xl leading-[1.18]"
                                    : "text-2xl sm:text-3xl leading-[1.6]"
                            } min-h-[2.6em] break-words`}
                        >
                            <Typewriter
                                key={lang}
                                words={t.typewriterWords}
                                loop={100}
                                cursor
                                cursorStyle="_"
                                typeSpeed={35}
                                deleteSpeed={45}
                                delaySpeed={1300}
                            />
                        </div>
                    </div>

                    {/* Action Buttons Card */}
                    <div className="w-full bg-[#0c051e]/80 backdrop-blur-lg border border-purple-300/25 rounded-2xl p-6 sm:p-7 shadow-2xl flex flex-col gap-3">
                        {authError && (
                            <div className="rounded-lg bg-red-950/70 border border-red-500/45 px-3 py-2 text-xs text-red-100">
                                {authError}
                            </div>
                        )}

                        <Link href={searchTarget} className="w-full">
                            <button
                                type="button"
                                className="btn-shimmer w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#8233A8] to-[#a855f7] hover:from-[#9333ea] hover:to-[#c084fc] text-sm sm:text-base text-white font-bold py-3 px-5 rounded-lg shadow-lg transition"
                            >
                                <span>{t.searchLawsCta}</span>
                                <ArrowRight className="w-4 h-4 shrink-0" />
                            </button>
                        </Link>

                        {session?.token ? (
                            <button
                                type="button"
                                onClick={handleSignOut}
                                className="w-full inline-flex items-center justify-center gap-2 border border-purple-300/40 hover:bg-red-950/40 text-sm text-purple-100 font-semibold py-2.5 px-4 rounded-lg transition"
                            >
                                <LogOut className="w-4 h-4" />
                                Sign Out
                            </button>
                        ) : (
                            <>
                                <GoogleSignInButton
                                    onSuccess={() => router.push("/chat")}
                                    onError={(msg) => setAuthError(msg)}
                                />
                                <ContinueWithAadhaarButton
                                    flow="signin"
                                    onSuccess={() => router.push("/chat")}
                                    onError={(msg) => setAuthError(msg)}
                                />
                                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                                    <Link href="/login">
                                        <button
                                            type="button"
                                            className="w-full bg-[#3b155f]/90 hover:bg-[#58228a] text-sm text-white font-semibold py-2.5 px-3 rounded-lg transition whitespace-nowrap"
                                        >
                                            {t.signIn}
                                        </button>
                                    </Link>
                                    <Link href="/signup">
                                        <button
                                            type="button"
                                            className="w-full border border-purple-300/45 hover:bg-[#3b155f]/90 text-sm text-white font-semibold py-2.5 px-3 rounded-lg transition whitespace-nowrap"
                                        >
                                            {t.signUp}
                                        </button>
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </main>

            {/* Bottom Helplines & Footer */}
            <footer className="relative z-10 w-full px-6 py-4 border-t border-white/10 bg-[#070214]/45 backdrop-blur-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-purple-100/90 shrink-0">
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                        <PhoneCall className="w-3.5 h-3.5" />
                        Helplines
                    </span>
                    {HELPLINES.map((h) => (
                        <a
                            key={h.number}
                            href={`tel:${h.number}`}
                            className="hover:text-amber-200 transition-colors whitespace-nowrap"
                        >
                            {h.label} <strong className="text-white">{h.number}</strong>
                        </a>
                    ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-purple-200/80">
                    <Link href="/terms" className="hover:text-amber-200 hover:underline">
                        {t.termsOfUse}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <Link href="/privacy-policy" className="hover:text-amber-200 hover:underline">
                        {t.privacyPolicy}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <span>{t.copyright}</span>
                </div>
            </footer>
        </div>
    );
};

export default LandingA;
