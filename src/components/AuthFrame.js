import React from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../assets/logo_white.svg";
import parliamentImg from "../assets/images/goi_emblem_parliament_1798049163289.jpg";
import supremeCourtImg from "../assets/images/goi_supreme_court_1798049165748.jpg";
import { useLanguage } from "@/context/LanguageContext";

const GoiPanel = ({ src, alt, eyebrow, title, caption, delayClass = "" }) => (
    <figure
        className={`relative overflow-hidden rounded-2xl border border-purple-300/20 bg-gradient-to-br from-[#1b0d38] via-[#120726] to-[#080214] shadow-2xl min-h-[240px] lg:min-h-[540px] h-full group ${delayClass}`}
    >
        <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 1024px) 50vw, 34vw"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
            referrerPolicy="no-referrer"
            priority
        />
        <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#080214]/92 via-[#080214]/30 to-[#14072b]/25"
        />
        <figcaption className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-left">
            <div className="text-[11px] font-medium tracking-[0.18em] uppercase text-amber-200/90 mb-1.5">
                {eyebrow}
            </div>
            <div className="font-editorial text-xl sm:text-2xl font-bold text-white leading-snug">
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
        <div className="min-h-screen flex flex-col animate-gradient-bg overflow-x-hidden">
            <header className="py-6 sm:py-8 px-4 shrink-0">
                <Link
                    href="/"
                    className="flex flex-row items-center justify-center max-w-md mx-auto animate-fade-up"
                >
                    <Image
                        src={logo}
                        alt="lawExplorer logo"
                        className="h-12 w-12 animate-float-slow shrink-0"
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
            </header>

            <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-10 pb-10 pt-2">
                <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_minmax(350px,410px)_1fr] gap-6 lg:gap-7 items-stretch">
                    {/* Left Government of India Box — Desktop */}
                    <div className="hidden lg:block h-full">
                        <GoiPanel
                            src={parliamentImg}
                            alt="Parliament of India and Ashoka Pillar Lion Capital in New Delhi"
                            eyebrow="Government of India · Legislature"
                            title="Sansad Bhavan & Ashoka Pillar"
                            caption="Satyameva Jayate · Home of the Constitution and laws enacted for every citizen of India."
                            delayClass="animate-fade-up"
                        />
                    </div>

                    {/* Center Auth Form Card */}
                    <div className="flex items-center justify-center w-full h-full">
                        {children}
                    </div>

                    {/* Right Government of India Box — Desktop */}
                    <div className="hidden lg:block h-full">
                        <GoiPanel
                            src={supremeCourtImg}
                            alt="Supreme Court of India central dome and colonnade in New Delhi"
                            eyebrow="Government of India · Judiciary"
                            title="Supreme Court of India"
                            caption="Yato Dharmastato Jayah · Guardian of fundamental rights, equal justice, and the rule of law."
                            delayClass="animate-fade-up-delay-2"
                        />
                    </div>

                    {/* Mobile / Tablet Government of India Boxes below form */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:hidden mt-2">
                        <GoiPanel
                            src={parliamentImg}
                            alt="Parliament of India and Ashoka Pillar Lion Capital in New Delhi"
                            eyebrow="Government of India · Legislature"
                            title="Sansad Bhavan & Ashoka Pillar"
                            caption="Satyameva Jayate · Constitution of India"
                        />
                        <GoiPanel
                            src={supremeCourtImg}
                            alt="Supreme Court of India central dome and colonnade in New Delhi"
                            eyebrow="Government of India · Judiciary"
                            title="Supreme Court of India"
                            caption="Yato Dharmastato Jayah · Equal Justice"
                        />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AuthFrame;
