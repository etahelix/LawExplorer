import React from "react";
import Link from "next/link";
import Image from "next/image";
import { FileText, ShieldCheck } from "lucide-react";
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
        <div className="min-h-[100dvh] flex flex-col bg-[#080214] lg:animate-gradient-bg overflow-x-hidden">
            {/* MOBILE TOP HERO BANNER (< lg): Split Parliament & Supreme Court */}
            <div className="relative lg:hidden w-full h-48 sm:h-56 shrink-0 overflow-hidden bg-slate-950">
                <div className="absolute inset-0 grid grid-cols-2">
                    <div className="relative h-full w-full overflow-hidden">
                        <Image
                            src={parliamentImg}
                            alt="Parliament of India and Ashoka Pillar"
                            fill
                            sizes="50vw"
                            priority
                            referrerPolicy="no-referrer"
                            className="object-cover object-center"
                        />
                    </div>
                    <div className="relative h-full w-full overflow-hidden border-l border-amber-200/25">
                        <Image
                            src={supremeCourtImg}
                            alt="Supreme Court of India"
                            fill
                            sizes="50vw"
                            priority
                            referrerPolicy="no-referrer"
                            className="object-cover object-center"
                        />
                    </div>
                </div>
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/35 to-[#0b041c]"
                />

                {/* Mobile Top Navigation Bar inside Banner */}
                <header className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4">
                    <Link href="/" className="flex items-center gap-2 shrink-0">
                        <Image
                            src={logo}
                            alt="lawExplorer logo"
                            className="h-9 w-9 shrink-0"
                        />
                        <span className="font-display font-bold text-lg tracking-wide bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent whitespace-nowrap">
                            {t.brand}
                        </span>
                    </Link>
                    <div className="flex items-center gap-3 shrink-0">
                        <Link
                            href="/india"
                            className="text-xs font-medium text-amber-200/95 hover:underline whitespace-nowrap"
                        >
                            India
                        </Link>
                        <LanguageMenu compact />
                    </div>
                </header>

                <div className="absolute inset-x-0 bottom-10 z-10 flex items-center justify-between px-4 text-[10px] font-medium tracking-[0.14em] uppercase text-amber-200/90">
                    <span>Sansad Bhavan</span>
                    <span>Supreme Court</span>
                </div>
            </div>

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
                        <div className="font-display font-bold text-2xl tracking-wide bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent whitespace-nowrap">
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

            {/* MAIN CONTENT: Bottom-sheet layout on Mobile, 3-col Flanked Grid on Desktop */}
            <main className="flex-1 flex flex-col lg:items-center lg:justify-center lg:px-10 lg:pb-8 lg:pt-2">
                {/* Mobile Bottom-Sheet Container */}
                <div className="relative z-20 flex-1 w-full lg:hidden -mt-7 rounded-t-3xl bg-[#0b041c] border-t border-purple-300/25 shadow-2xl px-5 sm:px-8 pt-6 pb-8 flex flex-col items-center">
                    <div className="w-10 h-1 rounded-full bg-purple-300/25 mb-5" aria-hidden="true" />
                    <div className="w-full max-w-md">{children}</div>

                    {/* Mobile Legal Icon Row */}
                    <div className="mt-auto pt-8 flex items-center justify-center gap-3 text-purple-200/80">
                        <Link
                            href="/terms"
                            aria-label={t.termsOfUse}
                            title={t.termsOfUse}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-purple-300/25 bg-white/5 hover:bg-purple-900/60 text-purple-100 hover:text-amber-200 transition"
                        >
                            <FileText className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/privacy-policy"
                            aria-label={t.privacyPolicy}
                            title={t.privacyPolicy}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-purple-300/25 bg-white/5 hover:bg-purple-900/60 text-purple-100 hover:text-amber-200 transition"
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

            {/* Desktop Quiet Footer with Terms & Privacy Icons */}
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
