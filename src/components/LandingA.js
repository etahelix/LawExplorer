import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import logo from "../assets/logo_white.svg";
import ladakhImg from "../assets/images/india_himalayas_ladakh_1798050979619.jpg";
import tajMahalImg from "../assets/images/india_taj_mahal_sunrise_1798050981475.jpg";
import keralaImg from "../assets/images/india_kerala_backwaters_1798050980552.jpg";
import goldenTempleImg from "../assets/images/india_golden_temple_1798051200314.jpg";
import varanasiImg from "../assets/images/india_varanasi_ghats_1798051198083.jpg";
import mysorePalaceImg from "../assets/images/india_mysore_palace_1798051200525.jpg";
import rashtrapatiImg from "../assets/images/goi_rashtrapati_twilight_1798049857426.jpg";
import { Typewriter } from "react-simple-typewriter";
import { ArrowRight, FileText, PhoneCall, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getClientSession } from "@/utils/auth";
import LanguageMenu from "@/components/LanguageMenu";

const FONT_CLASS_BY_LANG = {
    en: "font-editorial",
    hi: "font-['Noto_Sans_Devanagari',sans-serif]",
    ta: "font-['Noto_Sans_Tamil',sans-serif]",
    te: "font-['Noto_Sans_Telugu',sans-serif]",
    kn: "font-['Noto_Sans_Kannada',sans-serif]",
    ml: "font-['Noto_Sans_Malayalam',sans-serif]",
    bn: "font-['Noto_Sans_Bengali',sans-serif]",
};

const HERO_SLIDES = [
    {
        src: ladakhImg,
        alt: "Pangong Tso lake and snow-capped Himalayan peaks in Ladakh at sunrise",
        caption: "Pangong Tso · Ladakh",
    },
    {
        src: tajMahalImg,
        alt: "Taj Mahal reflected in calm morning water at sunrise in Agra",
        caption: "Taj Mahal · Agra",
    },
    {
        src: keralaImg,
        alt: "Traditional wooden kettuvallam gliding along Kerala backwaters",
        caption: "Backwaters · Kerala",
    },
    {
        src: goldenTempleImg,
        alt: "Golden Temple shining over the Sarovar pool at dawn in Amritsar",
        caption: "Harmandir Sahib · Amritsar",
    },
    {
        src: varanasiImg,
        alt: "Evening Ganga Aarti glowing along the stone ghats of Varanasi",
        caption: "Ganga Ghats · Varanasi",
    },
    {
        src: mysorePalaceImg,
        alt: "Mysore Palace illuminated in warm golden lights at twilight",
        caption: "Mysore Palace · Karnataka",
    },
    {
        src: rashtrapatiImg,
        alt: "Rashtrapati Bhavan and Kartavya Path in New Delhi at twilight",
        caption: "Rashtrapati Bhavan · New Delhi",
    },
];

const HELPLINES = [
    { label: "Emergency", number: "112" },
    { label: "Cyber", number: "1930" },
    { label: "Women", number: "181" },
    { label: "Child", number: "1098" },
    { label: "Consumer", number: "1915" },
];

