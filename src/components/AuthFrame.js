import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import logo from "../assets/logo_white.svg";
import parliamentImg from "../assets/images/goi_emblem_parliament_1798049163289.jpg";
import supremeCourtImg from "../assets/images/goi_supreme_court_1798049165748.jpg";
import { useLanguage } from "@/context/LanguageContext";
import LanguageMenu from "@/components/LanguageMenu";
import { ConstellationCanvas, DecodeText } from "@/components/ShaastraFX";

const GoiPanel = ({ src, alt, eyebrow, title, caption, delayClass = "" }) => (
    <figure
        className={`glow-border-card relative overflow-hidden rounded-2xl border border-purple-300/20 bg-gradient-to-br from-[#1b0d38] via-[#120726] to-[#080214] shadow-2xl min-h-[540px] h-full group ${delayClass}`}
    >
        <Image
            src={src}
            alt={alt}
            fill
            sizes="34vw"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
            referrerPolicy="no-referrer"
            priority
        />
        <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#080214]/92 via-[#080214]/30 to-[#14072b]/25"
        />
        <figcaption className="absolute inset-x-0 bottom-0 p-6 text-left">
            <div className="text-[11px] font-medium tracking-[0.18em] uppercase text-amber-200/90 mb-1.5">
                {eyebrow}
            </div>
            <div className="font-editorial text-2xl font-bold text-white leading-snug">
                {title}
            </div>
            <p className="text-xs text-purple-100/80 mt-1.5 leading-relaxed">
                {caption}
            </p>
        </figcaption>
    </figure>
);

