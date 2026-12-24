import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import logo from "../assets/logo_white.svg";
import parliamentImg from "../assets/images/goi_emblem_parliament_1798049163289.jpg";
import supremeCourtImg from "../assets/images/goi_supreme_court_1798049165748.jpg";
import { useLanguage } from "@/context/LanguageContext";
import LanguageMenu from "@/components/LanguageMenu";

const GoiPanel = ({ src, alt, eyebrow, title, caption, delayClass = "" }) => (
    <figure
        className={`relative overflow-hidden rounded-2xl border border-purple-300/20 bg-gradient-to-br from-[#1b0d38] via-[#120726] to-[#080214] shadow-2xl min-h-[540px] h-full group ${delayClass}`}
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

            {/* MOBILE HEADER (< lg) — Clean Minimal Nav Bar over real photography */}
            <header className="relative z-20 lg:hidden flex items-center justify-between gap-2 px-4 pt-[calc(0.85rem+env(safe-area-inset-top))] pb-2">
                <Link
                    href="/"
                    aria-label="Back to home"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-white/20 bg-[#0b0518]/65 backdrop-blur-md text-white text-xs font-semibold active:scale-95 transition shrink-0"
                >
                    <ArrowLeft className="w-4 h-4 text-[#E8C98A]" />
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
                {/* Mobile Centered One-Screen Glass Auth Canvas over Supreme Court Photo */}
                <div className="lg:hidden w-full max-w-md mx-auto px-4 pt-2 pb-[calc(1.75rem+env(safe-area-inset-bottom))] flex flex-col items-center">
                    <div className="flex flex-col items-center text-center mb-4">
                        <div className="w-12 h-12 rounded-2xl border border-[#E8C98A]/45 bg-[#0b0518]/75 backdrop-blur-md flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.5)] mb-2.5">
                            <Image
                                src={logo}
                                alt="lawExplorer logo"
                                className="h-7 w-7"
                            />
                        </div>
                        <div className="brand-title-fancy text-2xl">
                            {t.brand}
                        </div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C98A]/90 mt-1">
                            Supreme Court · Sansad Bhavan
                        </div>
                    </div>

                    <div className="w-full rounded-[26px] border border-white/15 bg-[#0b0618]/82 backdrop-blur-2xl p-5 shadow-[0_24px_64px_rgba(0,0,0,0.72)]">
                        {children}
                    </div>

                    {/* Quiet Legal Icon Links */}
                    <div className="mt-4 flex items-center justify-center gap-3 text-white/65">
                        <Link
                            href="/terms"
                            aria-label={t.termsOfUse}
                            title={t.termsOfUse}
                            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-white/15 bg-[#0b0518]/60 backdrop-blur-md active:bg-white/10 hover:text-[#E8C98A] transition"
                        >
                            <FileText className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/privacy-policy"
                            aria-label={t.privacyPolicy}
                            title={t.privacyPolicy}
                            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-white/15 bg-[#0b0518]/60 backdrop-blur-md active:bg-white/10 hover:text-[#E8C98A] transition"
                        >
                            <ShieldCheck className="w-4 h-4" />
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