const LandingA = () => {
    const { lang, t } = useLanguage();
    const [session, setSession] = useState(null);
    const [activeSlide, setActiveSlide] = useState(0);
    const isLatin = lang === "en";
    const heroFontClass = FONT_CLASS_BY_LANG[lang] || "font-sans";

    useEffect(() => {
        setSession(getClientSession());
    }, []);

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
        }, 5500);
        return () => clearInterval(timer);
    }, []);

    const primaryTarget = session?.token ? "/chat" : "/login";
    const currentSlide = HERO_SLIDES[activeSlide];

    return (
        <div className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-hidden bg-slate-950">
            {/* Fullscreen Rotating India Photography */}
            <div className="absolute inset-0 overflow-hidden bg-slate-950">
                {HERO_SLIDES.map((slide, idx) => (
                    <div
                        key={slide.caption}
                        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                            idx === activeSlide ? "opacity-100" : "opacity-0"
                        }`}
                    >
                        <Image
                            src={slide.src}
                            alt={slide.alt}
                            fill
                            sizes="100vw"
                            priority={idx === 0}
                            referrerPolicy="no-referrer"
                            className={`object-cover object-center transition-transform duration-[6000ms] ease-out ${
                                idx === activeSlide ? "scale-105" : "scale-100"
                            }`}
                        />
                    </div>
                ))}
            </div>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/25 to-slate-950/90"
            />

            {/* Minimal Top Bar */}
            <header className="relative z-20 w-full max-w-7xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-8 py-4 sm:py-5 shrink-0">
                <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
                    <Image
                        src={logo}
                        alt="LawExplorer Scales of Justice logo"
                        className="h-9 w-9 sm:h-11 sm:w-11 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="font-display font-bold text-lg sm:text-2xl tracking-wide bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent whitespace-nowrap">
                        {t.brand}
                    </span>
                </Link>

                <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                    <Link
                        href="/india"
                        className="text-xs sm:text-sm font-medium text-purple-100/90 hover:text-amber-200 hover:underline transition whitespace-nowrap"
                    >
                        India
                    </Link>
                    <LanguageMenu compact />
                </div>
            </header>

            {/* Clean Fullscreen Hero — Single Primary Action Only */}
            <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto flex flex-col items-center justify-end text-center px-5 sm:px-8 pb-10 sm:pb-16 pt-20">
                <div className="flex flex-col items-center gap-1.5 sm:gap-2 text-white drop-shadow-2xl max-w-3xl">
                    <h1
                        className={`${heroFontClass} font-bold ${
                            isLatin
                                ? "text-[1.9rem] sm:text-5xl lg:text-6xl leading-[1.15]"
                                : "text-2xl sm:text-4xl lg:text-[2.75rem] leading-[1.55]"
                        } break-words`}
                    >
                        {t.tellMeAbout}
                    </h1>
                    <div
                        className={`${heroFontClass} font-bold bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent ${
                            isLatin
                                ? "text-2xl sm:text-5xl leading-[1.22]"
                                : "text-xl sm:text-3xl leading-[1.6]"
                        } min-h-[2.4em] sm:min-h-[2.1em] break-words`}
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

                {/* Single Primary Button Only */}
                <div className="mt-6 sm:mt-8 w-full max-w-xs sm:max-w-none flex justify-center">
                    <Link href={primaryTarget} className="w-full sm:w-auto">
                        <button
                            type="button"
                            className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-sm sm:text-base text-white font-bold min-h-[50px] py-3.5 px-8 sm:px-10 rounded-xl shadow-2xl transition whitespace-nowrap cursor-pointer"
                        >
                            <span>{t.searchLawsCta}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                    </Link>
                </div>

                <Link
                    href="/india"
                    className="mt-4 text-[11px] sm:text-xs text-amber-200/90 hover:text-amber-100 hover:underline tracking-wide transition"
                >
                    {currentSlide.caption}
                </Link>
            </main>

            {/* Quiet Mobile-First Footer with Terms & Privacy Icons */}
            <footer className="relative z-10 w-full px-4 sm:px-8 py-3.5 sm:py-4 border-t border-white/15 bg-slate-950/75 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4 text-[11px] sm:text-xs text-purple-100/90 shrink-0">
                <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-1 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">Helplines</span>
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

                <div className="flex items-center justify-center gap-2.5 text-purple-200/85">
                    <Link
                        href="/terms"
                        aria-label={t.termsOfUse}
                        title={t.termsOfUse}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/15 bg-white/5 hover:bg-purple-900/60 hover:border-amber-200/40 text-purple-100 hover:text-amber-200 transition"
                    >
                        <FileText className="w-4 h-4" />
                    </Link>
                    <Link
                        href="/privacy-policy"
                        aria-label={t.privacyPolicy}
                        title={t.privacyPolicy}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/15 bg-white/5 hover:bg-purple-900/60 hover:border-amber-200/40 text-purple-100 hover:text-amber-200 transition"
                    >
                        <ShieldCheck className="w-4 h-4" />
                    </Link>
                    <span className="text-purple-200/70 pl-1 whitespace-nowrap">
                        {t.copyright}
                    </span>
                </div>
            </footer>
        </div>
    );
};

export default LandingA;
