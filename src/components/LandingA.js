import React, { useEffect, useRef, useState } from "react";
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
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Compass,
    FileText,
    PhoneCall,
    ShieldCheck,
    X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getClientSession } from "@/utils/auth";
import LanguageMenu from "@/components/LanguageMenu";
import MobilePublicNav from "@/components/MobileNav";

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
    { label: "Emergency", number: "112", note: "Police, Ambulance & Fire" },
    { label: "Cyber", number: "1930", note: "Online & UPI Fraud" },
    { label: "Women", number: "181", note: "Safety & Distress Support" },
    { label: "Child", number: "1098", note: "Child Protection Helpline" },
    { label: "Consumer", number: "1915", note: "National Consumer Disputes" },
];

const LandingA = () => {
    const { lang, t } = useLanguage();
    const [session, setSession] = useState(null);
    const [activeSlide, setActiveSlide] = useState(0);
    const [helplinesOpen, setHelplinesOpen] = useState(false);
    const touchStartX = useRef(null);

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

    const prevSlide = () =>
        setActiveSlide(
            (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
        );

    const nextSlide = () =>
        setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches?.[0]?.clientX ?? null;
    };

    const handleTouchEnd = (e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) < 42) return;
        if (delta < 0) nextSlide();
        else prevSlide();
    };

    const primaryTarget = session?.token ? "/chat" : "/login";
    const currentSlide = HERO_SLIDES[activeSlide];

    return (
        <div
            className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-hidden bg-[#05020C]"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
        >
            {/* Fullscreen Rotating India Photography */}
            <div className="absolute inset-0 overflow-hidden bg-[#05020C]">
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
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05020C]/80 via-[#05020C]/20 to-[#05020C] lg:to-slate-950/90"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none lg:hidden absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#05020C] via-[#05020C]/88 to-transparent"
            />

            {/* Minimal Top Bar */}
            <header className="relative z-20 w-full max-w-7xl mx-auto flex items-center justify-between gap-2.5 px-4 sm:px-8 h-16 lg:h-auto lg:py-5 shrink-0">
                <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
                    <Image
                        src={logo}
                        alt="LawExplorer Scales of Justice logo"
                        className="h-8 w-8 sm:h-10 sm:w-10 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="brand-title-fancy text-lg sm:text-2xl whitespace-nowrap">
                        {t.brand}
                    </span>
                </Link>

                <div className="flex items-center gap-2 sm:gap-6 shrink-0">
                    <Link
                        href="/india"
                        className="hidden lg:inline-block text-sm font-medium text-purple-100/90 hover:text-amber-200 hover:underline transition whitespace-nowrap"
                    >
                        India
                    </Link>
                    <button
                        type="button"
                        onClick={() => setHelplinesOpen(true)}
                        aria-label="Open emergency helplines"
                        className="lg:hidden inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-[#E8C98A]/35 bg-[#0e071d]/82 backdrop-blur-md text-[#E8C98A] text-xs font-semibold tabular-nums active:scale-95 transition cursor-pointer"
                    >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>112</span>
                    </button>
                    <LanguageMenu compact />
                </div>
            </header>

            {/* Mobile Editorial Hero (< lg) — Clean Full-Bleed Showcase + Bottom Action Stack */}
            <main className="lg:hidden relative z-10 flex-1 flex flex-col justify-end px-5 pb-[calc(6.25rem+env(safe-area-inset-bottom))] pt-10">
                {/* Progress Bars */}
                <div className="flex items-center gap-1.5 mb-5" aria-label="Slide progress">
                    {HERO_SLIDES.map((s, idx) => (
                        <button
                            key={s.caption}
                            type="button"
                            aria-label={`View ${s.caption}`}
                            onClick={() => setActiveSlide(idx)}
                            className={`h-[3px] flex-1 rounded-full transition-all duration-300 cursor-pointer ${
                                idx === activeSlide
                                    ? "bg-[#E8C98A]"
                                    : idx < activeSlide
                                      ? "bg-[#E8C98A]/45"
                                      : "bg-white/20"
                            }`}
                        />
                    ))}
                </div>

                {/* Location Row + Swipe Arrow Controls */}
                <div className="flex items-center justify-between gap-3 mb-3">
                    <Link
                        href="/india"
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E8C98A] hover:underline truncate"
                    >
                        <span className="inline-block w-4 h-px bg-[#E8C98A] shrink-0" />
                        <span className="truncate">{currentSlide.caption}</span>
                    </Link>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={prevSlide}
                            aria-label="Previous photo"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/15 bg-[#0e071d]/70 text-white/85 active:scale-95 transition cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={nextSlide}
                            aria-label="Next photo"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/15 bg-[#0e071d]/70 text-white/85 active:scale-95 transition cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Editorial Headline */}
                <div className="mb-5">
                    <h1
                        className={`${heroFontClass} font-bold text-white tracking-tight text-balance ${
                            isLatin
                                ? "text-[2.15rem] leading-[1.08]"
                                : "text-2xl leading-[1.4]"
                        }`}
                    >
                        {t.tellMeAbout}
                    </h1>
                    <div
                        className={`${heroFontClass} font-bold text-[#E8C98A] mt-1 ${
                            isLatin
                                ? "text-[1.75rem] leading-[1.18] min-h-[2.45em]"
                                : "text-xl leading-[1.5] min-h-[2.7em]"
                        }`}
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

                {/* Crisp 2-Button Action Stack */}
                <div className="flex flex-col gap-2.5">
                    <Link href={primaryTarget} className="block">
                        <button
                            type="button"
                            className="btn-shimmer w-full min-h-[54px] inline-flex items-center justify-between bg-[#E8C98A] active:scale-[0.985] text-[#0b0614] text-[15px] font-bold px-5 rounded-2xl shadow-[0_10px_28px_rgba(232,201,138,0.22)] transition cursor-pointer"
                        >
                            <span>Ask the Law Book</span>
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#0b0614]/12">
                                <ArrowRight className="w-4 h-4" />
                            </span>
                        </button>
                    </Link>

                    <div className="grid grid-cols-[1fr_auto_auto] gap-2">
                        <Link
                            href="/india"
                            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#100920]/82 backdrop-blur-xl text-white/90 text-sm font-semibold active:scale-[0.985] transition"
                        >
                            <Compass className="w-4 h-4 text-[#E8C98A]" />
                            <span>Explore India</span>
                        </Link>
                        <Link
                            href="/terms"
                            aria-label={t.termsOfUse}
                            title={t.termsOfUse}
                            className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-2xl border border-white/12 bg-[#100920]/70 text-white/75 active:bg-white/10 transition"
                        >
                            <FileText className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/privacy-policy"
                            aria-label={t.privacyPolicy}
                            title={t.privacyPolicy}
                            className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-2xl border border-white/12 bg-[#100920]/70 text-white/75 active:bg-white/10 transition"
                        >
                            <ShieldCheck className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </main>

            {/* Desktop Fullscreen Hero (lg+) */}
            <main className="hidden lg:flex relative z-10 flex-1 w-full max-w-4xl mx-auto flex-col items-center justify-end text-center px-8 pb-16 pt-20">
                <div className="flex flex-col items-center gap-2 text-white drop-shadow-2xl max-w-3xl">
                    <h1
                        className={`${heroFontClass} font-bold text-balance ${
                            isLatin
                                ? "text-6xl leading-[1.15]"
                                : "text-[2.75rem] leading-[1.55]"
                        }`}
                    >
                        {t.tellMeAbout}
                    </h1>
                    <div
                        className={`${heroFontClass} font-bold bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent ${
                            isLatin
                                ? "text-5xl leading-[1.22]"
                                : "text-3xl leading-[1.6]"
                        } min-h-[2.1em]`}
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

                <div className="mt-8 flex justify-center">
                    <Link href={primaryTarget}>
                        <button
                            type="button"
                            className="btn-shimmer inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-base text-white font-bold min-h-[52px] py-3.5 px-10 rounded-xl shadow-2xl transition whitespace-nowrap cursor-pointer"
                        >
                            <span>{t.searchLawsCta}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                    </Link>
                </div>

                <Link
                    href="/india"
                    className="mt-4 text-xs text-amber-200/90 hover:text-amber-100 hover:underline tracking-wide transition"
                >
                    {currentSlide.caption}
                </Link>
            </main>

            {/* Desktop Footer (lg+) */}
            <footer className="hidden lg:flex relative z-10 w-full px-8 py-4 border-t border-white/15 bg-slate-950/75 backdrop-blur-md items-center justify-between gap-4 text-xs text-purple-100/90 shrink-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span>Helplines</span>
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

                <div className="flex items-center gap-2.5 text-purple-200/85">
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

            {/* Mobile Emergency Helplines Bottom Sheet */}
            {helplinesOpen && (
                <div
                    className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
                    role="dialog"
                    aria-modal="true"
                    aria-label="India Emergency Helplines"
                    onClick={() => setHelplinesOpen(false)}
                >
                    <div
                        className="animate-sheet-up w-full rounded-t-[28px] bg-[#0e071d] border-t border-white/15 px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4" aria-hidden="true" />
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="font-editorial text-xl font-bold text-white">
                                India Helplines
                            </h2>
                            <button
                                type="button"
                                onClick={() => setHelplinesOpen(false)}
                                aria-label="Close helplines"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/5 text-white/80 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="divide-y divide-white/10">
                            {HELPLINES.map((h) => (
                                <a
                                    key={h.number}
                                    href={`tel:${h.number}`}
                                    className="flex items-center justify-between gap-4 py-3.5 active:bg-white/5 rounded-xl px-2 transition"
                                >
                                    <div>
                                        <div className="text-sm font-semibold text-white">
                                            {h.label} Helpline
                                        </div>
                                        <div className="text-xs text-white/60">
                                            {h.note}
                                        </div>
                                    </div>
                                    <span className="text-base font-bold text-[#E8C98A] tabular-nums">
                                        {h.number}
                                    </span>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <MobilePublicNav active="home" />
        </div>
    );
};

export default LandingA;