const AuthFrame = ({ children }) => {
    const { t } = useLanguage();

    return (
        <div className="relative min-h-[100dvh] flex flex-col bg-[#05020C] lg:animate-gradient-bg overflow-x-hidden">
            {/* Mobile Full-Bleed Real Photo Background (< lg) */}
            <div aria-hidden="true" className="lg:hidden absolute inset-0 overflow-hidden bg-[#05020C]">
                <Image
                    src={supremeCourtImg}
                    alt=""
                    fill
                    sizes="100vw"
                    priority
                    className="object-cover object-top scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#05020C]/70 via-[#05020C]/72 to-[#05020C]/95" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(232,201,138,0.16),transparent_55%)]" />
            </div>

            {/* Ambient Shaastra-inspired Aurora & Constellation Layer */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[1]">
                <div className="shaastra-aurora opacity-55" />
                <div className="shaastra-grid opacity-30" />
                <ConstellationCanvas
                    density="light"
                    className="absolute inset-0 w-full h-full opacity-70"
                />
            </div>

            {/* MOBILE HEADER (< lg) — Apple Liquid Glass Top Bar */}
            <header className="relative z-20 lg:hidden flex items-center justify-between gap-2 px-4 pt-[calc(0.85rem+env(safe-area-inset-top))] pb-2">
                <Link
                    href="/"
                    aria-label="Back to home"
                    className="apple-glass-pill inline-flex items-center gap-1 h-9 px-3 rounded-full text-white text-[13px] font-semibold active:scale-95 transition shrink-0"
                >
                    <ArrowLeft className="w-4 h-4 text-[#F4DDA8]" />
                    <span>Home</span>
                </Link>
                <LanguageMenu compact />
            </header>

            {/* DESKTOP HEADER (lg+) */}
            <header className="hidden lg:flex w-full max-w-7xl mx-auto items-center justify-between px-10 py-6 shrink-0">
                <Link
                    href="/"
                    className="flex flex-row items-center animate-fade-up"
                >
                    <Image
                        src={logo}
                        alt="lawExplorer logo"
                        className="h-11 w-11 animate-float-slow shrink-0"
                    />
                    <div className="flex flex-col pl-3 text-white">
                        <div className="brand-title-fancy text-2xl whitespace-nowrap">
                            {t.brand}
                        </div>
                        <div className="text-xs text-purple-200/90 whitespace-nowrap">
                            {t.subtitle}
                        </div>
                    </div>
                </Link>
                <div className="flex items-center gap-6 shrink-0">
                    <Link
                        href="/india"
                        className="text-sm font-medium text-purple-100/90 hover:text-amber-200 hover:underline transition whitespace-nowrap"
                    >
                        India
                    </Link>
                    <LanguageMenu compact />
                </div>
            </header>

            {/* MAIN CONTENT */}
            <main className="relative z-10 flex-1 flex flex-col justify-center lg:items-center lg:px-10 lg:pb-8 lg:pt-2">
                {/* Mobile Centered One-Screen Apple Glass Auth Canvas */}
                <div className="lg:hidden w-full max-w-md mx-auto px-4 pt-2 pb-[calc(1.75rem+env(safe-area-inset-bottom))] flex flex-col items-center">
                    <div className="flex flex-col items-center text-center mb-4">
                        <div className="apple-glass w-14 h-14 rounded-[18px] flex items-center justify-center mb-2.5">
                            <Image
                                src={logo}
                                alt="lawExplorer logo"
                                className="h-8 w-8"
                            />
                        </div>
                        <div className="brand-title-fancy text-[22px] tracking-[0.08em]">
                            {t.brand}
                        </div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F4DDA8]/85 mt-1">
                            <DecodeText text="Supreme Court · Sansad Bhavan" />
                        </div>
                    </div>

                    <div className="apple-glass w-full rounded-[30px] p-5 animate-fade-up">
                        {children}
                    </div>

                    {/* Quiet Legal Inline Links */}
                    <div className="mt-4 flex items-center justify-center gap-4 text-[11px] font-medium text-white/55">
                        <Link href="/terms" className="hover:text-white/90 transition">
                            {t.termsOfUse}
                        </Link>
                        <span aria-hidden="true" className="text-white/25">
                            ·
                        </span>
                        <Link href="/privacy-policy" className="hover:text-white/90 transition">
                            {t.privacyPolicy}
                        </Link>
                    </div>
                </div>

                {/* Desktop 3-Column Flanked Layout */}
                <div className="hidden lg:grid w-full max-w-7xl mx-auto grid-cols-[1fr_minmax(360px,420px)_1fr] gap-7 items-stretch">
                    <div className="h-full">
                        <GoiPanel
                            src={parliamentImg}
                            alt="Parliament of India and Ashoka Pillar Lion Capital in New Delhi"
                            eyebrow="Government of India · Legislature"
                            title="Sansad Bhavan & Ashoka Pillar"
                            caption="Satyameva Jayate · Home of the Constitution and laws enacted for every citizen of India."
                            delayClass="animate-fade-up"
                        />
                    </div>

                    <div className="flex items-center justify-center w-full h-full">
                        {children}
                    </div>

                    <div className="h-full">
                        <GoiPanel
                            src={supremeCourtImg}
                            alt="Supreme Court of India central dome and colonnade in New Delhi"
                            eyebrow="Government of India · Judiciary"
                            title="Supreme Court of India"
                            caption="Yato Dharmastato Jayah · Guardian of fundamental rights, equal justice, and the rule of law."
                            delayClass="animate-fade-up-delay-2"
                        />
                    </div>
                </div>
            </main>

            {/* Desktop Footer */}
            <footer className="hidden lg:flex w-full max-w-7xl mx-auto items-center justify-between px-10 py-4 text-xs text-purple-200/75 shrink-0">
                <span>{t.copyright}</span>
                <div className="flex items-center gap-2.5">
                    <Link
                        href="/terms"
                        aria-label={t.termsOfUse}
                        title={t.termsOfUse}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-purple-300/20 bg-white/5 hover:bg-purple-900/50 text-purple-100 hover:text-amber-200 transition"
                    >
                        <FileText className="w-4 h-4" />
                    </Link>
                    <Link
                        href="/privacy-policy"
                        aria-label={t.privacyPolicy}
                        title={t.privacyPolicy}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-purple-300/20 bg-white/5 hover:bg-purple-900/50 text-purple-100 hover:text-amber-200 transition"
                    >
                        <ShieldCheck className="w-4 h-4" />
                    </Link>
                </div>
            </footer>
        </div>
    );
};

export default AuthFrame;
