import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ladakhImg from "../assets/images/india_himalayas_ladakh_1798050979619.jpg";
import tajMahalImg from "../assets/images/india_taj_mahal_sunrise_1798050981475.jpg";
import keralaImg from "../assets/images/india_kerala_backwaters_1798050980552.jpg";
import goldenTempleImg from "../assets/images/india_golden_temple_1798051200314.jpg";
import varanasiImg from "../assets/images/india_varanasi_ghats_1798051198083.jpg";
import mysorePalaceImg from "../assets/images/india_mysore_palace_1798051200525.jpg";
import rashtrapatiImg from "../assets/images/goi_rashtrapati_twilight_1798049857426.jpg";
import { Typewriter } from "react-simple-typewriter";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getClientSession } from "@/utils/auth";
import Navbar from "@/components/Navbar";
import {
    ConstellationCanvas,
    DecodeText,
    KineticMarquee,
} from "@/components/ShaastraFX";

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

const MARQUEE_ITEMS = [
    "Constitution of India",
    "402-Page Official PDF",
    "BNS 2023",
    "BNSS 2023",
    "BSA 2023",
    "Fundamental Rights",
    "Article 21 · Liberty",
    "Emergency 112",
];

const LandingA = () => {
    const { lang, t } = useLanguage();
    const [session, setSession] = useState(null);
    const [activeSlide, setActiveSlide] = useState(0);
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
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[1]">
                <div className="shaastra-aurora opacity-55" />
                <div className="shaastra-grid opacity-45" />
                <ConstellationCanvas className="absolute inset-0 w-full h-full opacity-75" />
            </div>

            {/* Single Unified Top Navbar */}
            <Navbar active="home" overlay />

            {/* Clean Auto-Spaced Hero (single primary CTA, zero clutter) */}
            <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto flex flex-col items-center lg:items-center justify-end text-left lg:text-center fluid-px pb-[calc(clamp(1.25rem,4vh,4rem)+env(safe-area-inset-bottom))] pt-[clamp(1.5rem,6vh,4rem)]">
                <div className="apple-glass lg:bg-transparent lg:backdrop-blur-none lg:border-0 lg:shadow-none w-full lg:w-auto rounded-[clamp(24px,6vw,32px)] fluid-card-p lg:p-0 space-y-[clamp(0.85rem,2.4vh,1.4rem)]">
                    <div className="inline-flex items-center gap-2 text-[clamp(0.65rem,2.5vw,0.75rem)] font-semibold uppercase tracking-[0.14em] text-[#F4DDA8]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E8C98A] shrink-0" />
                        <DecodeText
                            text={currentSlide.caption}
                            triggerKey={activeSlide}
                        />
                    </div>

                    <div>
                        <h1
                            className={`${heroFontClass} font-bold text-white text-balance ${
                                isLatin
                                    ? "fluid-hero-title lg:text-6xl lg:leading-[1.12]"
                                    : "text-[clamp(1.4rem,5vw,2.75rem)] leading-[1.45]"
                            }`}
                        >
                            {t.tellMeAbout}
                        </h1>
                        <div
                            className={`${heroFontClass} font-bold text-[#F4DDA8] lg:bg-gradient-to-r lg:from-amber-200 lg:via-white lg:to-purple-200 lg:bg-clip-text lg:text-transparent mt-1 ${
                                isLatin
                                    ? "fluid-hero-sub lg:text-5xl lg:leading-[1.2] min-h-[2.2em]"
                                    : "text-[clamp(1.15rem,4.2vw,1.9rem)] leading-[1.5] min-h-[2.3em]"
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

                    <div className="pt-1 flex justify-stretch lg:justify-center">
                        <Link href={primaryTarget} className="w-full lg:w-auto">
                            <button
                                type="button"
                                className="btn-shimmer apple-cta-gold w-full lg:w-auto min-w-[230px] h-[clamp(3rem,7vh,3.4rem)] inline-flex items-center justify-center gap-2.5 active:scale-[0.98] text-[#110b19] text-[clamp(0.95rem,3.4vw,1.05rem)] font-bold px-8 rounded-full transition cursor-pointer whitespace-nowrap"
                            >
                                <span>Ask the Law Book</span>
                                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                            </button>
                        </Link>
                    </div>
                </div>
            </main>

            <div className="hidden lg:block relative z-10 w-full shrink-0">
                <KineticMarquee items={MARQUEE_ITEMS} />
            </div>

            {/* Minimal Quiet Desktop Footer */}
            <footer className="hidden lg:flex relative z-10 w-full px-8 py-3.5 border-t border-white/10 bg-slate-950/75 backdrop-blur-md items-center justify-between gap-4 text-xs text-purple-100/75 shrink-0">
                <span className="tabular-nums">
                    Helplines: <strong className="text-white">112</strong> Emergency ·{" "}
                    <strong className="text-white">1930</strong> Cyber ·{" "}
                    <strong className="text-white">181</strong> Women ·{" "}
                    <strong className="text-white">1098</strong> Child ·{" "}
                    <strong className="text-white">1915</strong> Consumer
                </span>
                <div className="flex items-center gap-4">
                    <Link href="/terms" className="hover:text-[#F4DDA8] transition">
                        {t.termsOfUse}
                    </Link>
                    <Link href="/privacy-policy" className="hover:text-[#F4DDA8] transition">
                        {t.privacyPolicy}
                    </Link>
                    <span className="text-purple-200/60">{t.copyright}</span>
                </div>
            </footer>
        </div>
    );
};

export default LandingA;
